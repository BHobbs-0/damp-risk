# Damp Risk Atlas

Which of England's social homes are most likely to have damp, and where should landlords look first? I combined 2.86 million energy certificates with damp rates from the English Housing Survey to estimate the risk, using only open data.

**[Live dashboard](https://bhobbs-0.github.io/damp-risk/)** · **[Full write-up](reports/write-up.md)** · **[Model notebook](notebooks/02_model.ipynb)** · **[Run it yourself](#run-it-yourself)**

<a href="https://bhobbs-0.github.io/damp-risk/">
  <picture>
    <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="reports/figures/readme/hero-phone-dark.png">
    <source media="(max-width: 600px)" srcset="reports/figures/readme/hero-phone-light.png">
    <source media="(prefers-color-scheme: dark)" srcset="reports/figures/readme/hero-desktop-dark.png">
    <img src="reports/figures/readme/hero-desktop-light.png" width="100%" alt="About 1 in 14 social homes is estimated to have damp. Map of England with one hexagon per council, shaded by estimated risk from 5.5% to over 8.3%. 2.86m homes scored, 6,856 neighbourhoods, 296 councils.">
  </picture>
</a>

## What I found

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="reports/figures/readme/findings-phone-dark.png">
  <source media="(max-width: 600px)" srcset="reports/figures/readme/findings-phone-light.png">
  <source media="(prefers-color-scheme: dark)" srcset="reports/figures/readme/findings-desktop-dark.png">
  <img src="reports/figures/readme/findings-desktop-light.png" width="100%" alt="Left: estimated risk by year built, from 12.5% for pre-1919 homes to 2.7% for post-1990 homes. Right: inspecting 10% of homes finds 23% of estimated cases if the riskiest homes are chosen, 13% if the riskiest neighbourhoods are chosen, and 10% at random.">
</picture></p>

- **Age and energy rating matter most.** All else equal, pre-1919 homes have 3.9× the odds of damp of post-1990 homes. Homes rated E–G have 3.9× the odds of homes rated A–C.
- **Choosing homes beats choosing neighbourhoods.** Risk varies a lot within a neighbourhood, so inspecting all of it spends visits on low-risk homes.
- **203,000 of the homes covered are estimated to have damp.** The highest council rates are in Barking and Dagenham (8.9%), Forest of Dean and Southampton (both 8.5%). Birmingham has the most cases, at about 6,600.

> [!IMPORTANT]
> These are a model's estimates, not inspection results. They cover about 70% of England's social homes and don't have uncertainty ranges yet. The model is good at separating types of building, but no better than guessing the national rate for regions or levels of deprivation. [More on how far to trust it](#how-far-to-trust-it).

## Explore the dashboard

Search for any council to see its riskiest neighbourhoods, its housing mix and how it compares with England. This is [Barking and Dagenham](https://bhobbs-0.github.io/damp-risk/areas?council=E09000002), where over a third of social homes were built between 1919 and 1944.

<a href="https://bhobbs-0.github.io/damp-risk/areas?council=E09000002">
  <img src="reports/figures/dashboard_areas.png" width="100%" alt="Dashboard page for Barking and Dagenham: a neighbourhood risk map, its rank of 1st out of 294 councils, comparisons with England and its housing mix">
</a>

## Why I built it

In 2020, two-year-old Awaab Ishak died from prolonged exposure to mould in his family's social rented home. Awaab's Law now requires social landlords in England to investigate and fix serious hazards within fixed deadlines.

Most landlords still find damp when a tenant complains. I wanted to know whether open data could help them look in the right homes first.

## How it works

I planned to train a model on the English Housing Survey's home-level records, where surveyors note damp in each home. The UK Data Service declined my access request, so I rebuilt the approach around the damp rates the survey publishes openly.

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="reports/figures/readme/method-phone-dark.png">
  <source media="(max-width: 600px)" srcset="reports/figures/readme/method-phone-light.png">
  <source media="(prefers-color-scheme: dark)" srcset="reports/figures/readme/method-desktop-dark.png">
  <img src="reports/figures/readme/method-desktop-light.png" width="100%" alt="19 published damp rates from the survey and 2.86m social homes from energy certificates feed one logistic model that matches all 19 rates at once. It gives an estimated risk for every home, published only as area averages, then checked against rates the model wasn't shown.">
</picture></p>

The simple shortcut is to multiply the extra risks together, but that counts some of the risk twice, because old homes are also more often poorly rated. For pre-1919 homes rated E–G, multiplying gives a 42% risk. My model, fitted to the real mix of homes, gives 27% ([worked through in the notebook](notebooks/02_model.ipynb)).

**Where to find things**

- **Cleaning 30.5m energy certificates down to 2.86m social homes:** [`ingest/epc.py`](src/ingest/epc.py) and [`features/epc.py`](src/features/epc.py)
- **The model:** [`calibrate.py`](src/models/calibrate.py)
- **Fitting and validation:** [`fit_damp.py`](src/models/fit_damp.py)
- **The whole analysis with charts:** [model notebook](notebooks/02_model.ipynb)
- **The interactive D3 charts:** [`dashboard/src/components`](dashboard/src/components)
- **87 automated tests:** [`tests`](tests)

**Built with** Python (DuckDB, pandas, NumPy, SciPy, GeoPandas), JavaScript (D3, Observable Framework) and GitHub Actions.

## How far to trust it

There are no homes with known outcomes to test against. Instead, I hid each set of building rates in turn and predicted it from the rest, then predicted two breakdowns the model never used.

<p><picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset="reports/figures/readme/checks-phone-dark.png">
  <source media="(max-width: 600px)" srcset="reports/figures/readme/checks-phone-light.png">
  <source media="(prefers-color-scheme: dark)" srcset="reports/figures/readme/checks-desktop-dark.png">
  <img src="reports/figures/readme/checks-desktop-light.png" width="100%" alt="Model error compared with guessing the national rate. Building age 30% less error, dwelling type 58% less, floor area 16% less, energy rating 32% less. Deprivation and region: no better.">
</picture></p>

- **Deprivation:** the survey's rates are too noisy to tell the model and the guess apart.
- **Region:** some gaps are real and building data doesn't explain them. The East of England's published rate is 3.1%, but the model expects 6.7%.

<details>
<summary><b>All the numbers</b></summary>
<br>

| Check | Model error | Guessing the national rate |
|---|---:|---:|
| Fit to the 19 published rates | **0.20** | 1.70 |
| Building age, hidden | **1.83** | 2.60 |
| Dwelling type, hidden | **0.45** | 1.08 |
| Floor area, hidden | **0.87** | 1.04 |
| Energy rating, hidden | **1.42** | 2.08 |
| Deprivation, never used | 1.01 | 0.98 |
| Region, never used | 1.59 | 1.55 |

Average error in percentage points, weighted by homes. Sampling noise alone would give an error of about 1.03 for deprivation and 1.0 for region, even with a perfect model.

</details>

**Other limits**

- **Four characteristics only:** age, type, floor area and energy rating. Overcrowding, heating habits, ventilation, leaks and repairs all affect damp, but the certificates don't record them.
- **The 23% is the model's own expectation.** It needs testing against real inspections.
- **Coverage:** 2.86m of about 4m social homes. One in ten certificates pre-dates 2015.
- **Small gaps between councils** shouldn't be read as real until there are uncertainty ranges.
- **Areas only:** no address-level results are published, and areas with fewer than 10 homes are hidden.

## What's next

1. Add uncertainty ranges, to show which differences between councils are real.
2. Add overcrowding and climate data, to see what explains the regional gaps.
3. Test against real outcomes, if a landlord's inspection records or the survey's home-level data become available.

## Run it yourself

The dashboard runs from data already in this repository. Rebuilding the estimates needs the raw data, which isn't included.

<details>
<summary><b>Run the dashboard</b> (Node.js 20+)</summary>
<br>

```powershell
cd dashboard
npm install
(Get-ChildItem src\.observablehq\cache\data).ForEach({ $_.LastWriteTime = Get-Date })
npm run dev      # http://localhost:3000
npm run build    # static site in dashboard/dist
```

The third line tells the dashboard to use the saved data. Without it, a fresh copy tries to rebuild the data with Python.

Pushing changes under `dashboard/` to `main` [publishes the site](.github/workflows/deploy-dashboard.yml) to GitHub Pages.

</details>

<details>
<summary><b>Rebuild the estimates</b> (Python 3.11+, about 11 GB of disk space)</summary>
<br>

**1. Set up** (Windows PowerShell)

```powershell
py -3.13 -m venv .venv
.venv\Scripts\Activate.ps1
pip install -r requirements.txt
```

**2. Download the data.** Links and file names are in [docs/data-sources.md](docs/data-sources.md).

| Data | Save to |
|---|---|
| English Housing Survey live tables DA5101 and DA5102 | `data/raw/ehs_tables/` |
| Domestic energy certificates (zip) | `data/raw/epc/` |
| Indices of Deprivation 2025, File 7 | `data/raw/imd/` |
| LSOA 2021 boundaries, generalised | `data/raw/boundaries/` |
| ONS postcode to OA, LSOA, MSOA and LAD lookup (zip) | `data/raw/postcodes/` |

**3. Run the pipeline**

```powershell
python -m src.ingest.epc           # unpack the certificates (about 4 min)
python -m src.ingest.postcodes     # postcode to neighbourhood lookup
python -m src.features.epc         # latest certificate per social home, cleaned (about 6 min)
python -m src.geo.boundaries       # neighbourhood and council boundaries
python -m src.ingest.ehs_tables    # published damp rates
python -m src.models.fit_damp      # fit and validate the model
python -m src.score.score          # estimate the risk for every home
python -m src.score.aggregate      # summarise by area
```

**4. Refresh the outputs**

```powershell
python notebooks/build_notebooks.py --run   # notebooks
python reports/build_readme_figures.py      # images on this page (needs Edge or Chrome)
python -m pytest                            # tests
```

</details>

<details>
<summary><b>What's in each folder</b></summary>
<br>

| Folder | Contents |
|---|---|
| `src/` | The pipeline: `ingest`, `features`, `models`, `score`, `geo`, `dashboard` |
| `dashboard/` | The website: pages, D3 charts and the small area-level data files it reads |
| `notebooks/` | [Data audit](notebooks/01_data_audit.ipynb) and [model](notebooks/02_model.ipynb), with outputs |
| `reports/` | [Write-up](reports/write-up.md) and figures |
| `docs/` | [Data sources](docs/data-sources.md), [published benchmarks](docs/benchmarks.md) and [design notes](docs/design.md) |
| `tests/` | Automated tests |
| `data/` | Raw and processed data, not committed |

</details>

## Data and credits

English Housing Survey, Energy Performance Certificates and English Indices of Deprivation 2025 (Ministry of Housing, Communities and Local Government); postcode lookup and boundaries (Office for National Statistics).

<sub>Contains public sector information licensed under the Open Government Licence v3.0. Contains OS data © Crown copyright and database right. Contains Royal Mail data © Royal Mail copyright and database right. Contains National Statistics data © Crown copyright and database right.</sub>

**Ben Hobbs**, data analyst · [GitHub](https://github.com/BHobbs-0)
