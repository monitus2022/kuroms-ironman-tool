import { formatNumber } from '../format';
import {
  estimateScsOutcomeSet,
  scsBudgetCompletionProbability,
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
  SCS_TOTAL_OUTCOMES,
  type ScsOutcome,
  type ScsThresholdEstimate,
} from './scs';
import type { ScsConfidenceTarget, ScsTier } from './types';

export interface ScsOutcomeWithRange extends ScsOutcome {
  rangeGain: number;
  rangeGainPercent: number;
}

export interface ScsPolicyCandidate {
  key: string;
  acceptedIds: string[];
  acceptedOutcomes: ScsOutcomeWithRange[];
  acceptedCount: number;
  estimate: ScsThresholdEstimate;
  averageGainValue: number;
  averageGainPercent: number;
  totalGainValue: number;
  totalGainPercent: number;
  minPercentOfMax: number;
  valueThreshold: { minAttribute: number; minAttack: number } | null;
  rankThreshold: number | null;
}

export interface ScsAdvisorRecommendation {
  confidence: ScsConfidenceTarget;
  candidate: ScsPolicyCandidate;
  completionProbability: number;
}

export interface ScsTotalRangeGain {
  totalGainValue: number;
  totalGainPercent: number;
}

export type ScsTotalGainProjector = (
  averageAttribute: number,
  averageAttack: number,
) => ScsTotalRangeGain;

export const SCS_CONFIDENCE_TARGETS: ScsConfidenceTarget[] = [50, 80, 90, 95];
export const SCS_MINMAX_MAX_TOP_N = 6;
export const SCS_MINMAX_DEFAULT_TOP_N = 4;

export interface ScsMinmaxRow {
  rank: number;
  addedOutcome: ScsOutcomeWithRange;
  acceptedOutcomes: ScsOutcomeWithRange[];
  estimate: ScsThresholdEstimate;
  averageGainValue: number;
  averageGainPercent: number;
  totalGainValue: number;
  totalGainPercent: number;
}

export function buildScsMinmaxRows(
  outcomes: ScsOutcomeWithRange[],
  tier: ScsTier,
  slots: number,
  maxRank: number,
  projectTotalGain: ScsTotalGainProjector,
): ScsMinmaxRow[] {
  const safeSlots = Math.max(0, slots);
  const sorted = [...outcomes].sort(
    (a, b) =>
      b.rangeGain - a.rangeGain ||
      b.attribute - a.attribute ||
      b.attack - a.attack,
  );
  const count = Math.min(
    sorted.length,
    SCS_MINMAX_MAX_TOP_N,
    Math.max(1, Math.round(maxRank)),
  );
  if (count <= 0) return [];
  return Array.from({ length: count }, (_, index) => {
    const rank = index + 1;
    const acceptedOutcomes = sorted.slice(0, rank);
    const estimate = estimateScsOutcomeSet(tier, acceptedOutcomes, safeSlots);
    const averageGainValue =
      acceptedOutcomes.reduce((sum, outcome) => sum + outcome.rangeGain, 0) /
      acceptedOutcomes.length;
    const averageGainPercent =
      acceptedOutcomes.reduce((sum, outcome) => sum + outcome.rangeGainPercent, 0) /
      acceptedOutcomes.length;
    const totalGain = projectTotalGain(
      estimate.averageAttribute,
      estimate.averageAttack,
    );
    return {
      rank,
      addedOutcome: acceptedOutcomes[acceptedOutcomes.length - 1],
      acceptedOutcomes,
      estimate,
      averageGainValue,
      averageGainPercent,
      totalGainValue: totalGain.totalGainValue,
      totalGainPercent: totalGain.totalGainPercent,
    };
  });
}

