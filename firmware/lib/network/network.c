#include "network.h"
#include <stdbool.h>
#include <stdio.h>
#include "pico/cyw43_arch.h"
#include "wifi_config.h"
#include "lwip/netif.h"
#include "lwip/dns.h"
#include "lwip/tcp.h"

static void network_test_tcp(const ip_addr_t *ipaddr);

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

bool network_is_connected(void)
{
    int status = cyw43_tcpip_link_status(
        &cyw43_state,
        CYW43_ITF_STA);

    return status == CYW43_LINK_UP;
}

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
        network_test_tcp(ipaddr);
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
        network_test_tcp(&ip);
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

static err_t tcp_connected_callback(
    void *arg,
    struct tcp_pcb *pcb,
    err_t err)
{
    (void)arg;
    printf("Connection result: %d\n", err);
    err_t result = tcp_close(pcb);
    if (result != ERR_OK)
    {
        tcp_abort(pcb);
        return ERR_ABRT;
    }
    return ERR_OK;
}

static void tcp_error_callback(
    void *arg,
    err_t err)
{
    (void)arg;
    printf("TCP failed!Error: %d\n", err);
}

static void network_test_tcp(const ip_addr_t *ipaddr)
{
    struct tcp_pcb *pcb = tcp_new();
    if (pcb == NULL)
    {
        printf("Failed to create TCP PCB!\n");
        return;
    }
    tcp_err(pcb, tcp_error_callback);
    err_t result = tcp_connect(
        pcb,
        ipaddr,
        443,
        tcp_connected_callback);

    if (result != ERR_OK)
    {
        printf("TCP failed!Error: %d\n", result);
        tcp_abort(pcb);
    }
    else
    {
        printf("TCP connection initiated...\n");
    }
}