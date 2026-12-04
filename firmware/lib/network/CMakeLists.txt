add_library(network_driver network.c http.c tls.c dns.c)
target_include_directories( network_driver PUBLIC . ../../include)
target_link_libraries(
    network_driver
    pico_stdlib
    pico_cyw43_arch_lwip_threadsafe_background
    pico_lwip_mbedtls
    pico_mbedtls)