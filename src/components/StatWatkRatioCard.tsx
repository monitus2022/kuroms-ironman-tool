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
  const hasFarmingDpm =
    reference !== null &&
    reference.farmingDpmPerMainStat !== null &&
    reference.farmingDpmPerScsWatk !== null;
  const hasBossDpm =
    reference !== null &&
    reference.bossDpmPerMainStat !== null &&
    reference.bossDpmPerScsWatk !== null;

  return (
    <section className="card scs-ratio-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Watt-to-{mainStatLabel} Reference</h2>
          <HelpHint text="Approximate tradeoff at your saved character's current stats. Uses the average damage-range formula including weapon multiplier, effective mastery, secondary stats, current Watt, and active Watt buff multiplier. 1 SCS Watt is pre-buff Watt from the scroll; your active Watt buff multiplier is applied before adding it to your final panel Weapon attack. If Farming or Boss Calculator has a saved rotation in Calculate DPM mode, the table also shows the approximate DPM gain from +1 main stat and +1 SCS Watt. Actual roll comparisons can differ slightly from rounding; use the Roll Checker or grid for exact values." />
        </div>
      </div>

      {reference === null ? (
        <p className="sim-placeholder">
          Enter main stat, Weapon attack, and Mastery % in My Character to calculate
          your Watt-to-stat reference ratio.
        </p>
      ) : (
        <>
          <div className="scs-ratio-hero">
            <span>1 SCS Watt ≈</span>
            <strong>
              {formatNumber(reference.mainStatPerScsWatk, 2)} {mainStatLabel}
            </strong>
            <small>
              Includes active Watt multiplier ×
              {formatNumber(reference.watkMultiplier, 3)}
            </small>
          </div>

          <div className="table-wrap scs-ratio-gain-wrap">
            <table className="scs-ratio-gain-table">
              <thead>
                <tr>
                  <th>Gain from +1</th>
                  <th className="num">+1 {mainStatLabel}</th>
                  <th className="num">+1 SCS Watt</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Range</td>
                  <td className="num">
                    +{formatNumber(reference.rangePerMainStat, 2)}
                  </td>
                  <td className="num">
                    +{formatNumber(reference.rangePerScsWatk, 2)}
                  </td>
                </tr>
                {hasFarmingDpm && (
                  <tr>
                    <td>Farming DPM</td>
                    <td className="num">
                      +{formatNumber(reference.farmingDpmPerMainStat!, 0)}
                    </td>
                    <td className="num">
                      +{formatNumber(reference.farmingDpmPerScsWatk!, 0)}
                    </td>
                  </tr>
                )}
                {hasBossDpm && (
                  <tr>
                    <td>Boss DPM (Beta)</td>
                    <td className="num">
                      +{formatNumber(reference.bossDpmPerMainStat!, 0)}
                    </td>
                    <td className="num">
                      +{formatNumber(reference.bossDpmPerScsWatk!, 0)}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <p className="sim-meta">
            +1 {mainStatLabel} ≈{' '}
            {reciprocal !== null
              ? `${formatNumber(reciprocal, 2)} Watt`
              : '—'}{' '}
            · Approximate reference at your current stats; exact roll results are in
            the Roll Checker under Deep Dive.
          </p>
          {(!hasFarmingDpm || !hasBossDpm) && (
            <p className="sim-meta">
              DPM rows appear when that calculator has a valid rotation in Calculate DPM
              mode.
            </p>
          )}
        </>
      )}
    </section>
  );
}
