import type { ScsTabModel } from './useScsTabModel';
import { formatPp } from './useScsTabModel';
import { HelpHint } from './HelpHint';
import { formatNumber, formatProbabilityPercent } from '../format';

export function ScsValueThresholdOptionsCard({ model }: { model: ScsTabModel }) {
  const {
    minAttribute,
    minAttack,
    thresholdOptions,
    budget,
    mainStatLabel,
    metricLabel,
    attackLabel,
  } = model;

  return (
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
                <th>Minimum roll (+stat/+{attackLabel})</th>
                <th className="num">Accept chance</th>
                <th className="num">Avg accepted roll (+stat/+{attackLabel})</th>
                <th className="num">Avg {metricLabel} +% / scroll</th>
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
                      +{option.minAttribute} {mainStatLabel} / +{option.minAttack} {attackLabel}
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
      </details>
  );
}
