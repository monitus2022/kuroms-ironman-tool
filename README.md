# KuroMS Ironman Tool

A fan-made SCS-first webapp for KuroMS Ironman players: plan Superior Chaos Scroll (SCS) rolls, check whether to keep a roll, reference Watt-to-stat tradeoffs, and support damage range, Power, farming yield, and boss kill-time calculations.

**Live website:** [kuroms-ironman.pages.dev](https://kuroms-ironman.pages.dev)  
**Current version: `v2.5.1`**

## Features

- **My Character** — persistent character setup with class/weapon selection, stat inputs, estimated range and Power, off-hand Power exclusions, **Quick Range Calculator** for testing attribute/Watt increases, Hyper skills/stat, Guild skills, **Buffs & passives** (always-on Kuro's Blessing `+5%` Boss Damage and default-on Soul Splitter `+10%` Boss Damage toggle for Ironman players or parties with a Shade), **Skill multipliers** (combined class skills/passives and custom attack-time effects with per-row **Boss only** toggle, marking Combat Orders and Holy Shield as Ironman defaults), and Gear bonuses. First-time onboarding requires main stat, Weapon attack, Mastery %, Crit rate %, and Crit damage %.
- **Character Lookup** — read-only public KuroMS character lookup by IGN: profile/EXP, Ironman and grinding summary, and one equipment stat table starting with the character-card base stats row, followed by gear plus stat-bearing cosmetic/pet items and an item-only total row. Equipment stats are never treated as final character stats or copied into My Character.
- **Farming Calculator** — calculate DPM from skills or enter in-game DPM manually, estimate kills/min and hourly EXP/PP/ETC drops, compare theoretical vs overkill-adjusted yields, estimate target completion time, and project leveling progress from current level/EXP for any farming duration.
- **Boss Calculator (Beta)** — calculate boss DPM and estimated kill time, compare against the 20-minute boss time limit, or enter in-game DPM manually. Single-target formula is still in beta.
- **SCS Optimizer** — default landing tab. Results applies the Deep Dive blue/green/purple threshold color coding (blue rank/top roll, green value threshold, purple % of max) across Roll Checker, Advisor threshold summary/chips/rows, and Progression Impact. Check any roll with **Roll Checker** (verdict, rank, gain vs perfect +20/+10), see a **Watt-to-main-stat reference ratio** with approximate DPM gains from saved Farming/Boss rotations, compare roll outcomes, analyze thresholds by rank/value/% of max, plan **Finish gear** with a practical broad target or **Min-Max chase** with Top 1–6 range/PP comparison, estimate progression impact, compare regular-server market prices against self-generation costs, simulate scrolling outcomes and PP cost, and estimate farming time to fund SCS rolls.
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
- [Experience table](data/experience.csv) — Lv 1–300 EXP requirements (Lv 201–279 estimated from the ~7.3% curve; Lv 280–299 exact in-game values)
- [Experience notes](docs/experience.md) — source notes and classic v83 experience table
- [Mob data](data/kuroms_mobs.csv) — bundled farming location data
- [Data directory](data/README.md) — curated gear RNG/fusing/progression datasets and individual item references (no full-database snapshots)

## Versioning

### v2.5.1 — Kuro's Blessing, Soul Splitter, and Ironman defaults

- Added **Buffs & passives** in My Character: always-active **Kuro's Blessing** passive (+5% Boss Damage) and default-on **Soul Splitter** buff toggle (+10% Boss Damage for Ironman players or parties with a Shade; uncheck if you are a regular player and your party has no Shade), both included in Boss Damage calculations only
- Marked **Combat Orders** and **Holy Shield** as **Ironman default** skill multipliers while keeping them editable

### v2.5.0 — Character Lookup, Quick Range Calculator, and Round 2 UX fixes

- Added unified **Skill multipliers** in My Character combining class skills/passives and custom attack-time effects not reflected in stats, range, or standard damage bonuses (for example Combat Orders, Dagger Mastery, clone attacks, or monster debuffs); each row multiplies final damage independently, supports a per-row **Boss only** checkbox for single-target/bossing-only effects (ignored in Farming), and flows through Farming, Boss, SCS progression, Watt DPM reference, and simulations
- Added **Character Lookup** tab for read-only public KuroMS character lookup by IGN: persisted last IGN, profile/EXP, Ironman and grinding summary, and one equipment stat table with a first Character base-stats row, gear plus stat-bearing cosmetic/pet items, slot labels, single-line item names with `(+upgrades, lv.level)` suffix, item-only totals, a header that freezes at the top during vertical scrolling and follows horizontal table scrolling, inferred-main-stat column bolding (plus Watt or Matt), and collapsed no-stat cosmetic/pet lists
- Character Lookup warns that equipment stats exclude skill buffs, passives, and set effects, so the item-only total is never treated as final character stats or copied into My Character; failed lookups, timeouts, and missing players show inline errors
- Added **Quick Range Calculator** to My Character for persistent `+main stat` and `+pre-buff Watt` what-if tests, including live buff conversion, current/new min–max range, and average range gain
- Tightened first-time character setup to require **Mastery %, Crit rate %, and Crit damage %** in addition to main stat and Weapon attack, with consistent placeholders, required labels, a Mastery ×0.9 hint, and context-aware SCS/DPM badges
- Fixed Round 2 UX findings: Min-Max now shows **Completion chance within budget** for the selected Top N and per-row chance; Advisor totals now match **SCS Progression Impact** using one projected multi-slot range calculation; Watt Reference and math help clarify pre-buff SCS Watt with a plain-language DPM example
- Improved SCS workflow clarity: Min-Max rank labels are separated (`Top 1 · 1/66 accepted`), **Apply & view** scrolls to the Deep Dive tabs so the confirmation banner stays visible, roll-count singular labels are fixed, and `Average` / current policy names replace stale `Expected` / `Use` / `Settle` wording
- Improved accessibility: labeled My Character Mastery and Boss HP inputs, disabled the unused Advisor confidence selector in Fixed target mode, and removed the duplicate `% of max` help button
- Removed **Ancient Bow** from Bowman weapon options; only **Bow** and **Crossbow** are listed, and old saved Ancient Bow IDs fall back to Bow

### v2.4.2 — Roll Checker link, Scroll Outcomes default, and Discord contact

- Updated Roll Checker's **View full 66-outcome table in Deep Dive** link to switch to Deep Dive and scroll to the **Results / Deep Dive tab switcher** (showing the active Deep Dive tab) instead of jumping directly to Scroll Outcomes
- Added footer contact info with a Discord icon linking to `nostalgiaday` (`https://discord.com/users/nostalgiaday`), labeled `Contact: nostalgiaday`
- Removed the redundant Roll (+attr/+Watt) display toggle from Scroll Outcomes in Deep Dive and made **Range increase** the default view

### v2.4.1 — First-time character setup onboarding

- Added the first-time **Set up your character first** card at the top of SCS Optimizer and calculate-mode Farming/Boss whenever essential character fields are missing
- Inline form collects class, weapon, used stats, final-panel Weapon attack, and Mastery %; **Save character & continue** stays disabled until main stat, Weapon attack, and Mastery % are valid
- Submitting sets persisted `character.setupComplete`, hides the card, reveals the saved-character summary, updates results immediately, and keeps all values editable in My Character
- Existing saves with essential fields filled infer completion automatically so current users are not interrupted; explicit saved `setupComplete` values are preserved

### v2.4.0 — SCS-first Roll Checker, Watt reference, and UI polish

- Made **SCS Optimizer** the first tab and default landing page; header now leads with SCS planning; gave **My Character** a distinct blue tab style
- Added **Roll Checker** to SCS Results: choose `+attr/+Watt`, see take/pass verdict against current plan, rank out of 66, range increase, and difference vs perfect `+20/+10`; footer link jumps to the full 66-outcome table in Deep Dive
- Added **Watt-to-main-stat Reference** card with `1 SCS Watt ≈ X main stat`, range gain per `+1` main stat / SCS Watt, and Farming/Boss DPM gains from saved rotations
- Expanded **How the math works** with the Watt-to-stat ratio formulas and marginal rotation DPM scaling
- Renamed user-facing `WATK` / `Watk` terminology to **Watt** across the app and documentation
- Applied Deep Dive threshold colors through Results: blue rank/top roll, green value threshold, purple `% of max` across Roll Checker policy, Advisor summary/chips/rows, and Progression Impact
- Added **Beta** tag to the Boss Calculator tab
- Simplified Quick Start to a concise SCS-first four-step guide and updated `docs/user-guide.md`
- Removed the public webpage footer's GitHub link while retaining the `Site made by IGN:Eclair` credit

### v2.3.0 — UX clarity, Advisor goals, and site links

- Added **Advisor goal** modes: **Finish gear** (default, practical broad cutoff `+16/+9 or better` or Recommend threshold) and **Min-Max chase** with Top N selector 1–6 (default 4), a Top 1–6 comparison table showing each row's added roll, range increase per scroll and total, and average PP per scroll and total, plus Progression Impact following the Min-Max policy
- Fixed high-priority UX findings: unified overkill-adjusted rate basis and labels across Farming target time and SCS farming-time planning; restored exact in-game Lv 280–299 EXP requirements; inline accepted-roll chips for Top N; clearer distinction between Average PP to finish and Budget needed; and whole-cast step explanations plus zero-display cleanup in SCS Progression Impact
- Clarified My Character: Watt buff scope and pre-buff off-hand Watt exclusions with live conversion note; missing inputs now show `—` with prompts and Power clamps at `0`; removed orphan `Step 1` badge
- Fixed visual issues: Leveling Estimator post-level-up progress legend/note and Boss 20m limit marker alignment with exact accessible meter text
- Improved SCS workflow: **Use recommendation / Use target** shows inline confirmation; **Apply & view all viable SCS combinations** enables only the matching marker color; Scroll Outcomes defaults to explicit roll labels (`+attr/+Watt`) with compact colored corner dots
- Improved simulation and number clarity: removed redundant Short DPM columns; compact labels round meaningfully (`2.8b`, `3.64b`); Farming simulation uses plain-language labels with aligned median charts; SCS simulation labels finished-run stats, explains failed-run exclusion and middle 90% (P5–P95), and fixes chart labels/aria text
- Polished remaining player-facing items: budget source toggle above labeled input; `% of max` help hints/examples; tiny nonzero chances show `<0.01%`; Deep Dive active-threshold context note; range gain per `10,000 PP`; clearer Value Threshold Options table/legend; Boss HP preview/help/missing-HP prompt; 20-minute boss milestone note
- Added live site link `https://kuroms-ironman.pages.dev` to README, GitHub icon link in the webpage footer, and footer credit `Site made by IGN:Eclair`

### v2.2.1 — Quick Start guide and SCS Advisor clarity

- Added in-app **Quick Start** guide modal with six visual sections covering setup, Farming, Boss, SCS Results/Deep Dive, color meanings, and FAQ
- Placed **Quick Start** next to the My Character tab with a distinct green background
- Added matching `docs/user-guide.md` and linked it from README
- Clarified SCS Advisor recommendations with **Top N by range gain** labels and inline Top N explanation
- Added prominent **Apply & view all viable SCS combinations** action below the Advisor result to apply the policy, open Deep Dive, scroll to Scroll Outcomes, and show a confirmation notice
- Added `docs/player-knowledge.md` player-perspective brief for UI/UX testing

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
- Added `data/experience.csv` and experience table documentation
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
- Added same shared Watt buff checkboxes to the SCS Optimizer first panel next to the Weapon attack multiplier, synchronized with My Character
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
- Replaced the manual off-hand Weapon attack multiplier with My Character Watt buff checkboxes: Echo of Hero, Call of the Wild, and Empress's Prayer (default Ironman multiplier `1.144`)
- Applied the derived Watt multiplier to off-hand Power exclusions and SCS attack gains
- Clarified My Character inputs as final in-game panel values after buffs and multipliers
- Added SCS formulas and market comparison notes to documentation

### v1.1.1 — Power multiplier and UX fixes

- Added Weapon attack multiplier to Power off-hand exclusions with Ironman default `1.144` and Watt buff examples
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
