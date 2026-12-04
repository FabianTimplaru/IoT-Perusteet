#include "network.h"
#include <stdbool.h>
#include <stdio.h>
#include "pico/cyw43_arch.h"
#include "wifi_config.h"
#include "lwip/netif.h"
#include "lwip/dns.h"
#include "lwip/altcp.h"
#include "lwip/altcp_tls.h"
#include "test_ca.h"
#include "mbedtls/ssl.h"
#include "lwip/tcp.h"
#include <string.h>
// ==================================================
// TLS configuration and module state
// ==================================================
static struct altcp_tls_config *tls_config = NULL;

typedef struct
{
    char hostname[256];
    char json[256];
    bool busy;
} http_request_state_t;

static http_request_state_t request_state = {0};

// ==================================================
// Forward declarations
// ==================================================
static err_t tls_connected_callback(
    void *arg,
    struct altcp_pcb *pcb,
    err_t err);
static void tls_error_callback(
    void *arg,
    err_t err);
static void network_test_tls(
    const ip_addr_t *ipaddr,
    const char *hostname);
static err_t network_send_http_get(struct altcp_pcb *pcb);
static err_t http_recv_callback(
    void *arg,
    struct altcp_pcb *pcb,
    struct pbuf *p,
    err_t err);

// ==================================================
// Wi-Fi initialization and connection
// ==================================================
bool network_connect_wifi(void)
{
    if (cyw43_arch_init() != 0)
    {
        printf("Wi-Fi initialization failed!\n");
        return false;
    }

    cyw43_arch_enable_sta_mode();
    printf("Connecting to Wi-Fi...\n");

    int result = cyw43_arch_wifi_connect_timeout_ms(
        WIFI_SSID,
        WIFI_PASSWORD,
        CYW43_AUTH_WPA2_AES_PSK,
        30000);

    if (result != 0)
    {
        printf("Wi-Fi connection failed! Error: %d\n", result);
        cyw43_arch_deinit();
        return false;
    }

    printf("Wi-Fi connected!\n");

    cyw43_arch_lwip_begin();

    if (netif_default != NULL)
    {
        printf("IP: %s\n",
               ip4addr_ntoa(netif_ip4_addr(netif_default)));
    }

    cyw43_arch_lwip_end();
    return true;
}

// ==================================================
// Wi-Fi connection status
// ==================================================
bool network_is_connected(void)
{
    int status = cyw43_tcpip_link_status(
        &cyw43_state,
        CYW43_ITF_STA);

    return status == CYW43_LINK_UP;
}

// ==================================================
// DNS resolution and callbacks
// ==================================================
static void dns_callback(
    const char *name,
    const ip_addr_t *ipaddr,
    void *callback_arg)
{
    (void)callback_arg;
    if (ipaddr == NULL)
    {
        printf("DNS resolution failed: %s\n", name);
        request_state.busy = false;
    }
    else
    {
        printf("DNS resolved: %s -> %s\n", name, ipaddr_ntoa(ipaddr));
        network_test_tls(ipaddr, name);
    }
}

void network_test_dns(const char *hostname)
{
    ip_addr_t ip;

    cyw43_arch_lwip_begin();

    err_t result = dns_gethostbyname(
        hostname,
        &ip,
        dns_callback,
        NULL);

    if (result == ERR_OK)
    {
        printf("DNS resolved: %s -> %s\n", hostname, ipaddr_ntoa(&ip));
        network_test_tls(&ip, hostname);
    }
    else if (result == ERR_INPROGRESS)
    {
        printf("DNS request started ...\n");
    }
    else
    {
        printf("DNS failed to resolve. Error: %d\n", result);
    }
    cyw43_arch_lwip_end();
}

// ==================================================
// TLS configuration and initialization
// ==================================================
static struct altcp_tls_config *network_create_tls_config(
    const uint8_t *ca,
    size_t ca_len)
{
    struct altcp_tls_config *config = altcp_tls_create_config_client(ca, ca_len);

    if (config == NULL)
    {
        printf("Failed to create TLS config!\n");
    }
    else
    {
        printf("TLS configuration created!\n");
    }
    return config;
}

bool network_init_tls(void)
{
    cyw43_arch_lwip_begin();
    tls_config = network_create_tls_config((const uint8_t *)TEST_CA, sizeof(TEST_CA));
    cyw43_arch_lwip_end();
    return tls_config != NULL;
}

// ==================================================
// TLS connection establishment
// ==================================================
static void network_test_tls(const ip_addr_t *ipaddr, const char *hostname)
{
    if (tls_config == NULL)
    {
        printf("Config not initialized!\n");
        return;
    }

    struct altcp_pcb *pcb = altcp_tls_new(tls_config, IPADDR_TYPE_V4);
    if (pcb == NULL)
    {
        printf("Failed to create TLS PCB!\n");
        return;
    }
    printf("TLS PCB created!\n");
    int ret = mbedtls_ssl_set_hostname(altcp_tls_context(pcb), hostname);
    if (ret != 0)
    {
        printf("Failed to set hostname! Error: %d\n", ret);
        altcp_abort(pcb);
        return;
    }
    printf("Hostname set!\n");
    altcp_err(pcb, tls_error_callback);
    altcp_recv(pcb, http_recv_callback);

    err_t result = altcp_connect(
        pcb,
        ipaddr,
        443,
        tls_connected_callback);
    if (result != ERR_OK)
    {
        printf("TLS failed! Error: %d\n", result);
        altcp_abort(pcb);
    }
    else
    {
        printf("TLS connection initiated...\n");
    }
}

