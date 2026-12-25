import { describe, expect, it } from 'vitest';
import {
  acceptedScsOutcomes,
  classifyScsMarketPrice,
  estimateScsThreshold,
  filterScsOutcomesByPercentOfMax,
  parseScsOutcomeId,
  SCS_TOTAL_OUTCOMES,
  scsBudgetCompletionProbability,
  scsRequiredBudgetForConfidence,
} from './scs';
import { createDefaultState } from '../state';
import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import { calculateDamageRange, toNum } from './formula';

describe('SCS optimizer domain', () => {
  it('has 66 equally likely outcomes', () => {
    expect(SCS_TOTAL_OUTCOMES).toBe(66);
    expect(acceptedScsOutcomes(20, 10)).toHaveLength(1);
    expect(acceptedScsOutcomes(17, 10)).toHaveLength(4);
    expect(acceptedScsOutcomes(10, 5)).toHaveLength(66);
    expect(parseScsOutcomeId('17/10')).toEqual({
      id: '17/10',
      attribute: 17,
      attack: 10,
    });
    expect(parseScsOutcomeId('21/10')).toBeNull();
  });

  it('computes expected PP cost with generate, reroll, and take-out costs', () => {
    const perfectTier1 = estimateScsThreshold(1, 20, 10, 1);
    expect(perfectTier1.acceptedCount).toBe(1);
    expect(perfectTier1.expectedRolls).toBeCloseTo(66, 6);
    expect(perfectTier1.expectedRerolls).toBeCloseTo(65, 6);
    expect(perfectTier1.expectedPerScrollPp).toBeCloseTo(13_800, 6);

    const decentTier3 = estimateScsThreshold(3, 17, 10, 10);
    expect(decentTier3.acceptedCount).toBe(4);
    expect(decentTier3.expectedRolls).toBeCloseTo(16.5, 6);
    expect(decentTier3.expectedPerScrollPp).toBeCloseTo(165_000, 6);
    expect(decentTier3.expectedTotalPp).toBeCloseTo(1_650_000, 6);
  });

  it('compares market price against rolling this scroll or better', () => {
    const atLeastTier3 = estimateScsThreshold(3, 17, 10, 10);
    expect(atLeastTier3.acceptedCount).toBe(4);
    expect(atLeastTier3.probability).toBeCloseTo(4 / 66, 10);
    expect(atLeastTier3.expectedRolls).toBeCloseTo(16.5, 6);
    expect(atLeastTier3.expectedPerScrollPp).toBeCloseTo(165_000, 6);
    expect(atLeastTier3.expectedTotalPp).toBeCloseTo(1_650_000, 6);
    expect(atLeastTier3.averageAttribute).toBeCloseTo(18.5, 6);

    expect(classifyScsMarketPrice(100_000, 165_000)).toBe('buy');
    expect(classifyScsMarketPrice(165_000, 165_000)).toBe('even');
    expect(classifyScsMarketPrice(200_000, 165_000)).toBe('self');
    expect(classifyScsMarketPrice(Number.NaN, 165_000)).toBeNull();
    expect(classifyScsMarketPrice(-1, 165_000)).toBeNull();
  });

  it('filters outcomes by percentage of maximum range gain', () => {
    const outcomes = acceptedScsOutcomes(10, 5);
    const gains = new Map([
      ['20/10', 100],
      ['19/10', 96],
      ['18/10', 94],
    ]);
    const getGain = (outcome: { id: string }) => gains.get(outcome.id) ?? 50;

    const at95 = filterScsOutcomesByPercentOfMax(outcomes, getGain, 95);
    expect(at95.map((outcome) => outcome.id).sort()).toEqual(['19/10', '20/10']);
    expect(filterScsOutcomesByPercentOfMax(outcomes, getGain, 100)).toHaveLength(1);
    expect(filterScsOutcomesByPercentOfMax(outcomes, getGain, 0)).toHaveLength(66);
    expect(filterScsOutcomesByPercentOfMax(outcomes, () => 0, 50)).toEqual([]);
    expect(filterScsOutcomesByPercentOfMax(outcomes, getGain, Number.NaN)).toEqual([]);
  });

  it('computes completion probability within a PP budget', () => {
    // p = 0.5, one slot, SCS1: minimum cost 800; budget 1000 allows 2 rolls.
    expect(scsBudgetCompletionProbability(1, 0.5, 1, 800)).toBeCloseTo(0.5, 6);
    expect(scsBudgetCompletionProbability(1, 0.5, 1, 1000)).toBeCloseTo(0.75, 6);
    expect(scsBudgetCompletionProbability(1, 1, 1, 800)).toBe(1);
    expect(scsBudgetCompletionProbability(1, 0.5, 1, 400)).toBe(0);

    // SCS1 one slot: fixed cost 800, each extra roll 200.
    // P(T <= 1) = 0.5, P(T <= 2) = 0.75, P(T <= 4) = 0.9375.
    expect(scsRequiredBudgetForConfidence(1, 0.5, 1, 0.5)).toBe(800);
    expect(scsRequiredBudgetForConfidence(1, 0.5, 1, 0.75)).toBe(1000);
    expect(scsRequiredBudgetForConfidence(1, 0.5, 1, 0.9)).toBe(1400);
    expect(scsRequiredBudgetForConfidence(1, 1, 1, 0.95)).toBe(800);
    expect(scsRequiredBudgetForConfidence(3, 1 / 66, 1, 0.95)).toBeGreaterThan(660_000);
    expect(scsRequiredBudgetForConfidence(1, 0.5, 1, 1)).toBeNull();
  });

  it('calculates damage range gain using main stat and Watt multiplier', () => {
    const state = createDefaultState();
    state.character.stats = { str: 0, dex: 300, int: 0, luk: 1000 };
    state.character.weaponAttack = 100;
    state.character.masteryPercent = 50;
    const classDef = getClassDef('thief');
    const weapon = getWeaponWithMultiplier('thief', 'thief-dagger');
    const base = calculateDamageRange(
      state.character.stats,
      classDef,
      weapon.multiplier,
      toNum(state.character.weaponAttack),
      toNum(state.character.masteryPercent),
    );
    const withStats = calculateDamageRange(
      { ...state.character.stats, luk: 1020 },
      classDef,
      weapon.multiplier,
      100 + 10 * 1.144,
      50,
    );
    const gain = ((withStats.avg / base.avg - 1) * 100).toFixed(2);
    expect(Number(gain)).toBeGreaterThan(0);
  });
});
