# ViherVahti – Backend

## 1. Yleiskuvaus

Backend toimii ViherVahdin keskeisenä tiedonkäsittely-
ja tallennusjärjestelmänä. Se vastaanottaa mittaustiedot
Raspberry Pi Pico 2 W -laitteelta, tallentaa ne
PostgreSQL-tietokantaan ja välittää tiedot
selainsovellukselle.

Backend vastaa myös asetusten hallinnasta,
mittaushistorian koostamisesta, laitteen tilan
seurannasta ja push-ilmoitusten lähettämisestä.

Backend on toteutettu TypeScriptillä ja Expressillä
sekä julkaistu Render-pilvipalvelussa.

## 2. Järjestelmäarkkitehtuuri

```mermaid
flowchart TD
    A[Raspberry Pi Pico 2 W]
    B[React - Frontend]

    subgraph Render[Render - Backend]
        C[Express REST API]
        D[Zod - Validointi]
        E[Storage - Tietokantakerros]
        F[SSE - Reaaliaikaiset mittaukset]
        G[Kastelumuistutukset]
        H[Tilanneraportit ja laitteen seuranta]
        I[Web Push - Ilmoituspalvelu]

        C --> D
        D --> E
        E --> F
        E --> G
        E <--> H
        G --> I
        H --> I
        I <--> E
    end

    subgraph Supabase[Supabase - PostgreSQL]
        J[(measurements)]
        K[(settings)]
        L[(push_subscriptions)]
    end

    A -->|HTTPS POST ja API-tunniste| C
    B <-->|HTTPS REST API| C
    F -->|SSE| B

    E <--> J
    E <--> K
    E <--> L

    I -->|Web Push| M[Selaimen push-palvelu]
    M --> N[Service Worker]
    N --> O[Kayttajan ilmoitukset]
```

## 3. Kansiorakenne

```text
backend/
├── certs/
│   └── supabase-ca.crt
├── sql/
│   ├── 001_create_measurements.sql
│   ├── 002_create_settings.sql
│   └── 003_create_push_subscriptions.sql
├── src/
│   ├── schemas/
│   │   ├── measurement.schema.ts
│   │   ├── measurementRange.schema.ts
│   │   ├── pushSubscription.schema.ts
│   │   └── settings.schema.ts
│   ├── services/
│   │   ├── moistureWarning.service.ts
│   │   ├── notification.service.ts
│   │   └── statusNotification.service.ts
│   ├── storage/
│   │   ├── db.ts
│   │   ├── db.test.ts
│   │   ├── measurement.store.ts
│   │   ├── pushSubscription.store.ts
│   │   └── settings.store.ts
│   ├── types/
│   │   ├── measurement.ts
│   │   ├── measurementRange.ts
│   │   ├── notification.ts
│   │   ├── publicMeasurement.ts
│   │   ├── pushSubscription.ts
│   │   └── settings.ts
│   └── server.ts
├── .env *
├── package.json
├── package-lock.json
├── tsconfig.json
└── README.md
```

Tähdellä (*) merkitty ympäristömuuttujatiedosto
luodaan paikallisesti, eikä sitä tallenneta GitHubiin.

| Kansio | Käyttötarkoitus |
|---|---|
| certs | Tietokantayhteyden CA-varmenne |
| sql | Tietokantataulujen luonti |
| schemas | Rajapinnan syötteiden validointi |
| services | Ilmoitukset ja laitteen seuranta |
| storage | Tietokantayhteys ja SQL-kyselyt |
| types | TypeScript-tietotyypit |

## 4. Käytetyt teknologiat

| Teknologia | Käyttötarkoitus |
|---|---|
| Node.js | JavaScript-ajoympäristö |
| TypeScript | Tyypitetty ohjelmointikieli |
| Express | HTTP-palvelin ja REST API |
| Zod | Syötteiden validointi |
| PostgreSQL | Relaatiotietokanta |
| Supabase | Pilvipohjainen PostgreSQL-tietokanta |
| pg | PostgreSQL-tietokantayhteys |
| Render | Backendin pilvipalvelu |
| SSE | Reaaliaikaisten mittausten välittäminen |
| Web Push | Selaimen push-ilmoitukset |
| VAPID | Push-palvelimen tunnistaminen |
| CORS | Selaimen rajapintakäytön rajoittaminen |
| express-rate-limit | Ilmoitustilauspyyntöjen rajoittaminen |
| dotenv | Ympäristömuuttujien lataaminen |

