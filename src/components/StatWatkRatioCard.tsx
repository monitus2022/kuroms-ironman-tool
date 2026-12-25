import type { WatkStatReference } from '../domain/scsRatios';
import { formatNumber } from '../format';
import { HelpHint } from './HelpHint';

interface StatWatkRatioCardProps {
  mainStatLabel: string;
  reference: WatkStatReference | null;
}

export function StatWatkRatioCard({
  mainStatLabel,
  reference,
}: StatWatkRatioCardProps) {
  const reciprocal =
    reference !== null && reference.mainStatPerScsWatk > 0
      ? 1 / reference.mainStatPerScsWatk
      : null;
  return (
    <section className="card scs-ratio-card">
      <div className="card-header">
        <div className="card-title">
          <h2>WATK-to-{mainStatLabel} Reference</h2>
          <HelpHint text="Approximate marginal tradeoff at your saved character's current stats. Uses the average damage-range formula including weapon multiplier, effective mastery, secondary stats, current WATK, and active WATK buff multiplier. 1 SCS WATK means +1 WATK after the WATK buff multiplier. Actual roll comparisons can differ slightly from rounding; use the Roll Checker or grid for exact values." />
        </div>
      </div>

      {reference === null ? (
        <p className="sim-placeholder">
          Enter main stat, Weapon attack, and Mastery % in My Character to calculate
          your WATK-to-stat reference ratio.
        </p>
      ) : (
        <>
          <div className="scs-ratio-hero">
            <span>1 SCS WATK ≈</span>
            <strong>
              {formatNumber(reference.mainStatPerScsWatk, 2)} {mainStatLabel}
            </strong>
            <small>
              Includes active WATK multiplier ×
              {formatNumber(reference.watkMultiplier, 3)}
            </small>
          </div>
          <div className="result-grid scs-ratio-stats">
            <div className="stat-box">
              <span>+1 {mainStatLabel}</span>
              <strong>+{formatNumber(reference.rangePerMainStat, 2)} range</strong>
            </div>
            <div className="stat-box">
              <span>+1 SCS WATK</span>
              <strong>+{formatNumber(reference.rangePerScsWatk, 2)} range</strong>
            </div>
            <div className="stat-box">
              <span>+1 {mainStatLabel} ≈</span>
              <strong>
                {reciprocal !== null
                  ? `${formatNumber(reciprocal, 2)} WATK`
                  : '—'}
              </strong>
            </div>
          </div>
          <p className="sim-meta">
            Approximate marginal reference at your current stats; exact roll results are
            in the Roll Checker above.
          </p>
        </>
      )}
    </section>
  );
}
