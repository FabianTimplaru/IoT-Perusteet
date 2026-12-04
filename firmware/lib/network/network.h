#ifndef NETWORK_H
#define NETWORK_H

#include <stdbool.h>

bool network_connect_wifi(void);
bool network_is_connected(void);
void network_test_dns(const char *hostname);
bool network_init_tls(void);

#endif