export function buildScsPolicyCandidates(
  outcomes: ScsOutcomeWithRange[],
  tier: ScsTier,
  slots: number,
  projectTotalGain: ScsTotalGainProjector,
): ScsPolicyCandidate[] {
  const safeSlots = Math.max(0, slots);
  const maxGain = Math.max(0, ...outcomes.map((outcome) => outcome.rangeGain));
  const sorted = [...outcomes].sort(
    (a, b) =>
      b.rangeGain - a.rangeGain ||
      b.attribute - a.attribute ||
      b.attack - a.attack,
  );
  const byKey = new Map<string, ScsPolicyCandidate>();

  const register = (
    selected: ScsOutcomeWithRange[],
    meta: {
      valueThreshold?: { minAttribute: number; minAttack: number };
      rankThreshold?: number;
    },
  ) => {
    if (selected.length === 0) return;
    const ids = selected.map((outcome) => outcome.id).sort();
    const key = ids.join(',');
    const existing = byKey.get(key);
    if (existing) {
      if (meta.valueThreshold && !existing.valueThreshold) {
        existing.valueThreshold = meta.valueThreshold;
      }
      if (meta.rankThreshold !== undefined && existing.rankThreshold === null) {
        existing.rankThreshold = meta.rankThreshold;
      }
      return;
    }
    const estimate = estimateScsOutcomeSet(tier, selected, safeSlots);
    const averageGainValue =
      selected.reduce((sum, outcome) => sum + outcome.rangeGain, 0) /
      selected.length;
    const averageGainPercent =
      selected.reduce((sum, outcome) => sum + outcome.rangeGainPercent, 0) /
      selected.length;
    const minPercentOfMax =
      maxGain > 0
        ? Math.min(
            ...selected.map((outcome) =>
              ((outcome.rangeGain ?? 0) / maxGain) * 100,
            ),
          )
        : 0;
    const totalGain = projectTotalGain(
      estimate.averageAttribute,
      estimate.averageAttack,
    );
    byKey.set(key, {
      key,
      acceptedIds: ids,
      acceptedOutcomes: selected,
      acceptedCount: selected.length,
      estimate,
      averageGainValue,
      averageGainPercent,
      totalGainValue: totalGain.totalGainValue,
      totalGainPercent: totalGain.totalGainPercent,
      minPercentOfMax,
      valueThreshold: meta.valueThreshold ?? null,
      rankThreshold: meta.rankThreshold ?? null,
    });
  };

  for (let count = 1; count <= SCS_TOTAL_OUTCOMES; count += 1) {
    register(sorted.slice(0, count), { rankThreshold: count });
  }
  for (const minAttribute of SCS_ATTRIBUTE_VALUES) {
    for (const minAttack of SCS_ATTACK_VALUES) {
      register(
        outcomes.filter(
          (outcome) =>
            outcome.attribute >= minAttribute && outcome.attack >= minAttack,
        ),
        { valueThreshold: { minAttribute, minAttack } },
      );
    }
  }

  return Array.from(byKey.values());
}

export function getScsCompletionProbabilityByAcceptedCount(
  tier: ScsTier,
  slots: number,
  budget: number,
): Array<number | null> {
  const result: Array<number | null> = Array(SCS_TOTAL_OUTCOMES + 1).fill(null);
  if (!(budget > 0) || !(slots > 0)) return result;
  for (let count = 1; count <= SCS_TOTAL_OUTCOMES; count += 1) {
    result[count] = scsBudgetCompletionProbability(
      tier,
      count / SCS_TOTAL_OUTCOMES,
      slots,
      budget,
    );
  }
  return result;
}

export function getScsAdvisorRecommendations(
  candidates: ScsPolicyCandidate[],
  probabilityByCount: Array<number | null>,
): ScsAdvisorRecommendation[] {
  const recommendations: ScsAdvisorRecommendation[] = [];
  for (const confidence of SCS_CONFIDENCE_TARGETS) {
    const required = confidence / 100;
    let best: ScsAdvisorRecommendation | null = null;
    for (const candidate of candidates) {
      const probability = probabilityByCount[candidate.acceptedCount];
      if (probability === null || probability + 1e-12 < required) continue;
      if (
        best === null ||
        candidate.totalGainValue > best.candidate.totalGainValue + 1e-9 ||
        (Math.abs(candidate.totalGainValue - best.candidate.totalGainValue) <=
          1e-9 &&
          (probability > best.completionProbability + 1e-9 ||
            (Math.abs(probability - best.completionProbability) <= 1e-9 &&
              (candidate.estimate.expectedTotalPp ?? Infinity) <
                (best.candidate.estimate.expectedTotalPp ?? Infinity))))
      ) {
        best = { confidence, candidate, completionProbability: probability };
      }
    }
    if (best) recommendations.push(best);
  }
  return recommendations;
}

export function formatScsPolicyCandidate(
  candidate: {
    valueThreshold: { minAttribute: number; minAttack: number } | null;
    rankThreshold: number | null;
    minPercentOfMax: number;
    acceptedCount: number;
  },
  metricLabel = 'range',
): { primary: string; detail: string | null } {
  if (candidate.valueThreshold) {
    const { minAttribute, minAttack } = candidate.valueThreshold;
    const detailParts: string[] = [];
    if (candidate.rankThreshold !== null) {
      detailParts.push(`Top ${candidate.rankThreshold} by ${metricLabel} gain`);
    }
    detailParts.push(`≥ ${formatNumber(candidate.minPercentOfMax, 2)}% of max`);
    return {
      primary: `+${minAttribute}/+${minAttack} or better`,
      detail: detailParts.join(' · '),
    };
  }
  if (candidate.rankThreshold !== null) {
    return {
      primary: `Top ${candidate.rankThreshold} by ${metricLabel} gain`,
      detail: `≥ ${formatNumber(candidate.minPercentOfMax, 2)}% of max`,
    };
  }
  return {
    primary: `${candidate.acceptedCount}/66 outcomes`,
    detail: `≥ ${formatNumber(candidate.minPercentOfMax, 2)}% of max`,
  };
}
