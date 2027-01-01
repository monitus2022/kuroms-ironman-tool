import { describe, expect, it } from 'vitest';
import {
  calculateDpm,
  calculateMultipliers,
  castsPerMinuteFromMeter,
  estimateOverkillAdjustedDpm,
  HYPER2_BOSS_DAMAGE_MAX,
  isGlobalFinalDamageSkill,
  KUROS_BLESSING_BOSS_DAMAGE,
  linearLevelPercent,
  mtSignatureTargets,
  SOUL_SPLITTER_BOSS_DAMAGE,
} from './calculator';
import {
  calculateFarming,
  calculateFarmingFromKpm,
  estimateHours,
  estimateKillTimeSeconds,
} from './farming';
import {
  calculateDamageRange,
  calculateMagicianSpellPower,
  calculatePower,
  effectiveCritMultiplier,
} from './formula';
import { isHyperSkillEtc, parseMobsCsv } from './mobs';
import { simulateDpm } from './simulation';
import type { DamageBonuses, SkillSet, Stats } from './types';
import {
  allowsPowerOffHandExclusions,
  getClassDef,
  getWeaponWithMultiplier,
} from '../data/classes';
import { MOBS } from '../data/mobs';

const thiefStats: Stats = { str: 3982, dex: 4781, int: 0, luk: 8817 };
const thief = getClassDef('thief');
const thiefDagger = getWeaponWithMultiplier('thief', 'thief-dagger');

function makeBonuses(overrides: Partial<DamageBonuses> = {}): DamageBonuses {
  return {
    hyper1MtReinforceLevel: 0,
    hyper1StReinforceLevel: 0,
    hyper1SpreadLevel: 0,
    hyper2FinalDamageLevel: 0,
    hyper2BossDamageLevel: 0,
    hyper3ExtraLinesLevel: 10,
    hyper3FinalDamageLevel: 0,
    hyperStatFinalDamageLevel: 0,
    hyperStatNormalDamageLevel: 0,
    hyperStatBossDamageLevel: 0,
    legionWildHunterFinalDamageLevel: 0,
    guildFinalDamage: 0,
    guildNormalDamage: 0,
    guildBossDamage: 0,
    hasSoulSplitter: false,
    gearFinalDamage: [],
    gearNormalDamage: [],
    gearBossDamage: [],
    skillMultipliers: [],
    ...overrides,
  };
}