## 5. Tietokanta

Mittaukset, sovelluksen asetukset ja push-ilmoitusten
tilaukset tallennetaan Supabasen PostgreSQL-tietokantaan.

Tietokantayhteys muodostetaan pg-kirjastolla
salatun TLS-yhteyden kautta. Palvelimen varmenne
tarkistetaan CA-varmenteen avulla.

### Tietokantarakenne

```mermaid
erDiagram
    measurements {
        bigint id PK
        double temperature
        double air_humidity
        integer raw_adc
        double moisture
        timestamptz timestamp
    }

    settings {
        integer id PK
        double min_moisture_threshold
        boolean moisture_warning_enabled
        boolean status_notification_enabled
        integer status_notification_interval
    }

    push_subscriptions {
        text endpoint PK
        text p256dh
        text auth
        timestamptz created_at
    }
```

Taulut ovat itsenäisiä, eikä niiden välillä
tarvita vierasavaimia.

### Mittaukset

measurements-taulu sisältää kaikki laitteen
lähettämät mittaustiedot.

| Kenttä | Tietotyyppi | Arvoalue |
|---|---|---|
| id | BIGINT | Automaattinen tunniste |
| temperature | DOUBLE PRECISION | 0–50 °C |
| air_humidity | DOUBLE PRECISION | 0–100 % |
| raw_adc | INTEGER | 0–4095 |
| moisture | DOUBLE PRECISION | 0–100 % |
| timestamp | TIMESTAMPTZ | Mittauksen aikaleima |

Aikaleima muodostetaan backendissä mittauksen
vastaanottamisen yhteydessä.

Aikaleimakentälle on luotu indeksi
mittaushistorian hakujen nopeuttamiseksi.

### Asetukset

settings-taulu sisältää yhden kaikille käyttäjille
yhteisen asetusrivin.

| Asetus | Oletusarvo | Sallitut arvot |
|---|---|---|
| minMoistureThreshold | 30 % | 10–50 % |
| moistureWarningEnabled | false | true / false |
| statusNotificationEnabled | false | true / false |
| statusNotificationInterval | 6 h | 1, 6, 12, 24 h |

### Push-ilmoitusten tilaukset

push_subscriptions-taulu sisältää selainten
push-palveluiden osoitteet sekä ilmoitusten
lähettämiseen tarvittavat salausavaimet.

Jokaisella selaimen ilmoitustilauksella on
oma yksilöllinen endpoint-osoite.

## 6. REST API

Julkaistun backendin osoite:

https://viher-vahti-backend.onrender.com

| Metodi | Rajapinta | Käyttötarkoitus |
|---|---|---|
| GET | / | Palvelimen toiminnan tarkistus |
| GET | /api/status | Mittalaitteen tila |
| GET | /api/measurements | Koostettu mittaushistoria |
| GET | /api/measurements/latest | Viimeisin mittaus |
| GET | /api/measurements/stream | Reaaliaikainen SSE-yhteys |
| POST | /api/measurements | Uuden mittauksen vastaanotto |
| GET | /api/settings | Nykyiset asetukset |
| PATCH | /api/settings | Asetusten päivittäminen |
| GET | /api/push/public-key | Julkinen VAPID-avain |
| POST | /api/push/subscriptions | Ilmoitustilauksen tallentaminen |
| DELETE | /api/push/subscriptions | Ilmoitustilauksen poistaminen |

Mittausten lähettäminen edellyttää API_TOKEN-tunnistetta.

Mullankosteuden raja-arvon muuttaminen edellyttää
SETTINGS_TOKEN-tunnistetta. Muut asetukset voidaan
päivittää ilman salasanaa.

### Mittauksen vastaanottaminen

```mermaid
sequenceDiagram
    participant P as Pico 2 W
    participant B as Backend
    participant D as PostgreSQL
    participant F as Frontend

    P->>B: HTTPS POST /api/measurements
    B->>B: API-tunnisteen tarkistus
    B->>B: JSON-validointi (Zod)
    B->>B: Aikaleiman muodostaminen
    B->>D: INSERT measurement
    D-->>B: Tallennus onnistui
    B-->>F: SSE measurement
    B->>B: Kastelumuistutuksen tarkistus (asynkroninen)
    B-->>P: HTTP 201 Created
```

Esimerkki vastaanotettavasta mittauksesta:

