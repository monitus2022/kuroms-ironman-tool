# Magician Damage Testing

Working notes for verifying the KuroMS Magician damage pipeline with a player character. The goal is to separate the confirmed base Spell Power formula from the still-unverified parts of the damage formula so players can understand how to scale Magician damage.

## Confirmed baseline

Kurobot confirmed the base Spell Power formula and the server-wide Magician calibration constants:

```text
S = Total INT + 5 × Gear Matt + max(0, Total INT − 10,000)
Base = S × (1 + S / 830) / 14.14 × 24.4
Line = Base × (Skill% / 100) × roll(0.80–1.00) × 0.336
```

- `Total INT` includes buffed INT.
- `Gear Matt` is equipment/buff Magic Attack, excluding Base INT.
- LUK does not contribute to Spell Power.
- `830`, `14.14`, `24.4`, and `0.336` are fixed across Magician classes and skills.
- Final Damage, Boss/Normal Damage, Crit, elemental modifiers, and per-skill tuning still apply after that base line.

See [formula.md](formula.md) and [kurobot_qa.md](kurobot_qa.md) for the confirmed reference values.

## Confirmed percentage Magic ATT job effects

Checked on 2026-12-31 against KuroDB skill data (snapshot generated `2026-12-23T06:06:34Z`) across all 267 Magician job skills. Only two skills provide a percentage Magic ATT modifier:

| Job | Skill | ID | Type | Max-level effect |
| --- | --- | --- | --- | --- |
| Blaze Wizard (4th) | Final Flame Elemental | `12120007` | Passive | Magic ATT +3%, Magic ATT +40 |
| Battle Mage (4th) | Dark Aura | `32121017` | Party aura + passive | Active: Weapon ATT +10, Magic ATT +10, Weapon DEF +200 for 600 sec; Passive: your Magic ATT +7% |

