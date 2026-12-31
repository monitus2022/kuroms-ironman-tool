import { useState } from 'react';
import {
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
  estimateScsThreshold,
  outcomeId,
} from '../domain/scs';
import { formatNumber, formatPercent } from '../format';
import { HelpHint } from './HelpHint';
import { formatPp, type ScsTabModel } from './useScsTabModel';

export function ScsQuickRangeCard({ model }: { model: ScsTabModel }) {
  const [attribute, setAttribute] = useState(16);
  const [attack, setAttack] = useState(9);
  const {
    metric,
    metricLabel,
    metricTitle,
    attackLabel,
    hasRangeStats,
    mainStatLabel,
    scs,
    slots,
    budget,
  } = model;

  const outcome = { id: outcomeId(attribute, attack), attribute, attack };
  const outcomeResult = hasRangeStats ? metric.valueForOutcome(outcome) : null;
  const gain = outcomeResult?.gain ?? null;
  const gainPercent = outcomeResult?.gainPercent ?? null;
  const projection =
    hasRangeStats && slots > 0
      ? metric.project(attribute, attack, slots)
      : null;
  const estimate = estimateScsThreshold(scs.tier, attribute, attack, slots);
  const expectedPerScrollPp = estimate.expectedPerScrollPp;
  const expectedTotalPp =
    slots > 0 && estimate.expectedTotalPp !== null
      ? estimate.expectedTotalPp
      : null;
  const budgetDelta =
    budget > 0 && expectedTotalPp !== null ? budget - expectedTotalPp : null;

  return (
    <section className="card scs-quick-range-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Quick Roll Calculator</h2>
          <HelpHint
            text={
              metricLabel === 'spell power'
                ? `Pick one possible SCS roll to see its exact spell power increase on your saved Magician and the average self-generation PP for this roll or better using the SCS tier and scroll slots selected on the left. 'This roll or better' accepts any outcome with at least this much INT and Matt. Spell Power uses S = Total INT + 5 × Matt + max(0, Total INT − 10,000), with SCS Matt added as pre-buff gear Matt multiplied by your active attack buff multiplier.`
                : "Pick one possible SCS roll to see its exact range increase on your saved character and the average self-generation PP for this roll or better using the SCS tier and scroll slots selected on the left. 'This roll or better' accepts any outcome with at least this much main stat and Watt. Range increase is estimated damage-range gain; actual DPM scales with range and skill multipliers."
            }
          />
        </div>
      </div>

      <div className="scs-quick-roll-controls">
        <label className="field">
          <span>Main stat gain</span>
          <select
            value={attribute}
            onChange={(event) => setAttribute(Number(event.target.value))}
          >
            {SCS_ATTRIBUTE_VALUES.map((value) => (
              <option key={value} value={value}>
                +{value} {mainStatLabel}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>{attackLabel} gain</span>
          <select
            value={attack}
            onChange={(event) => setAttack(Number(event.target.value))}
          >
            {SCS_ATTACK_VALUES.map((value) => (
              <option key={value} value={value}>
                +{value} {attackLabel}
              </option>
            ))}
          </select>
        </label>
      </div>

      {!hasRangeStats || outcomeResult === null ? (
        <p className="sim-placeholder">
          {metricLabel === 'spell power'
            ? 'Enter INT and Magic attack (Matt) in My Character to see spell power increase and estimate PP for this roll.'
            : `Enter main stat, ${metric.attackInputLabel}, and Mastery % in My Character to see range increase and estimate PP for this roll.`}
        </p>
      ) : (
        <div className="scs-quick-roll-result">
          <div className="scs-quick-roll-hero">
            <span>{metricTitle} increase / scroll</span>
            <strong>
              +{formatNumber(gain ?? 0, 0)}{' '}
              <small>(+{formatPercent(gainPercent ?? 0, 2)})</small>
            </strong>
            <small>
              {formatNumber(metric.currentValue, 0)} →{' '}
              {formatNumber(outcomeResult.value, 0)}{' '}
              {metricLabel === 'spell power'
                ? 'spell power'
                : 'average range'}{' '}
              for +{attribute} {mainStatLabel} / +{attack} {attackLabel}
            </small>
          </div>

          <div className="result-grid scs-quick-roll-stats">
            <div className="stat-box">
              <span>
                {slots > 0
                  ? `Across ${slots} slot${slots === 1 ? '' : 's'}`
                  : 'Across slots'}
              </span>
              <strong>
                {projection
                  ? `+${formatNumber(projection.gainValue, 0)} (+${formatPercent(
                      projection.gainPercent,
                      2,
                    )})`
                  : '—'}
              </strong>
              <small className="stat-sub">
                {projection
                  ? 'If every slot rolls the same outcome'
                  : 'Enter scroll slots to fill'}
              </small>
            </div>
            <div className="stat-box">
              <span>This roll or better</span>
              <strong>
                {expectedPerScrollPp !== null
                  ? `${formatPp(expectedPerScrollPp)} / scroll`
                  : '—'}
              </strong>
              <small className="stat-sub">
                {expectedTotalPp !== null
                  ? `${formatPp(expectedTotalPp)} for ${slots} slot${
                      slots === 1 ? '' : 's'
                    } · `
                  : ''}
                {estimate.acceptedCount}/66 accepted · average self-generation
                cost
              </small>
            </div>
          </div>

          {budgetDelta !== null && expectedTotalPp !== null && (
            <p
              className={`scs-quick-roll-budget ${
                budgetDelta >= 0 ? 'is-within' : 'is-over'
              }`}
            >
              {budgetDelta >= 0
                ? `Expected total is within your ${formatPp(budget)} budget by ${formatPp(budgetDelta)}.`
                : `Expected total is ${formatPp(-budgetDelta)} above your ${formatPp(budget)} budget.`}
            </p>
          )}
        </div>
      )}
    </section>
  );
}
