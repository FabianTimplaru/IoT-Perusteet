# ViherVahti – Frontend

## 1. Yleiskuvaus

ViherVahdin frontend on Reactilla ja TypeScriptillä
toteutettu selainpohjainen käyttöliittymä, jonka avulla
käyttäjä voi seurata kasvin kasvuolosuhteita
reaaliaikaisesti.

Käyttöliittymä näyttää mullan kosteuden, lämpötilan,
ilmankosteuden, mittaushistorian ja mittalaitteen
yhteyden tilan.

Käyttäjä voi myös hallita kastelumuistutuksia,
tilanneraportteja ja push-ilmoitusten tilauksia.

Sovellus on responsiivinen ja soveltuu käytettäväksi
sekä tietokoneella että mobiililaitteella.

Julkaistu sovellus:

https://fabiantimplaru.github.io/IoT-Perusteet/

## 2. Järjestelmäarkkitehtuuri

```mermaid
flowchart TD
    U[Käyttäjä]

    subgraph Frontend[GitHub Pages - React-sovellus]
        A[App.tsx]

        subgraph Components[Käyttöliittymäkomponentit]
            B[DashboardHeader]
            C[PlantMoisture]
            D[ClimateMeasurements]
            E[DeviceConnectionStatus]
            F[MeasurementHistory]
            G[SettingsPanel]
        end

        subgraph Hooks[React Hooks]
            H[useMeasurements]
            I[usePushNotifications]
        end

        subgraph Services[Palvelukerros]
            J[measurement.service]
            K[status.service]
            L[settings.service]
            M[push.service]
            N[api.service]
        end

        A --> B
        A --> C
        A --> D
        A --> E
        A --> F
        A --> G

        A <--> H
        B <--> I

        H --> J
        H --> K
        F --> J
        G --> L
        I --> M

        J --> N
        K --> N
        L --> N
        M --> N
    end

    U <--> A
    N <-->|HTTPS REST API| O[Render - Backend]
    O -->|SSE| H

    O -->|Web Push| P[Selaimen push-palvelu]
    P --> Q[Service Worker]
    Q -->|Ilmoitus| U
```

## 3. Kansiorakenne

```text
frontend/
├── public/
│   ├── favicon.svg
│   └── sw.js
├── src/
│   ├── components/
│   │   ├── ClimateMeasurements.tsx
│   │   ├── DashboardHeader.tsx
│   │   ├── DeviceConnectionStatus.tsx
│   │   ├── MeasurementHistory.tsx
│   │   ├── PlantMoisture.tsx
│   │   └── SettingsPanel.tsx
│   ├── hooks/
│   │   ├── useMeasurements.ts
│   │   └── usePushNotifications.ts
│   ├── services/
│   │   ├── api.service.ts
│   │   ├── measurement.service.ts
│   │   ├── push.service.ts
│   │   ├── settings.service.ts
│   │   └── status.service.ts
│   ├── types/
│   │   ├── deviceStatus.ts
│   │   ├── measurement.ts
│   │   ├── measurementMetric.ts
│   │   ├── measurementRange.ts
│   │   ├── metricConfig.ts
│   │   └── settings.ts
│   ├── App.css
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── .env *
├── eslint.config.js
├── index.html
├── package.json
├── package-lock.json
├── tsconfig.app.json
├── tsconfig.json
├── tsconfig.node.json
├── vite.config.ts
└── README.md
```

Tähdellä (*) merkitty ympäristömuuttujatiedosto
luodaan paikallisesti.

| Kansio | Käyttötarkoitus |
|---|---|
| public | Staattiset tiedostot ja Service Worker |
| components | Käyttöliittymäkomponentit |
| hooks | Sovelluksen tila ja toimintalogiikka |
| services | Backendin rajapintojen käyttäminen |
| types | TypeScript-tietotyypit |

## 4. Käytetyt teknologiat

