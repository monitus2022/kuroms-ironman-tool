import {
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
  SCS_TOTAL_OUTCOMES,
} from '../domain/scs';
import {
  estimateScsBatchThreshold,
  estimateScsBatchTopN,
  getScsBatchRecommendations,
  type ScsBatchEstimate,
  type ScsBatchThresholdCandidate,
} from '../domain/scsBatch';
import { SCS_CONFIDENCE_TARGETS } from '../domain/scsAdvisor';
import type {
  ScsOutcomeWithRange,
  ScsTotalGainProjector,
} from '../domain/scsAdvisor';
import type { ScsState, ScsTier } from '../domain/types';
import {
  formatNumber,
  formatPercent,
  formatProbabilityPercent,
} from '../format';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';

function formatPp(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, 0)} PP`;
}

interface ScsBatchPlannerCardProps {
  scs: ScsState;
  tier: ScsTier;
  slots: number;
  budget: number;
  hasRangeStats: boolean;
  mainStatLabel: string;
  outcomes: ScsOutcomeWithRange[];
  projectTotalRangeGain: ScsTotalGainProjector;
  onUpdate: (patch: Partial<ScsState>) => void;
}

function BatchResultCard({
  title,
  subtitle,
  badge,
  result,
  rank,
  slots,
  budget,
  confidence,
  hasRangeStats,
  pickRule,
}: {
  title: string;
  subtitle: string;
  badge: string;
  result: ScsBatchEstimate;
  rank?: number;
  slots: number;
  budget: number;
  confidence: number;
  hasRangeStats: boolean;
  pickRule: string;
}) {
  const hasAccepted = result.acceptedCount > 0;
  const isRank = typeof rank === 'number';
  const averageRoll = hasAccepted
    ? `+${formatNumber(result.estimate.averageAttribute, 2)} / +${formatNumber(
        result.estimate.averageAttack,
        2,
      )}`
    : '—';
  const rangeGain =
    hasRangeStats && hasAccepted
      ? `+${formatNumber(result.totalRangeGainValue, 0)}`
      : '—';
  const rangeGainPercent =
    hasRangeStats && hasAccepted
      ? formatPercent(result.totalRangeGainPercent, 2)
      : '—';
  const budgetNeedsIncrease =
    budget > 0 &&
    result.requiredBudget !== null &&
    result.requiredBudget > budget + 1e-6;
  const generated = result.expectedGeneratedScrolls;
  const wasted = result.expectedWastedScrolls;

  return (
    <article
      className={`scs-batch-path-card${isRank ? ' scs-batch-rank-card' : ''}`}
    >
      <div className="scs-batch-path-header">
        <div>
          <h3>{title}</h3>
          <p className="scs-batch-path-subtitle">{subtitle}</p>
        </div>
        <span className="badge">{badge}</span>
      </div>

      <p className="scs-batch-filter-line">
        <strong>
          {isRank
            ? `Generator floor: +${result.minAttribute}/+${result.minAttack} or better`
            : `+${result.minAttribute}/+${result.minAttack} or better`}
        </strong>
        <span>
          {result.floorCount}/{SCS_TOTAL_OUTCOMES} generated ·{' '}
          {isRank
            ? `Top ${result.acceptedCount}/${SCS_TOTAL_OUTCOMES} scrolled`
            : `${result.acceptedCount}/${SCS_TOTAL_OUTCOMES} scrolled`}
        </span>
      </p>
      <p className="scs-batch-pick-rule">{pickRule}</p>

      <div className="scs-batch-metrics">
        <div className="scs-batch-metric">
          <span>Expected PP to fill {slots} slot{slots === 1 ? '' : 's'}</span>
          <strong>{hasAccepted ? formatPp(result.estimate.expectedTotalPp) : '—'}</strong>
          <small>
            {hasAccepted
              ? `≈ ${formatPp(result.estimate.expectedPerScrollPp)} / scroll`
              : 'No eligible scroll'}
          </small>
        </div>
        <div className="scs-batch-metric">
          <span>Chance within budget</span>
          <strong>{formatProbabilityPercent(result.completionProbability)}</strong>
          <small>
            {budget > 0 ? `Budget: ${formatPp(budget)}` : 'Enter budget in Inputs'}
          </small>
        </div>
        <div className="scs-batch-metric">
          <span>Expected selected roll</span>
          <strong>{averageRoll}</strong>
          <small>
            {hasAccepted
              ? `Avg range gain ${hasRangeStats ? `+${formatNumber(result.averageRangeGainValue, 0)}` : '—'} / scroll`
              : 'Lower the filter to allow scrolls'}
          </small>
        </div>
        <div className="scs-batch-metric">
          <span>Total range gain ({slots} slot{slots === 1 ? '' : 's'})</span>
          <strong>{rangeGain}</strong>
          <small>{rangeGainPercent}</small>
        </div>
      </div>

      <div className="scs-batch-notes">
        {generated !== null && (
          <p className="scs-batch-note">
            Expected scrolls delivered:{' '}
            <strong>{formatNumber(generated, 2)}</strong>
            {wasted !== null && wasted > 0.005
              ? ` · wasted: ${formatNumber(wasted, 2)}`
              : ' · no wasted scrolls'}
          </p>
        )}
        {budget <= 0 && (
          <p className="scs-batch-note">
            Enter a PP budget in Inputs to see your chance to fill all {slots}{' '}
            slots.
          </p>
        )}
        {hasAccepted && result.requiredBudget !== null && (
          <p
            className={`scs-batch-note${
              budgetNeedsIncrease ? ' scs-batch-note-warning' : ''
            }`}
          >
            {budgetNeedsIncrease
              ? `Increase budget to ${formatPp(result.requiredBudget)} for a ${confidence}% chance to fill all slots.`
              : `${confidence}% finish chance needs ${formatPp(result.requiredBudget)}.`}
          </p>
        )}
      </div>

      {isRank && result.acceptedOutcomes.length > 0 && (
        <details className="scs-batch-details">
          <summary>View Top {rank} scroll outcomes</summary>
          <div className="scs-roll-chip-grid">
            {result.acceptedOutcomes.map((outcome) => (
              <span
                key={outcome.id}
                className="scs-roll-chip scs-roll-chip-rank"
              >
                +{outcome.attribute}/+{outcome.attack}
              </span>
            ))}
          </div>
        </details>
      )}
    </article>
  );
}

function ThresholdRecommendationChip({
  label,
  candidate,
  floorAttribute,
  floorAttack,
  onUse,
}: {
  label: string;
  candidate: ScsBatchThresholdCandidate | null;
  floorAttribute: number;
  floorAttack: number;
  onUse: (minAttribute: number, minAttack: number) => void;
}) {
  if (!candidate) {
    return (
      <div className="scs-batch-reco">
        <span>{label}</span>
        <em>No filter reaches the target chance within this budget.</em>
      </div>
    );
  }
  const inUse =
    candidate.minAttribute === floorAttribute &&
    candidate.minAttack === floorAttack;
  return (
    <div className="scs-batch-reco">
      <span>{label}</span>
      <strong>
        +{candidate.minAttribute}/+{candidate.minAttack}
      </strong>
      <small>
        Avg roll +{formatNumber(candidate.result.estimate.averageAttribute, 2)}
        /+{formatNumber(candidate.result.estimate.averageAttack, 2)} ·{' '}
        {formatPp(candidate.result.estimate.expectedTotalPp)}
      </small>
      <button
        type="button"
        className="json-button"
        disabled={inUse}
        onClick={() => onUse(candidate.minAttribute, candidate.minAttack)}
      >
        {inUse ? 'In use' : 'Use'}
      </button>
    </div>
  );
}

export function ScsBatchPlannerCard({
  scs,
  tier,
  slots,
  budget,
  hasRangeStats,
  mainStatLabel,
  outcomes,
  projectTotalRangeGain,
  onUpdate,
}: ScsBatchPlannerCardProps) {
  const confidence = scs.advisorConfidence;
  const mode = scs.batchMode === 'threshold' ? 'threshold' : 'rank';
  const floorAttribute = Math.min(
    SCS_ATTRIBUTE_VALUES[SCS_ATTRIBUTE_VALUES.length - 1],
    Math.max(SCS_ATTRIBUTE_VALUES[0], Math.round(scs.batchMinAttribute)),
  );
  const floorAttack = Math.min(
    SCS_ATTACK_VALUES[SCS_ATTACK_VALUES.length - 1],
    Math.max(SCS_ATTACK_VALUES[0], Math.round(scs.batchMinAttack)),
  );
  const rawTopN =
    typeof scs.batchTopN === 'number' && Number.isFinite(scs.batchTopN)
      ? scs.batchTopN
      : 10;
  const topN = Math.min(SCS_TOTAL_OUTCOMES, Math.max(1, Math.round(rawTopN)));
  const baseInput = {
    tier,
    slots,
    budget,
    confidence,
    outcomes,
    projectTotalGain: projectTotalRangeGain,
  };
  const topNResult = estimateScsBatchTopN(topN, baseInput);
  const thresholdResult = estimateScsBatchThreshold(
    floorAttribute,
    floorAttack,
    baseInput,
  );
  const recommendations = getScsBatchRecommendations(baseInput);
  const canRecommend = slots > 0 && budget > 0 && hasRangeStats;

  return (
    <section className="card scs-batch-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Batch SCS Planner</h2>
          <HelpHint text="Planner outcome for the path selected in Step 2. Top N mode keeps the Top N outcomes by range gain for your saved character, uses the lowest main stat and Watt inside those Top N as the generator filter, discards generated by-products outside Top N, and re-runs the remaining gap until all slots are filled. Strict threshold mode uses a rectangular filter like +16/+10 and scrolls every generated scroll; such filters can exclude comparable off-corner rolls like +20/+9. The generator auto-rerolls until the requested scrolls are delivered or PP runs out, using the same generate, reroll, and take-out costs as 1-by-1 generation. Chance within budget uses the exact negative-binomial completion probability. Range gain is estimated damage-range gain; actual DPM scales with range and skill multipliers." />
        </div>
        <span className="badge">Auto-generate</span>
      </div>

      <div className="scs-batch-context">
        <span className="badge">SCS {tier}</span>
        <span className="badge">
          {slots} slot{slots === 1 ? '' : 's'} to fill
        </span>
        <span className="badge">
          {budget > 0 ? `Budget ${formatPp(budget)}` : 'No budget set'}
        </span>
        <label className="scs-batch-confidence">
          <span>Confidence target</span>
          <select
            aria-label="Batch recommendation confidence target"
            value={confidence}
            onChange={(event) =>
              onUpdate({
                advisorConfidence: Number(event.target.value) as ScsState['advisorConfidence'],
              })
            }
          >
            {SCS_CONFIDENCE_TARGETS.map((target) => (
              <option key={target} value={target}>
                {target}% chance
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="scs-batch-controls">
        <div className="field">
          <span>SCS stat wanted</span>
          <div className="stat-box scs-readonly-box scs-batch-stat-box">
            <strong>{mainStatLabel} + Watt</strong>
            <small className="stat-sub">
              Auto-selected from your saved class main stat
            </small>
          </div>
        </div>
        {mode === 'rank' ? (
          <>
            <div className="field scs-batch-topn-field">
              <span>Top N scrolls to keep (1–66)</span>
              <div className="scs-batch-topn-options">
                <label className="scs-batch-topn-option">
                  <span className="scs-batch-topn-option-label">Manual</span>
                  <NumInput
                    aria-label="Top N scrolls to keep"
                    value={scs.batchTopN}
                    min={1}
                    max={SCS_TOTAL_OUTCOMES}
                    step={1}
                    onValueChange={(value) => onUpdate({ batchTopN: value })}
                  />
                </label>
                <div className="scs-batch-topn-option scs-batch-topn-recommended">
                  <span className="scs-batch-topn-option-label">Recommended</span>
                  {recommendations.topN ? (
                    <>
                      <div className="scs-batch-topn-rec-top">
                        <strong>Top {recommendations.topN.rank}</strong>
                        <button
                          type="button"
                          className="json-button"
                          disabled={recommendations.topN.rank === topN}
                          onClick={() =>
                            onUpdate({
                              batchTopN: recommendations.topN?.rank ?? topN,
                            })
                          }
                        >
                          {recommendations.topN.rank === topN ? 'Applied' : 'Use'}
                        </button>
                      </div>
                      <small>
                        Floor +{recommendations.topN.result.minAttribute}/
                        {recommendations.topN.result.minAttack} · avg roll +
                        {formatNumber(
                          recommendations.topN.result.estimate.averageAttribute,
                          2,
                        )}
                        /+
                        {formatNumber(
                          recommendations.topN.result.estimate.averageAttack,
                          2,
                        )}{' '}
                        ·{' '}
                        {formatPp(
                          recommendations.topN.result.estimate.expectedTotalPp,
                        )}
                      </small>
                    </>
                  ) : (
                    <em className="scs-batch-topn-empty">
                      {budget <= 0 || !hasRangeStats
                        ? 'Enter budget and character stats for a recommendation.'
                        : `No Top N reaches ${confidence}% within this budget.`}
                    </em>
                  )}
                </div>
              </div>
            </div>
            <div className="field">
              <span>Generator filter (auto)</span>
              <div className="scs-generator-filter-result" aria-live="polite">
                <div className="scs-generator-filter-heading">
                  <span className="scs-generator-filter-kicker">
                    Enter this in the SCS generator
                  </span>
                  <span className="badge">Final filter</span>
                </div>
                <strong>
                  {topNResult
                    ? `+${topNResult.minAttribute} / +${topNResult.minAttack}`
                    : '—'}
                </strong>
                <small>Lowest main stat / Watt inside Top {topN}</small>
              </div>
            </div>
          </>
        ) : (
          <>
            <label className="field">
              <span>Minimum main stat</span>
              <select
                aria-label="Minimum main stat"
                value={floorAttribute}
                onChange={(event) =>
                  onUpdate({ batchMinAttribute: Number(event.target.value) })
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
              <span>Minimum Watt</span>
              <select
                aria-label="Minimum Watt"
                value={floorAttack}
                onChange={(event) =>
                  onUpdate({ batchMinAttack: Number(event.target.value) })
                }
              >
                {SCS_ATTACK_VALUES.map((value) => (
                  <option key={value} value={value}>
                    +{value}
                  </option>
                ))}
              </select>
            </label>
          </>
        )}
      </div>

      {mode === 'threshold' && (
        <div className="field">
          <span>Generator filter (final)</span>
          <div className="scs-generator-filter-result" aria-live="polite">
            <div className="scs-generator-filter-heading">
              <span className="scs-generator-filter-kicker">
                Enter this in the SCS generator
              </span>
              <span className="badge">Final filter</span>
            </div>
            <strong>
              +{thresholdResult.minAttribute} / +{thresholdResult.minAttack}
            </strong>
            <small>Scroll every generated scroll at this threshold.</small>
          </div>
        </div>
      )}

      {slots <= 0 ? (
        <p className="special-rule">
          Enter scroll slots to fill in the Inputs card above to plan a batch.
        </p>
      ) : (
        <>
          {mode === 'threshold' &&
            (canRecommend ? (
              <div className="scs-batch-recos single">
                <ThresholdRecommendationChip
                  label={`Best strict filter for ${confidence}% chance`}
                  candidate={recommendations.threshold}
                  floorAttribute={floorAttribute}
                  floorAttack={floorAttack}
                  onUse={(minAttribute, minAttack) =>
                    onUpdate({
                      batchMinAttribute: minAttribute,
                      batchMinAttack: minAttack,
                    })
                  }
                />
              </div>
            ) : (
              <p className="field-note scs-batch-hint">
                {budget <= 0
                  ? 'Enter a PP budget in Inputs to get suggested filters and finish chances.'
                  : 'Enter your character stats and Weapon attack in My Character to get range-based filter suggestions.'}
              </p>
            ))}

          <div className="scs-batch-paths single">
            {mode === 'rank' ? (
              topNResult && (
                <BatchResultCard
                  title={`Top ${topNResult.rank} by range gain`}
                  subtitle="Rank-based scroll filter: keep the best combinations for your saved character."
                  badge="Top N"
                  result={topNResult}
                  rank={topNResult.rank}
                  slots={slots}
                  budget={budget}
                  confidence={confidence}
                  hasRangeStats={hasRangeStats}
                  pickRule={
                    topNResult.floorCount > topNResult.acceptedCount
                      ? `Scroll Top ${topNResult.rank} outcomes; discard the ${topNResult.floorCount - topNResult.acceptedCount} by-product outcomes outside Top ${topNResult.rank} and re-run the gap.`
                      : `Every generated outcome is in Top ${topNResult.rank}; no by-products.`
                  }
                />
              )
            ) : (
              <BatchResultCard
                title={`Strict threshold: +${thresholdResult.minAttribute}/+${thresholdResult.minAttack} or better`}
                subtitle="Rectangular filter: scroll every generated scroll."
                badge="Strict"
                result={thresholdResult}
                slots={slots}
                budget={budget}
                confidence={confidence}
                hasRangeStats={hasRangeStats}
                pickRule="Scroll every generated scroll."
              />
            )}
          </div>
        </>
      )}
    </section>
  );
}
