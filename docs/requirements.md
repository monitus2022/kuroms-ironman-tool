# App Requirements

> **Version:** v2.7.0
> **Status:** Released specification

The app is an SCS-first static webapp for KuroMS Ironman players with SCS optimization, farming, and boss damage tools, plus a read-only public character-info lookup. All user-entered values persist automatically in browser `localStorage` (current schema: `kuroms-ironman-tool-state-v18`, with automatic migration from older saved schemas).

## Navigation and pages

Top-level tabs (SCS Optimizer is first and the default landing page):

1. **SCS Optimizer** (default)
2. **Farming Calculator**
3. **Boss Calculator** (Beta tag on tab button — single-target formula not yet extensively tested in-game)
4. **Character Lookup** (includes **Equipment Stats** and **Gear Progression** views)
5. **My Character**

**Quick Start** remains next to My Character, which has a distinct blue tab-button style. Farming, Boss, and Character Lookup remain secondary tools; SCS Optimizer opens first on fresh loads.

### First-time character onboarding
- A **Set up your character first** card appears at the top of SCS Optimizer and of Farming/Boss when they are in Calculate DPM mode while required character inputs are missing and setup is not complete. My Character auto-marks setup ready once main stat, Weapon attack, Mastery %, Crit rate %, and Crit damage % are all filled, so filling them there removes the gate without a second save click.
- Tests main stat, Weapon attack, Mastery %, Crit rate %, and Crit damage % as essential; **Save character & continue** is disabled until all are greater than zero (Crit rate capped at 100).
- The inline card shows Base class, Weapon, used stat fields, Weapon attack (final panel), Mastery %, Crit rate %, and Crit damage % with required labels, `e.g.` example placeholders, and a panel Mastery ×0.9 note. Its badge reads `Required for SCS` on SCS Optimizer and `Character stats required for DPM` on Farming/Boss Calculate DPM modes.
- Submitting sets `setupComplete = true`, removes the card, reveals the normal saved-character summary, and immediately updates calculators. Bonuses, Watt buffs, Power exclusions, and later edits remain available in **My Character**.
- Setup readiness is also derived from the required fields being filled (main stat, Weapon attack, Mastery %, Crit rate %, Crit damage %); My Character sets `setupComplete = true` automatically when they are entered. On loading older saved state without `setupComplete`, filled essential fields infer `true`; fresh/empty state defaults to `false`. An explicit saved boolean is preserved in storage, and Reset to default returns to empty fields and the setup gate.

### Quick Range Calculator
- Card at the bottom of **My Character** below Damage Bonuses: inputs persistent `quickAddAttribute` (adds to selected class main stat) and `quickAddWatt` (pre-buff gear/SCS Watt; multiplied by active Watt buff multiplier before adding to final-panel Weapon attack).
- Shows current min–max range, new min–max range, average range gain (absolute + `%`), and applied increases including the converted panel Watt amount.
- Uses the character's current Class, Weapon, secondary stats, mastery, and active Watt buffs; prompts when essential base range inputs are missing.

### Character Lookup page
- Dedicated **Character Lookup** tab for a read-only public KuroMS character lookup by IGN. The search box keeps a local draft input; only a successful lookup writes `characterInfo.ign` to `localStorage` (schema v18 with v17 fallback), so failed searches show an inline error without replacing the last working IGN or the previously loaded card. A saved IGN auto-loads when the tab is opened if no fresh cached result is available, and successful lookups are cached in memory for 5 minutes. Gear Progression is the default internal view; Equipment Stats is the secondary view.
- Fetches the public character card from `https://playkuro.com/api/rankings/card/by-name/<URL-encoded IGN>` on explicit submit (or persisted-IGN auto-load). Handles empty IGN, 404 not found, timeout, network/server failures, and unexpected responses with inline messages; the lookup tab never changes My Character or calculator results. A note under the search bar warns that Group Ironman characters are not shared in the public lookup and cannot be found by IGN.
- Shows profile and progression summary: name, level/max level, mapped job name, guild/map when provided, EXP progress/remaining, fame/rank, Ironman bosses killed/deaths/start date, playtime, average EXP/day, estimated days to max level, last full week EXP, created date, and card generated timestamp.
- The equipment table starts with a highlighted **Character** row showing the character-card name and base stats (STR, DEX, INT, LUK); this row is shown as supplied by the API and is excluded from the equipment total. The Slot column stays frozen while horizontally scrolling, in both the table and its sticky header.
- Equipment rows combine gear plus cosmetic and pet items that have displayed stats: rows show slot label (including consistent numbered duplicate slots, `Spirit` / `Arcane Symbol` labels for applicable Other-slot items, and cosmetic/pet markers), single-line item name with compact `(+upgrades, lv.level)` suffix, and non-zero item stats. Slot cells wrap long labels instead of spilling into the Item column. Columns show STR, DEX, INT, LUK, Watt, Matt, Crit rate, Crit damage, and any extra stats, while omitting HP, MP, defenses, accuracy, avoidability, speed, and jump. A final **Equipment stat total** row sums each displayed stat column for equipment rows only. While scrolling down the page, the visual sticky header freezes at the top of the viewport, stays horizontally aligned with the table, and blocks click-through to body rows; the real header remains the accessible one. The highest of STR/DEX/INT/LUK is assumed to be the main stat; that entire column and Watt (or Matt when INT is highest) are bold in both the table and sticky header.
- Separately lists stat-free cosmetic items under a collapsed **Cosmetic items (no stats)** section and stat-free pet equipment under **Pet equipment (no stats)**.
- Equipment item stats are item-only and exclude skill buffs, passives, set effects, and other bonuses. A prominent warning callout below the table explicitly tells players not to enter the equipment total as final character stats and to enter the values shown in the in-game character info panel in My Character instead; the page never treats that total as final character stats and never imports or overwrites My Character, because those omitted effects mean item totals need not match actual in-game stats.

