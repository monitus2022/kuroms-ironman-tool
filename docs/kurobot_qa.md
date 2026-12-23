# Kurobot QA documentation

This is a record of my conversation with KuroMS's chatbot as I try to obtain the damage formula for KuroMS. This document is meant to be a reference for anyone who wants to understand the damage formula and how it works.

---

Q: To calculate actual damage output for a single skill cast, how does each of the following contribute to the final number from our damage range (Non-magician jobs)
1. Final damage from skill (Hyper 1 skill)
2. Global final damage (Hyper 3 skill, hyper stat)
3. Normal damage (Hyper stat)
4. Other sources like skill damage (Combat orders)

Are they additive or multiplicative to each other?

A: For non-magician jobs, those four buckets combine like this:

1. **Skill % (incl. extra skill levels from Combat Orders):** Applies at the base hit step (`range × skill%`), so it **multiplies** with all the buckets below.
2. **Global Final Damage (Hyper Stat FD, Hyper passives, gear/sets, Link/Guild/Legion):** These **add together** into your character's Global FD% pool (`× (100 + GlobalFD%) / 100`), which then **multiplies** with the other buckets. *(A few dedicated class/buff FD effects apply as separate multiplicative steps on top.)*
3. **Hyper I Reinforce (skill-specific FD):** **Multiplicative** on top of your Global FD% pool (`× (100 + Reinforce%) / 100`).
4. **Normal Monster Damage (Hyper Stat, on non-bosses) / Boss Damage (on bosses):** **Multiplicative** with both Global FD and Hyper I Reinforce (`× (100 + NormalDmg% or BossDmg%) / 100`).

So across buckets: `(range × skill%) × GlobalFD × HyperReinforce × NormalOrBossDmg` (all multiplicative with each other, while sources inside Global FD add together).

---

Q: What ​⁠⁠⁠⁠⁠‍⁠‍​​​‌‌‍⁠‌​⁠​​⁠⁠⁠⁠⁠‍⁠‍​​​‌‌‍⁠‌​⁠​are the dedicated class/buff FD effects apply as separate multiplicative steps on top, when calculating final damage output of a skill cast? For example, does Hyper 3 skill that gives 10% FD one of them?

A: **Yes** — the **Hyper III active buff** (+10% FD, e.g., Epic Adventure & class equivalents) **is a separate multiplicative step** on top of both your Global FD pool and Hyper I Reinforce (`GlobalFD × HyperReinforce × Hyper3Buff`).

Other examples of class/buff FD effects that multiply separately from the Global FD pool include:
- **Bishop:** Holy Shield FD
- **Dawn Warrior:** Stance / Soul Pledge FD
- **Pathfinder:** Ancient Guidance proc *(and party Ancient Curse debuff)*
- **Dual Blade:** Advanced Dark Sight & Final Cut
- **Cannoneer:** Reinforced Cannon
- **Mercedes:** Potential Power & Ignis Roar
- **Demon Slayer:** Focused Fury & Demonic Fortitude

---

Q: How does mastery % work, my shadower's mastery should be base 20% + passive 50% = 70%, but the minimum value of my damage range isn't exactly 70% of the maximum range

A: Here is the full single-cast damage flow (per hit line, summed across all lines of the skill):

