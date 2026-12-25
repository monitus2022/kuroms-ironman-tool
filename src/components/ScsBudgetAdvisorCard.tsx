import { useState } from 'react';
import {
  estimateScsOutcomeSet,
  estimateScsThreshold,
  filterScsOutcomesByPercentOfMax,
  scsBudgetCompletionProbability,
  scsRequiredBudgetForConfidence,
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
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
  ScsConfidenceTarget,
  ScsState,
  ScsThresholdMode,
  ScsTier,
} from '../domain/types';
import { formatHours, formatNumber, formatProbabilityPercent } from '../format';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';
import { VisualMeter } from './VisualMeter';

export type ScsPolicyTone = 'rank' | 'value' | 'percent';

const MAX_PERCENT_HELP =
  'Percentage of the +20/10 outcome (perfect +20 main stat / +10 Watt) range increase for your saved character. Example: if +20/10 adds +1,420 range, 90% of max accepts outcomes adding at least +1,278 range. The same % can mean different rolls for different characters.';

interface ScsBudgetAdvisorCardProps {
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

function formatPp(value: number | null | undefined): string {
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

export function ScsBudgetAdvisorCard({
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

  const renderConfidencePlanner = () => (
    <div className="scs-confidence-planner">
      <div className="scs-confidence-heading">
        <span>Budget needed for {confidencePolicyLabel}</span>
        <HelpHint text="Minimum PP budget needed for at least each chance to finish all slots under the selected policy. This is budget needed for a chance to finish, not average spend. Uses the exact completion probability and rounds up to the tier's reroll-cost increment. Farming time uses the saved Farming Calculator PP/hour." />
      </div>
      <p className="scs-planner-note">
        Minimum budget to reach each finish chance — not average spend. Farming time
        uses {farmingRateLabel} PP/hour
        {farmingPpHour > 0
          ? ` (${formatNumber(farmingPpHour, 2)} PP/hour).`
          : '.'}
      </p>
      <div className="scs-confidence-cards">
        {confidenceRows.map((row) => {
          const withinBudget =
            hasBudget && row.pp !== null && row.pp <= effectiveBudget;
          return (
            <div
              className={`stat-box scs-confidence-card${withinBudget ? ' within-budget' : ''}`}
              key={row.confidence}
            >
              <span>{row.confidence}% chance to finish</span>
              <strong>{formatPp(row.pp)}</strong>
              {row.pp !== null && (
                <VisualMeter
                  className="visual-meter-sm"
                  value={(row.pp / maxConfidencePp) * 100}
                  tone={
                    !hasBudget
                      ? 'blue'
                      : withinBudget
                        ? 'green'
                        : 'warning'
                  }
                  label={`Required PP for ${row.confidence}% chance`}
                />
              )}
              <small className="stat-sub">
                {row.pp !== null && farmingPpHour > 0
                  ? formatHours(row.pp / farmingPpHour)
                  : 'Farming time —'}
              </small>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <section
      className={`card scs-advisor-card${
        activePolicyTone ? ` scs-tone-${activePolicyTone}` : ''
      }`}
    >
      <div className="card-header">
        <div className="card-title">
          <h2>Budget &amp; Settle Advisor</h2>
          <HelpHint text="Finish gear is the default: it accepts a broader set of rolls and optimizes your fixed cutoff or recommended threshold within budget. Min-Max chase only accepts the Top 1–6 outcomes by range gain and compares range increase and average PP cost for every Top k row. Top N means the N rolls with the largest estimated range gain for your saved character. Range increase is the estimated damage-range gain; actual DPM scales with range and skill multipliers. Total range gain applies the average accepted roll to every slot and recalculates final range, matching SCS Progression Impact. Average PP is typical long-run spend with no budget cap; budget planner values are minimum budgets needed for a chance to finish. Use target, Use recommendation, or Apply Top N applies the selected policy to Active Thresholds." />
        </div>
        <div className="result-header-actions">
          <button
            type="button"
            className="json-button"
            disabled={!showAnyTarget}
            title={
              showMinmax && selectedMinmaxRow
                ? `Apply Top ${selectedMinmaxRow.rank} by range gain to Deep Dive Active Thresholds (stays on Results)`
                : fixedMode
                  ? 'Apply the fixed target to Deep Dive Active Thresholds (stays on Results)'
                  : 'Apply the recommended threshold to Deep Dive Active Thresholds (stays on Results)'
            }
            onClick={handleApplyOnly}
          >
            {showMinmax && selectedMinmaxRow
              ? `Apply Top ${selectedMinmaxRow.rank}`
              : fixedMode
                ? 'Use target'
                : 'Use recommendation'}
          </button>
        </div>
      </div>

      {visibleApplyStatus && (
        <p className="scs-advisor-apply-status" role="status">
          {visibleApplyStatus.text}
        </p>
      )}

      <p className="scs-policy-color-legend" aria-label="SCS threshold color legend">
        <span>
          <i className="scs-policy-color-dot scs-policy-color-dot-rank" />
          Blue = rank / top roll
        </span>
        <span>
          <i className="scs-policy-color-dot scs-policy-color-dot-value" />
          Green = value threshold
        </span>
        <span>
          <i className="scs-policy-color-dot scs-policy-color-dot-percent" />
          Purple = % of max
        </span>
      </p>

      <div
        className={
          goalIsMinMax ? 'scs-advisor-controls single' : 'scs-advisor-controls'
        }
      >
        <div className="stat-box scs-advisor-budget-box">
          <span>Budget from Inputs</span>
          <strong>{hasBudget ? formatPp(effectiveBudget) : '—'}</strong>
          <small className="stat-sub">
            {hoursMode
              ? farmingPpHour > 0
                ? `${formatNumber(hoursValue, 2)} h × ${formatNumber(farmingPpHour, 2)} PP/h (${farmingRateLabel}) = ${formatPp(effectiveBudget)}`
                : 'Saved Farming Calculator PP/hour is unavailable'
              : hasBudget
                ? `${slots} slot${slots === 1 ? '' : 's'} to fill`
                : 'Enter a PP budget or Farming hours in Inputs'}
          </small>
        </div>

        {!goalIsMinMax && (
          <div className="field scs-confidence-target-field">
            <label
              className="field-label"
              htmlFor="scs-advisor-confidence-target"
            >
              Advisor confidence target
            </label>
            <select
              id="scs-advisor-confidence-target"
              value={scs.advisorConfidence}
              disabled={fixedMode}
              onChange={(event) =>
                onUpdate({
                  advisorConfidence: Number(
                    event.target.value,
                  ) as ScsConfidenceTarget,
                })
              }
            >
              {SCS_CONFIDENCE_TARGETS.map((confidence) => (
                <option key={confidence} value={confidence}>
                  At least {confidence}% chance to finish
                </option>
              ))}
            </select>
            <small className="field-note">
              {fixedMode
                ? 'Only used by Recommend threshold mode. Switch to Recommend threshold to change it.'
                : 'Used by Recommend threshold mode. The budget planner below shows 50 / 80 / 90 / 95% finish chances for the selected target.'}
            </small>
          </div>
        )}
      </div>

      <div className="scs-advisor-goal-row">
        <div className="field">
          <span className="field-label">Advisor goal</span>
          <div className="dpm-mode-options" role="group" aria-label="Advisor goal">
            <button
              type="button"
              className={
                !goalIsMinMax ? 'dpm-mode-button active' : 'dpm-mode-button'
              }
              aria-pressed={!goalIsMinMax}
              onClick={() => onUpdate({ advisorGoal: 'finish' })}
            >
              Finish gear
            </button>
            <button
              type="button"
              className={
                goalIsMinMax ? 'dpm-mode-button active' : 'dpm-mode-button'
              }
              aria-pressed={goalIsMinMax}
              onClick={() => onUpdate({ advisorGoal: 'minmax' })}
            >
              Min-Max chase
            </button>
          </div>
          <small className="field-note">
            Finish gear accepts a broader set of rolls. Min-Max chase only accepts
            Top 1–6 by range gain.
          </small>
        </div>
        {goalIsMinMax && (
          <div className="field">
            <span className="field-label">Top N to compare (1–6)</span>
            <div className="dpm-mode-options" role="group" aria-label="Min-Max Top N">
              {Array.from({ length: SCS_MINMAX_MAX_TOP_N }, (_, index) => index + 1).map(
                (value) => (
                  <button
                    key={value}
                    type="button"
                    className={
                      minmaxTopN === value
                        ? 'dpm-mode-button active'
                        : 'dpm-mode-button'
                    }
                    aria-pressed={minmaxTopN === value}
                    onClick={() => onUpdate({ minmaxTopN: value })}
                  >
                    {value}
                  </button>
                ),
              )}
            </div>
            <small className="field-note">
              Shows rows for Top 1 through Top {minmaxTopN}; selected policy is Top{' '}
              {minmaxTopN}.
            </small>
          </div>
        )}
      </div>

      {!goalIsMinMax && (
      <div className="scs-advisor-objective-row">
        <div className="field">
          <span className="field-label">Finish gear strategy</span>
          <div className="dpm-mode-options" role="group" aria-label="Advisor goal">
            <button
              type="button"
              className={
                scs.advisorMode === 'fixed'
                  ? 'dpm-mode-button active'
                  : 'dpm-mode-button'
              }
              aria-pressed={scs.advisorMode === 'fixed'}
              onClick={() => onUpdate({ advisorMode: 'fixed' })}
            >
              Fixed target
            </button>
            <button
              type="button"
              className={
                scs.advisorMode === 'recommend'
                  ? 'dpm-mode-button active'
                  : 'dpm-mode-button'
              }
              aria-pressed={scs.advisorMode === 'recommend'}
              onClick={() => onUpdate({ advisorMode: 'recommend' })}
            >
              Recommend threshold
            </button>
          </div>
        </div>
        {fixedMode && (
          <div className="scs-advisor-target-fields">
            <label className="field">
              <span>Target threshold type</span>
              <select
                value={scs.advisorTargetMode}
                onChange={(event) =>
                  onUpdate({
                    advisorTargetMode: event.target.value as ScsThresholdMode,
                  })
                }
              >
                <option value="value">By value</option>
                <option value="rank">By rank</option>
                <option value="maxPercent">By % of max</option>
              </select>
            </label>
            {scs.advisorTargetMode === 'rank' ? (
              <label className="field">
                <span>Top rolls out of 66</span>
                <NumInput
                  value={scs.advisorTargetRank}
                  min={1}
                  max={SCS_TOTAL_OUTCOMES}
                  step={1}
                  onValueChange={(value) => onUpdate({ advisorTargetRank: value })}
                />
              </label>
            ) : scs.advisorTargetMode === 'maxPercent' ? (
              <label className="field">
                <span>
                  Minimum % of max (20/10)
                  <HelpHint text={MAX_PERCENT_HELP} />
                </span>
                <NumInput
                  value={scs.advisorTargetMaxPercent}
                  min={0}
                  max={100}
                  step="any"
                  placeholder="e.g. 100"
                  onValueChange={(value) =>
                    onUpdate({ advisorTargetMaxPercent: value })
                  }
                />
              </label>
            ) : (
              <>
                <label className="field">
                  <span>Minimum attribute</span>
                  <select
                    value={targetMinAttribute}
                    onChange={(event) =>
                      onUpdate({
                        advisorTargetMinAttribute: Number(event.target.value),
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
                    value={targetMinAttack}
                    onChange={(event) =>
                      onUpdate({
                        advisorTargetMinAttack: Number(event.target.value),
                      })
                    }
                  >
                    {SCS_ATTACK_VALUES.map((value) => (
                      <option key={value} value={value}>
                        +{value} Watt
                      </option>
                    ))}
                  </select>
                </label>
              </>
            )}
          </div>
        )}
      </div>

      )}

      {budgetMessage && (
        <p
          className={
            budgetMessageIsHint
              ? 'hint scs-advisor-message'
              : 'special-rule scs-character-reminder scs-advisor-message'
          }
        >
          {budgetMessage}
        </p>
      )}

      {showRecommendation &&
        selectedRecommendation &&
        recommendedCandidate &&
        recommendationMeta && (
        <div className="result-grid scs-advisor-stats">
          <div className="stat-box accent scs-policy-summary-box">
            <span>Recommended threshold ({selectedConfidenceLabel} target)</span>
            <strong>{recommendationMeta.primary}</strong>
            <small className="stat-sub">
              {recommendationMeta.detail
                ? `${recommendationMeta.detail} · ${recommendedCandidate.acceptedCount}/66 accepted`
                : `${recommendedCandidate.acceptedCount}/66 accepted`}
            </small>
          </div>
          <div className="stat-box">
            <span>Completion chance within budget</span>
            <strong>
              {formatProbabilityPercent(selectedRecommendation.completionProbability)}
            </strong>
            <small className="stat-sub">
              Target ≥ {scs.advisorConfidence}% ·{' '}
              {formatProbabilityPercent(recommendedCandidate.estimate.probability)}{' '}
              per roll
            </small>
            <VisualMeter
              className="visual-meter-sm"
              value={selectedRecommendation.completionProbability * 100}
              tone="green"
              label="Completion chance within budget"
            />
          </div>
          <div className="stat-box">
            <span>Average PP to finish {slots} slot{slots === 1 ? '' : 's'}</span>
            <strong>{formatPp(recommendedCandidate.estimate.expectedTotalPp)}</strong>
            <small className="stat-sub">
              {formatPp(recommendedCandidate.estimate.expectedPerScrollPp)} per scroll
              · average with no budget cap
              {farmingPpHour > 0 &&
              recommendedCandidate.estimate.expectedTotalPp !== null
                ? ` · ${formatHours(recommendedCandidate.estimate.expectedTotalPp / farmingPpHour)} at ${formatNumber(farmingPpHour, 2)} PP/h (${farmingRateLabel})`
                : ''}
            </small>
          </div>
          <div className="stat-box">
            <span>Average total range gain</span>
            <strong>
              +{formatNumber(recommendedCandidate.totalGainValue, 0)} (+
              {formatNumber(recommendedCandidate.totalGainPercent, 2)}%)
            </strong>
            <small className="stat-sub">
              Avg roll +{formatNumber(recommendedCandidate.estimate.averageAttribute, 2)}{' '}
              {mainStatLabel} / +
              {formatNumber(recommendedCandidate.estimate.averageAttack, 2)} Watt ·{' '}
              {formatNumber(recommendedCandidate.averageGainPercent, 2)}% / scroll
            </small>
          </div>
        </div>
      )}

      {showFixedTarget && fixedTargetStats && fixedTargetTotalGain && (
        <div className="result-grid scs-advisor-stats">
          <div className="stat-box accent scs-policy-summary-box">
            <span>Fixed target threshold</span>
            <strong>{fixedTargetLabel}</strong>
            <small className="stat-sub">
              {fixedTargetOutcomes.length}/66 accepted · Avg roll {fixedTargetAvgRoll}
            </small>
          </div>
          <div className="stat-box">
            <span>Completion chance within budget</span>
            <strong>
              {fixedTargetCompletionProbability === null
                ? '—'
                : formatProbabilityPercent(fixedTargetCompletionProbability)}
            </strong>
            <small className="stat-sub">
              {formatProbabilityPercent(fixedTargetStats.probability)} per roll ·{' '}
              {fixedTargetStats.expectedRolls !== null
                ? `${formatNumber(fixedTargetStats.expectedRolls, 2)} average rolls / scroll`
                : 'no accepted outcomes'}
            </small>
            {fixedTargetCompletionProbability !== null && (
              <VisualMeter
                className="visual-meter-sm"
                value={fixedTargetCompletionProbability * 100}
                tone="green"
                label="Completion chance within budget"
              />
            )}
          </div>
          <div className="stat-box">
            <span>Average PP to finish {slots} slot{slots === 1 ? '' : 's'}</span>
            <strong>{formatPp(fixedTargetStats.expectedTotalPp)}</strong>
            <small className="stat-sub">
              {formatPp(fixedTargetStats.expectedPerScrollPp)} per scroll · average
              with no budget cap
              {farmingPpHour > 0 && fixedTargetStats.expectedTotalPp !== null
                ? ` · ${formatHours(fixedTargetStats.expectedTotalPp / farmingPpHour)} at ${formatNumber(farmingPpHour, 2)} PP/h (${farmingRateLabel})`
                : ''}
            </small>
          </div>
          <div className="stat-box">
            <span>Average total range gain</span>
            <strong>
              +{formatNumber(fixedTargetTotalGain.totalGainValue, 0)} (+
              {formatNumber(fixedTargetTotalGain.totalGainPercent, 2)}%)
            </strong>
            <small className="stat-sub">
              Avg roll {fixedTargetAvgRoll} ·{' '}
              {formatNumber(fixedTargetAverageGainPercent, 2)}% / scroll
            </small>
          </div>
        </div>
      )}

      {showMinmax && selectedMinmaxRow && (
        <div className="scs-minmax-section">
          <div className="result-grid scs-advisor-stats scs-minmax-summary">
            <div className="stat-box accent scs-policy-summary-box">
              <span>Selected Min-Max policy</span>
              <strong>Top {selectedMinmaxRow.rank} by range gain</strong>
              <small className="stat-sub">
                {selectedMinmaxRow.rank}/66 accepted · cutoff roll +
                {selectedMinmaxRow.addedOutcome.attribute}/
                {selectedMinmaxRow.addedOutcome.attack}
              </small>
            </div>
            <div className="stat-box">
              <span>Completion chance within budget</span>
              <strong>
                {selectedMinmaxCompletionProbability === null
                  ? '—'
                  : formatProbabilityPercent(selectedMinmaxCompletionProbability)}
              </strong>
              <small className="stat-sub">
                {selectedMinmaxCompletionProbability === null
                  ? 'Enter a PP budget in Inputs above to calculate chance.'
                  : `${formatProbabilityPercent(selectedMinmaxRow.estimate.probability)} per roll · Top ${selectedMinmaxRow.rank} accepted`}
              </small>
              {selectedMinmaxCompletionProbability !== null && (
                <VisualMeter
                  className="visual-meter-sm"
                  value={selectedMinmaxCompletionProbability * 100}
                  tone="green"
                  label="Completion chance within budget"
                />
              )}
            </div>
            <div className="stat-box">
              <span>
                Average PP to finish {slots} slot{slots === 1 ? '' : 's'}
              </span>
              <strong>
                {formatPp(selectedMinmaxRow.estimate.expectedTotalPp)}
              </strong>
              <small className="stat-sub">
                {formatPp(selectedMinmaxRow.estimate.expectedPerScrollPp)} per
                scroll · average with no budget cap
                {farmingPpHour > 0 &&
                selectedMinmaxRow.estimate.expectedTotalPp !== null
                  ? ` · ${formatHours(selectedMinmaxRow.estimate.expectedTotalPp / farmingPpHour)} at ${formatNumber(farmingPpHour, 2)} PP/h (${farmingRateLabel})`
                  : ''}
              </small>
            </div>
            <div className="stat-box">
              <span>Average total range gain</span>
              <strong>
                +{formatNumber(selectedMinmaxRow.totalGainValue, 0)} (+
                {formatNumber(selectedMinmaxRow.totalGainPercent, 2)}%)
              </strong>
              <small className="stat-sub">
                Avg accepted roll +
                {formatNumber(selectedMinmaxRow.estimate.averageAttribute, 2)}{' '}
                {mainStatLabel} / +
                {formatNumber(selectedMinmaxRow.estimate.averageAttack, 2)} Watt
                · {formatNumber(selectedMinmaxRow.averageGainPercent, 2)}% / scroll
              </small>
            </div>
          </div>
          <p className="scs-advisor-explainer">
            Min-Max chase accepts only the Top 1–{minmaxTopN} outcomes by range gain. Each
            row shows what you get by accepting every roll down through that rank. Range
            increase is the estimated damage-range gain; actual DPM scales with range and
            skill multipliers. Total range increase applies that row&apos;s average
            accepted roll to every slot and recalculates final range, matching SCS
            Progression Impact. Average PP uses tier generate/reroll/take-out costs with no
            budget cap.
          </p>
          <div className="table-wrap">
            <table className="scs-advisor-table scs-minmax-table">
              <thead>
                <tr>
                  <th>Rank set</th>
                  <th>Roll added</th>
                  <th className="num">
                    Range
                    <br />
                    increase / scroll
                  </th>
                  <th className="num">
                    Total range
                    <br />
                    increase
                  </th>
                  <th className="num">
                    Average PP
                    <br />
                    / scroll
                  </th>
                  <th className="num">
                    Average total
                    <br />
                    PP
                  </th>
                  {hasBudget && (
                    <th className="num">
                      Chance
                      <br />
                      within budget
                    </th>
                  )}
                </tr>
              </thead>
              <tbody>
                {minmaxRows.map((row) => {
                  const rowBudgetChance = hasBudget
                    ? scsBudgetCompletionProbability(
                        tier,
                        row.estimate.probability,
                        slots,
                        effectiveBudget,
                      )
                    : null;
                  return (
                    <tr
                      key={row.rank}
                      className={
                        row.rank === minmaxTopN
                          ? 'scs-advisor-selected-row'
                          : undefined
                      }
                    >
                      <td>
                        <div className="scs-minmax-rank">
                          <strong>Top {row.rank} ·</strong>{' '}
                          <small className="stat-sub">
                            {row.rank}/66 accepted
                          </small>
                        </div>
                      </td>
                      <td>
                        <span
                          className="scs-roll-chip scs-roll-chip-rank"
                          title={`+${row.addedOutcome.attribute} ${mainStatLabel} / +${row.addedOutcome.attack} Watt`}
                        >
                          +{row.addedOutcome.attribute}/{row.addedOutcome.attack}
                        </span>
                      </td>
                      <td className="num">
                        +{formatNumber(row.averageGainValue, 0)}
                        <small className="stat-sub scs-table-sub">
                          +{formatNumber(row.averageGainPercent, 2)}%
                        </small>
                      </td>
                      <td className="num">
                        +{formatNumber(row.totalGainValue, 0)}
                        <small className="stat-sub scs-table-sub">
                          +{formatNumber(row.totalGainPercent, 2)}% over {slots} slot
                          {slots === 1 ? '' : 's'}
                        </small>
                      </td>
                      <td className="num">
                        {formatPp(row.estimate.expectedPerScrollPp)}
                      </td>
                      <td className="num">
                        {formatPp(row.estimate.expectedTotalPp)}
                      </td>
                      {hasBudget && (
                        <td className="num">
                          {rowBudgetChance === null
                            ? '—'
                            : formatProbabilityPercent(rowBudgetChance)}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showAnyTarget && (
        <div className="scs-advisor-grid-action-row">
          <button
            type="button"
            className="json-button scs-grid-action-button"
            title="Apply this policy to Active Thresholds, open Deep Dive, and show matching cells on Scroll Outcomes"
            onClick={() => {
              applyRecommendation();
              if (activePolicyTone) {
                onViewAcceptedOnGrid?.(activePolicyLabel, activePolicyTone);
              }
            }}
          >
            Apply &amp; view all viable SCS combinations
          </button>
        </div>
      )}

      {acceptedRollOutcomes.length > 0 && (
        <div className="scs-advisor-rolls">
          <span className="scs-advisor-rolls-label">{acceptedRollLabel}</span>
          <div className="scs-roll-chip-grid">
            {acceptedRollOutcomes.map((outcome) => (
              <span
                key={outcome.id}
                className={`scs-roll-chip scs-roll-chip-${activePolicyTone ?? 'rank'}`}
                title={`+${outcome.attribute} ${mainStatLabel} / +${outcome.attack} Watt`}
              >
                +{outcome.attribute}/{outcome.attack}
              </span>
            ))}
          </div>
        </div>
      )}

      {showRecommendation ? (
        <div className="scs-advisor-tables">
          <div>
            <p className="scs-advisor-explainer">
              Each confidence row picks a different threshold. A lower confidence
              target can choose a rarer, higher-gain threshold, so its chance within
              budget can exceed the target and its average PP can be higher. The
              planner shows the budget needed for the selected threshold.
            </p>
            <div className="table-wrap">
            <table className="scs-advisor-table scs-advisor-recommendations-table">
              <thead>
                <tr>
                  <th>
                    Confidence
                    <br />
                    target
                  </th>
                  <th>
                    Recommended
                    <br />
                    threshold
                  </th>
                  <th className="num">
                    Accepted
                    <br />
                    rolls
                  </th>
                  <th className="num">
                    Chance
                    <br />
                    within budget
                  </th>
                  <th className="num">
                    Average PP
                    <br />
                    to finish
                  </th>
                  <th className="num">
                    Average total
                    <br />
                    range gain
                  </th>
                </tr>
              </thead>
              <tbody>
                {recommendations.map((recommendation) => {
                  const label = formatScsPolicyCandidate(recommendation.candidate);
                  const selected =
                    recommendation.confidence === scs.advisorConfidence;
                  return (
                    <tr
                      key={recommendation.confidence}
                      className={
                        selected ? 'scs-advisor-selected-row' : undefined
                      }
                    >
                      <td>{recommendation.confidence}%</td>
                      <td>
                        {label.primary}
                        {label.detail && (
                          <small className="stat-sub scs-table-sub">
                            {label.detail}
                          </small>
                        )}
                      </td>
                      <td className="num">
                        {recommendation.candidate.acceptedCount}/66
                      </td>
                      <td className="num">
                        {formatProbabilityPercent(recommendation.completionProbability)}
                      </td>
                      <td className="num">
                        {formatPp(
                          recommendation.candidate.estimate.expectedTotalPp,
                        )}
                      </td>
                      <td className="num">
                        +{formatNumber(recommendation.candidate.totalGainValue, 0)} (+
                        {formatNumber(
                          recommendation.candidate.totalGainPercent,
                          2,
                        )}%)
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            </div>
          </div>
          {renderConfidencePlanner()}
        </div>
      ) : (
        renderConfidencePlanner()
      )}
      <p className="scs-advisor-meta">
        Budget used:{' '}
        {hoursMode
          ? farmingPpHour > 0
            ? `${formatNumber(hoursValue, 2)} h × ${formatNumber(farmingPpHour, 2)} PP/h (${farmingRateLabel}) = ${formatPp(effectiveBudget)}`
            : '—'
          : formatPp(effectiveBudget)}{' '}
        ·{' '}
        {goalIsMinMax
          ? `Min-Max chase (Top ${minmaxTopN})`
          : fixedMode
            ? 'Finish gear (fixed target)'
            : 'Finish gear (recommend)'}{' '}
        · {candidates.length} policies compared.
      </p>
    </section>
  );
}
