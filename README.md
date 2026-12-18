# 🐷 FinCalculation: Penny Pals Financial & Investment Calculator Suite

A playful, retro-cartoon (Neo-Brutalist) web app with 14 financial calculators built for Indian investors. A **Flask** backend does the maths; **jQuery**, **Bootstrap 5** and **Chart.js** give you live sliders, charts and results.

Repository: https://github.com/7h3-h4k3r/FinCalculation

## Features

- **14 calculators** across four groups
  - Mutual Funds & Equity: SIP (with inflation adjustment), Step-Up SIP, Lumpsum, SWP, XIRR, CAGR
  - Fixed Income: FD (cumulative / payout), RD (quarterly vs monthly compounding), PPF
  - Interest & Loans: Simple Interest, Compound Interest, EMI with extra-prepayment savings
  - Goals & Inflation: Goal / Reverse SIP, Inflation Future Value
- **Live results**: sliders and number boxes with 150 ms debounce, preset pills (5Y, 10Y, 12%…), KPI cards, doughnut and growth charts
- **Indian number format**: `₹1,25,00,000` or short form `₹2.61 Cr` / `₹47.5 L` (toggle in the top bar)
- **Year-by-year ledger** with CSV download and Print / PDF
- **Saved Scenarios**: save, reload and delete calculations (SQLite)
- **Light / dark theme** remembered in `localStorage`
- **Edge-case guards**: 0% interest, SWP corpus depletion, non-converging XIRR, invalid PPF tenure

## Tech stack

Python 3 · Flask · Flask-SQLAlchemy (SQLite) · jQuery 3.7 · Bootstrap 5 · Chart.js 4

## Project structure

```
fincalc/
├── app.py              # Flask routes and API
├── calculators.py      # All financial maths
├── models.py           # SQLAlchemy Scenario model
├── requirements.txt
├── templates/index.html
└── static/
    ├── css/style.css
    └── js/app.js       # Calculator configs, charts, interactions
```

## Getting started

```bash
git clone https://github.com/7h3-h4k3r/FinCalculation.git
cd FinCalculation
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate
pip install -r requirements.txt
python app.py
```

Open http://127.0.0.1:5000

## API

| Method | Route | Purpose |
|---|---|---|
| GET | `/` | Dashboard |
| POST | `/api/calculate/<calc_type>` | JSON inputs in; KPIs, chart data and table out |
| GET | `/api/export/csv/<calc_type>?...` | Download the year-by-year schedule |
| GET / POST | `/api/scenarios` | List / save scenarios |
| DELETE | `/api/scenarios/<id>` | Delete a scenario |

`calc_type` is one of: `sip`, `stepup`, `lumpsum`, `swp`, `xirr`, `cagr`, `fd`, `rd`, `ppf`, `si`, `ci`, `emi`, `goal`, `inflation`.

Example:

```bash
curl -X POST http://127.0.0.1:5000/api/calculate/sip \
  -H "Content-Type: application/json" \
  -d '{"amount": 10000, "rate": 12, "years": 15}'
```

## Roadmap

- [ ] SIP + SWP combined planner
- [ ] KVP / SCSS / SSY estimators
- [ ] XIRR dynamic row builder
- [ ] Side-by-side scenario comparison

## Disclaimer

All projections are illustrative estimates, shown pre-tax and pre-exit-load. They are not financial advice.