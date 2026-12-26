import { describe, expect, it } from 'vitest';
import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import { createDefaultState } from '../state';
import { calculateDamageRange, toNum } from './formula';
import {
  allScsOutcomes,
  calculateProjectedScsRange,
  calculateScsOutcomeRangeGain,
} from './scs';
import {
  buildScsMinmaxRows,
  buildScsPolicyCandidates,
} from './scsAdvisor';
import { calculateScsProgressionMetrics } from './scsProgression';

function configureProgressionState() {
  const state = createDefaultState();
  state.character.stats = { str: 0, dex: 300, int: 0, luk: 1000 };
  state.character.weaponAttack = 100;
  state.character.masteryPercent = 50;
  state.character.critRate = 0;
  state.character.critDamage = 0;

  state.farming.dpmMode = 'calculate';
  state.farming.mobId = 'custom';
  state.farming.customMobName = 'Test Mob';
  state.farming.customMobHp = 1_000_000;
  state.farming.customEtcName = '';
  state.farming.customEtcRate = '';
  state.farming.skills.signature.damagePercent = 100;
  state.farming.skills.signature.hits = 1;
  state.farming.skills.signature.castsPerMinute = 60;
  state.farming.skills.signatureCastMode = 'manual';
  state.farming.skills.fma.damagePercent = '';
  state.farming.skills.fma.castsPerMinute = '';

  state.boss.dpmMode = 'calculate';
  state.boss.bossHp = 5_000_000_000;
  state.boss.skills.signature.damagePercent = 100;
  state.boss.skills.signature.hits = 1;
  state.boss.skills.signature.castsPerMinute = 60;
  state.boss.skills.signatureCastMode = 'manual';
  state.boss.skills.fma.damagePercent = '';
  state.boss.skills.fma.castsPerMinute = '';
  return state;
}

describe('SCS progression metrics', () => {
  it('computes range, farming, and boss improvements from expected scroll stats', () => {
    const state = configureProgressionState();
    const metrics = calculateScsProgressionMetrics(state, 18.5, 9.5, 10);
    expect(metrics.addedMainStat).toBeCloseTo(185, 6);
    expect(metrics.addedWeaponAttack).toBeCloseTo(9.5 * 10 * 1.144, 6);
    expect(metrics.nextRange.avg).toBeGreaterThan(metrics.currentRange.avg);
    expect(metrics.farmingCurrent).not.toBeNull();
    expect(metrics.farmingNext).not.toBeNull();
    expect(metrics.farmingNext!.dpm).toBeGreaterThan(metrics.farmingCurrent!.dpm);
    expect(metrics.farmingNext!.ppPerHour).toBeGreaterThanOrEqual(
      metrics.farmingCurrent!.ppPerHour,
    );
    expect(metrics.bossCurrent).not.toBeNull();
    expect(metrics.bossNext).not.toBeNull();
    expect(metrics.bossNext!.dpm).toBeGreaterThan(metrics.bossCurrent!.dpm);
    expect(metrics.bossNext!.killTimeSeconds!).toBeLessThan(
      metrics.bossCurrent!.killTimeSeconds!,
    );
    expect(metrics.farmingUnavailableReason).toBeNull();
    expect(metrics.bossUnavailableReason).toBeNull();
  });

  it('matches Advisor and Min-Max total range gains to projected progression range', () => {
    const state = configureProgressionState();
    const { character } = state;
    const classDef = getClassDef(character.classKey);
    const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
    const baselineRange = calculateDamageRange(
      character.stats,
      classDef,
      weapon.multiplier,
      toNum(character.weaponAttack),
      toNum(character.masteryPercent),
    );
    const outcomes = allScsOutcomes().map((outcome) => {
      const gain = calculateScsOutcomeRangeGain(
        character,
        classDef,
        weapon,
        outcome,
        baselineRange,
      );
      return {
        ...outcome,
        rangeGain: gain.newRange.avg - baselineRange.avg,
        rangeGainPercent: gain.rangeGainPercent,
      };
    });
    const projectTotalGain = (averageAttribute: number, averageAttack: number) => {
      const projection = calculateProjectedScsRange(
        character,
        classDef,
        weapon,
        baselineRange,
        averageAttribute,
        averageAttack,
        10,
      );
      return {
        totalGainValue: projection.rangeGainValue,
        totalGainPercent: projection.rangeGainPercent,
      };
    };
    const candidates = buildScsPolicyCandidates(
      outcomes,
      3,
      10,
      projectTotalGain,
    );
    const perfect = candidates.find((candidate) => candidate.acceptedCount === 1)!;
    const metrics = calculateScsProgressionMetrics(
      state,
      perfect.estimate.averageAttribute,
      perfect.estimate.averageAttack,
      10,
    );
    const projectedGain = metrics.nextRange.avg - metrics.currentRange.avg;
    const projectedPercent =
      (metrics.nextRange.avg / metrics.currentRange.avg - 1) * 100;
    expect(perfect.totalGainValue).toBeCloseTo(projectedGain, 6);
    expect(perfect.totalGainPercent).toBeCloseTo(projectedPercent, 6);
    expect(perfect.totalGainValue).not.toBeCloseTo(
      perfect.averageGainValue * 10,
      0,
    );

    const rows = buildScsMinmaxRows(outcomes, 3, 10, 1, projectTotalGain);
    expect(rows[0].totalGainValue).toBeCloseTo(projectedGain, 6);
    expect(rows[0].totalGainPercent).toBeCloseTo(projectedPercent, 6);
  });

  it('marks manual calculator modes as unavailable', () => {
    const state = configureProgressionState();
    state.farming.dpmMode = 'manual';
    state.boss.dpmMode = 'manual';
    const metrics = calculateScsProgressionMetrics(state, 18, 9, 10);
    expect(metrics.farmingCurrent).toBeNull();
    expect(metrics.farmingNext).toBeNull();
    expect(metrics.farmingUnavailableReason).toBe('manual');
    expect(metrics.bossCurrent).toBeNull();
    expect(metrics.bossNext).toBeNull();
    expect(metrics.bossUnavailableReason).toBe('manual');
  });
});
