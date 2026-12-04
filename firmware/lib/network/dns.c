#include "dns.h"
#include <stdio.h>

err_t network_resolve_dns(
    const char *hostname,
    dns_found_callback callback,
    void *arg)
{
    printf("Resolving DNS: %s\n", hostname);
    ip_addr_t ip;
    err_t result = dns_gethostbyname(
        hostname,
        &ip,
        callback,
        arg);
    if (result == ERR_OK)
    {
        printf("DNS resolved immediately: %s -> %s\n", hostname, ipaddr_ntoa(&ip));
        callback(hostname, &ip, arg);
    }
    else if (result == ERR_INPROGRESS)
    {
        printf("DNS resolution has started...\n");
    }
    else
    {
        printf("Error resolving DNS for %s: %d\n", hostname, result);
    }
    return result;
}