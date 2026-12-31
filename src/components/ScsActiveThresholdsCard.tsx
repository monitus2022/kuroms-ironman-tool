import type { ScsTabModel } from './useScsTabModel';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';
import {
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
  SCS_TOTAL_OUTCOMES,
} from '../domain/scs';
import { formatNumber } from '../format';

export function ScsActiveThresholdsCard({ model }: { model: ScsTabModel }) {
  const {
    scs,
    hasRangeStats,
    maxRangeGain,
    relativeMaxById,
    slots,
    minAttribute,
    minAttack,
    threshold,
    maxPercentThreshold,
    maxPercentOutcomes,
    maxPercentAcceptedOutcomeIds,
    maxPercentAcceptedIdSet,
    rankedOutcomes,
    rankCount,
    updateScs,
    mainStatLabel,
    metricLabel,
    metricTitle,
    attackLabel,
    maxPercentHelp,
    pinImpactPolicy,
  } = model;

  return (
      <section className="card scs-active-thresholds-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Active Thresholds</h2>
            <HelpHint
              text={`These are the active thresholds marked on Scroll Outcomes. Threshold by rank selects the top N rolls sorted by ${metricLabel} increase; threshold by value selects every roll with at least the chosen attribute and ${attackLabel}; threshold by % of max selects every roll with at least the chosen percentage of the +20/10 maximum ${metricLabel} increase. Use Compare Two Thresholds below for detailed average PP, budget chance, and ${metricLabel} gain comparison.`}
            />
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
            <span className="field-label">Threshold by % of max</span>
            <label className="field">
              <span>
                Minimum % of max (20/10)
                <HelpHint text={maxPercentHelp} />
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
            title="Open active rank threshold impact in Step 4 progression impact"
            onClick={() => pinImpactPolicy('activeRank')}
          >
            Rank (Top {rankCount})
          </button>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={slots <= 0}
            title="Open active value threshold impact in Step 4 progression impact"
            onClick={() => pinImpactPolicy('activeValue')}
          >
            Value (+{minAttribute}/+{minAttack})
          </button>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={slots <= 0 || maxPercentOutcomes.length === 0}
            title="Open active % of max threshold impact in Step 4 progression impact"
            onClick={() => pinImpactPolicy('activeMaxPercent')}
          >
            % of max (≥ {formatNumber(maxPercentThreshold, 2)}%)
          </button>
        </div>

        <div className="scs-rank-table-block">
          <h3>Scroll Combinations Ranked by {metricTitle} Increase</h3>
          <div className="scs-rank-table-wrap">
            <table className="scs-rank-table">
              <thead>
                <tr>
                  <th className="scs-rank-header-rank">Rank</th>
                  <th className="scs-rank-header-value">Roll</th>
                  <th
                    className="num scs-rank-header-metric"
                    title={`${metricTitle} increase`}
                  >
                    {metricTitle}
                    <br />
                    increase
                  </th>
                  <th className="num">% increase</th>
                  <th
                    className="num scs-rank-header-percent"
                    title="% of max (20/10)"
                  >
                    % of max
                    <br />
                    (20/10)
                  </th>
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
                        +{outcome.attribute} {mainStatLabel} / +{outcome.attack} {attackLabel}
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
  );
}
