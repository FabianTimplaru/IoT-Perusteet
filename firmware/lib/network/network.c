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
// ==================================================
// TLS configuration and module state
// ==================================================
static struct altcp_tls_config *tls_config = NULL;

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
    if (err == ERR_OK)
    {
        uint32_t flags = mbedtls_ssl_get_verify_result(
            altcp_tls_context(pcb));
        printf("Certificate verification: %lu\n",
               (unsigned long)flags);
    }
    err_t result = altcp_close(pcb);
    if (result != ERR_OK)
    {
        altcp_abort(pcb);
        return ERR_ABRT;
    }
    return ERR_OK;
}

static void tls_error_callback(
    void *arg,
    err_t err)
{
    (void)arg;
    printf("TLS failed!Error: %d\n", err);
}