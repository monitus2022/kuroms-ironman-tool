# All about Superior Chaos Scroll (SCS)

## Foreword

This documentation is related to formula in KuroMS. For more info, check out [formula.md](formula.md).

## Increase in power relative to attribute and attack

KuroMS has a very easy path for gear upgrade: `Superior Chaos Scroll (SCS)`.

Each scroll is randomly generated with 2 values:
- 1 attribute value between +10 to +20
- 1 attack value between +5 to +10

The attribute type is chosen by the player when generating the scroll:
- Choosing INT gives magic attack automatically.
- Choosing STR, DEX, or LUK gives weapon attack.

All values in each range have equal chance of being generated and are independent of each other.
(This range is subject to future update)

## Tiers and PP costs

SCS is divided into tiers. All tiers share the same attribute and attack ranges and equal roll probabilities; only the PP costs differ:

| Tier | Generate new scroll | Reroll | Take out |
| :--- | ---: | ---: | ---: |
| SCS 1 | 500 PP | 200 PP | 300 PP |
| SCS 2 | 5,000 PP | 5,000 PP | 0 PP |
| SCS 3 | 10,000 PP | 10,000 PP | 0 PP |
| SCS 4 | 15,000 PP | 15,000 PP | 0 PP |
| SCS 5 | 20,000 PP | 20,000 PP | 0 PP |
| SCS 6 | 25,000 PP | 25,000 PP | 0 PP |

Scrolling is permanent on an equipment item. The only way to reverse it is to use an in-game item that reverts the equipment to its clean state, which sets all previous scroll effects on that item to zero.

## Optimizer calculations

