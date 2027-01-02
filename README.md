# KuroMS Ironman Tool

A fan-made SCS-first webapp for KuroMS Ironman and Regular players: plan Superior Chaos Scroll (SCS) rolls, check whether to keep a roll, reference Watt-to-stat tradeoffs, support damage range, Power, farming yield, and boss kill-time calculations, and (in Regular mode) track Hyper ETC prices in Perfect Pitch.

**Live website:** [kuroms-ironman.pages.dev](https://kuroms-ironman.pages.dev)  
**Current version: `v4.0.0`**

![KuroMS Ironman Tool promotional graphic](assets/promo/kuroms-tool-promo.webp)

## Features

| Area | Highlights |
| :--- | :--- |
| **Ironman / Regular mode** | Shareable mode URLs and mode-specific tools; Regular adds SCS Market, Hyper Prices, and Player Ranking, uses manual-only Farming DPM, and hides Boss Calculator; Ironman adds Boss Calculator and Ironman Ranking. |
| **SCS Optimizer** | Guided SCS planning with Quick Roll Calculator, threshold/batch planner, progression impact, and Deep Dive; physical Range or exact Magician Spell Power. |
| **SCS Market (Regular)** | Compare SCS market prices against self-generation cost, with Spell Power labels for Magician. |
| **My Character** | Panel stats and automatic job/mode attack buffs, Range/Power or Magician Spell Power, quick what-if calculators, and optional DPM bonuses. |
| **Character Lookup** | Read-only IGN lookup with Gear Progression audit, remake/fuse suggestions, Magician Spell Power, and Equipment Stats. |
| **Gear Catalogue** | Browse curated progression gear by Crafted / Boss drops / Non-boss, set/boss, item category, and class; search/filter, deep-link items, and preview applicable Clean → Final/Fused prime stages with bundled icons and a blue sharp-cornered in-game-style stat window. |
| **Farming Calculator** | Manual or calculated DPM with hourly yields, overkill comparison, target time, and leveling projection. |
| **Boss Calculator (Ironman)** | Manual or calculated boss DPM with kill-time estimate and time-limit comparison. |
| **Hyper Prices (Regular)** | Hyper 1/2/3 prices for all 40 jobs with listings, filters, and cached refresh. |
| **Rankings** | Ironman and Regular leaderboards with filters, infographics, and character lookup links. |
| **Guides** | Upgrade Priority, how the math works, Ironman Guide, and Quick Start. |
| **Convenience** | Local auto-save, JSON export, responsive light/dark UI, and inline help. |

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

Live site: [https://kuroms-ironman.pages.dev](https://kuroms-ironman.pages.dev)

The app is a static site suitable for Cloudflare Pages:

- **Build command:** `npm run build`
- **Build output directory:** `dist`
- **Node version:** `20`
- **SPA fallback:** `public/_redirects` rewrites `/ironman`, `/ironman/*`, `/regular`, and `/regular/*` to `/index.html` (status 200) so direct links and refreshes on nested mode routes work.
- **Analytics:** Cloudflare Web Analytics beacon is included in `index.html` via the project token (privacy-first page views/performance metrics), and is skipped on localhost/127.0.0.1 so local dev and tests do not pollute analytics.

## Documentation

### Guides
- [User guide](docs/guides/user-guide.md) — quick start walkthrough of every tab
- [Upgrade Priority](docs/guides/personal_upgrade_priority.md) — Lv.40 skills, Hypers, Legion, and Hyper Stat order
- [Legion bonuses](docs/game-knowledge/legion_bonuses.md) — job-specific Legion bonuses, max levels, and priority evaluation
- [Should you play Ironman?](docs/guides/should_you_play_ironman.md) — Ironman overview, pros/cons, and job advice

### Game knowledge
- [Damage formula](docs/game-knowledge/formula.md) — formulas behind damage range, skill damage, DPM, farming efficiency, Power, Magician Spell Power, and Hyper bonuses
- [Simulation & validation](docs/game-knowledge/simulation_mt.md) — worked example validating the formula against in-game observations
- [Kurobot Q&A](docs/game-knowledge/kurobot_qa.md) — reference notes from KuroMS chatbot answers
- [SCS optimization notes](docs/game-knowledge/scs.md) — background on Superior Chaos Scroll optimization
- [Gear RNG notes](docs/game-knowledge/gear_rng.md) — scrolling, crafting, leveling, and fusing ranges
- [Player progression](docs/game-knowledge/player_progression.md) — boss and gear progression path
- [Magician damage testing](docs/game-knowledge/magician_testing.md) — protocol for verifying the Magician damage pipeline
- [Experience notes](docs/game-knowledge/experience.md) — source notes and classic v83 experience table

### Project and data
- [Requirements](docs/requirements.md) — current feature specification
- [Versioning](docs/versioning.md) — release history and changelog
- [Experience table](data/experience.csv) — Lv 1–300 EXP requirements (Lv 201–279 estimated from the ~7.3% curve; Lv 280–299 exact in-game values)
- [Mob data](data/kuroms_mobs.csv) — bundled farming location data
- [Data directory](data/README.md) — curated gear RNG/fusing/progression datasets, Hyper job/item mapping, and individual item references (no full-database snapshots)

## Disclaimer

KuroMS Ironman Tool is an unofficial fan-made project and is not affiliated with KuroMS, MapleStory, Nexon, or their partners. Formulas and data are subject to change as the server is updated.
