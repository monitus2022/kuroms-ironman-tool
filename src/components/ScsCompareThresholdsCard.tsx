import type { ScsTabModel } from './useScsTabModel';
import { formatPp } from './useScsTabModel';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';
import { SCS_ATTACK_VALUES, SCS_ATTRIBUTE_VALUES, SCS_TOTAL_OUTCOMES } from '../domain/scs';
import type { ScsThresholdMode } from '../domain/types';
import { formatHours, formatNumber, formatProbabilityPercent } from '../format';

export function ScsCompareThresholdsCard({ model }: { model: ScsTabModel }) {
  const {
    scs,
    slots,
    minAttribute,
    minAttack,
    farmingPpHour,
    farmingRateLabel,
    budget,
    updateScs,
    compareA,
    compareB,
    compareLabel,
    formatGainPerPp,
    mainStatLabel,
    metricLabel,
    metricTitle,
    attackLabel,
    maxPercentHelp,
    pinImpactPolicy,
  } = model;

  return (
      <section className="card scs-compare-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Compare Two Thresholds</h2>
            <HelpHint
              text={`Compare two acceptance thresholds: by value (minimum attribute and ${attackLabel}), by rank (top N scroll combinations by ${metricLabel} increase), or by % of max (minimum percentage of the +20/10 maximum ${metricLabel} increase). Use active thresholds sets Threshold A to the active rank threshold and Threshold B to the active value threshold.`}
            />
          </div>
          <div className="result-header-actions">
            <button
              type="button"
              className="json-button"
              title="Set Threshold A to active rank threshold and Threshold B to active value threshold"
              onClick={() =>
                updateScs({
                  compareAMode: 'rank',
                  compareARank: scs.rankThreshold,
                  compareBMode: 'value',
                  compareBMinAttribute: minAttribute,
                  compareBMinAttack: minAttack,
                })
              }
            >
              Use active thresholds
            </button>
          </div>
        </div>
        <div className="form-grid two-columns">
          <div
            className={`scs-compare-threshold scs-threshold-mode-${scs.compareAMode.toLowerCase()}`}
          >
            <span className="field-label">Threshold A</span>
            <label className="field">
              <span>Threshold type</span>
              <select
                value={scs.compareAMode}
                onChange={(event) =>
                  updateScs({
                    compareAMode: event.target.value as ScsThresholdMode,
                  })
                }
              >
                <option value="value">By value</option>
                <option value="rank">By rank</option>
                <option value="maxPercent">By % of max</option>
              </select>
            </label>
            {scs.compareAMode === 'rank' ? (
              <label className="field">
                <span>Top rolls out of 66</span>
                <NumInput
                  value={scs.compareARank}
                  min={1}
                  max={SCS_TOTAL_OUTCOMES}
                  step={1}
                  onValueChange={(value) => updateScs({ compareARank: value })}
                />
              </label>
            ) : scs.compareAMode === 'maxPercent' ? (
              <label className="field">
                <span>
                Minimum % of max (20/10)
                <HelpHint text={maxPercentHelp} />
              </span>
                <NumInput
                  value={scs.compareAMaxPercent}
                  min={0}
                  max={100}
                  step="any"
                  placeholder="e.g. 100"
                  onValueChange={(value) =>
                    updateScs({ compareAMaxPercent: value })
                  }
                />
              </label>
            ) : (
              <div className="form-grid two-columns">
                <label className="field">
                  <span>Minimum attribute</span>
                  <select
                    value={compareA.minAttribute}
                    onChange={(event) =>
                      updateScs({
                        compareAMinAttribute: Number(event.target.value),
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
                    value={compareA.minAttack}
                    onChange={(event) =>
                      updateScs({ compareAMinAttack: Number(event.target.value) })
                    }
                  >
                    {SCS_ATTACK_VALUES.map((value) => (
                      <option key={value} value={value}>
                        +{value} {attackLabel}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>
          <div
            className={`scs-compare-threshold scs-threshold-mode-${scs.compareBMode.toLowerCase()}`}
          >
            <span className="field-label">Threshold B</span>
            <label className="field">
              <span>Threshold type</span>
              <select
                value={scs.compareBMode}
                onChange={(event) =>
                  updateScs({
                    compareBMode: event.target.value as ScsThresholdMode,
                  })
                }
              >
                <option value="value">By value</option>
                <option value="rank">By rank</option>
                <option value="maxPercent">By % of max</option>
              </select>
            </label>
            {scs.compareBMode === 'rank' ? (
              <label className="field">
                <span>Top rolls out of 66</span>
                <NumInput
                  value={scs.compareBRank}
                  min={1}
                  max={SCS_TOTAL_OUTCOMES}
                  step={1}
                  onValueChange={(value) => updateScs({ compareBRank: value })}
                />
              </label>
            ) : scs.compareBMode === 'maxPercent' ? (
              <label className="field">
                <span>
                Minimum % of max (20/10)
                <HelpHint text={maxPercentHelp} />
              </span>
                <NumInput
                  value={scs.compareBMaxPercent}
                  min={0}
                  max={100}
                  step="any"
                  placeholder="e.g. 100"
                  onValueChange={(value) =>
                    updateScs({ compareBMaxPercent: value })
                  }
                />
              </label>
            ) : (
              <div className="form-grid two-columns">
                <label className="field">
                  <span>Minimum attribute</span>
                  <select
                    value={compareB.minAttribute}
                    onChange={(event) =>
                      updateScs({
                        compareBMinAttribute: Number(event.target.value),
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
                    value={compareB.minAttack}
                    onChange={(event) =>
                      updateScs({ compareBMinAttack: Number(event.target.value) })
                    }
                  >
                    {SCS_ATTACK_VALUES.map((value) => (
                      <option key={value} value={value}>
                        +{value} {attackLabel}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            )}
          </div>
        </div>
        <div className="table-wrap">
          <table
            className={`scs-compare-table scs-compare-scrolls-table scs-compare-a-${compareA.mode.toLowerCase()} scs-compare-b-${compareB.mode.toLowerCase()}`}
          >
            <thead>
              <tr>
                <th>Threshold A ({compareLabel(compareA)})</th>
                <th>Metric</th>
                <th>Threshold B ({compareLabel(compareB)})</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>
                  {compareA.selectedCount} / {SCS_TOTAL_OUTCOMES}
                </td>
                <td>Accepted outcomes</td>
                <td>
                  {compareB.selectedCount} / {SCS_TOTAL_OUTCOMES}
                </td>
              </tr>
              <tr>
                <td>{formatProbabilityPercent(compareA.estimate.probability)}</td>
                <td>Accept chance per roll</td>
                <td>{formatProbabilityPercent(compareB.estimate.probability)}</td>
              </tr>
              <tr>
                <td>
                  {compareA.estimate.expectedRolls === null
                    ? '—'
                    : formatNumber(compareA.estimate.expectedRolls, 2)}
                </td>
                <td>Average rolls per accepted outcome</td>
                <td>
                  {compareB.estimate.expectedRolls === null
                    ? '—'
                    : formatNumber(compareB.estimate.expectedRolls, 2)}
                </td>
              </tr>
              <tr>
                <td>
                  {compareA.estimate.expectedRerolls === null
                    ? '—'
                    : formatNumber(compareA.estimate.expectedRerolls, 2)}
                </td>
                <td>Average rerolls per accepted outcome</td>
                <td>
                  {compareB.estimate.expectedRerolls === null
                    ? '—'
                    : formatNumber(compareB.estimate.expectedRerolls, 2)}
                </td>
              </tr>
              <tr>
                <td>{formatPp(compareA.estimate.expectedPerScrollPp)}</td>
                <td>Average PP per successful scroll</td>
                <td>{formatPp(compareB.estimate.expectedPerScrollPp)}</td>
              </tr>
              <tr>
                <td>{formatPp(compareA.estimate.expectedTotalPp)}</td>
                <td>
                  Average PP for {slots} slot{slots === 1 ? '' : 's'}
                </td>
                <td>{formatPp(compareB.estimate.expectedTotalPp)}</td>
              </tr>
              <tr>
                <td>
                  {compareA.budgetProb === null
                    ? '—'
                    : formatProbabilityPercent(compareA.budgetProb)}
                </td>
                <td>
                  Chance within input budget
                  {budget > 0 ? ` (${formatPp(budget)})` : ''}
                </td>
                <td>
                  {compareB.budgetProb === null
                    ? '—'
                    : formatProbabilityPercent(compareB.budgetProb)}
                </td>
              </tr>
              <tr>
                <td>
                  {compareA.selectedCount > 0
                    ? `+${formatNumber(compareA.estimate.averageAttribute, 2)} ${mainStatLabel} / +${formatNumber(compareA.estimate.averageAttack, 2)} {attackLabel}`
                    : '—'}
                </td>
                <td>Average accepted roll</td>
                <td>
                  {compareB.selectedCount > 0
                    ? `+${formatNumber(compareB.estimate.averageAttribute, 2)} ${mainStatLabel} / +${formatNumber(compareB.estimate.averageAttack, 2)} {attackLabel}`
                    : '—'}
                </td>
              </tr>
              <tr>
                <td>
                  {compareA.selectedCount > 0
                    ? `+${formatNumber(compareA.averageGainValue, 0)} (+${formatNumber(compareA.averageGain, 2)}%)`
                    : '—'}
                </td>
                <td>{metricTitle}</td>
                <td>
                  {compareB.selectedCount > 0
                    ? `+${formatNumber(compareB.averageGainValue, 0)} (+${formatNumber(compareB.averageGain, 2)}%)`
                    : '—'}
                </td>
              </tr>
              <tr>
                <td>{formatGainPerPp(compareA)}</td>
                <td>Average {metricLabel} gain / 10,000 PP</td>
                <td>{formatGainPerPp(compareB)}</td>
              </tr>
              <tr>
                <td>
                  {formatHours(compareA.farmTime)}
                  {farmingPpHour > 0 && compareA.farmTime !== null && (
                    <small className="stat-sub scs-farming-sub">
                      {formatNumber(farmingPpHour, 2)} PP/hour ({farmingRateLabel})
                    </small>
                  )}
                </td>
                <td>Farming time at saved PP/hour</td>
                <td>
                  {formatHours(compareB.farmTime)}
                  {farmingPpHour > 0 && compareB.farmTime !== null && (
                    <small className="stat-sub scs-farming-sub">
                      {formatNumber(farmingPpHour, 2)} PP/hour ({farmingRateLabel})
                    </small>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <div className="scs-impact-pin-actions">
          <span>View progression impact:</span>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={compareA.selectedCount === 0 || slots <= 0}
            title="Open Threshold A impact in Step 4 progression impact"
            onClick={() => pinImpactPolicy('thresholdA')}
          >
            Threshold A ({compareLabel(compareA)})
          </button>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={compareB.selectedCount === 0 || slots <= 0}
            title="Open Threshold B impact in Step 4 progression impact"
            onClick={() => pinImpactPolicy('thresholdB')}
          >
            Threshold B ({compareLabel(compareB)})
          </button>
        </div>
      </section>
  );
}
