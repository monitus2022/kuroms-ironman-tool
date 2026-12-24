import {
  estimateScsThreshold,
  SCS_TIERS,
  scsRequiredBudgetForConfidence,
} from '../domain/scs';
import {
  formatScsPolicyCandidate,
  SCS_CONFIDENCE_TARGETS,
  type ScsAdvisorRecommendation,
  type ScsPolicyCandidate,
} from '../domain/scsAdvisor';
import { toNum } from '../domain/formula';
import type {
  ScsConfidenceTarget,
  ScsState,
  ScsTier,
} from '../domain/types';
import { formatHours, formatNumber, formatPercent } from '../format';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';

interface ScsBudgetAdvisorCardProps {
  scs: ScsState;
  tier: ScsTier;
  slots: number;
  effectiveBudget: number;
  farmingPpHour: number;
  hasRangeStats: boolean;
  mainStatLabel: string;
  candidates: ScsPolicyCandidate[];
  recommendations: ScsAdvisorRecommendation[];
  onUpdate: (patch: Partial<ScsState>) => void;
}

function formatPp(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, 0)} PP`;
}

export function ScsBudgetAdvisorCard({
  scs,
  tier,
  slots,
  effectiveBudget,
  farmingPpHour,
  hasRangeStats,
  mainStatLabel,
  candidates,
  recommendations,
  onUpdate,
}: ScsBudgetAdvisorCardProps) {
  const configuration = SCS_TIERS[tier];
  const minFillCost = Math.max(0, slots) * (
    configuration.generatePp + configuration.takeoutPp
  );
  const hasBudget = effectiveBudget > 0;
  const hoursMode = scs.budgetMode === 'hours';
  const hoursValue = toNum(scs.budgetHours);
  const hoursUnavailable = hoursMode && hoursValue > 0 && farmingPpHour <= 0;
  const selectedRecommendation =
    recommendations.find(
      (recommendation) => recommendation.confidence === scs.advisorConfidence,
    ) ?? null;
  const recommendedCandidate = selectedRecommendation?.candidate ?? null;
  const recommendationMeta = recommendedCandidate
    ? formatScsPolicyCandidate(recommendedCandidate)
    : null;
  const showRecommendation = Boolean(
    hasRangeStats &&
      slots > 0 &&
      selectedRecommendation &&
      recommendedCandidate &&
      recommendationMeta,
  );

  const fallbackActiveValue = estimateScsThreshold(
    tier,
    scs.minAttribute,
    scs.minAttack,
    slots,
  );
  const confidenceEstimate =
    showRecommendation && recommendedCandidate
      ? recommendedCandidate.estimate
      : fallbackActiveValue;
  const confidencePolicyLabel = showRecommendation
    ? 'the recommended policy'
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

  const applyRecommendation = () => {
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

  const budgetMessage = !hasRangeStats
    ? 'Enter your character stats and Weapon attack in My Character first to rank thresholds.'
    : slots <= 0
      ? 'Enter at least one scroll slot to enable the Advisor.'
      : hoursUnavailable
        ? 'Saved Farming Calculator PP/hour is unavailable. Enter farming data in Farming Calculator or use PP budget mode.'
        : !hasBudget
          ? hoursMode
            ? 'Enter available farming hours above, or switch to PP budget mode.'
            : 'Enter a PP budget in Inputs above, or switch to Farming hours mode.'
          : !selectedRecommendation
            ? effectiveBudget < minFillCost
              ? `Budget is below the minimum ${formatPp(minFillCost)} needed to fill ${slots} slot${slots === 1 ? '' : 's'} even when accepting every outcome.`
              : 'No threshold reaches the selected confidence target within this budget.'
            : null;

  const selectedConfidenceLabel = `${scs.advisorConfidence}%`;

  return (
    <section className="card scs-advisor-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Budget &amp; Settle Advisor</h2>
          <HelpHint text="Evaluates all unique value and rank acceptance policies (rank and % of max produce equivalent top-N sets) and recommends the policy with the highest expected total range gain that meets your completion-confidence target within the effective PP budget. Completion probability uses the exact negative-binomial distribution for N accepted scrolls. Confidence PP is the minimum budget that reaches each chance, rounded up to the tier's reroll-cost increments. Use recommendation applies the policy to the matching Active Threshold." />
        </div>
        <div className="result-header-actions">
          <button
            type="button"
            className="json-button"
            disabled={!showRecommendation}
            title="Apply the recommended threshold to Active Thresholds"
            onClick={applyRecommendation}
          >
            Use recommendation
          </button>
        </div>
      </div>

      <div className="scs-advisor-controls">
        <div className="field">
          <span className="field-label">Budget source</span>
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
              onClick={() => onUpdate({ budgetMode: 'pp' })}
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
              onClick={() => onUpdate({ budgetMode: 'hours' })}
            >
              Farming hours
            </button>
          </div>
        </div>

        {hoursMode ? (
          <label className="field">
            <span>Available farming hours</span>
            <NumInput
              value={scs.budgetHours}
              min={0}
              step="any"
              placeholder="e.g. 2"
              onValueChange={(value) => onUpdate({ budgetHours: value })}
            />
            <small className="field-note">
              {farmingPpHour > 0
                ? `× ${formatNumber(farmingPpHour, 2)} PP/hour = ${formatPp(effectiveBudget)} effective budget`
                : 'Saved Farming Calculator PP/hour is unavailable'}
            </small>
          </label>
        ) : (
          <div className="stat-box scs-advisor-budget-box">
            <span>Effective PP budget (from Inputs)</span>
            <strong>{hasBudget ? formatPp(effectiveBudget) : '—'}</strong>
            <small className="stat-sub">
              {hasBudget
                ? `${slots} slot${slots === 1 ? '' : 's'} to fill`
                : 'Enter a budget above or use Farming hours'}
            </small>
          </div>
        )}

        <label className="field">
          <span>Advisor confidence target</span>
          <select
            value={scs.advisorConfidence}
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
            {hoursMode
              ? 'Farming hours convert using saved PP/hour and apply across SCS budget checks.'
              : 'Uses the PP budget entered in Inputs.'}
          </small>
        </label>
      </div>

      {budgetMessage && (
        <p className="special-rule scs-character-reminder scs-advisor-message">
          {budgetMessage}
        </p>
      )}

      {showRecommendation &&
        selectedRecommendation &&
        recommendedCandidate &&
        recommendationMeta && (
        <>
          <div className="result-grid scs-advisor-stats">
            <div className="stat-box accent">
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
                {formatPercent(
                  selectedRecommendation.completionProbability * 100,
                  2,
                )}
              </strong>
              <small className="stat-sub">
                Target ≥ {scs.advisorConfidence}% ·{' '}
                {formatPercent(recommendedCandidate.estimate.probability * 100, 2)}{' '}
                per roll
              </small>
            </div>
            <div className="stat-box">
              <span>Expected PP for {slots} slot{slots === 1 ? '' : 's'}</span>
              <strong>{formatPp(recommendedCandidate.estimate.expectedTotalPp)}</strong>
              <small className="stat-sub">
                {formatPp(recommendedCandidate.estimate.expectedPerScrollPp)} per scroll
                {farmingPpHour > 0 &&
                recommendedCandidate.estimate.expectedTotalPp !== null
                  ? ` · ${formatHours(recommendedCandidate.estimate.expectedTotalPp / farmingPpHour)}`
                  : ''}
              </small>
            </div>
            <div className="stat-box">
              <span>Expected total range gain</span>
              <strong>
                +{formatNumber(recommendedCandidate.totalGainValue, 0)}
              </strong>
              <small className="stat-sub">
                Avg roll +{formatNumber(recommendedCandidate.estimate.averageAttribute, 2)}{' '}
                {mainStatLabel} / +
                {formatNumber(recommendedCandidate.estimate.averageAttack, 2)} WATK ·{' '}
                {formatNumber(recommendedCandidate.averageGainPercent, 2)}% / scroll
              </small>
            </div>
          </div>

          <div className="scs-advisor-tables">
            <div className="table-wrap">
              <table className="scs-advisor-table">
                <thead>
                  <tr>
                    <th>Confidence target</th>
                    <th>Recommended threshold</th>
                    <th className="num">Accepted</th>
                    <th className="num">Completion chance</th>
                    <th className="num">Expected total PP</th>
                    <th className="num">Expected total range gain</th>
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
                          {formatPercent(
                            recommendation.completionProbability * 100,
                            2,
                          )}
                        </td>
                        <td className="num">
                          {formatPp(
                            recommendation.candidate.estimate.expectedTotalPp,
                          )}
                        </td>
                        <td className="num">
                          +{formatNumber(recommendation.candidate.totalGainValue, 0)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div className="table-wrap">
              <table className="scs-advisor-table">
                <thead>
                  <tr>
                    <th>
                      Finish chance for {confidencePolicyLabel}
                      <HelpHint text="Minimum PP budget for at least this chance to fill all scroll slots under the selected policy. Uses the exact negative-binomial distribution and rounds up to the tier's reroll-cost increment. Farming time uses saved Farming Calculator PP/hour." />
                    </th>
                    <th className="num">Required PP</th>
                    <th className="num">Farming time</th>
                  </tr>
                </thead>
                <tbody>
                  {confidenceRows.map((row) => (
                    <tr key={row.confidence}>
                      <td>{row.confidence}% chance</td>
                      <td className="num">{formatPp(row.pp)}</td>
                      <td className="num">
                        {row.pp !== null && farmingPpHour > 0
                          ? formatHours(row.pp / farmingPpHour)
                          : '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {!showRecommendation && (
        <div className="table-wrap scs-advisor-confidence-fallback">
          <table className="scs-advisor-table">
            <thead>
              <tr>
                <th>
                  Finish chance for {confidencePolicyLabel}
                  <HelpHint text="Minimum PP budget for at least this chance to fill all scroll slots under the selected policy. Uses the exact negative-binomial distribution and rounds up to the tier's reroll-cost increment. Farming time uses saved Farming Calculator PP/hour." />
                </th>
                <th className="num">Required PP</th>
                <th className="num">Farming time</th>
              </tr>
            </thead>
            <tbody>
              {confidenceRows.map((row) => (
                <tr key={row.confidence}>
                  <td>{row.confidence}% chance</td>
                  <td className="num">{formatPp(row.pp)}</td>
                  <td className="num">
                    {row.pp !== null && farmingPpHour > 0
                      ? formatHours(row.pp / farmingPpHour)
                      : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <p className="scs-advisor-meta">
        Effective budget:{' '}
        {hoursMode
          ? farmingPpHour > 0
            ? `${formatNumber(hoursValue, 2)} h × ${formatNumber(farmingPpHour, 2)} PP/h = ${formatPp(effectiveBudget)}`
            : '—'
          : formatPp(effectiveBudget)}{' '}
        · {candidates.length} unique policies evaluated.
      </p>
    </section>
  );
}
