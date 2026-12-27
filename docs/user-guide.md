# Quick Start Guide

Four steps to plan your SCS rolls. Formulas and assumptions live in **How the math works** in the app header.

## 1. Set your character

- Enter final in-game panel stats, Weapon attack, Mastery %, Crit rate %, and Crit damage % in **My Character**.
- If you start on SCS or another calculator with empty essentials, save the inline **Set up your character first** card once; these fields are required there too, then it stays out of the way and remains editable in My Character.
- In My Character, use the **Quick Range Calculator** to test a `+main stat` and `+pre-buff Watt` increase; active Watt buffs are applied and you see the new min–max range plus average gain.
- Select active Watt buffs; they are shared with SCS Optimizer.
- **Buffs & passives**: **Kuro's Blessing** (+5% Boss Damage) is always active for every player; **Soul Splitter** (+10% Boss Damage) is on by default for Ironman players or parties with a Shade — uncheck it if you are a regular player and your party has no Shade. Both are included automatically in Boss calculations.
- Add multiplicative skill/passive effects under **Skill multipliers** in My Character, including class skills/passives and effects not shown in stats or range (such as clones or damage-taken debuffs); each row multiplies final damage independently, and **Boss only** rows are ignored in Farming. **Combat Orders** and **Holy Shield** are marked as Ironman defaults.
- All inputs save automatically in this browser.

## 2. Check your roll

- In **SCS Optimizer → Results**, choose the roll in **Roll Checker** for the take/pass verdict, rank out of 66, and gain vs perfect `+20/+10`.
- Use **Watt-to-stat Reference** for `1 SCS Watt ≈ X main stat` and DPM gains from saved Farming/Boss rotations.
- Click **View full 66-outcome table in Deep Dive** to open Deep Dive and see the active tab.

## 3. Choose what to accept

- **Finish gear** is the default and uses a broad cutoff (`+16/+9 or better`); switch to **Recommend threshold** for budget-based advice.
- **Min-Max chase** accepts only Top `1–6` outcomes (default `4`), shows completion chance within budget for the selected Top N, and compares projected range increase with average PP for each Top k.
- Set a PP budget or Farming hours, then click **Apply & view all viable SCS combinations** to mark the grid.

## 4. Inspect and refine

- **Deep Dive** opens in Range increase view. Colors: **blue** = rank/top roll, **green** = value, **purple** = % of max.
- Compare thresholds or simulate, then use **View progression impact** to pin a policy to Results.
- Farming and Boss are optional support calculators; Boss is labeled **Beta**. In Boss, choose a **Boss preset** to fill its 6/6 HP from progression data, then pick **Boss HP scaling** (`1/6`–`6/6`): higher scaling drops more loot, while Ironman solo `1/6` gives the same loot as `6/6`. Boss Results includes a **Boss time limit (minutes)** input defaulting to 20.
- Want to inspect or audit another KuroMS character? Open **Character Lookup** and enter their IGN. **Gear Progression** opens by default for stage detection, next-boss recommendation, remake/buy suggestions ranked by estimated maximum range gain (using the character card, equipment totals, Maple Warrior / Monkey Warrior dropdown, and independent lookup Watt buffs), and the sortable gear audit table. Switch to **Equipment Stats** for the full item stat table and the Range Gain Basis breakdown. Both are read-only and never change your saved My Character stats. Group Ironman characters are not shared in the public lookup and cannot be found by IGN.
