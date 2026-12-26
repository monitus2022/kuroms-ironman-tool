import { describe, expect, it } from 'vitest';
import {
  buildScsMinmaxRows,
  buildScsPolicyCandidates,
  formatScsPolicyCandidate,
  getScsAdvisorRecommendations,
  getScsCompletionProbabilityByAcceptedCount,
  type ScsOutcomeWithRange,
  type ScsTotalGainProjector,
} from './scsAdvisor';
import { allScsOutcomes } from './scs';

function makeOutcomes(): ScsOutcomeWithRange[] {
  return allScsOutcomes().map((outcome) => {
    const rangeGain = outcome.attribute * 10 + outcome.attack * 100;
    return {
      ...outcome,
      rangeGain,
      rangeGainPercent: rangeGain / 100,
    };
  });
}

function makeLinearProjector(slots: number): ScsTotalGainProjector {
  return (averageAttribute, averageAttack) => {
    const averageGainValue = averageAttribute * 10 + averageAttack * 100;
    return {
      totalGainValue: averageGainValue * slots,
      totalGainPercent: (averageGainValue / 100) * slots,
    };
  };
}

describe('SCS budget advisor domain', () => {
  it('builds deduplicated rank and value policy candidates', () => {
    const outcomes = makeOutcomes();
    const candidates = buildScsPolicyCandidates(
      outcomes,
      3,
      10,
      makeLinearProjector(10),
    );
    // 66 top-N sets + 66 value rectangles, with some overlapping sets.
    expect(candidates.length).toBeGreaterThan(66);
    expect(candidates.length).toBeLessThanOrEqual(132);

    const perfect = candidates.find((candidate) => candidate.acceptedCount === 1);
    expect(perfect?.rankThreshold).toBe(1);
    expect(perfect?.valueThreshold).toEqual({ minAttribute: 20, minAttack: 10 });
    expect(perfect?.averageGainValue).toBeCloseTo(1200, 6);
    expect(perfect?.totalGainValue).toBeCloseTo(12_000, 6);
    expect(perfect?.totalGainPercent).toBeCloseTo(120, 6);

    const all = candidates.find((candidate) => candidate.acceptedCount === 66);
    expect(all?.valueThreshold).toEqual({ minAttribute: 10, minAttack: 5 });
    expect(all?.rankThreshold).toBe(66);
  });

  it('recommends the highest gain policy that meets each confidence target', () => {
    const outcomes = makeOutcomes();
    const candidates = buildScsPolicyCandidates(
      outcomes,
      3,
      10,
      makeLinearProjector(10),
    );
    const probabilities = getScsCompletionProbabilityByAcceptedCount(
      3,
      10,
      5_000_000,
    );
    const recommendations = getScsAdvisorRecommendations(
      candidates,
      probabilities,
    );
    expect(recommendations).toHaveLength(4);
    const byConfidence = new Map(
      recommendations.map((row) => [row.confidence, row]),
    );
    const at50 = byConfidence.get(50);
    const at95 = byConfidence.get(95);
    expect(at50).toBeDefined();
    expect(at95).toBeDefined();
    expect(at50!.candidate.totalGainValue).toBeGreaterThanOrEqual(
      at95!.candidate.totalGainValue,
    );
    expect(at50!.completionProbability).toBeGreaterThanOrEqual(0.5);
    expect(at95!.completionProbability).toBeGreaterThanOrEqual(0.95);
  });

  it('formats candidate labels with value and rank representations', () => {
    const outcomes = makeOutcomes();
    const candidates = buildScsPolicyCandidates(
      outcomes,
      3,
      10,
      makeLinearProjector(10),
    );
    const perfect = candidates.find((candidate) => candidate.acceptedCount === 1)!;
    expect(formatScsPolicyCandidate(perfect).primary).toBe('+20/+10 or better');
    expect(formatScsPolicyCandidate(perfect).detail).toContain('Top 1');
  });

  it('builds top-1 through top-6 min-max rows with range gain and expected PP', () => {
    const projector = makeLinearProjector(10);
    const rows = buildScsMinmaxRows(makeOutcomes(), 3, 10, 6, projector);
    expect(rows).toHaveLength(6);
    expect(rows.map((row) => row.rank)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(rows[0].addedOutcome.id).toBe('20/10');
    expect(rows[0].averageGainValue).toBeCloseTo(1200, 6);
    expect(rows[0].totalGainValue).toBeCloseTo(12_000, 6);
    expect(rows[0].estimate.expectedPerScrollPp).toBeCloseTo(660_000, 6);
    expect(rows[0].estimate.expectedTotalPp).toBeCloseTo(6_600_000, 6);
    expect(rows[3].acceptedOutcomes).toHaveLength(4);
    expect(rows[3].estimate.expectedPerScrollPp).toBeCloseTo(165_000, 6);
    expect(rows[3].estimate.expectedTotalPp).toBeCloseTo(1_650_000, 6);
    expect(rows[5].estimate.expectedPerScrollPp).toBeCloseTo(110_000, 6);
    expect(rows[5].estimate.expectedTotalPp).toBeCloseTo(1_100_000, 6);
    expect(buildScsMinmaxRows(makeOutcomes(), 3, 10, 99, projector)).toHaveLength(6);
    expect(buildScsMinmaxRows(makeOutcomes(), 3, 10, 0, projector)).toHaveLength(1);
  });
});
