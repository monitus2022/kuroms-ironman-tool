# Damage Formula

KuroMS is a private MapleStory server based on v83 classic MapleStory, with a lot of customized logic.

This document covers the formula for damage calculation.

## Background

MapleStory has 5 main classes, each with a different main attribute:
- Warrior: Str main, Dex secondary
- Bowman: Dex main, Str secondary
- Magician: Int main, Luk secondary
- Thief: Luk main, Str+Dex secondary
- Pirate(Melee): Str main, Dex secondary
- Pirate(Ranged): Dex main, Str secondary

Therefore, the damage formula for any job is based on its main attribute and secondary attribute(s). Other stats are not used in the calculation. For Thieves, both STR and DEX are secondary attributes and both contribute to damage output.

Note: the physical damage-range formula below covers classes that deal physical weapon damage. KuroMS has a customized Magician formula; its publicly confirmed base spell power `S` is documented below and is used by Character Lookup Gear Progression / Overall Prime, My Character static Spell Power / Quick Spell Power Calculator, and the SCS Optimizer / SCS Market. The full final-damage pipeline is not publicly known, so Magician DPM/farming/boss damage calculations remain excluded.

Jobs in KuroMS are simplified; each job has:
- 1 single-target bossing skill (ST)
- 1 multi-target mobbing skill (MT)
- 1 Hyper 3 Full Map Attack skill (FMA)
- Some other AOE / auxiliary damaging skills

## Base Damage Range Formula

The range for a character is calculated as follows:

```text
effective_mastery = mastery_percent * 0.9

damage_max = trunc((main_att * weapon_multiplier + sum(secondary_att)) * weapon_attack / 100)

damage_min = trunc((main_att * weapon_multiplier * effective_mastery + sum(secondary_att)) * weapon_attack / 100)

damage_avg = (damage_max + damage_min) / 2
```

- `main_att` is the main attribute of the character.
- `secondary_att` is the sum of all secondary attributes contributing to the damage range (for Thief: STR + DEX).
- `weapon_multiplier` is the weapon multiplier of the character. Here is the list of weapon multipliers:

| Weapon | Class | Multiplier |
| :--- | :--- | ---: |
| 1H Sword | Warrior | 4.2 |
| 1H Axe | Warrior | 4.2 |
| 1H Blunt | Warrior | 4.2 |
| 2H Sword | Warrior | 4.6 |
| 2H Axe | Warrior | 4.6 |
| 2H Blunt | Warrior | 4.6 |
| Spear | Warrior | 5.0 |
| Polearm | Warrior | 5.0 |
| Dagger (non-Thief) | Warrior | 4.0 |
| Bow | Bowman | 3.4 |
| Crossbow | Bowman | 3.6 |
| Claw | Thief | 3.6 |
| Dagger (Thief) | Thief | 3.6 |
| Cane (Phantom) | Thief | 3.6 |
| Knuckle | Pirate | 4.8 |
| Gun | Pirate | 3.6 |
| Hand Cannon | Pirate | 3.6 |

- `mastery_percent` is the mastery percent of the character's job/mastery skill. It is calculated as `10 + 5 * mastery_node` (in percent), where `mastery_node` is the mastery skill's node value. For example, a Shadower's max Lv 20 Dagger Mastery has `mastery_node = 8`, giving 50% mastery.
- `effective_mastery` is `mastery_percent * 0.9`. For 50% mastery it is 45%. This effective value only scales the main attribute term; secondary attributes are added without scaling, which is why minimum damage is not exactly `mastery_percent` of maximum damage.
- `weapon_attack` is the total amount of weapon attack from a character. It can be obtained outside of weapon itself.

From the formula, a minimum and maximum value of base damage can be calculated for a character based on its stat. The average value of damage can be used in further steps to calculate actual damage dealt using other multipliers.


## Magician Base Spell Power (Gear Progression, My Character, and SCS)

KuroMS uses a customized Magician formula. The publicly confirmed base power `S` is:

```text
S = total_INT + 5 * gear_Matt + max(0, total_INT - 10,000)
```