Sources: [Final Flame Elemental](https://playkuro.com/database/#skills/12120007) and [Dark Aura](https://playkuro.com/database/#skills/32121017).

No percentage Magic ATT job effects were found for F/P Arch Mage, I/L Arch Mage, Bishop, or Luminous; those jobs have only flat Magic ATT skill/passive values. The flat `+40` / active `+10` are already part of final panel Matt; only the `+3%` / `+7%` percentages multiply pre-buff gear Matt in Quick Spell Power, Character Lookup, and SCS calculations.

## Confirmed percentage INT effects

Checked against KuroDB skill data (snapshot generated `2026-12-23T06:06:34Z`) across all 267 Magician job skills. No Magician job skill or passive directly grants a percentage INT increase (such as `INT +X%`). The only percentage INT effects are all-stat party buffs:

| Job line | Skill | ID | Max level | Effect |
| --- | --- | --- | ---: | --- |
| F/P Arch Mage, I/L Arch Mage, Bishop | Maple Warrior | `2121000`, `2221000`, `2321000` | 40 | All stats +20% for 1200 sec (party) |
| Blaze Wizard | Cygnus Warrior | `12121000` | 40 | All stats +20% for 1200 sec (party) |
| Luminous | Maple Warrior | `27121009` | 40 | Party base STR/DEX/INT/LUK +20% for 600 sec |
| Battle Mage | Maple Warrior | `32121007` | 40 | Party base STR/DEX/INT/LUK +20% for 600 sec |

These are temporary party buffs, not passives, and KuroDB describes them as base-stat buffs. They belong to the existing Maple Warrior layer (base stats) rather than a new individual job-attack multiplier on gear/SCS INT.

For SCS, the active attack-buff multiplier combines these job percentages with mode buffs (Ironman `×1.144`; Regular Call/Echo/Empress), giving Blaze Wizard `×1.17832` and Battle Mage `×1.22408` before any Regular party choices. SCS attack is treated as pre-buff gear Matt and each outcome is valued with exact `S = Total INT + 5 × Matt + max(0, Total INT − 10,000)`, including outcomes crossing the 10,000 INT breakpoint. This SCS assumption is used for planning only; full Magician DPM/farming/boss damage remains unverified and Calculate DPM stays unavailable.

## Previous Blaze Wizard observation

Recorded test inputs and assumptions:

- Blaze Wizard, INT `2,130`, Matt `1,441`.
- Dragon Blaze Lv 30: `936%` × 6 lines.
- `61` casts = `366` lines, observed widget total `628.87m`.
- Base check used buffed Matt directly in `S` (no extra multiplier), 61 casts, expected crit factor `1.385` (55% crit rate, 170% crit damage assumed), roll factor `0.90`, Boss Damage `×1.08`, and Combat Orders `×1.05`.
- With `S = 2,130 + 5 × 1,441 = 9,335`, `Base = 197,280.44`, before skill/crit/Final Damage multipliers.
- The additive Final Damage check (all four sources summed to `×1.79`) predicted `574.56m`, below the observed `628.87m`.
- If effective Matt included both a 3% multiplier and +40 flat Matt, `1,441 × 1.03 + 40 = 1,524.23`, giving `S = 9,751.15` and `Base = 214,511.72` (`+8.73%`). That would raise the additive-FD prediction to roughly `624.7m`, very close to the observation.

This is only a candidate explanation. Do not add hidden passives to the formula until the character stat panel and a controlled run confirm whether those bonuses are already included.

## Open questions from the previous run

1. Was the `1,441 Matt` value read from the in-game stat panel or summed from equipment?
2. Does the stat panel already include Pure Magic's +40 flat Matt and/or Final Flame Elemental's +3%?
3. Did any burn/DoT, summon, proc, or other extra damage contribute to the widget total?
4. What target was used: name, level, boss/normal, Magic DEF, and fire resistance?
5. Which exact Final Damage sources and percentages were active, and were they additive or separate?
6. Where did the crit rate and crit damage values behind `1.385` come from?
7. Did all six Dragon Blaze lines hit the same target on every cast, and did the target survive all 61 casts?

## Testing principles

- Change one variable at a time and keep the target, buffs, skill, and character stats fixed.
- Record raw damage totals, exact cast counts, lines per cast, and all active buffs.
- Use `A → B → A` sequences to catch buff expiry or target changes.
- Make sure the target survives the full run; overkill truncation biases totals.
- Avoid skills or effects with DoT, summons, extra-line procs, or splash damage unless they are the variable being tested.
- Use a large enough sample. With roll and crit randomness, `61` casts (`366` lines) has roughly `1.4%` standard error under the previous assumptions. Use `300–500` casts per condition for roughly `0.5%` precision, and more for small effects such as a 2% rider.
- Recording individual damage lines is better than widget totals when possible: it lets you separate non-crit and crit bands and measure the roll range directly.

## Priority 1 — Audit the displayed Matt value

With all buffs off:

1. Remove all gear and read the stat-window Matt.
   - If it stays at `40`, Pure Magic's flat Matt is already included in the panel.
   - If it drops to `0`, the panel excludes it.
2. Compare the drop in panel Matt when removing gear against the sum of the removed items' listed Matt.
   - A drop of roughly `item total × 1.03` means Final Flame Elemental is already included.
   - A drop equal to the item total means it is not.
3. If Final Flame Elemental is an active buff, toggle it and note whether the panel Matt changes.

This must be done before adding any hidden Matt bonus to a damage model.

## Priority 2 — Final Damage additivity and bucket interactions

With one target and all other stats fixed:

1. Pick one sizable, toggleable Final Damage source.
2. Measure with it on and off while all other Final Damage sources stay fixed.
3. Compare the observed ratio with:

```text
Additive pool: (100 + P + x) / (100 + P)
Separate:      (100 + x) / 100
```

Where `P` is the sum of the other active Final Damage percentages and `x` is the source toggled.

The previous comparison between `1.77` global and `1.02` Holy Shield was only about `0.86%` apart, which is too small for a 61-cast sample. Removing a 10% source while the remaining pool is 69% gives a `3.8%` contrast instead.

On a boss, repeat the same test for Boss Damage separately. If Boss Damage is its own bucket, toggling `x` Boss Damage should follow `(100 + BD + x) / (100 + BD)` and not depend on the Final Damage pool.

## Priority 3 — Validate Spell Power with clean swaps

Use one fire-neutral target well below the character's level, with the same buffs and skill each time:

- Baseline.
- Swap in a clean `+INT`-only item.
- Swap in a clean `+Matt`-only item.
- Optionally swap in a clean `+LUK`-only item to confirm no effect.

The swapped item must not change crit, Final Damage, Boss Damage, skill level, or other attack stats. Use a large change if possible, such as +50 to +100 of the stat.

For the documented formula:

```text
+∆INT  → Base(S + ∆INT) / Base(S)
+∆Matt → Base(S + 5 × ∆Matt) / Base(S)
```

At the previous stats, roughly:

- `+100 INT` gives about `+2.0%` damage.
- `+50 Matt` gives about `+5.0%` damage.

A single clean swap mainly validates the `1 INT = 5 Matt` weighting. It is not precise enough by itself to detect a hidden 3% because candidate predictions differ by only about `0.2%`.

To distinguish `Matt`, `Matt + 40`, `1.03 × Matt`, and `1.03 × Matt + 40`, either audit the stat panel or collect damage at several widely separated Matt values with clean gear swaps and fit the `Base(S)` curve. A constant overall multiplier cancels in relative comparisons across the range.

Also toggle one buff that changes only INT or Matt and check whether its effect matches using the buffed panel stat in `S`.

## Priority 4 — Measure crit and roll directly

Record individual damage lines from many casts and separate non-crit lines from crit lines.

If the roll is uniform `0.80–1.00` and magic crit multiplies the whole line:

- Non-crit maximum / minimum should approach `1.00 / 0.80 = 1.25`.
- Crit lines should form the same-shaped band shifted by the crit multiplier.
- The crit/non-crit top-line ratio gives the actual crit multiplier.
- The share of lines in the high band gives the actual crit rate.
- Check whether crit is rolled per line or once per cast.

Use the measured crit factor instead of an assumed `1.385`.

## Priority 5 — Check per-skill tuning and targets

- Compare two simple fire attack skills with known displayed skill percentages, on the same target, stats, and buffs. Neither should have DoT, extra-line procs, or splash. If per-line damage scales with displayed skill %, there is no hidden per-skill multiplier beyond skill %; if it does not, the ratio gives the tuning factor.
- Keep target tests separate. First establish a clean baseline on a fire-neutral, low-level target. Then compare fire-weak, fire-resistant, and higher-level targets whose level, Magic DEF, and element are known. Do not assume the physical defense formula applies unchanged to Magicians.

## Run log template

For each run, record:

```text
Date:
Character job/level:
INT (buffed):
Matt (buffed, panel source noted):
Crit rate % / crit damage %:
Mastery %:
Final Damage sources and values:
Boss/Normal Damage sources and values:
Skill and level:
Displayed skill % / hits:
Target name, level, boss/normal, Magic DEF, fire resistance:
Buff list and whether toggled:
Gear swaps and exact stat changes:
Casts:
Lines per cast:
Widget total damage:
Anything else dealing damage:
Notes / recording file:
```

## Interpretation checklist

- If observed damage is ~8–9% above the no-hidden-Matt prediction, effective Matt likely includes an unaccounted 3% and/or +40, but confirm from the stat panel first.
- If observed damage tracks the additive Final Damage formula but individual FD toggles do not, re-check which sources are really separate riders.
- If max/min non-crit lines do not approach `1.25`, the roll range or defense variance assumption is wrong.
- If two skills have different damage per displayed skill %, solve the per-skill tuning factor before adjusting the global constants.
- If damage is higher than predicted only on one target, check fire weakness, level penalty, and Magic DEF before changing the character-side formula.
