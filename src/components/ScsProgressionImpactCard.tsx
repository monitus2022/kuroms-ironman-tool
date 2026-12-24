import { estimateScsOutcomeSet, type ScsOutcome } from '../domain/scs';
import {
  calculateScsProgressionMetrics,
  type ScsProgressionUnavailableReason,
} from '../domain/scsProgression';
import type { AppState, ScsImpactPolicySource } from '../domain/types';
import {
  formatDurationSeconds,
  formatHours,
  formatNumber,
  formatPercent,
} from '../format';
import { HelpHint } from './HelpHint';

export interface ScsImpactPolicyOption {
  value: ScsImpactPolicySource;
  label: string;
  outcomes: ScsOutcome[];
  available: boolean;
}

interface ScsProgressionImpactCardProps {
  state: AppState;
  slots: number;
  mainStatLabel: string;
  hasRangeStats: boolean;
  policies: ScsImpactPolicyOption[];
  onPolicyChange: (policy: ScsImpactPolicySource) => void;
}

function formatPp(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, 0)} PP`;
}

function unavailableMessage(
  reason: ScsProgressionUnavailableReason | null,
  area: 'farming' | 'boss',
): string {
  if (reason === 'manual') {
    return area === 'farming'
      ? 'Switch Farming Calculator to Calculate DPM mode.'
      : 'Switch Boss Calculator to Calculate DPM mode.';
  }
  if (area === 'farming') {
    return 'Enter valid Farming Calculator skills and mob data.';
  }
  return 'Enter valid Boss Calculator skills.';
}

function percentChange(current: number, next: number): number | null {
  return current > 0 ? (next / current - 1) * 100 : null;
}

function formatPercentChange(current: number, next: number): string {
  const change = percentChange(current, next);
  if (change === null) return '—';
  return `${change > 0 ? '+' : ''}${formatPercent(change, 2)}`;
}

export function ScsProgressionImpactCard({
  state,
  slots,
  mainStatLabel,
  hasRangeStats,
  policies,
  onPolicyChange,
}: ScsProgressionImpactCardProps) {
  const { scs } = state;
  const selectedPolicy = policies.find(
    (policy) => policy.value === scs.impactPolicy,
  );
  const selectedOutcomes =
    selectedPolicy && selectedPolicy.available ? selectedPolicy.outcomes : [];
  const stats =
    selectedOutcomes.length > 0
      ? estimateScsOutcomeSet(scs.tier, selectedOutcomes, slots)
      : null;
  const metrics =
    stats !== null
      ? calculateScsProgressionMetrics(
          state,
          stats.averageAttribute,
          stats.averageAttack,
          slots,
        )
      : null;

  const rangeGainValue =
    metrics !== null ? metrics.nextRange.avg - metrics.currentRange.avg : null;
  const rangeGainPercent =
    metrics !== null
      ? percentChange(metrics.currentRange.avg, metrics.nextRange.avg)
      : null;
  const farming = metrics
    ? {
        current: metrics.farmingCurrent,
        next: metrics.farmingNext,
        reason: metrics.farmingUnavailableReason,
      }
    : null;
  const boss = metrics
    ? {
        current: metrics.bossCurrent,
        next: metrics.bossNext,
        reason: metrics.bossUnavailableReason,
      }
    : null;
  const ppDelta =
    farming?.current && farming.next
      ? farming.next.ppPerHour - farming.current.ppPerHour
      : null;
  const ppPercentChange =
    farming?.current && farming.next
      ? percentChange(farming.current.ppPerHour, farming.next.ppPerHour)
      : null;
  const paybackHours =
    ppDelta !== null &&
    ppDelta > 0 &&
    stats !== null &&
    stats.expectedTotalPp !== null
      ? stats.expectedTotalPp / ppDelta
      : null;
  const bossSaveSeconds =
    boss?.current &&
    boss.next &&
    boss.current.killTimeSeconds !== null &&
    boss.next.killTimeSeconds !== null
      ? boss.current.killTimeSeconds - boss.next.killTimeSeconds
      : null;
  const hasProgression =
    metrics !== null && hasRangeStats && selectedOutcomes.length > 0;

  const farmingHint = farming?.reason
    ? unavailableMessage(farming.reason, 'farming')
    : 'Uses overkill-adjusted DPM from saved Farming Calculator inputs.';
  const bossHint = boss?.reason
    ? unavailableMessage(boss.reason, 'boss')
    : 'Uses theoretical DPM from saved Boss Calculator skills and boss HP.';

  return (
    <section className="card scs-impact-card">
      <div className="card-header">
        <div className="card-title">
          <h2>SCS Progression Impact</h2>
          <HelpHint text="Applies the selected policy's average accepted roll to every scroll slot, then recalculates estimated character range, overkill-adjusted farming rates, and theoretical boss DPM using saved calculator inputs. Actual results vary with each individual scroll roll. Payback estimates how many farming hours the expected scroll PP cost takes to recover from the extra PP/hour gained." />
        </div>
      </div>

      <div className="scs-impact-controls">
        <label className="field">
          <span>Policy applied to all scroll slots</span>
          <select
            value={scs.impactPolicy}
            onChange={(event) =>
              onPolicyChange(event.target.value as ScsImpactPolicySource)
            }
          >
            {policies.map((policy) => (
              <option
                key={policy.value}
                value={policy.value}
                disabled={!policy.available}
              >
                {policy.label}
                {!policy.available ? ' (unavailable)' : ''}
              </option>
            ))}
          </select>
        </label>
        {stats && selectedPolicy && (
          <div className="stat-box scs-impact-policy-box">
            <span>Selected policy</span>
            <strong>
              {selectedPolicy.label}
            </strong>
            <small className="stat-sub">
              {stats.acceptedCount}/66 accepted · Avg roll +
              {formatNumber(stats.averageAttribute, 2)} {mainStatLabel} / +
              {formatNumber(stats.averageAttack, 2)} WATK · Expected total{' '}
              {formatPp(stats.expectedTotalPp)}
            </small>
          </div>
        )}
      </div>

      {!hasRangeStats && (
        <p className="special-rule scs-character-reminder">
          Enter your character stats and Weapon attack in My Character first to
          estimate progression impact.
        </p>
      )}

      {!selectedPolicy || !selectedPolicy.available || !stats || slots <= 0 ? (
        <p className="scs-impact-placeholder">
          {!selectedPolicy || !selectedPolicy.available
            ? 'Choose an available policy above. For Advisor recommendation, enter a valid budget and character stats in the Advisor first.'
            : 'Enter at least one scroll slot and choose a policy with at least one accepted outcome.'}
        </p>
      ) : (
        hasProgression &&
        metrics && (
          <>
            <div className="result-grid scs-impact-stats">
              <div className="stat-box accent">
                <span>Estimated range after {slots} slot{slots === 1 ? '' : 's'}</span>
                <strong>
                  +{formatNumber(rangeGainValue ?? 0, 0)} (+
                  {formatNumber(rangeGainPercent ?? 0, 2)}%)
                </strong>
                <small className="stat-sub">
                  {formatNumber(metrics.currentRange.avg, 0)} →{' '}
                  {formatNumber(metrics.nextRange.avg, 0)} average range
                </small>
              </div>
              <div className="stat-box">
                <span>Farming PP / hour</span>
                <strong>
                  {ppDelta !== null
                    ? `${ppDelta >= 0 ? '+' : ''}${formatNumber(ppDelta, 2)}${ppPercentChange !== null ? ` (${ppPercentChange >= 0 ? '+' : ''}${formatNumber(ppPercentChange, 2)}%)` : ''}`
                    : '—'}
                </strong>
                <small className="stat-sub">
                  {farming?.current && farming.next
                    ? `${formatNumber(farming.current.ppPerHour, 2)} → ${formatNumber(farming.next.ppPerHour, 2)} PP/h · ${farmingHint}`
                    : farmingHint}
                </small>
              </div>
              <div className="stat-box">
                <span>Boss kill time saved</span>
                <strong>
                  {bossSaveSeconds !== null && bossSaveSeconds > 0
                    ? formatDurationSeconds(bossSaveSeconds)
                    : '—'}
                </strong>
                <small className="stat-sub">
                  {boss?.current && boss.next
                    ? `Boss DPM ${formatNumber(boss.current.dpm, 0)} → ${formatNumber(boss.next.dpm, 0)} (+${formatNumber(percentChange(boss.current.dpm, boss.next.dpm) ?? 0, 2)}%)`
                    : bossHint}
                </small>
              </div>
              <div className="stat-box">
                <span>Farming payback</span>
                <strong>{formatHours(paybackHours)}</strong>
                <small className="stat-sub">
                  {paybackHours !== null && ppDelta !== null
                    ? `${formatPp(stats.expectedTotalPp)} scroll cost ÷ +${formatNumber(ppDelta, 2)} PP/h`
                    : farming?.current && ppDelta !== null && ppDelta <= 0
                      ? 'No PP/hour increase to recover the scroll cost'
                      : 'Requires farming PP/hour data and positive gain'}
                </small>
              </div>
            </div>

            <div className="table-wrap scs-impact-table-wrap">
              <table className="scs-impact-table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th className="num">Current</th>
                    <th className="num">After scrolls</th>
                    <th className="num">Change</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Estimated range (average)</td>
                    <td className="num">{formatNumber(metrics.currentRange.avg, 0)}</td>
                    <td className="num">{formatNumber(metrics.nextRange.avg, 0)}</td>
                    <td className="num">
                      +{formatNumber(rangeGainValue ?? 0, 0)} (+
                      {formatNumber(rangeGainPercent ?? 0, 2)}%)
                    </td>
                  </tr>
                  {farming?.current && farming.next && (
                    <>
                      <tr>
                        <td>Farming DPM (overkill-adjusted)</td>
                        <td className="num">{formatNumber(farming.current.dpm, 0)}</td>
                        <td className="num">{formatNumber(farming.next.dpm, 0)}</td>
                        <td className="num">
                          {formatPercentChange(
                            farming.current.dpm,
                            farming.next.dpm,
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td>Farming kills / min (soft cap 999)</td>
                        <td className="num">{formatNumber(farming.current.kpm, 2)}</td>
                        <td className="num">{formatNumber(farming.next.kpm, 2)}</td>
                        <td className="num">
                          {formatPercentChange(
                            farming.current.kpm,
                            farming.next.kpm,
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td>Farming PP / hour</td>
                        <td className="num">{formatNumber(farming.current.ppPerHour, 2)}</td>
                        <td className="num">{formatNumber(farming.next.ppPerHour, 2)}</td>
                        <td className="num">
                          {formatPercentChange(
                            farming.current.ppPerHour,
                            farming.next.ppPerHour,
                          )}
                        </td>
                      </tr>
                      <tr>
                        <td>Farming EXP / hour</td>
                        <td className="num">{formatNumber(farming.current.expPerHour, 0)}</td>
                        <td className="num">{formatNumber(farming.next.expPerHour, 0)}</td>
                        <td className="num">
                          {formatPercentChange(
                            farming.current.expPerHour,
                            farming.next.expPerHour,
                          )}
                        </td>
                      </tr>
                      {farming.current.etcPerHour.map((drop, index) => {
                        const nextDrop = farming.next?.etcPerHour[index];
                        return (
                          <tr key={`${drop.etcName}-${index}`}>
                            <td>{drop.etcName || 'ETC drop'} / hour</td>
                            <td className="num">{formatNumber(drop.perHour, 2)}</td>
                            <td className="num">
                              {nextDrop ? formatNumber(nextDrop.perHour, 2) : '—'}
                            </td>
                            <td className="num">
                              {nextDrop
                                ? formatPercentChange(drop.perHour, nextDrop.perHour)
                                : '—'}
                            </td>
                          </tr>
                        );
                      })}
                    </>
                  )}
                  {boss?.current && boss.next && (
                    <>
                      <tr>
                        <td>Boss DPM (theoretical)</td>
                        <td className="num">{formatNumber(boss.current.dpm, 0)}</td>
                        <td className="num">{formatNumber(boss.next.dpm, 0)}</td>
                        <td className="num">
                          {formatPercentChange(boss.current.dpm, boss.next.dpm)}
                        </td>
                      </tr>
                      <tr>
                        <td>Boss kill time</td>
                        <td className="num">
                          {formatDurationSeconds(boss.current.killTimeSeconds)}
                        </td>
                        <td className="num">
                          {formatDurationSeconds(boss.next.killTimeSeconds)}
                        </td>
                        <td className="num">
                          {bossSaveSeconds !== null && bossSaveSeconds > 0
                            ? `-${formatDurationSeconds(bossSaveSeconds)}`
                            : '—'}
                        </td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>

            {farming?.reason && (
              <p className="scs-impact-note">
                Farming impact: {unavailableMessage(farming.reason, 'farming')}
              </p>
            )}
            {boss?.reason && (
              <p className="scs-impact-note">
                Boss impact: {unavailableMessage(boss.reason, 'boss')}
              </p>
            )}
          </>
        )
      )}
    </section>
  );
}
