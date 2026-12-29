import { describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
import { calculateWatkStatReference } from './scsRatios';

function setup() {
  const state = createDefaultState();
  state.character.stats = { str: 0, dex: 300, int: 0, luk: 1000 };
  state.character.weaponAttack = 1000;
  state.character.masteryPercent = 50;
  return state;
}

describe('Watt to main-stat reference', () => {
  it('computes marginal range gains and main-stat equivalent per SCS Watt', () => {
    const reference = calculateWatkStatReference(setup());
    expect(reference).not.toBeNull();
    // Dagger thief: M=3.6, effective mastery=0.45, LUK=1000, DEX+STR=300, Watt=1000.
    expect(reference!.watkMultiplier).toBeCloseTo(1.144, 6);
    expect(reference!.rangePerMainStat).toBeCloseTo(26.1, 6);
    expect(reference!.rangePerSecondaryStat).toBeCloseTo(10, 6);
    expect(reference!.rangePerScsWatk).toBeCloseTo(33.2904, 6);
    expect(reference!.mainStatPerScsWatk).toBeCloseTo(33.2904 / 26.1, 6);
    expect(reference!.farmingDpmPerMainStat).toBeNull();
    expect(reference!.farmingDpmPerScsWatk).toBeNull();
    expect(reference!.bossDpmPerMainStat).toBeNull();
    expect(reference!.bossDpmPerScsWatk).toBeNull();
  });

  it('includes marginal farming and boss DPM gains when rotations are saved', () => {
    const state = setup();
    state.farming.dpmMode = 'calculate';
    state.farming.skills.signatureCastMode = 'manual';
    state.farming.skills.signature.damagePercent = 100;
    state.farming.skills.signature.hits = 1;
    state.farming.skills.signature.castsPerMinute = 60;
    state.boss.dpmMode = 'calculate';
    state.boss.skills.signatureCastMode = 'manual';
    state.boss.skills.signature.damagePercent = 200;
    state.boss.skills.signature.hits = 1;
    state.boss.skills.signature.castsPerMinute = 60;

    const reference = calculateWatkStatReference(state);
    expect(reference).not.toBeNull();
    expect(reference!.farmingDpmPerMainStat).toBeGreaterThan(0);
    expect(reference!.farmingDpmPerScsWatk).toBeGreaterThan(0);
    expect(reference!.bossDpmPerMainStat).toBeGreaterThan(0);
    expect(reference!.bossDpmPerScsWatk).toBeGreaterThan(0);
    const expectedGainRatio =
      reference!.rangePerScsWatk / reference!.rangePerMainStat;
    expect(
      reference!.farmingDpmPerScsWatk! / reference!.farmingDpmPerMainStat!,
    ).toBeCloseTo(expectedGainRatio, 6);
    expect(
      reference!.bossDpmPerScsWatk! / reference!.bossDpmPerMainStat!,
    ).toBeCloseTo(expectedGainRatio, 6);
  });

  it('accepts separate lookup buff flags without changing the saved character', () => {
    const state = setup();
    const reference = calculateWatkStatReference(state, {
      buffFlags: {
        hasEchoOfHero: false,
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      },
    });
    expect(reference).not.toBeNull();
    expect(reference!.watkMultiplier).toBeCloseTo(1, 6);
    expect(reference!.rangePerScsWatk).toBeCloseTo(29.1, 6);
  });

  it('uses regular job attack buffs with party/personal buff flags when mode is regular', () => {
    const state = setup();
    state.character.jobId = 'bowmaster';
    state.character.hasCallOfTheWild = false;
    state.character.hasEmpressPrayer = false;
    const regular = calculateWatkStatReference(state, { mode: 'regular' });
    expect(regular).not.toBeNull();
    expect(regular!.watkMultiplier).toBeCloseTo(1.25 * 1.04, 6);
    state.character.hasCallOfTheWild = true;
    const withCall = calculateWatkStatReference(state, { mode: 'regular' });
    expect(withCall).not.toBeNull();
    expect(withCall!.watkMultiplier).toBeCloseTo(1.25 * 1.1, 6);
    const ironman = calculateWatkStatReference(state, { mode: 'ironman' });
    expect(ironman).not.toBeNull();
    expect(ironman!.watkMultiplier).toBeCloseTo(1.144, 6);
  });

  it('returns null until main stat, weapon attack, and mastery are entered', () => {
    const state = setup();
    state.character.masteryPercent = '';
    expect(calculateWatkStatReference(state)).toBeNull();
    state.character.masteryPercent = 50;
    state.character.stats.luk = '';
    expect(calculateWatkStatReference(state)).toBeNull();
  });
});