### Character Lookup — Gear Progression view
- **Gear Progression** is an internal view inside **Character Lookup** for read-only gear auditing from the same public character card lookup and saved IGN (`characterInfo.ign`); it has no separate top-level tab.
- Detects the current gear-based progression stage from equipped **boss equipment** only (boss drops and boss-crafted gear sets); non-boss items and their recommended timing do not advance the stage. Pink Bean is skipped as a progression step because it drops no boss equipment (crafting material only). Shows the stage name and next boss without raw order numbers (avoiding a numbering gap after skipping Pink Bean), plus evidence items.
- Audits each equipped gear piece against practical prime values (base roll max + max leveling + max absorption + max scrolling + superior gems + optional best-match fusion donor bonus). Slots with dedicated special scrolls use those static bonuses for prime instead of random MCS/SCS ceilings: Athena Pierce scrolls for Von Leon/Empress weapons, kataras, and Empress shields; Ruin's/Tyrant's for gloves; Ruin's/Forest's for earrings; Chaos Dragon, Fragment of Distorted Time, Advanced Gollux, and Fafnir/AbsoLab weapon scrolls where applicable. The gear audit table shows only the character's primary stat, secondary stat, and Watt/Matt, ordered STR/DEX/INT/LUK regardless of which stat is primary; each stat cell shows current → selected prime (gap) with base roll range on hover, and clicking a prime value opens a breakdown dialog listing only non-zero contributors (base roll, leveling, absorption, scrolling source/slots, superior gems, optional fusion donor bonus) and the total, with all rows visible and no internal popover scrolling.
- Fusible gear pieces have a per-item **Fused** toggle that switches the gap, Gear % percentile, and ranking to the fused prime. Fused is automatically checked for fusible items when the current item's Watt/Matt is strictly higher than its unfused prime attack (other stats are ignored); an explicit manual toggle is stored per IGN and overrides that automatic default. The gear audit table shows each item's signed net **Range gain** (positive = upgrade, negative = loss if replaced; matching suggestion ranking) and **Gear %** column (max-range-weighted progress from absolute base-roll minimum 0% to selected prime 100%, raw stat-point fallback when range weights are unavailable, clamped 0–100%), supports click-to-sort column headers plus a visible **Sort by** column dropdown and **Ascending / Descending** direction button above the table (synced with header clicks; default gear order), keeps its header fixed at the top while scrolling like Equipment Stats, and freezes the Slot column while horizontally scrolling (including the sticky header). The pinned Gear Audit header uses real interactive sort buttons wired to the same sort state, remains aligned with horizontal scrolling, and blocks click-through into rows. Range gain estimates the net maximum-range replacement change using the looked-up character's public card: base stats boosted by the selected Maple Warrior / Monkey Warrior level dropdown (Lv 10–50 = 5–25%; default Lv 50) plus displayed equipment stats sum, gear Watt/Matt sum with independent Character Lookup Watt buff toggles (Echo of Hero / Call of the Wild / Empress's Prayer; Call/Empress default on because Ironman @buffme provides them), equipped weapon multiplier, and no assumed job mastery. Negative gaps subtract from the change. Other passives/set bonuses are not invented. Equipment Stats displays the full Range Gain Basis list for transparency. When the character basis cannot be estimated, it falls back to the signed unweighted raw stat change, disables the Maple/buff settings controls, and shows the specific reason (unsupported job formula, missing weapon, or missing stats) near the top of Gear Audit. Unknown/unreleased items or unknown roll ranges show **Prime unknown** rather than fabricated gaps. Gear % can show 100% alongside a negative Range gain when current weighted stats already meet or exceed prime.
- Top summary layout places **Progression Review** on the left (three vertically stacked boxes: detected stage, next boss recommendation, gear pieces checked) and **Remake / Buy Suggestions** on the right, collapsing to one column on narrower screens. Suggestions rank by net estimated maximum range gain (or signed raw stat change fallback), list only net-positive upgrades, and always assume remaking gear on Ironman or buying a new copy on regular servers (no rescroll recommendation). The gear range settings wrap cleanly as grouped Maple field and buff-checkbox units on narrow widths.
- Progression Review includes a **View full path / Hide full path** toggle (`aria-expanded`/`aria-controls`) that expands a full-width **Full Progression Path** timeline above Gear Audit. The timeline is visible by default on first use; the user's hide/show decision persists globally in browser state (`characterInfo.showGearProgressionTimeline`) across reloads, tabs, and characters. The timeline lists stages from Blackgate gear through Damien, skips Pink Bean (with a footer note explaining it drops no boss equipment), shows no raw progression order numbers, groups Crimson Root Abyss as one node listing Crimson Queen / Von Bon / Chaos Pierre / Chaos Vellum, and marks nodes Completed, Current (`Starting point`, `You are here`, CRA `In progress` / `Complete`), Next, or Future. Current CRA shows all six required pieces with equipped/missing states and recommended next CRA bosses; Lotus and Damien carry an **Upcoming** badge from the curated `upcoming` flag. Wide layouts use an inner horizontal scroll rail without page overflow; narrow layouts stack vertically. Native title tooltips list key drops for boss nodes.

Skills/rotations belong to the calculator tabs because farming and boss rotations are different. Stored Character data is shared by Farming (Calculate DPM mode) and Boss calculations.

## My Character page

### Character inputs
1. Base class input: Warrior, Bowman, Thief, Pirate (Melee), Pirate (Ranged). Magician is excluded because its damage formula is customized/unknown.
2. Weapon selector filtered by base class; Bowman options are Bow and Crossbow (Ancient Bow is not included).
3. Stat inputs are always visible in fixed order **STR, DEX, INT, LUK**:
   - `INT` is always blocked for entry.
   - Any stat not used by the selected class is also blocked for entry.
   - Used stats show `(main)` or `(secondary)`; blocked stats show `(not used)`.
