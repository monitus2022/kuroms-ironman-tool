# Quick Start Guide

Use the header sun/moon icon to switch themes. The header **Guides** menu contains **Quick Start**, **Ironman Guide** (or the **New to Ironman?** callout below), and **How the math works**. Use the top navigation bar to switch tools. Quick Start cards jump directly to each tool; formulas and assumptions live in **How the math works**.

## SCS flow

1. **Set character**
   - My Character → final panel stats, Weapon attack, Mastery %, Crit rate %, Crit damage %
   - Choose active Watt buffs + skill multipliers
   - Auto-saves in this browser
2. **Check roll**
   - SCS Optimizer → Results → **Roll Checker**
   - Verdict, rank out of 66, gain vs `+20/+10`
   - **Watt-to-stat Reference** for `1 SCS Watt ≈ X main stat`
3. **Plan policy**
   - **Finish gear** (default, broad cutoff) or **Min-Max chase** (Top 1–6)
   - Set PP budget or Farming hours
   - **Apply & view** viable rolls
4. **Inspect & pin**
   - Deep Dive: **blue** = rank/top roll, **green** = value, **purple** = % of max
   - Compare thresholds or simulate
   - **View progression impact** pins the policy to Results

## Other tools

- **Boss Calculator** — pick a **Boss preset** → choose HP scaling (`1/6`–`6/6`; Ironman solo `1/6` gives same loot as `6/6`) → set boss time limit (default 20m). Manual DPM works; skill DPM formula is under construction.
- **Farming Calculator** — mob → DPM → EXP/PP/ETC per hour, overkill-adjusted comparison, target time, leveling projection; the selected bundled mob shows a larger KuroDB monster icon centered above the mob selector, and bundled ETC drops show their KuroDB item icons side by side in one row in the drop list plus the yield tables, target selector, and SCS progression impact rows (generic Hyper 1/2/3 labels share a generic `H` icon, and custom ETCs show no icon). For Hyper 1/2/3 ETC drops, set **Hyper ETC job variants** to the number of distinct job variants observed in inventory or storage; expected drops = base rate × variants.
- **SCS Optimizer → Batch SCS Planner** — top card in Results that plans around the batch SCS generator using your saved class stat (e.g. LUK + Watt), a minimum main stat / Watt filter, tier, slots to fill, and budget. It compares **Path 1 Above & scroll** (strict filter, scroll everything generated) with **Path 2 Loose filter + pick** (generate at the same lower filter, skip the exact floor roll such as 16/9, keep anything better, and rerun the gap until slots are filled), showing expected PP, chance within budget, expected roll, range gain, generated/wasted scrolls, and suggested strict/loose filters for your confidence target.
- **Character Lookup** — enter IGN. **Gear Progression** opens by default: stage, next boss, net max-range upgrade suggestions, sortable gear audit, click any prime for breakdown. Use **View full path** to expand the full boss progression timeline, which also lists each stage's recommended non-boss items (✓ equipped / ○ not equipped on the entered IGN), and Lv 250 / Lv 270 level-milestone items below the path. Switch to **Equipment Stats** for the item table and **Range Gain Basis**; incomplete scroll slots show a compact `used/total` badge (e.g. `13/15`), while fully scrolled gear shows none. Use the **Compare two** mode to compare two public characters' gear by slot side by side. Read-only; Group Ironman characters can't be looked up in the public lookup.
- **Ironman Rankings** — combined Hardcore + Fallen + Group Ironman leaderboard limited to Lv 280+ endgame characters. Group Ironman is off by default; use the **Include Group Ironman** toggle in the header to fetch and merge group teams (keeps initial load fast). Search by name; filter status (All / Hardcore / Fallen, plus Group Ironman when included), level range (Lv 280+ / Lv 291+), and class (All classes, a base class like All Thieves, or one job like Shadower). Ranked by level and EXP; use **Look up** on a solo player's row to open that character in Character Lookup (Group Ironman rows show `—` because no public character card exists). Group Ironman members have no public guild or gear data; their italic Ironman group name appears in the **Guild / Ironman Group** column and opens group details when clicked (the guild chart covers solo players only), and a note on the Rankings page explains the limitation. Use **View infographics** for job, guild, and level distribution bar charts based on the current filters.
- **My Character** — buffs & passives, skill multipliers (recognized global Final Damage rows such as Combat Orders are added to the additive Final Damage pool automatically; other rows multiply independently), **Legion bonuses** (Wild Hunter Final Damage, linear `+1%` per Lv up to `+5%` at Lv 5, added to the additive Final Damage pool), **Quick Range Calculator** at the bottom, and **Reset to default** for all My Character inputs.
