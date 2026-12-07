# Mullankosteusanturin kalibrointi

## 1. Yleiskuvaus

Kalibroinnin tavoitteena on määrittää resistiivisen
mullankosteusanturin ADC-arvon ja multaan lisätyn
veden määrän välinen yhteys.

Mittausaineiston perusteella muodostetaan toisen
asteen polynomiregressiomalli, jota käytetään
ViherVahdin laiteohjelmistossa suhteellisen
mullankosteuden laskemiseen.

## 2. Järjestelmäkaavio

```mermaid
flowchart TD
    A[Resistiivinen mullankosteusanturi]
    B[Raspberry Pi Pico 2 W]
    C[read_sensor.py]
    D[CSV-mittausaineisto]
    E[analyze_data.py]
    F[Viiden mittauksen keskiarvot]
    G[Polynomiregressio]
    H[Kalibrointikuvaajat]
    I[ViherVahdin laiteohjelmisto]

    A -->|Analoginen jännite| B
    B <-->|USB-sarjaliikenne| C
    C --> D
    D --> E
    E --> F
    F --> G
    G --> H
    G --> I
```

## 3. Kansiorakenne

```text
calibration/
├── data/
│   ├── kalibrointi_20261027_182756.csv
│   └── keskiarvot_kalibrointi_20261027_182756.csv
├── firmware/
│   ├── CMakeLists.txt
│   ├── main.c
│   └── pico_sdk_import.cmake
├── plots/
│   ├── 01_kaikki_mittaukset.png
│   ├── 02_keskiarvot.png
│   └── 03_regressio.png
├── python/
│   ├── read_sensor.py
│   └── analyze_data.py
└── README.md
```

## 4. Käytetyt teknologiat

| Teknologia | Käyttötarkoitus |
|---|---|
| Raspberry Pi Pico 2 W | Anturin mittaaminen |
| C | Kalibroinnin laiteohjelmisto |
| Raspberry Pi Pico SDK | GPIO- ja ADC-toiminnot |
| CMake | Laiteohjelmiston kääntäminen |
| Python | Mittausaineiston kerääminen ja analysointi |
| PySerial | USB-sarjaliikenne |
| NumPy | Keskiarvot ja polynomiregressio |
| Matplotlib | Mittaustulosten visualisointi |
| CSV | Mittausaineiston tallentaminen |

## 5. Toimintaperiaate

### Mittausaineiston kerääminen

Pico lukee anturin analogisen jännitteen 12-bittisellä
ADC-muuntimella GPIO26-pinnistä. Anturin virransyöttöä
ohjataan GPIO15-pinnillä, jolloin anturi on päällä
vain mittauksen aikana elektrodien korroosion
vähentämiseksi.

Python-ohjelma lähettää mittauspyynnön Picolle
USB-sarjaliikenteen kautta ja tallentaa saadun
ADC-arvon CSV-tiedostoon yhdessä vesimäärän,
lasketun jännitteen ja aikaleiman kanssa.

Kalibroinnissa käytettiin:

- 11 eri vesimäärää välillä 0–400 g
- 15 mittausta kutakin vesimäärää kohden
- Yhteensä 165 mittausta
- 33 viiden mittauksen keskiarvopistettä

### Mittausaineiston analysointi

Analysointiohjelma jakaa mittaukset viiden
mittauksen ryhmiin, laskee niiden keskiarvot
ja sovittaa aineistoon toisen asteen
polynomiregressiomallin NumPyn avulla.

Mallin selitysastetta arvioidaan R²-arvolla.

### Regressiomalli

Laiteohjelmistossa käytettävä regressiofunktio:

$$
f(x) = 0.0000909081x^2 - 0.244061x + 177.237
$$

Muuttuja x tarkoittaa anturin ADC-arvoa ja
funktion tulos arvioitua lisätyn veden määrää
grammoina.

Suhteellinen mullankosteus lasketaan normalisoimalla
regressiofunktion tulos kuivan ja märän mullan
kalibrointirajojen välille:

$$
M(x) =
\frac{f(x)-f(1342)}
{f(3400)-f(1342)}
\cdot 100
$$

| Kalibrointiraja | ADC-arvo | Suhteellinen kosteus |
|---|---:|---:|
| Kuiva multa | 1342 | 0 % |
| Märkä multa | 3400 | 100 % |

Raja-arvojen ulkopuoliset mittaukset rajoitetaan
välille 0–100 %.

### Kalibrointikäyrä

![Kalibrointikäyrä](plots/03_regressio.png)

Muut kuvaajat:

- [Kaikki mittauspisteet](plots/01_kaikki_mittaukset.png)
- [Mittausryhmien keskiarvot](plots/02_keskiarvot.png)

## 6. Käyttöönotto

Käännä calibration/firmware-kansion laiteohjelmisto
Pico SDK:n avulla ja siirrä UF2-tiedosto Picolle.

Asenna Python-riippuvuudet:

```bash
pip install pyserial numpy matplotlib
```

Tarkista read_sensor.py-tiedostosta käytettävä
sarjaportti (oletuksena COM5).

Suorita calibration-kansiossa:

```bash
python python/read_sensor.py
```

Mittausohjelman komennot:

| Komento | Toiminto |
|---|---|
| Enter | Suorita mittaus |
| w | Päivitä lisätyn veden kokonaismäärä |
| q | Lopeta mittaaminen |

Analysoi kerätty mittausaineisto:

```bash
python python/analyze_data.py
```

Ohjelma lukee uusimman kalibrointitiedoston,
laskee regressiomallin ja tallentaa tulokset
data- ja plots-kansioihin.

## 7. Kalibroinnin rajoitukset

Kalibrointi on anturi- ja multakohtainen.
Maalaji, lämpötila, suolapitoisuus ja elektrodien
ominaisuudet voivat vaikuttaa mittaustuloksiin.

Kosteusprosentti kuvaa suhteellista kosteutta
kalibrointirajojen välillä, ei absoluuttista
tilavuus- tai massakosteutta.