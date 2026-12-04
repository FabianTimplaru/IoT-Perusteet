#ifndef TLS_H
#define TLS_H

#include <stdbool.h>
#include "lwip/altcp.h"

bool tls_is_initialized(void);

bool network_start_tls(
    const ip_addr_t *ipaddr,
    const char *hostname,
    altcp_connected_fn connected_callback,
    altcp_err_fn error_callback,
    altcp_recv_fn recv_callback);

#endif