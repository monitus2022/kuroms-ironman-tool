import { describe, expect, it } from 'vitest';
import { getSavedFarmingRate } from './farmingRate';
import { createDefaultState } from '../state';

function configureFarmingState() {
  const state = createDefaultState();
  state.character.stats = { str: 0, dex: 300, int: 0, luk: 1000 };
  state.character.weaponAttack = 100;
  state.character.masteryPercent = 100;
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
  return state;
}

describe('saved farming rate for SCS planning', () => {
  it('uses the overkill-adjusted estimate when calculate mode has valid inputs', () => {
    const rate = getSavedFarmingRate(configureFarmingState());
    expect(rate.basis).toBe('overkill-adjusted');
    expect(rate.ppPerHour).toBeGreaterThan(0);
    expect(rate.expPerHour).toBeGreaterThan(0);
    expect(rate.label).toBe('overkill-adjusted');
  });

  it('uses manual KPM when farming is in KPM mode', () => {
    const state = configureFarmingState();
    state.farming.dpmMode = 'kpm';
    state.farming.manualKpm = 100;
    const rate = getSavedFarmingRate(state);
    expect(rate.basis).toBe('manual-kpm');
    expect(rate.label).toBe('manual KPM');
    expect(rate.expPerHour).toBeCloseTo(100 * 60 * (1_000_000 / 15), 6);
    expect(rate.ppPerHour).toBeGreaterThan(0);
  });

  it('falls back to manual DPM and reports unavailable rate when inputs are missing', () => {
    const state = configureFarmingState();
    state.farming.dpmMode = 'manual';
    state.farming.manualDpm = 60_000_000;
    const manual = getSavedFarmingRate(state);
    expect(manual.basis).toBe('manual');
    expect(manual.ppPerHour).toBeGreaterThan(0);

    state.farming.manualDpm = '';
    const missing = getSavedFarmingRate(state);
    expect(missing.ppPerHour).toBe(0);
    expect(missing.basis).toBe('unavailable');
  });
});
