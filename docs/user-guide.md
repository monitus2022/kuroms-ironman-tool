# Quick Start Guide

A short walkthrough of the KuroMS Ironman Tool. Formulas and assumptions live in **How the math works** in the app header.

## 1. Start here

- **SCS Optimizer** opens first by default. The **Roll Checker** card answers “Should I take this roll?”: choose the roll's attribute and Watt to see take/pass verdict against your current policy, rank out of 66, range increase, and difference from perfect `+20/+10`.
- **Watt-to-stat Reference** shows `1 SCS Watt ≈ X main stat` and compares `+1 main stat` vs `+1 SCS Watt` for range gain using your saved character stats, mastery, weapon multiplier, and Watt buffs. If you have a saved Farming and/or Boss rotation, it also shows each rotation's DPM gain per `+1 main stat` and `+1 SCS Watt`.
- **My Character:** enter the final in-game character panel values after buffs and multipliers.
- Select active Watt buffs: Echo of Hero, Call of the Wild, and Empress's Prayer. These are shared across My Character and SCS Optimizer. Final panel Watt already includes buffs; the multiplier is used for raw off-hand Watt exclusions and SCS attack gains.
- Prefer in-game numbers? Switch Farming or Boss to **Let me input my DPM**.
- All inputs save automatically in this browser.

## 2. Farming Calculator

- Choose a mob and rates, then configure skills or enter manual DPM.
- Results show DPM, kills/min (soft cap 999), and hourly EXP / PP / ETC yields.
- Compare theoretical vs overkill-adjusted yields; the green meter shows overkill efficiency. Target time and Leveling Estimator use the overkill-adjusted rate when available.
- **Leveling Estimator:** enter current level, current EXP %, and farming duration. The progress bar shows existing EXP in blue and gained EXP in green; after level-ups it shows progress on the final level.

## 3. Boss Calculator (Beta)

- Enter boss HP and skills, or switch to manual DPM. Boss HP accepts digits and shows a comma-formatted total HP preview below the field.
- Read total boss DPM and estimated kill time; if Boss HP is missing, the result prompts you to enter it.
- The kill-time meter compares against the 20-minute limit: green when under, warning color when over.

## 4. SCS Optimizer: Results

- The default sub-tab and landing tab for quick answers.
- **Roll Checker:** choose the roll's main attribute and Watt to check take/pass verdict vs current policy, rank/66, range increase, and difference vs perfect `+20/+10`.
- **Watt-to-stat Reference:** shows `1 SCS Watt ≈ X main stat` plus range gain per +1 main stat / SCS Watt. Saved Farming and Boss rotations also add their DPM gain per +1 main stat and +1 SCS Watt.
- **Color coding:** blue = rank/top roll, green = value threshold, purple = % of max. The same colors tint the Roll Checker policy box, Advisor threshold box/chips/selected rows, and Progression Impact policy box.
- **Budget & Settle Advisor:** **Finish gear** is the default goal and uses a broader acceptance cutoff, defaulting to `+16/+9 or better`. Switch strategy to Recommend threshold for a budget-based suggestion.
- Toggle **Min-Max chase** to accept only Top 1–6 outcomes. Choose Top N (default 4) to compare each Top k row's added roll, range increase per scroll and total, average PP per scroll, and average total PP.
- Choose a PP budget or Farming hours in shared Inputs; the source toggle sits above the labeled amount input. Farming time uses the saved overkill-adjusted PP/hour when available, matching Farming Results.
- **Average PP to finish** is typical spend with no budget cap. **Budget needed** cards show the minimum PP for each finish chance.
- **Top N by range gain** means the N outcomes with the highest estimated range gain for your saved character. The Advisor lists the exact rolls as chips, and **Apply & view all viable SCS combinations** opens the colored grid in Deep Dive.
- Progression Impact follows the Advisor; Regular Server Market Comparison checks market prices for regular servers. Overkill-adjusted farming changes in whole-cast steps, so a scroll upgrade can leave farming rates unchanged.

## 5. SCS Optimizer: Deep Dive

- Explore the 66 outcomes, active thresholds, policy comparisons, simulation, and threshold options.
- Scroll Outcomes opens in **Roll (+attr/+Watt)** view by default; switch to Range increase, % increase, or % of max when needed.
- Colors: **blue** = rank, **green** = value, **purple** = % of max. Applying a recommendation enables only its matching marker color; click legend badges to toggle others.
- Active Thresholds only control colored grid markers; Compare Two Thresholds, SCS Simulation, and Progression Impact each keep their own selected policy.
- Compare Two Thresholds shows range gain per 10,000 PP and includes the input budget amount in budget-chance labels.
- **Value Threshold Options** lists all 66 value thresholds; gold row = active value threshold, green left border = average total within budget.
- Use **View progression impact** in Compare Two Thresholds or Active Thresholds to pin a policy to the Results tab.

## 6. FAQ and reading visuals

- **Why are results “—”?** Required character stats, farming data, or boss inputs are missing.
- **Theoretical vs overkill-adjusted:** overkill-adjusted accounts for wasted damage on the final cast.
- **Level-up stats:** +5 main stat per level is ignored for DPM/farming because it is negligible at high levels.
- **Simulation:** runs only when you click **Run simulation**; editing inputs clears results. DPM simulation shows formula expected, sampled average, median, and middle 90% range (P5–P95). In SCS Simulation, cost and range stats include finished runs only; failed runs are explained in the inline note.
