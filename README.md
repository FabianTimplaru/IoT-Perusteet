# 🌱 ViherVahti

ViherVahti on IoT-pohjainen kasvien kasvuolosuhteiden
seurantajärjestelmä, jonka avulla käyttäjä voi seurata
mullan kosteutta, lämpötilaa ja ilmankosteutta
reaaliaikaisesti selaimen kautta.

Järjestelmä koostuu Raspberry Pi Pico 2 W
-mittalaitteesta, itse rakennetusta ja kalibroidusta
mullankosteusanturista, pilvipohjaisesta backendistä,
tietokannasta sekä responsiivisesta selainkäyttöliittymästä.

Projekti on toteutettu osana IoT-perusteet-opintojaksoa.

## 1. Julkaistu sovellus

**[Avaa ViherVahti](https://fabiantimplaru.github.io/IoT-Perusteet/)**

[Backend API](https://viher-vahti-backend.onrender.com)

## 2. Järjestelmän ominaisuudet

- Reaaliaikainen mullankosteuden mittaus
- Lämpötilan ja ilmankosteuden seuranta
- Itse rakennettu ja kalibroitu resistiivinen anturi
- Toisen asteen polynomiregressioon perustuva kosteuden laskenta
- Automaattinen mittaustietojen lähetys pilvipalveluun
- Mittaustietojen pysyvä tallennus
- Dynaaminen kasvi- ja ruukkuvisualisointi
- Mittaushistorian tarkastelu tunnista vuoteen
- Mittalaitteen yhteyden tilan seuranta
- Säädettävä mullankosteuden alaraja
- Automaattiset kastelumuistutukset
- Säännölliset tilanneraportit
- Ilmoitus mittalaitteen yhteyden katkeamisesta
- Selainpohjaiset push-ilmoitukset
- Responsiivinen käyttöliittymä

## 3. Järjestelmäarkkitehtuuri

```mermaid
flowchart TD
    subgraph Hardware[Mittalaite]
        A[Resistiivinen mullankosteusanturi]
        B[DHT11-anturi]
        C[Raspberry Pi Pico 2 W]
        D[Kalibrointimalli]

        A -->|Analoginen jännite| C
        B -->|Digitaalinen signaali| C
        D -->|Polynomiregressio| C
    end

    subgraph Network[Verkkoyhteys]
        E[Wi-Fi-reititin]
        F[Internet]
        E <--> F
    end

    subgraph Cloud[Pilvipalvelut]
        G[Render - Backend]
        H[(Supabase - PostgreSQL)]
        I[Ilmoituspalvelu]

        G <--> H
        G --> I
    end

    subgraph Client[Käyttäjän selain]
        J[ViherVahti - React]
        K[Service Worker]
        L[Käyttäjä]

        L <--> J
        K -->|Ilmoitus| L
    end

    C <-->|Wi-Fi| E
    F <-->|HTTPS| G

    G <-->|REST API| J
    G -->|SSE| J
    I -->|Web Push| M[Selaimen push-palvelu]
    M --> K
```

Mittalaite suorittaa mittaukset noin minuutin välein
ja lähettää tulokset backendille suojatun
HTTPS-yhteyden kautta.

Backend tallentaa mittaukset tietokantaan ja
välittää uudet mittaustiedot selaimelle
reaaliaikaisen SSE-yhteyden kautta.

Ilmoitusten lähettämisestä ja laitteen tilan
seurannasta vastaa backend.

## 4. Julkaisuarkkitehtuuri

Projektin lähdekoodi sijaitsee yhdessä
GitHub-repositoriossa. Järjestelmän eri osat
julkaistaan omiin käyttöympäristöihinsä.

```mermaid
flowchart TD
    A[Paikallinen kehitysympäristö]
    B[GitHub - IoT-Perusteet]

    A -->|Git push| B

    subgraph Firmware[Laiteohjelmiston käyttöönotto]
        C[CMake ja Pico SDK]
        D[firmware.uf2]
        E[Raspberry Pi Pico 2 W]

        C --> D
        D -->|USB ja BOOTSEL| E
    end

    subgraph Backend[Backendin julkaisu]
        F[Render Web Service]
        G[npm ci]
        H[TypeScript-käännös]
        I[Node.js - Express]

        F --> G
        G --> H
        H --> I
    end

    subgraph Frontend[Frontendin julkaisu]
        J[GitHub Actions]
        K[npm ci]
        L[Vite-tuotantoversio]
        M[GitHub Pages]

        J --> K
        K --> L
        L --> M
    end

    subgraph Database[Tietokanta]
        N[(Supabase PostgreSQL)]
    end

    B -->|firmware| C
    B -->|backend| F
    B -->|frontend| J

    O[SQL-luontitiedostot] -->|Manuaalinen käyttöönotto| N
    B --> O

    I <-->|Salattu tietokantayhteys| N
    E -->|HTTPS POST| I

    M -->|HTTPS| P[Käyttäjän selain]
    P <-->|REST API ja SSE| I
```

### Julkaisuympäristöt

| Projektin osa | Käyttöympäristö | Julkaisutapa |
|---|---|---|
| Kalibrointi | Paikallinen tietokone | Python ja USB |
| Firmware | Raspberry Pi Pico 2 W | UF2-tiedosto |
| Backend | Render | GitHub-integraatio |
| Tietokanta | Supabase | SQL-luontitiedostot |
| Frontend | GitHub Pages | GitHub Actions |

Frontend julkaistaan automaattisesti, kun
frontend-kansion muutokset viedään main-haaraan.

Laiteohjelmisto käännetään ja siirretään
mittalaitteelle paikallisesti.

## 5. Projektin rakenne

```text
IoT-Perusteet/
├── .github/
│   └── workflows/
│       └── deploy-frontend.yml
├── calibration/
│   ├── data/
│   ├── firmware/
│   ├── plots/
│   ├── python/
│   └── README.md
├── firmware/
│   ├── certs/
│   ├── include/
│   ├── lib/
│   ├── main.c
│   └── README.md
├── backend/
│   ├── certs/
│   ├── sql/
│   ├── src/
│   └── README.md
├── frontend/
│   ├── public/
│   ├── src/
│   └── README.md
├── .gitattributes
├── .gitignore
└── README.md
```

### Projektin osat ja dokumentaatio

| Osa | Kuvaus | Dokumentaatio |
|---|---|---|
| Kalibrointi | Mittausaineisto, analysointi ja regressiomalli | [README](calibration/README.md) |
| Firmware | Anturit, mittaukset ja verkkoyhteydet | [README](firmware/README.md) |
| Backend | REST API, tietokanta ja ilmoitukset | [README](backend/README.md) |
| Frontend | Käyttöliittymä, kuvaajat ja reaaliaikaisuus | [README](frontend/README.md) |

Tarkemmat järjestelmäkaaviot, käytetyt teknologiat
ja käyttöönottovaatimukset löytyvät kunkin osan
omasta dokumentaatiosta.

## 6. Pikaohje käyttäjälle

### 6.1 Sovelluksen avaaminen

Avaa ViherVahti selaimessa:

https://fabiantimplaru.github.io/IoT-Perusteet/

Sovelluksen käyttäminen ei edellytä käyttäjätiliä,
erillistä ohjelmiston asennusta tai kirjautumista.

### 6.2 Mittausten seuraaminen

Etusivulla näkyvät:

- Mullan suhteellinen kosteus prosentteina
- Ilman lämpötila celsiusasteina
- Ilmankosteus prosentteina
- Mittalaitteen yhteyden tila
- Viimeisimmän mittauksen ajankohta

Kukkaruukun täyttöaste muuttuu automaattisesti
mullan kosteuden mukaan.

Mittausarvot päivittyvät automaattisesti,
kun backend vastaanottaa uuden mittauksen.

### 6.3 Mittaushistorian tarkastelu

Valitse Mittaushistoria-osiosta haluamasi
mittaustyyppi ja tarkasteltava aikaväli.

Mittausvaihtoehdot:

- Mullan kosteus
- Lämpötila
- Ilmankosteus

Aikavälit:

- Tunti
- Vuorokausi
- Viikko
- Kuukausi
- Vuosi

Kuvaajan yksittäisiä mittauspisteitä voidaan
tarkastella osoittamalla tai koskettamalla niitä.

### 6.4 Ilmoitusten käyttöönotto

1. Paina käyttöliittymän yläreunassa olevaa
   kellokuvaketta.
2. Salli ilmoitukset selaimen kysyessä lupaa.
3. Tarkista, että ilmoitukset ovat käytössä.

Ilmoitukset voidaan poistaa käytöstä painamalla
kellokuvaketta uudelleen.

Ilmoitusten toiminta riippuu selaimen ja
käyttöjärjestelmän Web Push -tuesta.

### 6.5 Asetusten muuttaminen

Avaa asetuspaneeli painamalla rataskuvaketta.

| Asetus | Toiminto |
|---|---|
| Mullan kosteuden alaraja | Kastelumuistutuksen raja-arvo, 10–50 % |
| Kastelumuistutukset | Kosteusrajaan perustuvat ilmoitukset |
| Tilanneraportit | Säännölliset mittausraportit |
| Raportointiväli | 1, 6, 12 tai 24 tuntia |

Tallenna muutokset painamalla
Tallenna asetukset -painiketta.

Mullan kosteuden alarajan muuttaminen edellyttää
järjestelmän ylläpitäjän salasanaa.

Muut asetukset voidaan tallentaa ilman salasanaa.

Asetukset koskevat kaikkia ViherVahdin käyttäjiä.
Kellokuvakkeella hallittava ilmoitustilaus on
kuitenkin selainkohtainen.

### 6.6 Mittalaitteen yhteyden tila

Vihreä tilailmaisin kertoo, että backend on
vastaanottanut mittaustietoja viimeisen
viiden minuutin aikana.

Jos uusia mittauksia ei vastaanoteta
viiteen minuuttiin, mittalaite merkitään
offline-tilaan.

Jos reaaliaikainen yhteys selaimen ja backendin
välillä katkeaa, käyttöliittymä ilmoittaa siitä
erikseen.

## 7. Järjestelmän käyttöönotto

Koko järjestelmän käyttöönottamiseksi:

1. Rakenna mittalaite ja kytke anturit.
2. Kalibroi mullankosteusanturi tarvittaessa.
3. Luo Supabase-projekti ja tietokantataulut.
4. Määritä backendin ympäristömuuttujat.
5. Käynnistä tai julkaise backend.
6. Määritä laiteohjelmiston Wi-Fi- ja backend-asetukset.
7. Käännä laiteohjelmisto ja siirrä se Picolle.
8. Määritä frontendin backend-osoite.
9. Käynnistä frontend paikallisesti tai julkaise
   se GitHub Pages -palveluun.
10. Tarkista mittaustietojen siirtyminen mittalaitteelta
    tietokantaan ja selainkäyttöliittymään.

Yksityiskohtaiset ohjeet löytyvät projektin
eri osien README-tiedostoista.

## 8. Rajoitukset

- Järjestelmä on suunniteltu yhdelle mittalaitteelle.
- Mullankosteusprosentti on suhteellinen ja perustuu
  käytetyn anturin kalibrointiin.
- Mittaustulokset voivat muuttua anturin,
  multatyypin ja ympäristöolosuhteiden mukaan.
- Järjestelmä edellyttää toimivaa verkkoyhteyttä.
- Renderin ilmainen palvelu voi siirtyä lepotilaan.
- Push-ilmoitusten saatavuus riippuu selaimen ja
  käyttöjärjestelmän tuesta.
- Järjestelmä seuraa kasvuolosuhteita, mutta ei
  toteuta automaattista kastelua.

## 9. Tekijä

**Fabian Timplaru**

Tieto- ja viestintätekniikka

IoT-perusteet – 2026