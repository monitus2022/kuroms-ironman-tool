import {
  classifyScsMarketPrice,
  estimateScsThreshold,
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
  SCS_TOTAL_OUTCOMES,
  type ScsOutcome,
} from '../domain/scs';
import type { ScsState, ScsTier } from '../domain/types';
import { formatHours, formatNumber, formatPercent } from '../format';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';

type ScsOutcomeWithGain = ScsOutcome & {
  rangeGain: number;
  rangeGainPercent: number;
};

interface ScsMarketComparisonCardProps {
  scs: ScsState;
  slots: number;
  mainStatLabel: string;
  metricLabel: string;
  attackLabel: string;
  outcomes: ScsOutcomeWithGain[];
  hasRangeStats: boolean;
  farmingPpHour: number;
  farmingRateLabel: string;
  onUpdate: (patch: Partial<ScsState>) => void;
}

function formatPp(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, 0)} PP`;
}

function average(values: number[]): number {
  return values.length > 0
    ? values.reduce((sum, value) => sum + value, 0) / values.length
    : 0;
}

function formatNullableNumber(value: number | null, digits = 2): string {
  if (value === null || !Number.isFinite(value)) return '—';
  return formatNumber(value, digits);
}

export function ScsMarketComparisonCard({
  scs,
  slots,
  mainStatLabel,
  metricLabel,
  attackLabel,
  outcomes,
  hasRangeStats,
  farmingPpHour,
  farmingRateLabel,
  onUpdate,
}: ScsMarketComparisonCardProps) {
  const attribute = Math.min(
    SCS_ATTRIBUTE_VALUES[SCS_ATTRIBUTE_VALUES.length - 1],
    Math.max(SCS_ATTRIBUTE_VALUES[0], Math.round(scs.marketAttribute)),
  );
  const attack = Math.min(
    SCS_ATTACK_VALUES[SCS_ATTACK_VALUES.length - 1],
    Math.max(SCS_ATTACK_VALUES[0], Math.round(scs.marketAttack)),
  );
  const selfGenEstimate = estimateScsThreshold(scs.tier, attribute, attack, slots);
  const selfGenCost = selfGenEstimate.expectedPerScrollPp;
  const selfGenTotal = selfGenEstimate.expectedTotalPp;

  const marketPriceValue = scs.marketPrice === '' ? null : Number(scs.marketPrice);
  const marketPrice =
    marketPriceValue !== null &&
    Number.isFinite(marketPriceValue) &&
    marketPriceValue >= 0
      ? marketPriceValue
      : null;
  const marketTotal = marketPrice !== null ? marketPrice * slots : null;
  const savings =
    marketPrice !== null && selfGenCost !== null ? selfGenCost - marketPrice : null;
  const savingsPercent =
    savings !== null && selfGenCost !== null && selfGenCost > 0
      ? (savings / selfGenCost) * 100
      : null;
  const verdictKind =
    marketPrice !== null
      ? classifyScsMarketPrice(marketPrice, selfGenCost)
      : null;

  const atLeastOutcomes = outcomes.filter(
    (outcome) => outcome.attribute >= attribute && outcome.attack >= attack,
  );
  const atLeastGainText =
    hasRangeStats && atLeastOutcomes.length > 0
      ? `+${formatNumber(average(atLeastOutcomes.map((outcome) => outcome.rangeGain)), 0)} (+${formatNumber(average(atLeastOutcomes.map((outcome) => outcome.rangeGainPercent)), 2)}%)`
      : '—';

  const slotLabel = `${slots} slot${slots === 1 ? '' : 's'}`;
  const differenceClass =
    savings === null ? '' : savings > 0 ? 'good' : savings < 0 ? 'bad' : 'accent';

  const verdict = (() => {
    if (
      marketPrice === null ||
      selfGenCost === null ||
      verdictKind === null
    ) {
      return null;
    }
    if (verdictKind === 'buy') {
      return {
        title: 'Buying is cheaper on average',
        detail: `At ${formatPp(marketPrice)} per scroll, the market price is ${formatPp(selfGenCost - marketPrice)} below the ${formatPp(selfGenCost)} average cost of rolling for this scroll or better.`,
      };
    }
    if (verdictKind === 'even') {
      return {
        title: 'At break-even with rolling this scroll or better',
        detail: `Market price equals the ${formatPp(selfGenCost)} average cost of rolling for this scroll or better.`,
      };
    }
    const percentAbove =
      selfGenCost > 0 ? ((marketPrice - selfGenCost) / selfGenCost) * 100 : null;
    return {
      title: 'Self-generating is cheaper on average',
      detail: `Market price is ${formatPp(marketPrice - selfGenCost)} higher than the ${formatPp(selfGenCost)} average cost of rolling for this scroll or better${percentAbove !== null ? ` (${formatPercent(percentAbove, 2)} above)` : ''}.`,
    };
  })();

  const farmingTime = (pp: number | null) =>
    pp !== null && farmingPpHour > 0 ? formatHours(pp / farmingPpHour) : '—';

  return (
    <section className="card scs-market-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Market vs Self-Generation</h2>
          <HelpHint text="Compare tradable Superior Chaos Scroll market prices in PP with the average self-generation cost of rolling for this scroll or better. Choose the SCS tier (synced with the SCS Optimizer), the minimum scroll attribute and attack, and enter a market price per scroll in PP. Outcomes meeting at least the selected attribute and attack count as this roll or better; the break-even buying price is that average self-generation cost. Farming time uses the saved Farming Calculator PP/hour (manual DPM/KPM in Regular mode)." />
        </div>
        <span className="badge">PP market</span>
      </div>

      <div className="scs-market-controls">
        <label className="field">
          <span>SCS tier</span>
          <select
            value={scs.tier}
            onChange={(event) =>
              onUpdate({ tier: Number(event.target.value) as ScsTier })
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
          <span>Minimum scroll attribute</span>
          <select
            value={attribute}
            onChange={(event) =>
              onUpdate({ marketAttribute: Number(event.target.value) })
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
          <span>Minimum scroll attack</span>
          <select
            value={attack}
            onChange={(event) => onUpdate({ marketAttack: Number(event.target.value) })}
          >
            {SCS_ATTACK_VALUES.map((value) => (
              <option key={value} value={value}>
                +{value} {attackLabel}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Market price (PP / scroll)</span>
          <NumInput
            value={scs.marketPrice}
            min={0}
            step="any"
            placeholder="e.g. 150000"
            onValueChange={(value) => onUpdate({ marketPrice: value })}
          />
        </label>
      </div>

      <div className="result-grid scs-market-stats">
        <div className="stat-box accent">
          <span>Market price / scroll</span>
          <strong>{marketPrice !== null ? formatPp(marketPrice) : '—'}</strong>
          <small className="stat-sub">
            {marketPrice !== null
              ? `${slotLabel}: ${formatPp(marketTotal)}`
              : 'Enter a price to compare'}
          </small>
        </div>
        <div className="stat-box">
          <span>This roll or better self-generation</span>
          <strong>{formatPp(selfGenCost)}</strong>
          <small className="stat-sub">
            {selfGenEstimate.acceptedCount}/{SCS_TOTAL_OUTCOMES} chance ·{' '}
            {formatNullableNumber(selfGenEstimate.expectedRolls)} average rolls
          </small>
          <small className="stat-sub">
            {slotLabel}: {formatPp(selfGenTotal)} · {metricLabel} gain {atLeastGainText}
          </small>
          <small className="stat-sub">
            Avg accepted +{formatNumber(selfGenEstimate.averageAttribute, 2)}{' '}
            {mainStatLabel} / +{formatNumber(selfGenEstimate.averageAttack, 2)} {attackLabel}
          </small>
        </div>
        <div className={`stat-box ${differenceClass}`.trim()}>
          <span>Buying vs self-generation</span>
          {marketPrice === null ? (
            <>
              <strong>—</strong>
              <small className="stat-sub">Enter market price</small>
            </>
          ) : savings !== null && savings > 0 ? (
            <>
              <strong>Save {formatPp(savings)} / scroll</strong>
              <small className="stat-sub">
                {formatPercent(savingsPercent ?? 0, 2)} below break-even ·{' '}
                {formatPp(savings * slots)} over {slotLabel}
              </small>
            </>
          ) : savings !== null && savings < 0 ? (
            <>
              <strong>Costs {formatPp(-savings)} more / scroll</strong>
              <small className="stat-sub">
                {formatPercent(savingsPercent !== null ? -savingsPercent : 0, 2)} above
                break-even · {formatPp(-savings * slots)} more over {slotLabel}
              </small>
            </>
          ) : (
            <>
              <strong>At break-even</strong>
              <small className="stat-sub">
                Market price equals the average self-generation cost
              </small>
            </>
          )}
        </div>
      </div>

      {verdict ? (
        <div className={`scs-market-verdict ${verdictKind ?? 'neutral'}`}>
          <strong>{verdict.title}</strong>
          <span>{verdict.detail}</span>
        </div>
      ) : (
        <p className="scs-market-placeholder">
          Enter the scroll&apos;s market price in PP to compare buying against rolling
          for this scroll or better. The break-even buying price is the average
          self-generation cost for this roll or better.
        </p>
      )}

      <p className="scs-market-meta">
        {farmingPpHour > 0 ? (
          <>
            Farming time at saved {farmingRateLabel} PP/hour (
            {formatNumber(farmingPpHour, 2)} PP/hour): buying{' '}
            {marketPrice !== null ? farmingTime(marketTotal) : '—'} · this roll or
            better {farmingTime(selfGenTotal)}.
          </>
        ) : (
          'Farming time is unavailable until Farming Calculator has a positive PP/hour.'
        )}
      </p>
    </section>
  );
}
