add_library(dht11_driver dht11.c)
target_include_directories(dht11_driver PUBLIC .)
target_link_libraries(dht11_driver pico_stdlib hardware_gpio hardware_timer )