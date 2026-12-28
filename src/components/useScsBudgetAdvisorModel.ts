import { useState } from 'react';
import {
  estimateScsOutcomeSet,
  estimateScsThreshold,
  filterScsOutcomesByPercentOfMax,
  scsBudgetCompletionProbability,
  scsRequiredBudgetForConfidence,
  SCS_TIERS,
  SCS_TOTAL_OUTCOMES,
} from '../domain/scs';
import {
  buildScsMinmaxRows,
  formatScsPolicyCandidate,
  SCS_CONFIDENCE_TARGETS,
  SCS_MINMAX_MAX_TOP_N,
  type ScsAdvisorRecommendation,
  type ScsOutcomeWithRange,
  type ScsPolicyCandidate,
  type ScsTotalGainProjector,
} from '../domain/scsAdvisor';
import { toNum } from '../domain/formula';
import type {
  Num,
  ScsState,
  ScsTier,
} from '../domain/types';
import { formatNumber } from '../format';

export type ScsPolicyTone = 'rank' | 'value' | 'percent';

export const MAX_PERCENT_HELP =
  'Percentage of the +20/10 outcome (perfect +20 main stat / +10 Watt) range increase for your saved character. Example: if +20/10 adds +1,420 range, 90% of max accepts outcomes adding at least +1,278 range. The same % can mean different rolls for different characters.';

export interface ScsBudgetAdvisorCardProps {
  scs: ScsState;
  tier: ScsTier;
  slots: number;
  effectiveBudget: number;
  farmingPpHour: number;
  farmingRateLabel: string;
  hasRangeStats: boolean;
  mainStatLabel: string;
  outcomes: ScsOutcomeWithRange[];
  candidates: ScsPolicyCandidate[];
  recommendations: ScsAdvisorRecommendation[];
  projectTotalRangeGain: ScsTotalGainProjector;
  onUpdate: (patch: Partial<ScsState>) => void;
  onViewAcceptedOnGrid?: (label: string, tone: ScsPolicyTone) => void;
}

