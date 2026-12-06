#include "tls.h"
#include "network.h"
#include <stdio.h>
#include "pico/cyw43_arch.h"
#include "lwip/altcp_tls.h"
#include "mbedtls/ssl.h"
#include "backend_ca.h"

static struct altcp_tls_config *tls_config = NULL;
bool tls_is_initialized(void)
{
    return tls_config != NULL;
}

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
    tls_config = network_create_tls_config((const uint8_t *)BACKEND_CA, sizeof(BACKEND_CA));
    cyw43_arch_lwip_end();
    return tls_config != NULL;
}

bool network_start_tls(
    const ip_addr_t *ipaddr,
    const char *hostname,
    altcp_connected_fn connected_callback,
    altcp_err_fn error_callback,
    altcp_recv_fn recv_callback)
{
    if (tls_config == NULL)
    {
        printf("Config not initialized!\n");
        return false;
    }

    struct altcp_pcb *pcb = altcp_tls_new(tls_config, IPADDR_TYPE_V4);
    if (pcb == NULL)
    {
        printf("Failed to create TLS PCB!\n");
        return false;
    }
    printf("TLS PCB created!\n");
    int ret = mbedtls_ssl_set_hostname(altcp_tls_context(pcb), hostname);
    if (ret != 0)
    {
        printf("Failed to set hostname! Error: %d\n", ret);
        altcp_abort(pcb);
        return false;
    }
    printf("Hostname set!\n");
    altcp_err(pcb, error_callback);
    altcp_recv(pcb, recv_callback);

    err_t result = altcp_connect(
        pcb,
        ipaddr,
        443,
        connected_callback);
    if (result != ERR_OK)
    {
        printf("TLS failed! Error: %d\n", result);
        altcp_abort(pcb);
        return false;
    }
    else
    {
        printf("TLS connection initiated...\n");
    }
    return true;
}