#ifndef HTTP_H
#define HTTP_H

#include "lwip/altcp.h"

err_t network_send_http_post(
    struct altcp_pcb *pcb,
    const char *hostname,
    const char *json);

err_t http_recv_callback(
    void *arg,
    struct altcp_pcb *pcb,
    struct pbuf *p,
    err_t err);

#endif