describe('damage formula', () => {
  it('calculates range and effective mastery', () => {
    const result = calculateDamageRange(thiefStats, thief, thiefDagger.multiplier, 6586, 50);
    expect(result.min).toBe(1_517_845);
    // Docs simulation displays 2,667,607; truncation gives 2,667,606.
    expect(Math.abs(result.max - 2_667_607)).toBeLessThanOrEqual(1);
    expect(result.effectiveMasteryPercent).toBe(45);
    expect(result.avg).toBe((result.min + result.max) / 2);
  });

  it('calculates Magician Spell Power with the 10,000 INT breakpoint', () => {
    expect(calculateMagicianSpellPower(5000, 500)).toBe(7500);
    expect(calculateMagicianSpellPower(10000, 0)).toBe(10000);
    expect(calculateMagicianSpellPower(10001, 0)).toBe(10002);
    expect(calculateMagicianSpellPower(10050, 686.4)).toBeCloseTo(13532, 6);
    expect(calculateMagicianSpellPower(2130, 1441)).toBe(9335);
  });

  it('calculates Power with off-hand exclusions', () => {
    const power = calculatePower(thiefStats, thief, 6586, 160, 159, 149);
    expect(power).toBe(208_572);
  });

  it('clamps Power at zero when exclusions exceed entered values', () => {
    const power = calculatePower(
      { str: 0, dex: 20, int: 0, luk: 100 },
      thief,
      100,
      100,
      100,
      20,
    );
    expect(power).toBe(0);
  });

  it('lists only the available KuroMS Bowman weapons', () => {
    expect(getClassDef('bowman').weapons.map((weapon) => weapon.name)).toEqual([
      'Bow',
      'Crossbow',
    ]);
    expect(
      getWeaponWithMultiplier('bowman', 'bowman-ancient-bow').id,
    ).toBe('bowman-bow');
  });

  it('allows off-hand exclusion inputs only for supported class/weapon pairs', () => {
    expect(allowsPowerOffHandExclusions('thief', 'thief-dagger')).toBe(true);
    expect(allowsPowerOffHandExclusions('thief', 'thief-claw')).toBe(false);
    expect(allowsPowerOffHandExclusions('thief', 'thief-cane')).toBe(false);

    expect(allowsPowerOffHandExclusions('warrior', 'warrior-1h-sword')).toBe(true);
    expect(allowsPowerOffHandExclusions('warrior', 'warrior-1h-axe')).toBe(true);
    expect(allowsPowerOffHandExclusions('warrior', 'warrior-1h-blunt')).toBe(true);
    expect(allowsPowerOffHandExclusions('warrior', 'warrior-dagger')).toBe(true);
    expect(allowsPowerOffHandExclusions('warrior', 'warrior-2h-sword')).toBe(false);
    expect(allowsPowerOffHandExclusions('warrior', 'warrior-spear')).toBe(false);
    expect(allowsPowerOffHandExclusions('warrior', 'warrior-polearm')).toBe(false);
    expect(allowsPowerOffHandExclusions('bowman', 'bowman-bow')).toBe(false);
    expect(allowsPowerOffHandExclusions('pirateMelee', 'pirate-knuckle')).toBe(false);
    expect(allowsPowerOffHandExclusions('pirateRanged', 'pirate-gun')).toBe(false);
  });

  it('calculates effective crit multiplier', () => {
    expect(effectiveCritMultiplier(95, 85)).toBeCloseTo(1.8075, 6);
    expect(effectiveCritMultiplier(0, 85)).toBe(1);
  });

  it('calculates the simulation multipliers', () => {
    const bonuses = makeBonuses({
      hyper2FinalDamageLevel: 10,
      hyperStatFinalDamageLevel: 10,
      gearFinalDamage: [
        { id: '3', name: 'Hyperburn title', value: 20 },
        { id: '4', name: 'Gear', value: 2 },
      ],
      hyper1MtReinforceLevel: 10,
      hyper3FinalDamageLevel: 10,
      hyperStatNormalDamageLevel: 1,
      guildNormalDamage: 12,
      skillMultipliers: [
        { id: 'a', name: 'Combat Orders', value: 5 },
        { id: 'b', name: 'Holy Shield', value: 2 },
        { id: 'c', name: 'Dagger Mastery', value: 9 },
      ],
    });
    const m = calculateMultipliers(bonuses, 'farming', 95, 85);
    expect(m.fd).toBeCloseTo(1.57, 6);
    expect(m.target).toBeCloseTo(1.13, 6);
    expect(m.hyper3Fd).toBeCloseTo(1.1, 6);
    expect(m.hyper1Reinforce).toBeCloseTo(1.2, 6);
    expect(m.skillMultipliers).toBeCloseTo(1.1118, 6);
  });

  it('routes recognized global FD skill rows into the additive FD pool', () => {
    expect(isGlobalFinalDamageSkill('Combat Orders')).toBe(true);
    expect(isGlobalFinalDamageSkill('Soul Link')).toBe(true);
    expect(isGlobalFinalDamageSkill('Class Final Damage')).toBe(true);
    expect(isGlobalFinalDamageSkill('Soul Link Final Damage')).toBe(true);
    expect(isGlobalFinalDamageSkill('Hyper 3 Final Damage')).toBe(false);
    expect(isGlobalFinalDamageSkill('Holy Shield')).toBe(false);
    expect(isGlobalFinalDamageSkill('Shadow Partner')).toBe(false);

    const bonuses = makeBonuses({
      skillMultipliers: [
        { id: 'co', name: 'Combat Orders', value: 5 },
        { id: 'soul', name: 'Soul Link', value: 10 },
        { id: 'holy', name: 'Holy Shield', value: 2 },
        { id: 'clone', name: 'Shadow Partner', value: 50 },
        {
          id: 'boss-fd',
          name: 'Class Final Damage',
          value: 8,
          bossOnly: true,
        },
      ],
    });
    const farming = calculateMultipliers(bonuses, 'farming', 0, 0);
    const boss = calculateMultipliers(bonuses, 'boss', 0, 0);
    expect(farming.fd).toBeCloseTo(1.15, 6);
    expect(farming.skillMultipliers).toBeCloseTo(1.53, 6);
    expect(boss.fd).toBeCloseTo(1.23, 6);
    expect(boss.skillMultipliers).toBeCloseTo(1.53, 6);

  });

  it('adds Wild Hunter Legion Final Damage to the main FD pool', () => {
    const base = calculateMultipliers(makeBonuses(), 'farming', 0, 0);
    const withLegion = calculateMultipliers(
      makeBonuses({
        legionWildHunterFinalDamageLevel: 5,
        hyper2FinalDamageLevel: 10,
        hyperStatFinalDamageLevel: 10,
        hyper3FinalDamageLevel: 10,
      }),
      'farming',
      0,
      0,
    );
    expect(base.fd).toBe(1);
    expect(withLegion.fd).toBeCloseTo(1.35, 6);
    expect(withLegion.hyper3Fd).toBeCloseTo(1.1, 6);
  });

  it('scales Wild Hunter Legion Final Damage linearly to Lv 5 and clamps bounds', () => {
    const atLevel = (level: number) =>
      calculateMultipliers(
        makeBonuses({ legionWildHunterFinalDamageLevel: level }),
        'farming',
        0,
        0,
      ).fd;
    expect(atLevel(0)).toBe(1);
    expect(atLevel(1)).toBeCloseTo(1.01, 6);
    expect(atLevel(3)).toBeCloseTo(1.03, 6);
    expect(atLevel(5)).toBeCloseTo(1.05, 6);
    expect(atLevel(99)).toBeCloseTo(1.05, 6);
    expect(atLevel(-1)).toBe(1);
  });

  it('applies Hyper 1 MT/ST Reinforce by mode and Spread to MT targets', () => {
    expect(mtSignatureTargets(0)).toBe(6);
    expect(mtSignatureTargets(1)).toBe(7);
    expect(mtSignatureTargets(2)).toBe(8);
    expect(mtSignatureTargets(5)).toBe(8);

    const bonuses = makeBonuses({
      hyper1MtReinforceLevel: 5,
      hyper1StReinforceLevel: 10,
      hyper1SpreadLevel: 2,
    });
    const farming = calculateMultipliers(bonuses, 'farming', 0, 0);
    const boss = calculateMultipliers(bonuses, 'boss', 0, 0);
    expect(farming.hyper1Reinforce).toBeCloseTo(1.1, 6);
    expect(boss.hyper1Reinforce).toBeCloseTo(1.2, 6);
    expect(farming.signatureTargets).toBe(8);
  });

  it('adds Hyper 2 Bossrush only in boss mode', () => {
    const bonuses = makeBonuses({
      hyper2BossDamageLevel: 10,
      hyperStatBossDamageLevel: 10,
      guildBossDamage: 2,
    });
    expect(linearLevelPercent(10, HYPER2_BOSS_DAMAGE_MAX)).toBe(20);
    expect(linearLevelPercent(10, 10)).toBe(10);

    const boss = calculateMultipliers(bonuses, 'boss', 0, 0);
    const farming = calculateMultipliers(bonuses, 'farming', 0, 0);
    expect(boss.target).toBeCloseTo(
      1 + (20 + 10 + 2 + KUROS_BLESSING_BOSS_DAMAGE) / 100,
      6,
    );
    expect(farming.target).toBe(1);
  });

  it('always adds the +5% Kuro\'s Blessing passive to Boss Damage only', () => {
    expect(KUROS_BLESSING_BOSS_DAMAGE).toBe(5);

    const boss = calculateMultipliers(makeBonuses(), 'boss', 0, 0);
    const farming = calculateMultipliers(makeBonuses(), 'farming', 0, 0);
    expect(boss.target).toBeCloseTo(1.05, 6);
    expect(farming.target).toBe(1);
  });

  it('adds the +10% Soul Splitter buff to Boss Damage only when checked', () => {
    expect(SOUL_SPLITTER_BOSS_DAMAGE).toBe(10);

    const enabled = calculateMultipliers(
      makeBonuses({ hasSoulSplitter: true }),
      'boss',
      0,
      0,
    );
    const disabled = calculateMultipliers(
      makeBonuses({ hasSoulSplitter: false }),
      'boss',
      0,
      0,
    );
    const farming = calculateMultipliers(
      makeBonuses({ hasSoulSplitter: true }),
      'farming',
      0,
      0,
    );
    expect(enabled.target).toBeCloseTo(1 + (5 + 10) / 100, 6);
    expect(disabled.target).toBeCloseTo(1.05, 6);
    expect(farming.target).toBe(1);
  });

  it('uses Normal Damage in farming and Boss Damage in boss mode', () => {
    const bonuses = makeBonuses({
      guildNormalDamage: 12,
      guildBossDamage: 4,
      gearNormalDamage: [{ id: 'nd', name: 'Gear ND', value: 8 }],
      gearBossDamage: [{ id: 'bd', name: 'Gear BD', value: 6 }],
    });
    const farming = calculateMultipliers(bonuses, 'farming', 0, 0);
    const boss = calculateMultipliers(bonuses, 'boss', 0, 0);
    expect(farming.target).toBeCloseTo(1.2, 6);
    expect(boss.target).toBeCloseTo(
      1 + (4 + 6 + KUROS_BLESSING_BOSS_DAMAGE) / 100,
      6,
    );
  });

  it('scales level-based hyper bonuses linearly and allows level 0', () => {
    expect(linearLevelPercent(10, 20)).toBe(20);
    expect(linearLevelPercent(5, 20)).toBe(10);
    expect(linearLevelPercent(0, 20)).toBe(0);
    expect(linearLevelPercent(1, 10)).toBe(1);

    const bonuses = makeBonuses({
      hyperStatFinalDamageLevel: 5,
      hyper3FinalDamageLevel: 5,
    });
    const m = calculateMultipliers(bonuses, 'farming', 0, 0);
    expect(m.fd).toBeCloseTo(1.05, 6);
    expect(m.hyper1Reinforce).toBe(1);
    expect(m.hyper3Fd).toBeCloseTo(1.05, 6);
    expect(m.target).toBe(1);
    expect(m.signatureTargets).toBe(6);
  });
});

