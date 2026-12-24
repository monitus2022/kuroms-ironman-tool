# KuroMS Ironman Tool

A fan-made webapp for KuroMS Ironman players: calculate estimated damage range and Power, model farming yield, estimate boss kill time, simulate DPM, and explore future Superior Chaos Scroll optimization.

**Current version: `v1.1.1`**

## Features

- **My Character** — persistent character setup with class/weapon selection, stat inputs, estimated range and Power, off-hand Power exclusions, Hyper skills/stat, Guild skills, Job skills, and Gear bonuses.
- **Farming Calculator** — calculate DPM from skills or enter in-game DPM manually, estimate kills/min and hourly EXP/PP/ETC drops, compare theoretical vs overkill-adjusted yields, and estimate target completion time.
- **Boss Calculator** — calculate boss DPM and estimated kill time, compare against the 20-minute boss time limit, or enter in-game DPM manually.
- **DPM simulation** — optional on-demand Monte Carlo simulation with distribution chart.
- **Local persistence** — all inputs auto-save in browser `localStorage` with schema migration support.
- **JSON export** — copy current calculator inputs for local testing.
- **Responsive UI** — light cream/red/gold theme with clickable/hover help hints.

## Tech Stack

- React 19
- TypeScript 5
- Vite 6
- Vitest

## Getting Started

Node.js 20 or newer is recommended.

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

### Scripts

| Command | Purpose |
| :--- | :--- |
| `npm run dev` | Start local development server |
| `npm run build` | Type-check and build production bundle to `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm test` | Run the Vitest test suite |

## Deployment

The app is a static site suitable for Cloudflare Pages:

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Node version:** `20`

## Documentation

- [Damage formula](docs/formula.md) — formulas behind damage range, skill damage, DPM, farming efficiency, Power, and Hyper bonuses
- [Simulation & validation](docs/simulation.md) — worked example validating the formula against in-game observations
- [Kurobot Q&A](docs/kurobot_qa.md) — reference notes from KuroMS chatbot answers
- [SCS optimization notes](docs/scs.md) — background on Superior Chaos Scroll optimization
- [Requirements](docs/requirements.md) — current feature specification
- [Mob data](docs/kuroms_mobs.csv) — bundled farming location data

## Versioning

### v1.1.1 — Power multiplier and UX fixes

- Added Weapon attack multiplier to Power off-hand exclusions with Ironman default `1.144` and WATK buff examples
- Placed all five off-hand exclusion fields in one row
- Updated Casts/min hint to explain opening the meter with F12 and pressing SWITCH
- Target estimator now shows minutes when estimated time is under 1 hour
- Removed the Effective mastery helper line
- Added footer version number and update date
- Removed Semantic Versioning mention from README

### v1.1.0 — Overkill-adjusted farming estimate

- Added deterministic overkill-adjusted DPM and farming yield estimates
- Added row-by-row theoretical vs overkill-adjusted comparison table (DPM, KPM, hourly EXP/PP/ETC)
- Added overkill math to the formula docs and in-app math dialog, with a help hint in Farming Results
- Paired Farming Location yield stats with their matching EXP/PP/ETC rate multipliers and equal-height boxes
- Clarified Farming Results with DPM by skill and theoretical vs adjusted sections

### v1.0.1 — Clarifications and disclaimers

- Added overkill disclaimer to Farming Results
- Added theoretical/under-testing disclaimer for stat-based DPM calculations
- Added Nexon copyright notice to the site footer

### v1.0.0 — Initial public release

- Separate **My Character** page and calculator tabs
- Farming Calculator with Calculate DPM and Let me input my DPM modes
- Boss Calculator with Calculate DPM, Let me input my DPM, kill time, and 20-minute limit comparison
- Hyper skills/stat, Guild skills, Job skills, and Gear damage bonuses
- Skill breakdowns with short DPM and `% of total` contribution columns
- Manual Monte Carlo DPM simulation
- Top-right Copy input JSON export
- Persistent localStorage state with migrations and numeric input validation
- Requirements documentation and responsive UI polish

## Disclaimer

KuroMS Ironman Tool is an unofficial fan-made project and is not affiliated with KuroMS, MapleStory, Nexon, or their partners. Formulas and data are subject to change as the server is updated.
