#include <stdio.h>
#include "pico/stdlib.h"
#include "hardware/adc.h"
#include "dht11.h"
#include "network.h"

// Määritellään käytettävät pinnit
#define DHT11_PIN 14
#define POWER_PIN 15
#define ADC_PIN 26
#define ADC_CHANNEL 0 // GP26 on ADC-kanava 0

float calculate_moisture(uint16_t adc);

int main(void)
{
    stdio_init_all();

    gpio_init(POWER_PIN);
    gpio_set_dir(POWER_PIN, GPIO_OUT);
    gpio_put(POWER_PIN, 0);

    adc_init();
    adc_gpio_init(ADC_PIN);
    adc_select_input(ADC_CHANNEL);

    sleep_ms(2000);

    printf("ViherVahti started!\n");

    if (!network_connect_wifi())
    {
        return 1;
    }

    while (true)
    {
        if (network_is_connected())
        {
            printf("Wi-Fi: Connected\n");
        }
        else
        {
            printf("Wi-Fi: Disconnected\n");
        }
        network_test_dns("example.com");

        // Mullan kosteuden mittaus
        gpio_put(POWER_PIN, 1);
        sleep_ms(10);

        uint16_t raw_value = adc_read();

        gpio_put(POWER_PIN, 0);

        float moisture = calculate_moisture(raw_value);

        printf("ADC: %u\n", (unsigned int)raw_value);
        printf("Soil moisture: %.2f %%\n", moisture);

        // Lämpötilan ja ilmankosteuden mittaus
        dht11_data_t dht;

        if (dht11_read(DHT11_PIN, &dht))
        {
            printf("Temperature: %d C\n", dht.temperature);
            printf("Air humidity: %d %%\n", dht.humidity);
            char json[256];

            snprintf(
                json,
                sizeof(json),
                "{\"moisture\":%.2f,\"airHumidity\":%d,\"temperature\":%d,\"rawAdc\":%u}",
                moisture,
                dht.humidity,
                dht.temperature,
                (unsigned int)raw_value);

            printf("JSON: %s\n", json);
        }
        else
        {
            printf("DHT11 read failed!\n");
        }

        printf("--------------------\n");

        sleep_ms(2000);
    }
    return 0;
}

// Funktio, joka laskee kosteuden regressiokaavan avulla
float regression(float x)
{
    return 0.0000909081f * x * x - 0.244061f * x + 177.237f;
}

// Funktio, joka laskee mullan kosteuden suhteellisina prosentteina ADC-arvon perusteella
float calculate_moisture(uint16_t adc)
{
    // 1342 ADC on mitä realistisesti tarkottaa kuiva multa, ei multa jossa olisi 0g vettä
    const float dry_adc = 1342.0f;
    const float wet_adc = 3400.0f;

    if (adc <= dry_adc)
        return 0.0f;

    if (adc >= wet_adc)
        return 100.0f;

    float moisture = (regression(adc) - regression(dry_adc)) / (regression(wet_adc) - regression(dry_adc)) * 100.0f;

    return moisture;
}