- `total_INT` is total INT including Maple / Monkey Warrior boosted base stats and equipment INT.
- `gear_Matt` is Magic Attack from equipment/buffs, excluding Base INT. In Character Lookup, displayed equipment Matt is multiplied by the active lookup attack-buff multiplier (Call of the Wild, Empress's Prayer, and applicable job attack buffs; Ironman fixed `@buffme` or Regular lookup settings; Echo of Hero applies automatically whenever Call of the Wild is off). Other mage Matt buffs, passives, set bonuses, and unlisted sources are not included.
- At or below 10,000 total INT, each gear Matt is worth 5 INT in `S`. Above 10,000 total INT, each extra INT contributes twice to `S`, so each gear Matt is worth 2.5 INT above the breakpoint.
- LUK does not contribute to KuroMS Magician spell power and is omitted from Magician Gear Audit stat columns.
- Character Lookup uses `S` for Magician **Spell power gain**, **Spell power basis**, **Gear %**, and **Overall Prime %**. My Character supports Magician as a static **Spell power** display using the final panel Total INT and Matt (no weapon multiplier, LUK, Mastery, or Crit), and its **Quick Spell Power Calculator** adds INT directly and adds pre-buff Matt multiplied by the active attack buff multiplier before recomputing exact `S` across the 10,000 INT breakpoint.
- **SCS Optimizer / SCS Market for Magician:** for each scroll outcome, `next_INT = Total INT + attribute` and `next_Matt = Matt + attack × active_attack_buff_multiplier`, then gain is `S(next_INT, next_Matt) − S(Total INT, Matt)` using exact `S` for every outcome (including the 10,000 INT breakpoint). Multi-slot projections apply the average accepted roll to every slot and recompute exact `S`. SCS attack is treated as pre-buff gear Matt, so the same active attack-buff multiplier applies (including Blaze Wizard `Final Flame Elemental` +3% and Battle Mage `Dark Aura` +7%). The Matt-to-INT reference uses value per +1 INT (`1` up to 10,000, `2` at/above 10,000) and value per +1 SCS Matt (`5 × multiplier`). All SCS labels, outcome rankings, thresholds, planner, Roll Checker, Simulation, Progression Impact, and Regular SCS Market use Spell Power/Matt; Magician DPM/farming/boss impact remains unavailable until the full damage pipeline is supported.
- **Magician percentage Magic ATT job buffs (max level):** Blaze Wizard 4th job `Final Flame Elemental` (`12120007`) grants passive Magic ATT +3% and flat +40; Battle Mage 4th job `Dark Aura` (`32121017`) grants active party flat Weapon ATT +10 / Magic ATT +10 / Weapon DEF +200 for 600 sec and passive Magic ATT +7%. No percentage Magic ATT job effects were found for F/P Arch Mage, I/L Arch Mage, Bishop, or Luminous. Flat +40 / active +10 values already belong in final panel Matt; only the +3% / +7% percentages are modeled as active multipliers on pre-buff gear Matt.
- **Magician percentage INT effects:** no Magician job skill or passive directly grants a percentage INT increase. The only INT-percentage effects in KuroDB Magician skills are the temporary all-stat party buffs **Maple Warrior** (`2121000`, `2221000`, `2321000`, `27121009`, `32121007`) and Blaze Wizard's **Cygnus Warrior** (`12121000`), max level 40, granting +20% all/base stats for 600–1200 sec. These are base-stat party buffs handled by the existing Maple Warrior layer, not a new individual job multiplier on gear or SCS INT.

### Confirmed base damage conversion (reference; not yet used by the calculator)

Kurobot confirmed the following Spell Power conversion and fixed server-wide calibration constants across all Magician classes and skills:

```text
Base = S * (1 + S / 830) / 14.14 * 24.4
Line = Base * (Skill% / 100) * roll(0.80–1.00) * 0.336
```

Final/Boss/Normal Damage%, Crit, elemental modifiers, and per-skill balance tuning apply afterward. `830` sets the quadratic scaling curve; `14.14`, `24.4`, and `0.336` normalize it onto the physical-class damage scale. Individual spells differ by skill `%`, hit count, elemental modifiers, and balance tuning. Bishop Angel Ray Lv 30 (`2,229%`, 5 lines) at `S = 7,500` gives `Base ≈ 129,887` and `778,224–972,780` per line before other multipliers. This conversion is documented for future implementation and is not yet used for Magician range/DPM estimates.


## Watt-to-Stat Reference Ratio

The Watt-to-stat reference panel uses the marginal slope of average estimated range at the saved character's current stats. `Watt` means Weapon attack.

```text
effective_mastery_fraction = mastery_percent * 0.9 / 100
main_coefficient = weapon_multiplier * (1 + effective_mastery_fraction) / 2

range_per_main_stat = main_coefficient * panel_Watt / 100
range_per_panel_Watt =
  (main_stat * main_coefficient + secondary_stats) / 100
range_per_SCS_Watt =
  range_per_panel_Watt * watt_buff_multiplier

main_stat_per_SCS_Watt =
  range_per_SCS_Watt / range_per_main_stat
```

- `secondary_stats` is the class's secondary attribute sum (for example, STR + DEX for Thief).
- `watt_buff_multiplier` is the weapon attack buff multiplier for the saved character: both modes apply the auto-selected individual job attack buff (when any); Ironman mode multiplies it by Call of the Wild × Empress's Prayer (`×1.144`), while Regular mode multiplies it by Call of the Wild (`+10%`) or Echo of Hero (`+4%`) when Call is unchecked, plus Empress's Prayer (`+4%`) when its party checkbox is checked (see Weapon attack buffs below).
- Because DPM is linear in average range, a saved rotation's marginal DPM gain for either +1 main stat or +1 SCS Watt is:
  `rotation_DPM * marginal_range_gain / current_average_range`.
- The ratio is an approximate marginal reference; Roll Checker, Advisor, and Scroll Outcomes calculate exact discrete average-range gains for each of the 66 outcomes.
- **Magician Matt-to-INT reference:** `value per +1 INT = 1` while total INT is below 10,000 and `2` at/above 10,000; `value per +1 SCS Matt = 5 × attack_buff_multiplier`; `INT per 1 SCS Matt = 5 × attack_buff_multiplier / INT_weight`. The reference card displays both INT scaling tiers side by side with the saved character's current tier highlighted, including `+1 INT`, `+1 SCS Matt`, and reciprocal `+1 INT ≈ Matt` values and the active attack-buff multiplier. Roll Checker, Planner, Simulation, and Progression Impact still use exact `S` per outcome and therefore handle rolls crossing the 10,000 INT breakpoint exactly.

## Factors contributing to actual damage dealt per skill cast

There are a lot of factors contributing to actual damage dealt. The general buckets are:
- Final damage bonus (FD)
- Damage against normal mobs, for farming (ND)
- Damage against bosses (BD)
- Hyper 3 extra line (generates an extra damage line of up to 20% at Lv 10 for all active skills except Hyper 3 FMA)
- Other skills


```text
damage_per_skill = damage_avg * skill_damage * (1 + FD%) * (1 + FD-hyper3 %) * (1 + FD-hyper1 %) * (1 + ND% or BD%) * Other multiplicative factors * effective_critical_damage * extra_line_multiplier
```

- `damage_avg`: obtained from damage formula listed above
- skill_damage: the actual skill damage percent, obtained skill description. For example, a Shadower's `Cruel Stab` has 441% skill damage, hits 4 times per enemy, and hits 8 targets. It has a total of `441 * 4 * 8 = 14112%`. In KuroMS, assume every skill hits the maximum number of targets because maps are saturated with mobs.
- FD%: include but not exclusive of:
  - Hyper 2 global FD: scales linearly with level, `2%` per level, max `20%` at level 10
  - Hyper Stat global FD: scales linearly with level, `1%` per level, max `10%` at level 10
  - Legion bonus — Wild Hunter: Final Damage scales linearly with Legion level, `1%` per level, max `5%` at Lv 5 (full job bonus table and priority order: [legion_bonuses.md](legion_bonuses.md))
  - Recognized global Final Damage passives/buffs entered in the single **Skill multipliers** list: Combat Orders, Soul Link, Cross Surge, Elemental Drain, OOPArts Code, Hidden Peace, or rows named Final Damage / Global Final Damage / Class FD (added to the FD% pool in the calculator; the UI stays one list)
  - Event item like Hyperburn title, `20%` default `0%` (editable)
  - Guild skill, `2%`
  - These are added together into one total multiplier. Kurobot confirms Wild Hunter Legion FD and global Final Damage passives/buffs are additive with this main FD% pool (`(100 + totalFD) / 100`), not separate multipliers; dedicated skill/buff riders such as Hyper I Reinforce, the Hyper III buff/Epic Adventure, Holy Shield, Final Cut, and class/debuff riders still multiply separately.
- FD-hyper3: final damage buff from Hyper 3. It scales linearly with level, `1%` per level, max `10%` at level 10. It applies to all active skills except Hyper 3's full map attack skill (Hyper 3 FMA) itself.
- FD-hyper1: Hyper 1 has a percent increase for Normal Damage and Boss Damage respectively. It scales linearly with level, `2%` per level, max `20%` at level 10 for both. They only apply to the signature multi-target skill (MT) and single-target skill (ST) for the job only. They do not apply to other trivial skills.
- Normal Damage (ND%) / Boss Damage (BD%): the Hyper Stat version scales linearly with level, `1%` per level, max `10%` at level 10. Guild skill versions are flat additive values. Gear examples include Hyperburn title for Normal Damage and Go West pocket item for Boss Damage, each default `0%` (editable). Boss Damage also has a Hyper 2 Boss Damage skill: it scales linearly with level, `2%` per level, max `20%` at level 10, the always-active **Kuro's Blessing** passive adds a fixed `+5%` Boss Damage, and **Soul Splitter** adds `+10%` Boss Damage when enabled (on by default for Ironman players or parties with a Shade). Normal Damage and Boss Damage are never additive to each other as every mob in the game can either be a normal mob or a boss only, never both.
- Other multiplicative factors: percentage bonuses from dedicated skill/buff riders are multiplicative to each other, e.g.
  - Hyper III active buff / Epic Adventure
  - Holy Shield
  - Job passive like Dagger Mastery
  - attack-time skill/passive multipliers not reflected in stats, range, or standard damage bonuses (for example Shadow Partner/Mirror Image clone damage or True Sight damage-taken increase), entered in the app's unified **Skill multipliers** list as bonus percentages; `50%` and `5%` multiply as `1.50 × 1.05 = 1.575`. Global FD passives/buffs in that same list are routed into the additive FD% pool instead.
  - rows marked **Boss only** apply only in single-target/Boss mode and are excluded from Farming calculations
- Effective critical damage: applied at the end of the damage calculation for each line. Since every damage line can crit independently with probability `crit_rate`, the expected multiplier is `crit_rate * (1 + crit_damage_rate) + (1 - crit_rate)`. At 95% crit rate and 85% crit damage, the effective crit damage multiplier = 0.95 * (1 + 0.85) + (1 - 0.95) ~ 1.81. This is constant across all skills unless any skill specifies otherwise.
- `extra_line_multiplier`: Hyper 3 generates an additional damage line for every active skill except Hyper 3 FMA. It scales linearly with Hyper 3 Extra Lines level, from `0%` at Lv 0 to `20%` at Lv 10, so at Lv 10 it is equivalent to `1.2` for those skills and `1.0` for Hyper 3 FMA.

Therefore, the following per-skill damage formulas result:
1. MT skill - affected by Normal Damage %, Hyper 1 Reinforce (MT), FD-hyper3, and the Hyper 3 extra line
2. ST skill - affected by Boss Damage %, Hyper 1 Reinforce (ST), FD-hyper3, and the Hyper 3 extra line
3. Hyper 3 FMA - affected by Normal Damage % or Boss Damage % depending on the target, but unaffected by FD-hyper3, Hyper 1 Reinforce, and the Hyper 3 extra line
4. Other skill - depends on damaging mobs or bosses; active skills receive the Hyper 3 extra line, but not Hyper 1 Reinforce

Note: mob defense, level penalty, and element charge are not used in KuroMS and are not part of this formula.

Note: all values in this section are subject to change with patches, but the concept/formula remains the same.

## Batch SCS generator planning

The batch SCS generator auto-rerolls with the same generate/reroll/take-out costs as 1-by-1 generation until the requested number of scrolls is delivered or PP runs out.

- **Top N rank mode (default):** let `S` be the Top N outcomes sorted by the saved character's range gain (`p = N / 66`). The generator filter is the rectangular bounding floor of `S`: `floorAttribute = min(attribute in S)`, `floorAttack = min(attack in S)`, with `p_floor = floorCount / 66` outcomes passing the filter. Outcomes in the floor but outside `S` are generated as by-products and discarded manually; re-running the remaining gap does not change the roll stream, so stopping and retrying until `N` accepted outcomes are obtained is equivalent to drawing rolls until `N` outcomes in `S` appear.
- **Strict threshold mode:** accepted set `S = {attribute ≥ minAttribute, attack ≥ minAttack}`; every delivered scroll is scrolled, `p = p_floor = |S| / 66`, and there is no by-product waste.
- Expected PP per accepted scroll is `generatePp + (1 / p - 1) × rerollPp + takeoutPp` (SCS 1 includes 300 PP take-out; SCS 2–6 do not). Expected PP to fill `N` slots is `N × expectedPerScrollPp`.
- Completion probability within budget uses the negative-binomial model on `p`.
- Expected scrolls delivered to fill `N` slots is `N × floorCount / acceptedCount`; expected discarded by-products is that quantity minus `N` (zero for strict threshold).
- Suggested Best Top N and Best strict filter iterate Top N = 1..66 and the 11 × 6 threshold rectangles, respectively, and pick the candidate with the largest projected total range gain among those whose completion probability meets the Advisor confidence target within the entered budget.

## Stat and Weapon Attack buff scaling

Some buffs do not add flat stats/attack; they scale existing stats or weapon attack. The order matters when calculating total stats and weapon attack for the damage formula.

- **Maple Warrior and Monkey Warrior:** scale only base AP stats in principle. For Monkey Warrior (+25% all stat at Lv.50), due to server implementation, certain non-equipment stat bonuses are folded into the base-stat field and are also scaled in the stat window: gear set bonuses, Hyper Stats/passives, Legion blocks, Link Skills, Guild Skills, Citizenship, Princess No Effect, Couple buffs, and weekday Badge bonus. Regular worn gear, class passives, and active stat buffs (e.g. Maple Magic) are excluded.
Attack buffs are selected automatically from mode and job, plus optional Regular party buff checkboxes on My Character:
- **Individual job attack buffs (apply in both Ironman and Regular modes; auto-selected from Job):**
  - **Bowmaster:** Marksmanship (3rd job passive, +25% Weapon ATT; max level, confirmed from kurobot)
  - **Corsair:** Jolly Roger (4th job buff, +20% Weapon ATT; max level, confirmed from kurobot)
  - **Buccaneer:** Crossbones (4th job passive, +15% Weapon ATT; max level, confirmed from kurobot)
  - **Blaze Wizard:** Final Flame Elemental (4th job passive, +3% Magic ATT; max level, KuroDB skill `12120007`); flat +40 is already part of panel Matt
  - **Battle Mage:** Dark Aura (4th job passive, +7% Magic ATT; max level, KuroDB skill `32121017`); active flat +10 is already part of panel Matt
  - Other jobs have no individual job attack buff.
- **Ironman mode:** the individual job attack buff when applicable, plus Call of the Wild (+10% Watt) and Empress's Prayer (+4% Watt), which are always on for every job; Call × Empress = `1.04 * 1.10 = 1.144` (×1.144). Echo of Hero is overwritten by Call of the Wild (no checkbox offered).
- **Regular mode personal and party buffs:**
  - **Echo of Hero (+4% Watt)** is a personal buff everyone has and applies automatically when Call of the Wild is not checked.
  - **Call of the Wild (+10% Watt)** is a party buff checkbox; when checked it has higher priority and overwrites Echo of Hero.
  - **Empress's Prayer (+4% Watt)** is a party buff checkbox that stacks separately with Echo of Hero or Call of the Wild.
  - Party checkboxes default checked; uncheck ones your party does not provide. Regular with Call unchecked gets Echo of Hero +4% (not ×1), with Call checked gets Call of the Wild +10% instead.
- Character Lookup also applies the automatic individual job attack buff from the public card's job in both modes. Ironman Lookup uses fixed automatic settings (Maple / Monkey Warrior Lv 50 and Call of the Wild + Empress's Prayer, with no manual controls); Regular Lookup keeps its separate, independent Maple / Monkey Warrior and attack-buff controls (Call of the Wild and Empress's Prayer checkboxes; Echo of Hero applies automatically whenever Call of the Wild is off) for public cards; neither reads My Character's saved inputs.
- Weapon attack added by Superior Chaos Scrolls (SCS) counts as equipment Watt and receives these same Watt multipliers, following the scaling order above (with the same Blessing/projectile exceptions). For Magician, SCS Matt is treated as pre-buff gear Matt and receives the active attack-buff multiplier (including applicable Magician job buffs); the multiplier also applies to equipment Matt in Character Lookup.

In the damage formula, total stat and total weapon attack are multiplied together (`stat * Watt`), so +1% total stat and +1% total Watt give the same relative increase in damage. However, gear Watt is scaled further by the % Watt buffs above, making Watt on gear worth more than its raw value.

## Legion bonuses

KuroMS has one job-specific Legion bonus per job (future jobs may add more), max Lv 5, leveled with Legion Blocks from Scrapyard mobs. Bonuses scale linearly except Dawn Warrior HP (non-linear). The full job table, utility effects, cooldown-reduction precision note, and H3 FMA/Xenon evaluation are in [legion_bonuses.md](legion_bonuses.md).

For damage formulas, Wild Hunter's +5% Final Damage joins the additive Final Damage pool. Other Legion bonuses such as Shade Crit Damage, Night Lord Crit Rate, Xenon All Stats, Mercedes Cooldown Reduction, and generic main-stat bonuses are applied outside the basic range formula (or in the relevant calculation step when supported). The current My Character damage-bonus calculator only models Wild Hunter Final Damage unless another bonus is explicitly added.

## Damage Per Minute (DPM) calculation

Now we have the `damage_per_skill` for a specific skill. We can now calculate how much damage is dealt in a minute.
For example, in a mob farming scenario (MT-oriented):

```
damage_per_skill: 10,000
skill_cast_per_minute: 60
DPM = damage_per_skill * skill_cast_per_minute = 10000 * 60 = 600000
```
For cooldown-based skill like Hyper 3 FMA and some other skills, it is easy to find `skill_cast_per_minute` by doing `60 / cooldown_time`. However for spammable skills like a job's signature MT/ST, each one has different value.

To find out the value, you don't need to count manually. Instead, toggle the in-game damage rank widget (F12), press "Switch" to show skill/casts. The widget shows the amount of your MT/ST skill used as well as hyper 3. Hyper 3 has a static 10-second cooldown (subject to change), so calculate your signature skill casts per minute using: `mt_cast_count / FMA_cast_count * (60 / 10)`

The app defaults to meter counts: enter the two counts and the app computes `signature_casts / fma_casts × 6` (for example, `3942 / 284 × 60 / 10 ≈ 83.28`). You can also switch to direct casts/min entry and calculate it yourself using the same formula.

Adding DPM from the MT signature skill, Hyper 3 FMA, and other job-specific skills (if applicable) gives the final farming DPM. The same rule applies to the ST scenario.

### DPM distribution simulation

Expected DPM uses the average range and the expected crit multiplier. Because actual damage is random, the webapp also shows a Monte Carlo simulation of total DPM:

- Each damage line rolls uniformly between `damage_min` and `damage_max`.
- Each line crits independently using `crit_rate`; a crit line is multiplied by `1 + crit_damage_rate`, otherwise by `1`.
- Hyper 3 extra lines are simulated as separate lines at the current Extra Lines percent (20% at Lv 10, except Hyper 3 FMA).
- Fractional casts per minute are rounded up with probability equal to the fractional part, so the simulated average still matches the expected casts per minute.

The chart shows the simulated distribution, mean, median, P5-P95 interval, min, max, and standard deviation over one-minute rotations. The webapp only runs the simulation when you click the **Run simulation** button, so editing inputs does not cause simulation lag.

## Farming efficiency calculation - MT

Once we have DPM for farming, we can go further and calculate farming speed and expected amount of reward obtained in a specific length of time.

In KuroMS, mob design is very simple. The same scaling applies to all mobs:
```text
mob_hp = 4,500,000,000
mob_exp = mob_hp / 15 = 300,000,000
mob_pp = mob_hp / 10^8 = 45
```
Note: the minimum PP unit is 1. If `mob_pp < 1`, it becomes a chance to obtain 1 PP, which is equivalent to counting PP as a decimal value.

Special rule: mobs in Lionheart Castle never drop PP (`mob_pp = 0` for those mobs only).

So, for a mob with 4,500,000,000 HP, it will yield 300,000,000 EXP and 45 PP (a currency).
Also, there is a regional item for upgrading character / gear (ETC) dropped by mob, at a fixed rate like 10%. It varies in different region.

Hyper 1 / Hyper 2 / Hyper 3 skill ETCs are job-specific: every job's ETC rolls independently at the listed base drop rate on each kill, so multiple different job ETCs can drop from one mob. Since Ironman players can exchange all Hyper ETC variants 1:1 for their own job, expected Hyper ETC drops per kill = base drop rate × number of job variants observed in inventory or storage (`hyperEtcJobCount`, default 1). Non-Hyper ETCs use the base drop rate once.

EXP, PP, and ETC drops can be affected by consumable items or events that increase their gain rate.

Based on the above, we can use DPM to estimate the profits from farming an hour: `kill_per_minute (KPM) = DPM / mob_hp`

Kills per minute have a soft cap of `999` because the server cannot spawn mobs fast enough for players to kill. Use `KPM = min(DPM / mob_hp, 999)` for all farming rates:
```text
exp_per_hour = KPM * mob_exp * exp_rate
pp_per_hour = KPM * mob_pp * pp_rate
etc_per_hour = KPM * etc_drop_rate * etc_rate
```

Mobs also drop meso, but the exact amount dropped per mob is unknown.


## Overkill-adjusted farming estimate

The theoretical DPM above assumes every point of damage contributes toward killing mobs. In practice, the final cast against a mob can overkill it, wasting part of that damage. The app displays a deterministic overkill-adjusted estimate alongside theoretical farming results in Calculate DPM mode.

For each skill `i`:

- `H` = mob HP.
- `C_i` = expected damage per cast to **one target**, including the skill multiplier (crit, Final Damage, Normal/Boss Damage, Skill multipliers including only Boss-only rows in Boss mode, Hyper bonuses) and for non-FMA skills the Hyper 3 extra-line contribution:

```text
C_i = avg_range × (skill_damage / 100) × hits × multiplier_i × (1 + extra_line_rate)
```

The app builds one repeating rotation cycle whose cast counts match each skill's share of casts per minute, evenly interleaved across 1200 casts. It then simulates the cycle in cast order against mob HP from 4 starting phases, 4 cycles per phase:

```text
remaining = H
for each cast of skill i in rotation order:
  if C_i >= remaining:
    useful_i += remaining
    remaining = H          # mob dies; overkill is wasted
  else:
    useful_i += C_i
    remaining -= C_i

efficiency_i = useful_i / raw_i
adjustedDPM_i = theoreticalDPM_i × efficiency_i
adjustedDPM = Σ adjustedDPM_i
overallEfficiency = adjustedDPM / theoreticalDPM
```

Here `raw_i` is the total `C_i` from casts of skill `i` in the simulated rotation. When `H` exceeds the total damage of one full cycle, complete cycles without a kill are fast-forwarded because all of their damage is useful.

Farming yields are then recalculated from `adjustedDPM` using the same formulas as above, including the `999` KPM soft cap:

```text
adjustedKPM = min(adjustedDPM / H, 999)
adjustedEXP/hour = adjustedKPM × 60 × (H / 15) × exp_rate
adjustedPP/hour = adjustedKPM × 60 × mob_pp × pp_rate
adjustedETC/hour = adjustedKPM × 60 × drop_rate × etc_rate
```

Assumptions and limitations:

- Every skill hits its maximum target count, and maps are saturated enough to supply targets for every cast.
- Each target lane receives casts in the same repeating rotation order; a killing cast starts a fresh mob on the next cast and does not carry excess damage to another mob.
- Damage is treated as per-target, per-cast chunks; the final cast can overkill.
- Average damage range and expected crit multiplier are used instead of random rolls.
- Actual target selection, cast timing, and mixed-skill hit grouping can differ from this estimate.
- Manual in-game DPM mode uses the user-entered DPM directly and does not apply this adjustment.


## Leveling estimator

The Leveling Estimator uses level EXP requirements from Lv 1 to 300 (v83 exact Lv 1–200, estimated ~7.3% curve for Lv 201–279, exact in-game Lv 280–299).

Inputs: current level `L`, current EXP percentage `p` (`0–100`), and farming duration `h` in hours. Gained EXP is:

```text
gained_exp = exp_per_hour × h
progress = exp_to_next(L) × (p / 100) + gained_exp
```

While `progress >= exp_to_next(current_level)` and `current_level < 300`, subtract `exp_to_next(current_level)` and increment the level. Final EXP percentage is `progress / exp_to_next(final_level) × 100`; Lv 300 is capped as max level. At 100% current EXP the level advances immediately.

`exp_per_hour` uses the overkill-adjusted estimate when available in Calculate DPM mode, otherwise theoretical/manual EXP / hour. Level-ups increase main stat by 5 per level, but the estimator ignores DPM/farming gain from level-up stats because it is negligible at high levels.


## Power calculation

An estimated value shown on character to demonstrate the "power level" of a character. It has no relationship with the actual damage a character can deal. The formula is:

```text
power = 25 * attack + 5 * primary_stat + secondary_stat
```

`primary_stat` and `secondary_stat` are the class family's stat pair:

| Class family | Primary stat | Secondary stat |
| :--- | :--- | :--- |
| Warrior / Brawler | STR | DEX |
| Bowman / Gunslinger / Mechanic | DEX | STR |
| Thief / Phantom / Xenon | LUK | DEX |
| Mage | INT | LUK |

For example, a warrior with 1000 weapon attack, 2000 STR and 500 DEX will have power of `25 * 1000 + 5 * 2000 + 500 = 35,500`.

For Thieves, Power uses LUK and DEX only, while the damage range formula uses LUK as main stat and STR + DEX as secondary stats. STR still affects a Thief's damage output even though it is not included in the displayed Power.

Use the value after accounting for all active buffs and potions.

Note: either weapon attack or magic attack works as the `attack` value. Off-hand Shields and Kataras are excluded from the calculation. These excluded values include the stat and weapon attack given by that off-hand item's own set bonus, not set bonuses from other equipment. The excluded weapon attack is multiplied by the automatic/party Watt buff multiplier before subtracting it from the buffed Weapon attack input: the individual job buff (when applicable) × `1.144` in Ironman mode (Call of the Wild + Empress's Prayer), and the job/personal/party multiplier in Regular mode. The app exposes these exclusion inputs only for Thief with Dagger (Thief), and Warrior with a 1H weapon or Dagger (non-Thief).