- Every one of the 66 outcomes (`11` attribute values × `6` attack values) has probability `1/66` on every roll.
- Three threshold definitions can be active together: by value (minimum attribute/attack), by rank (top N of the 66 outcomes sorted descending by damage range increase), and by percentage of max (outcomes whose range gain is at least `X%` of the +20/10 maximum outcome's range gain; default 100%, selecting only +20/10; depends on saved character stats). The UI color-codes these consistently: blue for rank, green for value, purple for percentage of max across Scroll Outcomes markers, Active Thresholds controls/counts, the ranked combinations table, and Compare Two Thresholds controls/columns.
- For an acceptance threshold with probability `p`:
  - expected rolls `= 1/p`
  - expected rerolls `= (1/p) − 1`
  - expected PP per accepted scroll `= generateCost + ((1/p) − 1) × rerollCost + takeoutCost`
  - expected total PP for `N` slots `= N × expected PP per accepted scroll`
- Budget completion probability uses the negative-binomial distribution of total rolls needed for `N` accepted scrolls (with a normal approximation for very large trial counts).
- Physical damage range gain for an outcome adds its attribute to the character's main stat and adds `attack × attackBuffMultiplier` to Watt, then compares average damage range against the saved character. Range gain can be displayed as an absolute increase, as a percentage increase from the saved range, or relative to the maximum +20/10 outcome: `outcomeRangeGain / maxRangeGain × 100%`. The attack buff multiplier on My Character combines the auto-selected individual job buff (when any, in both modes) with mode buffs: Ironman mode multiplies by Call of the Wild + Empress's Prayer (`×1.144`); Regular mode applies Echo of Hero (+4%) when Call of the Wild is unchecked, or Call of the Wild (+10%, overlaying Echo of Hero) when checked, plus Empress's Prayer (+4%) when its party checkbox is checked.
- **Magician SCS:** choosing INT rolls INT and Matt. SCS attack is treated as pre-buff gear Matt and receives the active attack-buff multiplier; Magician job buffs are Blaze Wizard Final Flame Elemental +3% and Battle Mage Dark Aura +7% (max level; flat +40/+10 already belong in panel Matt). Every outcome and multi-slot projection is scored with exact Spell Power `S = Total INT + 5 × Matt + max(0, Total INT − 10,000)`, so outcomes crossing the 10,000 INT breakpoint are exact. Labels and values use Spell Power/Matt for the Matt-to-INT reference, Quick Roll Calculator, outcome matrix, thresholds, Roll Checker, Batch Planner, Advisor, Simulation, Progression Impact, and Regular SCS Market. The Matt-to-INT reference shows both INT scaling tiers (below 10,000 and 10,000 or higher) with the saved character's current tier highlighted, active Matt buff multiplier, and both `+1 INT` / `+1 SCS Matt` Spell Power gains. Magician farming/boss DPM impact remains unavailable and Calculate DPM is not supported for Magician.
- Rerolling rolls both attribute and attack. Taking out costs 0 PP in SCS 2–6, so lower acceptance thresholds represent taking out usable-but-imperfect rolls early. Revert/clean-state item costs are ignored.
- SCS attribute is always assumed to be main stat; the player chooses the stat type with no RNG.
- The SCS simulation card runs trials under a chosen active threshold policy (rank, value, or percentage of max), paying generate/reroll/take-out costs, stopping failed trials when budget is exhausted, and charting PP cost and final damage range / spell power gain distributions. Simulations only run when the user clicks Run simulation.
- The SCS Optimizer uses the same attack buff multiplier as My Character (automatic job buff in both modes, mode buffs, and Regular party checkboxes); there are no SCS Optimizer buff checkboxes. Changing the saved job, party buff options, or switching Ironman/Regular mode updates Power off-hand exclusions, SCS range calculations, and Magician Spell Power gains.
- The Budget & Settle Advisor (Results tab) evaluates unique accepted-outcome sets formed by top-N range-gain order and rectangular value thresholds (`min attribute`/`min attack`). Fixed target mode is the default and evaluates a specific value/rank/% of max target (default `+20/+10`) with completion chance and expected results, and shows confidence costs without requiring a budget. Recommend mode evaluates unique value/rank policies and, for a confidence target `C`, recommends the policy with maximum expected total range gain whose probability of filling all `N` slots within the effective budget is at least `C`. Expected total range gain is shown as both absolute range value and total percentage increase (`average % gain per scroll × slots`). Budget source can be PP or farming hours converted using saved Farming Calculator PP/hour in the shared Inputs card, and applies across all SCS budget checks. Required PP for a confidence level is the smallest tier-cost budget meeting that negative-binomial completion probability; farming time divides required PP by saved PP/hour.
- The Adaptive Settle Simulator has been removed for v2.1.0 to keep the SCS workflow focused; players who only accept perfect rolls use fixed strict simulation, and budget/confidence planning is handled by the Advisor.
- SCS Progression Impact follows the current Budget & Settle Advisor policy (fixed target or recommendation) unless a policy is pinned from Deep Dive via the `View progression impact` buttons on Compare Two Thresholds (Threshold A/B) or Active Thresholds (Rank, Value, % of max). A pinned policy updates live from its Deep Dive threshold, shows a `Pinned` badge, and can be cleared with `Follow Advisor`. Progression Impact applies the active policy's average accepted main stat and attack (attack multiplied by Weapon attack multiplier) to all slots, then recalculates saved-calculator metrics. Farming uses the deterministic overkill-adjusted DPM estimate and saved mob/rates/drops; boss impact uses theoretical saved boss skills and boss HP. Payback farming hours = expected scroll PP cost / (after PP per hour − current PP per hour). Manual DPM calculator modes are treated as unavailable (`—`) rather than scaled by range.

For this document, I'll call 20/10 as a 20 main attribute, 10 attack scroll.

For example, as a warrior, they will try to generate SCS as close as Str20/Att10 as possible.

From the damage formula, we can know that there is a mathematical relationship, regarding the increase in power relative to attribute vs increase in attack.

As player wants to get as perfect stat as possible, during progression resources are limited. Each scroll generation is expensive and requires long time of farming. Therefore, people want to optimize how much gain is from an SCS with a certain combination (e.g. 20/9 vs 18/10)

## Probability, opportunity cost and expected value

Everyone wants to obtain 20/10 scroll, but the chance of getting one is `1/11 * 1/6 = 1/66` or `1.52%`. Using a 10,000 PP roll cost (SCS 3) as an example, the expected roll cost is 660,000 PP before any take-out fee.

If you accept a slight imperfection and aim for 17/10 or above, the average cost becomes significantly lower as chance becomes `4/11 * 1/6 = 2/33` or `6.06%`, averaging 165,000 PP at 10,000 PP per roll, which is 4 times cheaper.

Each gear piece requires 10 or more scrolls to reach maximum upgrades, and multiple pieces often require the same SCS at different stages of progression.

The conflict is:
- Accepting lower bar means you can upgrade much earlier and cheaper, and farm faster with the stronger gear piece
- However, imperfection means you need to redo the whole step and scroll again with perfect scrolls later on, making all PP used beforehand wasted
- Aiming for perfect on the first try ensures no PP is wasted, but it is significantly harder to get a perfect SCS, as the probability shows.

Therefore, people need to strike for balance between upgrading now vs chasing for perfection.

## Attribute vs Attack

As the chance of getting a 20/10 scroll is significantly low, people often decide whether to scroll with an SCS slightly below the perfect range, since the scrolling count on an item is limited and scrolling is permanent on an item.

- Should I scroll 16/10 or 18/9?

- Should I scroll 18/10 or 20/9?

- How much gain can I get from this 16/9 compared with 18/8?

- I have 100,000 PP left to spent. When should I stop generating SCS if I want to get the maximum out of remaining?
  
And we have no official resources for this information. Therefore, we discovered the mathematical formula of damage calculation, included in [formula.md](formula.md).

We can make an optimization tool to calculate what scroll is the "best" based on current stats a character has, and the targeted PP you are willing to spend generating SCS upgrades.

A matrix can be done between attribute and attack to demonstrate how much damage is gained for a combination of attribute / attack.

## Bonus: market comparison (for non-ironman)

Ironman players cannot trade, so all SCS are generated by players themselves. On regular servers, SCS can be bought in the Free Market, so it helps to compare the listing price against what it would cost to generate the scroll yourself.

The optimizer's **Market vs Self-Generation** card in Regular mode's **SCS Market** tab compares a selected minimum outcome (for example 17/10) against the cost of rolling for that outcome or better:

- Outcomes meeting at least the selected attribute and attack are accepted. For 17/10, 4 of 66 outcomes qualify (`17–20` attribute with `10` attack), so expected rolls are `66/4 = 16.5` and expected cost is `generateCost + 15.5 × rerollCost + takeoutCost`. For SCS 3 this is `10,000 + 15.5 × 10,000 + 0 = 165,000 PP`, with an average accepted roll of 18.5/10.
- The break-even buying price is that expected self-generation cost. Enter the market price per scroll in PP: below break-even, buying is cheaper on average; equal is break-even; above it, self-generating is cheaper on average.
- The card shows savings or extra cost per scroll and for the current scroll-slot count, range or spell power gains from the saved My Character stats, and farming times from the saved Farming Calculator PP/hour (manual DPM in Regular mode; shows an unavailable message until PP/hour is positive). Market fees and revert-item costs are ignored.
