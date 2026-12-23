### Overview

This sheet is a **MapleStory character damage and farming rate calculator** (configured for a Luk-based dagger class, such as Shadower/Dual Blade, using "MT" and "Hyper 3 FMA" skills). It models your character's Power, theoretical damage range, effective damage multipliers, Damage Per Minute (DPM), and estimated hourly farming yields (EXP, PP, and ETC drops) against a target mob, while validating the math against actual in-game observations.

-----

### 1\. Character Stats & Power Calculation (`A3:D6`)

  * **Base Stats (`A3:B6`):** Lists your core stats: **Str** (`3,982`), **Dex** (`4,781`), **Luk** (`8,817`), and **WAtt** (`6,586`).
  * **Power Calculation (`D2:D6`):** Documents the in-game Power formula (`25 × Attack + 5 × Primary Stat + Secondary Stat`) and notes that off-hand Shields and Kataras are excluded from the Power display.
      * Cell `D6` calculates your displayed Power (`208,572`) by subtracting the excluded off-hand Attack (`157 + 3`), Luk (`152 + 7`), and Dex (`146 + 3`) before applying the Power weights.

-----

### 2\. Damage Range & Accuracy Check (`A8:D14`)

  * **Weapon & Mastery (`A8:B10`):** Sets the weapon **Multiplier** (`3.6`) and **Job Mastery** (`50%`).
  * **Calculated Range (`A12:C12`):** Computes your theoretical minimum (`1,517,845`) and maximum (`2,667,607`) damage range using your Luk, Str, Dex, WAtt, Multiplier, and Job Mastery.
  * **Actual Range & Average (`A13:D13`):** Records your observed in-game range (`1,518,536` to `2,668,821`) and calculates the average (`2,093,679` in `D13`), which serves as the base damage for the skill calculations below.
  * **Difference (`A14:C14`):** Compares the calculated range against the actual range, showing a `-0.05%` variance on both ends.

-----

### 3\. Critical Rate & Effective Crit Multiplier (`A16:B18`)

  * **Crit Stats (`A16:B17`):** Inputs **Crit Rate** (`95%`) and **Crit Damage** (`85%`).
  * **Effective Crit Mult (`B18`):** Calculates the weighted average damage multiplier across crits and non-crits (`181%`, using `=B16*(1+B17)+1-B16`).

-----

### 4\. Damage Multipliers Breakdown (`A21:E45`)

This section aggregates all additive and multiplicative damage bonuses to compute the final multipliers for two skills:

  * **Final Damage bonus (Global, additive) (`A21:B27`):** Sums **Hyper 2** (`20%`), **Hyper Stat (FD)** (`10%`), **Hyperburn Title** (`20%`), and **Guild skill** (`2%`) for a **Total** of `52%` (`B27`).
  * **Skill-Specific Bonuses (`A30:E32`):** Lists **Hyper 3 FD** (`10%`) and **Hyper 1 Reinforce** (`20%`). Both have an `x` in column `E` to indicate they apply to **MT** but are excluded from **Hyper 3 FMA**.
  * **Normal Damage bonus (`A34:B38`):** Sums **Hyper Stat (ND)** (`1%`) and **Guild skill** (`12%`) for a **Total** of `13%` (`B38`).
  * **Others (Class skills) (`A40:B45`):** Lists **Combat Orders** (`5%`), **Holy Shield** (`2%`), and **Dagger Mastery (2nd)** (`9%`).
  * **Total Multipliers (`D44:E45`):**
      * **Total Multiplier (MT) (`D45`):** Multiplies Effective Crit Mult and all applicable bonuses together, resulting in `478%`.
      * **Total Multiplier (Hyper 3 FMA) (`E45`):** Uses the same formula without `Hyper 3 FD` and `Hyper 1 Reinforce`, resulting in `362%`.

-----

### 5\. Skill Counts & DPM Simulation (`K14:L15` & `F19:P28`)

  * **Rotation Counts (`K14:L15`):** Tracks observed cast counts (**MT count:** `600`, **H3 count:** `42`) to derive MT hits per minute (`=L14/L15*6` = `85.71` hits/min).
  * **Skill Breakdown (`F19:P24`):**
      * **MT skill (Row 20):** `441%` Skill %, `4` hits, `8` targets, and `478%` multiplier. Yields `1,413,477,170` calculated damage per cast and `121.16B` DPM (`69.2%` of total DPM). Compared to your actual average hit (`1,403,863,636`), the model is off by only `+0.68%`.
      * **Hyper 3 FMA (Row 21):** `436%` Skill %, `10` hits, `15` targets, and `362%` multiplier, at `6.00` hits/min. Yields `4,962,540,313` calculated damage per cast and `29.78B` DPM (`17.0%` of total DPM). Compared to your actual average hit (`4,979,245,283`), the model is off by `-0.34%`.
      * **Hyper 3 extra line (Row 24):** Adds `20%` of MT skill DPM (`24.23B`, or `13.8%` of total DPM).
  * **Estimated DPM (`K27:M28`):** Sums all three DPM components to **175,161,465,130.03** (`175.16` billion DPM in `M28`).

-----

### 6\. Mob Farming & Hourly Rates (`K32:R35`)

  * **Mob Parameters & Multipliers (`K32:N35`):**
      * **Mob HP (`M32`):** `3,500,000,000` (3.5B).
      * **EXP (`M33:N33`):** Base EXP per mob (`Mob HP / 15` = `233,333,333`) with a `3.46x` multiplier.
      * **PP (`M34:N34`):** Base PP per mob (`Mob HP / 10^8` = `35`) with a `1x` multiplier.
      * **ETC Drop rate (`M35:N35`):** Base `10.00%` drop rate with a `2.64x` multiplier (`=1.32*2`).
  * **Hourly Projections (`O32:R35`):**
      * **Kills per Minute (`Q32`):** Divides Estimated DPM by Mob HP (`~50.05` kills/min).
      * **EXP per Hour (`Q33:R33`):** `2,424,234,677,399.67` (**2,424.23B** EXP/hr).
      * **PP per Hour (`Q34`):** `105,096.88` PP/hr.
      * **ETC per Hour (`Q35`):** `792.73` ETC drops/hr.
