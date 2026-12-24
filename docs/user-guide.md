# Quick Start Guide

A short walkthrough of the KuroMS Ironman Tool. Formulas and assumptions live in **How the math works** in the app header.

## 1. Start here

- **My Character:** enter the final in-game character panel values after buffs and multipliers.
- Select active WATK buffs: Echo of Hero, Call of the Wild, and Empress's Prayer. These are shared across My Character and SCS Optimizer.
- Prefer in-game numbers? Switch Farming or Boss to **Let me input my DPM**.
- All inputs save automatically in this browser.

## 2. Farming Calculator

- Choose a mob and rates, then configure skills or enter manual DPM.
- Results show DPM, kills/min (soft cap 999), and hourly EXP / PP / ETC yields.
- Compare theoretical vs overkill-adjusted yields; the green meter shows overkill efficiency.
- **Leveling Estimator:** enter current level, current EXP %, and farming duration. The progress bar shows existing EXP in blue and gained EXP in green.

## 3. Boss Calculator

- Enter boss HP and skills, or switch to manual DPM.
- Read total boss DPM and estimated kill time.
- The kill-time meter compares against the 20-minute limit: green when under, warning color when over.

## 4. SCS Optimizer: Results

- The default sub-tab for quick answers.
- **Budget & Settle Advisor:** Fixed target defaults to perfect `+20/+10`. Switch to Recommend threshold for a budget-based suggestion.
- Set a PP budget or Farming hours in the shared Inputs card. Confidence cards show required PP and farming time for 50 / 80 / 90 / 95%.
- **Top N by range gain** means the N outcomes with the highest estimated range gain for your saved character. Expand **View accepted rolls** under the Advisor result to see the exact combinations, or click **Apply & view all viable SCS combinations** to open the colored grid in Deep Dive.
- Progression Impact follows the Advisor; Regular Server Market Comparison checks market prices for regular servers.

## 5. SCS Optimizer: Deep Dive

- Explore the 66 outcomes, active thresholds, policy comparisons, simulation, and threshold options.
- Colors: **blue** = rank, **green** = value, **purple** = % of max.
- Use **View progression impact** in Compare Two Thresholds or Active Thresholds to pin a policy to the Results tab.

## 6. FAQ and reading visuals

- **Why are results “—”?** Required character stats, farming data, or boss inputs are missing.
- **Theoretical vs overkill-adjusted:** overkill-adjusted accounts for wasted damage on the final cast.
- **Level-up stats:** +5 main stat per level is ignored for DPM/farming because it is negligible at high levels.
- **Simulation:** runs only when you click **Run simulation**; editing inputs clears results.
