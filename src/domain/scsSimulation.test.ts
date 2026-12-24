import { describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import { calculateDamageRange, toNum } from './formula';
import { allScsOutcomes, outcomeId } from './scs';
import { simulateScs } from './scsSimulation';

function setup() {
  const state = createDefaultState();
  state.character.stats = { str: 0, dex: 300, int: 0, luk: 1000 };
  state.character.weaponAttack = 100;
  state.character.masteryPercent = 50;
  const classDef = getClassDef('thief');
  const weapon = getWeaponWithMultiplier('thief', 'thief-dagger');
  const baselineRange = calculateDamageRange(
    state.character.stats,
    classDef,
    weapon.multiplier,
    toNum(state.character.weaponAttack),
    toNum(state.character.masteryPercent),
  );
  return { state, classDef, weapon, baselineRange };
}

describe('SCS simulation', () => {
  it('simulates filling slots with a rank threshold', () => {
    const { state, classDef, weapon, baselineRange } = setup();
    const outcomes = allScsOutcomes().sort(
      (a, b) => b.attribute - a.attribute || b.attack - a.attack,
    );
    const result = simulateScs(
      {
        tier: 3,
        slots: 2,
        budget: 0,
        acceptedOutcomeIds: outcomes.slice(0, 4).map((outcome) => outcome.id),
        character: state.character,
        classDef,
        weapon,
        baselineRange,
      },
      { trials: 200, seed: 4 },
    );
    expect(result.trials).toBe(200);
    expect(result.completedTrials).toBe(200);
    expect(result.completionProbability).toBe(1);
    expect(result.cost?.median).toBeGreaterThan(0);
    expect(result.rangeGainPercent?.mean).toBeGreaterThan(0);
  });

  it('reports incomplete trials when budget is too low', () => {
    const { state, classDef, weapon, baselineRange } = setup();
    const acceptedOutcomeIds = [outcomeId(20, 10)];
    const result = simulateScs(
      {
        tier: 3,
        slots: 1,
        budget: 5000,
        acceptedOutcomeIds,
        character: state.character,
        classDef,
        weapon,
        baselineRange,
      },
      { trials: 50, seed: 2 },
    );
    expect(result.trials).toBe(50);
    expect(result.completedTrials).toBe(0);
    expect(result.completionProbability).toBe(0);
    expect(result.cost).toBeNull();
  });
});