| Teknologia | Käyttötarkoitus |
|---|---|
| React | Komponenttipohjainen käyttöliittymä |
| TypeScript | Tyypitetty ohjelmointikieli |
| Vite | Kehitysympäristö ja tuotantoversion muodostaminen |
| HTML | Käyttöliittymän rakenne |
| CSS | Ulkoasu ja responsiivisuus |
| SVG | Dynaaminen kasvi- ja ruukkuvisualisointi |
| Google Charts | Mittaushistorian visualisointi |
| react-google-charts | Google Chartsin React-integraatio |
| Lucide React | Käyttöliittymän kuvakkeet |
| Fetch API | HTTP-pyyntöjen lähettäminen |
| Server-Sent Events | Reaaliaikaiset mittaustiedot |
| Web Push API | Push-ilmoitusten tilaaminen |
| Service Worker | Ilmoitusten vastaanottaminen |
| ESLint | Lähdekoodin staattinen tarkistus |
| GitHub Actions | Automaattinen julkaisu |
| GitHub Pages | Frontendin ylläpito |

## 5. Käyttöliittymä

Käyttöliittymä on jaettu itsenäisiin React-komponentteihin.

| Komponentti | Tehtävä |
|---|---|
| DashboardHeader | Otsikko, asetukset ja ilmoituspainike |
| PlantMoisture | Mullan kosteuden visualisointi |
| ClimateMeasurements | Lämpötila ja ilmankosteus |
| DeviceConnectionStatus | Laitteen tila ja viimeisin mittausaika |
| MeasurementHistory | Mittaushistoria ja kuvaajat |
| SettingsPanel | Sovelluksen asetusten hallinta |

### Mullan kosteuden visualisointi

Mullan kosteus esitetään dynaamisen SVG-kuvan avulla.

Kukkaruukun täyttöaste muuttuu kosteusarvon
mukaisesti välillä 0–100 %.

Kosteusprosentin tekstin väri muuttuu täyttöasteen
mukaan SVG:n clipPath-ominaisuuden avulla.
Teksti säilyttää kontrastin sekä vaalealla
että tummalla taustalla.

Kosteusarvo saadaan backendistä, eikä frontend
suorita anturin kalibrointia uudelleen.

### Responsiivisuus

Käyttöliittymä mukautuu näytön kokoon CSS Gridin,
Flexboxin ja media query -määritysten avulla.

Tietokoneella asetukset esitetään rinnakkain.
Mobiililaitteella ne sijoitetaan allekkain.

Myös mittaushistorian kuvaajan marginaalit
ja yksiköiden esitystapa mukautuvat näytön leveyteen.

## 6. Reaaliaikaiset mittaustiedot

Mittausarvojen ja laitteen tilan käsittelystä
vastaa useMeasurements-hook.

Sovelluksen käynnistyessä haetaan viimeisin
mittaus ja mittalaitteen tila REST API:n kautta.

Tämän jälkeen frontend ylläpitää SSE-yhteyttä
backendin /api/measurements/stream-rajapintaan.

```mermaid
sequenceDiagram
    participant F as Frontend
    participant B as Backend
    participant P as Pico 2 W

    F->>B: GET /api/measurements/latest
    B-->>F: Viimeisin mittaus

    F->>B: GET /api/status
    B-->>F: Laitteen tila

    F->>B: GET /api/measurements/stream
    B-->>F: SSE-yhteys muodostettu

    loop Uusi mittaus
        P->>B: HTTPS POST /api/measurements
        B-->>F: SSE measurement
        F->>F: Päivitä käyttöliittymä
    end
```

Kun uusi mittaus vastaanotetaan, React päivittää
mittausarvot automaattisesti ilman sivun
uudelleenlataamista.

Mittalaitteen tila tarkistetaan lisäksi
30 sekunnin välein.

Jos SSE-yhteys katkeaa, viimeisin mittaus
haetaan REST API:n kautta 30 sekunnin välein,
kunnes reaaliaikainen yhteys palautuu.

