import { describe, expect, it } from 'vitest';
import { allScsOutcomes } from './scs';
import {
  estimateScsBatchThreshold,
  estimateScsBatchTopN,
  getScsBatchFloorForOutcomes,
  getScsBatchRecommendations,
  getTopNAcceptedOutcomes,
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
  it('derives the generator floor from the Top N bounding box', () => {
    const input = makeInput();
    const top10 = getTopNAcceptedOutcomes(input.outcomes, 10);
    expect(top10).toHaveLength(10);
    // 1 main stat is worth 2 attack in this synthetic ranking, so Top 10
    // reaches minimum attack 5 even though it keeps high-stat rolls.
    const floor = getScsBatchFloorForOutcomes(top10);
    expect(floor).not.toBeNull();
    expect(floor!.minAttribute).toBe(Math.min(...top10.map((o) => o.attribute)));
    expect(floor!.minAttack).toBe(Math.min(...top10.map((o) => o.attack)));

    const estimate = estimateScsBatchTopN(10, input);
    expect(estimate).not.toBeNull();
    expect(estimate!.rank).toBe(10);
    expect(estimate!.acceptedCount).toBe(10);
    expect(estimate!.minAttribute).toBe(floor!.minAttribute);
    expect(estimate!.minAttack).toBe(floor!.minAttack);
    expect(estimate!.floorCount).toBeGreaterThanOrEqual(10);
    expect(estimate!.estimate.expectedPerScrollPp).toBeCloseTo(66_000, 6);
    expect(estimate!.estimate.expectedTotalPp).toBeCloseTo(660_000, 6);
    expect(estimate!.expectedGeneratedScrolls).toBeCloseTo(
      10 * (estimate!.floorCount / 10),
      6,
    );
    expect(estimate!.expectedWastedScrolls).toBeCloseTo(
      10 * (estimate!.floorCount / 10) - 10,
      6,
    );
    expect(estimate!.completionProbability).toBeCloseTo(0.9492, 3);
  });

  it('computes strict threshold estimates with no waste', () => {
    const strict = estimateScsBatchThreshold(16, 9, makeInput());
    expect(strict.floorCount).toBe(10);
    expect(strict.acceptedCount).toBe(10);
    expect(strict.estimate.expectedPerScrollPp).toBeCloseTo(66_000, 6);
    expect(strict.estimate.expectedTotalPp).toBeCloseTo(660_000, 6);
    expect(strict.expectedGeneratedScrolls).toBeCloseTo(10, 6);
    expect(strict.expectedWastedScrolls).toBeCloseTo(0, 6);
    expect(strict.estimate.averageAttribute).toBeCloseTo(18, 6);
    expect(strict.estimate.averageAttack).toBeCloseTo(9.5, 6);
    expect(strict.completionProbability).toBeGreaterThan(0.9);
    expect(strict.requiredBudget).not.toBeNull();
  });

  it('keeps SCS 1 take-out cost in the batch estimate', () => {
    const result = estimateScsBatchThreshold(
      17,
      10,
      makeInput({ tier: 1 }),
    );
    // 4/66 accepted: 500 generate + 15.5 rerolls × 200 + 300 take-out.
    expect(result.estimate.expectedPerScrollPp).toBeCloseTo(3_900, 6);
    expect(result.estimate.expectedTotalPp).toBeCloseTo(39_000, 6);
  });

  it('handles low budgets and rank limits safely', () => {
    const result = estimateScsBatchTopN(1, makeInput());
    expect(result).not.toBeNull();
    expect(result!.acceptedCount).toBe(1);
    expect(result!.floorCount).toBe(1);
    expect(result!.expectedWastedScrolls).toBeCloseTo(0, 6);
    expect(estimateScsBatchTopN(1, makeInput({ outcomes: [] }))).toBeNull();

    const recs = getScsBatchRecommendations(makeInput({ budget: 1_000 }));
    expect(recs.topN).toBeNull();
    expect(recs.threshold).toBeNull();
  });

  it('recommends Top N and strict threshold filters meeting the confidence target', () => {
    const recs = getScsBatchRecommendations(makeInput());
    expect(recs.topN).not.toBeNull();
    expect(recs.threshold).not.toBeNull();
    expect(recs.topN!.rank).toBeGreaterThanOrEqual(1);
    expect(recs.topN!.rank).toBeLessThanOrEqual(66);
    expect(recs.topN!.result.completionProbability!).toBeGreaterThanOrEqual(
      0.8 - 1e-9,
    );
    expect(recs.threshold!.minAttribute).toBeGreaterThanOrEqual(10);
    expect(recs.threshold!.minAttribute).toBeLessThanOrEqual(20);
    expect(recs.threshold!.minAttack).toBeGreaterThanOrEqual(5);
    expect(recs.threshold!.minAttack).toBeLessThanOrEqual(10);
    expect(recs.threshold!.result.completionProbability!).toBeGreaterThanOrEqual(
      0.8 - 1e-9,
    );
    // Top N ranking should pick a higher-quality Top N than blindly keeping
    // more outcomes, while still meeting the confidence target.
    expect(recs.topN!.result.totalRangeGainValue).toBeGreaterThanOrEqual(
      recs.threshold!.result.totalRangeGainValue,
    );
  });
});
