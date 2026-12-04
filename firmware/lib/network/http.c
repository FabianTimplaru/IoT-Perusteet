#include "http.h"
#include <stdio.h>
#include <string.h>
#include "lwip/tcp.h"
#include "lwip/pbuf.h"
#include "backend_config.h"

err_t network_send_http_get(struct altcp_pcb *pcb)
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
err_t network_send_http_post(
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

err_t http_recv_callback(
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