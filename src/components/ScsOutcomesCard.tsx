import type { ScsTabModel } from './useScsTabModel';
import { HelpHint } from './HelpHint';
import { SCS_ATTACK_VALUES, SCS_ATTRIBUTE_VALUES } from '../domain/scs';
import { formatNumber } from '../format';

export function ScsOutcomesCard({ model }: { model: ScsTabModel }) {
  const {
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
    hasRangeStats,
    displayedGainById,
    maxDisplayedGain,
    minAttribute,
    minAttack,
    maxPercentThreshold,
    maxPercentAcceptedIdSet,
    rankById,
    rankCount,
    mainStatLabel,
  } = model;

  return (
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
  );
}