```json
{
    "temperature": 25,
    "airHumidity": 30,
    "rawAdc": 2565,
    "moisture": 35.20
}
```

## 7. Mittaushistoria

Mittaushistoria haetaan valitun aikavälin perusteella.

Esimerkiksi:

```text
GET /api/measurements?range=day
```

PostgreSQL:n date_bin- ja AVG-funktioiden avulla
mittaukset ryhmitellään aikaväleittäin ja niistä
lasketaan keskiarvot.

| Parametri | Aikaväli | Ryhmittelyväli |
|---|---|---|
| hour | 1 tunti | 1 minuutti |
| day | 24 tuntia | 5 minuuttia |
| week | 7 vuorokautta | 30 minuuttia |
| month | 30 vuorokautta | 2 tuntia |
| year | 365 vuorokautta | 1 vuorokausi |

Ryhmittely vähentää frontendille siirrettävän
mittausaineiston määrää erityisesti pitkillä
aikaväleillä.

Alkuperäiset mittaukset säilytetään tietokannassa.

## 8. Reaaliaikaisuus ja laitteen tila

### Server-Sent Events (SSE)

Frontend muodostaa jatkuvan HTTP-yhteyden
/api/measurements/stream-rajapintaan.

Uuden mittauksen tallentamisen jälkeen backend
lähettää mittauksen kaikille aktiivisille
SSE-asiakkaille measurement-tapahtumana.

Selain voi päivittää mittausarvot ilman
sivun uudelleenlataamista tai jatkuvia
mittausrajapinnan GET-pyyntöjä.

### Laitteen tila

Laitteen tila määritetään viimeisimmän
tallennetun mittauksen aikaleiman perusteella.

- Online: viimeisin mittaus on alle 5 minuuttia vanha.
- Offline: mittausta ei ole vastaanotettu viimeisen
  5 minuutin aikana tai mittauksia ei ole saatavilla.

## 9. Push-ilmoitukset

Ilmoitukset toteutetaan Web Push -tekniikalla.
Backend lähettää ilmoitukset selainten
push-palveluille web-push-kirjaston avulla.

Ilmoitusten vastaanottaminen edellyttää,
että käyttäjä sallii ilmoitukset selaimessaan
ja tekee ilmoitustilauksen frontendissä.

### Kastelumuistutukset

Jokaisen uuden mittauksen yhteydessä tarkistetaan
viimeisen viiden minuutin kosteuskeskiarvo.

Jos keskiarvo alittaa asetetun kosteuden
raja-arvon ja kastelumuistutukset ovat käytössä,
lähetetään käyttäjille ilmoitus.

Toistuvia ilmoituksia ehkäistään viiden
prosenttiyksikön hystereesillä.

Esimerkiksi raja-arvon ollessa 30 %:

- Kosteus alle 30 %: kastelumuistutus.
- Kosteus saavuttaa 35 %: muistutus aktivoituu uudelleen.
- Kosteus alittaa uudelleen 30 %: uusi kastelumuistutus.

### Tilanneraportit

Käyttäjä voi ottaa käyttöön säännölliset
tilanneraportit seuraavilla aikaväleillä:

- 1 tunti
- 6 tuntia
- 12 tuntia
- 24 tuntia

Raportti sisältää viimeisimmät lämpötila-,
ilmankosteus- ja mullankosteusarvot tai
tiedon laitteen yhteyden katkeamisesta.

### Yhteyden katkeaminen

Backend tarkistaa laitteen aktiivisuuden
minuutin välein.

Jos viimeisimmästä mittauksesta on kulunut
vähintään viisi minuuttia, lähetetään
ilmoitus yhteyden katkeamisesta.

Yhteyskatkoilmoitus toimii riippumatta
tilanneraporttien asetuksesta.

### Ilmoitustilausten hallinta

Ilmoitustilaukset tallennetaan tietokantaan.
Vanhentuneet tai virheelliset tilaukset
poistetaan automaattisesti, jos push-palvelu
palauttaa HTTP 404- tai 410 -tilakoodin.

## 10. Tietoturva ja virheenkäsittely

Backendin tietoturvaratkaisuihin kuuluvat:

