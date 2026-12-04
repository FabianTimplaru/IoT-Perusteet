#ifndef NETWORK_DNS_H
#define NETWORK_DNS_H

#include "lwip/dns.h"

err_t network_resolve_dns(
    const char *hostname,
    dns_found_callback callback,
    void *arg);

#endif