// ==================================================
// TLS connection callbacks and verification
// ==================================================
static err_t tls_connected_callback(
    void *arg,
    struct altcp_pcb *pcb,
    err_t err)
{
    (void)arg;
    printf("TLS handshake result: %d\n", err);

    if (err != ERR_OK)
    {
        printf("TLS handshake failed! Error: %d\n", err);
        altcp_abort(pcb);
        return ERR_ABRT;
    }

    uint32_t flags = mbedtls_ssl_get_verify_result(
        altcp_tls_context(pcb));

    printf("Certificate verification: %lu\n",
           (unsigned long)flags);

    if (flags != 0)
    {
        printf("Certificate verification failed! Flags: %lu\n", (unsigned long)flags);
        altcp_abort(pcb);
        return ERR_ABRT;
    }
    if (network_send_http_post(pcb, request_state.hostname, request_state.json) != ERR_OK)
    {
        printf("Failed to send HTTP POST request!\n");
        altcp_abort(pcb);
        return ERR_ABRT;
    }
    printf("HTTP POST request queued!\n");
    return ERR_OK;
}

static void tls_error_callback(
    void *arg,
    err_t err)
{
    (void)arg;
    printf("TLS failed!Error: %d\n", err);
}

// ==================================================
// HTTP communication
// ==================================================
static err_t network_send_http_get(struct altcp_pcb *pcb)
{
    const char request[] = "GET / HTTP/1.1\r\n"
                           "Host: example.com\r\n"
                           "Connection: close\r\n"
                           "\r\n";

    err_t ret = altcp_write(
        pcb,
        request,
        sizeof(request) - 1,
        TCP_WRITE_FLAG_COPY);
    if (ret != ERR_OK)
    {
        printf("Request failed!Error: %d\n", ret);
        return ret;
    }

    return altcp_output(pcb);
}

static err_t network_send_http_post(
    struct altcp_pcb *pcb,
    const char *hostname,
    const char *json)
{
    char request[512];
    size_t content_length = strlen(json);
    int request_len = snprintf(
        request,
        sizeof(request),
        "POST /api/measurements HTTP/1.1\r\n"
        "Host: %s\r\n"
        "Content-Type: application/json\r\n"
        "Content-Length: %zu\r\n"
        "Connection: close\r\n"
        "\r\n"
        "%s",
        hostname,
        content_length,
        json);

    if (request_len < 0 || request_len >= (int)sizeof(request))
    {
        printf("Request buffer overflow or snprintf error!\n");
        return ERR_VAL;
    }
    err_t ret = altcp_write(
        pcb,
        request,
        (u16_t)request_len,
        TCP_WRITE_FLAG_COPY);
    if (ret != ERR_OK)
    {
        printf("Request failed!Error: %d\n", ret);
        return ret;
    }

    return altcp_output(pcb);
}

bool network_send_measurement(
    const char *hostname,
    const char *json)
{
    if (hostname == NULL ||
        json == NULL ||
        strlen(hostname) == 0 ||
        strlen(json) == 0 ||
        strlen(hostname) >= sizeof(request_state.hostname) ||
        strlen(json) >= sizeof(request_state.json))
    {
        printf("Invalid hostname or JSON payload!\n");
        return false;
    }
    cyw43_arch_lwip_begin();
    if (request_state.busy || tls_config == NULL)
    {
        printf("Network is busy or TLS not initialized!\n");
        cyw43_arch_lwip_end();
        return false;
    }
    memcpy(request_state.hostname, hostname, strlen(hostname) + 1);
    memcpy(request_state.json, json, strlen(json) + 1);
    request_state.busy = true;
    ip_addr_t ip;

    err_t result = dns_gethostbyname(
        request_state.hostname,
        &ip,
        dns_callback,
        NULL);

    if (result == ERR_OK)
    {
        network_test_tls(&ip, request_state.hostname);
    }
    else if (result == ERR_INPROGRESS)
    {
        printf("DNS request started ...\n");
    }
    else
    {
        printf("DNS failed to resolve. Error: %d\n", result);
        request_state.busy = false;
        cyw43_arch_lwip_end();
        return false;
    }

    cyw43_arch_lwip_end();
    return true;
}

static err_t http_recv_callback(
    void *arg,
    struct altcp_pcb *pcb,
    struct pbuf *p,
    err_t err)
{
    (void)arg;
    struct pbuf *current = p;

    if (err != ERR_OK)
    {
        if (p != NULL)
        {
            pbuf_free(p);
        }
        altcp_abort(pcb);
        return ERR_ABRT;
    }
    if (p == NULL)
    {
        printf("HTTP connection closed by server.\n");
        err_t ret = altcp_close(pcb);
        if (ret != ERR_OK)
        {
            altcp_abort(pcb);
            return ERR_ABRT;
        }
        return ERR_OK;
    }
    while (current != NULL)
    {
        printf("%.*s", (int)current->len, (const char *)current->payload);
        current = current->next;
    }
    altcp_recved(pcb, p->tot_len);
    pbuf_free(p);

    return ERR_OK;
}