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

describe('WATK to main-stat reference', () => {
  it('computes marginal range gains and main-stat equivalent per SCS WATK', () => {
    const reference = calculateWatkStatReference(setup());
    expect(reference).not.toBeNull();
    // Dagger thief: M=3.6, effective mastery=0.45, LUK=1000, DEX+STR=300, WATK=1000.
    expect(reference!.watkMultiplier).toBeCloseTo(1.144, 6);
    expect(reference!.rangePerMainStat).toBeCloseTo(26.1, 6);
    expect(reference!.rangePerScsWatk).toBeCloseTo(33.2904, 6);
    expect(reference!.mainStatPerScsWatk).toBeCloseTo(33.2904 / 26.1, 6);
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
