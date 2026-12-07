# ViherVahti – Laiteohjelmisto

## 1. Yleiskuvaus

Laiteohjelmisto toimii Raspberry Pi Pico 2 W
-mikrokontrollerilla. Sen tehtävänä on mitata
mullan kosteutta, ilman lämpötilaa ja ilmankosteutta
sekä lähettää mittaustiedot taustajärjestelmään
suojatun HTTPS-yhteyden kautta.

Laite toimii itsenäisesti ja pyrkii muodostamaan
Wi-Fi-yhteyden uudelleen yhteyden katketessa.

## 2. Järjestelmäkaavio

```mermaid
flowchart TD
    A[Resistiivinen mullankosteusanturi]
    B[DHT11-anturi]

    subgraph Pico[Raspberry Pi Pico 2 W]
        C[12-bittinen ADC]
        D[DHT11-ajuri]
        E[Polynomiregressio]
        F[main.c]
        G[JSON-muodostus]

        subgraph Network[Verkkokirjasto]
            H[Wi-Fi]
            I[DNS]
            J[TCP ja TLS]
            K[HTTP]
        end

        C --> E
        E --> F
        D --> F
        F --> G
        G --> K
        K --> J
        I --> J
        J --> H
        I --> H
    end

    A -->|Analoginen jännite| C
    B -->|Digitaalinen signaali| D
    H <-->|Langaton verkkoyhteys| L[Wi-Fi-reititin]
    L <-->|HTTPS| M[Render - Backend]
```

## 3. Kansiorakenne

```text
firmware/
├── certs/
│   └── gtsr4.pem
├── include/
│   ├── backend_ca.h
│   ├── backend_config.h *
│   ├── wifi_config.h *
│   ├── lwipopts.h
│   └── mbedtls_config.h
├── lib/
│   ├── dht11/
│   │   ├── CMakeLists.txt
│   │   ├── dht11.c
│   │   └── dht11.h
│   └── network/
│       ├── CMakeLists.txt
│       ├── network.c
│       ├── network.h
│       ├── dns.c
│       ├── dns.h
│       ├── http.c
│       ├── http.h
│       ├── tls.c
│       └── tls.h
├── CMakeLists.txt
├── main.c
├── pico_sdk_import.cmake
└── README.md
```

Tähdellä (*) merkityt asetustiedostot luodaan
paikallisesti, eikä niitä tallenneta GitHubiin.

## 4. Käytetyt teknologiat

| Teknologia | Käyttötarkoitus |
|---|---|
| Raspberry Pi Pico 2 W | Mikrokontrolleri |
| RP2350 | Mikro-ohjainpiiri |
| C | Laiteohjelmiston ohjelmointikieli |
| Raspberry Pi Pico SDK 2.3.1 | Laitteiston ohjelmointi |
| CMake ja Ninja | Laiteohjelmiston kääntäminen |
| ADC | Analogisen jännitteen mittaaminen |
| GPIO | Antureiden ohjaaminen ja lukeminen |
| CYW43 | Langaton verkkoyhteys |
| lwIP | TCP/IP-verkkopino ja DNS |
| Mbed TLS | Salattu verkkoyhteys |
| HTTP/1.1 | Mittaustietojen lähettäminen |
| JSON | Mittaustietojen esitysmuoto |
| USB-sarjaliikenne | Lokitiedot ja vianetsintä |

## 5. Laitteisto

### Komponentit

- Raspberry Pi Pico 2 W
- Itse rakennettu resistiivinen mullankosteusanturi
- DHT11-lämpötila- ja kosteusanturi
- 2 kΩ vastus
- Kytkentälevy ja kytkentäjohdot
- USB-virtalähde

### Pinnit

| GPIO | Fyysinen pinni | Käyttötarkoitus |
|---|---:|---|
| GP14 | 19 | DHT11-anturin datalinja |
| GP15 | 20 | Mullankosteusanturin virransyötön ohjaus |
| GP26 | 31 | Mullankosteusanturin ADC0-mittaus |
| 3V3 OUT | 36 | DHT11-anturin käyttöjännite |
| AGND | 33 | Analogisen mittauksen maa |
| GND | 23 | Yhteinen maa |

Mullankosteusanturi muodostaa kiinteän vastuksen
kanssa jännitteenjakajan, jonka lähtöjännite
riippuu mullan sähkönjohtavuudesta.

## 6. Toimintaperiaate

### Mullankosteuden mittaaminen

Anturin virransyöttö kytketään päälle GPIO15-pinnillä.
Jännitteen tasaantumista odotetaan 10 ms, minkä
jälkeen ADC-arvo luetaan ja anturin virransyöttö
katkaistaan.

Lyhyellä mittausajalla pyritään vähentämään
resistiivisen anturin elektrodien korroosiota.

ADC-arvo muunnetaan suhteelliseksi kosteusprosentiksi
kalibroinnissa muodostetun toisen asteen
polynomiregressiomallin avulla.

Lisätietoja: [Anturin kalibrointi](../calibration/README.md).

### Lämpötilan ja ilmankosteuden mittaaminen

DHT11-anturia luetaan erillisen C-kielellä
toteutetun ajurin avulla.

