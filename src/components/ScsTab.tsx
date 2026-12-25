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
  ScsTier,
} from '../domain/types';
import { calculateWatkStatReference } from '../domain/scsRatios';
import { formatHours, formatNumber, formatProbabilityPercent } from '../format';
import { HelpHint } from './HelpHint';
import { RollCheckerCard } from './RollCheckerCard';
import {
  ScsBudgetAdvisorCard,
  type ScsPolicyTone,
} from './ScsBudgetAdvisorCard';
import { ScsMarketComparisonCard } from './ScsMarketComparisonCard';
import { ScsProgressionImpactCard } from './ScsProgressionImpactCard';
import { ScsSimulationCard } from './ScsSimulationCard';
import { StatWatkRatioCard } from './StatWatkRatioCard';
import { NumInput } from './NumInput';

interface ScsTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

const MAX_PERCENT_HELP =
  'Percentage of the +20/10 outcome (perfect +20 main stat / +10 Watt) range increase for your saved character. Example: if +20/10 adds +1,420 range, 90% of max accepts outcomes adding at least +1,278 range. The same % can mean different rolls for different characters.';

type PinnedImpactSource =
  | 'thresholdA'
  | 'thresholdB'
  | 'activeRank'
  | 'activeValue'
  | 'activeMaxPercent';