## 7. Mittaushistoria

Mittaushistoria visualisoidaan Google Chartsin
LineChart-kuvaajalla.

Käyttäjä voi valita näytettävän mittaustyypin:

- Mullan kosteus (%)
- Lämpötila (°C)
- Ilmankosteus (%)

Käytettävissä olevat aikavälit:

| Aikaväli | Mittausten ryhmittely |
|---|---|
| Tunti | 1 minuutti |
| Vuorokausi | 5 minuuttia |
| Viikko | 30 minuuttia |
| Kuukausi | 2 tuntia |
| Vuosi | 1 vuorokausi |

Mittausaineisto haetaan backendistä valitun
aikavälin perusteella.

Keskiarvojen laskenta suoritetaan PostgreSQL-
tietokannassa, joten selaimen ei tarvitse
käsitellä kaikkia alkuperäisiä mittauksia.

Mittaushistoria päivitetään automaattisesti,
kun uuden mittauksen aikaleima siirtyy seuraavaan
valitun aikavälin ryhmittelyjaksoon.

## 8. Asetusten hallinta

SettingsPanel-komponentti mahdollistaa
seuraavien asetusten muuttamisen:

- Mullan kosteuden alaraja (10–50 %)
- Kastelumuistutusten käyttöönotto ja poistaminen
- Tilanneraporttien käyttöönotto ja poistaminen
- Tilanneraporttien aikaväli (1, 6, 12 tai 24 tuntia)

Asetukset haetaan backendistä, kun
asetuspaneeli avataan.

Mullan kosteuden raja-arvon muuttaminen
edellyttää salasanaa. Salasanakenttä näytetään
vain silloin, kun käyttäjä yrittää tallentaa
muutetun raja-arvon.

```mermaid
flowchart TD
    A[Avaa asetukset] --> B[Hae nykyiset asetukset]
    B --> C[Muokkaa asetuksia]
    C --> D[Tallenna asetukset]
    D --> E{Muutoksia tehty?}

    E -->|Ei| J[Sulje asetuspaneeli]
    E -->|Kyllä| F{Kosteusraja muuttunut?}

    F -->|Kyllä| G[Pyydä salasana]
    F -->|Ei| H[PATCH /api/settings]
    G --> H

    H --> I{Tallennus onnistui?}
    I -->|Kyllä| J
    I -->|Ei| K[Näytä virheilmoitus]
    K --> C
```

Asetuspaneeli suljetaan automaattisesti
onnistuneen tallennuksen jälkeen.

Virhetilanteessa paneeli jätetään avoimeksi.

Asetukset ovat yhteisiä kaikille käyttäjille,
ja niiden pysyvä tallennus tapahtuu backendin
PostgreSQL-tietokannassa.

## 9. Push-ilmoitukset

Push-ilmoitusten hallinnasta vastaa
usePushNotifications-hook.

Käyttäjä voi ottaa ilmoitukset käyttöön
tai poistaa ne käytöstä käyttöliittymän
kellokuvakkeella.

Ilmoitusten käyttöönotossa:

1. Tarkistetaan selaimen Web Push -tuki.
2. Pyydetään käyttäjältä ilmoituslupa.
3. Haetaan tarvittaessa julkinen VAPID-avain backendistä.
4. Muodostetaan selaimen PushSubscription-tilaus.
5. Tallennetaan tilaus backendin tietokantaan.

Ilmoitusten poistamisen yhteydessä tilaus
poistetaan sekä backendistä että selaimesta.

### Service Worker

public/sw.js sisältää Service Workerin,
joka vastaanottaa backendin lähettämät
push-ilmoitukset selaimen push-palvelun kautta.

```mermaid
flowchart LR
    A[Render - Backend]
    B[Selaimen push-palvelu]
    C[Service Worker]
    D[Käyttäjän ilmoitus]

    A -->|Web Push| B
    B -->|Push-tapahtuma| C
    C -->|showNotification| D
    D -->|Ilmoituksen painaminen| E[Avaa ViherVahti]
```

