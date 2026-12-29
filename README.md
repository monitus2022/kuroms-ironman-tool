# KuroMS Ironman Tool

A fan-made SCS-first webapp for KuroMS Ironman players: plan Superior Chaos Scroll (SCS) rolls, check whether to keep a roll, reference Watt-to-stat tradeoffs, and support damage range, Power, farming yield, and boss kill-time calculations.

**Live website:** [kuroms-ironman.pages.dev](https://kuroms-ironman.pages.dev)  
**Current version: `v2.13.8`**

![KuroMS Ironman Tool promotional graphic](assets/promo/kuroms-tool-promo.webp)

## Features

- **My Character** — persistent character setup with class/weapon selection, stat inputs, estimated range and Power, off-hand Power exclusions, **Quick Range Calculator** for testing attribute/Watt increases, Hyper skills/stat, **Legion bonuses** (Wild Hunter Final Damage, Lv 5 max +5% additive to the Final Damage pool), Guild skills, **Buffs & passives** (always-on Kuro's Blessing `+5%` Boss Damage and default-on Soul Splitter `+10%` Boss Damage toggle for Ironman players or parties with a Shade), **Skill multipliers** (combined class skills/passives and custom attack-time effects with per-row **Boss only** toggle, marking Combat Orders and Holy Shield as Ironman defaults), and Gear bonuses. First-time onboarding requires main stat, Weapon attack, Mastery %, Crit rate %, and Crit damage %.
- **Character Lookup** — read-only public KuroMS character lookup by IGN: profile/EXP, Ironman and grinding summary, and two views for the loaded character. **Gear Progression** (default) detects the current progression stage from equipped gear, recommends the next boss, compares each gear piece against theoretical unfused/fused prime stats with a per-item fused toggle, sortable sticky audit table, maximum-range-gain column, and remake/buy suggestions weighted by the looked-up character stats, equipment totals, Maple Warrior / Monkey Warrior dropdown, and lookup Watt buffs. **Equipment Stats** (secondary) shows one table starting with the character-card base stats row followed by gear plus stat-bearing cosmetic/pet items, an item-only total row, and the Range Gain Basis breakdown; incomplete scroll slots show a compact `used/total` badge (e.g. `13/15`) while fully scrolled gear shows none. Equipment stats are never treated as final character stats or copied into My Character.
- **Ironman Ranking** — combined Hardcore + Fallen leaderboard for Lv 280+ endgame Ironmen, with name search, status filter, Lv 280+ / Lv 291+ level toggle, base-class or individual-job filtering (e.g. All Thieves or Shadower), pagination, a **Look up** action for solo players, and a **View infographics** sub-view with horizontal bar charts for job, guild, and level distribution. An **Include Group Ironman** toggle (default Off for fast loading) fetches Group Ironman groups on demand and merges them into the current ranking; group rows use a third status tag, have no Look up button or guild data, and show an italic Ironman group name in the **Guild / Ironman Group** column that opens a group-details popover; the guild chart covers solo players only.
- **Farming Calculator** — calculate DPM from skills or enter in-game DPM manually, estimate kills/min and hourly EXP/PP/ETC drops, compare theoretical vs overkill-adjusted yields, estimate target completion time, project leveling progress from current level/EXP for any farming duration, show a larger KuroDB monster icon centered above the mob selector, and show bundled KuroDB item icons next to ETC drops side by side in one row (with a shared generic **H** icon for Hyper 1/2/3 labels).
- **Boss Calculator (Beta)** — calculate boss DPM and estimated kill time, compare against the 20-minute boss time limit, or enter in-game DPM manually. Single-target formula is still in beta.
- **SCS Optimizer** — default landing tab organized as numbered step rows: **Step 0** character setup (disappears after saving), **Step 1** SCS tier, slots to fill, PP budget with the **Watt-to-main-stat reference** beside it, **Step 2** Loose (Top N by range gain) vs Strict (threshold filter) path, **Step 3** **Scroll Outcome Matrix** on the left and **Batch SCS Planner** outcome on the right (expected PP, budget chance, selected roll quality, range gain, by-product waste), and **Step 4** progression impact. Deep Dive contains Roll Checker, Weapon Attack Buffs, Budget & Settle Advisor, Scroll Outcomes, Active Thresholds, Compare Two Thresholds, SCS Simulation, and Value Threshold Options.
- **For Regulars** — regular-server SCS market comparison: compare market price against self-generation PP cost, see break-even price, savings, and verdict.
- **DPM simulation** — optional on-demand Monte Carlo simulation with distribution chart.
- **Local persistence** — all inputs auto-save in browser `localStorage` with schema migration support.
- **JSON export** — copy current calculator inputs for local testing.
- **Responsive UI** — light cream/red/gold theme with clickable/hover help hints, DPM contribution bars, progress meters, and charts for faster scanning.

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

## Documentation

- [Damage formula](docs/formula.md) — formulas behind damage range, skill damage, DPM, farming efficiency, Power, and Hyper bonuses
- [Simulation & validation](docs/simulation.md) — worked example validating the formula against in-game observations
- [Kurobot Q&A](docs/kurobot_qa.md) — reference notes from KuroMS chatbot answers
- [SCS optimization notes](docs/scs.md) — background on Superior Chaos Scroll optimization
- [Requirements](docs/requirements.md) — current feature specification
- [User guide](docs/user-guide.md) — quick start walkthrough of every tab
- [Versioning](docs/versioning.md) — release history and changelog
- [Player knowledge brief](docs/player-knowledge.md) — game and player-perspective brief for UI/UX testing
- [Experience table](data/experience.csv) — Lv 1–300 EXP requirements (Lv 201–279 estimated from the ~7.3% curve; Lv 280–299 exact in-game values)
- [Experience notes](docs/experience.md) — source notes and classic v83 experience table
- [Mob data](data/kuroms_mobs.csv) — bundled farming location data
- [Data directory](data/README.md) — curated gear RNG/fusing/progression datasets and individual item references (no full-database snapshots)

## Disclaimer

KuroMS Ironman Tool is an unofficial fan-made project and is not affiliated with KuroMS, MapleStory, Nexon, or their partners. Formulas and data are subject to change as the server is updated.
