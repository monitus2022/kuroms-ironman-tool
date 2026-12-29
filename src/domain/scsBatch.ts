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

export type ScsBatchPath = 'strict' | 'loose';

export interface ScsBatchBaseInput {
  tier: ScsTier;
  slots: number;
  budget: number;
  confidence: number;
  outcomes: ScsOutcomeWithRange[];
  projectTotalGain: ScsTotalGainProjector;
}

export interface ScsBatchPathEstimate {
  path: ScsBatchPath;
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
  /** Expected delivered scrolls that the human rejects (loose path only). */
  expectedWastedScrolls: number | null;
  completionProbability: number | null;
  requiredBudget: number | null;
}

export interface ScsBatchCandidate {
  path: ScsBatchPath;
  minAttribute: number;
  minAttack: number;
  result: ScsBatchPathEstimate;
}

export type ScsBatchRecommendations = Record<
  ScsBatchPath,
  ScsBatchCandidate | null
>;

/**
 * Outcomes the player will actually scroll for a given batch path.
 * Strict accepts every outcome passing the generator filter.
 * Loose accepts the same floor minus the exact floor outcome so players can
 * skip low-value minimum rolls (e.g. skip 16/9 while keeping 20/9 and 16/10).
 */
export function getBatchAcceptedScsOutcomes(
  path: ScsBatchPath,
  minAttribute: number,
  minAttack: number,
): ScsOutcome[] {
  const floor = acceptedScsOutcomes(minAttribute, minAttack);
  if (path === 'strict') return floor;
  return floor.filter(
    (outcome) =>
      outcome.attribute !== minAttribute || outcome.attack !== minAttack,
  );
}

export function estimateScsBatchPath(
  path: ScsBatchPath,
  minAttribute: number,
  minAttack: number,
  input: ScsBatchBaseInput,
): ScsBatchPathEstimate {
  const floorOutcomes = acceptedScsOutcomes(minAttribute, minAttack);
  const acceptedBase = getBatchAcceptedScsOutcomes(
    path,
    minAttribute,
    minAttack,
  );
  const outcomeById = new Map(
    input.outcomes.map((outcome) => [outcome.id, outcome]),
  );
  const acceptedOutcomes = acceptedBase
    .map((outcome) => outcomeById.get(outcome.id))
    .filter((outcome): outcome is ScsOutcomeWithRange => Boolean(outcome));
  const slots = Math.max(0, input.slots);
  const estimate = estimateScsOutcomeSet(
    input.tier,
    acceptedBase,
    slots,
  );
  const acceptedCount = acceptedBase.length;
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
    acceptedOutcomes.length > 0
      ? acceptedOutcomes.reduce((sum, outcome) => sum + outcome.rangeGain, 0) /
        acceptedOutcomes.length
      : 0;
  const averageRangeGainPercent =
    acceptedOutcomes.length > 0
      ? acceptedOutcomes.reduce(
          (sum, outcome) => sum + outcome.rangeGainPercent,
          0,
        ) / acceptedOutcomes.length
      : 0;
  const totalGain =
    acceptedCount > 0
      ? input.projectTotalGain(
          estimate.averageAttribute,
          estimate.averageAttack,
        )
      : { totalGainValue: 0, totalGainPercent: 0 };

  return {
    path,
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

export function getScsBatchRecommendations(
  input: ScsBatchBaseInput,
): ScsBatchRecommendations {
  const empty: ScsBatchRecommendations = { strict: null, loose: null };
  if (!(input.slots > 0) || !(input.budget > 0)) return empty;
  const required = input.confidence / 100;
  if (!(required > 0) || !(required <= 1)) return empty;

  const result: ScsBatchRecommendations = { strict: null, loose: null };
  for (const path of ['strict', 'loose'] as const) {
    let best: ScsBatchCandidate | null = null;
    for (const minAttribute of SCS_ATTRIBUTE_VALUES) {
      for (const minAttack of SCS_ATTACK_VALUES) {
        const estimate = estimateScsBatchPath(
          path,
          minAttribute,
          minAttack,
          input,
        );
        if (estimate.acceptedCount === 0) continue;
        const probability = estimate.completionProbability;
        if (probability === null || probability + 1e-12 < required) continue;
        if (
          best === null ||
          estimate.totalRangeGainValue >
            best.result.totalRangeGainValue + 1e-9 ||
          (Math.abs(
            estimate.totalRangeGainValue - best.result.totalRangeGainValue,
          ) <= 1e-9 &&
            (probability >
              (best.result.completionProbability ?? 0) + 1e-9 ||
              (Math.abs(
                probability - (best.result.completionProbability ?? 0),
              ) <= 1e-9 &&
                (estimate.estimate.expectedTotalPp ?? Infinity) <
                  (best.result.estimate.expectedTotalPp ?? Infinity))))
        ) {
          best = {
            path,
            minAttribute,
            minAttack,
            result: estimate,
          };
        }
      }
    }
    result[path] = best;
  }
  return result;
}
