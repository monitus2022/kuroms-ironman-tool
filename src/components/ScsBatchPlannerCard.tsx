import {
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
} from '../domain/scs';
import {
  estimateScsBatchPath,
  getScsBatchRecommendations,
  type ScsBatchCandidate,
  type ScsBatchPathEstimate,
} from '../domain/scsBatch';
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

function BatchPathCard({
  title,
  subtitle,
  badge,
  result,
  slots,
  budget,
  confidence,
  hasRangeStats,
}: {
  title: string;
  subtitle: string;
  badge: string;
  result: ScsBatchPathEstimate;
  slots: number;
  budget: number;
  confidence: number;
  hasRangeStats: boolean;
}) {
  const hasAccepted = result.acceptedCount > 0;
  const averageRoll = hasAccepted
    ? `+${formatNumber(result.estimate.averageAttribute, 2)} / +${formatNumber(
        result.estimate.averageAttack,
        2,
      )}`
    : '—';
  const rangeGain = hasRangeStats && hasAccepted
    ? `+${formatNumber(result.totalRangeGainValue, 0)}`
    : '—';
  const rangeGainPercent = hasRangeStats && hasAccepted
    ? formatPercent(result.totalRangeGainPercent, 2)
    : '—';
  const budgetNeedsIncrease =
    budget > 0 &&
    result.requiredBudget !== null &&
    result.requiredBudget > budget + 1e-6;
  const generated = result.expectedGeneratedScrolls;
  const wasted = result.expectedWastedScrolls;

  return (
    <article className="scs-batch-path-card">
      <div className="scs-batch-path-header">
        <div>
          <h3>{title}</h3>
          <p className="scs-batch-path-subtitle">{subtitle}</p>
        </div>
        <span className="badge">{badge}</span>
      </div>

      <p className="scs-batch-filter-line">
        <strong>
          +{result.minAttribute}/+{result.minAttack} or better
        </strong>
        <span>
          {result.floorCount}/66 outcomes generated · {result.acceptedCount}/66
          worth scrolling
        </span>
      </p>
      <p className="scs-batch-pick-rule">
        {result.path === 'strict'
          ? 'Scroll every generated scroll.'
          : `Skip the exact +${result.minAttribute}/+${result.minAttack} floor roll and keep anything better.`}
      </p>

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
            Enter a PP budget or Farming hours in Inputs to see your chance to
            fill all {slots} slots.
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
    </article>
  );
}

function RecommendationChip({
  label,
  candidate,
  floorAttribute,
  floorAttack,
  onUse,
}: {
  label: string;
  candidate: ScsBatchCandidate | null;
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
  const floorAttribute = Math.min(
    SCS_ATTRIBUTE_VALUES[SCS_ATTRIBUTE_VALUES.length - 1],
    Math.max(SCS_ATTRIBUTE_VALUES[0], Math.round(scs.batchMinAttribute)),
  );
  const floorAttack = Math.min(
    SCS_ATTACK_VALUES[SCS_ATTACK_VALUES.length - 1],
    Math.max(SCS_ATTACK_VALUES[0], Math.round(scs.batchMinAttack)),
  );
  const baseInput = {
    tier,
    slots,
    budget,
    confidence,
    outcomes,
    projectTotalGain: projectTotalRangeGain,
  };
  const strictResult = estimateScsBatchPath(
    'strict',
    floorAttribute,
    floorAttack,
    baseInput,
  );
  const looseResult = estimateScsBatchPath(
    'loose',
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
          <HelpHint text="Models the new batch SCS generator. You choose the stat wanted (taken from your saved class main stat) and a minimum main stat / Watt filter; the generator auto-rerolls until the requested scrolls are delivered or PP runs out, using the same generate, reroll, and take-out costs as 1-by-1 generation. Strict scrolls every generated scroll. Loose generates with the same filter but skips the exact minimum floor roll and keeps anything better, so you get extra rejected floor scrolls in inventory; you re-run the remaining gap until all slots are filled. Chance within budget uses the exact negative-binomial completion probability. Range gain is estimated damage-range gain; actual DPM scales with range and skill multipliers." />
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
        <span className="badge">
          Goal: {confidence}% chance within budget
        </span>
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
      </div>

      {slots <= 0 ? (
        <p className="special-rule">
          Enter scroll slots to fill in the Inputs card above to plan a batch.
        </p>
      ) : (
        <>
          {canRecommend ? (
            <div className="scs-batch-recos">
              <RecommendationChip
                label={`Best strict filter for ${confidence}% chance`}
                candidate={recommendations.strict}
                floorAttribute={floorAttribute}
                floorAttack={floorAttack}
                onUse={(minAttribute, minAttack) =>
                  onUpdate({
                    batchMinAttribute: minAttribute,
                    batchMinAttack: minAttack,
                  })
                }
              />
              <RecommendationChip
                label={`Best loose filter for ${confidence}% chance`}
                candidate={recommendations.loose}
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
                ? 'Enter a PP budget or Farming hours in Inputs to get suggested filters and finish chances.'
                : 'Enter your character stats and Weapon attack in My Character to get range-based filter suggestions.'}
            </p>
          )}

          <div className="scs-batch-paths">
            <BatchPathCard
              title="Path 1 — Above & scroll"
              subtitle="Strict filter: scroll everything the generator delivers."
              badge="Strict"
              result={strictResult}
              slots={slots}
              budget={budget}
              confidence={confidence}
              hasRangeStats={hasRangeStats}
            />
            <BatchPathCard
              title="Path 2 — Loose filter + pick"
              subtitle="Generate lower, then skip the minimum roll and keep better outcomes."
              badge="Loose"
              result={looseResult}
              slots={slots}
              budget={budget}
              confidence={confidence}
              hasRangeStats={hasRangeStats}
            />
          </div>
        </>
      )}
    </section>
  );
}