export function formatPp(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, 0)} PP`;
}

function clampAttribute(value: number): number {
  return Math.min(20, Math.max(10, Math.round(value)));
}

function clampAttack(value: number): number {
  return Math.min(10, Math.max(5, Math.round(value)));
}

function clampRank(value: Num): number {
  return Math.min(SCS_TOTAL_OUTCOMES, Math.max(1, Math.round(Number(value) || 1)));
}

function clampPercent(value: Num): number {
  return Math.min(100, Math.max(0, Number(value) || 0));
}


export function useScsBudgetAdvisorModel({

  scs,
  tier,
  slots,
  effectiveBudget,
  farmingPpHour,
  farmingRateLabel,
  hasRangeStats,
  mainStatLabel,
  outcomes,
  candidates,
  recommendations,
  projectTotalRangeGain,
  onUpdate,
  onViewAcceptedOnGrid,
}: ScsBudgetAdvisorCardProps) {
  const [applyStatus, setApplyStatus] = useState<{
    policyLabel: string;
    text: string;
  } | null>(null);
  const configuration = SCS_TIERS[tier];
  const minFillCost =
    Math.max(0, slots) * (configuration.generatePp + configuration.takeoutPp);
  const hasBudget = effectiveBudget > 0;
  const hoursMode = scs.budgetMode === 'hours';
  const hoursValue = toNum(scs.budgetHours);
  const hoursUnavailable = hoursMode && hoursValue > 0 && farmingPpHour <= 0;
  const fixedMode = scs.advisorMode === 'fixed';
  const goalIsMinMax = scs.advisorGoal === 'minmax';
  const minmaxTopN = Math.min(
    SCS_MINMAX_MAX_TOP_N,
    Math.max(1, Math.round(toNum(scs.minmaxTopN) || 4)),
  );

  const sortedOutcomes = [...outcomes].sort(
    (a, b) =>
      b.rangeGain - a.rangeGain ||
      b.attribute - a.attribute ||
      b.attack - a.attack,
  );
  const minmaxRows = buildScsMinmaxRows(
    sortedOutcomes,
    tier,
    slots,
    minmaxTopN,
    projectTotalRangeGain,
  );
  const selectedMinmaxRow = minmaxRows[minmaxRows.length - 1] ?? null;
  const selectedMinmaxCompletionProbability =
    hasBudget &&
    selectedMinmaxRow &&
    slots > 0 &&
    selectedMinmaxRow.estimate.probability > 0
      ? scsBudgetCompletionProbability(
          tier,
          selectedMinmaxRow.estimate.probability,
          slots,
          effectiveBudget,
        )
      : null;
  const targetMinAttribute = clampAttribute(scs.advisorTargetMinAttribute);
  const targetMinAttack = clampAttack(scs.advisorTargetMinAttack);
  const targetRank = clampRank(scs.advisorTargetRank);
  const targetMaxPercent = clampPercent(scs.advisorTargetMaxPercent);
  const fixedTargetOutcomes = !hasRangeStats
    ? []
    : scs.advisorTargetMode === 'value'
      ? sortedOutcomes.filter(
          (outcome) =>
            outcome.attribute >= targetMinAttribute &&
            outcome.attack >= targetMinAttack,
        )
      : scs.advisorTargetMode === 'rank'
        ? sortedOutcomes.slice(0, targetRank)
        : filterScsOutcomesByPercentOfMax(
            sortedOutcomes,
            (outcome) => outcome.rangeGain,
            targetMaxPercent,
          );
  const fixedTargetStats =
    fixedTargetOutcomes.length > 0
      ? estimateScsOutcomeSet(tier, fixedTargetOutcomes, slots)
      : null;
  const fixedTargetAverageGainPercent =
    fixedTargetOutcomes.length > 0
      ? fixedTargetOutcomes.reduce(
          (sum, outcome) => sum + outcome.rangeGainPercent,
          0,
        ) / fixedTargetOutcomes.length
      : 0;
  const fixedTargetTotalGain =
    fixedTargetStats && fixedTargetOutcomes.length > 0
      ? projectTotalRangeGain(
          fixedTargetStats.averageAttribute,
          fixedTargetStats.averageAttack,
        )
      : null;
  const fixedTargetLabel =
    scs.advisorTargetMode === 'value'
      ? `+${targetMinAttribute}/+${targetMinAttack} or better`
      : scs.advisorTargetMode === 'rank'
        ? `Top ${targetRank} by range gain`
        : `≥ ${formatNumber(targetMaxPercent, 2)}% of max`;
  const fixedTargetCompletionProbability =
    fixedTargetStats && fixedTargetStats.probability > 0 && effectiveBudget > 0
      ? scsBudgetCompletionProbability(
          tier,
          fixedTargetStats.probability,
          slots,
          effectiveBudget,
        )
      : null;

  const selectedRecommendation =
    recommendations.find(
      (recommendation) => recommendation.confidence === scs.advisorConfidence,
    ) ?? null;
  const recommendedCandidate = selectedRecommendation?.candidate ?? null;
  const recommendationMeta = recommendedCandidate
    ? formatScsPolicyCandidate(recommendedCandidate)
    : null;
  const showRecommendation = Boolean(
    !goalIsMinMax &&
      !fixedMode &&
      hasRangeStats &&
      slots > 0 &&
      selectedRecommendation &&
      recommendedCandidate &&
      recommendationMeta,
  );
  const showFixedTarget = Boolean(
    !goalIsMinMax &&
      fixedMode &&
      hasRangeStats &&
      slots > 0 &&
      fixedTargetStats &&
      fixedTargetOutcomes.length > 0,
  );
  const showMinmax = Boolean(
    goalIsMinMax &&
      hasRangeStats &&
      slots > 0 &&
      selectedMinmaxRow,
  );
  const showAnyTarget = showRecommendation || showFixedTarget || showMinmax;

  const fallbackActiveValue = estimateScsThreshold(
    tier,
    scs.minAttribute,
    scs.minAttack,
    slots,
  );
  const confidenceEstimate =
    showMinmax && selectedMinmaxRow
      ? selectedMinmaxRow.estimate
      : showRecommendation && recommendedCandidate
        ? recommendedCandidate.estimate
        : showFixedTarget && fixedTargetStats
          ? fixedTargetStats
          : fallbackActiveValue;
  const confidencePolicyLabel =
    showMinmax && selectedMinmaxRow
      ? `Top ${selectedMinmaxRow.rank} by range gain`
      : showRecommendation
        ? 'the recommended policy'
        : showFixedTarget
          ? `the fixed target (${fixedTargetLabel})`
          : `the active value threshold (+${scs.minAttribute}/${scs.minAttack})`;
  const confidenceRows = SCS_CONFIDENCE_TARGETS.map((confidence) => ({
    confidence,
    pp: scsRequiredBudgetForConfidence(
      tier,
      confidenceEstimate.probability,
      slots,
      confidence / 100,
    ),
  }));
  const maxConfidencePp = Math.max(
    1,
    ...confidenceRows.map((row) => row.pp ?? 0),
  );

  let budgetMessage: string | null = null;
  let budgetMessageIsHint = false;
  if (!hasRangeStats) {
    budgetMessage =
      'Enter your character stats and Weapon attack in My Character first to rank thresholds and evaluate a fixed target.';
  } else if (slots <= 0) {
    budgetMessage = 'Enter at least one scroll slot to enable the Advisor.';
  } else if (hoursUnavailable) {
    budgetMessage =
      'Saved Farming Calculator PP/hour is unavailable. Enter farming data in Farming Calculator or use PP budget mode.';
  } else if (goalIsMinMax) {
    if (!hasBudget) {
      budgetMessageIsHint = true;
      budgetMessage =
        'Average PP costs below do not need a budget. Enter a PP budget in Inputs above to see finish chance within budget.';
    }
  } else if (fixedMode) {
    if (!showFixedTarget) {
      budgetMessage =
        'Fixed target accepts no outcomes. Adjust the target threshold.';
    } else if (!hasBudget) {
      budgetMessageIsHint = true;
      budgetMessage = hoursMode
        ? 'Enter available farming hours above to check completion chance within budget. Confidence PP costs below still apply.'
        : 'Enter a PP budget in Inputs above to check completion chance within budget. Confidence PP costs below still apply.';
    }
  } else if (!hasBudget) {
    budgetMessage = hoursMode
      ? 'Enter available farming hours above, or switch to PP budget mode.'
      : 'Enter a PP budget in Inputs above, or switch to Farming hours mode.';
  } else if (!selectedRecommendation) {
    budgetMessage =
      effectiveBudget < minFillCost
        ? `Budget is below the minimum ${formatPp(minFillCost)} needed to fill ${slots} slot${slots === 1 ? '' : 's'} even when accepting every outcome.`
        : 'No threshold reaches the selected confidence target within this budget.';
  }

  const applyRecommendation = () => {
    if (showMinmax && selectedMinmaxRow) {
      onUpdate({ rankThreshold: selectedMinmaxRow.rank });
      return;
    }
    if (showFixedTarget) {
      if (scs.advisorTargetMode === 'value') {
        onUpdate({
          minAttribute: targetMinAttribute,
          minAttack: targetMinAttack,
        });
      } else if (scs.advisorTargetMode === 'rank') {
        onUpdate({ rankThreshold: targetRank });
      } else {
        onUpdate({ maxPercentThreshold: targetMaxPercent });
      }
      return;
    }
    if (!recommendedCandidate) return;
    if (recommendedCandidate.valueThreshold) {
      onUpdate({
        minAttribute: recommendedCandidate.valueThreshold.minAttribute,
        minAttack: recommendedCandidate.valueThreshold.minAttack,
      });
    } else if (recommendedCandidate.rankThreshold !== null) {
      onUpdate({ rankThreshold: recommendedCandidate.rankThreshold });
    }
  };

  const selectedConfidenceLabel = `${scs.advisorConfidence}%`;
  const fixedTargetAvgRoll =
    fixedTargetStats !== null
      ? `+${formatNumber(fixedTargetStats.averageAttribute, 2)} ${mainStatLabel} / +${formatNumber(fixedTargetStats.averageAttack, 2)} Watt`
      : '—';
  const activePolicyLabel =
    showMinmax && selectedMinmaxRow
      ? `Top ${selectedMinmaxRow.rank} by range gain`
      : showFixedTarget
        ? fixedTargetLabel
        : showRecommendation && recommendationMeta
          ? recommendationMeta.primary
          : '';
  const activePolicyTone: ScsPolicyTone | null = showMinmax
    ? 'rank'
    : showFixedTarget
      ? scs.advisorTargetMode === 'rank'
        ? 'rank'
        : scs.advisorTargetMode === 'maxPercent'
          ? 'percent'
          : 'value'
      : showRecommendation && recommendedCandidate
        ? recommendedCandidate.valueThreshold
          ? 'value'
          : recommendedCandidate.rankThreshold !== null
            ? 'rank'
            : 'percent'
        : null;
  const visibleApplyStatus =
    applyStatus !== null && applyStatus.policyLabel === activePolicyLabel
      ? applyStatus
      : null;
  const handleApplyOnly = () => {
    if (!activePolicyLabel || !activePolicyTone) return;
    applyRecommendation();
    setApplyStatus({
      policyLabel: activePolicyLabel,
      text: `Applied ${activePolicyLabel} to Active Thresholds in Deep Dive. Use Apply & view all viable SCS combinations to open the marked grid.`,
    });
  };
  const acceptedRollOutcomes =
    showMinmax && selectedMinmaxRow
      ? selectedMinmaxRow.acceptedOutcomes
      : showRecommendation &&
          recommendedCandidate &&
          recommendedCandidate.rankThreshold !== null
        ? [...recommendedCandidate.acceptedOutcomes].sort(
            (a, b) =>
              b.rangeGain - a.rangeGain ||
              b.attribute - a.attribute ||
              b.attack - a.attack,
          )
        : showFixedTarget
          ? [...fixedTargetOutcomes].sort(
              (a, b) =>
                b.rangeGain - a.rangeGain ||
                b.attribute - a.attribute ||
                b.attack - a.attack,
            )
          : [];
  const acceptedRollCount = acceptedRollOutcomes.length;
  const acceptedRollLabel =
    showMinmax && selectedMinmaxRow
      ? acceptedRollCount === 1
        ? `Top ${selectedMinmaxRow.rank} accepts this roll:`
        : `Top ${selectedMinmaxRow.rank} accepts any of these ${acceptedRollCount} rolls:`
      : showRecommendation
        ? acceptedRollCount === 1
          ? 'Accept this roll:'
          : `Accept any of these ${acceptedRollCount} rolls:`
        : showFixedTarget && scs.advisorTargetMode === 'rank'
          ? acceptedRollCount === 1
            ? `Top ${targetRank} accepts this roll:`
            : `Top ${targetRank} accepts any of these ${acceptedRollCount} rolls:`
          : acceptedRollCount === 1
            ? 'Accept this roll:'
            : `Accept any of these ${acceptedRollCount} rolls:`;

  return {
    scs,
    tier,
    slots,
    effectiveBudget,
    farmingPpHour,
    farmingRateLabel,
    hasRangeStats,
    mainStatLabel,
    outcomes,
    candidates,
    recommendations,
    projectTotalRangeGain,
    onUpdate,
    onViewAcceptedOnGrid,
    budgetMessage,
    budgetMessageIsHint,
    applyStatus,
    setApplyStatus,
    configuration,
    minFillCost,
    hasBudget,
    hoursMode,
    hoursValue,
    hoursUnavailable,
    fixedMode,
    goalIsMinMax,
    minmaxTopN,
    sortedOutcomes,
    minmaxRows,
    selectedMinmaxRow,
    selectedMinmaxCompletionProbability,
    targetMinAttribute,
    targetMinAttack,
    targetRank,
    targetMaxPercent,
    fixedTargetOutcomes,
    fixedTargetStats,
    fixedTargetAverageGainPercent,
    fixedTargetTotalGain,
    fixedTargetLabel,
    fixedTargetCompletionProbability,
    selectedRecommendation,
    recommendedCandidate,
    recommendationMeta,
    showRecommendation,
    showFixedTarget,
    showMinmax,
    showAnyTarget,
    fallbackActiveValue,
    confidenceEstimate,
    confidencePolicyLabel,
    confidenceRows,
    maxConfidencePp,
    applyRecommendation,
    selectedConfidenceLabel,
    fixedTargetAvgRoll,
    activePolicyLabel,
    activePolicyTone,
    visibleApplyStatus,
    handleApplyOnly,
    acceptedRollOutcomes,
    acceptedRollCount,
    acceptedRollLabel,
  };
}

export type ScsBudgetAdvisorModel = ReturnType<typeof useScsBudgetAdvisorModel>;
