#include "dht11.h"
#include "pico/stdlib.h"
#include "hardware/gpio.h"
#include <stdint.h>

bool dht11_read(uint gpio, dht11_data_t *data)
{
    // Sending starting request to DHT11
    gpio_init(gpio);
    gpio_pull_up(gpio);
    gpio_set_dir(gpio, GPIO_OUT);
    gpio_put(gpio, 0);
    sleep_ms(20);
    gpio_put(gpio, 1);
    sleep_us(30);
    gpio_set_dir(gpio, GPIO_IN);

    // Waiting for DHT11 answer
    uint32_t timeout = 100;

    while (gpio_get(gpio) == 1 && timeout--)
    {
        sleep_us(1);
    }

    if (timeout == 0)
    {
        return false;
    }

    // DHT 11 LOW response
    timeout = 100;

    while (gpio_get(gpio) == 0 && timeout--)
    {
        sleep_us(1);
    }

    if (timeout == 0)
    {
        return false;
    }

    // DHT11 HIGH response
    timeout = 100;

    while (gpio_get(gpio) == 1 && timeout--)
    {
        sleep_us(1);
    }

    if (timeout == 0)
    {
        return false;
    }
    uint8_t bits[5] = {0};

    for (int i = 0; i < 40; i++)
    {
        // Waiting for the start of the next bit

        timeout = 100;

        while (gpio_get(gpio) == 0 && timeout--)
        {
            sleep_us(1);
        }

        if (timeout == 0)
        {
            return false;
        }

        // Measuring the length of the HIGH pulse to determine if it's a 0 or 1

        uint32_t pulse_length = 0;

        while (gpio_get(gpio) == 1)
        {
            pulse_length++;
            sleep_us(1);

            if (pulse_length > 100)
            {
                return false;
            }
        }

        if (pulse_length > 40)
        {
            bits[i / 8] |= (1 << (7 - (i % 8)));
        }
    }

    data->humidity = bits[0];
    data->temperature = bits[2];

    return true;
}