function formatPp(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, 0)} PP`;
}

export function ScsTab({ state, setState }: ScsTabProps) {
  const { character, scs } = state;
  const [outcomeDisplayMode, setOutcomeDisplayMode] = useState<
    'roll' | 'range' | 'percent' | 'maxPercent'
  >('roll');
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
    outcomeDisplayMode === 'range' || outcomeDisplayMode === 'roll'
      ? rangeGainById
      : outcomeDisplayMode === 'percent'
        ? gainById
        : relativeMaxById;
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
  const budget =
    scs.budgetMode === 'hours'
      ? farmingPpHour > 0
        ? toNum(scs.budgetHours) * farmingPpHour
        : 0
      : toNum(scs.budget);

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

  const policyCandidates = buildScsPolicyCandidates(
    rankedOutcomes,
    scs.tier,
    slots,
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
    pinnedImpactPolicyConfig ?? advisorImpactPolicyConfig;
  const pinImpactPolicy = (source: PinnedImpactSource) => {
    setPinnedImpactSource(source);
    setScsSubTab('results');
  };
  const clearPinnedImpactPolicy = () => setPinnedImpactSource(null);
  const openOutcomesTable = () => {
    setScsSubTab('deepDive');
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document
          .querySelector('.scs-outcomes-card')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  };
  const viewAcceptedOnGrid = (label: string, tone: ScsPolicyTone) => {
    setGridNotice({ label, tone });
    setShowRankMarkers(tone === 'rank');
    setShowValueMarkers(tone === 'value');
    setShowPercentMarkers(tone === 'percent');
    setScsSubTab('deepDive');
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        document
          .querySelector('.scs-outcomes-card')
          ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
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
    advisorImpactPolicyConfig.outcomes.map((outcome) => outcome.id),
  );
  const rollCheckPolicyAccepts = advisorImpactPolicyConfig.available
    ? rollCheckPolicyAcceptedIds.has(rollCheckOutcomeId)
    : null;
  const rollCheckPercentOfMax =
    maxRangeGain > 0 ? (rollCheckGain.rangeGain / maxRangeGain) * 100 : 0;
  const watkStatReference = calculateWatkStatReference(state);

  return (
    <div className="tab-content scs-tab">
      <section className="card">
        <div className="card-header">
          <div className="card-title">
            <h2>SCS Optimizer</h2>
            <HelpHint text="Superior Chaos Scrolls roll +10 to +20 main stat and +5 to +10 Watt, each equally likely (11 × 6 = 66 outcomes per roll). Tiers have the same roll ranges and only differ in PP costs. The optimizer uses your saved My Character stats and Weapon attack multiplier." />
          </div>
          <span className="badge">Superior Chaos Scroll</span>
        </div>

        <div className="scs-input-grid">
          <label className="field">
            <span>SCS tier</span>
            <select
              value={scs.tier}
              onChange={(event) =>
                updateScs({ tier: Number(event.target.value) as ScsTier })
              }
            >
              {([1, 2, 3, 4, 5, 6] as ScsTier[]).map((tier) => (
                <option key={tier} value={tier}>
                  SCS {tier}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Scroll slots to fill</span>
            <NumInput
              value={scs.slots}
              min={0}
              step={1}
              onValueChange={(value) => updateScs({ slots: value })}
            />
          </label>
          <div className="field scs-budget-field">
            <span className="field-label">Budget source &amp; amount</span>
            <div
              className="dpm-mode-options"
              role="group"
              aria-label="Budget source mode"
            >
              <button
                type="button"
                className={
                  scs.budgetMode === 'pp'
                    ? 'dpm-mode-button active'
                    : 'dpm-mode-button'
                }
                aria-pressed={scs.budgetMode === 'pp'}
                onClick={() => updateScs({ budgetMode: 'pp' })}
              >
                PP budget
              </button>
              <button
                type="button"
                className={
                  scs.budgetMode === 'hours'
                    ? 'dpm-mode-button active'
                    : 'dpm-mode-button'
                }
                aria-pressed={scs.budgetMode === 'hours'}
                onClick={() => updateScs({ budgetMode: 'hours' })}
              >
                Farming hours
              </button>
            </div>
            <label className="field scs-budget-value-field">
              <span>
                {scs.budgetMode === 'hours'
                  ? 'Farming hours available'
                  : 'PP budget available'}
              </span>
              {scs.budgetMode === 'hours' ? (
                <NumInput
                  value={scs.budgetHours}
                  min={0}
                  step="any"
                  placeholder="e.g. 2"
                  aria-label="Farming hours available"
                  onValueChange={(value) => updateScs({ budgetHours: value })}
                />
              ) : (
                <NumInput
                  value={scs.budget}
                  min={0}
                  step="any"
                  placeholder="e.g. 1000000"
                  aria-label="PP budget available"
                  onValueChange={(value) => updateScs({ budget: value })}
                />
              )}
            </label>
            <small className="field-note">
              {scs.budgetMode === 'hours'
                ? farmingPpHour > 0
                  ? `× ${formatNumber(farmingPpHour, 2)} PP/hour (${farmingRateLabel}) = ${formatPp(budget)} available budget`
                  : 'Saved Farming Calculator PP/hour is unavailable'
                : `Budget available: ${budget > 0 ? formatPp(budget) : '—'}`}
            </small>
          </div>
          <div className="field scs-watk-field">
            <span className="field-label">
              Weapon attack buffs
              <HelpHint text="Same Watt buff checkboxes as My Character; edits here and on My Character stay in sync. Echo of Hero (+4%, all jobs), Call of the Wild (+10%, Wild Hunter and Ironman), and Empress's Prayer (+4%, Dawn Warrior and Ironman). Echo of Hero and Call of the Wild share one buff slot, so if both are checked only Call of the Wild applies. Empress's Prayer stacks multiplicatively with the active slot buff. The resulting multiplier applies to Power off-hand Watt exclusions and SCS attack gains. Ironman default: Call of the Wild × Empress's Prayer = 1.144." />
            </span>
            <div className="scs-watk-body">
              <div className="stat-box scs-readonly-box scs-watk-multiplier">
                <span>Weapon attack multiplier</span>
                <strong>×{formatNumber(watkMultiplier, 3)}</strong>
                <small className="stat-sub">shared with My Character</small>
              </div>
              <div className="watk-buff-options">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={character.hasEchoOfHero}
                    onChange={(event) =>
                      updateCharacter({ hasEchoOfHero: event.target.checked })
                    }
                  />
                  <span>Echo of Hero (+4%, all jobs)</span>
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={character.hasCallOfTheWild}
                    onChange={(event) =>
                      updateCharacter({
                        hasCallOfTheWild: event.target.checked,
                      })
                    }
                  />
                  <span>Call of the Wild (+10%, Wild Hunter &amp; Ironman)</span>
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={character.hasEmpressPrayer}
                    onChange={(event) =>
                      updateCharacter({
                        hasEmpressPrayer: event.target.checked,
                      })
                    }
                  />
                  <span>Empress&apos;s Prayer (+4%, Dawn Warrior &amp; Ironman)</span>
                </label>
              </div>
            </div>
          </div>
        </div>

        <div className="scs-tier-costs">
          <div className="stat-box">
            <span>Generate new scroll</span>
            <strong>{formatPp(tierConfig.generatePp)}</strong>
          </div>
          <div className="stat-box">
            <span>Reroll</span>
            <strong>{formatPp(tierConfig.rerollPp)}</strong>
          </div>
          <div className="stat-box">
            <span>Take out scroll</span>
            <strong>{formatPp(tierConfig.takeoutPp)}</strong>
          </div>
        </div>

        {!hasRangeStats && (
          <p className="special-rule scs-character-reminder">
            Please input your character stats and Weapon attack in My Character first so SCS
            range increase calculations are meaningful.
          </p>
        )}
      </section>

      <div className="scs-subtabs" role="tablist" aria-label="SCS Optimizer view">
        <button
          type="button"
          role="tab"
          aria-selected={scsSubTab === 'results'}
          className={`scs-subtab${scsSubTab === 'results' ? ' active' : ''}`}
          onClick={() => setScsSubTab('results')}
        >
          <strong>Results</strong>
          <span className="scs-subtab-subtitle">
            Quick answer &amp; progression impact
          </span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={scsSubTab === 'deepDive'}
          className={`scs-subtab${scsSubTab === 'deepDive' ? ' active' : ''}`}
          onClick={() => setScsSubTab('deepDive')}
        >
          <strong>Deep Dive</strong>
          <span className="scs-subtab-subtitle">
            Outcomes, thresholds, compare &amp; simulation
          </span>
        </button>
      </div>

      {scsSubTab === 'results' ? (
        <>
      <div className="scs-quick-tools-grid">
        <RollCheckerCard
          mainStatLabel={mainStatLabel}
          checkedAttribute={rollCheckAttribute}
          checkedAttack={rollCheckAttack}
          hasRangeStats={hasRangeStats}
          policyLabel={advisorImpactPolicyConfig.label}
          policyTone={advisorImpactPolicyConfig.tone}
          policyAvailable={advisorImpactPolicyConfig.available}
          policyAccepts={rollCheckPolicyAccepts}
          rank={rollCheckRank}
          rangeGain={rollCheckGain.rangeGain}
          rangeGainPercent={rollCheckGain.rangeGainPercent}
          percentOfMax={rollCheckPercentOfMax}
          perfectRangeGain={maxRangeGain}
          onOpenOutcomesTable={openOutcomesTable}
          onChange={(patch) => updateScs(patch)}
        />
        <StatWatkRatioCard
          mainStatLabel={mainStatLabel}
          reference={watkStatReference}
        />
      </div>

      <ScsBudgetAdvisorCard
        scs={scs}
        tier={scs.tier}
        slots={slots}
        effectiveBudget={budget}
        farmingPpHour={farmingPpHour}
        farmingRateLabel={farmingRateLabel}
        hasRangeStats={hasRangeStats}
        mainStatLabel={mainStatLabel}
        outcomes={rankedOutcomes}
        candidates={policyCandidates}
        recommendations={advisorRecommendations}
        onUpdate={updateScs}
        onViewAcceptedOnGrid={viewAcceptedOnGrid}
      />

      <ScsProgressionImpactCard
        state={state}
        slots={slots}
        mainStatLabel={mainStatLabel}
        hasRangeStats={hasRangeStats}
        policy={impactPolicyConfig}
        onClearPin={
          pinnedImpactSource ? clearPinnedImpactPolicy : undefined
        }
        onOpenDeepDive={() => setScsSubTab('deepDive')}
      />

      <ScsMarketComparisonCard
        scs={scs}
        slots={slots}
        mainStatLabel={mainStatLabel}
        outcomes={rankedOutcomes}
        hasRangeStats={hasRangeStats}
        farmingPpHour={farmingPpHour}
        farmingRateLabel={farmingRateLabel}
        onUpdate={updateScs}
      />

        </>
      ) : (
        <>
      {gridNotice && (
        <div className="scs-grid-notice" role="status">
          <span>
            Showing <strong>{gridNotice.label}</strong> on Scroll Outcomes — only{' '}
            {gridNotice.tone === 'rank'
              ? 'blue rank markers'
              : gridNotice.tone === 'value'
                ? 'green value markers'
                : 'purple % of max markers'}{' '}
            are active. Other marker sets are toggled off; click their legend badges to
            compare.
          </span>
          <button
            type="button"
            className="icon-button"
            aria-label="Dismiss grid notice"
            onClick={() => setGridNotice(null)}
          >
            ×
          </button>
        </div>
      )}
      <p className="scs-deepdive-context-note">
        <strong>Active Thresholds</strong> only control the colored markers on Scroll
        Outcomes. Compare Two Thresholds, SCS Simulation, and Progression Impact each use
        their own selected policy.
      </p>
      <div className="scs-outcome-threshold-grid">
      <section className="card scs-outcomes-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Scroll Outcomes</h2>
            <HelpHint text={`Each cell represents a scroll outcome on your saved character with SCS Watt multiplied by your Weapon attack multiplier. Default Roll view shows each combination as +attribute ${mainStatLabel}/+Watt. Toggle Range increase (absolute average range gain), % increase (percent increase from saved range), or % of max (20/10) (percentage of the maximum +20/10 outcome's range increase). Colored dots mark active thresholds: blue = top rank, green = value threshold, purple = % of max. Click any legend badge to toggle its markers.`} />
          </div>
          <div className="scs-outcome-header-actions">
            <div className="dpm-mode-options" role="group" aria-label="Scroll outcome display mode">
              <button
                type="button"
                className={
                  outcomeDisplayMode === 'roll'
                    ? 'dpm-mode-button active'
                    : 'dpm-mode-button'
                }
                aria-pressed={outcomeDisplayMode === 'roll'}
                title={`Show rolls as +${mainStatLabel}/+Watt`}
                onClick={() => setOutcomeDisplayMode('roll')}
              >
                Roll (+attr/+Watt)
              </button>
              <button
                type="button"
                className={
                  outcomeDisplayMode === 'range'
                    ? 'dpm-mode-button active'
                    : 'dpm-mode-button'
                }
                aria-pressed={outcomeDisplayMode === 'range'}
                onClick={() => setOutcomeDisplayMode('range')}
              >
                Range increase
              </button>
              <button
                type="button"
                className={
                  outcomeDisplayMode === 'percent'
                    ? 'dpm-mode-button active'
                    : 'dpm-mode-button'
                }
                aria-pressed={outcomeDisplayMode === 'percent'}
                onClick={() => setOutcomeDisplayMode('percent')}
              >
                % increase
              </button>
              <button
                type="button"
                className={
                  outcomeDisplayMode === 'maxPercent'
                    ? 'dpm-mode-button active'
                    : 'dpm-mode-button'
                }
                aria-pressed={outcomeDisplayMode === 'maxPercent'}
                onClick={() => setOutcomeDisplayMode('maxPercent')}
              >
                % of max (20/10)
              </button>
            </div>
            <div
              className="scs-legend-options"
              role="group"
              aria-label="Scroll outcome threshold markers"
            >
              <button
                type="button"
                className={`badge scs-legend-toggle scs-rank-badge${showRankMarkers ? '' : ' inactive'}`}
                aria-pressed={showRankMarkers}
                title="Toggle rank threshold markers on Scroll Outcomes"
                onClick={() => setShowRankMarkers((visible) => !visible)}
              >
                Top {rankCount} by range
              </button>
              <button
                type="button"
                className={`badge scs-legend-toggle scs-accepted-badge${showValueMarkers ? '' : ' inactive'}`}
                aria-pressed={showValueMarkers}
                title="Toggle value threshold markers on Scroll Outcomes"
                onClick={() => setShowValueMarkers((visible) => !visible)}
              >
                Meets +{minAttribute}/{minAttack}
              </button>
              <button
                type="button"
                className={`badge scs-legend-toggle scs-percent-badge${showPercentMarkers ? '' : ' inactive'}`}
                aria-pressed={showPercentMarkers}
                title="Toggle percentage-of-max threshold markers on Scroll Outcomes"
                onClick={() => setShowPercentMarkers((visible) => !visible)}
              >
                At least {formatNumber(maxPercentThreshold, 2)}% of max
              </button>
            </div>
          </div>
        </div>
        <div className="table-wrap scs-outcome-wrap">
          <table className="scs-outcome-table">
            <thead>
              <tr>
                <th>+{mainStatLabel} \ +Watt</th>
                {SCS_ATTACK_VALUES.map((attack) => (
                  <th
                    key={attack}
                    className={
                      hoveredOutcome?.attack === attack
                        ? 'num scs-outcome-header highlighted'
                        : 'num scs-outcome-header'
                    }
                  >
                    +{attack}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SCS_ATTRIBUTE_VALUES.map((attribute) => (
                <tr key={attribute}>
                  <th
                    scope="row"
                    className={
                      hoveredOutcome?.attribute === attribute
                        ? 'scs-outcome-header highlighted'
                        : 'scs-outcome-header'
                    }
                  >
                    +{attribute}
                  </th>
                  {SCS_ATTACK_VALUES.map((attack) => {
                    const id = `${attribute}/${attack}`;
                    const gain = displayedGainById.get(id) ?? 0;
                    const isBest = hasRangeStats && gain >= maxDisplayedGain;
                    const isHovered =
                      hoveredOutcome?.attribute === attribute &&
                      hoveredOutcome?.attack === attack;
                    const isValueAccepted =
                      attribute >= minAttribute && attack >= minAttack;
                    const rank = rankById.get(id) ?? 0;
                    const isRankAccepted = rank > 0 && rank <= rankCount;
                    const isPercentAccepted = maxPercentAcceptedIdSet.has(id);
                    return (
                      <td
                        key={id}
                        className={[
                          'num',
                          'scs-outcome-cell',
                          isBest ? 'best' : '',
                          showValueMarkers && isValueAccepted ? 'accepted-value' : '',
                          showRankMarkers && isRankAccepted ? 'accepted-rank' : '',
                          showPercentMarkers && isPercentAccepted
                            ? 'accepted-percent'
                            : '',
                          isHovered ? 'highlighted' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onMouseEnter={() => setHoveredOutcome({ attribute, attack })}
                        onMouseLeave={() => setHoveredOutcome(null)}
                      >
                        {!hasRangeStats
                          ? '—'
                          : outcomeDisplayMode === 'roll'
                            ? `+${attribute}/${attack}`
                            : outcomeDisplayMode === 'range'
                              ? `+${formatNumber(gain, 0)}`
                              : outcomeDisplayMode === 'percent'
                                ? `+${formatNumber(gain, 2)}%`
                                : `${formatNumber(gain, 2)}%`}
                        <span className="scs-outcome-markers" aria-hidden="true">
                          {showRankMarkers && isRankAccepted && (
                            <span className="scs-cell-dot scs-cell-dot-rank" />
                          )}
                          {showValueMarkers && isValueAccepted && (
                            <span className="scs-cell-dot scs-cell-dot-value" />
                          )}
                          {showPercentMarkers && isPercentAccepted && (
                            <span className="scs-cell-dot scs-cell-dot-percent" />
                          )}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card scs-compare-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Compare Two Thresholds</h2>
            <HelpHint text="Compare two acceptance thresholds: by value (minimum attribute and attack), by rank (top N scroll combinations by range increase), or by % of max (minimum percentage of the +20/10 maximum range increase). Use active thresholds sets Threshold A to the active rank threshold and Threshold B to the active value threshold." />
          </div>
          <div className="result-header-actions">
            <button
              type="button"
              className="json-button"
              title="Set Threshold A to active rank threshold and Threshold B to active value threshold"
              onClick={() =>
                updateScs({
                  compareAMode: 'rank',
                  compareARank: scs.rankThreshold,
                  compareBMode: 'value',
                  compareBMinAttribute: minAttribute,
                  compareBMinAttack: minAttack,
                })
              }
            >
              Use active thresholds
            </button>
          </div>
        </div>
        <div className="form-grid two-columns">
          <div
            className={`scs-compare-threshold scs-threshold-mode-${scs.compareAMode.toLowerCase()}`}
          >
            <span className="field-label">Threshold A</span>
            <label className="field">
              <span>Threshold type</span>
              <select
                value={scs.compareAMode}
                onChange={(event) =>
                  updateScs({
                    compareAMode: event.target.value as ScsThresholdMode,
                  })
                }
              >
                <option value="value">By value</option>
                <option value="rank">By rank</option>
                <option value="maxPercent">By % of max</option>
              </select>
            </label>
            {scs.compareAMode === 'rank' ? (
              <label className="field">
                <span>Top rolls out of 66</span>
                <NumInput
                  value={scs.compareARank}
                  min={1}
                  max={SCS_TOTAL_OUTCOMES}
                  step={1}
                  onValueChange={(value) => updateScs({ compareARank: value })}
                />
              </label>
            ) : scs.compareAMode === 'maxPercent' ? (
              <label className="field">
                <span>
                Minimum % of max (20/10)
                <HelpHint text={MAX_PERCENT_HELP} />
              </span>
                <NumInput
                  value={scs.compareAMaxPercent}
                  min={0}
                  max={100}
                  step="any"
                  placeholder="e.g. 100"
                  onValueChange={(value) =>
                    updateScs({ compareAMaxPercent: value })
                  }
                />
              </label>
            ) : (
              <div className="form-grid two-columns">
                <label className="field">
                  <span>Minimum attribute</span>
                  <select
                    value={compareA.minAttribute}
                    onChange={(event) =>
                      updateScs({
                        compareAMinAttribute: Number(event.target.value),
                      })
                    }
                  >
                    {SCS_ATTRIBUTE_VALUES.map((value) => (
                      <option key={value} value={value}>
                        +{value} {mainStatLabel}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Minimum attack</span>
                  <select
                    value={compareA.minAttack}
                    onChange={(event) =>
                      updateScs({ compareAMinAttack: Number(event.target.value) })
                    }
                  >
                    {SCS_ATTACK_VALUES.map((value) => (
                      <option key={value} value={value}>
                        +{value} Watt
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>
          <div
            className={`scs-compare-threshold scs-threshold-mode-${scs.compareBMode.toLowerCase()}`}
          >
            <span className="field-label">Threshold B</span>
            <label className="field">
              <span>Threshold type</span>
              <select
                value={scs.compareBMode}
                onChange={(event) =>
                  updateScs({
                    compareBMode: event.target.value as ScsThresholdMode,
                  })
                }
              >
                <option value="value">By value</option>
                <option value="rank">By rank</option>
                <option value="maxPercent">By % of max</option>
              </select>
            </label>
            {scs.compareBMode === 'rank' ? (
              <label className="field">
                <span>Top rolls out of 66</span>
                <NumInput
                  value={scs.compareBRank}
                  min={1}
                  max={SCS_TOTAL_OUTCOMES}
                  step={1}
                  onValueChange={(value) => updateScs({ compareBRank: value })}
                />
              </label>
            ) : scs.compareBMode === 'maxPercent' ? (
              <label className="field">
                <span>
                Minimum % of max (20/10)
                <HelpHint text={MAX_PERCENT_HELP} />
              </span>
                <NumInput
                  value={scs.compareBMaxPercent}
                  min={0}
                  max={100}
                  step="any"
                  placeholder="e.g. 100"
                  onValueChange={(value) =>
                    updateScs({ compareBMaxPercent: value })
                  }
                />
              </label>
            ) : (
              <div className="form-grid two-columns">
                <label className="field">
                  <span>Minimum attribute</span>
                  <select
                    value={compareB.minAttribute}
                    onChange={(event) =>
                      updateScs({
                        compareBMinAttribute: Number(event.target.value),
                      })
                    }
                  >
                    {SCS_ATTRIBUTE_VALUES.map((value) => (
                      <option key={value} value={value}>
                        +{value} {mainStatLabel}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="field">
                  <span>Minimum attack</span>
                  <select
                    value={compareB.minAttack}
                    onChange={(event) =>
                      updateScs({ compareBMinAttack: Number(event.target.value) })
                    }
                  >
                    {SCS_ATTACK_VALUES.map((value) => (
                      <option key={value} value={value}>
                        +{value} Watt
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>
        </div>
        <div className="table-wrap">
          <table
            className={`scs-compare-table scs-compare-scrolls-table scs-compare-a-${compareA.mode.toLowerCase()} scs-compare-b-${compareB.mode.toLowerCase()}`}
          >
            <thead>
              <tr>
                <th>Threshold A ({compareLabel(compareA)})</th>
                <th>Metric</th>
                <th>Threshold B ({compareLabel(compareB)})</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  {compareA.selectedCount} / {SCS_TOTAL_OUTCOMES}
                </td>
                <td>Accepted outcomes</td>
                <td>
                  {compareB.selectedCount} / {SCS_TOTAL_OUTCOMES}
                </td>
              </tr>
              <tr>
                <td>{formatProbabilityPercent(compareA.estimate.probability)}</td>
                <td>Accept chance per roll</td>
                <td>{formatProbabilityPercent(compareB.estimate.probability)}</td>
              </tr>
              <tr>
                <td>
                  {compareA.estimate.expectedRolls === null
                    ? '—'
                    : formatNumber(compareA.estimate.expectedRolls, 2)}
                </td>
                <td>Expected rolls</td>
                <td>
                  {compareB.estimate.expectedRolls === null
                    ? '—'
                    : formatNumber(compareB.estimate.expectedRolls, 2)}
                </td>
              </tr>
              <tr>
                <td>
                  {compareA.estimate.expectedRerolls === null
                    ? '—'
                    : formatNumber(compareA.estimate.expectedRerolls, 2)}
                </td>
                <td>Expected rerolls</td>
                <td>
                  {compareB.estimate.expectedRerolls === null
                    ? '—'
                    : formatNumber(compareB.estimate.expectedRerolls, 2)}
                </td>
              </tr>
              <tr>
                <td>{formatPp(compareA.estimate.expectedPerScrollPp)}</td>
                <td>Expected PP / scroll</td>
                <td>{formatPp(compareB.estimate.expectedPerScrollPp)}</td>
              </tr>
              <tr>
                <td>{formatPp(compareA.estimate.expectedTotalPp)}</td>
                <td>
                  Expected PP for {slots} slot{slots === 1 ? '' : 's'}
                </td>
                <td>{formatPp(compareB.estimate.expectedTotalPp)}</td>
              </tr>
              <tr>
                <td>
                  {compareA.budgetProb === null
                    ? '—'
                    : formatProbabilityPercent(compareA.budgetProb)}
                </td>
                <td>
                  Chance within input budget
                  {budget > 0 ? ` (${formatPp(budget)})` : ''}
                </td>
                <td>
                  {compareB.budgetProb === null
                    ? '—'
                    : formatProbabilityPercent(compareB.budgetProb)}
                </td>
              </tr>
              <tr>
                <td>
                  {compareA.selectedCount > 0
                    ? `+${formatNumber(compareA.estimate.averageAttribute, 2)} ${mainStatLabel} / +${formatNumber(compareA.estimate.averageAttack, 2)} Watt`
                    : '—'}
                </td>
                <td>Average accepted roll</td>
                <td>
                  {compareB.selectedCount > 0
                    ? `+${formatNumber(compareB.estimate.averageAttribute, 2)} ${mainStatLabel} / +${formatNumber(compareB.estimate.averageAttack, 2)} Watt`
                    : '—'}
                </td>
              </tr>
              <tr>
                <td>
                  {compareA.selectedCount > 0
                    ? `+${formatNumber(compareA.averageGainValue, 0)} (+${formatNumber(compareA.averageGain, 2)}%)`
                    : '—'}
                </td>
                <td>Average range gain / scroll</td>
                <td>
                  {compareB.selectedCount > 0
                    ? `+${formatNumber(compareB.averageGainValue, 0)} (+${formatNumber(compareB.averageGain, 2)}%)`
                    : '—'}
                </td>
              </tr>
              <tr>
                <td>{formatGainPerPp(compareA)}</td>
                <td>Average range gain / 10,000 PP</td>
                <td>{formatGainPerPp(compareB)}</td>
              </tr>
              <tr>
                <td>
                  {formatHours(compareA.farmTime)}
                  {farmingPpHour > 0 && compareA.farmTime !== null && (
                    <small className="stat-sub scs-farming-sub">
                      {formatNumber(farmingPpHour, 2)} PP/hour ({farmingRateLabel})
                    </small>
                  )}
                </td>
                <td>Farming time at saved PP/hour</td>
                <td>
                  {formatHours(compareB.farmTime)}
                  {farmingPpHour > 0 && compareB.farmTime !== null && (
                    <small className="stat-sub scs-farming-sub">
                      {formatNumber(farmingPpHour, 2)} PP/hour ({farmingRateLabel})
                    </small>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="scs-impact-pin-actions">
          <span>View progression impact:</span>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={compareA.selectedCount === 0 || slots <= 0}
            title="Open Threshold A impact on the Results tab"
            onClick={() => pinImpactPolicy('thresholdA')}
          >
            Threshold A ({compareLabel(compareA)})
          </button>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={compareB.selectedCount === 0 || slots <= 0}
            title="Open Threshold B impact on the Results tab"
            onClick={() => pinImpactPolicy('thresholdB')}
          >
            Threshold B ({compareLabel(compareB)})
          </button>
        </div>
      </section>

      <section className="card scs-active-thresholds-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Active Thresholds</h2>
            <HelpHint text="These are the active thresholds marked on Scroll Outcomes. Threshold by rank selects the top N rolls sorted by damage range increase; threshold by value selects every roll with at least the chosen attribute and attack; threshold by % of max selects every roll with at least the chosen percentage of the +20/10 maximum range increase. Use Compare Two Thresholds below for detailed expected PP, budget chance, and range gain comparison." />
          </div>
          <span className="badge scs-active-counts">
            <span className="scs-count-rank">{rankCount}/66 ranked</span> ·{' '}
            <span className="scs-count-value">
              {threshold.acceptedCount}/66 value
            </span>{' '}
            ·{' '}
            <span className="scs-count-percent">
              {maxPercentAcceptedOutcomeIds.length}/66 % max
            </span>
          </span>
        </div>

        <div className="scs-threshold-controls">
          <div className="scs-threshold-group scs-threshold-group-rank">
            <span className="field-label">Threshold by rank</span>
            <label className="field">
              <span>Top rolls out of 66</span>
              <NumInput
                value={scs.rankThreshold}
                min={1}
                max={SCS_TOTAL_OUTCOMES}
                step={1}
                onValueChange={(value) => updateScs({ rankThreshold: value })}
              />
            </label>
          </div>
          <div className="scs-threshold-group scs-threshold-group-value">
            <span className="field-label">Threshold by value</span>
            <div className="scs-value-threshold-inputs">
              <label className="field">
                <span>Minimum attribute</span>
                <select
                  value={minAttribute}
                  onChange={(event) =>
                    updateScs({ minAttribute: Number(event.target.value) })
                  }
                >
                  {SCS_ATTRIBUTE_VALUES.map((value) => (
                    <option key={value} value={value}>
                      +{value}
                    </option>
                  ))}
                </select>
              </label>
              <label className="field">
                <span>Minimum attack</span>
                <select
                  value={minAttack}
                  onChange={(event) =>
                    updateScs({ minAttack: Number(event.target.value) })
                  }
                >
                  {SCS_ATTACK_VALUES.map((value) => (
                    <option key={value} value={value}>
                      +{value}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </div>
          <div className="scs-threshold-group scs-threshold-group-maxpercent">
            <span className="field-label">
              Threshold by % of max
              <HelpHint text={MAX_PERCENT_HELP} />
            </span>
            <label className="field">
              <span>
                Minimum % of max (20/10)
                <HelpHint text={MAX_PERCENT_HELP} />
              </span>
              <NumInput
                value={scs.maxPercentThreshold}
                min={0}
                max={100}
                step="any"
                placeholder="e.g. 100"
                onValueChange={(value) =>
                  updateScs({ maxPercentThreshold: value })
                }
              />
            </label>
          </div>
        </div>

        <div className="scs-impact-pin-actions">
          <span>View progression impact:</span>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={slots <= 0}
            title="Open active rank threshold impact on the Results tab"
            onClick={() => pinImpactPolicy('activeRank')}
          >
            Rank (Top {rankCount})
          </button>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={slots <= 0}
            title="Open active value threshold impact on the Results tab"
            onClick={() => pinImpactPolicy('activeValue')}
          >
            Value (+{minAttribute}/+{minAttack})
          </button>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={slots <= 0 || maxPercentOutcomes.length === 0}
            title="Open active % of max threshold impact on the Results tab"
            onClick={() => pinImpactPolicy('activeMaxPercent')}
          >
            % of max (≥ {formatNumber(maxPercentThreshold, 2)}%)
          </button>
        </div>

        <div className="scs-rank-table-block">
          <h3>Scroll Combinations Ranked by Range Increase</h3>
          <div className="scs-rank-table-wrap">
            <table className="scs-rank-table">
              <thead>
                <tr>
                  <th className="scs-rank-header-rank">Rank</th>
                  <th className="scs-rank-header-value">Roll</th>
                  <th className="num">Range increase</th>
                  <th className="num">% increase</th>
                  <th className="num scs-rank-header-percent">% of max (20/10)</th>
                </tr>
              </thead>
              <tbody>
                {rankedOutcomes.map((outcome, index) => {
                  const rank = index + 1;
                  const rankSelected = rank <= rankCount;
                  const valueSelected =
                    outcome.attribute >= minAttribute &&
                    outcome.attack >= minAttack;
                  const percentSelected = maxPercentAcceptedIdSet.has(outcome.id);
                  const rowClassName = [
                    rankSelected ? 'scs-rank-selected' : '',
                    valueSelected ? 'scs-rank-value-selected' : '',
                    percentSelected ? 'scs-rank-percent-selected' : '',
                  ]
                    .filter(Boolean)
                    .join(' ');
                  return (
                    <tr
                      key={outcome.id}
                      className={rowClassName || undefined}
                    >
                      <td
                        className={
                          rankSelected
                            ? 'scs-rank-cell-rank selected'
                            : 'scs-rank-cell-rank'
                        }
                      >
                        {rank}
                      </td>
                      <td
                        className={
                          valueSelected
                            ? 'scs-rank-cell-value selected'
                            : 'scs-rank-cell-value'
                        }
                      >
                        +{outcome.attribute} {mainStatLabel} / +{outcome.attack} Watt
                      </td>
                      <td className="num">+{formatNumber(outcome.rangeGain, 0)}</td>
                      <td className="num">
                        +{formatNumber(outcome.rangeGainPercent, 2)}%
                      </td>
                      <td
                        className={
                          percentSelected
                            ? 'num scs-rank-cell-percent selected'
                            : 'num scs-rank-cell-percent'
                        }
                      >
                        {hasRangeStats && maxRangeGain > 0
                          ? `${formatNumber(relativeMaxById.get(outcome.id) ?? 0, 2)}%`
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

      </section>

        <ScsSimulationCard
          tier={scs.tier}
          slots={slots}
          budget={budget}
          policy={scs.simPolicy}
          onPolicyChange={(simPolicy) => updateScs({ simPolicy })}
          rankCount={rankCount}
          minAttribute={minAttribute}
          minAttack={minAttack}
          rankAcceptedOutcomeIds={rankAcceptedOutcomeIds}
          valueAcceptedOutcomeIds={valueAcceptedOutcomeIds}
          maxPercentThreshold={maxPercentThreshold}
          maxPercentAcceptedOutcomeIds={maxPercentAcceptedOutcomeIds}
          character={character}
          classDef={classDef}
          weapon={weapon}
          baselineRange={baselineRange}
        />
      </div>

      <details className="card collapsible scs-options-collapsible">
        <summary>
          <div className="card-title">
            <h2>Value Threshold Options</h2>
            <HelpHint text="All 66 minimum value thresholds (minimum attribute and attack), sorted descending by average PP per scroll so the hardest thresholds appear first. Average total uses the current slot count. Gold row = active value threshold; green left border = average total within current budget." />
          </div>
          <span className="badge">{thresholdOptions.length} value thresholds</span>
        </summary>
        <div className="collapsible-body">
        <p className="hint scs-options-legend">
          Gold row = active value threshold · green left border = average total within
          current budget.
        </p>
        <div className="scs-options-wrap">
          <table className="scs-options-table">
            <thead>
              <tr>
                <th>Minimum roll (+stat/+Watt)</th>
                <th className="num">Accept chance</th>
                <th className="num">Avg accepted roll (+stat/+Watt)</th>
                <th className="num">Avg range +% / scroll</th>
                <th className="num">Avg PP / scroll</th>
                <th className="num">Avg PP total</th>
              </tr>
            </thead>
            <tbody>
              {thresholdOptions.map((option) => {
                const selected =
                  option.minAttribute === minAttribute && option.minAttack === minAttack;
                const affordable =
                  budget > 0 &&
                  option.expectedTotalPp !== null &&
                  option.expectedTotalPp <= budget;
                const className = [selected ? 'scs-selected-row' : '', affordable ? 'scs-affordable-row' : '']
                  .filter(Boolean)
                  .join(' ');
                return (
                  <tr key={`${option.minAttribute}/${option.minAttack}`} className={className}>
                    <td>
                      +{option.minAttribute} {mainStatLabel} / +{option.minAttack} Watt
                    </td>
                    <td className="num">{formatProbabilityPercent(option.probability)}</td>
                    <td className="num">
                      +{formatNumber(option.averageAttribute, 2)} / +
                      {formatNumber(option.averageAttack, 2)}
                    </td>
                    <td className="num">+{formatNumber(option.averageGain, 2)}%</td>
                    <td className="num">{formatPp(option.expectedPerScrollPp)}</td>
                    <td className="num">{formatPp(option.expectedTotalPp)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        </div>
      </details>        </>
      )}

    </div>
  );
}