## Extra info: hyper skills and hyper stats

The following skills apply to all jobs. All hyper skill and hyper stats have maximum 10 levels (unless specified) and scale linearly.
All information is subject to change:

Hyper 1:
- MT Reinforce: MT signature skill FD +20%
- Spread: max level 2, each level makes MT signature skill +1 target (6 -> 8)
- ST Reinforce: ST signature skill BD +20%
- Other unrelated skills

Hyper 2:
- Reinforce: FD +20%
- Bossrush: BD +20%
- Other unrelated skills

Hyper 3:
- FMA skill
- Extra lines: bonus lines, scaling linearly to 20% at Lv 10
- Final damage: FD+10%

Hyper Stat:
- Final Damage +10%
- Boss Damage +10%
- Normal Damage +10%
- Other unrelated stats

## Gear Progression calculations

Gear Progression (inside Character Lookup) audits the public character card read-only. Stage detection maps equipped item IDs to boss drops, sets, and non-boss timings; Absolab capes/shoes/gloves count toward Lotus while hats/overalls/weapons/shoulders count toward Damien, independent of acquisition method; Chaos Root Abyss is grouped and requires CRA hat, top, bottom, weapon, Fafnir Saddle, and CRA Spirit before Lotus is recommended. The opt-in **Full Progression Path** timeline lists Blackgate gear through Damien (skipping Pink Bean, grouping CRA, and marking upcoming Lotus/Damien nodes) with Completed / Current / Next / Future states derived from the same equipped-gear-only stage detection. Each stage also lists its recommended non-boss progression items with equipped/not-equipped checks matched by item ID against the entered IGN's gear. Level milestone items are excluded from the path. When the character card includes boss clear history, mapped boss clears add supporting **Cleared** badges and an **Already cleared on this character** note for a recommended next boss; this is confirmation only (missing history is unknown, unknown boss types are ignored, and gear still determines stage). Gollux clears are not shown in the character info page on the KuroMS website, so Gollux clears are confirmed by Magnus clears instead.

