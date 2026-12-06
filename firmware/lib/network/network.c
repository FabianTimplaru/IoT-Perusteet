#include <stdbool.h>
#include <stdio.h>
#include <string.h>
#include <stdint.h>

#include "network.h"
#include "http.h"
#include "tls.h"
#include "dns.h"
#include "mbedtls/ssl.h"

#include "pico/cyw43_arch.h"
#include "pico/time.h"
#include "wifi_config.h"
#include "lwip/netif.h"
#include "lwip/dns.h"
#include "lwip/altcp.h"
#include "lwip/altcp_tls.h"

#define HTTP_TIMEOUT_MS 90000

// ==================================================
// TLS configuration and module state
// ==================================================
typedef struct
{
    char hostname[256];
    char json[256];
    bool busy;
    absolute_time_t request_started_at;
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
static err_t network_recv_callback(
    void *arg,
    struct altcp_pcb *pcb,
    struct pbuf *p,
    err_t err);
static err_t network_poll_callback(
    void *arg,
    struct altcp_pcb *pcb);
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

bool network_reconnect_wifi(void)
{
    if (network_is_connected())
    {
        return true;
    }
    printf("Attempting Wi-Fi reconnection...\n");
    if (cyw43_arch_wifi_connect_timeout_ms(
            WIFI_SSID,
            WIFI_PASSWORD,
            CYW43_AUTH_WPA2_AES_PSK,
            30000) != 0)
    {
        printf("Wi-Fi reconnection failed!\n");
        return false;
    }
    printf("Wi-Fi reconnected successfully!\n");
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
        if (!network_start_tls(
                ipaddr,
                name,
                tls_connected_callback,
                tls_error_callback,
                network_recv_callback))
        {
            request_state.busy = false;
        }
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
        request_state.busy = false;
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
        request_state.busy = false;
        altcp_abort(pcb);
        return ERR_ABRT;
    }

    request_state.request_started_at = get_absolute_time();
    altcp_poll(pcb, network_poll_callback, 4);

    if (network_send_http_post(pcb, request_state.hostname, request_state.json) != ERR_OK)
    {
        printf("Failed to send HTTP POST request!\n");
        request_state.busy = false;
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
    request_state.busy = false;
}

static err_t network_recv_callback(
    void *arg,
    struct altcp_pcb *pcb,
    struct pbuf *p,
    err_t err)
{
    bool ending = (p == NULL || err != ERR_OK);
    err_t result = http_recv_callback(arg, pcb, p, err);
    if (ending || result == ERR_ABRT)
    {
        request_state.busy = false;
    }
    return result;
}

static err_t network_poll_callback(
    void *arg,
    struct altcp_pcb *pcb)
{
    (void)arg;
    int64_t elapsed_time = absolute_time_diff_us(request_state.request_started_at, get_absolute_time());
    if (elapsed_time > HTTP_TIMEOUT_MS * 1000LL)
    {
        printf("HTTP request timed out!\n");
        request_state.busy = false;
        altcp_abort(pcb);
        return ERR_ABRT;
    }
    return ERR_OK;
}
// ==================================================
// HTTP communication
// ==================================================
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
    if (request_state.busy || !tls_is_initialized())
    {
        printf("Network is busy or TLS not initialized!\n");
        cyw43_arch_lwip_end();
        return false;
    }
    memcpy(request_state.hostname, hostname, strlen(hostname) + 1);
    memcpy(request_state.json, json, strlen(json) + 1);
    request_state.busy = true;
    err_t result = network_resolve_dns(
        request_state.hostname,
        dns_callback,
        NULL);
    if (result != ERR_OK && result != ERR_INPROGRESS)
    {
        printf("Failed to resolve DNS!\n");
        request_state.busy = false;
        cyw43_arch_lwip_end();
        return false;
    }
    bool accepted = request_state.busy;
    cyw43_arch_lwip_end();
    return accepted;
}