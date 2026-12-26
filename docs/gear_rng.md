# Gear RNG of Scrolling, Crafting, Leveling and Fusing

This doc lists the ranges of RNG behind the key progression items, for most endgame stuff, arranged by the order of obtaining them.

## Scroll details

- Chaos scrolls (CS) / white scrolls (WS): serve as base materials for exchanging other scrolls. Each of them costs 60 PP.

- Chaos Scroll of Goodness Scroll (CoGS)
  - Increase all stats, watt and matt of an equipment by 1 to 5 randomly. 
  - Cost: CS x 2 + WS x 2
  - Its effect is overshadowed by scrolls introduced later, so it is rarely used now
- Chaos Boss Accessory Scroll (CBA)
  - Increase all stats, watt and matt of an equipment by 3 to 7 randomly. 
  - Only works on Chaos Zakum Helmet, Enraged Zakum Belt, Condensed Power Crystal and Silver Blossom Ring
  - Cost: CS x 8 + WS x 8 (960 PP)
- Miraculous Chaos Scroll (MCS)
  - Increase all stats, watt and matt of an equipment by 3 to 7 randomly. 
  - Works on any equipments.
  - Cost: CS x 16 + WS x 16 (1920 PP)

## Crafting RNG

- All gears crafted by `Maker` skill are under RNG of:
  - Gear stat range, i.e. the range in the bracket (e.g. 1-3)
  - Bonuses granted by advanced gems consumed while crafting, including:
    - Advanced Diamond - +3 Watt
    - Advanced Sapphire - +3 Matt
    - Advanced Black Crystal - +(0-3) Watt and Matt
    - Advanced Power Crystal - +5 Str
    - Advanced Wisdom Crystal - +5 Int
    - Advanced Dex Crystal - +5 Dex
    - Advanced Luk Crystal - +5 Luk
    - Advanced Dark Crystal - +(0-5) All stats
- Gear dropped directly by bosses do not have the above RNG, since it's roll within range (e.g. 1-3) can be reset by Innocence Scroll. However, if gears crafted by `Maker` skill were applied an Innocence Scroll, all the bonuses granted by advanced gems disappear, therefore it is not advised to do so.

## Leveling RNG

- Most gear have "levels" on them and requires exchanging farming ETCs to an NPC to level up. Each level up increases all stats, Watt and Matt in a range. The roll of range is independent of each stat every time.
- Leveling is once and all and can only be reversed by using an Innocence Scroll, resetting level to 1 and remove all granted bonuses from leveling
- List of range for leveling can refer to `data/gear_leveling.csv`

## Absorption RNG

- Only gears dropped directly by bosses are subject to this RNG
- Boss gear can absorb its duplicates up to specific number of times
- Each absorption gains all stats, Watt and Matt in a range rolled independently.
- List of range for absorption can refer to `data/gear_absorption.csv`

## Superior items RNG

- Since a point of progressions, almost all gears obtained will be "superior". Superior items have 5 special slots:
  1. Superior Stimulator: +(2-4) Watt, Matt and all stats
  2. Superior Diamond / Sapphire: +5 Watt / +5 Matt, chosen by player
  3. Superior Black Crystal: +(3-5) Watt and Matt
  4. Superior Power / Wisdom / Dex / Luk Crystal: +7 Str/Int/Dex/Luk, chosen by player
  5. Superior Dark Crystal - +(3-7) All stats
- Once a stimulator / crystal is slotted, it cannot be removed. Therefore a low roll essentially "brick" an item
- Min-max players chase for "4/5/6" as the 3 slots are RNG based, while the last 2 slots are chosen by player so no RNG involved

## Fusing

- Crafted gear sets can be "fused" to gear set in the next progression step to grant more stats
- 20% of all stats, Watt and Matt (Rounded down integer) will be transferred, old gear will be destroyed
- Every piece of gear can be fused once only
- Currently available fusing targets are:
  - Von Leon set -> Empress set
  - Empress set -> Tyrant set (Gloves, Boots and Cape only)
  - Empress set -> Crimson Root Abyss (CRA) set (Helmet, Weapon and Empress overall to CRA Top only)
- Fusing has no RNG by itself, but it uses crafted + fused gear from previous stage, so it has stacked layer of RNG