Prime stats use:

```text
prime stat = base max + Maker crafting max + leveling max + absorption max
             + scrolling max + superior gems + fusion donor bonus

base max = KuroDB midpoint + base roll
Maker crafting max = advanced Maker gems + Production Stimulator for Maker-crafted gear
leveling max = max per-level gain * max level
absorption max = max per-roll gain * max absorptions (boss drops only)
superior gems max = +11 all stats (+7 chosen main stat) and +14 attack
fusion donor bonus = round(donor final fused stat * 20%) using nearest-integer rounding
                     (if the donor can itself fuse, use its fused final stat, recursively)
```

- Slots with a dedicated 100% special scroll use its static bonus for prime instead of the random MCS/SCS ceiling: Athena Pierce (Von Leon/Empress weapons, kataras, Empress shields), Ruin's gloves (Von Leon/Empress gloves), Tyrant's Glove Scroll (Tyrant gloves), AbsoLab's Glove Scroll 2049560 (AbsoLab gloves), Forest's earrings, Ruin's earrings, Chaos Dragon, Fragment of Distorted Time, Advanced Gollux, Fafnir/AbsoLab weapon scrolls, and Scroll for Pet Equip. for All Stats and Attack 100% (Luna Crystal Key, `+1–6` per stat and attack per slot, `+6` max).
- Maker-crafted set gear (Von Leon, Empress, Tyrant armor, CRA/Fafnir, and AbsoLab armor/weapons; boss-dropped accessories/shoulders/belts excluded) includes max Maker crafting bonuses from `data/curated/gear-rng.json`. The advanced gem rule is: **Weapon = Advanced Diamond / Sapphire + Advanced Black Crystal + chosen main-stat crystal**; **Non-weapon = Advanced Black Crystal + chosen main-stat crystal + Advanced Dark Crystal**. Production Stimulator can be used on either layout (+2 to non-zero stats, +5 to W.Def/M.Def/MaxHP/MaxMP). Stat values: Advanced Diamond/Sapphire +3 chosen Watt/Matt, Advanced Black Crystal +3 existing Watt/Matt, Advanced Dark Crystal +5 existing STR/DEX/INT/LUK/Accuracy/Avoidability, main-stat crystal +5 to the character's main stat. For Tyrant Lycaon Boots this adds +5 Watt/Matt and +7/+12 stats (+5 chosen main-stat crystal on the LUK row).
- Other Superior items use the Superior Chaos Scroll target (chosen stat +20, attack +10 per slot); other eligible items use Miraculous Chaos Scroll max (+7 all stats and attack per slot).
- Scrolling slots use `TUC + 2` hammer slots, except Evolution Lab Master, Evolution Pendant, and Mark of Naricain (fixed 10 slots, no hammers, no absorption because they are not boss drops), and Luna Crystal Key (1802653, pet equipment, fixed 8 slots, no hammers, no absorption). Ruin Force Shield (1099015) is the Demon Slayer default shield given at level 10: fixed +160 STR/DEX/INT/LUK and +160 Watt/Matt, `TUC = 0` (0 upgrade slots, cannot be traded/upgraded), not boss gear, not fusible; its prime equals those fixed base stats.
- Fusion donor bonus uses the donor's **final fused stat** (base + Maker crafting + leveling + absorption + scrolling + superior gems + the donor's own fusion donor bonus), not the donor's unfused prime. Multi-tier chains resolve recursively; for example, Fafnir Damascus (`1332225`) uses Raven Horn Baselard fused Watt prime 326 (276 unfused + 50 from Royal Von Leon Dagger prime 249), so its fusion bonus is `round(326 × 0.20) = 65` Watt and fused Watt prime 467 (unfused 402 + 65). Donor candidates are compared by their final fused attack, and `weaponClassMustMatch` is enforced (e.g. Fafnir Rapid Edge katara `1342082` uses fused Raven Horn Shadow Katara Watt final 251 → 50, giving fused Watt 390, not dagger donor Raven Horn Baselard).
- For an **unfused** fusible equipped item, the audit also computes a separate **Fusion suggestion** from current stats: add the donor's fusion bonus only (no replacement/scrolling), show it as a second Fuse line under that item row, and include its range gain in the same top-5 ranking as Remake/Buy entries. The table's Fuse line is bundled under its parent row for sorting (it does not sort independently); the suggestions list ranks fusion and remake/buy actions independently by gain. Fusion costs/resources and donor ownership are not modeled.
- Fusible items default the **Fused** toggle to checked when the current item's attack stat (Watt, or Matt for INT profiles) is strictly higher than its unfused prime attack; other stat gaps do not affect this default. An explicit per-IGN toggle overrides the automatic state.
- Lookup range gain basis: `lookup total stat = card base stat * (1 + Maple Warrior / Monkey Warrior %) + sum of displayed equipment item stats`; `lookup panel Watt ≈ gear Watt/Matt sum * active lookup Watt buff multiplier * (1 + automatic job attack buff %)`; weapon multiplier comes from the equipped combat weapon; if the card has duplicate weapon slots (for example a real weapon plus an Android's decorative Christmas Tree), the main weapon is picked by recognized curated combat gear, then higher relevant attack, upgrades, item level, total stats, and name, independent of card order while decorative weapons still contribute their displayed equipment stats. Ironman Lookup uses fixed Maple / Monkey Warrior Lv 50 (+25%) and Call of the Wild + Empress's Prayer (`×1.144`); Regular Lookup uses the per-IGN lookup settings (Echo of Hero automatically replaces Call of the Wild when Call is off). Both modes add the card job's individual weapon attack buff when applicable. Maximum-range weights are used, so no job mastery percentage is assumed: `primary_weight = weapon_multiplier * lookup_panel_Watt / 100`; `secondary_weight = lookup_panel_Watt / 100`; `pre_buff_Watt_weight = ((main_stat * weapon_multiplier + secondary_stats) / 100) * active_lookup_Watt_buff_multiplier`. Other passives, set bonuses, and unlisted sources are not invented. Equipment Stats displays the complete Range Gain Basis list.
- `range gain = sum((selected prime - current) * range gain per point)` across displayed stats using those maximum-range weights, including negative gaps where current stats exceed prime. The Range gain column shows this signed net replacement change (positive = upgrade, negative = loss), and remake/buy suggestions list only positive net upgrades ranked by gain. Fusion suggestions for unfused fusible items use the same weights on the donor bonus only and are included in the same top-5 ranking as separate Fuse entries. Character Lookup applies mode-effective settings (Ironman fixed automatic values; Regular has separate Watt/Maple controls) independent of My Character. If the looked-up character's range basis cannot be estimated, the page falls back to the signed unweighted raw stat change (`sum(selected prime - current)`), disables Regular's Maple/buff controls, and explains whether the job formula is unsupported, the equipped weapon multiplier is missing, or stats are missing.
- `Gear % = clamp((sum(current * weight) - sum(base_min * weight)) / (sum(selected_prime * weight) - sum(base_min * weight)) * 100, 0, 100)` using the same maximum-range stat weights as Range gain (raw stat-point fallback when range weights are unavailable): absolute base-roll minimum is 0%, selected prime is 100%. A row can show 100% while net Range gain is negative when current weighted stats already meet or exceed prime.
- `Overall Prime % = clamp(current_max_range / full_prime_max_range * 100, 0, 100)`: replace each recognized equipped regular gear item's relevant stats with its selected unfused/fused prime, recompute gear attack and panel Watt with the same character buffs/job buff/weapon multiplier, and compare the resulting full-prime maximum range with current maximum range. Stat-bearing pet equipment (every `slot: petEquip` entry returned in either `equipment.pet` or `equipment.cosmetic`) is excluded from Overall Prime % and suggestion ranking so it stays at current stats; it appears in its own Pet Equipment table in Gear Audit. Prime-unknown items are left at current stats and counted in the summary subtext; this updates when Fused toggles change.
- Displayed stats are the character's primary stat, secondary stat, and Watt/Matt in STR/DEX/INT/LUK order. Clicking any prime value opens a breakdown dialog with the non-zero contributors among base roll, Maker crafting, leveling, absorption, scrolling source/slots, superior gems, and optional fusion donor bonus, plus the total. Unknown items/roll ranges show **Prime unknown** rather than guessed values.
- Suggestions exclude stat-bearing pet equipment and always assume remaking regular gear for Ironman or buying a new copy for regular servers; rescrolling is never recommended.
- **Gear Catalogue preview:** item detail panels use the same cumulative max-prime stage model as Gear Audit (Clean → Crafted → Pre-scroll → Post-scroll → Fused) for STR/DEX/INT/LUK/Watt/Matt only, with a selectable preview main stat for main-stat-dependent scroll/gem rules (defaulting from gear class: Warrior STR, Magician INT, Bowman DEX, Thief LUK; Pirate/universal from highest base stat with STR on ties). Inapplicable stages are hidden from the selector rather than shown as unavailable: Clean always; Crafted only when Maker crafting or Superior gem bonuses exist; Pre-scroll only when leveling/absorption exists (labeled Final when the item has 0 scroll slots); Post-scroll only when the item can be scrolled; Fused only when the item is fusible. HP/MP, defenses, accuracy, avoidability, speed, jump, and set-bonus tiers are not part of the catalogue prime model; item descriptions are shown as text only.

