import { describe, expect, it } from 'vitest';
import { createDefaultState } from '../state';
import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import { createScsMetricProfile } from './scsMetric';
import { allScsOutcomes, outcomeId } from './scs';
import { simulateScs } from './scsSimulation';

function setup() {
  const state = createDefaultState();
  state.character.stats = { str: 0, dex: 300, int: 0, luk: 1000 };
  state.character.weaponAttack = 100;
  state.character.masteryPercent = 50;
  const classDef = getClassDef('thief');
  const weapon = getWeaponWithMultiplier('thief', 'thief-dagger');
  const profile = createScsMetricProfile(state.character, classDef, weapon);
  return { state, profile };
}

describe('SCS simulation', () => {
  it('simulates filling slots with a rank threshold', () => {
    const { profile } = setup();
    const outcomes = allScsOutcomes().sort(
      (a, b) => b.attribute - a.attribute || b.attack - a.attack,
    );
    const result = simulateScs(
      {
        tier: 3,
        slots: 2,
        budget: 0,
        acceptedOutcomeIds: outcomes.slice(0, 4).map((outcome) => outcome.id),
        profile,
      },
      { trials: 200, seed: 4 },
    );
    expect(result.trials).toBe(200);
    expect(result.completedTrials).toBe(200);
    expect(result.completionProbability).toBe(1);
    expect(result.cost?.median).toBeGreaterThan(0);
    expect(result.rangeGainPercent?.mean).toBeGreaterThan(0);
  });

  it('simulates exact Spell Power gain percentages for Magician', () => {
    const state = createDefaultState();
    state.character.classKey = 'magician';
    state.character.jobId = 'battle-mage';
    state.character.weaponId = 'magician-wand';
    state.character.stats = { str: '', dex: '', int: 9995, luk: '' };
    state.character.magicAttack = 100;
    const profile = createScsMetricProfile(
      state.character,
      getClassDef('magician'),
      getWeaponWithMultiplier('magician', 'magician-wand'),
      'ironman',
    );
    const outcomes = allScsOutcomes();
    const expectedMean =
      outcomes.reduce(
        (sum, outcome) => sum + profile.valueForOutcome(outcome).gainPercent,
        0,
      ) / outcomes.length;

    const result = simulateScs(
      {
        tier: 3,
        slots: 1,
        budget: 0,
        acceptedOutcomeIds: outcomes.map((outcome) => outcome.id),
        profile,
      },
      { trials: 4000, seed: 11 },
    );
    expect(result.completedTrials).toBe(4000);
    expect(result.rangeGainPercent?.mean).toBeCloseTo(expectedMean, 2);
    expect(result.rangeGainPercent?.mean).toBeGreaterThan(0);
  });

  it('reports incomplete trials when budget is too low', () => {
    const { profile } = setup();
    const acceptedOutcomeIds = [outcomeId(20, 10)];
    const result = simulateScs(
      {
        tier: 3,
        slots: 1,
        budget: 5000,
        acceptedOutcomeIds,
        profile,
      },
      { trials: 50, seed: 2 },
    );
    expect(result.trials).toBe(50);
    expect(result.completedTrials).toBe(0);
    expect(result.completionProbability).toBe(0);
    expect(result.cost).toBeNull();
  });
});
