import { describe, expect, it } from 'vitest';
import { allScsOutcomes } from './scs';
import {
  estimateScsBatchPath,
  getBatchAcceptedScsOutcomes,
  getScsBatchRecommendations,
  type ScsBatchBaseInput,
} from './scsBatch';

function makeInput(
  overrides: Partial<ScsBatchBaseInput> = {},
): ScsBatchBaseInput {
  const outcomes = allScsOutcomes().map((outcome) => ({
    ...outcome,
    rangeGain: outcome.attribute * 10 + outcome.attack * 5,
    rangeGainPercent: (outcome.attribute * 10 + outcome.attack * 5) / 10,
  }));
  return {
    tier: 3,
    slots: 10,
    budget: 1_000_000,
    confidence: 80,
    outcomes,
    projectTotalGain: (averageAttribute, averageAttack) => ({
      totalGainValue: (averageAttribute * 10 + averageAttack * 5) * 10,
      totalGainPercent: averageAttribute * 10 + averageAttack * 5,
    }),
    ...overrides,
  };
}

describe('SCS batch planner domain', () => {
  it('keeps every floor outcome for strict and excludes only the floor corner for loose', () => {
    const strict = getBatchAcceptedScsOutcomes('strict', 16, 9);
    expect(strict).toHaveLength(10);
    expect(strict.map((outcome) => outcome.id)).toContain('16/9');
    expect(strict.map((outcome) => outcome.id)).toContain('20/9');
    expect(strict.map((outcome) => outcome.id)).toContain('16/10');

    const loose = getBatchAcceptedScsOutcomes('loose', 16, 9);
    expect(loose).toHaveLength(9);
    expect(loose.map((outcome) => outcome.id)).not.toContain('16/9');
    expect(loose.map((outcome) => outcome.id)).toContain('20/9');
    expect(loose.map((outcome) => outcome.id)).toContain('16/10');

    expect(getBatchAcceptedScsOutcomes('loose', 20, 10)).toHaveLength(0);
  });

  it('computes strict vs loose PP, waste, average roll, and chance', () => {
    const input = makeInput();
    const strict = estimateScsBatchPath('strict', 16, 9, input);
    expect(strict.floorCount).toBe(10);
    expect(strict.acceptedCount).toBe(10);
    expect(strict.estimate.expectedPerScrollPp).toBeCloseTo(66_000, 6);
    expect(strict.estimate.expectedTotalPp).toBeCloseTo(660_000, 6);
    expect(strict.expectedGeneratedScrolls).toBeCloseTo(10, 6);
    expect(strict.expectedWastedScrolls).toBeCloseTo(0, 6);
    expect(strict.estimate.averageAttribute).toBeCloseTo(18, 6);
    expect(strict.estimate.averageAttack).toBeCloseTo(9.5, 6);

    const loose = estimateScsBatchPath('loose', 16, 9, input);
    expect(loose.floorCount).toBe(10);
    expect(loose.acceptedCount).toBe(9);
    expect(loose.estimate.expectedPerScrollPp).toBeCloseTo(73_333.333333, 3);
    expect(loose.estimate.expectedTotalPp).toBeCloseTo(733_333.333333, 3);
    expect(loose.expectedGeneratedScrolls).toBeCloseTo(11.111111, 5);
    expect(loose.expectedWastedScrolls).toBeCloseTo(1.111111, 5);
    expect(loose.estimate.averageAttribute).toBeGreaterThan(
      strict.estimate.averageAttribute,
    );
    expect(loose.estimate.averageAttack).toBeGreaterThan(
      strict.estimate.averageAttack,
    );
    expect(loose.completionProbability).not.toBeNull();
    expect(strict.completionProbability).not.toBeNull();
    expect(loose.completionProbability!).toBeLessThan(
      strict.completionProbability!,
    );
    expect(strict.completionProbability!).toBeGreaterThan(0.8);
    expect(loose.completionProbability!).toBeGreaterThan(0.8);
    expect(strict.requiredBudget).not.toBeNull();
    expect(loose.requiredBudget!).toBeGreaterThan(strict.requiredBudget!);
  });

  it('keeps SCS 1 take-out cost in the batch estimate', () => {
    const result = estimateScsBatchPath(
      'strict',
      17,
      10,
      makeInput({ tier: 1 }),
    );
    // 4/66 accepted: 500 generate + 15.5 rerolls × 200 + 300 take-out.
    expect(result.estimate.expectedPerScrollPp).toBeCloseTo(3_900, 6);
    expect(result.estimate.expectedTotalPp).toBeCloseTo(39_000, 6);
  });

  it('handles empty accepted sets and low budgets safely', () => {
    const emptyLoose = estimateScsBatchPath('loose', 20, 10, makeInput());
    expect(emptyLoose.acceptedCount).toBe(0);
    expect(emptyLoose.estimate.expectedTotalPp).toBeNull();
    expect(emptyLoose.expectedGeneratedScrolls).toBeNull();
    expect(emptyLoose.completionProbability).toBeNull();
    expect(emptyLoose.requiredBudget).toBeNull();

    const lowBudgetInput = makeInput({ budget: 1_000 });
    const recs = getScsBatchRecommendations(lowBudgetInput);
    expect(recs.strict).toBeNull();
    expect(recs.loose).toBeNull();
  });

  it('recommends strict and loose filters that meet the confidence target within budget', () => {
    const recs = getScsBatchRecommendations(makeInput());
    expect(recs.strict).not.toBeNull();
    expect(recs.loose).not.toBeNull();
    for (const candidate of [recs.strict!, recs.loose!]) {
      expect(candidate.minAttribute).toBeGreaterThanOrEqual(10);
      expect(candidate.minAttribute).toBeLessThanOrEqual(20);
      expect(candidate.minAttack).toBeGreaterThanOrEqual(5);
      expect(candidate.minAttack).toBeLessThanOrEqual(10);
      expect(candidate.result.completionProbability).not.toBeNull();
      expect(candidate.result.completionProbability!).toBeGreaterThanOrEqual(
        0.8 - 1e-9,
      );
      expect(candidate.result.acceptedCount).toBeGreaterThan(0);
    }
  });
});
