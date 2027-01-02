# Versioning

Release history for KuroMS Ironman Tool. Current version: `v4.0.0`.

## v4.0.0 (2027-01-02) — Gear Catalogue

- **Gear Catalogue tab:** added a top-level **Gear Catalogue** tab in both Ironman and Regular modes (plus a Home **Lookup & Rankings** link) covering every item in the curated progression gear dataset; gear is split into **Crafted** (boss sets with progression source showing the crafting bosses), **Boss drops** (direct boss gear drops grouped by boss, including set shoulders/belts that are drops), and **Non-boss** (regional/ETC-exchanged upgrades plus Other curated gear); each group is split into **Weapons** (including shields), **Armor**, **Accessories**, and **Other Gear** subgroups so weapons and shields stay separate from armor even within the same class, then divided by base class
- **Directory, search, and filters:** added a **Search gear by name** bar plus **Gear source** (Crafted / Boss drops / Non-boss), **Item category** (Weapon, Overall, Android Heart, etc.), and **Boss series** (Non-boss second, then boss/set series in progression order) filter dropdowns with live filtering and item counts; items within each class use a consistent slot/ID order across classes within a boss/set group, the directory occupies the majority of the page in a multi-column item grid while the stat panel stays a compact left-side panel on desktop (and above the directory on mobile so deep-linked items are read first), and selecting an item opens its detail view with the bundled item icon, requirement block, class strip, and in-game-style stat window
- **Prime stage preview:** detail stats toggle through **Clean / Crafted / Pre-scroll / Post-scroll / Fused** with a **Preview main stat** selector that defaults from gear class (Warrior STR, Magician INT, Bowman DEX, Thief LUK; Pirate/universal uses highest base stat, STR on ties), matching Gear Audit's Check Prime stage calculations; the stage selector only shows applicable stages (Clean always; Crafted only with Maker crafting/Superior gems; Pre-scroll only with leveling/absorption; Post-scroll only when scrollable; Fused only when fusible, e.g. Luna Crystal Key shows only Clean and Post-scroll), with Pre-scroll labeled **Final** when the item has 0 scroll slots, and the selected stage's breakdown plus set/source, slots, fusion donor, and cleaned description are shown in a sharp-cornered blue in-game-tooltip-style stat panel
- **Focused gear stats and icons:** the catalogue shows only the six modeled gear stats (STR/DEX/INT/LUK/Watt/Matt) and bundles minimal individual item icons from KuroDB item-atlas crops for the curated gear set only
- **Item deep links from Gear Audit:** Gear Audit item names in Current view, Check Prime for each stage, and Equipment Stats now link to the same-mode Gear Catalogue item at `?item=<itemId>`; selecting a catalogue item updates the URL query so each gear piece has a shareable link

## v3.6.3 (2027-01-02) — Separate pet equipment from gear prime and suggestions

- **Separate pet equipment table:** stat-bearing pet equipment now appears in its own **Pet Equipment** table below regular gear in Gear Audit for both **Current view** and **Check Prime for each stage**; pet equipment rows no longer mix into regular gear range-gain sorting
- **Pet equipment excluded from prime and suggestions:** pet equipment no longer counts toward **Overall Prime %**, **Gear pieces checked**, or **Remake / Buy / Fuse Suggestions**, so high-RNG pet equipment scroll potential does not crowd out actual regular gear upgrades

## v3.6.2 (2027-01-02) — Luna Crystal Key pet equipment prime

- **Pet equipment in prime comparison:** stat-bearing pet equipment such as Luna Crystal Key (1802653) now appears in Character Lookup Gear Audit, remake/buy suggestions, Overall Prime %, and Compare two using the same stat columns, range/spell power gains, and Gear % calculations as regular gear; `slot: petEquip` entries are included even when KuroMS returns extra pet equips under `equipment.cosmetic`, and Equipment Stats treats them as pet equipment rather than cosmetic
- **Luna Crystal Key data:** fixed base +10 Watt/Matt with 8 fixed upgrade slots (no Golden Hammers); its dedicated Scroll for Pet Equip. for All Stats and Attack 100% (2048018) rolls +1 to +6 separately for STR, DEX, INT, LUK, Watt, and Matt per slot, so prime uses the +6 ceiling (48 all stats and 58 Watt/Matt)
- **Pre-scroll column highlight:** in Gear Audit's **Check Prime for each stage** view, the **Pre-scroll** column is highlighted with a distinct accent color across the header, sticky header, and stage cells
- **Post-scroll for non-scrollable items:** items with no upgrade slots now show `—` in **Post-scroll** instead of repeating their Pre-scroll stats

## v3.6.1 (2027-01-02) — Suggestion sorting options

- **Remake / Buy / Fuse Suggestions:** removed the top-right upgrade count badge and added a sort toggle with **Max range gain** first/default (or Spell power gain / Raw gap fallback) and **Gear % of prime** second (lowest first; in this mode Gear % becomes the bold primary stat and gain is secondary)
- **Gollux inferred clear:** clearing Magnus in boss history adds a **Cleared (note)** tag to Gollux in the Full Progression Path without adding explanation text; the note says Gollux clears are confirmed by Magnus clears instead

## v3.6.0 (2027-01-02) — Home page, Bossing tab, and progression polish

- **Gollux note wording:** updated the Full Progression Path note to say Gollux clears are not shown in the character info page on the KuroMS website, avoiding technical API wording
- **Layout tweak:** moved the Overall Prime % panel between the Full Progression Path and Gear Audit so hiding/showing the path visibly shifts the sections below
- **Bossing tab:** renamed the Ironman **Boss** navigation tab to **Bossing**, moved its canonical URL to `/ironman/bossing`, and kept `/ironman/boss` redirecting to the new path
- **Home page:** `/` is now a shared Home page with short descriptions grouped by purpose (Plan & Calculate, Lookup & Rankings, Market & Prices), plus links to the KuroMS website and database; Home is also in the nav. Unknown paths and invalid/cross-mode routes redirect to Home; mode roots, trailing slashes, and legacy `/ironman/boss` keep their redirects

## v3.5.6 (2027-01-02) — Consolidated Gear Audit tabs

- **Gear Audit tabs:** moved **Equipment Stats** into Gear Audit as the third tab alongside **Current view** and **Check Prime for each stage**, removing the separate top-level Gear Progression / Equipment Stats switcher
- **Equipment Stats view:** keeps the Equipment & Item Stats table, totals warning, collapsed no-stat cosmetic/pet lists, and the Range Gain Basis / Spell Power Basis card below Gear Audit
- **Farming mob icon:** centered the selected mob icon in the Farming Location panel instead of only above the mob selector
- **Overall Prime % labels:** removed the top-right badge and renamed the current/full-prime range boxes with `(gear only)`
- **Full Progression Path:** removed the Lv 250 / Lv 270 level-milestone row
- **Boss clear confirmation:** parses public card `history.bosses` and adds supporting **Cleared** badges on timeline bosses/CRA bosses plus an **Already cleared on this character** note for a recommended next boss; gear stage remains primary and missing/unknown history is treated as unknown. Gollux is mapped but noted as unconfirmed because Gollux clears are not shown in the character info page on the KuroMS website

## v3.5.5 (2027-01-02) — Gear Audit prime stages and Farming KPM mode

- **Check Prime for each stage tab:** added an advanced Gear Audit view showing cumulative max main stat and attack after each stage — Clean, Crafted (+ crafting + superior gems), Pre-scroll (+ leveling + absorption), Post-scroll (+ scrolling), and Fused (+ fusion) — with per-stage bonus breakdowns and always-final fused prime for fusible items
- **Gear Audit polish:** moved the larger Current view / Check Prime for each stage toggle to the top right and top-aligned stage rows so final stat totals line up across the row
- **Farming KPM mode:** added **Let me input KPM** to Farming in both Ironman and Regular modes, with a Kuro Widget (F9 → Progress → Start tracking) hint; KPM directly drives kills/hour, EXP/hour, PP/hour, ETC drops, target time, leveling, and saved farming rates
- **Hyper Prices cleanup:** removed the long methodology paragraph above the table; the HelpHint keeps the details
- **Scope:** prime stages show main stat and attack only, no secondary stats or character comparison; the current Gear Audit view and controls are unchanged

## v3.5.4 (2027-01-01) — Concise Legion bonus guidance

- **Legion priority guide:** shortened the Legion bonus section in Upgrade Priority to focus on the recommended order and key exceptions
- **Help text cleanup:** trimmed the Legion bonus calculator help and math reference notes to remove redundant details

## v3.5.3 (2027-01-01) — Legion priority guide and data correction

- **Legion priority guide:** updated the Upgrade Priority guide with the current Legion bonus order and concise crit/CDR notes
- **Legion bonus reference:** added full job-specific Legion bonus details to the game-knowledge reference
- **Data correction:** removed an unobtainable Fafnir Lost Cannon stub from curated CRA data; live Hand Cannons remain on their playable `149`-band IDs

## v3.5.2 (2026-12-31) — Maintenance workflow docs

- **Maintenance playbooks:** added `AGENTS.md`, `CONTRIBUTING.md`, and `docs/maintenance/` covering source/evidence policy, game-update intake, update playbook, change matrix, and an update-history template
- **Game update intake:** documents public KuroMS announcements, maintainer-provided patch notes for small/non-public patches, targeted KuroDB lookups, Kurobot summaries, and in-game verification rules; no private-chat scraping
- **Issue templates:** added GitHub forms for game updates/patch notes, data corrections, new content/systems, and bug reports
- **DPM guidance:** Manual DPM remains primary; Calculate DPM is documented as legacy/best-effort
- **README cleanup:** condensed the Features table into short one-line highlights
- **Phase 2 registry design:** added `docs/maintenance/registry-design.md` covering the proposed `data/game/` registries, schemas, API compatibility diagnostics, validation rules, and migration plan
- **Game registry foundation:** added validated `data/game/` registries for jobs, job labels/order, job buffs/effects, weapon types, equipment slots, support status, sources, and manifest; job catalog, job options, weapon multipliers, slot labels, and job attack buffs now read from those registries
- **API compatibility handling:** unknown jobs, equipment slots, weapon types, and duplicate weapon-slot entries are detected by maintainer/test diagnostics and documented in the maintenance guides rather than shown as website notices
- **Support matrix and knowledge index:** Calculate DPM availability uses the support registry; added `docs/game-knowledge/README.md` and `data/game/README.md` linking game facts, registries, and maintenance docs