4. Weapon attack, **Weapon attack buffs** checkboxes, Mastery %, Crit rate %, Crit damage %.
   - All stat and Weapon attack inputs are the final values shown in the in-game character panel after buffs/multipliers.
   - The Watt buff checkboxes do not change Range directly because the final panel Weapon attack already includes buffs; they derive the multiplier used to convert raw/pre-buff off-hand Watt exclusions and to scale SCS attack gains.
   - Buff checkboxes:
     - Echo of Hero (`+4%`, all jobs)
     - Call of the Wild (`+10%`, Wild Hunter and Ironman)
     - Empress's Prayer (`+4%`, Dawn Warrior and Ironman)
   - Defaults: Call of the Wild checked, Empress's Prayer checked, Echo of Hero unchecked → `×1.144`.
   - Echo of Hero and Call of the Wild share one buff slot; if both are checked, only Call of the Wild applies (higher increase).
   - Empress's Prayer stacks multiplicatively with the active slot buff.
   - Derived weapon attack multiplier scales all Watt-derived effects, including off-hand Watt exclusion and SCS attack gains.
   - The multiplier helper line names the active buffs used (e.g. `Call of the Wild + Empress's Prayer`) and notes when Echo of Hero is inactive because it shares a slot with Call of the Wild.
   - Numeric inputs allow typing while showing an inline `Allowed min–max` status hint and `aria-invalid` when out of range; on blur out-of-range values clamp to the limit with an adjusted message instead of silently dropping digits.
5. Range is calculated and displayed as **Range (estimated)** with a hint explaining rounding/truncation differences in the formula. If main stat, Weapon attack, or Mastery % is missing/zero, display `—` with a prompt instead of misleading `0 - 0` or partial-minimum values.
6. Power is calculated based on the Power formula and displayed as **Power (estimated)** with the same rounding-difference hint. If primary stat or Weapon attack is missing/zero, display `—` with a prompt; clamp calculated Power at `0` so exclusions cannot display negative Power.

- The Character card header includes a **Reset to default** button with a confirmation prompt. It resets all **My Character** inputs (character stats/buffs, damage bonuses, and Quick Range what-if fields) to defaults and leaves other tab data (Farming, Boss, SCS, Character Lookup) untouched.

### Power off-hand exclusions
- Optional off-hand exclusion inputs appear only when:
  - Base class is Thief and weapon is Dagger (Thief), or
  - Base class is Warrior and weapon is a 1H weapon (Sword/Axe/Blunt) or Dagger (non-Thief).
- Inputs are ordered **STR, DEX, LUK, weapon attack**.
- Values entered must include the off-hand's own stat/attack and the stat/attack from **that off-hand item's own set bonus** — not set bonuses from other equipment.
- Excluded weapon attack is entered as the raw/pre-buff off-hand value; the UI shows the conversion `raw × active Watt multiplier = subtracted Watt` before subtracting it from the final panel Weapon attack. The input is labeled `Excluded weapon attack (pre-buff)`.
- Only the stat pair used by the class's Power formula affects the result.
- When the inputs are hidden, any previously saved exclusion values are ignored in the Power calculation.

### Damage bonuses
Damage bonus inputs are grouped in the order a player recognizes them, rather than by additive/multiplicative buckets:

- Left column (continuous): **Hyper 1, Hyper 2, Hyper 3, Hyper Stat**
- Right column: **Buffs & passives** (always-active **Kuro's Blessing** `+5%` Boss Damage, and default-on **Soul Splitter** toggle `+10%` Boss Damage for Ironman players or parties with a Shade), **Guild skill** (Final Damage, Normal Damage, Boss Damage), **Skill multipliers** (multiplicative class/custom skills and passives, each optionally Boss only), **Gear** (Normal Damage, Boss Damage, Final Damage)

Defaults:
- Hyper 1: MT Reinforce Lv 10, Spread Lv 2, ST Reinforce Lv 10
- Hyper 2: Reinforce Lv 10, Bossrush Lv 10
- Hyper 3: Extra Lines Lv 10, Final Damage Lv 10
- Hyper Stat: Final Damage Lv 10, Normal Damage Lv 10, Boss Damage Lv 10
- Buffs & passives: Kuro's Blessing always active `+5%` Boss Damage (read-only); Soul Splitter checkbox default on (`hasSoulSplitter = true`) and `+10%` Boss Damage while checked; both affect Boss mode only and are not added to Farming
- Guild skill: Final Damage `2%`, Normal Damage `12%`, Boss Damage `2%`
- Gear: one `0%` item in each damage group with an empty name showing the `Source name` placeholder (legacy literal `Gear / source` placeholders clear on load); gear/skill rows use unique per-row accessible labels
- Skill multipliers: Combat Orders `5%`, Holy Shield `2%`, Other skill / passive `0%`, each defaulting to `Boss only = false`; Combat Orders and Holy Shield are marked as Ironman defaults in the UI while remaining editable; supports adding more rows for class skills/passives and attack-time effects not reflected in stats, range, or basic damage bonuses (e.g. Haste/Dagger Mastery, Shadow Partner/Mirror Image clone damage, True Sight damage-taken increase)

Skill multiplier behavior:
- Each row is entered as a bonus percentage and contributes `1 + value / 100` independently to final damage: `50%` and `5%` multiply as `×1.50 × ×1.05 = ×1.575`.
- Each row has a **Boss only** checkbox (default unchecked) for single-target (ST) bossing effects. Checked rows apply in Boss mode only and are ignored in Farming; unchecked rows apply in both modes.
- Skill multipliers affect Farming and Boss DPM, SCS Progression Impact, Watt-to-stat DPM gains, and DPM simulations consistently.
- Visible UI copy explains that rows are multiplicative, must not duplicate bonuses entered elsewhere, and that Boss only rows are ignored in Farming.

Hyper skill behavior:
- All Hyper levels scale linearly from Lv 0 to their max.
- Hyper 1 MT Reinforce / ST Reinforce: `2%` per Lv, `20%` max each. MT Reinforce applies only to the MT signature skill in Farming; ST Reinforce applies only to the ST signature skill in Boss.
- Hyper 1 Spread: max Lv 2, `+1` MT target per level (`6 → 8`).
- Hyper 2 Reinforce: Final Damage `2%` per Lv, `20%` max. Bossrush: Boss Damage `2%` per Lv, `20%` max, boss mode only.
- Hyper 3 Extra Lines: adds an extra damage line to active skills except the Hyper 3 FMA itself, scaling linearly from `0%` to `20%` at Lv 10.
- Hyper 3 Final Damage: `1%` per Lv, `10%` max; applies to active skills except the Hyper 3 FMA itself.
- Hyper Stat Final/Normal/Boss Damage: `1%` per Lv, `10%` max each. Normal is used in Farming; Boss is used in the Boss Calculator.
- Hyper 3 also provides the FMA skill.

### Gear defaults and examples
Normal Damage, Boss Damage, and Final Damage each start with one item at `0%`. Under each item heading show gear examples:
- Normal Damage: `Hyperburn title`
- Boss Damage: `Go West pocket item, Empress weapon`
- Final Damage: `Hyperburn title, Empress weapon`

### Help and documentation UI
- The main input flow does not explain which bonuses add or multiply. A **How the math works** dialog at the top right explains formulas, including the Watt-to-stat reference ratio, plain-language DPM scaling with a generic example for saved rotations, and Gear Progression prime/Gear %/range-gain formulas.
- Help hints (`?`) open on both hover and click; clicking pins them, clicking outside or pressing `Escape` closes them.
- Hints with examples can show an image; the casts/min hint shows `assets/mt_count.png` as an example of the in-game damage statistic widget.
- Public UI copy must not reference the repository or internal documentation files.

## Farming Calculator

### Saved character summary
- In Calculate DPM mode, show a compact **Using saved character** summary (class, weapon, estimated range) with an **Edit character** button linking to My Character.

### Farming modes
A farming mode selector appears at the top of the Farming tab with two modes:
1. **Calculate DPM** (default): uses saved My Character stats/bonuses and the Skills input in the Farming tab.
2. **Let me input my DPM**: hides character inputs and Skills, and uses a manually entered total DPM from the game.

The mode help hint must refer to the second mode in quotation marks: `"Let me input my DPM"`.

Page order:
- **Calculate DPM:** Skills → Farming Location → Farming Results → Simulated Total DPM
- **Let me input my DPM:** Farming Location → Farming Results (containing the manual DPM input)
- In Let me input my DPM mode, hide the calculated skill breakdown table, simulation card, and JSON input button. Switching back preserves all previous inputs.
- Manual DPM hint text: user can use the `@dpm 1` command in a mobbing area to find the value; farming results and target estimates use that value.

### Skills / rotation input
Every job defaults to one MT/ST signature skill and one Hyper 3 FMA skill; extra active skills can be added and removed.

Fields:
1. Skill name (optional; default `MT skill` in Farming, `ST skill` in Boss)
2. Damage %, hits, targets
   - In Farming, MT targets are derived from Hyper 1 Spread and shown read-only (`6 + Spread`, default 8 targets).
   - Hyper 3 FMA defaults to 15 targets in Farming.
   - In Boss mode, all target counts are forced to 1 and the Targets column is hidden.
3. Casts/min (Hyper 3 FMA defaults to `6`, 10-second cooldown).
   - For the signature skill, default input method is **Meter counts**: enter the two in-game damage meter counts (MT/ST casts and Hyper 3 FMA casts); app computes `signature_casts / fma_casts × 6`.
   - User can switch to **Casts / min** and enter their own calculation.
   - The cast hint tells users to open the in-game damage rank widget with F12 and press "SWITCH" on the meter, explains both methods, renders the formula with stacked fractions (`MT/ST casts` over `FMA casts` × `60` over `10` = casts/min) plus the example `3942 / 284 × 60 / 10 ≈ 83.28`, and shows the `assets/mt_count.png` example image.

Numeric validation applies to all numeric inputs:
- Reject negative values and non-numeric characters (including scientific notation `e`).
- Reject values outside defined bounds, e.g. mastery/crit rate `0–100`, ETC drop rate `0–1`, Hyper levels `0–max`.
- Integer-only fields (e.g. Hyper levels) reject decimals.
- Text fields (skill names, source names, boss/mob names) remain text inputs.

### Skill damage calculations
- Use MT damage in Farming; boss mode uses ST/FMA and boss bonuses.
- Multipliers include: crit rate/damage, additive Final Damage (Hyper 2 Reinforce, Hyper Stat Final, Guild Final, Gear Final), active-mode Normal/Boss Damage, Hyper 3 Final Damage, Hyper 1 Reinforce (MT in Farming / ST in Boss), individual multiplicative Skill multipliers (class skills/passives and custom effects; Boss-only rows skipped in Farming), and Hyper 3 extra line.
- Normal Damage applies in Farming; Boss Damage applies in Boss mode (including Hyper 2 Bossrush); Normal and Boss Damage are never combined. Kuro's Blessing always adds a fixed `+5%` to Boss Damage in Boss mode only, and Soul Splitter adds `+10%` to Boss Damage in Boss mode only when its toggle is checked; neither affects Farming.
- Hyper 3 FMA is unaffected by Hyper 3 Final Damage, MT/ST Reinforce, and extra lines.
- DPM per skill = damage per cast × casts/min; Total DPM = sum of skills + Hyper 3 extra line contribution.

### Farming Location
- Select a mob from the bundled mob list or choose `custom` and enter mob name/HP/ETC/drop rate manually.
- Mob dropdown does not show mob HP; selected mob data is shown as vertically stacked stats (Mob HP, EXP/kill, PP/kill) and drop rates.
- Rates default to 1 and are paired with their corresponding items: EXP / kill with EXP rate multiplier, PP / kill with PP rate multiplier, and ETC drops (or custom ETC inputs) with ETC rate multiplier. Mob HP is shown separately above the paired yield columns.
- Farming Location hint says the math is decided by KuroMS rather than mentioning CSV files: `EXP = HP / 15`, `PP = HP / 100,000,000`, ETC rates follow each mob.
- Mobs in Lionheart Castle never drop PP (`PP/kill = 0`).
- Below the multiplier inputs, show: user can use the `@rates` command in-game to show the effective rate multiplier.
- Kills per minute are soft-capped at `999`; hourly EXP/PP/ETC yields and target estimates use the capped kill rate.
- `KPM = DPM / mob HP`; hourly EXP/PP/ETC = kills/hour × per-kill yield × relevant multiplier.

### Farming Results
- Results appear as a card; DPM table columns: Skill, Type, Damage/cast, Casts/min, DPM, `% of total`.
- DPM values are shown as exact full numbers; the redundant Short DPM column is removed. `% of total` shows each skill/extra line contribution and `100%`/`—` for total.
- Compact rounded numbers are used only in visual summaries such as the DPM contribution chart (`t`, `b`, `m`, `k`, with meaningful decimals like `3.64b`, `12.3k`, `1.25t`); values below 1000 remain unchanged. Compact labels never truncate `2.8b` to `2b`.
- In Calculate DPM mode, show the per-skill DPM table, then a **Theoretical vs Overkill-adjusted** comparison table (columns: Metric, Theoretical, Overkill-adjusted) with row-by-row values for Total DPM, Kills/min (soft cap 999), Kills/hour, EXP/hour, PP/hour, and each ETC drop's drops/hour. Include an efficiency badge and help hint on the comparison panel. The old Farming Results disclaimer lines are removed because the adjusted estimate and its help hint explain overkill directly.
- Boss Calculator shows a persistent warning at the top that the formula for calculating DPM from skills is still under construction, while **Let me input my DPM** still works normally.
- Extra line and total rows span the first 4 label columns so DPM columns stay aligned.
- **DPM contribution visual chart:** horizontal color-coded bars for each skill and the Hyper 3 extra line, with `% of total` and compact rounded DPM labels.
- **Overkill efficiency meter:** visual bar in the overkill-adjusted panel showing efficiency alongside the percentage badge.
- Display Total DPM, kills/min (soft cap 999), kills/hour, EXP/hour, PP/hour, ETC drops/hour table, and target estimator (metric/ETC item/target amount → estimated time shown in minutes when under 1 hour, otherwise in hours). Target estimator uses the same overkill-adjusted rates as the comparison table when available (manual/theoretical fallback), and visibly labels the active rate basis.
- **Leveling Estimator:** card below Farming Results. Includes a visual level-progress meter showing current level/EXP% to final level/EXP% with a levels-gained pill; when no level is gained the meter splits existing EXP (blue) and gained EXP (green) with a legend, while after one or more level-ups the meter shows progress on the final level (green) with a note that existing EXP from the starting level carried across the level-ups; max level shows a full 100% bar. Accessible meter labels reflect these cases. Inputs current level (`1–300`), current EXP % (`0–100`), and farming duration in hours (default `1`). Uses overkill-adjusted EXP / hour when available in Calculate DPM mode, otherwise theoretical or manual EXP / hour. Converts current EXP % to EXP with the current level's `exp_to_next`, adds `EXP / hour × duration`, carries over across multiple levels, and handles the level 300 cap. Shows total EXP gained, levels gained, final level, final EXP % (or Max level), EXP remaining to next level, and a 1-hour projection line when duration differs from 1. Uses the Lv 1–300 experience table (v83 exact Lv 1–200, estimated ~7.3% curve Lv 201–279, exact in-game Lv 280–299). Persists `levelingCurrentLevel`, `levelingExpPercent`, and `levelingHours`. Displays a note that level-ups grant `+5` main stat per level but the resulting DPM/farming gain is ignored as negligible at high levels.
- In Calculate DPM mode, show an **Overkill-adjusted estimate** panel when mob HP is valid. It assumes every skill hits maximum targets and maps are saturated, builds a repeating cast rotation from each skill's casts per minute, and simulates the rotation in cast order against mob HP: a killing cast contributes only the mob's remaining HP and excess damage is wasted. Per-skill rotation efficiency = useful damage / raw damage; `adjustedDPM = Σ(theoreticalDPM_i × efficiency_i)`. Show efficiency % and the adjusted values in the comparison table, with a help hint explaining the formula and assumptions. Manual DPM mode uses in-game DPM and does not show this estimate.
- Compact number format rounds with meaningful decimals: `1.25t`, `3.64b`, `202m`, `12.3k`; values below 1000 remain unchanged, and boundary values roll into the next unit (e.g. `999,999` → `1m`).

### DPM distribution simulation
- Shown only in Calculate DPM mode, below Farming Results.
- Must not run automatically while editing inputs. A **Run simulation** button is required; editing any input clears the previous result.
- Simulation rolls each damage line uniformly between range min/max, rolls crits independently using crit rate/damage, uses Hyper 3 extra-line rate, and handles fractional casts/min probabilistically so the average matches expected DPM.
- Shows formula expected DPM, average simulated DPM vs formula expected, median result (P50), middle 90% of runs (P5–P95), lowest/highest, variation (std. dev.), trial count, and SVG distribution curve. Labels explain that random damage/crit rolls cause sampled averages to differ slightly from formula expected; chart axis labels identify Min/Median/Max and the median label is aligned with its dashed line.

## Boss Calculator (Beta)

- The Boss Calculator tab button displays a **Beta** tag because the single-target formula has not been tested extensively in-game yet.

- In Calculate DPM mode, show the saved-character summary bar with **Edit character** link at top.
- Boss mode selector at top: **Calculate DPM** (default) or **"Let me input my DPM"**.
- **Calculate DPM:** page order **Skills** → **Boss input** (Boss name optional label, Boss HP) → **Boss Results**.
- Boss preset dropdown lists released bosses with their 6/6 full-expedition HP (Gollux uses Head HP only, 300B); selecting a boss fills the optional boss name and scaled HP. Boss HP scaling dropdown selects `1/6` through `6/6`, with `1/6` default for Ironman solo; higher scaling drops more loot, while Ironman solo `1/6` gives the same loot as `6/6`. Scaling and preset are persisted as `bossHpScale` and `bossPresetId`; editing HP manually switches to Custom / manual HP. The preset help hint says the HP values are for a full 6-player expedition and never references repository files.
- Boss HP has a help hint with magnitude example (`5000000000 = 5B HP`), placeholder `e.g. 5000000000`, and a formatted preview below the input showing either the total HP or the selected preset calculation (`6/6 HP × scale/6`); commas are added in the preview while the input accepts digits only. Boss name is labeled as an optional result label (it does not auto-fill HP except when choosing a boss preset); when custom HP is used, Boss Results labels the kill time with `(custom HP)` (or `Custom HP`) so it cannot imply preset HP is still active.
- **Let me input my DPM:** hides character summary and Skills; page order **Boss input** → **Boss Results**, with Manual DPM input inside Boss Results. Boss Results use manual DPM for total boss DPM, estimated kill time, and 20m limit comparison; skill breakdown table and simulation are hidden.
- Boss Results includes DPM table (Skill, Type, Damage/cast, Casts/min, DPM, `% of total`), DPM contribution horizontal bar chart, total boss DPM, estimated kill time with a visual kill-time meter against the 20-minute limit (marker at 20m, green under / warning over; the `20m limit` label is positioned under its actual marker tick, and meter accessibility exposes exact kill time/limit verdict via `aria-valuetext`), and DPM distribution simulation (same manual-run behavior and plain-language labels).
- All skill target counts are forced to 1; Boss Damage replaces Normal Damage.
- Boss kill time = `(boss HP / total DPM) × 60` seconds; show `—` if invalid/zero.
- Boss Results includes a persisted **Boss time limit (minutes)** input defaulting to `20`. Compare estimated kill time against that custom limit: show Under/Over/At the limit with the time difference, dynamic limit labels on the meter/marker, and use the same limit for SCS Progression Impact boss milestones. When kill time cannot be calculated, show a direct prompt (`Enter Boss HP...` or `Enter valid DPM...`).

## SCS Optimizer

- Uses saved My Character stats and Weapon attack multiplier; shows saved-character summary with Edit character link.
- SCS tiers SCS 1–6 have identical roll ranges (`+10..+20` main stat × `+5..+10` Watt, 66 equally likely outcomes, 1/66 each) and differ only in PP costs:
  - SCS 1: generate 500 PP, reroll 200 PP, take out 300 PP
  - SCS 2: 5,000 / 5,000 / 0 PP
  - SCS 3: 10,000 / 10,000 / 0 PP
  - SCS 4: 15,000 / 15,000 / 0 PP
  - SCS 5: 20,000 / 20,000 / 0 PP
  - SCS 6: 25,000 / 25,000 / 0 PP
- Reroll creates a new roll of both attribute and attack. Help hints explain tier rules and threshold cost assumptions instead of visible text paragraphs under section titles. Take out moves the current scroll to inventory; a new scroll must then be generated. Rerolling and taking out are always available on the current roll.
- Scrolling is permanent on equipment; reverting requires an in-game clean-state reset item that removes all prior scroll effects. Reset cost is negligible and ignored by optimizer.
- Always assume the player chooses main stat for SCS attribute (no RNG on stat type). SCS attack is Watt and receives the Weapon attack multiplier; main stat is added directly to the saved stat.
- Optimizer layout: shared **Inputs** card remains visible above two sub-tabs: **Results** (default) and **Deep Dive**. Results contains **Roll Checker** and **Watt-to-stat Reference** quick tools, Budget & Settle Advisor, SCS Progression Impact, and Regular Server Market Comparison. Deep Dive contains Scroll Outcomes, Active Thresholds, Compare Two Thresholds, SCS Simulation, and Value Threshold Options. Switching tabs preserves shared inputs and persisted settings; SCS Optimizer is the first nav tab and default app landing page.
- Optimizer sections:
  - **Roll Checker (Results tab):** top quick-tool card answering “Should I take this roll?”. Selects roll attribute (`+10..+20` main stat of saved class) and Watt (`+5..+10`); persists `rollCheckAttribute` (default `20`) and `rollCheckAttack` (default `9`). Shows verdict against current Advisor/Finish Gear/Min-Max policy (`Take it` / `Perfect — keep` / `Pass / reroll` / policy unavailable), rank out of 66 and top percentile, range increase per scroll (absolute and `%`), percentage of perfect `+20/+10` range gain, and difference vs perfect (absolute range and `%`). The “Checking against” policy box is tinted with the matching threshold color (blue rank/top roll, green value, purple % of max). Bottom link **View full 66-outcome table in Deep Dive** switches to the Deep Dive sub-tab and scrolls to the Results/Deep Dive sub-tab switcher so the active Deep Dive view is visible. Displays missing-stats prompts and explains range increase is the damage-range proxy (actual DPM scales with range and skill multipliers).
  - **Watt-to-stat Reference (Results tab):** compact card next to Roll Checker. Shows `1 SCS Watt ≈ X <main stat>` using current saved character stats, weapon multiplier, effective mastery, secondary stats, current Watt, and active Watt buff multiplier; also shows a gain table comparing `+1 main stat` vs `+1 SCS Watt` for Range gain. When Farming Calculator and/or Boss Calculator has a saved rotation in Calculate DPM mode with positive DPM, the table also adds **Farming DPM** and/or **Boss DPM (Beta)** rows with approximate DPM gain from `+1 main stat` and `+1 SCS Watt`. Shows reciprocal `+1 main stat ≈ Y Watt` and notes DPM rows appear when that calculator has a valid rotation. Prompts for missing stats/mastery.
  - **Inputs (shared, above sub-tabs):** tier selector, scroll slots to fill, **Budget source & amount** field with **PP budget / Farming hours** toggle placed above the value input, a labeled/aria-labeled budget input (`PP budget available` / `Farming hours available`), and value (farming hours convert using saved overkill-adjusted Farming Calculator PP/hour when available, matching Farming Results, and apply as available PP budget across all SCS budget checks; rate basis is labeled everywhere hours are shown). Shows `Budget available` note instead of repeated `Effective budget` wording, and Weapon attack buff checkboxes next to the derived Weapon attack multiplier. The Echo of Hero / Call of the Wild / Empress's Prayer checkboxes are the same shared My Character state and stay synchronized across pages; toggling them updates off-hand Power exclusions, SCS range gains, and the multiplier value. Displays current tier costs.
  - **Scroll Outcomes (Deep Dive tab):** header action controls are split across two rows (display mode row above threshold legend row) to keep the outcomes card from expanding horizontally into the Active Thresholds panel. Fixed 11×6 heatmap/table with `+attr` rows and `+Watt` columns showing each outcome's estimated range effect for your saved character; default **Range increase** view shows the absolute average range gain. Remaining toggles are **% increase** (relative to saved range) and **% of max (20/10)** (each outcome's range gain divided by the maximum +20/10 outcome's range gain). The redundant explicit Roll-label view was removed. Cells meeting active thresholds show compact colored corner dots (blue = rank, green = value, purple = % of max) plus matching outlines/tints instead of overlapping text symbols; header legend badges are clickable toggles to show/hide each marker set. When applying an Advisor policy with **Apply & view all viable SCS combinations**, only the matching marker set is enabled and a dismissible banner says which color/policy is active; other marker sets can be toggled back on.
  - **Active Thresholds (Deep Dive tab):** placed beside Scroll Outcomes on sufficiently wide screens (stacked below at <=1220px). Three thresholds are active simultaneously in the same row: **Threshold by rank on the left** (input top N out of 66 outcomes), **Threshold by value in the middle** (minimum attribute 10–20 and attack 5–10), and **Threshold by % of max on the right** (minimum percentage 0–100 of the +20/10 maximum range gain, default 100%, which initially selects only the +20/10 outcome). The percentage threshold accepts outcomes whose range gain is at least that percentage of the +20/10 outcome's range gain using saved character stats; when saved stats are missing it accepts 0 outcomes. Active threshold controls, labels, counts badge, and ranked-table highlights are color-coded consistently: blue for rank, green for value, purple for % of max. A **Scroll Combinations Ranked by Range Increase** table lists all 66 outcomes from highest to lowest range increase with rank, roll, absolute range increase, `%` increase, and `% of max (20/10)`; rows meeting each active criterion are highlighted/colored by criterion. This card only controls active markers; detailed cost comparison lives in Compare Two Thresholds. Includes a `View progression impact` action row with buttons for **Rank (Top N)**, **Value (+attr/+att)**, and **% of max** that pin the active threshold to SCS Progression Impact and switch to the Results tab.
    - When saved My Character stats are missing/zero, show a reminder rule prompting the user to input character stats and Weapon attack in My Character first; Scroll Outcomes show `—` instead of misleading `0%` range gains.
  - **Compare Two Thresholds (Deep Dive tab):** placed below Scroll Outcomes and horizontally aligned with the SCS Simulation card on wide screens. Compare two acceptance policies, each selectable as **By value** (minimum attribute/attack), **By rank** (top N of 66), or **By % of max** (minimum percentage of the +20/10 maximum range gain, with help hint/example); includes a **Use active thresholds** button that sets A to the active rank threshold and B to the active value threshold; compare accepted outcomes, accept chance, average rolls/rerolls per accepted outcome, average PP per successful scroll and total average PP, budget chance labeled with the input budget amount, average accepted roll, average range gain/value, average absolute range gain per **10,000 PP** (readable scale), and farming time. Tiny nonzero completion chances render `<0.01%` instead of flat `0%`. Metrics show `—` when the threshold accepts 0 outcomes. Comparison table layout: Threshold A values left, metric label in middle, Threshold B values right, all text center-aligned. Threshold A/B controls and their comparison table columns are color-coded by threshold type (blue rank, green value, purple % of max), matching Scroll Outcomes and Active Thresholds. Includes a `View progression impact` action row with buttons for **Threshold A** and **Threshold B** that pin that policy to SCS Progression Impact and switch to the Results tab.
  - **SCS Simulation (Deep Dive tab):** placed below Active Thresholds and horizontally aligned with Compare Two Thresholds on wide screens. Policy selector (Threshold by rank / Threshold by value / Threshold by % of max), manual **Run simulation** button; editing inputs clears results. Simulates filling all slots with generate/reroll/take-out costs and budget stopping, then shows completion probability, completed counts, median/average PP cost labeled as finished runs only, average range gain (finished runs), and plain-language **Middle 90% (P5–P95)** ranges. An inline note explains that failed runs spent PP without finishing and are excluded, so finished-run values can be lower than the uncapped average PP on Results. Charts show min/median/max axis labels (median aligned with its dashed line), plain aria descriptions without duplicate `distribution`, and budget marker only when strictly inside the plotted completed-run range.
  - **Regular Server Market Comparison (Results tab):** full-width card on the Results sub-tab below SCS Progression Impact, for regular (non-Ironman) servers where SCS are tradeable. Inputs: minimum scroll attribute, minimum scroll attack, and optional market price per scroll in PP (persisted as `marketAttribute`, `marketAttack`, `marketPrice`). Compares the market price against rolling for this scroll or better (all outcomes meeting at least the selected attribute and attack). Shows market price per scroll and total for current scroll slots; self-generation cost for this roll or better with accept chance, average rolls, total for slots, average accepted roll, and average range gain; savings/cost vs that break-even cost per scroll and over all slots; and a verdict comparing the market price with the average self-generation cost. Range gains show `—` when saved My Character stats are missing; farming time uses saved overkill-adjusted Farming Calculator PP/hour when available (rate basis labeled).
  - **Deep Dive context note:** visible note above the grid explains that **Active Thresholds** only control colored markers on Scroll Outcomes, while Compare Two Thresholds, SCS Simulation, and Progression Impact each use their own selected policy.
  - **Value Threshold Options (Deep Dive tab):** collapsible `<details>` (collapsed by default, taller 480px inner viewport) below the outcomes/thresholds grid listing all 66 minimum value thresholds sorted descending by average PP per scroll (best/hardest threshold first), showing accept chance, average accepted roll (+stat/+Watt), average range `%` gain per scroll, average PP per scroll and total; legend explains gold row = active value threshold and green left border = average total within current budget; selected row highlighted.
  - **Budget & Settle Advisor (Results tab):** top card on the Results sub-tab; displays budget from shared Inputs (PP budget or Farming hours conversion). Top-level **Advisor goal** toggle has **Finish gear** (default) and **Min-Max chase**.
    - **Finish gear:** broader acceptance planning. **Finish gear strategy** switches between **Fixed target** (default, `+16/+9 or better` or `10/66` accepted; configurable by value/rank/% of max with `% of max` help hint/example, and shows completion chance within budget, average PP, expected range gain, and confidence planner even if no budget is entered) and **Recommend threshold** (evaluates unique top-N rank sets and value rectangles and recommends the highest expected total range gain meeting the confidence target using exact negative-binomial completion probability). Confidence target selector 50/80/90/95% (default 80%). Tiny nonzero completion chances render `<0.01%` instead of flat `0%`.
    - **Min-Max chase:** restricts acceptance to the top outcomes by range gain. **Top N (1–6)** selector defaults to `4`; selected policy is Top N. A summary shows the selected policy's completion chance within budget, average PP to finish, and average total range gain. A comparison table lists one row per `Top k` for `k = 1..N` with the roll added at that rank, average **Range increase / scroll** (absolute + `%`), projected total range increase over all slots, average PP / scroll, average total PP for all slots, and a `Chance within budget` column when a budget is entered. The current Top N row is highlighted and rank labels separate `Top N · N/66 accepted`. Total range gain uses the same projected multi-slot range calculation as Progression Impact. Copy explains range increase is estimated damage-range gain and actual DPM scales with range and skill multipliers. Planner below uses the selected Top N estimate; `Apply Top N` / Apply & view applies the rank threshold and shows only rank markers on the grid.
    - Top N policies are labeled **Top N by range gain** and list their accepted combinations inline as roll chips (e.g. `+20/10`, `+19/10`). Advisor result labels distinguish **Average PP to finish** (typical long-run spend with no budget cap) from **Budget needed** (minimum PP for each 50/80/90/95% finish chance), with an inline explanation that confidence rows choose different policies and may exceed the target chance. A prominent **Apply & view all viable SCS combinations** button sits below the result/table sections; it applies the policy to Active Thresholds, switches to Deep Dive, scrolls to the Deep Dive sub-tab switcher so the confirmation banner and grid context stay visible, enables only the matching marker set, and shows a notice naming the active policy/color. Handles budget below minimum fill cost with a clear message. Average total range gain shows both absolute range increase and total percentage increase. Shows target/result stat boxes, a recommendation table across all confidence targets in Recommend mode with 2-line column headers, and a confidence planner card grid (PP, bar, and farming time required for 50/80/90/95%) for the fixed/recommended/min-max target (or active value threshold when no target is available). `Use target` / `Use recommendation` / `Apply Top N` applies the policy to Deep Dive Active Thresholds while staying on Results and shows an inline confirmation status. Same blue/green/purple threshold color coding is applied throughout Results: Advisor threshold summary box, accepted-roll chips, selected recommendation/Min-Max rows, planner heading, Roll Checker policy box, and Progression Impact policy box. Supports PP/hours mode and persists `advisorGoal`, `minmaxTopN`, `rollCheckAttribute`, `rollCheckAttack`, advisor mode, confidence, and target settings with older-state defaults (`finish`, `4`, `20`, `9`, `+16/+9`).
  - **SCS Progression Impact (Results tab):** full-width card on the Results sub-tab below Budget & Settle Advisor. Uses the current Budget & Settle Advisor policy automatically (Finish gear fixed target, recommendation, or Min-Max chase Top N) unless a Deep Dive policy is pinned via `View progression impact` actions in Compare Two Thresholds or Active Thresholds. Pinned mode shows a `Pinned: <source>` badge, a `Follow Advisor` button to clear the pin, and live-updates from the Deep Dive threshold; pinning switches to Results. Applies the active policy's average accepted roll to every scroll slot and recalculates: estimated range (matching the Advisor's total range gain), overkill-adjusted farming DPM/KPM/PP per hour/EXP per hour/ETC drops per hour (requires Farming Calculator in Calculate DPM mode), theoretical boss DPM and kill time for saved boss HP (requires Boss Calculator in Calculate DPM mode), and farming payback hours = average scroll PP cost ÷ extra PP per hour gained. Shows `—` plus a hint when calculator modes or inputs are missing; no manual DPM scaling. When farming rates are unchanged, explains that overkill-adjusted farming moves in whole-cast steps and that payback can still differ because average scroll cost differs. When boss kill time crosses below the 20-minute limit after scrolls, shows a visible **Boss milestone** note with before → after kill times (including boss name if entered). Includes an `Open Deep Dive` hint/button explaining that more threshold policies can be explored in Deep Dive and pinned back using `View progression impact`.
