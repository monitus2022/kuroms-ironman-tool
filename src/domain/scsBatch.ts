import {
  acceptedScsOutcomes,
  estimateScsOutcomeSet,
  scsBudgetCompletionProbability,
  scsRequiredBudgetForConfidence,
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
  SCS_TOTAL_OUTCOMES,
  type ScsOutcome,
  type ScsThresholdEstimate,
} from './scs';
import type {
  ScsOutcomeWithRange,
  ScsTotalGainProjector,
} from './scsAdvisor';
import type { ScsTier } from './types';

export interface ScsBatchBaseInput {
  tier: ScsTier;
  slots: number;
  budget: number;
  confidence: number;
  outcomes: ScsOutcomeWithRange[];
  projectTotalGain: ScsTotalGainProjector;
}

export interface ScsBatchEstimate {
  /** Generator filter floor (minimum main stat / Watt). */
  minAttribute: number;
  minAttack: number;
  floorCount: number;
  acceptedCount: number;
  acceptedOutcomes: ScsOutcomeWithRange[];
  estimate: ScsThresholdEstimate;
  averageRangeGainValue: number;
  averageRangeGainPercent: number;
  totalRangeGainValue: number;
  totalRangeGainPercent: number;
  /** Expected number of scrolls the generator delivers to fill all slots. */
  expectedGeneratedScrolls: number | null;
  /** Expected delivered scrolls outside the accepted set (discarded by hand). */
  expectedWastedScrolls: number | null;
  completionProbability: number | null;
  requiredBudget: number | null;
}

export interface ScsBatchRankEstimate extends ScsBatchEstimate {
  rank: number;
}

export interface ScsBatchThresholdEstimate extends ScsBatchEstimate {
  minAttribute: number;
  minAttack: number;
}

export interface ScsBatchRankCandidate {
  rank: number;
  result: ScsBatchRankEstimate;
}

export interface ScsBatchThresholdCandidate {
  minAttribute: number;
  minAttack: number;
  result: ScsBatchThresholdEstimate;
}

export interface ScsBatchRecommendations {
  topN: ScsBatchRankCandidate | null;
  threshold: ScsBatchThresholdCandidate | null;
}

export function rankScsOutcomesByRangeGain<T extends ScsOutcomeWithRange>(
  outcomes: T[],
): T[] {
  return [...outcomes].sort(
    (a, b) =>
      b.rangeGain - a.rangeGain ||
      b.attribute - a.attribute ||
      b.attack - a.attack,
  );
}

export function getTopNAcceptedOutcomes<T extends ScsOutcomeWithRange>(
  outcomes: T[],
  topN: number,
): T[] {
  const count = Math.min(
    outcomes.length,
    Math.max(1, Math.round(Number.isFinite(topN) ? topN : 1)),
  );
  return rankScsOutcomesByRangeGain(outcomes).slice(0, count);
}

export function getScsBatchFloorForOutcomes(
  outcomes: ScsOutcome[],
): { minAttribute: number; minAttack: number } | null {
  if (outcomes.length === 0) return null;
  return {
    minAttribute: Math.min(...outcomes.map((outcome) => outcome.attribute)),
    minAttack: Math.min(...outcomes.map((outcome) => outcome.attack)),
  };
}

function buildBatchEstimate(
  acceptedOutcomes: ScsOutcomeWithRange[],
  floorOutcomes: ScsOutcome[],
  minAttribute: number,
  minAttack: number,
  input: ScsBatchBaseInput,
): ScsBatchEstimate {
  const slots = Math.max(0, input.slots);
  const estimate = estimateScsOutcomeSet(
    input.tier,
    acceptedOutcomes,
    slots,
  );
  const acceptedCount = acceptedOutcomes.length;
  const floorCount = floorOutcomes.length;
  const probability = acceptedCount / SCS_TOTAL_OUTCOMES;
  const completionProbability =
    input.budget > 0 && slots > 0 && acceptedCount > 0
      ? scsBudgetCompletionProbability(
          input.tier,
          probability,
          slots,
          input.budget,
        )
      : null;
  const requiredBudget =
    input.confidence > 0 &&
    input.confidence < 100 &&
    slots > 0 &&
    acceptedCount > 0
      ? scsRequiredBudgetForConfidence(
          input.tier,
          probability,
          slots,
          input.confidence / 100,
        )
      : null;
  const expectedGeneratedScrolls =
    acceptedCount > 0 && slots > 0
      ? slots * (floorCount / acceptedCount)
      : acceptedCount > 0
        ? 0
        : null;
  const expectedWastedScrolls =
    expectedGeneratedScrolls === null
      ? null
      : Math.max(0, expectedGeneratedScrolls - slots);
  const averageRangeGainValue =
    acceptedCount > 0
      ? acceptedOutcomes.reduce((sum, outcome) => sum + outcome.rangeGain, 0) /
        acceptedCount
      : 0;
  const averageRangeGainPercent =
    acceptedCount > 0
      ? acceptedOutcomes.reduce(
          (sum, outcome) => sum + outcome.rangeGainPercent,
          0,
        ) / acceptedCount
      : 0;
  const totalGain =
    acceptedCount > 0
      ? input.projectTotalGain(
          estimate.averageAttribute,
          estimate.averageAttack,
        )
      : { totalGainValue: 0, totalGainPercent: 0 };

  return {
    minAttribute,
    minAttack,
    floorCount,
    acceptedCount,
    acceptedOutcomes,
    estimate,
    averageRangeGainValue,
    averageRangeGainPercent,
    totalRangeGainValue: totalGain.totalGainValue,
    totalRangeGainPercent: totalGain.totalGainPercent,
    expectedGeneratedScrolls,
    expectedWastedScrolls,
    completionProbability,
    requiredBudget,
  };
}