## v3.5.1 (2026-12-31) — Gear Audit main weapon fix

- **Correct main weapon multiplier:** Gear Audit, Range Gain Basis, Overall Prime %, Gear Comparison, and Character Lookup now pick the character's real combat weapon when the public card also includes a decorative Android weapon such as Christmas Tree
- **Duplicate weapon-slot handling:** combat weapons outrank decorative/cosmetic weapon entries by recognized curated gear, relevant attack stat, upgrades, item level, and total stats instead of relying on card order; decorative weapons still contribute their displayed equipment stats

## v3.5.0 (2026-12-31) — Magician SCS Optimizer

- **Magician SCS Optimizer:** SCS Optimizer, SCS Market, Roll Checker, Simulation, and Progression Impact now support Magician using exact Spell Power `S = Total INT + 5 × Matt + max(0, Total INT − 10,000)` for every outcome, including rolls crossing the 10,000 INT breakpoint
- **Spell Power labels throughout SCS:** Step 1 shows a Matt-to-INT Reference and lets the Quick Roll Calculator use Matt gain; outcome rankings, thresholds, Batch Planner, Advisor, Simulation, and Regular SCS Market show Spell Power/Matt values and labels
- **Compact Active Thresholds headers:** the ranked table in Deep Dive now uses two-line `Spell Power increase` / `Range increase` and `% of max (20/10)` column headers so they take less horizontal space
- **Two-tier Matt-to-INT reference:** shows both INT scaling tiers clearly — INT below 10,000 (1 SCS Matt ≈ 5 × multiplier INT, +1 INT = +1 Spell Power) and INT 10,000 or higher (1 SCS Matt ≈ 2.5 × multiplier INT, +1 INT = +2 Spell Power) — with the saved character's current tier highlighted, active Matt buff multiplier, and exact crossing behavior noted
- **Magician Step 0 onboarding:** Magician can be selected directly in SCS Step 0 with INT and Magic attack (Matt) fields and no Mastery/Crit inputs
- **Magician job Magic ATT buffs:** Blaze Wizard Final Flame Elemental (+3%) and Battle Mage Dark Aura (+7%) are applied automatically to pre-buff gear Matt in Quick Spell Power, Character Lookup, SCS, and Character Compare; flat +40 / active +10 values remain part of final panel Matt
- **Scope unchanged for damage:** Magician SCS Progression Impact shows Spell Power only; Calculate DPM (Farming/Boss) remains disabled for Magician because the full damage pipeline is not yet supported

## v3.4.10 (2026-12-31) — Round 4 UX fixes

- **Magician state isolation:** Magic attack (Matt) is stored separately from physical Weapon attack, so trying Magician no longer overwrites a saved physical character; My Character also remembers each base class's last Job and Weapon selection and keeps Magician quick-calculator values separate
- **Guides menu click fix:** clicking Guides now opens the dropdown reliably instead of closing the hover-opened menu; clicking again, Escape, or outside click closes it
- **Regular buff consistency:** Regular Character Lookup now applies Echo of Hero (+4%) automatically whenever Call of the Wild is off, matching My Character; Echo is no longer a misleading third checkbox, buff labels include percentages, and My Character no longer repeats checked party buffs as duplicate cards
- **Narrow table and navigation fixes:** Hyper Prices keeps the Job column and expanded Unit price visible while horizontally scrolling; the main nav wraps to a second row at narrow widths instead of hiding SCS Optimizer; Gear Audit Fuse rows keep donor names visible beside the frozen Slot column
- **Magician zero inputs:** explicit 0 INT or Matt now calculates Spell Power normally instead of showing the missing-input prompt
- **Magician comparison wording:** Compare two now uses spell power and Matt wording on Magician comparisons and omits weapon-attack-buff copy for Magician-only comparisons
- **Copy and help polish:** Quick Start now points to Reset to default at the top of the Character card; Patch Notes hide internal repository paths and maintenance chatter; the Magician Spell Power formula is now on the default Range & stats tab of How the calculations work
- **Minor polish:** ranking summary uses the Lv 280+ pool denominator correctly, Farming PP / kill shows three decimals, Cannon Master naming is consistent in filters, and the Magician Formula badge capitalizes Magician

## v3.4.9 (2026-12-31) — Magician My Character Spell Power

- **Magician in My Character:** added Magician base class and jobs with INT and Magic attack (Matt) inputs; LUK, STR, DEX, Mastery, and Crit fields are omitted for Magician
- **Static Spell Power instead of Range:** shows `S = Total INT + 5 × Matt + max(0, Total INT − 10,000)` as a single Spell Power value; physical Range and Power are hidden for Magician
- **Quick Spell Power Calculator:** adds the entered INT increase directly and multiplies the pre-buff Matt increase by the active Matt buff multiplier, then recalculates Spell Power across the 10,000 INT breakpoint with current, new, and gain values
- **Scope guards:** SCS Optimizer, SCS Market Comparison, and Calculate DPM show a clear not-yet-available notice for Magician; Magician is excluded from setup onboarding and damage bonuses remain hidden
- **Docs and tests:** added `docs/game-knowledge/magician_testing.md` with the Blaze Wizard testing protocol and updated formula, requirements, user guide, How the calculations work, and regression tests
- **Docs organization:** moved player guides to `docs/guides/` and game-knowledge references to `docs/game-knowledge/`; app requirements, release history, and UX reports remain in the docs root and `docs/tests/`

## v3.4.8 (2026-12-31) — Magician Gear Audit cleanup

- **LUK removed for Magician Gear Progression:** Magician Gear Audit and prime comparison no longer show or compare LUK; only INT and Matt are used for Magician Spell Power
- **Magician Formula clarity:** added a subtitle to the stat breakdown clarifying that it uses base INT and gear stats only and does not include job skills, Hyper Stats, Hyper skills, or set bonuses
- **Related docs and tests:** updated requirements, formula reference, How the calculations work, and regression tests for the reduced Magician stat columns

## v3.4.7 (2026-12-30) — Magician Spell Power support in Gear Progression