- Manual DPM mode/farming PP integration uses saved Farming Calculator inputs; if PP/hour is zero, farming time shows `—`.

## Footer

### Visuals and guide
- **Quick Start** button sits next to the **My Character** tab in the navigation (which has a distinct blue tab-button style) with a distinct green background, opening the guide modal. **How the math works** remains in the header. Quick Start is a compact flowchart-style SCS four-step guide (set character, check roll, plan policy, inspect & pin) plus concise clickable shortcut cards that close the guide and switch to Boss, Farming, Character Lookup/Gear Progression, and My Character, and an in-guide link to open How the math works; it avoids long explanations and does not duplicate formulas.
- My Character summary includes horizontal bars for used stat distribution.
- Farming/Boss results include DPM contribution bars, overkill efficiency meter, boss kill-time meter against the 20-minute limit, and leveling progress meter.
- SCS Budget Advisor includes completion-chance meters and required-PP confidence bars.
- Top site header (under the tagline) displays the latest version number and update date as a clickable **`v2.7.0 · Updated 2026-12-27` · Patch notes** link (button with dialog semantics). Clicking it opens a **Patch Notes** modal whose body shows the current release notes parsed from `docs/versioning.md` (inline bold/code formatting, nested bullets supported) with a collapsed **Previous releases** section containing the rest of the release history; the modal supports close button, Escape, and backdrop close. The footer no longer displays the version line and keeps credit text `Site made by IGN:Eclair`, a Discord icon contact link `Contact: nostalgiaday` to `https://discord.com/users/nostalgiaday` (accessible label `Contact nostalgiaday on Discord`), a GitHub icon link `GitHub` to `https://github.com/monitus2022/kuroms-ironman-tool` (accessible label `View KuroMS Ironman Tool source on GitHub`), and the Nexon copyright notice.
- Main README links the live website at `https://kuroms-ironman.pages.dev`.

## Persistence and visual style

- All user values auto-save in browser `localStorage`; migrations preserve saved state across schema versions, including gear lists, combined skill multiplier rows with Boss-only flags (merging old Job skills and custom skill multiplier lists), selected mob, cast mode, manual DPM/mode, character/off-hand values, and Character Lookup IGN. Gear Progression lookup settings (Maple Warrior / Monkey Warrior level, Watt buff toggles, and fused selections) are persisted per IGN, with legacy global lookup settings migrated to the saved IGN.
- Theme: light cream/red/gold palette; do not reintroduce the rejected dark-red-background/reversed-gold theme.
- Layout is responsive: Character bonuses use paired columns that stack on narrow screens; calculator cards stack cleanly.
