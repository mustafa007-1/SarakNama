<p align="center">
  <img src="web/public/icon.svg" width="88" alt="">
</p>
<h1 align="center">SarakNama · سڑک نامہ</h1>
<p align="center">Road crashes in Pakistan, explained with real rescue records.</p>
<p align="center"><b><a href="https://mustafa007-1.github.io/SarakNama/">Open the app</a></b></p>

![The home page: a 3D globe with a pin for each of Pakistan's deadliest crashes](docs/home.jpg)

Trucks were involved for 4% of the people Rescue 1122 attended in Rawalpindi, and for 38% of those who died. SarakNama lets anyone find patterns like this, in English or Urdu, on a phone or a computer, and without a connection after the first visit.

## What it does

| Page | What you can do |
|---|---|
| **Home** | Scroll from the whole Earth down to Pakistan, to one crash, and up to the districts. The globe follows the scroll |
| **Globe** | Spin and zoom a 3D globe with 65 crashes that killed 10 people or more, in 53 places, each with its news report. Switch to all 37 Punjab districts, raised by their crash rate |
| **Crash check** | Choose the vehicles, time, weather and person. Two models show how many of 1,000 people would die or be badly hurt, next to what really happened in crashes with the same vehicles |
| **Braking** | Drive a motorbike, car, bus or truck towards a broken-down rickshaw and see whether you stop |
| **Map** | Compare road crashes in all 37 Punjab districts, and police records with rescue records |
| **Patterns** | See who gets hurt, when and how, for any vehicle, age group or time of day |
| **Data** | Read how the models were tested and what they cannot tell you, and download everything |

The road and the globe are both drawn in code with Three.js. There are no map tiles and no outside services.

<p>
  <img src="docs/check.jpg" width="49%" alt="The crash check: a 3D highway whose overhead sign shows the estimate">
  <img src="docs/globe.jpg" width="49%" alt="Punjab districts raised by their crash rate, in dark colours">
</p>

### Gestures

| On a phone | On a computer | What it does |
|---|---|---|
| Drag, pinch | Drag, scroll | Spin and zoom the globe |
| Double tap | Double click | Zoom in on that point |
| Tap, then hold and slide | | Zoom with one thumb |
| Tap a pin | Click a pin | Open the place |
| Hold a pin | Right click | Share it or open it in Maps |
| Drag the sheet up or down | | Three heights: low, half, full |
| Swipe the sheet sideways | Previous and next buttons | Move to the next place |
| | Arrow keys, + and −, Home, Escape | The same without a mouse |

Every gesture also has a button or a list next to it. Movement stops for people who ask their device for less motion.

## How good are the models?

Both learned from 36,960 people (2020 to 2022) and were tested on 9,227 people from January to July 2023. In brackets: 95% ranges, from redrawing whole emergencies 1,000 times.

| | Logistic regression | Boosted trees | Average of both |
|---|---|---|---|
| Telling who died from who lived (AUC) | 0.86 (0.81 to 0.90) | 0.86 (0.82 to 0.90) | 0.86 (0.82 to 0.90) |
| Deaths found in the 10% rated most at risk | 64% (55 to 73) | 64% (54 to 73) | 64% (54 to 73) |
| Telling badly hurt from lightly hurt (AUC) | 0.59 (0.58 to 0.61) | 0.60 (0.58 to 0.61) | 0.60 (0.58 to 0.61) |
| Log loss (0.580 for always giving the average) | 0.559 | 0.558 | 0.558 |

The models are useful for deaths and weak for injuries. Which vehicles were involved matters far more than anything else, and weather hardly matters. The site therefore shows chances, never a single label. The label "lightly hurt" would be right most of the time and tell nobody anything.

**Limits.** The globe's list comes from news reports. It is not complete, and its pins show the area of a crash, not the exact spot. The model's records cover one district and only crashes where someone called 1122. They do not say who was driving or walking, who wore a helmet, or who died later in hospital. For study only.

## Run it

```bash
cd web
npm ci
npm run dev        # http://localhost:5173
npm test           # the browser models must match the Python models
npm run build
```

The trained models and all data files are in `web/public/data`, so nothing has to be trained first.

### Train the models again

Download `RTA.csv` from [Harvard Dataverse](https://doi.org/10.7910/DVN/4VGTDR) or [Kaggle](https://www.kaggle.com/datasets/irakozekelly/road-traffic-accident-dataset-pakistan) into `data/raw`, then:

```bash
pip install -r requirements.txt
python ml/train.py
```

The raw file is ignored by git on purpose. It describes real people in emergencies, so this repository only publishes totals and models. Outcomes of groups with fewer than 10 people are left out.

### Update the district figures

```bash
python scripts/update_rescue.py
python -m unittest discover -s tests
```

Rescue 1122 publishes totals since 2004. The script saves each new total and subtracts the previous one, which gives the crashes in between. A page that does not add up, has a district missing or shows a smaller total than before is refused. GitHub Actions runs this twice a week, tests everything and puts the site online.

## Folders

```
ml/         features.py and train.py: from records to two tested models
scripts/    the Rescue 1122 updater and the district map builder
data/       saved district totals and the 2023 census
tests/      tests for the updater
web/        the app: React, TypeScript, Three.js, Vite. No server is needed
  src/model/    the same two models, running in the browser
  src/scene/    the 3D highway, its vehicles and the globe
  src/pages/    one file for each page
  src/sheet.tsx, src/spring.ts    the sheets, menus and spring movement
```

## Credits

- Built by **Mustafa Waheed** ([@mustafa007-1](https://github.com/mustafa007-1)).
- The idea of comparing two crash models live comes from [accident-severity-3d](https://github.com/SarahHaq02/accident-severity-3d) by Sarah Haq and Armeen Asif, which uses data from the United States. SarakNama is a separate project and shares no code, models or artwork with it.
- Data sources and their terms are in [NOTICE.md](NOTICE.md).

## Licence

Code © 2026 Mustafa Waheed, [MIT License](LICENSE). Data belongs to its sources.

In an emergency in Pakistan call **1122**. On a motorway call **130**.