function outcomeByIdMap(
  outcomes: ScsOutcomeWithRange[],
): Map<string, ScsOutcomeWithRange> {
  return new Map(outcomes.map((outcome) => [outcome.id, outcome]));
}

/**
 * Strict threshold mode: generator filter is the exact scroll acceptance
 * rectangle, and every delivered scroll is scrolled.
 */
export function estimateScsBatchThreshold(
  minAttribute: number,
  minAttack: number,
  input: ScsBatchBaseInput,
): ScsBatchThresholdEstimate {
  const outcomeById = outcomeByIdMap(input.outcomes);
  const floorBase = acceptedScsOutcomes(minAttribute, minAttack);
  const acceptedOutcomes = floorBase
    .map((outcome) => outcomeById.get(outcome.id))
    .filter((outcome): outcome is ScsOutcomeWithRange => Boolean(outcome));
  return {
    ...buildBatchEstimate(
      acceptedOutcomes,
      floorBase,
      minAttribute,
      minAttack,
      input,
    ),
    minAttribute,
    minAttack,
  };
}

/**
 * Rank mode: keep the Top N outcomes by range gain for the saved character.
 * The generator filter is the rectangular bounding floor of those outcomes;
 * generated outcomes inside the floor but outside Top N are discarded manually.
 */
export function estimateScsBatchTopN(
  topN: number,
  input: ScsBatchBaseInput,
): ScsBatchRankEstimate | null {
  const acceptedOutcomes = getTopNAcceptedOutcomes(input.outcomes, topN);
  const floor = getScsBatchFloorForOutcomes(acceptedOutcomes);
  if (!floor) return null;
  const floorOutcomes = acceptedScsOutcomes(
    floor.minAttribute,
    floor.minAttack,
  );
  return {
    ...buildBatchEstimate(
      acceptedOutcomes,
      floorOutcomes,
      floor.minAttribute,
      floor.minAttack,
      input,
    ),
    rank: acceptedOutcomes.length,
  };
}

function betterTotalGain(
  candidate: ScsBatchEstimate,
  best: ScsBatchEstimate,
): boolean {
  if (candidate.totalRangeGainValue > best.totalRangeGainValue + 1e-9) {
    return true;
  }
  if (
    Math.abs(candidate.totalRangeGainValue - best.totalRangeGainValue) >
    1e-9
  ) {
    return false;
  }
  const candidateProbability = candidate.completionProbability ?? 0;
  const bestProbability = best.completionProbability ?? 0;
  if (candidateProbability > bestProbability + 1e-9) return true;
  if (Math.abs(candidateProbability - bestProbability) > 1e-9) return false;
  return (
    (candidate.estimate.expectedTotalPp ?? Infinity) <
    (best.estimate.expectedTotalPp ?? Infinity)
  );
}

export function getScsBatchRecommendations(
  input: ScsBatchBaseInput,
): ScsBatchRecommendations {
  const empty: ScsBatchRecommendations = { topN: null, threshold: null };
  if (!(input.slots > 0) || !(input.budget > 0)) return empty;
  const required = input.confidence / 100;
  if (!(required > 0) || !(required <= 1)) return empty;

  let bestTopN: ScsBatchRankCandidate | null = null;
  for (let rank = 1; rank <= SCS_TOTAL_OUTCOMES; rank += 1) {
    const result = estimateScsBatchTopN(rank, input);
    if (!result || result.acceptedCount === 0) continue;
    const probability = result.completionProbability;
    if (probability === null || probability + 1e-12 < required) continue;
    if (bestTopN === null || betterTotalGain(result, bestTopN.result)) {
      bestTopN = { rank, result };
    }
  }

  let bestThreshold: ScsBatchThresholdCandidate | null = null;
  for (const minAttribute of SCS_ATTRIBUTE_VALUES) {
    for (const minAttack of SCS_ATTACK_VALUES) {
      const result = estimateScsBatchThreshold(
        minAttribute,
        minAttack,
        input,
      );
      if (result.acceptedCount === 0) continue;
      const probability = result.completionProbability;
      if (probability === null || probability + 1e-12 < required) continue;
      if (
        bestThreshold === null ||
        betterTotalGain(result, bestThreshold.result)
      ) {
        bestThreshold = { minAttribute, minAttack, result };
      }
    }
  }

  return { topN: bestTopN, threshold: bestThreshold };
}