describe('DPM calculator', () => {
  const emptyBonuses = makeBonuses();
  const skills: SkillSet = {
    signature: {
      id: 'sig',
      name: 'MT',
      damagePercent: 100,
      hits: 1,
      targets: 8,
      castsPerMinute: 60,
    },
    fma: {
      id: 'fma',
      name: 'FMA',
      damagePercent: 100,
      hits: 1,
      targets: 15,
      castsPerMinute: 60,
    },
    extras: [],
    signatureCastMode: 'manual',
    meterSignatureCasts: '',
    meterFmaCasts: '',
  };

  it('applies the 20% extra line to non-FMA skills and base 6 MT targets', () => {
    const m = calculateMultipliers(emptyBonuses, 'farming', 0, 0);
    const farming = calculateDpm(1000, skills, m, 'farming');
    expect(farming.rows[0].damagePerCast).toBe(6000);
    expect(farming.rows[0].dpm).toBe(360_000);
    expect(farming.rows[1].dpm).toBe(900_000);
    expect(farming.extraLineDpm).toBe(72_000);
    expect(farming.totalDpm).toBe(1_332_000);

    const spread = calculateMultipliers(
      makeBonuses({ hyper1SpreadLevel: 2 }),
      'farming',
      0,
      0,
    );
    const spreadFarming = calculateDpm(1000, skills, spread, 'farming');
    expect(spreadFarming.rows[0].damagePerCast).toBe(8000);
  });

  it('scales the Hyper 3 extra line with its level', () => {
    const half = calculateMultipliers(
      makeBonuses({ hyper3ExtraLinesLevel: 5 }),
      'farming',
      0,
      0,
    );
    expect(half.hyper3ExtraLineRate).toBeCloseTo(0.1, 6);
    const halfDpm = calculateDpm(1000, skills, half, 'farming');
    expect(halfDpm.extraLineDpm).toBeCloseTo(36_000, 6);
    expect(halfDpm.totalDpm).toBe(360_000 + 900_000 + 36_000);

    const off = calculateMultipliers(
      makeBonuses({ hyper3ExtraLinesLevel: 0 }),
      'farming',
      0,
      0,
    );
    expect(off.hyper3ExtraLineRate).toBe(0);
    const offDpm = calculateDpm(1000, skills, off, 'farming');
    expect(offDpm.extraLineDpm).toBe(0);
    expect(offDpm.totalDpm).toBe(360_000 + 900_000);
  });

  it('estimates overkill-adjusted DPM with a single damage chunk per cast', () => {
    const bonuses = makeBonuses({ hyper3ExtraLinesLevel: 0 });
    const m = calculateMultipliers(bonuses, 'farming', 0, 0);
    const result = calculateDpm(1000, skills, m, 'farming');
    const estimate = estimateOverkillAdjustedDpm(result, m, 7500);

    // Both skills cast 1000 damage per target; 8 casts are needed to kill 7500 HP.
    expect(estimate.rows[0].efficiency).toBeCloseTo(7500 / 8000, 6);
    expect(estimate.rows[1].efficiency).toBeCloseTo(7500 / 8000, 6);
    expect(estimate.efficiency).toBeCloseTo(7500 / 8000, 6);
    expect(estimate.adjustedDpm).toBeCloseTo(result.totalDpm * (7500 / 8000), 6);
  });

  it('simulates the full cast rotation instead of per-skill independent kills', () => {
    const m = calculateMultipliers(emptyBonuses, 'farming', 0, 0);
    const result = calculateDpm(1000, skills, m, 'farming');
    const estimate = estimateOverkillAdjustedDpm(result, m, 7500);

    // Signature casts 1200 per target (with 20% extra line), FMA casts 1000.
    // Alternating them means a killing cast can overkill a low-HP mob.
    expect(result.totalDpm).toBe(1_332_000);
    expect(estimate.rows[0].fullDpm).toBe(432_000);
    expect(estimate.rows[1].fullDpm).toBe(900_000);
    expect(estimate.rows[0].efficiency).toBeCloseTo(0.9643229167, 6);
    expect(estimate.rows[1].efficiency).toBeCloseTo(0.9857291667, 6);
    expect(estimate.adjustedDpm).toBeCloseTo(1_303_743.75, 2);
    expect(estimate.efficiency).toBeCloseTo(1_303_743.75 / 1_332_000, 6);
  });

  it('wastes excess damage on every cast when mob HP is below one cast', () => {
    const m = calculateMultipliers(emptyBonuses, 'farming', 0, 0);
    const result = calculateDpm(1000, skills, m, 'farming');
    const estimate = estimateOverkillAdjustedDpm(result, m, 500);

    expect(estimate.rows[0].efficiency).toBeCloseTo(500 / 1200, 6);
    expect(estimate.rows[1].efficiency).toBeCloseTo(0.5, 6);
    expect(estimate.adjustedDpm).toBeCloseTo(630_000, 2);
    expect(estimate.efficiency).toBeCloseTo(630_000 / 1_332_000, 6);
  });

  it('fast-forwards very high mob HP cycles without hanging', () => {
    const m = calculateMultipliers(emptyBonuses, 'farming', 0, 0);
    const result = calculateDpm(1000, skills, m, 'farming');
    const estimate = estimateOverkillAdjustedDpm(result, m, 1_000_000_000_000);

    expect(estimate.efficiency).toBeGreaterThan(0.99);
    expect(estimate.adjustedDpm).toBeLessThanOrEqual(result.totalDpm);
  });

  it('keeps overkill adjustment unchanged for invalid mob HP', () => {
    const bonuses = makeBonuses({ hyper3ExtraLinesLevel: 0 });
    const m = calculateMultipliers(bonuses, 'farming', 0, 0);
    const result = calculateDpm(1000, skills, m, 'farming');
    const estimate = estimateOverkillAdjustedDpm(result, m, 0);
    expect(estimate.adjustedDpm).toBe(result.totalDpm);
    expect(estimate.efficiency).toBe(1);
    expect(estimate.rows.every((row) => row.efficiency === 1)).toBe(true);
  });

  it('forces targets to 1 in boss mode and uses Boss Damage', () => {
    const bonuses = makeBonuses({
      gearBossDamage: [{ id: 'bd', name: 'Boss Damage', value: 10 }],
      gearNormalDamage: [{ id: 'nd', name: 'Normal Damage', value: 10 }],
    });
    const farming = calculateDpm(
      1000,
      skills,
      calculateMultipliers(bonuses, 'farming', 0, 0),
      'farming',
    );
    const boss = calculateDpm(
      1000,
      skills,
      calculateMultipliers(bonuses, 'boss', 0, 0),
      'boss',
    );
    expect(farming.rows[1].damagePerCast).toBe(15_000 * 1.1);
    expect(boss.rows[1].damagePerCast).toBe(
      1_000 * (1 + (10 + KUROS_BLESSING_BOSS_DAMAGE) / 100),
    );
  });

  it('applies custom skill multipliers independently and boss-only rows only in boss mode', () => {
    const bonuses = makeBonuses({
      skillMultipliers: [
        { id: 'clone', name: 'Shadow Partner', value: 50, bossOnly: false },
        { id: 'debuff', name: 'True Sight', value: 5, bossOnly: false },
        { id: 'st', name: 'ST-only skill', value: 20, bossOnly: true },
      ],
    });
    const farmingBreakdown = calculateMultipliers(bonuses, 'farming', 0, 0);
    const bossBreakdown = calculateMultipliers(bonuses, 'boss', 0, 0);
    expect(farmingBreakdown.skillMultipliers).toBeCloseTo(1.575, 6);
    expect(bossBreakdown.skillMultipliers).toBeCloseTo(1.575 * 1.2, 6);

    const baseFarming = calculateMultipliers(makeBonuses(), 'farming', 0, 0);
    const baseBoss = calculateMultipliers(makeBonuses(), 'boss', 0, 0);
    const farmingDpm = calculateDpm(1000, skills, farmingBreakdown, 'farming');
    const baseFarmingDpm = calculateDpm(1000, skills, baseFarming, 'farming');
    const bossDpm = calculateDpm(1000, skills, bossBreakdown, 'boss');
    const baseBossDpm = calculateDpm(1000, skills, baseBoss, 'boss');
    expect(farmingDpm.totalDpm / baseFarmingDpm.totalDpm).toBeCloseTo(1.575, 6);
    expect(bossDpm.totalDpm / baseBossDpm.totalDpm).toBeCloseTo(1.575 * 1.2, 6);
    expect(
      farmingDpm.rows[0].damagePerCast /
        baseFarmingDpm.rows[0].damagePerCast,
    ).toBeCloseTo(1.575, 6);
  });

  it('FMA does not receive hyper 3 FD, hyper 1 Reinforce, or the extra line', () => {
    const bonuses = makeBonuses({
      hyper2FinalDamageLevel: 10,
      hyperStatFinalDamageLevel: 10,
      gearFinalDamage: [{ id: 'fd', name: 'FD', value: 20 }],
      hyper1MtReinforceLevel: 10,
      hyper3FinalDamageLevel: 10,
    });
    const m = calculateMultipliers(bonuses, 'farming', 0, 0);
    const result = calculateDpm(1000, skills, m, 'farming');
    expect(result.rows[0].multiplier).toBeCloseTo(1.5 * 1.1 * 1.2, 6);
    expect(result.rows[1].multiplier).toBeCloseTo(1.5, 6);
  });

  it('derives signature casts per minute from damage meter counts', () => {
    expect(castsPerMinuteFromMeter(300, 100)).toBeCloseTo(18, 6);
    expect(castsPerMinuteFromMeter(0, 100)).toBe(0);
    expect(castsPerMinuteFromMeter(300, 0)).toBe(0);
    expect(castsPerMinuteFromMeter(300, '')).toBe(0);

    const manual: SkillSet = {
      ...skills,
      signature: { ...skills.signature, castsPerMinute: 12 },
    };
    const meter: SkillSet = {
      ...skills,
      signatureCastMode: 'meter',
      meterSignatureCasts: 200,
      meterFmaCasts: 100,
    };
    const m = calculateMultipliers(emptyBonuses, 'farming', 0, 0);
    const manualDpm = calculateDpm(1000, manual, m, 'farming');
    const meterDpm = calculateDpm(1000, meter, m, 'farming');
    expect(meterDpm.rows[0].castsPerMinute).toBeCloseTo(12, 6);
    expect(meterDpm.totalDpm).toBeCloseTo(manualDpm.totalDpm, 6);
  });
});