Ajuri vastaanottaa anturin lähettämät 40 bittiä
ja tulkitsee niiden arvot digitaalisten pulssien
pituuksien perusteella.

Jos anturin lukeminen epäonnistuu, mittausta
yritetään uudelleen kahden sekunnin kuluttua.

### Verkkoyhteys ja tiedonsiirto

Laite muodostaa yhteyden WPA2-suojattuun
Wi-Fi-verkkoon. DNS-palvelun avulla selvitetään
taustajärjestelmän IP-osoite.

Palvelimeen muodostetaan TCP- ja TLS-yhteys
porttiin 443. Palvelimen varmenne tarkistetaan
ennen mittaustietojen lähettämistä.

Mittaukset lähetetään HTTPS POST -pyynnöllä:

```text
POST /api/measurements
Content-Type: application/json
Authorization: Bearer <API_TOKEN>
```

Esimerkki lähetettävästä JSON-tiedosta:

```json
{
    "moisture": 35.20,
    "airHumidity": 30,
    "temperature": 24,
    "rawAdc": 2565
}
```

| Kenttä | Tietotyyppi | Yksikkö |
|---|---|---|
| moisture | Liukuluku | % |
| airHumidity | Kokonaisluku | % |
| temperature | Kokonaisluku | °C |
| rawAdc | Kokonaisluku | 0–4095 |

Palvelimen HTTP 201 -vastaus ilmaisee
mittaustiedon onnistuneen tallennuksen.

Verkkokirjasto käsittelee yhteyksiä asynkronisesti
takaisinkutsufunktioiden avulla. Kerrallaan voidaan
käsitellä yhtä mittauspyyntöä.

Normaali mittausväli on noin 60 sekuntia.

## 7. Ohjelman toimintakaavio

```mermaid
flowchart TD
    A[Käynnistys] --> B[GPIO- ja ADC-alustus]
    B --> C[Wi-Fi-yhteyden muodostaminen]
    C --> D{Yhteys muodostettu?}
    D -->|Ei| E[Odota 5 sekuntia]
    E --> C
    D -->|Kyllä| F[TLS-alustus]

    F --> G{Wi-Fi-yhteys kunnossa?}
    G -->|Ei| H[Muodosta yhteys uudelleen]
    H --> G
    G -->|Kyllä| I[Mittaa mullan kosteus]

    I --> J[Laske kosteusprosentti]
    J --> K[Lue DHT11-anturi]
    K --> L{Mittaus onnistui?}

    L -->|Ei| M[Odota 2 sekuntia]
    M --> G

    L -->|Kyllä| N[Muodosta JSON]
    N --> O{Verkkoyhteys ja TLS valmiina?}

    O -->|Kyllä| P[Käynnistä asynkroninen HTTPS-lähetys]
    O -->|Ei| Q[Kirjaa virhe]

    P --> R[Odota 60 sekuntia]
    Q --> R
    R --> G
```

## 8. Käyttöönotto

### Kehitysympäristö

- Visual Studio Code
- Raspberry Pi Pico -laajennus
- Raspberry Pi Pico SDK 2.3.1
- ARM GNU Toolchain
- CMake
- Ninja

### Verkon asetukset

Luo include-kansioon wifi_config.h:

```c
#ifndef WIFI_CONFIG_H
#define WIFI_CONFIG_H

#define WIFI_SSID "VERKON_NIMI"
#define WIFI_PASSWORD "VERKON_SALASANA"

#endif
```

Luo include-kansioon backend_config.h:

```c
#ifndef BACKEND_CONFIG_H
#define BACKEND_CONFIG_H

#define BACKEND_HOSTNAME "viher-vahti-backend.onrender.com"
#define BACKEND_API_TOKEN "OMA_API_TOKEN"

#endif
```

API-tunnisteen tulee vastata taustajärjestelmän
API_TOKEN-ympäristömuuttujaa.

Palvelimen osoite annetaan ilman https-etuliitettä
ja kauttaviivaa.

### Kääntäminen ja ohjelmointi

1. Avaa firmware-kansio Visual Studio Codessa.
2. Valitse kohdelaudaksi Raspberry Pi Pico 2 W.
3. Käännä projekti Pico-laajennuksen avulla.
4. Kytke Pico tietokoneeseen BOOTSEL-tilassa.
5. Siirrä muodostettu firmware.uf2-tiedosto Picolle.
6. Käynnistä laite ja seuraa USB-sarjaportin lokitietoja.

## 9. Tietoturva ja rajoitukset

- Mittaustietojen lähettäminen tapahtuu salatun
  HTTPS-yhteyden kautta.
- Palvelimen varmenne ja palvelinnimi tarkistetaan.
- Mittausrajapinta edellyttää API-tunnistetta.
- Wi-Fi-tunnuksia ja API-tunnistetta ei tallenneta
  GitHubiin.
- Mittaustietoja ei tallenneta pysyvästi laitteen muistiin.
- Epäonnistuneita lähetyksiä ei tallenneta myöhempää
  uudelleenlähetystä varten.
- Mullankosteuden kalibrointi on anturi- ja multakohtainen.
- DHT11-ajuri ei tarkista vastaanotetun viestin
  tarkistussummaa.