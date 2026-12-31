# KuroMS Ironman Tool

A fan-made SCS-first webapp for KuroMS Ironman and Regular players: plan Superior Chaos Scroll (SCS) rolls, check whether to keep a roll, reference Watt-to-stat tradeoffs, support damage range, Power, farming yield, and boss kill-time calculations, and (in Regular mode) track Hyper ETC prices in Perfect Pitch.

**Live website:** [kuroms-ironman.pages.dev](https://kuroms-ironman.pages.dev)  
**Current version: `v3.4.11`**

![KuroMS Ironman Tool promotional graphic](assets/promo/kuroms-tool-promo.webp)

## Features

| Area | Highlights |
| :--- | :--- |
| **Ironman / Regular mode** | Top-right mode switch with shareable `/ironman/...` and `/regular/...` URLs; `/` returns to the last-used mode. Regular mode brands the app **KuroMS Regular Tool**, opens on **SCS Optimizer** (same default landing as Ironman, avoiding a market API call on every visit), puts Regular-only **SCS Market** second and **Hyper Prices** third, includes **Player Ranking**, uses manual DPM only for Farming with no mode selector row, and hides Boss Calculator and Ironman Ranking. |
| **Hyper Prices (Regular)** | All 40 jobs × Hyper 1/2/3 always listed with base-class **Category** filter and fixed category sort (default Warrior → Pirate, then job ID order), median, lowest, maximum, listing count, stock, and expandable shop listings with FM room; PP only, 15-minute cache, manual refresh with cooldown, stale-cache fallback. |
| **SCS Optimizer** | Guided Steps 0–4: character setup (including Magician INT/Matt) → tier/slots/PP budget + Watt-to-stat or Magician Matt-to-INT reference + **Quick Roll Calculator** → Loose (Top N by range or Spell Power gain) or Strict threshold path → scroll outcome matrix + batch planner → progression impact. Bottom **Deep Dive** toggle adds Roll Checker, Outcome Explorer, Threshold Lab, Value Thresholds, and Advanced Policy Explorer. Magician uses exact Spell Power throughout; Calculate DPM remains unavailable for Magician. |
| **Farming Calculator** | Manual DPM (default; Regular mode manual only) or skill-based DPM, hourly EXP/PP/ETC yields, overkill comparison, target time, leveling projection, and KuroDB mob/ETC icons. |
| **Boss Calculator (Ironman only)** | Manual or skill-based boss DPM, estimated kill time, and 20-minute time-limit comparison; hidden in Regular mode. |
| **Character Lookup** | Read-only IGN lookup with Gear Progression audit/remake/fuse suggestions, automatic job attack buffs, mode-aware buff settings (Ironman fixed automatic; Regular controls), Magician Spell Power support with a visible formula card, and Equipment Stats. |
| **Ironman Ranking** | Lv 280+ Hardcore/Fallen leaderboard, optional Group Ironman, filters, infographics, and character lookup links. |
| **Player Ranking (Regular)** | Lv 280+ combined Regular/Hardcore/Fallen leaderboard with status/level/class filters, infographics, and character lookup links; no Group Ironman logic. |
| **My Character** | **Essential stats** including Job (automatic individual job buffs in both modes; Ironman also always applies Call of the Wild + Empress's Prayer; Regular keeps party checkboxes for Call of the Wild / Empress's Prayer and automatic Echo of Hero fallback), optional **Quick Range Calculator** for physical classes in both modes (above Damage bonuses), **Magician static Spell Power** and **Quick Spell Power Calculator** using INT and Magic attack (Matt) with the 10,000 INT breakpoint, optional Power exclusions, and **Damage bonuses** required only for Calculate DPM (Ironman mode). Regular mode hides Damage bonuses only. Magician SCS and SCS Market use Spell Power with automatic Blaze Wizard +3% / Battle Mage +7% Magic ATT job buffs; Calculate DPM shows a not-yet-available notice for Magician. |
| **SCS Market (Regular)** | **Market vs Self-Generation** price comparison against self-generation cost with an SCS tier selector synced with SCS Optimizer and Spell Power gain labels for Magician; shown only in Regular mode. |
| **Guides** | Hover the Guides nav button to open Upgrade Priority, How the math works, or Ironman Guide in both modes; Quick Start opens from the header. |
| **Convenience** | Local auto-save with schema migration, JSON export, responsive light/dark UI, and inline help hints. |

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