describe('farming calculations', () => {
  it('derives EXP, PP, and ETC rates from mob HP', () => {
    const result = calculateFarming(4_500_000_000, 4_500_000_000, 1, 1, 1, [
      { etcName: 'ETC', dropRate: 0.1 },
    ]);
    expect(result.kpm).toBe(1);
    expect(result.killsPerHour).toBe(60);
    expect(result.expPerKill).toBe(300_000_000);
    expect(result.expPerHour).toBe(18_000_000_000);
    expect(result.ppPerKill).toBe(45);
    expect(result.ppPerHour).toBe(2_700);
    expect(result.etcPerHour[0].perHour).toBe(6);
  });

  it('multiplies Hyper 1/2/3 ETC drops by job variants', () => {
    expect(isHyperSkillEtc('Hyper 1')).toBe(true);
    expect(isHyperSkillEtc('Hyper 2')).toBe(true);
    expect(isHyperSkillEtc('Hyper 3')).toBe(true);
    expect(isHyperSkillEtc('Hyper 4')).toBe(false);
    expect(isHyperSkillEtc('ETC')).toBe(false);

    const result = calculateFarming(
      4_500_000_000,
      4_500_000_000,
      1,
      1,
      1,
      [
        { etcName: 'Hyper 1', dropRate: 0.05 },
        { etcName: 'Hyper 2', dropRate: 0.05 },
        { etcName: 'Other ETC', dropRate: 0.1 },
      ],
      { hyperEtcJobCount: 30 },
    );
    expect(result.etcPerHour[0]).toMatchObject({
      etcName: 'Hyper 1',
      jobVariants: 30,
      effectiveDropRate: 1.5,
      perHour: 90,
    });
    expect(result.etcPerHour[1]).toMatchObject({
      jobVariants: 30,
      effectiveDropRate: 1.5,
      perHour: 90,
    });
    expect(result.etcPerHour[2]).toMatchObject({
      jobVariants: 1,
      effectiveDropRate: 0.1,
      perHour: 6,
    });

    const defaultCount = calculateFarming(
      4_500_000_000,
      4_500_000_000,
      1,
      1,
      1,
      [{ etcName: 'Hyper 1', dropRate: 0.05 }],
    );
    expect(defaultCount.etcPerHour[0]).toMatchObject({
      jobVariants: 1,
      effectiveDropRate: 0.05,
      perHour: 3,
    });
  });

  it('soft-caps kills per minute at 999', () => {
    const result = calculateFarming(1_000_000, 100, 2, 2, 2, [
      { etcName: 'ETC', dropRate: 0.1 },
    ]);
    const cappedKillsPerHour = 999 * 60;
    expect(result.kpm).toBe(999);
    expect(result.killsPerHour).toBe(cappedKillsPerHour);
    expect(result.expPerHour).toBeCloseTo(cappedKillsPerHour * (100 / 15) * 2, 6);
    expect(result.ppPerHour).toBeCloseTo(cappedKillsPerHour * (100 / 1e8) * 2, 6);
    expect(result.etcPerHour[0].perHour).toBeCloseTo(cappedKillsPerHour * 0.1 * 2, 6);
  });

  it('calculates farming yields directly from manual KPM', () => {
    const result = calculateFarmingFromKpm(
      100,
      1_500_000_000,
      2,
      3,
      4,
      [{ etcName: 'ETC', dropRate: 0.1 }],
    );
    expect(result.kpm).toBe(100);
    expect(result.killsPerHour).toBe(6_000);
    expect(result.expPerHour).toBeCloseTo(6_000 * 100_000_000 * 2, 6);
    expect(result.ppPerHour).toBeCloseTo(6_000 * 15 * 3, 6);
    expect(result.etcPerHour[0].perHour).toBeCloseTo(6_000 * 0.1 * 4, 6);
    expect(calculateFarmingFromKpm(0, 1_000, 1, 1, 1, []).kpm).toBe(0);
    expect(calculateFarmingFromKpm(-5, 1_000, 1, 1, 1, []).kpm).toBe(0);
    expect(calculateFarmingFromKpm(2000, 1_000, 1, 1, 1, []).kpm).toBe(999);
  });

  it('applies rate multipliers', () => {
    const result = calculateFarming(4_500_000_000, 4_500_000_000, 2, 3, 4, [
      { etcName: 'ETC', dropRate: 0.1 },
    ]);
    expect(result.expPerHour).toBe(36_000_000_000);
    expect(result.ppPerHour).toBe(8_100);
    expect(result.etcPerHour[0].perHour).toBe(24);
  });

  it('suppresses PP for Lionheart Castle mobs', () => {
    const result = calculateFarming(
      4_500_000_000,
      4_500_000_000,
      1,
      1,
      1,
      [{ etcName: 'ETC', dropRate: 0.1 }],
      { noPp: true },
    );
    expect(result.ppPerKill).toBe(0);
    expect(result.ppPerHour).toBe(0);
    expect(result.expPerHour).toBe(18_000_000_000);
  });

  it('estimates target hours and boss kill time', () => {
    expect(estimateHours(1000, 100)).toBe(10);
    expect(estimateHours(1000, 0)).toBeNull();
    expect(estimateKillTimeSeconds(1000, 6000)).toBe(10);
  });
});