**1. Base Range (Stats & Weapon Attack)**
- Physical: `BaseMax = ceil((WeaponMult × MainStat + SecondaryStat) / 100 × TotalWATK)` *(Claw / Thief Dagger `3.6` with LUK main & STR+DEX secondary; Bow `3.4`, Crossbow/Gun `3.6` with DEX main; 1H `4.2`, 2H `4.6`, Knuckle `4.8`, Spear/Polearm `5.0` with STR main)*.
- Each line rolls `r` between `BaseMin` (scaled by mastery) and `BaseMax`. *(Magicians use the server's INT/MATK base formula instead.)*

**2. Skill %, Level, Defense, Crit & Pre-Server Multipliers (per line)**
- `b = r × LevelPenalty × ElementCharge - EffectiveDEF × rand(0.5..0.6)` *(where `LevelPenalty` loses 1% per mob level above yours, and `EffectiveDEF = MobDEF × (1 - IED)`)*.
- Physical line: `Line = (b × (Skill% / 100) × ComboOrbs + CritBonus) × PostMult`
  - Physical crits are **additive** (`+ (CritDmg% - 100)/100 × trunc(b)`, not multiplied by Skill% or ComboOrbs); magic crits multiply the whole line (`× (1 + CritBonus)`).
  - `PostMult` covers whole-line multipliers (e.g. Berserk); Shadow Partner scales clone lines by its ratio.

**3. Server Multiplicative Layer (Final Damage, Boss/Normal & Buff Riders)**
- `FinalLine = Line × (1 + GlobalFD%/100) × (1 + TargetDmg%/100) × HyperReinforce × Hyper3Buff × ClassAndDebuffRiders`
  - `GlobalFD%`: additive pool (Hyper II FD passives + Hyper Stat FD).
  - `TargetDmg%`: uses **Boss Damage %** on bosses OR **Normal Monster Damage %** on non-bosses (never both), multiplying separately from Global FD.
  - **Hyper I Reinforce**, **Hyper III +10% FD buff**, and class/party riders (e.g., Holy Shield, Final Cut, Mortal Blow, True Sight, Ancient Curse) each multiply separately on top.

---

Q: How ​⁠⁠⁠⁠⁠‍⁠‍​​​‌‌‍⁠‌​⁠​does mastery % work, my shadower's mastery should be base 20% + passive 50% = 70%, but the minimum value of my damage range isn't exactly 70% of the maximum range

A: Three things cause `Min / Max` not to equal `70%`:
1. **Base mastery is 10%, not 20%:** the formula is `Mastery% = 10 + 5 × masteryNode`. For Shadower, max Lv 20 **Dagger Mastery** has `masteryNode = 8`, which gives **50% mastery** (`10 + 5 × 8`), not 70%.
2. **The `× 0.9` factor:** effective mastery is `f = Mastery% × 0.9` (so `50%` mastery gives `f = 0.45`, and even `70%` mastery would give `f = 0.63`).
3. **Secondary stats aren't reduced by `f`:**
   - `Max = trunc((3.6 × LUK + STR + DEX) × WATK / 100)`
   - `Min = trunc((3.6 × LUK × f + STR + DEX) × WATK / 100)`
   Because `STR + DEX` stays unscaled, your displayed `Min / Max` sits slightly above `45%`.

---

Q: For ​⁠⁠⁠⁠⁠‍⁠‍​​​‌‌‍⁠‌​⁠​skills that add stat like Maple Warrior and Monkey Warrior, do they add stats added by my equipment, or it only adds the base stat of my character?

A: They ​⁠⁠⁠⁠⁠‍⁠‍​​​‌‌‍⁠‌​⁠​only scale off your base stats (the AP invested into STR/DEX/INT/LUK), not stats added by equipment.

---

Q: What's ​⁠⁠⁠⁠⁠‍⁠‍​​​‌‌‍⁠‌​⁠​the relationship between Empress's Prayer, Echo of Hero and Call of the Wild (or similar skills)? Is it true that only 1 can exist at 1 time?

A: • **Echo of Hero** (all job variants) and **Call of the Wild** share the same buff slot, so only **one** applies at a time — **strongest wins** (a weaker Echo won't overwrite a stronger Call of the Wild; the weaker one stays queued and activates if the stronger one ends).
• **Empress's Prayer** (Dawn Warrior's map-wide buff) uses a **separate** buff slot and **stacks** with Echo of Hero / Call of the Wild.

---

Q: So we can say as an Ironman, we have the following scaling buff:
1. Call of the Wild + Empress's Prayer, with a total of 14% Watt buff
2. Monkey Warrior with 25% all stat increase

Confirm me again if my understanding is correct: 
(1) scales with all the weapon attack you have, regardless of skills, passives, equipment or gear set bonus
(2) only increase stat from your base value. Therefore, any stats from passives, skills, equipment or gear set bonus does not benefit from the % increase from Monkey Warrior

A: Almost — small nuance on **(1)** and exact on **(2)**:
- **(1) Call of the Wild (+10%) + Empress's Prayer (+4%):**
  • **Empress's Prayer (+4%)** applies first on your **gear, gear set bonuses, passives, Hyper/Legion/Link/Guild ATT** (before active ATT buffs like potions/Rage).
  • **Call of the Wild (+10%)** applies *after* Empress's Prayer and active ATT buffs — so it scales with gear, set bonuses, passives, Empress's Prayer's bonus (slightly multiplicative), and active ATT buffs. Only **Blessing of the Fairy** and **projectile ATT** (stars/arrows/bullets) are added after it.
  • *(Ironman note: Empress's Prayer only applies to an Ironman if the Dawn Warrior is in your party.)*
- **(2) Monkey Warrior (+25% at Lv. 50):** **Correct** — it scales strictly off your **base AP stats** only; stats from gear, set bonuses, passives, and buffs are not multiplied by it.

Note from author: the line about "Ironman note" is in fact incorrect. Ironman player receieves buff from Empress' Prayer regardless of job.

---

Q: Follow up to the previous question:
My base stat is all 4 except my main stat Luk. I have my full `@buffme` effect. My stat is:
Str: `3982 (4+3978)`
Luk: `8817 (1473+7344)`

Now I right click my Monkey warrior skill. My new stat is:
Str: `3870 (4+3866)`
Luk: `8288 (1473+6815)`

If you are correct about Monkey warrior, only my base Str (4) is used to buff with 25%, but the number is wrong. Same as Luk amount as 25% of 1473 does not add up to the difference.

Is there any other stats that is used to calculate bonus from Monkey Warrior?

A: Great catch — thank you for testing and sharing exact numbers!
- **Server-side:** Monkey Warrior (`+25%`) multiplies **base AP stats only** (`4 × 25% = +1` STR, `1473 × 25% = +368` LUK).
- **Why your stat window dropped by `-112` STR and `-529` LUK:** Certain non-equip stat bonuses — **gear set bonuses, Hyper Stats/passives, Legion blocks, Link Skills, Guild Skills, Citizenship, Princess No Effect, Couple buffs, and the weekday Badge bonus** — are folded into the base-stat field sent to the game. The game strips extra equip slots before applying Monkey Warrior's `25%`, but those folded non-equip bonuses stay in that field, so your stat window adds `25%` of **(base AP + those folded bonuses)** (`448 × 25% = 112` STR; `2116 × 25% = 529` LUK).
- Regular worn gear, class passives, and active stat buffs (like Monkey Magic) are still excluded.

--- 

Q: So ​⁠⁠⁠⁠⁠‍⁠‍​​​‌‌‍⁠‌​⁠​let's say I want to find out the impact of main attribute (e.g. Luk) and weapon attack on my damage from my gear only, as an Ironman player. Every single point of attribute is a flat increase, while weapon attack is multiplied by skills like Call of the Wild?

A: Yes — for individual worn equipment pieces:
- **Gear stat (e.g. LUK on an equip):** flat addition (not multiplied by Monkey Warrior). *(Only completed gear **set bonuses** sit in the folded stat-window field.)*
- **Gear Weapon ATT:** multiplied by **Empress's Prayer (+4%)** and **Call of the Wild (+10%)** (~**×1.144** combined).
- In the damage formula both total stat and total WATK scale damage linearly (`stat × WATK`), so `+1%` total stat equals `+1%` total WATK — gear WATK simply gets multiplied further by those `% WATK` buffs.

---

Here is the in-game Character Info **Power** formula:
- **Formula:** `Power = 25 × Attack + 5 × Primary Stat + Secondary Stat`
- **Attack:** total WATK for physical classes, or equipped + set + buff + Blessing MATK for magic classes (INT isn't double-counted inside MATK).
- **Stats by class family:** Warriors/Brawlers (`STR / DEX`), Archers/Gunslingers/Mechanics (`DEX / STR`), Thieves/Phantoms/Xenon (`LUK / DEX`), Mages (`INT / LUK`). Off-hand Shields and Kataras are excluded from the Power display (actual combat damage is unaffected).