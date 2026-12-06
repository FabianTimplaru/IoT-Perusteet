#include <stdio.h>
#include "pico/stdlib.h"
#include "hardware/adc.h"
#include "dht11.h"
#include "network.h"
#include "backend_config.h"

// GPIO pin and ADC channel definitions
#define DHT11_PIN 14
#define POWER_PIN 15
#define ADC_PIN 26
#define ADC_CHANNEL 0 // GP26 corresponds to ADC channel 0

#define MEASUREMENT_INTERVAL_MS (60 * 1000)

// Forward declarations
float calculate_moisture(uint16_t adc);

int main(void)
{
    stdio_init_all();

    // Initialize the soil moisture sensor power pin
    gpio_init(POWER_PIN);
    gpio_set_dir(POWER_PIN, GPIO_OUT);
    gpio_put(POWER_PIN, 0);

    // Initialize the ADC for soil moisture measurements
    adc_init();
    adc_gpio_init(ADC_PIN);
    adc_select_input(ADC_CHANNEL);

    sleep_ms(7000);

    printf("ViherVahti started!\n");

    // Initialize Wi-Fi and TLS
    while (!network_connect_wifi())
    {
        printf("Wi-Fi connection failed! Retrying in 5 seconds...\n");
        sleep_ms(5000);
    }

    bool tls_ready = network_init_tls();

    // Main measurement loop
    while (true)
    {
        // Check current network connectivity and tls status
        if (!network_is_connected())
        {
            printf("Wi-Fi: Disconnected\n");
            if (!network_reconnect_wifi())
            {
                printf("Retrying to connect to Wi-Fi...\n");
                sleep_ms(5000);
                continue;
            }
        }

        if (!tls_ready)
        {
            printf("TLS: initialization failed\n");
        }

        // Measure soil moisture
        gpio_put(POWER_PIN, 1);
        sleep_ms(10);

        uint16_t raw_value = adc_read();

        gpio_put(POWER_PIN, 0);

        float moisture = calculate_moisture(raw_value);

        printf("ADC: %u\n", (unsigned int)raw_value);
        printf("Soil moisture: %.2f %%\n", moisture);

        // Measure air temperature and humidity
        dht11_data_t dht;

        if (dht11_read(DHT11_PIN, &dht))
        {
            printf("Temperature: %d C\n", dht.temperature);
            printf("Air humidity: %d %%\n", dht.humidity);
            char json[256];

            // Construct the JSON measurement payload
            snprintf(
                json,
                sizeof(json),
                "{\"moisture\":%.2f,\"airHumidity\":%d,\"temperature\":%d,\"rawAdc\":%u}",
                moisture,
                dht.humidity,
                dht.temperature,
                (unsigned int)raw_value);

            if (tls_ready && network_is_connected())
            {
                if (network_send_measurement(BACKEND_HOSTNAME, json))
                {
                    printf("Measurement queued successfully!\n");
                }
                else
                {
                    printf("Measurement not queued!\n");
                }
            }
            else
            {
                printf("Cannot send measurement: TLS not ready or Wi-Fi disconnected.\n");
            }
        }
        else
        {
            printf("DHT11 read failed! Retrying...\n");
            sleep_ms(2000);
            continue;
        }

        printf("--------------------\n");

        sleep_ms(MEASUREMENT_INTERVAL_MS);
    }
    return 0;
}

// Quadratic regression model based on documented soil moisture calibration
float regression(float x)
{
    return 0.0000909081f * x * x - 0.244061f * x + 177.237f;
}

// Convert the ADC reading into relative soil moisture percentage
float calculate_moisture(uint16_t adc)
{
    // ADC value representing realistically dry soil,
    // rather than soil containing no water at all
    const float dry_adc = 1342.0f;
    const float wet_adc = 3400.0f;

    if (adc <= dry_adc)
        return 0.0f;

    if (adc >= wet_adc)
        return 100.0f;

    float moisture = (regression(adc) - regression(dry_adc)) / (regression(wet_adc) - regression(dry_adc)) * 100.0f;

    return moisture;
}