describe('DPM simulation', () => {
  const emptyBonuses = makeBonuses();
  const simSkills: SkillSet = {
    signature: {
      id: 'sig',
      name: 'MT',
      damagePercent: 100,
      hits: 1,
      targets: 8,
      castsPerMinute: 60,
    },
    fma: {
      id: 'fma',
      name: 'FMA',
      damagePercent: 100,
      hits: 1,
      targets: 15,
      castsPerMinute: 60,
    },
    extras: [],
    signatureCastMode: 'manual',
    meterSignatureCasts: '',
    meterFmaCasts: '',
  };

  it('simulates a distribution around the expected total DPM', () => {
    const range = { min: 1000, max: 2000 };
    const breakdown = calculateMultipliers(emptyBonuses, 'farming', 50, 100);
    const expected = calculateDpm(
      (range.min + range.max) / 2,
      simSkills,
      breakdown,
      'farming',
    ).totalDpm;
    const sim = simulateDpm(range, simSkills, breakdown, 'farming', {
      critRate: 50,
      critDamage: 100,
      trials: 1000,
      seed: 42,
    });

    expect(sim.trials).toBe(1000);
    expect(sim.expectedDpm).toBeCloseTo(expected, 6);
    expect(Math.abs(sim.mean - expected) / expected).toBeLessThan(0.05);
    expect(sim.min).toBeLessThan(sim.max);
    expect(sim.p5).toBeLessThanOrEqual(sim.p25);
    expect(sim.p25).toBeLessThanOrEqual(sim.p50);
    expect(sim.p50).toBeLessThanOrEqual(sim.p75);
    expect(sim.p75).toBeLessThanOrEqual(sim.p95);
    expect(sim.bins.reduce((sum, bin) => sum + bin.count, 0)).toBe(1000);
  });

  it('uses the configured Hyper 3 Extra Lines level in simulation', () => {
    const range = { min: 1000, max: 2000 };
    const breakdown = calculateMultipliers(
      makeBonuses({ hyper3ExtraLinesLevel: 5 }),
      'farming',
      0,
      0,
    );
    const expected = calculateDpm(1500, simSkills, breakdown, 'farming').totalDpm;
    const sim = simulateDpm(range, simSkills, breakdown, 'farming', {
      critRate: 0,
      critDamage: 0,
      trials: 500,
      seed: 3,
    });

    expect(sim.expectedDpm).toBeCloseTo(expected, 6);
  });

  it('uses meter-derived signature casts in simulation', () => {
    const range = { min: 1000, max: 2000 };
    const breakdown = calculateMultipliers(emptyBonuses, 'farming', 0, 0);
    const meterSkills: SkillSet = {
      ...simSkills,
      signatureCastMode: 'meter',
      meterSignatureCasts: 150,
      meterFmaCasts: 100,
    };
    const expected = calculateDpm(1500, meterSkills, breakdown, 'farming').totalDpm;
    const sim = simulateDpm(range, meterSkills, breakdown, 'farming', {
      critRate: 0,
      critDamage: 0,
      trials: 300,
      seed: 5,
    });

    expect(sim.expectedDpm).toBeCloseTo(expected, 6);
    expect(sim.expectedDpm).toBeGreaterThan(
      calculateDpm(
        1500,
        { ...simSkills, signature: { ...simSkills.signature, castsPerMinute: 0 } },
        breakdown,
        'farming',
      ).totalDpm,
    );
  });

  it('applies crit chance and crit damage to simulated lines', () => {
    const range = { min: 1000, max: 2000 };
    const noCrit = calculateMultipliers(emptyBonuses, 'farming', 0, 100);
    const alwaysCrit = calculateMultipliers(emptyBonuses, 'farming', 100, 100);
    const noCritSim = simulateDpm(range, simSkills, noCrit, 'farming', {
      critRate: 0,
      critDamage: 100,
      trials: 400,
      seed: 7,
    });
    const critSim = simulateDpm(range, simSkills, alwaysCrit, 'farming', {
      critRate: 100,
      critDamage: 100,
      trials: 400,
      seed: 7,
    });

    expect(critSim.mean).toBeCloseTo(noCritSim.mean * 2, -1);
    expect(critSim.expectedDpm).toBeCloseTo(noCritSim.expectedDpm * 2, 6);
  });

  it('handles a zero-damage setup without producing NaNs', () => {
    const breakdown = calculateMultipliers(emptyBonuses, 'farming', 0, 0);
    const sim = simulateDpm({ min: 0, max: 0 }, simSkills, breakdown, 'farming', {
      critRate: 0,
      critDamage: 0,
      trials: 10,
      seed: 1,
    });

    expect(sim.mean).toBe(0);
    expect(sim.p50).toBe(0);
    expect(sim.bins).toHaveLength(1);
    expect(sim.bins[0].count).toBe(10);
  });
});

describe('mob CSV', () => {
  it('groups multiple drops under the same mob', () => {
    const mobs = parseMobsCsv(
      'Location, Mob_Name, HP, ETC_Name, Drop_Rate\nMap, Mob, 100, Drop A, 0.4\nMap, Mob, 100, Drop B, 0.05\n',
    );
    expect(mobs).toHaveLength(1);
    expect(mobs[0].drops).toHaveLength(2);
    expect(mobs[0].drops[1].etcName).toBe('Drop B');
  });

  it('loads the bundled mob data', () => {
    expect(MOBS.length).toBeGreaterThan(0);
    expect(MOBS.some((mob) => mob.drops.length > 1)).toBe(true);
  });
});
