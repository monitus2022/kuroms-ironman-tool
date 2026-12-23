# Formula behind kuroms

KuroMS is a private maplestory server that is based on v83 classic MS, but implemented with a lot of customized logic.

This documentation tries to cover the formula for damage calculation.

## Background

Maplestory has 5 main classes, with each of them having different main attribute:
- Warrior: Str main, Dex secondary
- Bowman: Dex main, Str secondary
- Magician: Int main, Luk secondary
- Thief: Luk main, Str+Dex secondary
- Pirate(Melee): Str main, Dex secondary
- Pirate(Ranged): Dex main, Str secondary

Therefore, damage formula for any job is based on its main attribute and secondary attribute. The other stats are not used in calculation.

Note that, this document only covers classes with weapon damage, since KuroMS has a customized formula for magician which we do not know.

Jobs in KuroMS is simplified and each one of them only has:
- 1 single-target bossing skill (ST)
- 1 multi-target mobbing skill (MT)
- 1 Hyper 3 Full Map Attack skill (FMA)
- Some other AOE / auxiliary damaging skills

## Base Damage Range Formula

The range for a character is calculated as follows:

```Text

damage_max = (main_att * weapon_multiplier + sum(secondary_att)) / 100 * weapon_attack

damage_min = (main_att * weapon_multiplier * mastery_percent + sum(secondary_att)) / 100 * weapon_attack

damage_avg = (damage_max + damage_min) / 2

```

- `main_att` is the main attribute of the character.
- `secondary_att` is the sum of all secondary attributes of the character.
- `weapon_multiplier` is the weapon multiplier of the character. Here is the list of wepaon multiplier:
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
| Ancient Bow | Bowman | 3.4 |
| Crossbow | Bowman | 3.6 |
| Claw | Thief | 3.6 |
| Dagger (Thief) | Thief | 3.6 |
| Cane (Phantom) | Thief | 3.6 |
| Knuckle | Pirate | 4.8 |
| Gun | Pirate | 3.6 |
| Hand Cannon | Pirate | 3.6 |
- `mastery_percent` is the mastery percent of the character. Every job has a different value.
- `weapon_attack` is the total amount of weapon attack from a character. It can be obtained outside of weapon itself.

From the formula, a minimum and maximum value of base damage can be calculated for a character based on its stat. The average value of damage can be used in further steps to calculate actual damage dealt using other muliplier.

## Increase in power relative to attribute and attack

KuroMS has a very easy path for gear upgrade: `Superior Chaos Scroll (SCS)`.

Each scroll is randomly generated with 2 values:
- 1 chosen attribute between +10 to +20
- 1 chosen attack between +5 to +10
All ranges of value has equal chance of being generated.
(This range is subject to future update)

For example, as a warrior, they will try to generate SCS as close as Str+20/Att+10 as possible.

From the damage formula, we can know that there is a mathematical relationship, regarding the increase in power relative to attribute vs increase in attack.

As player wants to get as perfect stat as possible, during progression resources are limited. Each scroll generation is expensive and requires long time of farming. Therefore, people want to optimize how much gain is from an SCS with a certain combination (e.g. 20/9 vs 18/10)

## Factors contributing to actual damage dealt per skill cast

There are a lot of factors contributing to actual damage dealt. The general buckets are:
- Final damage bonus (FD)
- Damage against normal mobs, for farming (ND)
- Damage against bosses (BD)
- Hyper 3 extra lines (generating extra damage line at 20% of active skills)
- Other skills


```Text
damage_per_skill = damage_avg * skill_damage * (1 + FD%) * (1 + FD-hyper3 %) * (1 + FD-hyper1 %) * (1 + ND% or BD%) * Other muliplicative factors * effective_critical_damage * extra_line %
```

- `damage_avg`: obtained from damage formula listed above
- skill_damage: the actual skill damage percent, obtained skill description. For example: shadower's `Cruel Stab` has skill damage of 441%, hit 4 times on each enemies, and hit 8 targets. It has a total of `441 * 4 * 8 = 14112%`. In KuroMS, you can assume every skill hits the maximum amount of target since maps are saturated with mobs.
- FD%: include but not exclusive of: 
  - Hyper 2 global FD, 20%
  - Hyper Stat global, 10%
  - Event item like Hyperburn title, 20%
  - Guild skill, 2%
  - They are additive together as a total muliplier