- **Magician Character Lookup support:** Magician cards in Character Lookup now use KuroMS Spell Power instead of physical weapon range for Gear Audit, Gear %, Overall Prime %, and Compare two
  - Formula: `S = Total INT + (INT above 10,000) + 5 × Gear Matt`, shown literally as `= Total INT up to 10,000 + 2 × (INT above 10,000) + 5 × Gear Matt`
  - First 10,000 total INT counts once; INT above 10,000 counts twice; each Gear Matt is worth 5 INT up to 10,000 INT and 2.5 INT above it; LUK does not contribute
  - Equipment Matt is multiplied by active lookup attack buffs (Call of the Wild, Empress's Prayer, and applicable job buffs; Ironman fixed `@buffme` or Regular lookup settings)
  - Exact Spell Power is used for per-item gains, Gear %, and Overall Prime so upgrades crossing the 10,000 INT breakpoint are evaluated correctly
  - Labels use Spell power gain / Spell power basis / estimated current and full-prime spell power / Net spell power
  - Public-card-only disclaimer notes that extra INT or Matt from job skills, passives, or set bonuses still count in-game but are unavailable from character search
- **Magician Formula card:** Magician cards show a compact formula and current stat breakdown (Total INT, buffed Gear Matt, 10,000 INT bonus, Current Spell Power) with underlined calculated values and two Matt-to-INT ratio panels (`INT up to 10,000: 1 Matt = 5 INT`; `INT above 10,000: 1 Matt = 2.5 INT`)
- **Docs and tests:** updated How the calculations work, formula reference, requirements, user guide, and Kurobot Q&A with the Spell Power conversion and fixed Magician calibration constants (`830`, `14.14`, `24.4`, `0.336`) documented for future damage calculation

## v3.4.6 (2026-12-30) — Overall Prime % panel and localhost analytics guard

- **Overall Prime %:** added a separate whole-character prime panel below Progression Review / Suggestions comparing current estimated max range with full-prime max range using the same character, buffs, weapon, selected Fused states, and recomputed gear Watt; prime-unknown items remain at current stats and are counted
- **Clearer estimate labels:** Overall Prime % labels and help text clarify the ranges are gear-based estimates from public-card base stats + displayed gear, active buffs, and weapon multiplier only, excluding other passives/set bonuses
- **Compare two Overall Prime %:** each side overview card in Character Comparison now shows that character's **Overall Prime %** gear-based range estimate in the top-right corner (replacing the range-basis badge) with current/full-prime estimated max range beneath it
- **Patch notes dates:** all release headings now include their release date, and the Patch Notes dialog displays the date for both the current and previous releases
- **Compare portrait alignment:** fixed Compare side portrait frame heights (116px desktop / 104px mobile) so differing character sprite heights no longer misalign the summary panels between the two characters
- **Cloudflare Analytics guard:** skips the Web Analytics beacon on `localhost`, `127.0.0.1`, `::1`, `[::1]`, and `0.0.0.0` so local dev and Playwright e2e runs do not count as visits

## v3.4.5 (2026-12-30) — Cloudflare Web Analytics beacon

- Added the Cloudflare Web Analytics beacon snippet to `index.html` to collect privacy-first visitor page views and referrer/performance metrics
- Enlarged the Farming mob icon to 1.5× (6rem) so it remains smaller than the 14rem boss icon
- Placed the Farming mob selector and Mob HP stat box side by side to reduce vertical space, with Mob HP matching the ETC drops column width for a two-column layout

## v3.4.4 (2026-12-30) — Boss monster icons and custom Orange Mushroom icon

- **Boss monster icons:** Boss Calculator **Boss preset** now shows the selected boss's bundled KuroDB monster icon above the selector
  - Added local KuroDB icons for all 13 released boss presets
  - **Chaos Horntail** uses Horntail's Head A (`8810002`) because KuroDB's `8810025` entity icon is only a 4×4 placeholder
- **Boss icon layout:** enlarged the boss icon (14rem) and centered it above the preset/HP inputs; aligned the nearby two-column inputs cleanly
- **Comparison portraits:** Compare two mode now shows each character's portrait in its side overview card
- **Custom option icons:** **Custom mob** in Farming and **Custom / manual HP** in Boss Calculator now use the bundled Orange Mushroom (`1210102`) icon
- Updated docs, data notes, and tests

## v3.4.3 (2026-12-30) — Fusion suggestions, mode-aware Lookup buffs, Upgrade Priority guide, and UI fixes

- **Fuse suggestions alongside Remake / Buy**
  - For every unfused fusible equipped item, Gear Audit adds a second **Fuse** line under its item row showing the best matching donor, donor fusion stat bonuses, and range gain from fusing the current item (bonus only, not a full replacement)
  - Fusion range gain is added to the same top-5 ranking as Remake / Buy suggestions so players can compare fusing current gear against remaking/buying another piece
  - Table sorting keeps the Fuse line bundled under its parent item row rather than sorting it independently; the suggestions list ranks Fuse and replacement entries separately by gain
  - Fusion suggestions show only while the item's Fused checkbox is unchecked; costs, resources, and donor ownership are not modeled (user judgement)
- **Weapon-class matching in fusion donors**
  - Fixed donor matching to enforce `weaponClassMustMatch` from the fusing docs (same job, slot, and weapon class)
  - Example: Fafnir Damascus (dagger `1332225`) uses fused Raven Horn Baselard Watt final 326 → 65 (fused Watt prime 467); Fafnir Rapid Edge (katara `1342082`) now uses fused Raven Horn Shadow Katara Watt final 251 → 50 (fused Watt prime 390) instead of a dagger donor
- **Gear Audit buff settings are mode-aware**
  - Ironman Character Lookup now auto-applies fixed `@buffme` values (Maple / Monkey Warrior Lv 50 = +25% base stats and Call of the Wild + Empress's Prayer = ×1.144 Watt) with no manual Maple dropdown or Watt buff checkboxes
  - Regular Character Lookup keeps its per-IGN Maple / Monkey Warrior level dropdown and Echo of Hero / Call of the Wild / Empress's Prayer checkboxes
  - Character Comparison follows the same split: Regular keeps shared range controls; Ironman shows a fixed automatic summary
- **Individual job weapon attack buffs apply in both modes**
  - Bowmaster Marksmanship (+25%), Corsair Jolly Roger (+20%), and Buccaneer Crossbones (+15%) now apply in Ironman as well as Regular for My Character, Quick Range Calculator, Power exclusions, SCS tools, and Character Lookup
  - Character Lookup Gear Audit and Gear Comparison automatically apply the card job's individual job weapon attack buff (for example, a Bowmaster card adds ×1.25 Watt to the lookup multiplier, giving ×1.43 in Ironman with Call + Empress)
  - Regular Gear Audit shows `Auto job buff: <name> +%` next to the manual controls; Ironman shows the job buff in its automatic settings summary
- **Footer layout:** reorganized into three rows — credit + GitHub, feedback/Discord contact prompt, and Nexon copyright
- **SCS Optimizer copy:** simplified the Step 1 and Step 3 descriptions to focus on the main actions
- **Guides menu:** **Ironman Guide** is now available from the Guides dropdown in both Ironman and Regular modes (Quick Start callout remains Ironman-only)
- **Upgrade Priority guide:** added a **Guides → Upgrade Priority** dialog in both Ironman and Regular modes, rendered from `docs/guides/personal_upgrade_priority.md`; Lv.40 skills through Hyper Stat are shown in a table with separate **Farming priority** and **Best for bossing** columns (Hyper 3 shares one merged cell), using arrow symbols in the rendered guide, keeping boss-related stats at the end of farming priorities and farming-related stats at the end of bossing priorities, followed by Legion bonus order and a worked example showing why lower Crit Rate / Crit Damage % comes first
- **My Character stat field highlight:** main and secondary stat input boxes use a distinct accent border color while blocked unused stats keep the muted disabled border
- **Ranking level labels:** the summary/subtitle level text (`Lv 280+` / `Lv 291+`) now follows the selected level filter in both Ironman and Regular rankings, including infographics
- Updated requirements, user guide, Math docs, formula/gear RNG docs, SCS docs, README, unit tests, and e2e coverage (new fusion-suggestion, Lookup buff/job buff, and ranking level-label tests)

## v3.4.1 (2026-12-30) — Fused donor prime fix

- **Fusion donor bonus now uses the donor's fused final stats**
  - Fixed Gear Audit fused prime calculation to use the donor's final fused prime (including the donor's own fusion bonus) instead of the donor's unfused prime; multi-tier chains resolve recursively with cycle protection, and donor candidates are compared by final fused attack
  - Example: Fafnir Damascus (`1332225`) uses Raven Horn Baselard fused Watt prime 326 (unfused 276 + 50 from Royal Von Leon Dagger) → `round(326 × 0.20) = 65` Watt bonus, so fused Watt prime is 467 (unfused 402 + 65) and fused LUK prime is 446 (unfused 414 + 32)
  - Also fixes fused primes for AbsoLab gear whose Tyrant/CRA donors can themselves fuse (e.g. AbsoLab Knight Gloves fused STR 287 / Watt 190)
  - Updated formula, gear RNG, Math docs, requirements, and regression tests

## v3.4.0 (2026-12-29) — Job selector, automatic weapon attack buffs, and AbsoLab glove scroll

- **Job selector and weapon attack buffs**
  - Added **Job** as an essential Character stat in My Character and Step 0 onboarding, filtered by Base class (pirate jobs split by Melee/Ranged class); changing Base class resets Job and Weapon to class defaults
  - My Character shows a read-only active buff list with percent Watt values, source, and combined multiplier; individual job attack buffs are automated while Regular party buffs keep checkboxes
  - **Ironman mode:** Call of the Wild (+10%) and Empress's Prayer (+4%) are always on for every job → ×1.144; Echo of Hero is overwritten by Call of the Wild and individual job buffs are not included in Ironman
  - **Regular mode individual job buffs (max-level values from kurobot, auto-selected from Job):** Bowmaster Marksmanship (+25%), Corsair Jolly Roger (+20%), Buccaneer Crossbones (+15%); other jobs have no individual job buff
  - **Regular mode personal/party buffs:** Echo of Hero (+4%) is a personal buff active automatically when Call of the Wild is unchecked; Call of the Wild (+10%) is a party checkbox that overrides Echo of Hero; Empress's Prayer (+4%) is a separate party checkbox; party checkboxes default checked
  - The combined multiplier flows through Quick Range Calculator, Power off-hand exclusions, SCS Optimizer/Quick Roll Calculator/Market Comparison/Simulation/Progression Impact; legacy saves keep Call/Empress flags, derive a Job from saved class/weapon, and drop legacy Echo flags
- **Gear progression scroll fix**
  - **AbsoLab gloves** now use **AbsoLab's Glove Scroll (2049560)** for prime scrolling and breakdown labels instead of Tyrant's Glove Scroll; Tyrant gloves keep Tyrant's Glove Scroll (2049542)
- **Regular landing page**
  - Regular mode now opens on **SCS Optimizer** instead of Hyper Prices, matching Ironman mode; Regular tab order is **SCS Optimizer → SCS Market → Hyper Prices**
  - `/regular` and `/` with Regular as the last-used mode redirect to `/regular/scs`, so normal visits no longer trigger KuroMS Market API calls until Hyper Prices is opened
- Updated Math docs, Quick Start, user guide, requirements, README, and tests

## v3.3.0 (2026-12-29) — Regular-mode Player Ranking

- **Player Ranking in Regular mode (`/regular/rankings`)**
  - Added a Regular-mode **Player Ranking** tab copied from the Ironman Ranking leaderboard, filters, and infographics
  - Combines public KuroMS **Regular** (`mode=normal`), **Hardcore** (`mode=hardcore`), and **Fallen** (`mode=hardcore-fallen`) rankings for Lv 280+ players
  - Status filter: **All / Regular / Hardcore / Fallen**; search by name, class/base-class/job filter, Lv 280+ / Lv 291+ toggle, sorting by level and EXP, and 20-row pagination
  - **Look up** opens Regular, Hardcore, and Fallen players in Character Lookup; the **Playtime** column is omitted in Regular mode because KuroMS does not provide playtime for regular players (the ranking API returns `ironman_playtime: 0` and regular character cards have no Ironman block)
  - **View infographics** shows Player Infographics with Regular/Hardcore/Fallen counts plus job, guild, and level distributions
  - **Guild distribution grouping:** in Rankings infographics (Ironman and Regular), named guilds with under 1% of solo players are grouped into a single **Other** row at the end of the chart; **No guild** remains separate
- **UI copy pass for mode split and panel moves**
  - Updated Regular-mode header subtitle, Quick Start cards (Step 1 Watt-to-stat/Quick Roll layout, Hyper Prices maximum/listings wording, mode-aware Farming card, Ironman Ranking job/guild/level infographics, Regular My Character Quick Range wording), and Character Lookup copy
  - Regular Character Lookup cards omit Ironman-only stat boxes (Ironman bosses killed and Playtime); Ironman cards keep them
  - Renamed the Regular SCS Market card to **Market vs Self-Generation** with a `PP market` badge to remove repeated "regular server" wording; fixed zero-rate farming-time copy to state it is unavailable until Farming Calculator has positive PP/hour
  - Regular SCS Step 4 description now states farming and boss impact are unavailable (manual-only Farming, no Boss Calculator), and duplicate farming/boss impact notes were removed; Loose/Strict path descriptions now match their actual filter behavior
  - Character card help hints are mode-aware: Regular essentials are Range and SCS only, and the Watt buff hint explains the default selection and party-buff adjustment instead of only Ironman @buffme; Rankings infographics subtitle covers job, guild, and level distributions, and the refresh button shows `Loading…` on first load and `Refreshing…` only on reload
  - **No Group Ironman logic on Regular mode**: no Include Group Ironman toggle, no Group Ironman filter, no group list/detail requests, and no group rows
  - Fetches Regular rankings with 1000-row pages until results drop below Lv 280, reuses the existing 250-row Hardcore/Fallen fetch, and caches separately for 60 seconds
- **Navigation and docs**
  - Added `/regular/rankings` routing, Quick Start card, Regular-mode guide entry, and updated requirements, user guide, README, and tests
  - Ironman Ranking, Group Ironman behavior, and all other Ironman-mode features are unchanged

## v3.2.1 (2026-12-29) — URL-based mode routing and Hyper price refinements

- **Mode URLs and navigation**
  - Added URL-based mode routing: `/ironman/...` and `/regular/...` canonical tab paths, with `/ironman` / `/regular` redirecting to each mode's default page
  - `/` redirects to the last-used mode default (stored in `kuroms-tool-site-mode`), keeping returning visitors in the same mode without a separate home page
  - Tab changes and the header mode switch update history without a full reload; browser Back/Forward, refresh, and direct links restore the exact mode/tab
  - Invalid or cross-mode routes fall back to that mode's default page
  - Added `public/_redirects` SPA fallback for Cloudflare Pages direct nested-route loads
- **Hyper Prices refinements**
  - Replaced **Range (min–max)** with a sortable **Maximum PP** column (highest active listing) alongside Typical (median) and Lowest
  - Removed duplicate **Shops** counts from the table, summary, and expanded listings; **Listings** now shows only the active listing count
- Updated requirements, user guide, README, and tests

## v3.2.0 (2026-12-29) — SCS Market tier sync, My Character cleanup, and Pink Holy Cup

- **SCS Market tier selector**
  - Added an **SCS 1–SCS 6** selector to the Regular-mode SCS Market comparison, synced with SCS Optimizer through shared `scs.tier` state
  - Market comparison controls now use 4 columns on desktop and 2 columns on narrower screens
- **My Character cleanup**
  - Labeled the Character card **Essential stats** and marked **Damage bonuses** as **Optional — required only for Calculate DPM**
  - Moved **Quick Range Calculator** directly above Damage bonuses and labeled it **Optional what-if** in both Ironman and Regular modes
  - Regular mode removes the entire **Damage bonuses** panel while keeping the Character card and Quick Range Calculator; Reset confirmation copy is mode-aware
  - Labeled Power exclusions as optional and Power-display-only
- **Progression data**
  - Added **Pink Holy Cup** (item `1162025`) as a Blackgate gear stage non-boss progression item, exchanged via NPC at Temple of Time
  - Added its individual item reference and updated progression/RNG docs and timeline tests
- Updated requirements, user guide, README, and tests

## v3.1.0 (2026-12-29) — Regular Tool mode, Hyper ETC prices, and SCS Quick Roll Calculator

- **Ironman / Regular mode switch**
  - Added a top-right **Ironman | Regular** switch (Ironman default, persisted in `localStorage` under `kuroms-tool-site-mode` and restored on return visits)
  - Regular mode brands the site **KuroMS Regular Tool**, updates the browser title/subtitle, opens on **Hyper Prices**, and keeps shared SCS, Farming, Character Lookup, and My Character tools
  - Regular mode uses **manual DPM input only** for Farming (party skills vary), removes the Farming mode selector row and hides Calculate DPM/Skills; Ironman DPM mode preferences stay untouched
  - **Boss Calculator is removed from Regular mode** (not in Regular navigation or Quick Start) because party DPM cannot be estimated directly in-game; SCS Progression Impact notes Boss Calculator is unavailable in Regular mode
  - Removed the **Beta** tag from the Boss Calculator tab; the under-construction formula warning now shows only in Calculate DPM mode
  - Regular-only **SCS Market** (formerly available as For Regulars in Ironman mode) is the second tab in Regular mode and remains the regular-server SCS market comparison; Ironman navigation and Quick Start no longer include a For Regulars entry
  - Regular mode hides **Ironman Ranking**, hides the Ironman Guide menu item and Quick Start callout, and swaps in Regular-aware Quick Start cards; switching modes lands on that mode's default tab
- **SCS Quick Roll Calculator (Step 1)**
  - Added a **Quick Roll Calculator** on the right side of SCS Optimizer Step 1, with the **Watt-to-stat Reference** moved below the tier/slots/budget inputs on the left
  - Pick one **Main stat gain** (+10..+20) and one **Watt gain** (+5..+10) to see the exact range increase per scroll, projected range increase across the current scroll slots, and the expected self-generation PP for this roll or better
  - Shows accepted outcomes out of 66, PP per scroll, total expected PP for the current slots, and a within/above-budget line against Step 1's PP budget
- **Hyper Prices page (Regular mode)**
  - Shows all 40 jobs for **Hyper 1**, **Hyper 2**, and **Hyper 3** using the curated Hyper item ID mapping; jobs with no active listings remain visible as **No active listings**
  - Added the job's base class as **Category** (**Warrior**, **Magician**, **Bowman**, **Thief**, **Pirate**) with a Category column and filter; Hero → Warrior, Angelic Buster → Pirate, Kain → Bowman, Khali → Thief, and Illium → Magician
  - Category sorting uses the fixed order Warrior → Pirate (reversed for descending); the default table order is Category ascending, then job ID order
  - Headline **Typical (median PP)** with **Lowest PP**, **Range (min–max)** showing the lowest to highest active listing, **Listings / Shops**, **Stock**, search, category filter, sortable columns, and expandable per-shop listings sorted by unit price
  - Expandable listings show **FM Room** derived from KuroMS Market map IDs (`910000000 + room`), verified against KuroMS Market's displayed FM1–FM22 labels (e.g. mapId `910000020` → `FM20`); unknown IDs fall back to the raw map ID
  - Perfect Pitch only; unit price = `pricePerBundle ÷ quantityPerBundle`; repeated same-shop rows at the same unit price are combined so one shop cannot skew the median
  - Fetches three parallel KuroMS Market `owl-search` queries on cache miss/staleness; no backend, polling loop, or price history
  - 15-minute cache in memory and `localStorage`, in-flight request dedupe, 30-second manual refresh cooldown, 20-second timeout, stale-cache fallback with Retry, and explicit network/HTTP/API error messages
- **Curated Hyper job mapping**
  - Added `data/curated/hyper-items.json` (40 jobs × Hyper 1/2/3 item IDs and base-class categories from KuroDB/public job-branch references) and integrity tests
  - Documented the server-update maintenance requirement in `data/README.md`, `AGENTS.md`, and `docs/requirements.md`
- Updated Quick Start, Guides, README, requirements, user guide, and tests

## v3.0.0 (2026-12-29) — Guided SCS workflow, Batch SCS Planner, and UI revamp

- **SCS Optimizer rebuilt as numbered guided steps**
  - **Step 0** sets up character info and disappears after saving; **Step 1** sets SCS tier, scroll slots, and PP budget beside the simplified Watt-to-stat Reference (Range row only, plus the reciprocal stat-to-Watt line)
  - **Step 2** chooses **Loose · Top N by range gain** (default) or **Strict · Threshold filter** with shortened descriptions
  - **Step 3** pairs the new Scroll Outcome Matrix on the left with the Batch SCS Planner on the right: auto-derived generator floor callout, Manual Top N input with Top prefix, **Recommended - based on PP budget** options for 50/80/90/95% chance, compact selected-plan summary, and 4-box matrix stat panel with color-key legend
  - **Step 4** progression impact now follows the Batch Planner path (user-selected Top N or strict threshold) unless a Deep Dive policy is pinned; pin reset is **Follow Planner**
- **New Batch SCS Planner**
  - Models KuroMS's batch SCS generator using existing tier/reroll/take-out costs, expected PP, finish probability, delivered scrolls, and by-product waste
  - Removed the old duplicate outcome card and confidence selector; recommendations are clickable options with Use/Selected badges and show expected PP only until selected
  - Removed the `% increase` matrix view; kept Range increase and % of max (20/10)
  - Farming-hours budget option removed; Weapon Attack Buffs stay in My Character only
- **Deep Dive moved to a bottom collapsed toggle**
  - Reorganized into Roll Checker, Outcome Explorer (Scroll Outcomes + Active Thresholds), Threshold Lab (Compare Two Thresholds + SCS Simulation), Value Threshold Options, and collapsed **Advanced Policy Explorer** (formerly Budget & Settle Advisor)
  - Roll Checker now checks against the current Batch Planner or pinned policy; removed the redundant full 66-outcome link
  - Outcome Explorer matrix made more compact so Active Thresholds has more room
- **Navigation and guides**
  - Added top-level **For Regulars** tab with the Regular Server Market Comparison
  - Renamed **Rankings** to **Ironman Ranking**; fixed the class dropdown chevron sizing; moved the Group Ironman explanation into a `?` HelpHint beside the aligned Include Group Ironman button
  - Header saved-locally badge replaced by the subtitle `Plan scrolls and review your character. Everything saved locally in this browser.`
  - **Quick Start** is a direct header button; other articles live in a **Guides** nav hover dropdown (Ironman Guide, How the math works); footer Ironman Guide button removed
- **Farming, Boss, and inputs**
  - **Let me input my DPM** is now the default and first mode for Farming and Boss
  - Manual DPM input is a highlighted callout with a live `k` / `m` / `b` / `t` shorthand hint and simplified `@dpm 1` / `@bossdpm 1` hints
  - All numeric inputs now format thousands with comma separators while keeping raw values, supporting pasted comma values, decimals, and caret preservation
- Updated README features table, guides, requirements, tests, and accessibility labels

## v2.13.8 (2026-12-29) — KuroDB icons for Farming mobs and ETC drops

- Farming Calculator now shows the selected bundled mob's KuroDB monster icon centered above the mob selector at a larger size
- The Farming Location EXP / kill and PP / kill columns are narrower so the ETC drops column can show two ETC drops side by side in one row with larger, more visible icons (stacked on narrow screens)
- Bundled Farming ETC drops now show their KuroDB item icon next to the ETC name in the drop list, yield tables, overkill comparison, target estimator selector, and SCS progression impact rows
- Generic **Hyper 1/2/3** drop labels share a local generic **H** icon; custom mobs and custom ETCs show no icon
- All 13 bundled mob names and 17 non-Hyper ETC names were verified against KuroDB, and icons are bundled locally under `public/` so they load without cross-origin requests

## v2.13.7 (2026-12-29) — Incomplete scroll slot badges for gear

- Character Lookup **Equipment Stats** and **Gear Audit** now show a compact scroll-slot badge such as `13/15` when a gear piece is not fully scrolled, with tooltip/accessible text showing used and remaining slots
- Fully scrolled gear, non-scrollable items, and gear without slot data show no badge

## v2.13.6 (2026-12-28) — Maintenance update

- Internal code organization and maintenance improvements; no user-facing functional changes

## v2.13.5 (2026-12-28) — Maintenance update

- Internal code organization and maintenance improvements; no user-facing functional changes

## v2.13.4 (2026-12-28) — Faster Rankings loading with opt-in Group Ironman

- Rankings now loads the Hardcore and Fallen leaderboard immediately without waiting for Group Ironman data, cutting initial loading time to roughly 1 second
- Added an **Include Group Ironman** header toggle, **Off by default** on every visit. When enabled, Group Ironman teams are fetched and merged into the current leaderboard; the Group Ironman status filter appears only while enabled
- Turning the toggle off hides Group Ironman players and resets an active Group Ironman filter to All; solo and group data use separate 60-second caches
- While Group Ironman data is loading, the existing leaderboard stays visible with a loading message; group loading failures show a **Retry Group Ironman** action
- Aligned the Rankings header action buttons consistently

## v2.13.3 (2026-12-28) — Group Ironman in Ironman Rankings

- Combined **Group Ironman** players into the Lv 280+ Ironman Rankings alongside Hardcore and Fallen, ranked by level then EXP; added a **Group Ironman** status filter and green status badge, and included Group Ironman counts in the summary and infographics
- Group Ironman loading uses the public group list (`limit=100`, `sort=average_level`) and fetches group details only for groups that can contain Lv 280+ members, with concurrency capped at 6 and the existing 60-second cache
- Group Ironman rows show an italic, clickable **Ironman group name** in the **Guild / Ironman Group** column; clicking opens a compact details popover with leader, member count, average/total level, days active, bosses killed, deaths, average playtime, and a tabular **IGN / Level** member list. Solo players continue to show their guild
- Group Ironman rows have no **Look up** button (public character cards and portraits are unavailable), and a visible note explains that KuroMS does not expose public guild or gear/equipment information for Group Ironman players
- Made the **Guild distribution** chart solo-only (Group Ironman players excluded, with an empty message when a filter has no solo players) and added a bar-chart icon next to **View infographics**
- Updated Character Lookup notices, README, user guide, requirements, and tests

## v2.13.2 (2026-12-28) — Gear Audit sticky header and Maker crafting fixes

- Fixed the pinned **Gear Audit** sticky header misaligning its columns when the first body row contains a spanned **Prime unknown** cell; header widths are now measured from the real header cells so columns stay aligned while scrolling
- Added **Maker crafting** to Gear Audit prime for Maker-crafted set gear: advanced Maker gems and Production Stimulator now contribute to prime and breakdowns (Tyrant Lycaon Boots Watt prime 242 → 247 with +3 Black Crystal and +2 Stimulator), while boss-dropped items remain unchanged; fusion donor final stats include crafting bonuses
- Documented and verified the Maker gem layout rule: **Weapon = Diamond/Sapphire + Black Crystal + chosen main-stat crystal**; **Non-weapon = Black Crystal + chosen main-stat crystal + Dark Crystal**; Production Stimulator applies to either layout
- Updated tests and documentation

## v2.13.1 (2026-12-28) — Legion bonus, Hyper ETC variants, Rankings fixes, and damage logic update

- Added **Legion bonuses → Wild Hunter Final Damage** to **My Character**: Lv 0–5, scaling linearly `+1%` per Lv to `+5%` Final Damage at Lv 5, persisted and added to the additive Final Damage % pool
- Updated underlying damage logic so recognized global Final Damage skill/passive rows in the existing **Skill multipliers** list (Combat Orders, Soul Link, Cross Surge, Elemental Drain, OOPArts Code, Hidden Peace, or rows named Final Damage / Global Final Damage / Class FD) join the additive Final Damage pool without splitting the UI; dedicated riders such as Hyper 1 Reinforce, Hyper 3 Final Damage, Holy Shield, clones, and True Sight remain multiplicative
- Added **Hyper ETC job variants** to Farming: expected Hyper 1/2/3 ETC drops = base drop rate × job variants × ETC rate multiplier, applied consistently in drop tables, overkill comparisons, target estimates, saved farming rate, and SCS planning
- Replaced the Rankings **Class** select with a custom grouped, internally scrollable dropdown so all 30+ class/job options remain reachable even on short pages; closes on selection, outside click, or Escape
- Added the **Lv 291+** rankings level filter toggle alongside Lv 280+
- Moved **Evolution Pendant** and **Evolution Lab Master** recommended timing from Von Leon to **Gollux** in the progression timeline and guide (they can be obtained as early as Von Leon but cannot be upgraded until Gollux is completed)
- Updated tests and documentation

## v2.13.0 (2026-12-28) — Character Lookup portrait and ID-based Ranking lookups

- Added a full-body character portrait to the Character Lookup profile header using the public KuroMS portrait endpoint (`/api/portrait/{playerId}.png?v=full`), centered in a bordered frame with pixelated rendering and hidden gracefully if the image fails; shown only in Character Lookup, not Rankings
- Updated the Ironman Rankings **Look up** action to load cards through the stable player ID endpoint (`/api/rankings/{playerId}/card`) instead of by-name lookup; manual IGN lookup continues using the by-name endpoint, with shared request/timeout/error handling
- Added tests for ID-based card lookup and updated requirements documentation

## v2.12.0 (2026-12-28) — Ironman Infographics

- Added a **View infographics** button in the Ironman Rankings header that switches to an in-tab **Ironman Infographics** sub-view with **Back to leaderboard**; table filters and state are preserved and no extra API calls are made
- Added summary stat boxes for matching Ironmen, Hardcore, Fallen, and No guild
- Added horizontal bar charts with counts and percentages:
  - **Job distribution** defaults to individual job lines (top 10 with **Show all 29 jobs**) with **Base classes** secondary; selecting a base-class filter automatically shows that class's jobs
  - **Guild distribution** lists all guilds sorted by count with **No guild** as a separate muted row
  - **Level distribution** lists every level from the highest matching level (currently Lv 295) descending to Lv 280
- Aligned all bar tracks to fixed widths and scaled bars against the peak count for accurate comparison; charts follow the shared Search / Status / Class filters
- Updated Quick Start, README, user guide, requirements, and tests

## v2.11.1 (2026-12-28) — Top navigation, Rankings lookup flow, and Lotus/Damien checklists

- Replaced the wrapping pill navigation with a top navigation bar (SCS Optimizer, Farming, Boss Beta, Character Lookup, Rankings, and right-aligned blue My Character), larger nav labels, active bottom accent underline, and horizontally scrollable mobile layout
- Consolidated **Quick Start**, **Ironman Guide**, and **How the math works** into a header **Guides** dropdown; theme toggle is now a compact icon-only sun/moon button with accessible label/tooltip
- Added a **Look up** button on each Ironman Rankings row that switches to Character Lookup, fills the IGN input, immediately loads that character card, and remembers the IGN; compacted the button and row height
- Split Absolab checklist stage detection: capes, shoes, and gloves count toward **Lotus**; hats, overalls, weapons, and shoulders count toward **Damien**, using equipped gear only regardless of acquisition method
- Added curated ETC names to boss key-drop tooltips; documented AbsoLab ETC crafting in `docs/game-knowledge/player_progression.md`; removed the redundant Upcoming boss crafting block and timeline footer note
- Updated requirements, user guide, README, and tests

## v2.11.0 (2026-12-28) — Ironman Rankings

- Added an **Ironman Rankings** tab combining the KuroMS Hardcore and Fallen Ironman rankings into one leaderboard for **Lv 280+** endgame characters only
- API-safe loading fetches the top 250 per mode and only requests another page when a mode's last player is still Lv 280+; results are cached for 60 seconds with manual Refresh
- Added a three-scope class filter: **All classes**, a **base class** (Warrior, Magician, Bowman, Thief, Pirate; e.g. All Thieves includes Night Lord, Shadower, Dual Blade, Night Walker, Phantom, and Xenon), or an **individual job** (e.g. Shadower), backed by a shared job catalog
- Added status filter (**All / Hardcore / Fallen**) with red Hardcore and blue Fallen badges, character name search, and level/EXP ranking
- Table shows combined rank, character, status, job, level, EXP %, playtime, and guild; 20-row pagination includes Previous/Next and a page-number jump input
- Added a Quick Start shortcut card; updated README, user guide, requirements, and tests

## v2.10.1 (2026-12-28) — Non-boss stage alignment and Chaos Root Abyss naming

- Moved **Root Abyss Master** to **Chaos Root Abyss** and **Total Control** to **Lotus** (alongside Annihilation Weapon Lotusroid) in the curated non-boss progression data and updated the recommended timings in `docs/game-knowledge/player_progression.md`
- Renamed the grouped CRA stage/set labels and timeline node from “Crimson Root Abyss” to **Chaos Root Abyss** across the UI, curated set data, current docs, and tests; the boss name **Crimson Queen** is unchanged
- Confirmed non-boss items remain display-only recommendations on the timeline and never change the detected gear stage, next boss recommendation, or stage statuses
- Updated tests

## v2.10.0 (2026-12-28) — Non-boss progression items on the progression timeline

- Added curated non-boss progression items from `docs/game-knowledge/player_progression.md` to their recommended stages on the **Full Progression Path** timeline, from Blackgate gear through Lotus
- Each stage lists its non-boss items with equipped/not-equipped checks matched against the entered IGN's equipped gear, plus obtain-method tooltips
- Added **Level milestones** below the timeline for **Do or Die** (Lv 250) and **Go West** (Lv 270) with the same equipped checks; stage detection still uses boss equipment only
- Updated curated data docs, requirements, formula reference, How the math works, user guide, and tests

## v2.9.1 (2026-12-28) — CRA absorption, spirit prime stats, and official Maker gem rules

- Updated curated Maker crafting rules from official Kurobot data: **Advanced Diamond / Sapphire** give `+3 Watt / +3 Matt` (weapons only); **Power / DEX / Wisdom / LUK Crystal** give `+5` to their stat; **Garnet / Opal** give `+5 Accuracy / +5 Avoidability`; **Amethyst / AquaMarine** give `+5 Speed / +3 Jump`; **Topaz / Emerald** give `+30 MaxHP / +30 MaxMP`; **Secret Crystal** gives `-3 Required Level`; **Advanced Black Crystal** gives `+1 to +3` positive-only to each existing combat/defense/mobility stat; **Advanced Dark Crystal** gives `+1 to +5` positive-only to each existing stat
- Restored the weapon `Stim/Gems` max reconciliation: `3 + 3 + 2 = 8`
- Added **Fafnir Saddle** and all four **CRA Spirits** (Crimson Queen, Pierre, Von Bon, Vellum) to Superior boss-gear absorption: `4 absorbs × +3 max` all stats/attack, included in prime breakdown
- Changed CRA Spirit prime scrolling to use the character's main stat even when the spirit's small base stat belongs to another class (for example, a LUK Thief using a STR Von Bon Spirit); Von Bon Spirit prime for a LUK Thief now includes LUK scrolling and absorption
- Updated requirements and tests

## v2.9.0 (2026-12-28) — Ironman Guide and organized math reference

- Added an **Ironman Guide** dialog (**Should you play Ironman?**) based on `docs/guides/should_you_play_ironman.md`, last updated 19 Dec 2026: opens from the header **Ironman Guide** button, a **New to Ironman?** callout in Quick Start, and a footer **Ironman Guide** button
- Guide layout includes a sticky **On this page** table of contents, TL;DR callout, sections for what Ironman is, Group Ironman, QoL features, Hardcore Ironman, pros/cons, who Ironman is for, next steps, and job/attribute recommendations, with styled green/red cards and check/cross badges replacing Discord emoji markup; the guide ends on the job/attribute lists without tool shortcuts
- Reorganized **How the math works** into four tabs (**Range & stats**, **Damage & skills**, **Farming & DPM**, **Gear progression**) inside a scrollable height-limited dialog, with arrow/Home/End keyboard tab navigation and reset to **Range & stats** on open
- Grouped the long **Gear progression** reference under **Stat model and scrolling**, **Fusion and prime breakdown**, and **Range gain and gear %** sub-sections while preserving every formula and note
- Updated requirements, user guide, and tests

## v2.8.2 (2026-12-27) — Light and dark theme toggle

- Added a header **Dark mode / Light mode** toggle with a sun/moon icon and `aria-pressed` state; **Light** remains the default on first visit
- Persisted the user's theme choice in browser `localStorage` under `kuroms-ironman-tool-theme`, with an inline head script applying dark mode before first paint on reload to avoid a light flash
- Added a neutral charcoal/warm-slate dark palette by overriding the semantic CSS tokens in `:root[data-theme='dark']` with `color-scheme: dark`: warm gold headings/accents, deep red active tabs and buttons with warm cream labels, and adjusted text, border, surface, SCS, chart, status, focus-ring, shadow, and overlay tokens
- Toggling updates `data-theme` on `document.documentElement` and `<meta name="theme-color">` so modals, popovers, sticky headers, and frozen table columns inherit the active theme; light-mode colors are unchanged
- Updated requirements, user guide, and theme tests

## v2.8.1 (2026-12-27) — Semantic CSS color tokens and Chaseroid Blue farming mob

- Refactored `src/styles.css` colors into semantic CSS custom properties defined in `:root` (page/text/surfaces, borders/badges, navigation accents, SCS threshold colors, chart/meter colors, focus rings/shadows/overlays); all existing light-mode values were preserved exactly, leaving no raw hex or `rgba()` colors outside token definitions
- Documented the CSS token convention for future theming work
- Added **Chaseroid Blue** (KuroDB mob ID `8250004`, Black Heaven Deck) to the bundled Farming mob list: HP `4.5b`, drops **Scrap Metal 10%** and **Black Wing Machine 10%**

## v2.8.0 (2026-12-27) — Compare two characters, gear stat advantages, and Ruin Force Shield

- Added an opt-in **Compare two** mode (second mode option) in Character Lookup with two IGN inputs, independent lookup loading/errors, existing 5-minute cache reuse, single-request handling for duplicate IGNs, read-only results, and no overwrite of the saved single-lookup IGN
- Added read-only **Character Comparison** overview cards showing player label, name, job/level/guild, detected gear stage, next boss / missing CRA pieces, gear piece counts, Relevant stats, range-basis availability/fallback reason, and effective Lookup settings
- Added **Gear Comparison** with shared **Slot / Δ** column in the middle, Player 1 details left and Player 2 details right; non-weapon duplicate slots pair common item names first (common rings/pendants together) then quality, while duplicate weapons sort combat gear before decorations and higher attack/current stats first; missing sides show `No equipped item` and matching IDs show `Same item`
- Added per-gear current-stat comparison inside the centered slot cell as a directional 2-column × 2-row advantage grid: Player 1-favoring stats are left-aligned left, Player 2-favoring stats are right-aligned right, both display positive `+` magnitudes (no negative signs), color-coded with a tooltip naming the leader and amount; zero differences are omitted
- Hid per-gear stat advantages when the two characters have different stat profiles (for example Warrior STR/DEX/Watt vs Thief DEX/LUK/Watt), with a visible profile note and Relevant stats per side so each character's own gear stats remain readable
- Added **Gear Comparison** shared range settings override, enabled by default with Maple Lv 50, Call of the Wild + Empress's Prayer on and Echo off: shared Maple dropdown and Watt buff checkboxes temporarily apply to both sides without changing saved per-IGN Lookup settings; unchecking uses each side's saved settings; fused states stay per character and override resets per character pair
- Added **Ruin Force Shield** (1099015) to curated item references from KuroDB: Demon Slayer default Shield, required level 10, fixed +160 STR/DEX/INT/LUK and +160 Watt/Matt, 0 upgrade slots, untradeable/non-upgradeable, not boss gear/fusible; prime equals its fixed stats
- Fixed Full Progression Path connector gaps and changed narrow-screen timeline layout to stack vertically at 1450px and below so the full path page-scrolls without clipping; wide screens retain the horizontal rail
- Updated requirements, formulas, gear RNG notes, How the math works, user guide, tests, and patch notes

## v2.7.0 (2026-12-27) — Progression timeline, auto-fused gear, and sorting controls

- Added a visible-by-default **View full path / Hide full path** toggle in Progression Review that expands the full-width **Full Progression Path** timeline above Gear Audit; the user's hide/show choice is remembered globally in saved browser state
- Timeline runs from Blackgate gear through Damien, skips Pink Bean with an explanatory note, groups Crimson Root Abyss with its four bosses and six required pieces (equipped/missing), and shows Completed / Current / Next / Future states derived from equipped boss gear only without raw order numbers
- Current CRA shows recommended next CRA bosses; Lotus and Damien carry an **Upcoming** badge from curated data; boss nodes expose key drops via title tooltip
- Fusible equipped items now auto-select **Fused** when their current Watt/Matt is higher than the unfused prime attack (other stats ignored); manual per-IGN toggles override that default
- Added a visible **Sort by** column dropdown and **Ascending / Descending** direction control above Gear Audit, synced with clickable column headers, with stronger sort-indicator styling
- Wide layouts use an inner horizontal scroll rail with no page overflow; narrow layouts stack vertically
- Updated curated boss data, domain timeline builder and tests, requirements, `docs/game-knowledge/formula.md`, How the math works, user guide, and curated data README
- Moved the version and last-updated date from the footer to the top header and made it open an in-app **Patch Notes** dialog sourced from the versioning changelog, with previous releases collapsed below the current notes

## v2.6.10 (2026-12-27) — Round 3 UX fixes and header cleanup

- Fixed Gear Progression **Range gain** and **Remake / Buy Suggestions** to use signed net replacement range change including negative stat gaps; only net-positive upgrades are suggested and Gear % 100% is clarified when current stats already meet or exceed prime
- Failed Character Lookup searches no longer overwrite the last successful IGN or remove the previously loaded character card on reload
- Made the pinned Gear Audit sticky header interactive with working sort buttons, blocked click-through on both sticky headers, fixed horizontal scroll alignment, and prevented sort scroll jumps
- Made Quick Start tool cards clickable shortcuts that switch tabs, added an in-guide **Open How the math works** link, and polished lookup/My Character copy
- Added `Spirit` and `Arcane Symbol` slot labels, consistent duplicate-slot numbering, and wrapping for long Slot labels
- Disabled range settings in raw-gap fallback with a specific unavailable reason (unsupported job, missing weapon, or missing stats)
- Added numeric input range hints with clamp-on-blur feedback, automatic character setup readiness from My Character inputs, unique accessible row labels, and placeholder-only gear names
- Grouped Range gain settings to avoid narrow-width wrapping, improved Boss custom-HP labels and tooltip copy, and named active buffs in the My Character helper line
- Removed the obsolete developer **Copy input JSON** header helper and shortened the header tagline to `Plan scrolls and review your character.`
- Added the Round 3 player UX report to `docs/tests/`

## v2.6.9 (2026-12-27) — Rotation-aware overkill-adjusted farming DPM

- Replaced the independent per-skill overkill estimate with a deterministic cast-rotation simulation: builds a repeating 1200-cast rotation from each skill's casts-per-minute share, applies per-target cast damage in cast order against mob HP, counts only remaining HP on killing casts, and weights each skill's rotation efficiency by its theoretical DPM
- Added fast-forwarding for full no-kill cycles at very high mob HP, and documented assumptions matching saturated maps with every skill hitting maximum targets
- Updated the Farming help hint, **How the math works**, SCS Progression Impact wording, `docs/game-knowledge/formula.md`, requirements, and domain tests for mixed rotations, one-shot overkill, and high-HP cycles

## v2.6.8 (2026-12-27) — Per-character lookup settings, My Character reset, and Quick Start refresh

- Persisted Gear Progression lookup settings (Maple / Monkey Warrior level, Watt buff toggles, and fused selections) **per IGN**; legacy global lookup settings migrate to the saved IGN
- Skipped **Pink Bean** as a gear progression stage since it drops no boss equipment (Rock of Time crafting material only); Castellan Toad now recommends Chaos Zakum next
- Removed raw progression order numbers from the UI to avoid a numbering gap after skipping Pink Bean
- Moved **Quick Range Calculator** to the bottom of **My Character** and added a **Reset to default** button (confirmation prompt) that resets all My Character inputs while preserving other tabs
- Compact prime-breakdown popover styles for narrow and short/landscape viewports
- Refreshed **Quick Start** as a compact four-step SCS flow plus shortcut cards for Boss, Farming, Character Lookup, and My Character; updated user guide and requirements

## v2.6.7 (2026-12-27) — Boss-equipment-only stage detection

- Progression stage detection now counts **boss equipment only** (boss drops and boss-crafted gear sets); non-boss items no longer advance the stage even if their recommended timing is later
- Added regression coverage for Cygnus boss gear with later non-boss items detected at Cygnus / next boss Arkarium
- Updated requirements and version notes

## v2.6.6 (2026-12-27) — Max-range-weighted Gear %

- Updated **Gear %** to use the same maximum-range stat weights as Range gain, normalizing weighted current progress between the absolute base-roll minimum (0%) and selected unfused/fused prime (100%), with unweighted stat-point fallback when range weights are unavailable
- Updated Gear Audit help hints, Equipment Stats Range Gain Basis note, **How the math works**, `docs/game-knowledge/formula.md`, and requirements for weighted Gear %

## v2.6.5 (2026-12-27) — Lookup-based range gain and Maple Warrior dropdown

- Updated Gear Progression **Range gain** to use the looked-up character card: base stats boosted by the selected **Maple Warrior / Monkey Warrior** level plus displayed equipment stats sum, gear Watt/Matt with independent lookup Watt buffs, and equipped weapon multiplier using **maximum range** (no mastery assumption)
- Added the **Maple / Monkey Warrior** dropdown to the Gear Audit range settings (Lv 10–50 = 5–25%, default Lv 50) with persistence and safe fallback for older saves
- Kept independent Character Lookup Watt buff toggles with Call of the Wild and Empress's Prayer default on for Ironman `@buffme`
- Added the **Range Gain Basis** breakdown list to the Equipment Stats view for transparency
- Falls back to unweighted raw gap when the looked-up character basis cannot be estimated (for example, unsupported Magician formula or missing stats/gear); updated math/how-it-works and docs

## v2.6.4 (2026-12-27) — Prime breakdown popover scroll fix

- Removed internal scrolling from the prime breakdown popover so the full calculation is always visible
- Replaced Gear Progression raw-gap ranking with estimated average **range gain**, weighted by the saved My Character range ratios for main stat, secondary stat, and pre-buff Watt (with active Watt buffs); falls back to raw gap when My Character range inputs are missing
- Froze the Slot column during horizontal scrolling in both Gear Audit and Equipment Stats, including their sticky headers
- Added independent **Range gain Watt buffs** toggles inside Character Lookup (Echo of Hero / Call of the Wild / Empress's Prayer), separate from My Character buff toggles; Call of the Wild and Empress's Prayer default on because Ironman @buffme provides them
- Updated requirements and release version notes

## v2.6.3 (2026-12-27) — Public GitHub repository link

- Re-added the GitHub repository link with GitHub icon to the website footer (`https://github.com/monitus2022/kuroms-ironman-tool`), alongside the site credit and Discord contact
- Updated footer requirements and release version notes

## v2.6.2 (2026-12-27) — Clickable prime breakdowns

- Added clickable prime values in the Gear Audit table that open a compact per-stat breakdown dialog showing only non-zero contributors (base roll, leveling, absorption, scrolling source and slots, superior gems, optional fusion donor bonus) and the total
- Used concise slot notation in scrolling breakdowns — e.g. `16 slots (14+2)` for hammerable gear and `10 slots` for no-hammer items — and bolded all bonus values like `+6` and `+20`
- Updated **How the math works**, `docs/game-knowledge/formula.md`, requirements, and version notes for the prime breakdown dialog
- Added a persistent Boss Calculator warning that the skill-based DPM formula is still under construction while **Let me input my DPM** continues to work
- Added a **Boss preset** dropdown using 6/6 HP values from progression docs and a **Boss HP scaling** selector from `1/6` to `6/6` (Ironman solo `1/6` keeps 6/6 loot); manual HP edits switch to Custom
- Added a **Boss time limit (minutes)** input in Boss Results (default `20`), used for kill-time comparisons, meter markers, and SCS Progression Impact boss milestones

## v2.6.1 (2026-12-27) — Dedicated-scroll prime targets and Gear Progression math docs

- Updated Gear Progression prime targets so slots with dedicated static special scrolls use those bonuses instead of random MCS/SCS ceilings: **Athena Pierce** scrolls for Von Leon/Empress weapons, kataras, and Empress shields; **Ruin's/Tyrant's/Forest's** scrolls for earrings and gloves; and **Fafnir/AbsoLab** weapon scrolls where applicable
- Corrected **AbsoLab gloves** to use the Tyrant's Glove Scroll, updated Tyrant's Glove Scroll eligibility, and added AbsoLab Weapon Scroll documentation
- Expanded **How the math works** with a **Gear progression** section covering stage detection, prime components, special-scroll targets, hammer/absorption rules, fusion donor bonuses, raw gap, Gear % percentile, unknown handling, and remake/buy suggestions
- Added matching Gear Progression formulas to `docs/game-knowledge/formula.md` and updated requirements/version notes

## v2.6.0 (2026-12-27) — Gear Progression, curated gear data, and special-scroll primes

- Added **Gear Progression** as the default view inside **Character Lookup** (with **Equipment Stats** as the secondary view): detects the current gear-based progression stage from equipped gear with evidence, recommends the next boss, and treats Crimson Root Abyss as one grouped stage requiring all six CRA pieces (hat, top, bottom, weapon, Fafnir Saddle, and CRA Spirit) before Lotus
- Added a note under the Character Lookup search bar explaining that Group Ironman characters are not shared in the public character lookup and cannot be found by IGN
- Added per-item prime gear auditing with unfused and fused values: current stats from the public card, base roll ranges on hover, per-item **Fused** toggle, unknown-prime handling, and **Remake / Buy Suggestions** ranked by raw recoverable stat gap (always remakes for Ironman or buys new for regular servers; never recommends rescrolling)
- Gear audit table shows only the character's primary stat, secondary stat, and Watt/Matt in STR/DEX/INT/LUK order, includes **Raw gap** totals and a sortable **Gear %** column on every row (base-roll minimum = 0%, selected prime = 100%), supports click-to-sort column headers, and keeps its header fixed while scrolling; top summary panels place **Progression Review** (three stacked boxes) on the left and **Remake / Buy Suggestions** on the right
- Prime calculations combine base roll max, max leveling, max absorption, max scrolling, superior gems, and nearest-integer fusion donor bonuses, including per-stat roll overrides, dedicated special scrolls for **Dominator Pendant** (Fragment of Distorted Time) and **Superior Engraved Gollux Pendant** (Advanced Gollux Scroll), and fixed 10-slot/no-hammer totals for **Evolution Lab Master**, **Evolution Pendant**, and **Mark of Naricain**
- Completed curated gear datasets: 242 individual item references with per-stat rolls, gear set membership, fusion paths, superior-item eligibility, leveling/absorption/scroll/crafting rules, and 15-boss progression data; updated gear RNG/progression docs including boss numbering, non-boss timings, helmet progression, special scrolls, figurines, emblems, superior rules, and removed invalid Empress hat fusion
- Updated documentation for the new Character Lookup views, gear audit columns/sorting, curated data schema, and release history

## v2.5.1 (2026-12-26) — Kuro's Blessing, Soul Splitter, and Ironman defaults

- Added **Buffs & passives** in My Character: always-active **Kuro's Blessing** passive (+5% Boss Damage) and default-on **Soul Splitter** buff toggle (+10% Boss Damage for Ironman players or parties with a Shade; uncheck if you are a regular player and your party has no Shade), both included in Boss Damage calculations only
- Marked **Combat Orders** and **Holy Shield** as **Ironman default** skill multipliers while keeping them editable

## v2.5.0 (2026-12-26) — Character Lookup, Quick Range Calculator, and Round 2 UX fixes

- Added unified **Skill multipliers** in My Character combining class skills/passives and custom attack-time effects not reflected in stats, range, or standard damage bonuses (for example Combat Orders, Dagger Mastery, clone attacks, or monster debuffs); each row multiplies final damage independently, supports a per-row **Boss only** checkbox for single-target/bossing-only effects (ignored in Farming), and flows through Farming, Boss, SCS progression, Watt DPM reference, and simulations
- Added **Character Lookup** tab for read-only public KuroMS character lookup by IGN: persisted last IGN, profile/EXP, Ironman and grinding summary, and one equipment stat table with a first Character base-stats row, gear plus stat-bearing cosmetic/pet items, slot labels, single-line item names with `(+upgrades, lv.level)` suffix, item-only totals, a header that freezes at the top during vertical scrolling and follows horizontal table scrolling, inferred-main-stat column bolding (plus Watt or Matt), and collapsed no-stat cosmetic/pet lists
- Character Lookup warns that equipment stats exclude skill buffs, passives, and set effects, so the item-only total is never treated as final character stats or copied into My Character; failed lookups, timeouts, and missing players show inline errors
- Added **Quick Range Calculator** to My Character for persistent `+main stat` and `+pre-buff Watt` what-if tests, including live buff conversion, current/new min–max range, and average range gain
- Tightened first-time character setup to require **Mastery %, Crit rate %, and Crit damage %** in addition to main stat and Weapon attack, with consistent placeholders, required labels, a Mastery ×0.9 hint, and context-aware SCS/DPM badges
- Fixed Round 2 UX findings: Min-Max now shows **Completion chance within budget** for the selected Top N and per-row chance; Advisor totals now match **SCS Progression Impact** using one projected multi-slot range calculation; Watt Reference and math help clarify pre-buff SCS Watt with a plain-language DPM example
- Improved SCS workflow clarity: Min-Max rank labels are separated (`Top 1 · 1/66 accepted`), **Apply & view** scrolls to the Deep Dive tabs so the confirmation banner stays visible, roll-count singular labels are fixed, and `Average` / current policy names replace stale `Expected` / `Use` / `Settle` wording
- Improved accessibility: labeled My Character Mastery and Boss HP inputs, disabled the unused Advisor confidence selector in Fixed target mode, and removed the duplicate `% of max` help button
- Removed **Ancient Bow** from Bowman weapon options; only **Bow** and **Crossbow** are listed, and old saved Ancient Bow IDs fall back to Bow

## v2.4.2 (2026-12-25) — Roll Checker link, Scroll Outcomes default, and Discord contact

- Updated Roll Checker's **View full 66-outcome table in Deep Dive** link to switch to Deep Dive and scroll to the **Results / Deep Dive tab switcher** (showing the active Deep Dive tab) instead of jumping directly to Scroll Outcomes
- Added footer contact info with a Discord icon linking to `nostalgiaday` (`https://discord.com/users/nostalgiaday`), labeled `Contact: nostalgiaday`
- Removed the redundant Roll (+attr/+Watt) display toggle from Scroll Outcomes in Deep Dive and made **Range increase** the default view

## v2.4.1 (2026-12-25) — First-time character setup onboarding

- Added the first-time **Set up your character first** card at the top of SCS Optimizer and calculate-mode Farming/Boss whenever essential character fields are missing
- Inline form collects class, weapon, used stats, final-panel Weapon attack, and Mastery %; **Save character & continue** stays disabled until main stat, Weapon attack, and Mastery % are valid
- Submitting sets persisted `character.setupComplete`, hides the card, reveals the saved-character summary, updates results immediately, and keeps all values editable in My Character
- Existing saves with essential fields filled infer completion automatically so current users are not interrupted; explicit saved `setupComplete` values are preserved

## v2.4.0 (2026-12-25) — SCS-first Roll Checker, Watt reference, and UI polish

- Made **SCS Optimizer** the first tab and default landing page; header now leads with SCS planning; gave **My Character** a distinct blue tab style
- Added **Roll Checker** to SCS Results: choose `+attr/+Watt`, see take/pass verdict against current plan, rank out of 66, range increase, and difference vs perfect `+20/+10`; footer link jumps to the full 66-outcome table in Deep Dive
- Added **Watt-to-main-stat Reference** card with `1 SCS Watt ≈ X main stat`, range gain per `+1` main stat / SCS Watt, and Farming/Boss DPM gains from saved rotations
- Expanded **How the math works** with the Watt-to-stat ratio formulas and marginal rotation DPM scaling
- Renamed user-facing `WATK` / `Watk` terminology to **Watt** across the app and documentation
- Applied Deep Dive threshold colors through Results: blue rank/top roll, green value threshold, purple `% of max` across Roll Checker policy, Advisor summary/chips/rows, and Progression Impact
- Added **Beta** tag to the Boss Calculator tab
- Simplified Quick Start to a concise SCS-first four-step guide and updated `docs/guides/user-guide.md`
- Removed the public webpage footer's GitHub link while retaining the `Site made by IGN:Eclair` credit

## v2.3.0 (2026-12-25) — UX clarity, Advisor goals, and site links

- Added **Advisor goal** modes: **Finish gear** (default, practical broad cutoff `+16/+9 or better` or Recommend threshold) and **Min-Max chase** with Top N selector 1–6 (default 4), a Top 1–6 comparison table showing each row's added roll, range increase per scroll and total, and average PP per scroll and total, plus Progression Impact following the Min-Max policy
- Fixed high-priority UX findings: unified overkill-adjusted rate basis and labels across Farming target time and SCS farming-time planning; restored exact in-game Lv 280–299 EXP requirements; inline accepted-roll chips for Top N; clearer distinction between Average PP to finish and Budget needed; and whole-cast step explanations plus zero-display cleanup in SCS Progression Impact
- Clarified My Character: Watt buff scope and pre-buff off-hand Watt exclusions with live conversion note; missing inputs now show `—` with prompts and Power clamps at `0`; removed orphan `Step 1` badge
- Fixed visual issues: Leveling Estimator post-level-up progress legend/note and Boss 20m limit marker alignment with exact accessible meter text
- Improved SCS workflow: **Use recommendation / Use target** shows inline confirmation; **Apply & view all viable SCS combinations** enables only the matching marker color; Scroll Outcomes defaults to explicit roll labels (`+attr/+Watt`) with compact colored corner dots
- Improved simulation and number clarity: removed redundant Short DPM columns; compact labels round meaningfully (`2.8b`, `3.64b`); Farming simulation uses plain-language labels with aligned median charts; SCS simulation labels finished-run stats, explains failed-run exclusion and middle 90% (P5–P95), and fixes chart labels/aria text
- Polished remaining player-facing items: budget source toggle above labeled input; `% of max` help hints/examples; tiny nonzero chances show `<0.01%`; Deep Dive active-threshold context note; range gain per `10,000 PP`; clearer Value Threshold Options table/legend; Boss HP preview/help/missing-HP prompt; 20-minute boss milestone note
- Added live site link `https://kuroms-ironman.pages.dev` to README, GitHub icon link in the webpage footer, and footer credit `Site made by IGN:Eclair`

## v2.2.1 (2026-12-24) — Quick Start guide and SCS Advisor clarity

- Added in-app **Quick Start** guide modal with six visual sections covering setup, Farming, Boss, SCS Results/Deep Dive, color meanings, and FAQ
- Placed **Quick Start** next to the My Character tab with a distinct green background
- Added matching `docs/guides/user-guide.md` and linked it from README
- Clarified SCS Advisor recommendations with **Top N by range gain** labels and inline Top N explanation
- Added prominent **Apply & view all viable SCS combinations** action below the Advisor result to apply the policy, open Deep Dive, scroll to Scroll Outcomes, and show a confirmation notice
- Added `docs/player-knowledge.md` player-perspective brief for UI/UX testing

## v2.2.0 (2026-12-24) — Leveling estimator and visual refresh

- Clarified SCS Advisor recommendations with **Top N by range gain** labels and inline Top N explanation, without needing Deep Dive
- Added **Apply & view all viable SCS combinations** below the Advisor result to apply the policy and jump to the marked Scroll Outcomes grid in Deep Dive with a confirmation notice
- Added an in-app **Quick Start** guide modal covering character setup, Farming, Boss, SCS Results/Deep Dive, color meanings, and FAQ; added a matching `docs/guides/user-guide.md`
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

## v2.1.0 (2026-12-24) — Budget advisor, fixed targets, and progression impact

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

## v2.0.0 (2026-12-24) — SCS Optimizer release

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

## v1.1.1 (2026-12-24) — Power multiplier and UX fixes

- Added Weapon attack multiplier to Power off-hand exclusions with Ironman default `1.144` and Watt buff examples
- Placed all five off-hand exclusion fields in one row
- Updated Casts/min hint to explain opening the meter with F12 and pressing SWITCH
- Target estimator now shows minutes when estimated time is under 1 hour
- Removed the Effective mastery helper line
- Added footer version number and update date
- Removed Semantic Versioning mention from README

## v1.1.0 (2026-12-24) — Overkill-adjusted farming estimate

- Added deterministic overkill-adjusted DPM and farming yield estimates
- Added row-by-row theoretical vs overkill-adjusted comparison table (DPM, KPM, hourly EXP/PP/ETC)
- Added overkill math to the formula docs and in-app math dialog, with a help hint in Farming Results
- Paired Farming Location yield stats with their matching EXP/PP/ETC rate multipliers and equal-height boxes
- Clarified Farming Results with DPM by skill and theoretical vs adjusted sections

## v1.0.1 (2026-12-24) — Clarifications and disclaimers

- Added overkill disclaimer to Farming Results
- Added theoretical/under-testing disclaimer for stat-based DPM calculations
- Added Nexon copyright notice to the site footer

## v1.0.0 (2026-12-24) — Initial public release

- Separate **My Character** page and calculator tabs
- Farming Calculator with Calculate DPM and Let me input my DPM modes
- Boss Calculator with Calculate DPM, Let me input my DPM, kill time, and 20-minute limit comparison
- Hyper skills/stat, Guild skills, Job skills, and Gear damage bonuses
- Skill breakdowns with `% of total` contribution columns and compact rounded DPM labels in contribution charts
- Manual Monte Carlo DPM simulation
- Top-right Copy input JSON export
- Persistent localStorage state with migrations and numeric input validation
- Requirements documentation and responsive UI polish
