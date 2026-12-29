import { useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import { getClassDef, getWeaponWithMultiplier, STAT_LABELS } from '../data/classes';
import { getSavedFarmingRate } from '../domain/farmingRate';
import {
  calculateDamageRange,
  calculateWeaponAttackMultiplier,
  toNum,
} from '../domain/formula';
import {
  acceptedScsOutcomes,
  allScsOutcomes,
  calculateProjectedScsRange,
  calculateScsOutcomeRangeGain,
  estimateScsOutcomeSet,
  estimateScsThreshold,
  filterScsOutcomesByPercentOfMax,
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
  SCS_TIERS,
  SCS_TOTAL_OUTCOMES,
  scsBudgetCompletionProbability,
} from '../domain/scs';
import {
  buildScsPolicyCandidates,
  formatScsPolicyCandidate,
  getScsAdvisorRecommendations,
  getScsCompletionProbabilityByAcceptedCount,
} from '../domain/scsAdvisor';
import type {
  AppState,
  Num,
  ScsState,
  ScsThresholdMode,
} from '../domain/types';
import { calculateWatkStatReference } from '../domain/scsRatios';
import { formatNumber } from '../format';
import type { ScsPolicyTone } from './ScsBudgetAdvisorCard';

export function formatPp(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, 0)} PP`;
}

interface ScsTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

interface ScsTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

export const MAX_PERCENT_HELP =
  'Percentage of the +20/10 outcome (perfect +20 main stat / +10 Watt) range increase for your saved character. Example: if +20/10 adds +1,420 range, 90% of max accepts outcomes adding at least +1,278 range. The same % can mean different rolls for different characters.';

export type PinnedImpactSource =
  | 'thresholdA'
  | 'thresholdB'
  | 'activeRank'
  | 'activeValue'
  | 'activeMaxPercent';

export function useScsTabModel({ state, setState }: ScsTabProps) {
  const { character, scs } = state;
  const [outcomeDisplayMode, setOutcomeDisplayMode] = useState<
    'range' | 'maxPercent'
  >('range');
  const [hoveredOutcome, setHoveredOutcome] = useState<{
    attribute: number;
    attack: number;
  } | null>(null);
  const [showRankMarkers, setShowRankMarkers] = useState(true);
  const [showValueMarkers, setShowValueMarkers] = useState(true);
  const [showPercentMarkers, setShowPercentMarkers] = useState(true);
  const [scsSubTab, setScsSubTab] = useState<'results' | 'deepDive'>('results');
  const [pinnedImpactSource, setPinnedImpactSource] =
    useState<PinnedImpactSource | null>(null);
  const [gridNotice, setGridNotice] = useState<{
    label: string;
    tone: ScsPolicyTone;
  } | null>(null);
  const classDef = getClassDef(character.classKey);
  const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
  const baselineRange = calculateDamageRange(
    character.stats,
    classDef,
    weapon.multiplier,
    toNum(character.weaponAttack),
    toNum(character.masteryPercent),
  );
  const watkMultiplier = calculateWeaponAttackMultiplier(character);
  const hasRangeStats =
    toNum(character.weaponAttack) > 0 &&
    toNum(character.stats[classDef.mainStat]) > 0;

  const outcomes = allScsOutcomes();
  const outcomeGains = new Map(
    outcomes.map((outcome) => {
      const result = calculateScsOutcomeRangeGain(
        character,
        classDef,
        weapon,
        outcome,
        baselineRange,
      );
      return [
        outcome.id,
        {
          rangeGain: result.newRange.avg - baselineRange.avg,
          rangeGainPercent: result.rangeGainPercent,
        },
      ];
    }),
  );
  const gainById = new Map(
    Array.from(outcomeGains.entries()).map(([id, gain]) => [id, gain.rangeGainPercent]),
  );
  const rangeGainById = new Map(
    Array.from(outcomeGains.entries()).map(([id, gain]) => [id, gain.rangeGain]),
  );
  const maxRangeGain = Math.max(...Array.from(rangeGainById.values()));
  const selectOutcomesByPercentOfMax = (percent: number) =>
    hasRangeStats
      ? filterScsOutcomesByPercentOfMax(
          outcomes,
          (outcome) => rangeGainById.get(outcome.id) ?? 0,
          percent,
        )
      : [];
  const relativeMaxById = new Map(
    outcomes.map((outcome) => {
      const gain = rangeGainById.get(outcome.id) ?? 0;
      return [
        outcome.id,
        maxRangeGain > 0 ? (gain / maxRangeGain) * 100 : 0,
      ];
    }),
  );
  const displayedGainById =
    outcomeDisplayMode === 'range' ? rangeGainById : relativeMaxById;
  const maxDisplayedGain = Math.max(...Array.from(displayedGainById.values()));
  const tierConfig = SCS_TIERS[scs.tier];
  const slots = Math.max(0, Math.floor(toNum(scs.slots)));
  const minAttribute = Math.min(
    SCS_ATTRIBUTE_VALUES[SCS_ATTRIBUTE_VALUES.length - 1],
    Math.max(SCS_ATTRIBUTE_VALUES[0], Math.round(scs.minAttribute)),
  );
  const minAttack = Math.min(
    SCS_ATTACK_VALUES[SCS_ATTACK_VALUES.length - 1],
    Math.max(SCS_ATTACK_VALUES[0], Math.round(scs.minAttack)),
  );
  const threshold = estimateScsThreshold(scs.tier, minAttribute, minAttack, slots);
  const maxPercentThreshold = Math.min(
    100,
    Math.max(0, toNum(scs.maxPercentThreshold)),
  );
  const maxPercentOutcomes = selectOutcomesByPercentOfMax(maxPercentThreshold);
  const maxPercentAcceptedOutcomeIds = maxPercentOutcomes.map(
    (outcome) => outcome.id,
  );
  const maxPercentAcceptedIdSet = new Set(maxPercentAcceptedOutcomeIds);
  const savedFarmingRate = getSavedFarmingRate(state);
  const farmingPpHour = savedFarmingRate.ppPerHour;
  const farmingRateLabel = savedFarmingRate.label;
  const budget = toNum(scs.budget);

  const rankedOutcomes = outcomes
    .map((outcome) => ({
      ...outcome,
      rangeGain: rangeGainById.get(outcome.id) ?? 0,
      rangeGainPercent: gainById.get(outcome.id) ?? 0,
    }))
    .sort(
      (a, b) =>
        b.rangeGain - a.rangeGain ||
        b.attribute - a.attribute ||
        b.attack - a.attack,
    );
  const rankById = new Map(
    rankedOutcomes.map((outcome, index) => [outcome.id, index + 1]),
  );
  const rankCount = Math.min(
    SCS_TOTAL_OUTCOMES,
    Math.max(1, Math.round(toNum(scs.rankThreshold) || 1)),
  );

  const updateScs = (patch: Partial<ScsState>) => {
    setState((prev) => ({ ...prev, scs: { ...prev.scs, ...patch } }));
  };
  const updateCharacter = (patch: Partial<AppState['character']>) => {
    setState((prev) => ({
      ...prev,
      character: { ...prev.character, ...patch },
    }));
  };

  const clampAttribute = (value: number) =>
    Math.min(
      SCS_ATTRIBUTE_VALUES[SCS_ATTRIBUTE_VALUES.length - 1],
      Math.max(SCS_ATTRIBUTE_VALUES[0], Math.round(value)),
    );
  const clampAttack = (value: number) =>
    Math.min(
      SCS_ATTACK_VALUES[SCS_ATTACK_VALUES.length - 1],
      Math.max(SCS_ATTACK_VALUES[0], Math.round(value)),
    );
  const clampRank = (value: Num) =>
    Math.min(SCS_TOTAL_OUTCOMES, Math.max(1, Math.round(toNum(value) || 1)));

  const buildCompareThreshold = (
    mode: ScsThresholdMode,
    minAttrInput: number,
    minAttInput: number,
    rankInput: Num,
    maxPercentInput: Num,
  ) => {
    const attr = clampAttribute(minAttrInput);
    const att = clampAttack(minAttInput);
    const rank = clampRank(rankInput);
    const maxPercent = Math.min(100, Math.max(0, toNum(maxPercentInput)));
    const selected =
      mode === 'rank'
        ? rankedOutcomes.slice(0, rank)
        : mode === 'maxPercent'
          ? selectOutcomesByPercentOfMax(maxPercent)
          : acceptedScsOutcomes(attr, att);
    const estimate = estimateScsOutcomeSet(scs.tier, selected, slots);
    const averageGain =
      selected.length > 0
        ? selected.reduce((sum, outcome) => sum + (gainById.get(outcome.id) ?? 0), 0) /
          selected.length
        : 0;
    const averageGainValue =
      selected.length > 0
        ? selected.reduce(
            (sum, outcome) => sum + (rangeGainById.get(outcome.id) ?? 0),
            0,
          ) / selected.length
        : 0;
    const budgetProb =
      budget > 0 && slots > 0 && estimate.probability > 0
        ? scsBudgetCompletionProbability(scs.tier, estimate.probability, slots, budget)
        : null;
    const farmTime =
      farmingPpHour > 0 && estimate.expectedTotalPp !== null && slots > 0
        ? estimate.expectedTotalPp / farmingPpHour
        : null;
    return {
      mode,
      minAttribute: attr,
      minAttack: att,
      rank,
      maxPercent,
      selectedCount: selected.length,
      selectedOutcomes: selected,
      estimate,
      averageGain,
      averageGainValue,
      budgetProb,
      farmTime,
    };
  };
  const compareA = buildCompareThreshold(
    scs.compareAMode,
    scs.compareAMinAttribute,
    scs.compareAMinAttack,
    scs.compareARank,
    scs.compareAMaxPercent,
  );
  const compareB = buildCompareThreshold(
    scs.compareBMode,
    scs.compareBMinAttribute,
    scs.compareBMinAttack,
    scs.compareBRank,
    scs.compareBMaxPercent,
  );
  const compareLabel = (threshold: typeof compareA) =>
    threshold.mode === 'rank'
      ? `Top ${threshold.rank}`
      : threshold.mode === 'maxPercent'
        ? `≥ ${formatNumber(threshold.maxPercent, 2)}% of max`
        : `+${threshold.minAttribute}/+${threshold.minAttack}`;
  const formatGainPerPp = (threshold: typeof compareA) => {
    const pp = threshold.estimate.expectedPerScrollPp;
    if (pp === null || !(pp > 0)) return '—';
    const gainPerTenThousandPp = (threshold.averageGainValue / pp) * 10_000;
    return `+${formatNumber(gainPerTenThousandPp, 2)} / 10,000 PP`;
  };
  const thresholdOptions: Array<{
    minAttribute: number;
    minAttack: number;
    acceptedCount: number;
    probability: number;
    averageAttribute: number;
    averageAttack: number;
    averageGain: number;
    expectedPerScrollPp: number | null;
    expectedTotalPp: number | null;
  }> = [];
  for (const attr of SCS_ATTRIBUTE_VALUES) {
    for (const att of SCS_ATTACK_VALUES) {
      const estimate = estimateScsThreshold(scs.tier, attr, att, slots);
      const acceptedOutcomes = acceptedScsOutcomes(attr, att);
      const averageGain =
        acceptedOutcomes.length > 0
          ? acceptedOutcomes.reduce(
              (sum, outcome) => sum + (gainById.get(outcome.id) ?? 0),
              0,
            ) / acceptedOutcomes.length
          : 0;
      thresholdOptions.push({
        minAttribute: attr,
        minAttack: att,
        acceptedCount: estimate.acceptedCount,
        probability: estimate.probability,
        averageAttribute: estimate.averageAttribute,
        averageAttack: estimate.averageAttack,
        averageGain,
        expectedPerScrollPp: estimate.expectedPerScrollPp,
        expectedTotalPp: estimate.expectedTotalPp,
      });
    }
  }
  thresholdOptions.sort(
    (a, b) =>
      (b.expectedPerScrollPp ?? -Infinity) - (a.expectedPerScrollPp ?? -Infinity),
  );

  const mainStatLabel = STAT_LABELS[classDef.mainStat];
  const rankAcceptedOutcomeIds = rankedOutcomes
    .slice(0, rankCount)
    .map((outcome) => outcome.id);
  const valueAcceptedOutcomeIds = acceptedScsOutcomes(minAttribute, minAttack).map(
    (outcome) => outcome.id,
  );

  const projectAverageRollRange = (
    averageAttribute: number,
    averageAttack: number,
  ) => {
    const projection = calculateProjectedScsRange(
      character,
      classDef,
      weapon,
      baselineRange,
      averageAttribute,
      averageAttack,
      slots,
    );
    return {
      totalGainValue: projection.rangeGainValue,
      totalGainPercent: projection.rangeGainPercent,
    };
  };
  const policyCandidates = buildScsPolicyCandidates(
    rankedOutcomes,
    scs.tier,
    slots,
    projectAverageRollRange,
  );
  const completionProbabilityByCount = getScsCompletionProbabilityByAcceptedCount(
    scs.tier,
    slots,
    budget,
  );
  const advisorRecommendations = getScsAdvisorRecommendations(
    policyCandidates,
    completionProbabilityByCount,
  );
  const recommendedCandidate =
    advisorRecommendations.find(
      (recommendation) => recommendation.confidence === scs.advisorConfidence,
    )?.candidate ?? null;
  const recommendationAvailable = Boolean(
    hasRangeStats && budget > 0 && slots > 0 && recommendedCandidate,
  );
  const minmaxTopN = Math.min(
    6,
    Math.max(1, Math.round(toNum(scs.minmaxTopN) || 4)),
  );
  const advisorImpactPolicyConfig = (() => {
    if (scs.advisorGoal === 'minmax') {
      const outcomes = !hasRangeStats
        ? []
        : rankedOutcomes.slice(0, minmaxTopN);
      return {
        source: 'advisor' as const,
        sourceLabel: null,
        label: `Advisor Min-Max chase (Top ${minmaxTopN} by range gain)`,
        detail: `Accepts only the top ${minmaxTopN} outcome${minmaxTopN === 1 ? '' : 's'}.`,
        outcomes,
        available: outcomes.length > 0 && slots > 0,
        tone: 'rank' as const,
      };
    }
    if (scs.advisorMode === 'fixed') {
      const targetAttribute = clampAttribute(scs.advisorTargetMinAttribute);
      const targetAttack = clampAttack(scs.advisorTargetMinAttack);
      const targetRank = clampRank(scs.advisorTargetRank);
      const targetPercent = Math.min(
        100,
        Math.max(0, toNum(scs.advisorTargetMaxPercent)),
      );
      const outcomes = !hasRangeStats
        ? []
        : scs.advisorTargetMode === 'value'
          ? rankedOutcomes.filter(
              (outcome) =>
                outcome.attribute >= targetAttribute &&
                outcome.attack >= targetAttack,
            )
          : scs.advisorTargetMode === 'rank'
            ? rankedOutcomes.slice(0, targetRank)
            : selectOutcomesByPercentOfMax(targetPercent);
      const label =
        scs.advisorTargetMode === 'value'
          ? `+${targetAttribute}/+${targetAttack} or better`
          : scs.advisorTargetMode === 'rank'
            ? `Top ${targetRank} by range gain`
            : `≥ ${formatNumber(targetPercent, 2)}% of max`;
      return {
        source: 'advisor' as const,
        sourceLabel: null,
        label: `Advisor fixed target (${label})`,
        detail: null,
        outcomes,
        available: outcomes.length > 0 && slots > 0,
        tone:
          scs.advisorTargetMode === 'rank'
            ? ('rank' as const)
            : scs.advisorTargetMode === 'maxPercent'
              ? ('percent' as const)
              : ('value' as const),
      };
    }
    const labelInfo =
      recommendedCandidate && recommendationAvailable
        ? formatScsPolicyCandidate(recommendedCandidate)
        : null;
    return {
      source: 'advisor' as const,
      sourceLabel: null,
      label:
        recommendationAvailable && labelInfo
          ? `Advisor recommendation (${labelInfo.primary})`
          : 'Advisor recommendation',
      detail:
        recommendationAvailable && labelInfo
          ? labelInfo.detail
          : 'Enter a valid budget, slots, and character stats, or switch the Advisor to Fixed target above.',
      outcomes:
        recommendationAvailable && recommendedCandidate
          ? recommendedCandidate.acceptedOutcomes
          : [],
      available: Boolean(
        recommendationAvailable && recommendedCandidate && slots > 0,
      ),
      tone: recommendedCandidate?.valueThreshold
        ? ('value' as const)
        : recommendedCandidate?.rankThreshold !== null &&
            recommendedCandidate?.rankThreshold !== undefined
          ? ('rank' as const)
          : ('percent' as const),
    };
  })();

  const batchImpactPolicyConfig = (() => {
    if (scs.batchMode === 'threshold') {
      const batchAttribute = clampAttribute(scs.batchMinAttribute);
      const batchAttack = clampAttack(scs.batchMinAttack);
      const outcomes = !hasRangeStats
        ? []
        : rankedOutcomes.filter(
            (outcome) =>
              outcome.attribute >= batchAttribute &&
              outcome.attack >= batchAttack,
          );
      return {
        source: 'planner' as const,
        sourceLabel: 'Batch Planner',
        label: `Strict threshold +${batchAttribute}/+${batchAttack} or better`,
        detail: 'Strict path selected in Step 2',
        outcomes,
        available: outcomes.length > 0 && slots > 0,
        tone: 'value' as const,
      };
    }
    const batchTopN = Math.min(
      SCS_TOTAL_OUTCOMES,
      Math.max(1, Math.round(toNum(scs.batchTopN) || 10)),
    );
    const outcomes = !hasRangeStats
      ? []
      : rankedOutcomes.slice(0, batchTopN);
    return {
      source: 'planner' as const,
      sourceLabel: 'Batch Planner',
      label: `Top ${batchTopN} by range gain`,
      detail: 'Loose path selected in Step 2',
      outcomes,
      available: outcomes.length > 0 && slots > 0,
      tone: 'rank' as const,
    };
  })();

  const pinnedImpactPolicyConfig = pinnedImpactSource
    ? (() => {
        if (
          pinnedImpactSource === 'thresholdA' ||
          pinnedImpactSource === 'thresholdB'
        ) {
          const isA = pinnedImpactSource === 'thresholdA';
          const threshold = isA ? compareA : compareB;
          return {
            source: 'deepDive' as const,
            sourceLabel: isA ? 'Threshold A' : 'Threshold B',
            label: `Threshold ${isA ? 'A' : 'B'} (${compareLabel(threshold)})`,
            detail: null,
            outcomes: threshold.selectedOutcomes,
            available: threshold.selectedOutcomes.length > 0,
            tone:
              threshold.mode === 'rank'
                ? ('rank' as const)
                : threshold.mode === 'maxPercent'
                  ? ('percent' as const)
                  : ('value' as const),
          };
        }
        if (pinnedImpactSource === 'activeRank') {
          const outcomes = rankedOutcomes.slice(0, rankCount);
          return {
            source: 'deepDive' as const,
            sourceLabel: 'Active rank',
            label: `Active rank (Top ${rankCount})`,
            detail: null,
            outcomes,
            available: outcomes.length > 0,
            tone: 'rank' as const,
          };
        }
        if (pinnedImpactSource === 'activeValue') {
          const outcomes = acceptedScsOutcomes(minAttribute, minAttack);
          return {
            source: 'deepDive' as const,
            sourceLabel: 'Active value',
            label: `Active value (+${minAttribute}/+${minAttack})`,
            detail: null,
            outcomes,
            available: outcomes.length > 0,
            tone: 'value' as const,
          };
        }
        return {
          source: 'deepDive' as const,
          sourceLabel: 'Active % of max',
          label: `Active % of max (≥ ${formatNumber(maxPercentThreshold, 2)}%)`,
          detail: null,
          outcomes: maxPercentOutcomes,
          available: maxPercentOutcomes.length > 0,
          tone: 'percent' as const,
        };
      })()
    : null;
  const impactPolicyConfig =
    pinnedImpactPolicyConfig ?? batchImpactPolicyConfig;
  const pinImpactPolicy = (source: PinnedImpactSource) => {
    setPinnedImpactSource(source);
    setScsSubTab('results');
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document
          .querySelector('.scs-impact-card')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  };
  const clearPinnedImpactPolicy = () => setPinnedImpactSource(null);
  const scrollToDeepDiveTop = () => {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document
          .querySelector('#scs-deepdive-panel')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  };
  const openDeepDive = () => {
    setScsSubTab('deepDive');
    scrollToDeepDiveTop();
  };
  const openOutcomesTable = () => {
    setScsSubTab('deepDive');
    scrollToDeepDiveTop();
  };
  const viewAcceptedOnGrid = (label: string, tone: ScsPolicyTone) => {
    setGridNotice({ label, tone });
    setShowRankMarkers(tone === 'rank');
    setShowValueMarkers(tone === 'value');
    setShowPercentMarkers(tone === 'percent');
    setScsSubTab('deepDive');
    scrollToDeepDiveTop();
  };

  const rollCheckAttribute = Math.min(
    20,
    Math.max(10, Math.round(scs.rollCheckAttribute || 20)),
  );
  const rollCheckAttack = Math.min(
    10,
    Math.max(5, Math.round(scs.rollCheckAttack || 9)),
  );
  const rollCheckOutcomeId = `${rollCheckAttribute}/${rollCheckAttack}`;
  const rollCheckGain = outcomeGains.get(rollCheckOutcomeId) ?? {
    rangeGain: 0,
    rangeGainPercent: 0,
  };
  const rollCheckRank = hasRangeStats
    ? rankById.get(rollCheckOutcomeId) ?? null
    : null;
  const rollCheckPolicyAcceptedIds = new Set(
    impactPolicyConfig.outcomes.map((outcome) => outcome.id),
  );
  const rollCheckPolicyAccepts = impactPolicyConfig.available
    ? rollCheckPolicyAcceptedIds.has(rollCheckOutcomeId)
    : null;
  const rollCheckPercentOfMax =
    maxRangeGain > 0 ? (rollCheckGain.rangeGain / maxRangeGain) * 100 : 0;
  const watkStatReference = calculateWatkStatReference(state);

  return {
    state,
    character,
    scs,
    outcomeDisplayMode,
    setOutcomeDisplayMode,
    hoveredOutcome,
    setHoveredOutcome,
    showRankMarkers,
    setShowRankMarkers,
    showValueMarkers,
    setShowValueMarkers,
    showPercentMarkers,
    setShowPercentMarkers,
    scsSubTab,
    setScsSubTab,
    pinnedImpactSource,
    setPinnedImpactSource,
    gridNotice,
    setGridNotice,
    classDef,
    weapon,
    baselineRange,
    watkMultiplier,
    hasRangeStats,
    outcomes,
    outcomeGains,
    gainById,
    rangeGainById,
    maxRangeGain,
    selectOutcomesByPercentOfMax,
    relativeMaxById,
    displayedGainById,
    maxDisplayedGain,
    tierConfig,
    slots,
    minAttribute,
    minAttack,
    threshold,
    thresholdOptions,
    maxPercentThreshold,
    maxPercentOutcomes,
    maxPercentAcceptedOutcomeIds,
    maxPercentAcceptedIdSet,
    savedFarmingRate,
    farmingPpHour,
    farmingRateLabel,
    budget,
    rankedOutcomes,
    rankById,
    rankCount,
    updateScs,
    updateCharacter,
    clampAttribute,
    clampAttack,
    clampRank,
    buildCompareThreshold,
    compareA,
    compareB,
    compareLabel,
    formatGainPerPp,
    mainStatLabel,
    rankAcceptedOutcomeIds,
    valueAcceptedOutcomeIds,
    projectAverageRollRange,
    policyCandidates,
    completionProbabilityByCount,
    advisorRecommendations,
    recommendedCandidate,
    recommendationAvailable,
    minmaxTopN,
    advisorImpactPolicyConfig,
    pinnedImpactPolicyConfig,
    impactPolicyConfig,
    pinImpactPolicy,
    clearPinnedImpactPolicy,
    scrollToDeepDiveTop,
    openDeepDive,
    openOutcomesTable,
    viewAcceptedOnGrid,
    rollCheckAttribute,
    rollCheckAttack,
    rollCheckOutcomeId,
    rollCheckGain,
    rollCheckRank,
    rollCheckPolicyAcceptedIds,
    rollCheckPolicyAccepts,
    rollCheckPercentOfMax,
    watkStatReference,
  };
}

export type ScsTabModel = ReturnType<typeof useScsTabModel>;
