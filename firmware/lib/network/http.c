#include "http.h"
#include <stdio.h>
#include <string.h>
#include "lwip/tcp.h"
#include "lwip/pbuf.h"
#include "backend_config.h"
#include <stdbool.h>

typedef struct
{
    char status_line[128];
    size_t status_line_length;
    int status_code;
    bool status_parsed;
} http_response_state_t;

static http_response_state_t response_state = {0};

err_t network_send_http_post(
    struct altcp_pcb *pcb,
    const char *hostname,
    const char *json)
{
    memset(&response_state, 0, sizeof(response_state));
    char request[1024];
    size_t content_length = strlen(json);
    int request_len = snprintf(
        request,
        sizeof(request),
        "POST /api/measurements HTTP/1.1\r\n"
        "Host: %s\r\n"
        "Authorization: Bearer %s\r\n"
        "Content-Type: application/json\r\n"
        "Content-Length: %zu\r\n"
        "Connection: close\r\n"
        "\r\n"
        "%s",
        hostname,
        BACKEND_API_TOKEN,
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
        const char *data = (const char *)current->payload;
        for (size_t i = 0; i < current->len && !response_state.status_parsed; i++)
        {

            if (response_state.status_line_length < sizeof(response_state.status_line) - 1)
            {

                response_state.status_line[response_state.status_line_length++] = data[i];
                if (data[i] == '\n')
                {
                    response_state.status_line[response_state.status_line_length] = '\0';
                    response_state.status_parsed = true;
                    printf("HTTP Status Line: %s", response_state.status_line);
                    int parsed = sscanf(
                        response_state.status_line,
                        "HTTP/%*s %d",
                        &response_state.status_code);
                    if (parsed != 1)
                    {
                        printf("Invalid HTTP status line!\n");
                    }
                    else if (response_state.status_code == 201)
                    {
                        printf("Measurement successfully stored!\n");
                    }
                    else
                    {
                        printf("HTTP request failed! Status: %d\n", response_state.status_code);
                    }
                    break;
                }
            }
            else
            {
                response_state.status_parsed = true;
                printf("HTTP Status Line is too long to parse!\n");
                break;
            }
        }
        current = current->next;
    }
    altcp_recved(pcb, p->tot_len);
    pbuf_free(p);

    return ERR_OK;
}