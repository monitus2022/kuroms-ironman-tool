import { describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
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
