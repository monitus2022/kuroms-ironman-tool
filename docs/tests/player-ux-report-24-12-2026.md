# KuroMS Ironman Tool — Player UX & QA Report

I tested the app live as a KuroMS Ironman player through all seven requested flows, without inspecting source code and without modifying application files.

## Fix update — 2026-12-24

The high-priority findings, the next medium-priority batch (My Character clarity, Leveling Estimator legend, Boss meter marker), the SCS workflow batch (Apply feedback, marker isolation, grid roll labels), the simulation/number explanation batch, and the remaining practical Medium/Low polish batch were addressed after the test pass. Original findings are preserved below for traceability.

| Finding | Status | What changed |
| --- | --- | --- |
| 2.1 High — Target Estimator used theoretical rates while Leveling used overkill-adjusted | **Fixed** | Target Estimator now uses the overkill-adjusted farming rates when available (manual/theoretical fallback), visibly labels the rate basis, and explains it in a help hint. Verified: 50,000 PP target now uses `202.5 PP/h` adjusted instead of `380.47 PP/h` theoretical. |
| 2.2 High — Leveling EXP curve breaks above Lv 279 | **Retracted / reverted** | Correction: the large Lv 280–299 values are real in-game requirements, not a data bug. Player confirmed Lv 291→292 requires `323,736,017,920,234` EXP (323.7T), matching the original table. Restored the original exact Lv 280–299 rows, cumulative Lv 300 total, docs, and tests; the tooltip now explicitly labels Lv 280–299 as exact in-game values. This finding was a false positive caused by assuming a smooth curve. |
| 4.1 High — SCS farming-hour conversions used theoretical PP/h | **Fixed** | SCS planning now uses the saved overkill-adjusted farming rate when available (same helper as Farming Results), and labels the basis in Inputs, Advisor budget/planner, Deep Dive comparisons, Market Comparison, and footer summaries. Verified: 100 farming hours now yields `20,250 PP` at `202.5 PP/h`, not `218,550 PP`. |
| 5.1 High — Top N recommendation did not show concrete rolls | **Fixed** | Added inline `+attr/+attack` accepted-roll chips under the Advisor result (not collapsed), e.g. Top 9 lists all 9 rolls to keep. Fixed-target rank mode also lists its accepted rolls. Existing Apply & view navigates to the grid. |
| 5.2 High — Expected PP, budget tables, and confidence cards looked contradictory | **Fixed (clarity)** | Renamed metrics to **Average PP to finish** (typical spend with no budget cap) vs **Budget needed** (minimum PP for each finish chance). Added an explainer that each confidence row chooses a different policy and may exceed its target chance, plus planner note and updated column headings/help text. The differing numbers remain by design but are now explicitly distinguished. |
| 5.3 High — Progression Impact showed identical farming gains and `-0%` | **Fixed (explanation + formatting)** | Normalized near-zero changes so displays show `0 (0%)` / `0%` instead of `-0`. Added an inline warning when farming rates are unchanged explaining whole-cast overkill steps, and clarified why payback can differ across policies with the same farming gain. |
| 1.1 Medium — WATK buff checkboxes appeared broken; excluded WATK was buffed twice relative to instructions | **Fixed (clarity + transparency)** | Clarified that the Weapon attack input is the final panel value and already includes buffs, so buff checkboxes do not change Range directly; they set the multiplier for raw/pre-buff off-hand WATK exclusions and SCS gains. Renamed the field `Excluded weapon attack (pre-buff)` and added a live conversion note (`raw × multiplier = subtracted WATK`). |
| 1.2 Medium — Missing stats/Mastery showed misleading zeros and negative Power | **Fixed** | Range now shows `—` with a prompt unless main stat, Weapon attack, and Mastery % are present; Power shows `—` unless primary stat and Weapon attack are present. Empty Mastery no longer produces a partial range. `calculatePower` clamps at `0`, so exclusions cannot display negative Power. Saved-character summary bars also show `—` until range inputs are complete. |
| 2.5 Medium — Leveling progress bar legend contradicted `Current EXP %` | **Fixed** | Same-level runs keep the blue existing / green gained split. After one or more level-ups, the bar shows only progress on the final level (green) with a note that existing EXP from the starting level carried across the level-ups, so it no longer displays `Existing EXP 0%`. Max level shows a full 100% max-level bar. Accessible labels updated for each state. |
| 3.1 Medium — Boss `20m limit marker` label never sat under its tick; over-limit ARIA lost magnitude | **Fixed** | Moved the marker label into its own positioned row under the meter at the actual limit-tick percentage (start/center/end alignment as needed), and removed the duplicate right-hand `20m` label while under limit. Added `aria-valuetext` with exact kill time, 20m limit, and verdict so over-limit kills retain magnitude for assistive tech. |
| 6.1 Medium — `Use recommendation` / `Use target` appeared to do nothing | **Fixed** | Clicking the header apply action now shows an inline confirmation status on Results naming the applied policy and explaining that `Apply & view all viable SCS combinations` opens the marked grid. Button tooltip also clarifies it stays on Results. |
| 6.2 Medium — Applying a recommendation left all three unrelated marker sets on | **Fixed** | Applying from the Advisor passes the policy tone to Deep Dive and enables only the matching marker set (rank, value, or % of max). The banner names the active color/policy and notes other marker sets are toggled off and can be re-enabled from legend badges. |
| 6.3 Medium — Grid cells showed range-gain numbers instead of rolls and packed three symbol badges into one cell | **Fixed** | Added **Roll (+attr/+WATK)** display view as the default (e.g. `+17/10`), kept Range increase / % increase / % of max as switches, changed header to `+LUK \\ +WATK`, and replaced overlapping corner `★`/`✓`/`%` text markers with compact colored dots (blue rank, green value, purple % of max). Grid no longer appends `%` to cell text; legend badges use plain labels. |
| 2.3 Medium — `Short DPM` label/truncation and duplicate short suffixes | **Fixed** | Removed the redundant Short DPM column from Farming and Boss DPM tables and removed inline `full number + short suffix` duplicate labels. `formatShortNumber` now rounds meaningfully (`2.8b`, `3.64b`, `12.3k`, `1.25t`) instead of truncating (`2b`, `1b`), and remains only in compact chart labels. |
| 2.4 Medium — Farming DPM simulation jargon and misaligned median label | **Fixed** | Renamed labels to **Formula expected DPM**, **Average simulated DPM**, **Median result**, and **Middle 90% of runs (P5–P95)**, with inline note explaining random variation. Removed the short interval suffix (`3b – 3b`). Chart axis labels now identify Min/Median/Max, and the median label is positioned at the median line's actual x coordinate. |
| 7.4 Medium — SCS simulation hidden failed-run costs, unexplained P5–P95, duplicate chart aria text and edge labels | **Fixed** | Renamed cost/range stats as finished-run values, added an inline note with finished vs failed trial counts explaining failed runs spent PP without finishing and are excluded (so values can be lower than uncapped Results average). Labeled P5–P95 as **Middle 90%** (correct statistical meaning; original report's "middle 80%" was a wording slip), removed duplicate `distribution` in chart aria labels, added Min/Median/Max axis labels aligned to their lines, and hid the budget marker when it sits at/outside the finished-run max edge. |
| 3.2 Medium — Boss HP had no guidance/preview and missing HP gave no prompt | **Partially fixed** | Added Boss HP help hint with magnitude example, `e.g. 5000000000` placeholder, live comma-formatted total HP preview, direct **Enter Boss HP...** prompt when missing, and relabeled boss name as an optional result label. Boss presets were not added because the repo has no authoritative KuroMS boss HP table; raw number input still accepts digits only while the preview adds commas. |
| 4.2 Medium — Budget input unlabeled, toggle below input, repeated Effective budget wording | **Fixed** | Budget source toggle now sits above the amount input; input is wrapped/labeled `PP budget available` or `Farming hours available` with matching `aria-label`; field renamed **Budget source & amount** and notes use `Budget available` / `available budget`. |
| 5.4 Medium — `% of max` unexplained, tiny nonzero chance shown as flat `0%` | **Fixed** | Added contextual help hints with concrete examples (`+1,420` range → `90%` = `+1,278`) to Advisor, Active Thresholds, and Compare `% of max` fields. Added `formatProbabilityPercent`: true zero stays `0%`, tiny nonzero chances render `<0.01%`. |
| 7.1 Medium — Four conflicting meanings of “active” policy in Deep Dive | **Fixed (clarity)** | Added visible Deep Dive context note: Active Thresholds only control colored grid markers, while Compare Two Thresholds, SCS Simulation, and Progression Impact each keep their own selected policy. |
| 7.2 Medium — Cramped inner scroll boxes in Deep Dive | **Improved** | Increased ranked Scroll Combinations viewport from `220px` to `360px` and Value Threshold Options viewport from `360px` to `480px` so more rows are visible before scrolling. Full grid layout rebalance remains optional polish. |
| 7.3 Medium/Low — Threshold Options table misleading labels/policy scope/double highlight | **Fixed** | Renamed section **Value Threshold Options** and badge `66 value thresholds`; clarified headers with units (`+stat/+WATK`, accept chance, average PP/scroll, average PP total); added visible legend; affordable rows now use a green left border while active value threshold keeps gold row background. |
| 7.5 Low — Compare Two Thresholds used microscopic `range gain / PP` decimals and omitted budget amount | **Fixed** | Range efficiency now displays readable **range gain / 10,000 PP** values (e.g. `+84` / 10,000 PP rather than `+0.0084 / PP`), and budget chance label includes the actual input budget amount. |
| 5.5 Low — Progression Impact missed crossing the 20-minute boss limit | **Fixed** | Added visible **Boss milestone** note when applied scrolls bring boss kill time from over 20 minutes to at/below 20 minutes, including boss name if entered and before → after kill times. |
| 1.4 Low — Orphan `Step 1` badge | **Partially fixed** | Removed the orphan `Step 1` badge from the Character card. Remaining duplicate accessible-name cleanup on some Bonus/Extra-skill rows is still optional polish. |

### Additional small clarity improvements made alongside

- Budget labels changed from `Effective budget` to **Budget from Inputs** / **Budget used** in the Advisor.
- Added accepted-roll chip styling and responsive wrapping.
- Updated Quick Start guide, `docs/user-guide.md`, `docs/requirements.md`, `docs/formula.md`, `docs/experience.*`, and README.

### Validation after fixes

- **76 tests pass** across 10 test files, including saved-farming-rate basis selection, exact upper-level EXP preservation, Power clamping at zero, Min-Max row calculations, and `<0.01%` probability formatting.
- `npm run build` succeeds.
- Browser verification on `http://localhost:5173`: footer renders a GitHub icon link to the repository with accessible label `View source on GitHub`; README includes live site `https://kuroms-ironman.pages.dev`; budget toggle sits above the labeled input; missing Boss HP shows direct prompt and formatted preview appears; tiny nonzero completion chance renders `<0.01%`; Deep Dive context note, Value Threshold Options labels/legend, and per-10,000-PP compare row render; all earlier verified fixes remain; no console errors or horizontal overflow at the tested desktop width.
- **Correction to 2.2:** Original Lv 280–299 EXP rows were restored after player confirmation of in-game Lv 291→292 = `323,736,017,920,234` EXP. Tests assert the exact upper-level values.

---

## Test setup & environment notes

- **`http://127.0.0.1:5173` failed to load (HTTP 502 Bad Gateway).** Console error: `Failed to load resource: the server responded with a status of 502 (Bad Gateway)`. `lsof` showed Vite listening **only on IPv6 loopback** (`TCP [::1]:5173`), not `127.0.0.1`. I ran the test session against **`http://localhost:5173`**, which served the app (v2.2.1) cleanly. **(Severity: Medium — environment/dev-server binding; blocked the exact URL given.)**
- **Application console errors/warnings:** **None** observed during My Character edits, Farming, simulations, extra-skill add/remove, Boss Calculator, SCS Recommend/Apply, Deep Dive, Market Comparison, or after a full page reload. Only the initial `127.0.0.1` 502 resource error appeared.
- **Viewport & visuals:** Inner viewport was controlled by the host pane (~800px wide early on, ~1936px wide later); screenshots and late keyboard-Tab focus checks weren't possible because no visible desktop window was attached and the browser disconnected near the end of the session. Visual findings below come from DOM geometry, computed styles, overflow/clipping scans, and real click/fill/select/keyboard interactions. **No page-level horizontal overflow or clipped non-wrapping text was found** at those widths.

### Severity summary

- **High:** 5 findings (wrong/misleading numbers or core player question left unanswerable).
- **Medium:** ~24 findings (misleading labels, unexplained jargon, contradictory displays, silent actions, visual/marker misplacement, clutter).
- **Low:** ~10 findings (polish, minor redundancy, accessibility naming, grammar).

---

# 1. Character setup (`My Character`, Quick Start, How the math works)

### 1.1 WATK buff checkboxes appear broken on Range/Power, and excluded WATK is buffed twice relative to instructions — **Medium** (misleading label / missing explanation)

- **What happened:** Character `?` and Quick Start both say to enter `Weapon attack` **after** all buffs/multipliers as shown on the in-game panel. The WATK buffs `?` says the multiplier "applies to all WATK, including off-hand WATK exclusions and SCS attack gains."
- With LUK `1000`, DEX `100`, STR `50`, WATK `1000`, Mastery `100`, exclusions `0`: toggling `Call of the Wild` and `Empress's Prayer` changed `Weapon attack multiplier` between `×1.144` and `×1`, but `Range (estimated)` (`33,900 – 37,500`) and `Power (estimated)` (`30,100`) **did not change at all**.
- After entering `Excluded LUK = 100` and `Excluded weapon attack = 100`: Power became `27,100` with buffs unchecked (`×1`) and `26,740` with buffs checked (`×1.144`). Excluded WATK gets multiplied by 1.144 while my input WATK does not.
- The exclusion `?` only says "Enter the combined excluded values if your input stats/attack include them" — never whether to enter pre-buff or post-buff WATK. If I match my post-buff panel attack ("if your input attack includes them"), the excluded attack is multiplied by buffs again. The SCS tab's own buff tooltip is clearer ("applies to Power off-hand WATK exclusions and SCS attack gains"), proving the wording differs by tab. "How the math works" never mentions the WATK buff multiplier or off-hand exclusions.
- **Repro:**
  1. Open `My Character` as Thief, Dagger (Thief). Set STR `50`, DEX `100`, LUK `1000`, Weapon attack `1000`, Mastery `100`.
  2. Toggle `Call of the Wild` and `Empress's Prayer` off/on and watch `Range` and `Power` (no change, only `Weapon attack multiplier` changes).
  3. Enter `Excluded LUK = 100`, `Excluded weapon attack = 100` and toggle those buffs again — Power changes between `27,100` and `26,740`.

### 1.2 Missing stats/Mastery show misleading zeros (`0 - 0`, `0`), and exclusions can produce negative Power (`-3,380`) — **Medium** (misleading zero / missing prompt)

- **What happened:** On default fresh state, Range is `0 - 0` and Power is `0` rather than `—` or a prompt to enter stats (contradicting Quick Start FAQ: *"Why '—' results? Character stats, farming data, or boss inputs are missing"*).
- Leaving `Mastery %` **empty** (its default) with LUK `1000`, DEX `100`, STR `50`, WATK `1000` gives Range **`1,500 – 37,500`** — min damage treats empty Mastery as **0%** and drops all main-stat contribution, with no warning. The `Mastery %` `?` ("Effective mastery (×0.9) is applied automatically") doesn't give a concrete example or explain what number to type.
- With stats empty and `Excluded LUK = 100, Excluded DEX = 20, Excluded STR = 30, Excluded weapon attack = 100`, `Power (estimated)` displayed **`-3,380`** instead of clamping at `0` or showing `—`.
- **Repro:**
  1. Fresh profile → `My Character`: observe `Range 0 - 0`, `Power 0` before entering anything.
  2. Fill LUK `1000`, DEX `100`, STR `50`, Weapon attack `1000`, leave Mastery `%` blank → min range drops to `1,500`.
  3. Clear LUK, STR, DEX, WATK (select all + Backspace) and set the four Excluded fields to `30 / 20 / 100 / 100` → Power shows `-3,380`.

### 1.3 Pre-filled job skills give Thief a Paladin buff (`Holy Shield 2%`); hint text is stored as real values — **Low** (clutter / input defaults)

- **What happened:** Under `Job skills`, default rows are `Combat Orders` (`5%`), `Holy Shield` (`2%`), and a third text input whose **value** (not placeholder) is the literal string `Other job skill (e.g. Dagger Mastery)`. Gear rows have literal textbox values `Gear / source` and `Event item / others`. A Thief silently gets +2% from `Holy Shield` unless they notice and remove it, and percent inputs get duplicate accessible names like `Gear / source percent`.
- **Repro:** Open `My Character` (Thief default) → scroll to `Job skills` and `Gear`; inspect textbox values.

### 1.4 Orphan `Step 1` badge, and `Mastery %` / Hyper labels have accessibility label issues — **Low** (labeling / accessibility)

- `Character` card shows badge **`Step 1`**, but there is no Step 2 or Step 3 anywhere on My Character, Farming, Boss, or SCS (`Step 1` only on My Character).
- `Mastery %` input is not wrapped by its `<label>` and has no `aria-label` — its accessible name is just its placeholder `"e.g. 50"` (`labels: null`).
- Hyper 3 `Final Damage` and Hyper Stat `Final Damage` inputs both have identical accessible name `"Final Damage level"`.
- **Repro:** Open `My Character`; inspect `Step 1` badge and screen-reader/accessible names of the Mastery input and the two Final Damage `Lv` inputs.

**What worked well here:** `INT (not used)` locking and Magician exclusion are clearly explained; WATK buff slot conflicts (Echo vs Call of the Wild) are explained in tooltips; `?` popovers open on click/hover, close on Escape or opening another hint, reposition on scroll, fit inside an 800px viewport, and include concrete math examples plus a working screenshot (`mt_count.png` loaded, no 404). `How the math works` and Quick Start modals close on Escape and lock background scroll. Formula-first content is kept inside `How the math works`, where it belongs.

---

# 2. Calculate farming and leveling (`Farming Calculator`)

### 2.1 [High] Target Estimator silently uses theoretical rates while Leveling Estimator below uses overkill-adjusted rates

- **Category:** Wrong/misleading estimate basis + missing explanation + internal inconsistency.
- **What happened:** With my character (Thief, LUK `2500`, DEX `400`, STR `100`, WATK `600`, Mastery `95`, Crit `90`/`85`) and skills MT `Boomerang Step` `441%` / `4` hits / meter counts `3942` & `284` (`83.28/min`), FMA `436%` / `10` hits on `Mutant Snail` (7.5M HP):
  - `Theoretical vs Overkill-adjusted` table shows:
    - PP/h: **`2,185.5`** theoretical vs **`1,701.57`** overkill-adjusted (`77.86% efficiency`)
    - EXP/h: `14,569,993,906` vs `11,343,802,817`
    - Ruined Fragment/h: `11,656` vs `9,075.04`
  - **`Target estimator` has no `?` tooltip and no label saying which rate it uses.** It uses **theoretical** rates for all three metrics:
    - PP target `50,000` → **`22.88 hours`** (= 50,000 ÷ 2,185.5). At overkill-adjusted 1,701.57 PP/h it would be **29.39 hours** (~6.5 hours longer!).
    - EXP target `10,000,000,000` → `41.18 minutes` (theoretical; ~52.9 min adjusted).
    - ETC target `10,000` → `51.48 minutes` (theoretical; ~66.1 min adjusted).
  - Directly underneath, `Leveling Estimator` shows `11,343,802,817` with subtitle `Overkill-adjusted EXP / hour` and explains it in `?`. Two adjacent estimators assume different farming speeds.
- **Repro:**
  1. `My Character`: fill stats above. `Farming Calculator`: fill MT/FMA %, hits, and meter counts `3942` / `284`.
  2. In `Target estimator`, keep `PP` and type `50000` into `Target amount` → note `22.88 hours`.
  3. Compute 50,000 ÷ 1,701.57 from the table right above (29.39h) and compare with Leveling Estimator's explicit `Overkill-adjusted EXP / hour` subtitle.

### 2.2 [High] Leveling Estimator EXP curve breaks above level 279 (1.74 quadrillion EXP for Lv 300) — **Retracted**

> **Correction:** This finding was a false positive. The player confirmed in-game that Lv 291→292 requires `323.7T` EXP, matching the original table. The original exact Lv 280–299 values were restored after an incorrect smooth-curve change; see the Fix update table above. The notes below are preserved as the original test observation.

- **Category:** Broken calculation on advertised Level 1–300 support.
- **What happened:** The card badge says `Level 1–300`; tooltip says `Lv 201–279 are estimated from the documented ~7.3% curve`. Measured EXP-to-next-level at `0%` current EXP:
  - Lv 200 → 201: `1,695,886,679` (~1.70B)
  - Lv 279 → 280: `452,898,865,620` (~452.9B, smooth ~7.3%/level growth up to here)
  - Lv 280 → 281: **`1,802,241,746,032`** (**4× jump** in one level, then ~30%/level: Lv 281 → 282 is `2,342,914,610,155`)
  - Lv 298 → 299: **`1,158,506,568,224,045`** (~1.16 quadrillion)
  - Lv 299 → 300: **`1,737,759,852,903,257`** (~1.74 quadrillion, ~50%/level growth at the end).
- At `Current level 299`, `Current EXP % 50`, farming **10 hours** (`113,438,028,169` EXP gained) yields **`Lv 299 → Lv 299`**, `Levels gained +0`, `Final EXP 50.01%`, and tiny (10.88px) wrapped text `868,868,583,216,002 EXP to Lv 300`. A high-level Ironman cannot meaningfully use this estimator for levels 280–299.
- **Repro:** `Farming Calculator` → `Leveling Estimator`: enter Current EXP % `0`, Farming duration `1` (or `0.0001` to isolate level cost), and step Current level through `279`, `280`, `298`, `299`. Then try `299`, EXP `50`, duration `10`.

### 2.3 `Short DPM` column is a misleading label, and `b`/`m` suffixes truncate to useless integers — **Medium** (misleading label / precision / clutter)

- **What happened:**
  - `Short DPM` header has **no `?` or tooltip**. It sounds like "short-term/burst DPM"; it actually means shortened number text.
  - Suffixes **truncate** rather than round: manual DPM `2,800,000,000` displays short `2b`; `1,500,000,000` displays `1b`; skill DPM `2,506,985,334` shows `2b`; total `3,642,498,476` shows `3b`. Column rows read `2b + 634m + 501m` against a total of `3b`, which doesn't add up intuitively (full total is 3.64B).
  - In Farming `Simulated Total DPM`, the `90% interval (P5–P95)` short label renders **`3b – 3b`** (an interval from 3B to 3B).
  - Every `<strong>` number also gets an inline small duplicate suffix next to full digits (`3,642,498,476 3b`, `663,621,985 663m`), producing cluttered strings like `Std. dev. 18,481,383 18m`.
  - At 800px viewport width, `Short DPM` header measured **`97px` wide while `DPM` header was only `53px` wide** — the redundant approximation column gets more room than the exact DPM column.
- **Repro:**
  1. `Farming Calculator` → `Let me input my DPM` → enter `2800000000` → look at `Total DPM (manual)`: `2,800,000,000` with small `2b`.
  2. In `Calculate DPM`, fill skill stats, click `Run simulation`, and look at `90% interval (P5–P95)` suffix (`3b – 3b`).

### 2.4 Farming simulation output is jargon-heavy and visually cluttered — **Medium** (missing explanation / visual clutter)

- **What happened:** After `Run simulation`, I see:
  - `Expected (formula) 3,642,498,476` vs `Simulated mean 3,641,634,861` with `-0.02% vs expected` (no plain explanation of why they differ or what to do with it).
  - `Median (P50)`, `90% interval (P5–P95)`, and `Std. dev.` — all explicitly on the player-knowledge "do NOT understand" list, with **no inline explanation** (`?` only explains how trials roll damage/crit).
  - Badge `642 trials` — non-round trial count with no explanation.
  - Chart shows three 10-digit axis numbers (`3,606,848,532`, `3,635,812,123`, `3,687,326,269`) with no min/median/max labels, and the vertical median line (`x = 235.4` in SVG coordinates) **does not line up with the bold median label placed at dead center `x = 320`**.
- **Repro:** Fill farming skills → `Simulated Total DPM` → click `Run simulation`; read the four stat cards, footer line, and chart axis.

### 2.5 Leveling progress bar legend contradicts `Current EXP %` — **Medium** (misleading label)

- **What happened:** Enter `Current level = 200`, `Current EXP % = 50`, `Farming duration = 3`. Summary says `CURRENT Lv 200 50%` → `AFTER 3H Lv 212 99.71%`, `Levels gained +12`, but the bar legend reads **`Existing EXP 0%`** and **`Gained EXP 99.71%`** (`aria-label="Final EXP progress: 0% existing and 99.71% gained"`).
- It is actually showing segments of the *final* level's bar, but Quick Start tells me "Blue bar = existing EXP, green bar = gained EXP". Seeing `Existing EXP 0%` after typing `50%` and `Gained EXP 99.71%` when I gained 12 levels makes no sense without an explanation.
- **Repro:** `Leveling Estimator` with level `200`, EXP `50`, hours `3` → compare inputs and `Levels gained +12` against `Existing EXP 0% / Gained EXP 99.71%`.

### 2.6 Leveling inputs silently snap back on out-of-range numbers with no validation message — **Low** (silent input handling)

- **What happened:** With `Current level` at `298`, attempting to enter `0` or `350` immediately reverts the input box to `298`; entering `150` or `-10` into `Current EXP %` reverts to `50` — with no inline message explaining allowed limits. (Conversely, clearing `Current level` completely gives a clear prompt `Enter your current level to estimate leveling progress.`, duration `0` gives `Enter a farming duration greater than 0 hours.`, and level `300` correctly shows `Maximum level reached / No further EXP progress` — those are good, though level 300 still displays `Current EXP 50%` and `Total EXP gained`.)
- **Repro:** In `Leveling Estimator`, set `Current level` to `298`, then change it to `0` or `350` (or type `0` as the first digit of a new number) → field silently reverts.

### 2.7 Farming summary hierarchy, missing-input zeros, and unexplained terms — **Low / Medium** (visual hierarchy / missing explanation)

- **Summary cards disappear after entering data:** With empty skill values, `Farming Results` shows five big summary boxes (`Total DPM 0`, `Kills / min 0`, `EXP / hour 0`, `PP / hour 0` — misleading `0`s rather than `—`). Once skill numbers are entered and overkill-adjusted results exist, those summary boxes **disappear**, replaced by the `Theoretical vs Overkill-adjusted` table — placed **below** `DPM contribution` and a 7-column `DPM by skill` table. Hourly EXP/PP/ETC (a top player question) ends up buried below two skill-DPM breakdowns.
- **Unexplained terms and acronyms:**
  - `Type` column values: `Signature`, `Hyper 3 FMA`, `Other active` — never defined.
  - `MT`, `ST`, `FMA` are never expanded or defined in plain language (`full map` and `multi-target` appear **nowhere** in visible text or tooltips). `DPM` is never written as "damage per minute" anywhere in body text/tooltips (checked programmatically). (Credit: `Superior Chaos Scroll` *is* spelled out on the SCS Optimizer header badge.)
- **Generic error prompt:** `Enter Farming Calculator data above to get a positive EXP / hour.` appears both when skills are empty and when character stats on another tab are missing; in manual DPM mode it still says "Farming Calculator data above" instead of pointing to `Manual DPM (from game)`.
- **Extra skill rows accessibility:** All added `Extra skill` rows have identical accessible names (`Extra skill name`, `Extra skill damage percent`, `Extra skill casts per minute`, etc.) even after naming one `Shadow Web`.
- **Lionheart rule (positive with tiny nit):** `Lionheart Castle — Castle Golem` correctly shows `PP / kill: 0 (no drop)`, adds the plain-language note `Lionheart Castle rule: mobs here never drop PP.`, and PP target gives `—` instead of `Infinity`. Only nit: the `—` itself has no inline reason next to it.

---

# 3. Check boss kill time (`Boss Calculator`)

### 3.1 `20m limit marker` label never sits under its tick; over-limit marker squishes to the far left — **Medium** (visual/misleading scale)

- **What happened:** On the `Kill time vs 20m limit` meter, the bottom label row is laid out as three evenly spaced flex labels (`0m` left, `20m limit marker` always centered in the middle of the track, right label right-aligned), while the actual vertical marker tick moves to `left: X%`.
  - Kill time `9.04 seconds` (HP `100,000,000`): track spans x=`54..731`. Actual marker tick is at `left: 100%` (**x=`730–732`**, far right), while `20m limit marker` text is at **x=`338–425`** (middle of the track — ~350px away from its own tick, which is where `20m 0s` sits).
  - Kill time `21m 6s` (HP `14,000,000,000`): marker tick is at **x=`695–697`**, label still centered at **x=`338–426`**.
  - Kill time `12h 33m 26s` (HP `500,000,000,000`): marker tick is at `left: 2.65%` (**x=`71–73`**, right beside `0m`), while `20m limit marker` stays at **x=`323–411`**. Also `12h 33m 26s` is repeated twice adjacent on the right (`Kill time vs 20m limit` value + bottom-right scale label).
- **Repro:**
  1. `Boss Calculator` (Calculate DPM, using saved character): enter ST skill damage `%` (e.g. `2200`), hits `2`, meter counts `2400` and `284`, FMA `436`% / `10` hits.
  2. Set `Boss HP` to `14000000000` (or `500000000000`) and look at where the `20m limit marker` vertical tick line is versus where the `20m limit marker` text is underneath.
- **Minor a11y note:** Meter `role="progressbar"` has `aria-valuemin="0"`, `aria-valuemax="100"`, `aria-valuenow` clamped to `[0,100]` — `1` for a 9-second kill and `100` both for `21m 6s` and `12h 33m 26s`, so screen readers get no sense of magnitude over the limit.

### 3.2 Boss HP has no presets or reference, blocks commas in huge HP numbers, and gives no missing-HP prompt — **Medium** (missing guidance / input friction)

- **What happened:** `Boss` section has only `Boss name (optional)` (purely cosmetic text — entering `Test Boss` does not fill HP) and `Boss HP` (`type="number"`, placeholder `Enter boss HP`).
  - KuroMS is a private server; players don't know exact custom boss HP offhand. There are **no boss presets** and no example HP magnitude in the placeholder.
  - `type="number"` rejects commas, forcing `500000000000` as a raw 12-digit run.
  - Leaving `Boss HP` empty or `0` (including after switching to `Let me input my DPM` and entering Manual DPM `1,500,000,000`) shows `Estimated kill time —` with only `Most KuroMS bosses have a 20m kill time limit.` — it never says "Enter Boss HP to estimate kill time."
  - Copy nit: `Most KuroMS bosses have a 20m kill time limit.` hedges with "Most" (player wonders whether this boss is an exception) and mixes `20m` with `20-minute`.
- **Repro:** Open `Boss Calculator` → `Boss` section: inspect `Boss name (optional)` and `Boss HP` with no HP entered; try typing commas into `Boss HP`; switch to `Let me input my DPM` with Manual DPM `1500000000` and HP `0`.

**What worked well here:**

- Kill time gives the answer first and states the verdict in plain language independent of color: `Under 20m boss limit by 19m 51s` (green) and `Over 20m boss limit by 12h 13m 26s` (orange/warning fill). Keeps `Boss HP` visible in manual DPM mode (needed for kill time). `Stat-based DPM is a theoretical calculation and is still under testing` is honest (though it doesn't explain *why* results differ or how much to trust it).
- Farming MT skill (`Boomerang Step`) and Boss ST skill (`Assassinate`) are saved separately and both persist across tab switches and reloads.

---

# 4. Set a PP budget in `SCS Optimizer`

### 4.1 [High] Farming-hour conversions and PP farming times across SCS use theoretical PP/h (`2,185.5`), not overkill-adjusted (`1,701.57`), and are labeled only "saved PP/hour"

- **Category:** Misleading budget/farming-time basis (same root issue as 2.1, affecting core Ironman PP planning).
- **What happened:** My Farming Calculator has theoretical `2,185.5 PP/h` and overkill-adjusted `1,701.57 PP/h`.
  - Switching Budget mode to `Farming hours` and entering `100` hours computes **`100 h × 2,185.5 PP/h = 218,550 PP`** (`Effective budget: 218,550 PP`). The rate `2,185.5` is shown but never identified as **theoretical/unadjusted**. At my overkill-adjusted `1,701.57 PP/h`, 100 hours yields only ~`170,157 PP` (~22% less budget than the tool assumes!).
  - In `PP budget` mode that note disappears, so Advisor's hour figures don't even show which rate produced them:
    - `6,380,000 PP` at `50% finish chance` → `2,919.24 hours` (= 6,380,000 ÷ **2,185.5**; at 1,701.57 it would be **3,748.8 hours**).
    - Recommend `80% finish chance` `900,000 PP` → `411.81 hours` (= 900,000 ÷ 2,185.5; at 1,701.57 it is **528.9 hours** — ~117 hours difference).
  - Tooltips on `PP & farming time` and Market Comparison say only `"Farming time uses saved Farming Calculator PP/hour."` — ambiguous, since Farming Calculator displays two PP/hour values.
  - Meanwhile on the **same Results page**, `SCS Progression Impact` uses overkill-adjusted PP/h (`1,701.57 → 1,904.07 PP/h`, explicitly labeled `Uses overkill-adjusted DPM from saved Farming Calculator inputs`) for `Farming PP / hour` and `Farming payback`. Market Comparison (`754.98 hours` at `2,185.5 PP/hour`) and Deep Dive `Compare Two Thresholds` (`754.98 hours / 2,185.5 PP/hour`) also use theoretical while only saying "saved PP/hour".
- **Repro:**
  1. With farming setup from Step 2 configured, open `SCS Optimizer`. Click `Farming hours` under `Budget`, enter `100` → see `× 2,185.5 PP/hour`.
  2. Switch to `PP budget`, enter `900000` → check Advisor/Finish-chance hours and compare `900,000 ÷ 1,701.57` with `SCS Progression Impact` right below using `1,701.57`.

### 4.2 Budget input has no real label, sits ABOVE its unit toggle, and repeats "Effective budget" in 4 places — **Medium** (labeling / layout order)

- **What happened:** In the `.scs-budget-field` container, visual order top-to-bottom is:
  1. `<span class="field-label">Budget</span>` (generic label, doesn't state unit)
  2. The `<input placeholder="e.g. 1000000">` (measured `y = 438`)
  3. Toggle buttons `PP budget` | `Farming hours` (**below** the input box)
  4. `<small class="field-note">Effective budget: —</small>` (`y = 514`)
- Players reach the input box before the buttons defining whether it takes PP or hours; placeholder is the only unit hint (`e.g. 1000000` vs `e.g. 2`).
- The input has no `<label>` or `aria-label` (`label: null, aria: null`); its accessible name is just `"e.g. 1000000"`.
- `"Effective budget"` is jargon for "your budget" (in PP mode `1,000,000` is just repeated in the note, in Advisor's `Effective budget (from Inputs)`, and in the footer). Empty budget also shows inconsistently as `Effective budget: —` in Inputs and `Effective budget: 0 PP` in the Advisor footer.
- **Repro:** Open `SCS Optimizer` → look at the `Budget` block in shared Inputs; click into the input with a screen reader or inspect accessible name; switch `PP budget` / `Farming hours`.
- **Positive:** Switching between `PP budget` and `Farming hours` preserves each mode's own typed value (`1000000` restored when switching back) — inputs are not lost.

### 4.3 Footer debug jargon and oversized accessible label on confidence dropdown — **Low** (clutter / jargon / accessibility)

- Footer line reads: `Effective budget: 1,000,000 PP · fixed target mode · 126 unique policies evaluated.` Even in Fixed target mode it announces `126 unique policies evaluated` and exposes lowercase internal mode names (`fixed target mode`, `recommend mode`).
- `Advisor confidence target` `<label>` wraps not only its `<span>` and `<select>` but also `<small>Used by Recommend mode; confidence planner always lists all levels.</small>` — making its accessible label a ~200-character run-on string containing every option. The note says `"Used by Recommend mode"` even while in Fixed target mode, and refers to a `"confidence planner"` heading that doesn't exist on screen.

**What worked well here:**

- Tier costs are accurate and clearly displayed (`Generate new scroll`, `Reroll`, `Take out scroll`); SCS 1 (`500 / 200 / 300`) vs SCS 3 (`10,000 / 10,000 / 0`) match game values. Expected cost model correctly accounts for SCS 1 take-out economics (`13,800 PP` per perfect slot = 500 generate + 65 expected rerolls × 200 + 300 take out, total `138,000 PP` for 10 slots, vs `660,000 PP`/slot at SCS 3).
- WATK buff checkboxes are synced with My Character and have clear tier-slot rules in tooltip.

---

# 5. Use `Recommend threshold` in SCS Optimizer

### 5.1 [High] Recommendation tells me `Top 9 by range gain` / `≥ 91.34% of max` — not which concrete rolls to settle for

- **Category:** Unactionable answer / missing plain-language concrete example.
- **What happened:** With budget `1,000,000 PP`, `10` slots, confidence `At least 80% chance to finish`, clicking `Recommend threshold` shows:
  - `Recommended threshold (80% target)`: **`Top 9 by range gain`**
  - Subtext: **`≥ 91.34% of max · 9/66 accepted`**
  - Only concrete roll numbers anywhere: **`Avg roll +17.56 LUK / +9.78 WATK`**.
- As an Ironman, my question is *"Should I settle for `17/10` or keep rerolling?"* — I need to know what roll to take out of the generator. Instead:
  - `Top 9` is **not a simple "at least X stat and Y attack" rule**. On Deep Dive's own ranked table, the Top 9 for my character include `+14 LUK / +10 WATK` (rank 9) and `+15 LUK / +10 WATK` (rank 7) and `+20 LUK / +9 WATK` (rank 6), while **excluding** `+18 LUK / +9 WATK` (rank 10) and `+17 LUK / +9 WATK` (rank 12). That's a staircase of 9 scattered cells I cannot memorize at the scroll window.
  - `Avg roll +17.56 LUK / +9.78 WATK` is a fractional *average* — no scroll can roll `17.56` LUK or `9.78` WATK, so I can't use it as a stop rule either.
  - `≥ 91.34% of max` doesn't translate to a roll without doing math I don't know.
  - Nothing on the recommendation summary lists the 9 rolls or even links to "See which 9 rolls these are" (only a generic `Apply & view all viable SCS combinations` button, which opens a grid whose cells display range-gain numbers like `+1,297`, not `14/10` labels — see 6.3).
- **Repro:** `SCS Optimizer` → Results → enter PP budget `1000000` (10 slots) → click `Recommend threshold` → read the main `Recommended threshold` box and try to write down a single attribute/attack cutoff to use in-game.

### 5.2 [High] Expected PP vs finish-chance budgets and the 4-row confidence table contradict each other

- **Category:** Misleading numbers / unexplained expected-vs-quantile distinction.
- **What happened** (same `1,000,000 PP`, 10 slots, `80%` recommend state):
  - Top summary card: `Expected PP for 10 slots` = **`733,333 PP`**, `Completion chance within budget` = `88.99%`.
  - Middle 4-row confidence table:

    | Confidence target | Recommended threshold | Completion chance | Expected total PP |
    |---|---|---|---|
    | `50%` | `Top 7 by range gain` | **`62.58%`** | **`942,857 PP`** |
    | `80%` | `Top 9 by range gain` | `88.99%` | `733,333 PP` |
    | `90%` | `Top 10 by range gain` | `94.92%` | `660,000 PP` |
    | `95%` | `Top 11 by range gain` | `97.87%` | `600,000 PP` |

  - Bottom cards `PP & farming time for the recommended policy`:
    - `50% finish chance` = **`710,000 PP`** (`324.87 hours`) — **conflicting directly with `942,857 PP` in the `50%` row right above it**.
    - `80% finish chance` = **`900,000 PP`** (`411.81 hours`), vs `Expected PP` of `733,333 PP` in the summary.
- Why this breaks player understanding:
  1. A `50%` confidence target row showing `62.58%` completion chance and a **higher** expected cost (`942,857`) than `80%` (`733,333`) looks broken. (It happens because each table row re-optimizes a *different* policy for range gain subject to its target, while the bottom cards hold `Top 9` fixed and compute budgets — never explained in plain language.)
  2. Three meanings of "how much PP do I need" (`733,333` average expected, `900,000` 80% budget, `710,000` vs `942,857` for 50%) are presented without a plain sentence like "On average you'll spend ~733k, but bring 900k to be 80% sure you finish." Player knowledge explicitly says players don't know expected value vs confidence quantiles.
  3. The `%` subtitle is shown only in Recommend summary/table (`≥ 89.93% of max`): in the ranked table on Deep Dive, `Top 10` and `Top 11` can both display **`≥ 89.93% of max`** because their unrounded gains both round to `89.93%` (both show `+1,277` range gain), so the `% of max` text doesn't even distinguish them.
- **Repro:** `SCS Optimizer` → `Recommend threshold` with PP budget `1000000`, slots `10` → compare `Expected PP` card, the four rows of the `Confidence target` table, and the four `PP & farming time for the recommended policy` cards below it.

### 5.3 `SCS Progression Impact` gives flat/identical farming gains for everything, and `-0%` on upgrades — **High** (misleading progression result)

- **Category:** Misleading results + missing model explanation.
- **What happened (Fixed target `By value`, 10 slots):**
  - Switching minimum rolls from `20/10` down to `18/10`, `16/8`, `15/5`, `11/5`, and even `10/5` (all 66 outcomes accepted, average roll `+15 LUK / +7.5 WATK`):
    - `Estimated range after 10 slots` properly changes (`+14,892 (+28.05%)` down to `+11,026 (+20.77%)`) and Boss DPM/kill time properly change.
    - **Yet farming numbers are IDENTICAL for every single target:**
      - `Farming DPM (overkill-adjusted)`: `2,835,950,704 → 3,173,450,704` (`+11.9%`)
      - `Farming PP / hour`: `+202.5 (+11.9%)` (`1,701.57 → 1,904.07`)
      - `Farming kills / min`: `378.13 → 423.13` (`+11.9%`)
      - `Farming EXP / hour` and `Ruined Fragment / hour`: identical gains for all.
    - Consequently `Farming payback` drops from `32,592.59 hours` (`20/10`) to `905.35 hours` (`15/5`) and `493.83 hours` (`10/5`) for the **exact same displayed farming gain** — telling an Ironman that bottom-tier scrolls improve farming just as much as perfect scrolls and pay back 65× faster.
  - Even more alarming at small slot counts (`20/10` fixed target):
    - `Scroll slots to fill = 1`: `Estimated range` goes up `+1,420 (+2.67%)` and boss kill time improves `32.98 seconds`, while farming cards show **`-0 (-0%)`** (negative zero with a minus sign!) and table cells show **`-0%`** for Farming DPM, KPM, PP/h, EXP/h, and ETC/h — next to `1,701.57 → 1,701.57`. A pure upgrade reads as slightly negative.
    - `Scroll slots to fill = 2`: `+5.38%` average range gain, Farming PP/h shows **`+0 (+0%)`** (`1,701.57 → 1,701.57`) and KPM unchanged (`378.13`).
  - Root cause (only derivable from formulas in `How the math works`): overkill-adjusted DPM depends on integer `castsToKill = ceil(mob HP / damage)` — a step function — so gains below a whole-cast threshold round to zero and gains crossing one threshold all jump identically. `SCS Progression Impact ?` never warns about this quantization on the saved mob. (`Farming payback` does handle zero gain cleanly with `—` and `No PP/hour increase to recover the scroll cost`, which is good.)
- **Repro:**
  1. `SCS Optimizer` → Fixed target `By value` with mob `Mutant Snail` and rotation from Step 2.
  2. Try `Minimum attribute`/`Minimum attack` = `20/10`, then `16/8`, then `10/5` and watch `Farming PP / hour` stay `+202.5 (+11.9%)` while payback changes wildly.
  3. Set `Scroll slots to fill = 1` (then `2`) and look at `-0 (-0%)` / `+0 (+0%)` farming cards.

### 5.4 `By % of max` and Advisor help text rely on unexplained optimization jargon; `0%` chance and grammar nits — **Medium / Low**

- **`% of max` meaning unknown (Medium):** Fixed target `By % of max` shows `Minimum % of max (20/10)` number input (`min=0`, `max=100`, `step="any"`) and result `≥ 100% of max` — with **no `?` on the field**. Player knowledge explicitly flags `"What '% of max (20/10)' means"` as unknown. Tooltip only says "percentage of the +20/10 maximum range increase", never explaining with a concrete roll example that it's this roll's character range gain divided by `20/10`'s range gain. Because it's character-specific, the same `%` accepts different roll counts on different characters without saying so. At `0%` it prints ungrammatical **`1 expected rolls / scroll`** (Low).
- **Misleading `0%` completion chance (Low/Medium):** With `1,000,000 PP` budget chasing `20/10` (1/66 chance), `Completion chance within budget` displays flat **`0%`** even though the probability is strictly non-zero (should be `<0.01%` or similar rather than looking impossible).
- **Dense Advisor `?` tooltip (Medium):** The main `Budget & Settle Advisor ?` tooltip is a 120-word paragraph stuffed with jargon explicitly listed as unknown to players:
  - `"evaluates all unique value and rank acceptance policies"`, `"highest expected total range gain meeting your completion-confidence target"`, `"Completion probability uses the exact negative-binomial distribution"`, `"rounded up to tier reroll-cost increments"`.
  - Mentions `Top N` even when in Fixed target `By value` mode where Top N isn't shown.
  - Refers to the button as `Use` when its visible label is `Use target` or `Use recommendation`, and refers to `Active Thresholds` which does not exist on the Results page.
- **Confusingly similar dropdown labels (Low):** `Minimum attribute` / `Minimum attack` (Advisor `By value`) vs `Minimum scroll attribute` / `Minimum scroll attack` (Market Comparison) on the same page. Option text also formats inconsistently: Advisor options are `+17 LUK` / `+10 WATK` while Deep Dive Active Thresholds value options are bare `+17` / `+10`.

### 5.5 Progression Impact misses the 20-minute boss milestone and doesn't name the boss — **Low** (missed visual cue)

- **What happened:** My saved Boss Calculator setup had kill time `21m 6s` (over the 20-minute limit). Every tested 10-slot SCS policy brought it down to `16m 28s`–`16m 41s` — **crossing from failing to beating the 20-minute boss limit**. Progression Impact displays only `Boss kill time saved 4m 37s` and table row `Boss kill time 21m 6s → 16m 28s -4m 37s` with no highlight such as "Now beats the 20-minute limit!". It also doesn't name which boss or HP that `21m 6s` comes from.
- **Repro:** Set Boss Calculator HP so kill time is just over 20m (`14B` HP gave `21m 6s`), then view `SCS Optimizer` → `SCS Progression Impact` with 10 slots.

---

# 6. Apply the recommendation and view viable combinations on the grid

### 6.1 `Use recommendation` (and `Use target`) appears to do nothing — **Medium** (broken-feeling / silent interaction)

- **What happened:** On Results in Recommend mode, clicking `Use recommendation` left the **entire page text 100% unchanged** (verified after a 150ms render wait), produced **no toast, banner, status message, or highlight**, and kept me on Results. It silently updates Active Thresholds on the hidden Deep Dive sub-tab.
- There are **two** apply buttons on the same Advisor card — `Use recommendation` (card header) and `Apply & view all viable SCS combinations` (below result) — with no explanation on the page for how they differ. One looks broken; the other applies and takes me to a visual result.
- **Repro:**
  1. `SCS Optimizer` → Results → `Recommend threshold` (budget `1000000`).
  2. Click `Use recommendation` in the `Budget & Settle Advisor` card header → observe zero visible change on screen.
  3. (Switching to Deep Dive is the only way to discover that `Threshold by rank` changed.)

### 6.2 Applying a recommendation leaves 3 unrelated threshold marker sets ON on the grid — **Medium** (visual clutter / misleading viability colors)

- **What happened:** `Apply & view all viable SCS combinations` works to navigate: switches to Deep Dive, scrolls to `Scroll Outcomes`, and shows dismissible banner `Showing Top 9 by range gain on Scroll Outcomes — matching cells are marked.` (Good.)
- However, on arrival:
  - `Active Thresholds` shows three simultaneous "active" thresholds: **`9/66 ranked`** (Top 9), **`1/66 value`** (`+20/+10`), **`1/66 % max`** (`≥ 100%`). Applying Top 9 only updated the rank threshold and left value (`+20/+10`) and `%` (`≥ 100%`) at defaults.
  - On the grid, all three legend pills are pressed on (`aria-pressed="true"`): **`★ Top 9 by range`** (blue), **`✓ Meets +20/10`** (green), **`% ≥ 100% of max`** (purple).
  - Result: for a `Top 9` recommendation, the grid also highlights `+20/10` with extra green/purple markers and shows green `✓ Meets +20/10` and purple `% ≥ 100% of max` badges as if they were part of my "viable combinations". The banner says "matching cells are marked" without warning that only `★` blue corresponds to my applied recommendation.
- **Repro:** Apply `Top 9` recommendation via `Apply & view all viable SCS combinations` → inspect the three legend badges and the `20/10` cell on the grid, then compare with `Active Thresholds` on the right.

### 6.3 Grid cells show range-gain numbers instead of rolls, and pack 3 badges into a 27px cell — **Medium** (misleading readout / cramped markers / color consistency)

- **What happened:**
  - Default view is `Range increase`: cells show numbers like `+708`, `+1,338`, `+1,420` rather than the roll itself. Rows are labeled `+10`..`+20` and columns `+5`..`+10` under header `Attr \ Attack`, so to know whether `+1,297` is a viable roll I must trace its row header (`+14`) and column header (`+10`) — and `+1,297` can easily be misread as "+1,297 stat/attack".
  - On `20/10` (meets all three markers), a single **`100px × 27.2px` cell** contains:
    - `★` in top-left corner (`::before`, 9.6px)
    - `✓` in top-right corner (`::after`, 9.9px)
    - `%` badge in bottom-right corner (`.scs-maxpercent-marker`, absolute, 9.9px)
    - Centered `+1,420` — whose `innerText` becomes **`+1,420\n%`** (easily glanced as `+1,420%`).
    - In `% of max (20/10)` view, `20/10` displays **`100%`** with the extra tiny `%` marker still next to it (`100% %`).
    - Layered styles on that one cell: blue `2px` outline, green `1px` inset `box-shadow`, pale green background (`rgb(241, 248, 239)`, overriding blue/purple tints), plus all three symbols.
  - There is no plain inline caption on the grid saying what blue / green / purple mean (only inside `?` and in Quick Start). `★` and `✓` symbol badges are also used on every highlighted cell (brief prefers avoiding symbol/emoji icons).
  - **Positive:** The legend badges **are** working toggle buttons — clicking them flips `aria-pressed` and cleanly removes/restores their outlines and badges.

---

# 7. Review Deep Dive

### 7.1 "Active Thresholds" vs simulation policy vs comparison A/B vs pinned policy — four meanings of active — **Medium** (conceptual confusion)

- **What happened on Deep Dive:**
  - `Active Thresholds` has **three** thresholds active at once (`9/66 ranked · 1/66 value · 1/66 % max`) — tooltip clarifies these are just the three marker sets on the grid.
  - `SCS Simulation` has a separate `Acceptance policy` dropdown that picks only **one** of them (`Threshold by rank (top 9)` default — note lowercase `top 9` vs `Top 9` elsewhere).
  - `Compare Two Thresholds` has two independent `Threshold A` (`+17/+10`) and `Threshold B` (`+20/+8`) panels with default values unrelated to my Advisor recommendation. Its `Use active thresholds` button only copies rank→A and value→B (silently ignoring the active `% of max` threshold — only explained in `title`/tooltip).
  - Progression Impact uses yet another active policy (Advisor's policy unless a policy was `View progression impact`-pinned from Deep Dive).
- A player coming back to Deep Dive can't easily answer "Which threshold am I actually using right now?"
- **Repro:** Apply a recommendation on Results, open Deep Dive, and compare `Active Thresholds` header summary with `SCS Simulation` → `Acceptance policy` and `Compare Two Thresholds` A/B values.

### 7.2 Cramped inner scroll boxes, 66-row table inside a 218px box, and large empty whitespace — **Medium** (visual clutter / layout balance)

- **What happened** (measured at wide 1936px inner width, 2-column layout ~1452px wide):
  - Right column `Active Thresholds` card is only `458px` tall but crams in all three threshold editors, three `View progression impact` button rows, and `Scroll Combinations Ranked by Range Increase` — a **66-row table (`scrollHeight: 1928px`) inside a tiny `218px`-tall inner scroll box** (`clientHeight: 218` → only ~5–6 rows visible inside a nested scrollbar on the page).
  - Left column `Compare Two Thresholds` runs down to `y ≈ 1838`, while right-column `SCS Simulation` ends at `y ≈ 1289` — leaving **~565px of blank empty space** below `SCS Simulation` on the right.
  - Bottom `Threshold Options` (`<details>`) expands to show another **nested inner scroll box only `358px` tall** for `2317px` of rows (~10 rows visible at a time inside page scrolling).

### 7.3 `Threshold Options` table shows only 66 value boxes, with confusing labels and double highlighting — **Medium / Low**

- **What happened:**
  - Header static badge `All 66 thresholds` (not a filter — there are no filter buttons/selects inside it) lists only 66 `Minimum roll` (`By value`) policies, even though Advisor mentions `126 unique policies evaluated`. Top N and `% of max` policy options aren't browsable here.
  - Column headers: `Minimum roll` uses `+20 LUK / +10 WATK` while `Avg accepted roll` right beside it uses `+20 / +10` (units dropped). `Expected PP / scroll` shows `660,000 PP` — easily confused with the cost of generating one scroll (`10,000 PP` shown above), rather than expected spend *per successful scroll including failed rolls*. `Accept` (`1.52%`) and `Avg range +%` (`+2.67%`) are terse abbreviations (Low).
  - Rows get two different highlight classes with no visible legend explaining them: `scs-selected-row` (on `+20/+10` matching Active value threshold, even with `6,600,000 PP` total cost) and `scs-affordable-row` (on rows with `Expected PP total ≤ budget`, e.g. `+13 LUK / +10 WATK` at `825,000 PP`). Tooltip only mentions "affordable rows are highlighted" and never explains the selected-row highlight.
  - Also observed: after closing/re-rendering Deep Dive (e.g., clicking a pin button and returning), `Threshold Options` `<details>` is collapsed again.

### 7.4 Deep Dive SCS Simulation: mean/median hide failed-run costs, `P5–P95` unexplained, mislabeled chart — **Medium** (misleading statistic label / missing explanation / chart label bug)

- **What happened:** Ran `Run simulation` in `SCS Simulation` with `Threshold by rank (top 9)` and budget `1,000,000 PP` (`4000 trials`):
  - `Completed within budget`: `89.1%` (`3564 / 4000 trials`) — **10.9% of trials failed**.
  - `Median PP cost`: `690,000 PP` (`P5–P95 410,000 PP – 960,000 PP`).
  - `Mean PP cost`: **`685,951 PP`** (`Min 250,000 PP · Max 1,000,000 PP`).
  - The mean is computed over **completed trials only**, throwing out the expensive failed attempts that burned budget — which is why the simulated `Mean PP cost` (`685,951`) is **lower than the exact `Expected PP for 10 slots` (`733,333 PP`)** shown on Results for the very same policy. A player comparing Results and Simulation sees contradictory "averages" and gets an optimistic picture of typical cost. Only the `?` tooltip mentions `"completed-trial PP cost"` (using jargon); the stat cards themselves just say `Mean PP cost` and `Median PP cost`.
  - `P5–P95` is never explained in plain language ("middle 80% of runs") anywhere visible or in `?` (player knowledge lists P5/P95 as unknown).
  - Chart issues:
    - SVG `aria-label` has a duplicated-word bug: **`"Total PP Cost Distribution distribution from 250,000 PP to 1,000,000 PP"`**.
    - Median vertical line is at SVG `x = 360.96`, but median label `690,000 PP` is centered at `x = 310` (~51 units away, not under its line — same off-center median label bug as Farming simulation).
    - Bottom axis labels `250,000 PP`, `690,000 PP`, `1,000,000 PP` don't identify themselves as min/median/max, and `Budget` text (`x = 602`) plus budget line (`x = 604`) sit right on top of the max (`1,000,000 PP`) edge.
- **Repro:** Deep Dive → `SCS Simulation` → keep default policy `Threshold by rank (top 9)` with PP budget `1000000` → `Run simulation`; compare `Mean PP cost` and `Completed within budget` against Results `Expected PP` (`733,333`), and inspect chart labels.

### 7.5 Compare Two Thresholds: tiny `range gain / PP` decimals and unshown budget basis — **Low**

- **What happened:**
  - `Average range gain / PP` row shows **`+0.0084 / PP`** vs **`+0.006 / PP`** — microscopic decimals per single PP with inconsistent decimal lengths (`0.006` has trailing zeros stripped vs `0.0084`), and no intuitive scale (range gain per 10,000-PP roll would be concrete numbers like ~84 vs ~60).
  - `Chance within budget` (`8.16%` vs `1.57%`) doesn't remind me what budget value is being used (it's far above in shared Inputs).
  - Otherwise, the A/B comparison gives lots of concrete, genuinely useful numbers (`4/66`, `16.5` expected rolls, `165,000 PP` per scroll, `1,650,000 PP` for 10 slots, `+18.5 LUK / +10 WATK`) in a clean 3-column table.

**What worked well on Deep Dive:**

- `View progression impact` buttons (e.g. `View progression impact: Threshold A (+17/+10)`) work cleanly: switch to Results, scroll to `SCS Progression Impact`, show `Pinned: Threshold A` badge, `Follow Advisor` button, and clear copy (`Live from the Deep Dive threshold; change it there or click Follow Advisor to unpin.`). Clicking `Follow Advisor` restores the Advisor policy cleanly.
- `Apply & view all viable SCS combinations` scrolls to the grid with a dismissible banner, and legend badges toggle their markers reliably.

---

# Cross-cutting observations (beyond a single step)

1. **Theoretical vs overkill-adjusted basis is mixed without clear labels (High, repeated above):** Farming Target Estimator, SCS Farming-hours conversion, SCS Advisor farming hours, Market Comparison farming time, and Deep Dive Compare farming time all use theoretical PP/h (`2,185.5`); Leveling Estimator and SCS Progression Impact use overkill-adjusted (`1,701.57`) and *do* label it. Fix by labeling every hour figure with `Theoretical` or `Overkill-adjusted` and using one consistent basis (preferably overkill-adjusted for "how long do I farm" questions, with theoretical shown secondarily).
2. **"Expected" vs "finish chance" vs "simulated mean" are never reconciled in plain sentences:** Players repeatedly see 3–4 different PP numbers for the same goal (`733,333` expected, `900,000` 80% budget, `942,857` table 50% row, `710,000` card 50% budget, `685,951` simulation mean) and have no way to tell which number to actually farm.
3. **Unexplained terms explicitly listed in player knowledge appear throughout:** `Short DPM`, `MT`/`ST`/`FMA`, `Signature`, `Other active`, `DPM` (never expanded), `% of max (20/10)`, `range gain per PP`, `average accepted roll`, `completion chance`, `negative-binomial distribution`, `Median (P50)`, `P5–P95`, `Std. dev.`, `confidence planner`, `126 unique policies`.
4. **Inconsistent empty/missing and zero displays:** Some places show `—` when inputs are missing (Target Estimator, Boss kill time, payback at zero gain — good); others show `0 - 0` Range, `0` Power, `0` PP/h, or `0%` completion chance, and exclusions can push Power negative (`-3,380`). Zero-gain upgrades show `-0 (-0%)`.
5. **Developer-flavored header button (`Copy input JSON`):** Appears in the header on Farming (`title`: *"Copy the current calculator inputs as JSON for local testing..."*) but not on My Character or SCS Optimizer. "for local testing" is developer jargon, and there is no corresponding Import JSON UI. It does give good button feedback (`Copied input JSON`) with no console errors. — **Low**.

## Market Comparison & cross-feature positives

- **Regular Server Market Comparison:** Clearly badged `Regular server` and its `?` tooltip states "For regular (non-Ironman) servers where Superior Chaos Scrolls can be traded", so Ironman players know it doesn't apply to them.
- Entering a market price produces a clear, plain-language verdict with concrete numbers:
  - At `120,000 PP` for `17/10` (self-gen expected `165,000 PP`): `Save 45,000 PP / scroll`, `27.27% below break-even · 450,000 PP over 10 slots`, `Buying is cheaper on average`, plus a plain-English sentence.
  - At `200,000 PP`: `Costs 35,000 PP more / scroll`, `Self-generating is cheaper on average`.
  - Minor nit: a separate readout box `Market price / scroll` echoes the input `Market price (PP / scroll)` right next to/below it (redundant label repetition), and farming-time hours here use theoretical `2,185.5 PP/h` (covered in 4.1).

## Summary of testing hygiene

- **Source-code / file discipline:** No source files were inspected, and no project files were modified during the test session. All saved calculator inputs persisted correctly in localStorage (`kuroms-ironman-tool-state-v15`, with `character`, `bonuses`, `farming`, `boss`, `scs` keys) across tab switches and a full page reload.
- **Browser session note:** The desktop browser disconnected during the very last keyboard-Tab focus-style check (OpenCode host disconnect, not an app crash). All findings above were already verified before that point; keyboard `:focus-visible` outlines after real Tab presses are the one minor check that could not be completed.