- FD-hyper3: 10%. It does not apply to hyper 3's full map attack skill (Hyper 3 FMA).
- FD-hyper1: Hyper 1 has a percent increase for ND and BD respectively, both are 20%. They only apply to the signiture multi-target skill and single-target skill for the job only. They do not apply to other trivial skill.
- ND% / BD%: obtained from hyper stat or guild skill. They are never additive to each other as every mob in the game can either be normal mob or boss only, never both
- Other muliplicative factors: FD% increase given by individual skills are multiplicative to each other, e.g.
  - skill damage increase (Combat Order)
  - Holy Shield
  - Job passive like Dagger Mastery
- Effective critical damage: `crit_rate * (1 + crit_damage_rate) + (1 - crit_rate)`. At 95% crit rate and 85% crit damage, the effective crit damage multiplier = 0.95 * (1 + 0.85) + (1 - 0.95) ~ 1.81. This is constant across all skills unless any specified
- Extra line from Hyper3: an additional damage line of 20% of original damage value is added. It doesn't add to Hyper 3 FMA.

Therefore, there are following damage_per_skill resulted from the same formula:
1. MT skill - affected by ND%
2. ST skill - affected by BD%
3. Hyper 3 FMA - unaffected by either ND%, BD% or FD-hyper3
4. Other skill - depends on damaging mobs or bosses

Note: all values in this section is subject to change according to patches, but the concept/formula remains the same.

## Damage Per Minute (DPM) calculation

Now we have the `damage_per_skill` for a specific skill. We can now calculate how much damage is dealt in a minute.
For example, in a mob farming scanario (MT oriented):

```
damage_per_skill: 10,000
skill_cast_per_minute: 60
DPM = damage_per_skill * skill_cast_per_minute = 10000 * 60 = 600000
```
For cooldown-based skill like Hyper 3 FMA and some other skills, it is easy to find `skill_cast_per_minute` by doing `60 / cooldown_time`. However for spammable skills like a job's signature MT/ST, each one has different value.

To find out the value, we don't need to rely on manually counting. Instead, toggle on ingame damage rank widget (F12 key), press "Switch" to show skill/casts. The widget shows the amount of your MT/ST skill used as well as hyper 3. Since Hyper 3 has a static cooldown time of 10 seconds (subject to change), you can easily count the cast per minute of your signature skill using the formula: `mt_cast_count / FMA_cast_count * (60 / 10)`

By adding DPM from MT signature skill, Hyper 3 FMA and other job specific skill (if applicable), we can result in a final DPM for mob farming. The same rule can apply to ST scenario as well.

## Farming efficiency calculation - MT

Once we have DPM for farming, we can go further and calculate farming speed and expected amount of reward obtained in a specific length of time.

In KuroMS, the mob design is very simple. The scale applies to all mob:
```text
mob_hp = 4,500,000,000
mob_exp = mob_hp / 15 = 300,000,000
mob_pp = mob_hp / 10^8 = 45
```
Note: Minimum unit of PP is 1. If mob_pp <1, it becomes chance to obtain 1 PP, which is equivalent by counting as decimal value of PP.

So, for a mob with 4,500,000,000 HP, it will yield 300,000,000 EXP and 45 PP (a currency).
Also, there is a regional item for upgrading character / gear (ETC) dropped by mob, at a fixed rate like 10%. It varies in different region.

EXP, PP and ETC drops can be affected by item consumerable or events to increase their gaining rate.

Based on the above, we can use DPM to estimate the profits from farming an hour: `kill_per_minute (KPM) = DPM / mob_hp`
Then we can calculate farming rate like:
```text
exp_per_hour = KPM * mob_exp * exp_rate
pp_per_hour = KPM * mob_pp * pp_rate
etc_per_hour = KPM * etc_drop_rate * etc_rate
```

Mobs also drops meso, but the exact amount of meso dropped per mob is unknown.


## Power calculation

An estimated value shown on character to demonstrate the "power level" of a character. It has no relationship with the actual damage a character can deal. The formula is:

```Text

power = attack * 25 + main_att * 5 + sum(secondary_att)

```

For example, a warrior with 1000 weapon attack, 2000 str and 500 dex, will have power of 13000.

The value used is after accounting for all buffs / potions you used.

Note: Either weapon/magic attack works for `attack` value. Off-hand ​⁠⁠⁠⁠⁠‍⁠‍​​​‌‌‍⁠‌​⁠​Shields and Kataras are excluded from the calculation.

