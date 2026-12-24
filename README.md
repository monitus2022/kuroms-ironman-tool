# KuroMS Ironman Tool

A fan-made webapp for KuroMS Ironman players: calculate estimated damage range and Power, model farming yield, estimate boss kill time, simulate DPM, and optimize Superior Chaos Scroll (SCS) rolls.

**Live website:** [kuroms-ironman.pages.dev](https://kuroms-ironman.pages.dev)  
**Current version: `v2.2.1`**

## Features

- **My Character** — persistent character setup with class/weapon selection, stat inputs, estimated range and Power, off-hand Power exclusions, Hyper skills/stat, Guild skills, Job skills, and Gear bonuses.
- **Farming Calculator** — calculate DPM from skills or enter in-game DPM manually, estimate kills/min and hourly EXP/PP/ETC drops, compare theoretical vs overkill-adjusted yields, estimate target completion time, and project leveling progress from current level/EXP for any farming duration.
- **Boss Calculator** — calculate boss DPM and estimated kill time, compare against the 20-minute boss time limit, or enter in-game DPM manually.
- **SCS Optimizer** — compare roll outcomes, analyze thresholds by rank, value, and percentage of max, compare two thresholds, plan **Finish gear** with a practical broad target or **Min-Max chase** with Top 1–6 range/PP comparison, estimate progression impact, compare regular-server market prices against self-generation costs, simulate scrolling outcomes and PP cost, and estimate farming time to fund SCS rolls.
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
- [Player knowledge brief](docs/player-knowledge.md) — game and player-perspective brief for UI/UX testing
- [Experience table](docs/experience.csv) — Lv 1–300 EXP requirements (Lv 201–279 estimated from the ~7.3% curve; Lv 280–299 exact in-game values)
- [Experience notes](docs/experience.md) — source notes and classic v83 experience table
- [Mob data](docs/kuroms_mobs.csv) — bundled farming location data

## Versioning

### v2.2.1 — Quick Start guide and SCS Advisor clarity

- Added in-app **Quick Start** guide modal with six visual sections covering setup, Farming, Boss, SCS Results/Deep Dive, color meanings, and FAQ
- Placed **Quick Start** next to the My Character tab with a distinct green background
- Added matching `docs/user-guide.md` and linked it from README
- Clarified SCS Advisor recommendations with **Top N by range gain** labels and inline Top N explanation
- Added prominent **Apply & view all viable SCS combinations** action below the Advisor result to apply the policy, open Deep Dive, scroll to Scroll Outcomes, and show a confirmation notice
- Added `docs/player-knowledge.md` player-perspective brief for UI/UX testing
- Fixed high-priority UX report findings: consistent overkill-adjusted rate basis and labels across Farming target estimates and SCS farming-time planning; restored exact in-game Lv 280–299 EXP values after confirming Lv 291→292 = `323,736,017,920,234` EXP; inline accepted-roll chips for Top N recommendations; clearer distinction between average PP to finish and budget needed for a finish chance; and whole-cast step explanation with zero-display normalization in SCS Progression Impact
- Clarified My Character WATK buff scope and pre-buff off-hand WATK exclusions with live conversion note; missing inputs now show `—` with prompts and Power clamps at `0`; fixed Leveling Estimator post-level-up legend/note and aligned the Boss 20m limit marker with exact accessible meter text
- Improved SCS workflow clarity: **Use recommendation / Use target** now shows an inline confirmation on Results; **Apply & view all viable SCS combinations** enables only the matching threshold marker color with a banner; Scroll Outcomes defaults to explicit roll labels (`+attr/+WATK`) with compact colored corner dots instead of crammed text symbols
- Improved simulation and number clarity: removed redundant Short DPM table columns, rounded compact labels meaningfully (e.g. `2.8b`, `3.64b`), replaced vague Farming simulation labels with plain language and aligned chart median labels, and labeled SCS simulation costs/range as finished-run stats with failed-run exclusion and middle-90% explanations
- Added **Advisor goal** modes: **Finish gear** (default, broad practical cutoff `+16/+9 or better` or Recommend threshold) and **Min-Max chase** with Top N selector 1–6 (default 4) and a comparison table showing each Top k row's added roll, range increase per scroll, total range increase, average PP per scroll, and average total PP; Progression Impact follows the Min-Max Top N policy
- Clarified remaining UI/UX items: budget source toggle above a labeled amount input, `% of max` help hints/examples, tiny nonzero chances show `<0.01%`, Deep Dive active-threshold context note, readable range gain per `10,000 PP`, clearer Value Threshold Options table/legend and taller scroll areas, Boss HP preview/help/missing-HP prompt, and 20-minute boss milestone note in Progression Impact
- Added the live site link `https://kuroms-ironman.pages.dev` to README and a GitHub icon link in the webpage footer pointing to the repository, with adjacent `Site made by IGN:Eclair` credit

### v2.2.0 — Leveling estimator and visual refresh

- Clarified SCS Advisor recommendations with **Top N by range gain** labels and inline Top N explanation, without needing Deep Dive
- Added **Apply & view all viable SCS combinations** below the Advisor result to apply the policy and jump to the marked Scroll Outcomes grid in Deep Dive with a confirmation notice
- Added an in-app **Quick Start** guide modal covering character setup, Farming, Boss, SCS Results/Deep Dive, color meanings, and FAQ; added a matching `docs/user-guide.md`
- Added **Leveling Estimator** to Farming Calculator using the Lv 1–300 experience table
  - Inputs current level, current EXP %, and farming duration (default 1 hour)
  - Uses overkill-adjusted EXP / hour when available, otherwise theoretical or manual EXP / hour
  - Shows total EXP gained, levels gained, final level, final EXP %, remaining EXP to next level, and 1-hour projection when duration differs from 1
  - Carries EXP across multiple level-ups and caps at Lv 300
  - Progress bar splits existing EXP (blue) and gained EXP (green) with legend
  - Notes that level-up +5 main stat DPM/farming gain is ignored as negligible at high levels
- Added `docs/experience.csv` and experience table documentation
- Added visual refresh to reduce text-heavy scanning:
  - DPM contribution bar charts in Farming and Boss Results
  - Overkill efficiency meter
  - Boss kill-time meter against the 20-minute limit with limit marker
  - Character used-stat distribution bars
  - SCS completion-chance meters and confidence planner card grid
- Replaced Budget & Settle Advisor's wide confidence table with compact responsive confidence cards
- Persisted leveling inputs with older-v15 state fallbacks

### v2.1.0 — Budget advisor, fixed targets, and progression impact

- Added **Budget & Settle Advisor** with Fixed target first/default (perfect `+20/+10`) and Recommend modes, evaluating unique value/top-N policies; expected total range gain shows both absolute and total percentage increase
- Added PP budget / Farming hours toggle using saved Farming Calculator PP/hour as the effective budget across SCS budget checks
- Added confidence PP and farming-time planner plus two-line-header recommendation table by confidence target and Use target/Use recommendation action
- Added same shared WATK buff checkboxes to the SCS Optimizer first panel next to the Weapon attack multiplier, synchronized with My Character
- Split SCS Optimizer into **Results** (default: Budget & Settle Advisor, Progression Impact, Market Comparison) and **Deep Dive** (Scroll Outcomes, Active Thresholds, Compare Two Thresholds, SCS Simulation, Threshold Options) sub-tabs below shared Inputs; moved the PP budget / Farming hours source toggle into shared Inputs
- Added **SCS Progression Impact** translating average accepted rolls into range, overkill-adjusted farming DPM/KPM/PP/EXP/ETC, theoretical boss DPM/kill time, and farming payback hours
- SCS Progression Impact automatically follows the current Budget & Settle Advisor fixed target or recommendation; Deep Dive Compare/Active Thresholds add `View progression impact` pin buttons that open the pinned policy on Results with a `Follow Advisor` reset
- Manual calculator modes show `—` with hints for progression impact
- Persisted budget mode/hours, advisor confidence/goal/target settings with older-v15 fallbacks
- Added domain tests for policy candidates/recommendations, confidence budgets, and progression metrics

### v2.0.0 — SCS Optimizer release

- Added the full **SCS Optimizer** tab using saved character stats and Weapon attack multiplier
- Added Scroll Outcomes heatmap with Range increase, `%` increase, and `% of max (20/10)` views, value and rank threshold markers, and clickable legend toggles
- Added Active Thresholds controls and ranked combinations table with `% of max (20/10)`, including threshold by percentage of max with purple markers and legend toggle
- Added **By % of max** threshold type to Deep Dive Compare Two Thresholds and SCS Simulation policy selector
- Color-coded threshold types consistently across Active Thresholds controls/table and Compare Two Thresholds controls/comparison columns (blue rank, green value, purple % of max)
- Split Scroll Outcomes display-mode controls and threshold legend toggles into two rows and defaulted the percentage-of-max threshold to 100%
- Added Compare Two Thresholds for comparing value and rank acceptance policies with PP costs, budget chance, range gain, gain per PP, and farming time
- Added manual-run SCS Simulation with PP cost and final damage range gain distributions
- Added Regular Server Market Comparison against self-generation cost for this roll or better
- Added collapsible Threshold Options table sorted by expected PP per scroll
- Replaced the manual off-hand Weapon attack multiplier with My Character WATK buff checkboxes: Echo of Hero, Call of the Wild, and Empress's Prayer (default Ironman multiplier `1.144`)
- Applied the derived WATK multiplier to off-hand Power exclusions and SCS attack gains
- Clarified My Character inputs as final in-game panel values after buffs and multipliers
- Added SCS formulas and market comparison notes to documentation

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
- Skill breakdowns with `% of total` contribution columns and compact rounded DPM labels in contribution charts
- Manual Monte Carlo DPM simulation
- Top-right Copy input JSON export
- Persistent localStorage state with migrations and numeric input validation
- Requirements documentation and responsive UI polish

## Disclaimer

KuroMS Ironman Tool is an unofficial fan-made project and is not affiliated with KuroMS, MapleStory, Nexon, or their partners. Formulas and data are subject to change as the server is updated.
