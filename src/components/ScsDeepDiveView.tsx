import type { ScsTabModel } from './useScsTabModel';
import { formatPp, MAX_PERCENT_HELP } from './useScsTabModel';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';
import { ScsSimulationCard } from './ScsSimulationCard';
import {
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
  SCS_TOTAL_OUTCOMES,
} from '../domain/scs';
import type { ScsThresholdMode } from '../domain/types';
import { formatHours, formatNumber, formatProbabilityPercent } from '../format';

export function ScsDeepDiveView({ model }: { model: ScsTabModel }) {
  const {
    character,
    scs,
    outcomeDisplayMode,
    setOutcomeDisplayMode,
    hoveredOutcome,
    setHoveredOutcome,
    showRankMarkers,
    setShowRankMarkers,
    showValueMarkers,
    setShowValueMarkers,
    showPercentMarkers,
    setShowPercentMarkers,
    gridNotice,
    setGridNotice,
    classDef,
    weapon,
    baselineRange,
    hasRangeStats,
    maxRangeGain,
    relativeMaxById,
    displayedGainById,
    maxDisplayedGain,
    slots,
    minAttribute,
    minAttack,
    threshold,
    thresholdOptions,
    maxPercentThreshold,
    maxPercentOutcomes,
    maxPercentAcceptedOutcomeIds,
    maxPercentAcceptedIdSet,
    farmingPpHour,
    farmingRateLabel,
    budget,
    rankedOutcomes,
    rankById,
    rankCount,
    updateScs,
    compareA,
    compareB,
    compareLabel,
    formatGainPerPp,
    mainStatLabel,
    rankAcceptedOutcomeIds,
    valueAcceptedOutcomeIds,
    pinImpactPolicy,
  } = model;

  return (
    <>
      {gridNotice && (
        <div className="scs-grid-notice" role="status">
          <span>
            Showing <strong>{gridNotice.label}</strong> on Scroll Outcomes — only{' '}
            {gridNotice.tone === 'rank'
              ? 'blue rank markers'
              : gridNotice.tone === 'value'
                ? 'green value markers'
                : 'purple % of max markers'}{' '}
            are active. Other marker sets are toggled off; click their legend badges to
            compare.
          </span>
          <button
            type="button"
            className="icon-button"
            aria-label="Dismiss grid notice"
            onClick={() => setGridNotice(null)}
          >
            ×
          </button>
        </div>
      )}
      <p className="scs-deepdive-context-note">
        <strong>Active Thresholds</strong> only control the colored markers on Scroll
        Outcomes. Compare Two Thresholds, SCS Simulation, and Progression Impact each use
        their own selected policy.
      </p>
      <div className="scs-outcome-threshold-grid">
      <section className="card scs-outcomes-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Scroll Outcomes</h2>
            <HelpHint text={`Each cell shows the estimated average damage range increase for +attribute ${mainStatLabel} and +Watt on your saved character, with SCS Watt multiplied by your Weapon attack multiplier. Default view is Range increase (absolute average range gain); toggle % increase (percent increase from saved range) or % of max (20/10) (percentage of the maximum +20/10 outcome's range increase). Colored dots mark active thresholds: blue = top rank, green = value threshold, purple = % of max. Click any legend badge to toggle its markers.`} />
          </div>
          <div className="scs-outcome-header-actions">
            <div className="dpm-mode-options" role="group" aria-label="Scroll outcome display mode">
              <button
                type="button"
                className={
                  outcomeDisplayMode === 'range'
                    ? 'dpm-mode-button active'
                    : 'dpm-mode-button'
                }
                aria-pressed={outcomeDisplayMode === 'range'}
                onClick={() => setOutcomeDisplayMode('range')}
              >
                Range increase
              </button>
              <button
                type="button"
                className={
                  outcomeDisplayMode === 'percent'
                    ? 'dpm-mode-button active'
                    : 'dpm-mode-button'
                }
                aria-pressed={outcomeDisplayMode === 'percent'}
                onClick={() => setOutcomeDisplayMode('percent')}
              >
                % increase
              </button>
              <button
                type="button"
                className={
                  outcomeDisplayMode === 'maxPercent'
                    ? 'dpm-mode-button active'
                    : 'dpm-mode-button'
                }
                aria-pressed={outcomeDisplayMode === 'maxPercent'}
                onClick={() => setOutcomeDisplayMode('maxPercent')}
              >
                % of max (20/10)
              </button>
            </div>
            <div
              className="scs-legend-options"
              role="group"
              aria-label="Scroll outcome threshold markers"
            >
              <button
                type="button"
                className={`badge scs-legend-toggle scs-rank-badge${showRankMarkers ? '' : ' inactive'}`}
                aria-pressed={showRankMarkers}
                title="Toggle rank threshold markers on Scroll Outcomes"
                onClick={() => setShowRankMarkers((visible) => !visible)}
              >
                Top {rankCount} by range
              </button>
              <button
                type="button"
                className={`badge scs-legend-toggle scs-accepted-badge${showValueMarkers ? '' : ' inactive'}`}
                aria-pressed={showValueMarkers}
                title="Toggle value threshold markers on Scroll Outcomes"
                onClick={() => setShowValueMarkers((visible) => !visible)}
              >
                Meets +{minAttribute}/{minAttack}
              </button>
              <button
                type="button"
                className={`badge scs-legend-toggle scs-percent-badge${showPercentMarkers ? '' : ' inactive'}`}
                aria-pressed={showPercentMarkers}
                title="Toggle percentage-of-max threshold markers on Scroll Outcomes"
                onClick={() => setShowPercentMarkers((visible) => !visible)}
              >
                At least {formatNumber(maxPercentThreshold, 2)}% of max
              </button>
            </div>
          </div>
        </div>
        <div className="table-wrap scs-outcome-wrap">
          <table className="scs-outcome-table">
            <thead>
              <tr>
                <th>+{mainStatLabel} \ +Watt</th>
                {SCS_ATTACK_VALUES.map((attack) => (
                  <th
                    key={attack}
                    className={
                      hoveredOutcome?.attack === attack
                        ? 'num scs-outcome-header highlighted'
                        : 'num scs-outcome-header'
                    }
                  >
                    +{attack}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SCS_ATTRIBUTE_VALUES.map((attribute) => (
                <tr key={attribute}>
                  <th
                    scope="row"
                    className={
                      hoveredOutcome?.attribute === attribute
                        ? 'scs-outcome-header highlighted'
                        : 'scs-outcome-header'
                    }
                  >
                    +{attribute}
                  </th>
                  {SCS_ATTACK_VALUES.map((attack) => {
                    const id = `${attribute}/${attack}`;
                    const gain = displayedGainById.get(id) ?? 0;
                    const isBest = hasRangeStats && gain >= maxDisplayedGain;
                    const isHovered =
                      hoveredOutcome?.attribute === attribute &&
                      hoveredOutcome?.attack === attack;
                    const isValueAccepted =
                      attribute >= minAttribute && attack >= minAttack;
                    const rank = rankById.get(id) ?? 0;
                    const isRankAccepted = rank > 0 && rank <= rankCount;
                    const isPercentAccepted = maxPercentAcceptedIdSet.has(id);
                    return (
                      <td
                        key={id}
                        className={[
                          'num',
                          'scs-outcome-cell',
                          isBest ? 'best' : '',
                          showValueMarkers && isValueAccepted ? 'accepted-value' : '',
                          showRankMarkers && isRankAccepted ? 'accepted-rank' : '',
                          showPercentMarkers && isPercentAccepted
                            ? 'accepted-percent'
                            : '',
                          isHovered ? 'highlighted' : '',
                        ]
                          .filter(Boolean)
                          .join(' ')}
                        onMouseEnter={() => setHoveredOutcome({ attribute, attack })}
                        onMouseLeave={() => setHoveredOutcome(null)}
                      >
                        {!hasRangeStats
                          ? '—'
                          : outcomeDisplayMode === 'range'
                            ? `+${formatNumber(gain, 0)}`
                            : outcomeDisplayMode === 'percent'
                              ? `+${formatNumber(gain, 2)}%`
                              : `${formatNumber(gain, 2)}%`}
                        <span className="scs-outcome-markers" aria-hidden="true">
                          {showRankMarkers && isRankAccepted && (
                            <span className="scs-cell-dot scs-cell-dot-rank" />
                          )}
                          {showValueMarkers && isValueAccepted && (
                            <span className="scs-cell-dot scs-cell-dot-value" />
                          )}
                          {showPercentMarkers && isPercentAccepted && (
                            <span className="scs-cell-dot scs-cell-dot-percent" />
                          )}
                        </span>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card scs-compare-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Compare Two Thresholds</h2>
            <HelpHint text="Compare two acceptance thresholds: by value (minimum attribute and attack), by rank (top N scroll combinations by range increase), or by % of max (minimum percentage of the +20/10 maximum range increase). Use active thresholds sets Threshold A to the active rank threshold and Threshold B to the active value threshold." />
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
                <HelpHint text={MAX_PERCENT_HELP} />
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
                        +{value} Watt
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
                <HelpHint text={MAX_PERCENT_HELP} />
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
                        +{value} Watt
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
                    ? `+${formatNumber(compareA.estimate.averageAttribute, 2)} ${mainStatLabel} / +${formatNumber(compareA.estimate.averageAttack, 2)} Watt`
                    : '—'}
                </td>
                <td>Average accepted roll</td>
                <td>
                  {compareB.selectedCount > 0
                    ? `+${formatNumber(compareB.estimate.averageAttribute, 2)} ${mainStatLabel} / +${formatNumber(compareB.estimate.averageAttack, 2)} Watt`
                    : '—'}
                </td>
              </tr>
              <tr>
                <td>
                  {compareA.selectedCount > 0
                    ? `+${formatNumber(compareA.averageGainValue, 0)} (+${formatNumber(compareA.averageGain, 2)}%)`
                    : '—'}
                </td>
                <td>Average range gain / scroll</td>
                <td>
                  {compareB.selectedCount > 0
                    ? `+${formatNumber(compareB.averageGainValue, 0)} (+${formatNumber(compareB.averageGain, 2)}%)`
                    : '—'}
                </td>
              </tr>
              <tr>
                <td>{formatGainPerPp(compareA)}</td>
                <td>Average range gain / 10,000 PP</td>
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
            title="Open Threshold A impact on the Results tab"
            onClick={() => pinImpactPolicy('thresholdA')}
          >
            Threshold A ({compareLabel(compareA)})
          </button>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={compareB.selectedCount === 0 || slots <= 0}
            title="Open Threshold B impact on the Results tab"
            onClick={() => pinImpactPolicy('thresholdB')}
          >
            Threshold B ({compareLabel(compareB)})
          </button>
        </div>
      </section>

      <section className="card scs-active-thresholds-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Active Thresholds</h2>
            <HelpHint text="These are the active thresholds marked on Scroll Outcomes. Threshold by rank selects the top N rolls sorted by damage range increase; threshold by value selects every roll with at least the chosen attribute and attack; threshold by % of max selects every roll with at least the chosen percentage of the +20/10 maximum range increase. Use Compare Two Thresholds below for detailed average PP, budget chance, and range gain comparison." />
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
                <HelpHint text={MAX_PERCENT_HELP} />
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
            title="Open active rank threshold impact on the Results tab"
            onClick={() => pinImpactPolicy('activeRank')}
          >
            Rank (Top {rankCount})
          </button>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={slots <= 0}
            title="Open active value threshold impact on the Results tab"
            onClick={() => pinImpactPolicy('activeValue')}
          >
            Value (+{minAttribute}/+{minAttack})
          </button>
          <button
            type="button"
            className="scs-impact-pin-button"
            disabled={slots <= 0 || maxPercentOutcomes.length === 0}
            title="Open active % of max threshold impact on the Results tab"
            onClick={() => pinImpactPolicy('activeMaxPercent')}
          >
            % of max (≥ {formatNumber(maxPercentThreshold, 2)}%)
          </button>
        </div>

        <div className="scs-rank-table-block">
          <h3>Scroll Combinations Ranked by Range Increase</h3>
          <div className="scs-rank-table-wrap">
            <table className="scs-rank-table">
              <thead>
                <tr>
                  <th className="scs-rank-header-rank">Rank</th>
                  <th className="scs-rank-header-value">Roll</th>
                  <th className="num">Range increase</th>
                  <th className="num">% increase</th>
                  <th className="num scs-rank-header-percent">% of max (20/10)</th>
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
                        +{outcome.attribute} {mainStatLabel} / +{outcome.attack} Watt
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

        <ScsSimulationCard
          tier={scs.tier}
          slots={slots}
          budget={budget}
          policy={scs.simPolicy}
          onPolicyChange={(simPolicy) => updateScs({ simPolicy })}
          rankCount={rankCount}
          minAttribute={minAttribute}
          minAttack={minAttack}
          rankAcceptedOutcomeIds={rankAcceptedOutcomeIds}
          valueAcceptedOutcomeIds={valueAcceptedOutcomeIds}
          maxPercentThreshold={maxPercentThreshold}
          maxPercentAcceptedOutcomeIds={maxPercentAcceptedOutcomeIds}
          character={character}
          classDef={classDef}
          weapon={weapon}
          baselineRange={baselineRange}
        />
      </div>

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
                <th>Minimum roll (+stat/+Watt)</th>
                <th className="num">Accept chance</th>
                <th className="num">Avg accepted roll (+stat/+Watt)</th>
                <th className="num">Avg range +% / scroll</th>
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
                      +{option.minAttribute} {mainStatLabel} / +{option.minAttack} Watt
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
      </details>    </>
  );
}
