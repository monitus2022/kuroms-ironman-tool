# Legion Bonuses

Source: maintainer-provided in-game details, 2027-01-01.

## System rules

- Each job has one specific Legion bonus (future jobs may add more).
- Each bonus has a maximum of **Lv 5**.
- Bonuses scale linearly from Lv 1 to Lv 5, except Dawn Warrior HP (non-linear; see table).
- Legion bonuses are leveled by exchanging **Legion Blocks**, obtained from Scrapyard mobs.
- Exact fractional cooldown reduction is tracked to millisecond precision on the server and game display (for example, a 10s cooldown with 5% CDR is exactly 9.5s).

## Job bonuses at Lv 5

| Job(s) | Legion bonus at Lv 5 |
| :--- | :--- |
| Explorer / Cygnus Knight warriors (excluding Dawn Warrior), magicians, bowmen (including Pathfinder), and thieves (including Dual Blade; Night Lord listed separately) | +50 main stat (STR / INT / DEX / LUK) |
| Buccaneer, Thunder Breaker | +50 STR |
| Cannoneer | +50 DEX |
| Luminous, Battle Mage | +50 INT |
| Xenon | +50 all stats |
| Night Lord | +5% Critical Rate |
| Shade | +5% Critical Damage |
| Wild Hunter | +5% Final Damage |
| Mercedes | +5% Cooldown Reduction |
| Corsair | +5% Summon Damage |
| Phantom | +5% Meso Up |
| Mechanic | +5% Potion duration |
| Demon Slayer | +5% Evasion (Kuro Evasion dodges attacks, including boss lethal mechanics) |
| Dawn Warrior | Max HP +250 / +500 / +1,000 / +2,000 / +2,500 across Lv 1–5 (non-linear) |
| Aran | Recover 5 HP on hit (negligible compared with the 99,999 HP pool) |
| Evan | Recover 5 MP on hit |

## Recommended upgrade order

For general DPM and bossing:

```text
Wild Hunter (+5% Final Damage)
> Shade (+5% Crit Damage) / Night Lord (+5% Crit Rate)
> Xenon (+50 All Stats)
> Mercedes (+5% Cooldown Reduction)
> Generic +50 main stat jobs
> Situational/utility bonuses
```

- For Shade vs Night Lord, raise whichever crit stat is currently lower (assuming crit rate is not already capped).
- **Xenon vs generic main stat:** Xenon's +50 all stats also raises contributing secondary stats (for Thieves, LUK plus STR/DEX), while generic +50 main stat raises only the main stat. Xenon's relative value declines as total stats grow.
- **Mercedes CDR placement:** keep below Xenon by default, especially for bossing. It can move above Xenon **for farming only** on very high-stat characters, higher H3 FMA DPM share, or when other cooldown skills benefit meaningfully. Verify individual cooldown skills; the existing Smoke Screen caveat may remain unless tested.
- **Utility bonuses** (Corsair summon damage, Dawn Warrior HP, Phantom meso, Demon Slayer evasion, Mechanic potion duration, Aran lifesteal, Evan MP recovery) are situational rather than general DPM priorities.

## H3 FMA CDR evaluation from `assets/mt_count.png`

The meter example shows:

- MT Cruel Stab: 3,942 casts (69% damage)
- H3 FMA Shadow Veil: 284 casts (17% damage)
- Extra-line/other procs: 14% damage

With the old 10s H3 cooldown, 284 H3 casts span about 47.33 minutes; MT is about 83.28 casts/min.

With 5% CDR:

- H3 cooldown: `10s × 0.95 = 9.5s`
- H3 rate: `60 / 9.5 = 6.3158/min` vs `6.00/min` → **+5.263%**
- At 17% H3 damage share, ignoring cast-time displacement: total farming DPM gain ≈ **+0.895%**
- If extra H3 casts displace MT casts with similar cast time: about `0.3158 / 83.28 ≈ 0.379%` MT loss; weighted against the ~83% MT + extra-line component, net gain ≈ **+0.58%**
- Realistic estimate: **+0.6% to +0.9% total farming DPM**, before counting other cooldown skills

For comparison, using the Shadower example stats in `simulation_mt.md` (LUK 8,817, DEX+STR 8,763, 50% mastery, dagger multiplier 3.6), Xenon +50 all stats gives roughly **+0.73%** without Monkey Warrior scaling and **+0.91%** with the documented Monkey Warrior base-stat scaling on Legion stats. This puts Mercedes just below Xenon by default; with very high stats or higher H3 FMA share, farming CDR can overtake Xenon.

Do not multiply the old MT cast rate by `1.0526` using the old meter counts; the 284 H3 casts were recorded under the old 10s cooldown. New meter samples should be collected under the new cooldown.

See also: [Upgrade Priority guide](../guides/personal_upgrade_priority.md) and [Damage Formula](formula.md).