- HTTPS-yhteydet laitteen ja frontendin kanssa.
- Salattu PostgreSQL-yhteys ja varmenteen tarkistus.
- Mittausrajapinnan Bearer-token-tunnistus.
- Salasanalla suojattu kosteuden raja-arvon muuttaminen.
- Syötteiden validointi Zodilla.
- Parametrisoidut SQL-kyselyt.
- Tietokannan CHECK-rajoitteet.
- Row Level Security kaikissa tietokantatauluissa.
- Sallitut frontend-origin-osoitteet CORS-asetuksissa.
- Ilmoitustilausten osoitteiden validointi.
- Ilmoitustilauspyyntöjen rajoittaminen
  10 pyyntöön minuutissa.
- Luottamuksellisten tunnusten säilyttäminen
  ympäristömuuttujissa.

CORS rajoittaa selaimen pääsyä rajapinnan
vastauksiin, mutta ei korvaa tunnistautumista.

### HTTP-tilakoodit

| Tilakoodi | Merkitys |
|---|---|
| 200 | Pyyntö onnistui |
| 201 | Mittaus tallennettiin |
| 400 | Virheellinen syöte |
| 401 | Tunnistautuminen epäonnistui |
| 404 | Mittaustietoa ei löytynyt |
| 429 | Liian monta pyyntöä |
| 500 | Palvelimen sisäinen virhe |
| 503 | Palvelu ei ole käytettävissä |

## 11. Käyttöönotto

### Vaatimukset

- Node.js ja npm
- Supabase-projekti
- PostgreSQL-yhteysosoite ja CA-varmenne
- VAPID-avainpari

### Tietokannan valmistelu

Suorita Supabasen SQL Editorissa seuraavat tiedostot
järjestyksessä:

1. sql/001_create_measurements.sql
2. sql/002_create_settings.sql
3. sql/003_create_push_subscriptions.sql

Korvaa tarvittaessa certs/supabase-ca.crt oman
Supabase-projektin CA-varmenteella.

### Riippuvuuksien asentaminen

Suorita backend-kansiossa:

```bash
npm ci
```

### Ympäristömuuttujat

Luo backend-kansioon .env-tiedosto.

```env
PORT=3000

DATABASE_URL=OMA_POSTGRESQL_YHTEYSOSOITE

API_TOKEN=OMA_API_TOKEN
SETTINGS_TOKEN=OMA_ASETUSTEN_SALASANA

ALLOWED_ORIGINS=http://localhost:5173,https://fabiantimplaru.github.io

VAPID_PUBLIC_KEY=OMA_JULKINEN_AVAIN
VAPID_PRIVATE_KEY=OMA_YKSITYINEN_AVAIN
VAPID_SUBJECT=mailto:oma@sahkoposti.fi
```

VAPID-avainpari voidaan luoda komennolla:

```bash
npx web-push generate-vapid-keys
```

Todellisia tunnuksia, salasanoja tai yksityisiä
avaimia ei saa tallentaa GitHubiin.

### Paikallinen kehitysympäristö

```bash
npm run dev
```

Palvelin toimii oletuksena osoitteessa:

http://localhost:3000

### Tuotantoversion kääntäminen ja käynnistäminen

```bash
npm run build
npm start
```

## 12. Julkaisu Render-pilvipalveluun

Backend julkaistaan Renderin Web Service
-palveluna GitHub-repositoriosta.

| Asetus | Arvo |
|---|---|
| Branch | main |
| Root Directory | backend |
| Runtime | Node.js |
| Build Command | npm ci --include=dev && npm run build |
| Start Command | npm start |

Ympäristömuuttujat määritetään Renderin
Environment-asetuksissa.

Render muodostaa backendille julkisen
HTTPS-osoitteen.

Frontendin GitHub Pages -julkaisun origin
lisätään ALLOWED_ORIGINS-ympäristömuuttujaan.

## 13. Rajoitukset

- Renderin ilmainen palvelu voi siirtyä lepotilaan.
- Ilmoitusten ajastukset ja hystereesin tilat
  säilytetään backendin ajonaikaisessa muistissa.
- Palvelimen uudelleenkäynnistyminen nollaa
  ilmoitusten ajastukset ja tilat.
- Mittaustiedot ja asetukset säilyvät
  PostgreSQL-tietokannassa.
- Järjestelmä on suunniteltu yhdelle mittalaitteelle.
- Sovellus ei sisällä käyttäjätilejä tai
  käyttäjäkohtaisia ilmoitusasetuksia.

## 14. Muut projektin osat

- [Laiteohjelmisto](../firmware/README.md)
- [Anturin kalibrointi](../calibration/README.md)
- [Frontend](../frontend/README.md)
- [Projektin yleiskuvaus](../README.md)