Ilmoituksia voidaan vastaanottaa myös
silloin, kun ViherVahdin välilehti ei ole
aktiivisena, mikäli selain ja käyttöjärjestelmä
tukevat toimintoa.

Ilmoituksen painaminen avaa ViherVahdin
tai siirtää jo avoimen välilehden aktiiviseksi.

## 10. Käyttöönotto

### Vaatimukset

- Node.js 24
- npm
- Toimiva ViherVahti-backend

Suorita frontend-kansiossa:

```bash
npm ci
```

### Ympäristömuuttujat

Luo frontend-kansioon .env-tiedosto:

```env
VITE_API_URL=https://viher-vahti-backend.onrender.com
```

Paikallista backendia käytettäessä osoite
voidaan vaihtaa esimerkiksi seuraavaksi:

```env
VITE_API_URL=http://localhost:3000
```

### Kehitysympäristö

```bash
npm run dev
```

Vite näyttää kehityspalvelimen osoitteen
terminaalissa.

### Lähdekoodin tarkistus

```bash
npm run lint
```

### Tuotantoversion muodostaminen

```bash
npm run build
```

TypeScript-koodi tarkistetaan ja Vite muodostaa
tuotantoversion dist-kansioon.

Tuotantoversiota voidaan tarkastella paikallisesti:

```bash
npm run preview
```

## 11. Automaattinen julkaisu

Frontend julkaistaan GitHub Pages -palveluun
GitHub Actionsin avulla.

Julkaisutyönkulku sijaitsee repositorion juuressa:

```text
.github/
└── workflows/
    └── deploy-frontend.yml
```

Työnkulku käynnistyy automaattisesti, kun
frontend-kansion tai julkaisutyönkulun muutokset
tallennetaan main-haaraan.

Julkaisu voidaan käynnistää myös manuaalisesti.

```mermaid
flowchart TD
    A[Git push - main]
    B[GitHub Actions]
    C[Node.js 24]
    D[npm ci]
    E[npm run build]
    F[frontend/dist]
    G[GitHub Pages]

    A --> B
    B --> C
    C --> D
    D --> E
    E --> F
    F --> G
```

Tuotantoversion backend-osoite määritetään
GitHub Actionsin rakennusvaiheessa VITE_API_URL-
ympäristömuuttujan avulla.

Viten base-asetus on:

```typescript
base: '/IoT-Perusteet/'
```

Asetus mahdollistaa sovelluksen ja staattisten
tiedostojen toiminnan GitHub Pagesin
repositoriokohtaisessa osoitteessa.

## 12. Tietoturva ja rajoitukset

- Frontend kommunikoi julkaistun backendin kanssa
  HTTPS-yhteyden kautta.
- Frontend ei sisällä tietokannan tunnuksia,
  mittalaitteen API-tunnistetta tai yksityistä
  VAPID-avainta.
- Asetusten salasana lähetetään tarvittaessa
  Authorization-otsakkeessa.
- Asetusten varsinainen käyttöoikeustarkistus
  suoritetaan backendissä.
- Push-ilmoitukset edellyttävät selaimen tukea,
  ilmoituslupaa ja suojattua selainympäristöä.
- VITE_API_URL on julkinen rakennusaikainen asetus,
  eikä VITE-ympäristömuuttujiin tule tallentaa
  salaisia tunnuksia.
- Sovellus tarvitsee verkkoyhteyden mittaustietojen
  ja mittaushistorian hakemiseen.
- Service Worker ei toteuta offline-välimuistia.
- Backendin mahdollinen lepotila voi aiheuttaa
  viivettä mittaustietojen lataamiseen.

## 13. Muut projektin osat

- [Laiteohjelmisto](../firmware/README.md)
- [Anturin kalibrointi](../calibration/README.md)
- [Backend](../backend/README.md)
- [Projektin yleiskuvaus](../README.md)