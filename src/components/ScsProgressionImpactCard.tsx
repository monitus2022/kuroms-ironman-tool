import { MOBS } from '../data/mobs';
import { formatBossTimeLimit, getBossTimeLimitSeconds } from '../domain/bossTime';
import { estimateScsOutcomeSet, type ScsOutcome } from '../domain/scs';
import {
  calculateScsProgressionMetrics,
  type ScsProgressionUnavailableReason,
} from '../domain/scsProgression';
import type { AppState } from '../domain/types';
import {
  formatDurationSeconds,
  formatHours,
  formatNumber,
  formatPercent,
} from '../format';
import { EtcIcon } from './EtcIcon';
import { HelpHint } from './HelpHint';

export interface ScsImpactPolicyConfig {
  label: string;
  detail: string | null;
  outcomes: ScsOutcome[];
  available: boolean;
  source: 'planner' | 'deepDive';
  sourceLabel: string | null;
  tone: 'rank' | 'value' | 'percent';
}

interface ScsProgressionImpactCardProps {
  state: AppState;
  slots: number;
  mainStatLabel: string;
  metricLabel: string;
  attackLabel: string;
  hasRangeStats: boolean;
  policy: ScsImpactPolicyConfig;
  manualOnly?: boolean;
  onClearPin?: () => void;
  onOpenDeepDive?: () => void;
}

function formatPp(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${formatNumber(value, 0)} PP`;
}

function unavailableMessage(
  reason: ScsProgressionUnavailableReason | null,
  area: 'farming' | 'boss',
  manualOnly = false,
): string {
  if (reason === 'unsupported') {
    return 'Damage/DPM estimates are not yet available for Magician.';
  }
  if (reason === 'manual') {
    if (manualOnly) {
      return area === 'farming'
        ? 'Regular mode uses manual DPM/KPM only; farming DPM impact cannot be estimated from scrolls.'
        : 'Boss Calculator is not available in Regular mode.';
    }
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

function normalizeChange(value: number | null, epsilon = 0.005): number | null {
  if (value === null) return null;
  return Math.abs(value) < epsilon ? 0 : value;
}

function formatPercentChange(current: number, next: number): string {
  const change = normalizeChange(percentChange(current, next));
  if (change === null) return '—';
  return `${change > 0 ? '+' : ''}${formatPercent(change, 2)}`;
}

export function ScsProgressionImpactCard({
  state,
  slots,
  mainStatLabel,
  metricLabel,
  attackLabel,
  hasRangeStats,
  policy,
  manualOnly = false,
  onClearPin,
  onOpenDeepDive,
}: ScsProgressionImpactCardProps) {
  const { scs } = state;
  const stats =
    policy.available && policy.outcomes.length > 0
      ? estimateScsOutcomeSet(scs.tier, policy.outcomes, slots)
      : null;
  const metrics =
    stats !== null
      ? calculateScsProgressionMetrics(
          state,
          stats.averageAttribute,
          stats.averageAttack,
          slots,
          manualOnly ? 'regular' : 'ironman',
        )
      : null;

  const gainValue = metrics !== null ? metrics.gainValue : null;
  const gainPercent = metrics !== null ? metrics.gainPercent : null;
  const supportsDpmImpact = metrics?.supportsDpmImpact ?? false;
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
  const rawPpDelta =
    farming?.current && farming.next
      ? farming.next.ppPerHour - farming.current.ppPerHour
      : null;
  const ppDelta = normalizeChange(rawPpDelta);
  const ppPercentChange = normalizeChange(
    farming?.current && farming.next
      ? percentChange(farming.current.ppPerHour, farming.next.ppPerHour)
      : null,
  );
  const farmingUnchanged = Boolean(
    farming?.current && farming?.next && ppDelta === 0,
  );
  const selectedMob = MOBS.find((mob) => mob.id === state.farming.mobId);
  const farmingMobName =
    state.farming.mobId === 'custom' || !selectedMob
      ? state.farming.customMobName.trim() || 'the saved mob'
      : selectedMob.name;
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
  const bossTimeLimitSeconds = getBossTimeLimitSeconds(state.boss.timeLimitMinutes);
  const bossTimeLimitLabel = formatBossTimeLimit(bossTimeLimitSeconds);
  const bossLimitCrossed = Boolean(
    boss?.current &&
      boss.next &&
      boss.current.killTimeSeconds !== null &&
      boss.next.killTimeSeconds !== null &&
      boss.current.killTimeSeconds > bossTimeLimitSeconds &&
      boss.next.killTimeSeconds <= bossTimeLimitSeconds,
  );
  const bossName = state.boss.bossName.trim();
  const hasProgression = metrics !== null && hasRangeStats && policy.available;

  const farmingHint = farming?.reason
    ? unavailableMessage(farming.reason, 'farming', manualOnly)
    : 'Uses overkill-adjusted DPM from saved Farming Calculator inputs.';
  const bossHint = boss?.reason
    ? unavailableMessage(boss.reason, 'boss', manualOnly)
    : 'Uses theoretical DPM from saved Boss Calculator skills and boss HP.';

  return (
    <section className="card scs-impact-card">
      <div className="card-header">
        <div className="card-title">
          <h2>SCS Progression Impact</h2>
          <HelpHint
            text={
              metricLabel === 'spell power'
                ? "Uses your Batch Planner selection from Step 2/3 by default — the Top N you selected in Loose mode, or your strict threshold filter in Strict mode — unless a policy is pinned from Deep Dive. Applies that policy's average accepted roll to every scroll slot and recalculates exact Spell Power S = Total INT + 5 × Matt + max(0, Total INT − 10,000). Farming and boss DPM impact are unavailable for Magician until the full damage formula is supported. Actual results vary with each individual scroll roll."
                : manualOnly
                  ? `Uses your Batch Planner selection from Step 2/3 by default — the Top N you selected in Loose mode, or your strict threshold filter in Strict mode — unless a policy is pinned from Deep Dive. Applies that policy's average accepted roll to every scroll slot and recalculates estimated character ${metricLabel}. Regular mode uses manual DPM/KPM only for Farming and has no Boss Calculator, so DPM and kill-time impact cannot be estimated from scrolls. Actual results vary with each individual scroll roll.`
                  : `Uses your Batch Planner selection from Step 2/3 by default — the Top N you selected in Loose mode, or your strict threshold filter in Strict mode — unless a policy is pinned from Deep Dive. Applies that policy's average accepted roll to every scroll slot, then recalculates estimated character ${metricLabel}, overkill-adjusted farming rates, and theoretical boss DPM using saved calculator inputs. Actual results vary with each individual scroll roll. Overkill-adjusted farming DPM simulates whole casts in the rotation, so farming rates move in steps and may stay unchanged even when ${metricLabel} increases. Payback uses the average scroll PP cost divided by the extra PP/hour gained.`
            }
          />
        </div>
        {policy.source === 'deepDive' && (
          <div className="result-header-actions">
            <span className="badge scs-pinned-badge">
              Pinned: {policy.sourceLabel ?? 'Deep Dive'}
            </span>
            {onClearPin && (
              <button
                type="button"
                className="json-button"
                onClick={onClearPin}
                title="Clear the Deep Dive pin and follow Batch Planner again"
              >
                Follow Planner
              </button>
            )}
          </div>
        )}
      </div>

      <div className="scs-impact-controls">
        <div className={`stat-box scs-impact-policy-box scs-tone-${policy.tone}`}>
          <span>
            {policy.source === 'deepDive'
              ? `Pinned policy from Deep Dive${policy.sourceLabel ? ` · ${policy.sourceLabel}` : ''}`
              : 'Policy from Batch Planner (Step 2/3)'}
          </span>
          <strong>{policy.label}</strong>
          <small className="stat-sub">
            {policy.detail ? `${policy.detail} · ` : ''}
            {stats
              ? `${stats.acceptedCount}/66 accepted · Avg roll +${formatNumber(stats.averageAttribute, 2)} ${mainStatLabel} / +${formatNumber(stats.averageAttack, 2)} ${attackLabel} · Average total ${formatPp(stats.expectedTotalPp)}`
              : 'Select a valid Top N or strict threshold in Batch Planner above.'}
          </small>
          <small className="stat-sub">
            {policy.source === 'deepDive'
              ? 'Live from the Deep Dive threshold; change it there or click Follow Planner to unpin.'
              : 'Follows your selected Batch Planner path, Top N, or strict threshold; change them in Step 2/3 to update this impact.'}
          </small>
        </div>
      </div>

      <p className="scs-impact-explore">
        Want to explore another threshold policy?{' '}
        {onOpenDeepDive ? (
          <button type="button" onClick={onOpenDeepDive}>
            Open Deep Dive
          </button>
        ) : (
          'Open Deep Dive'
        )}{' '}
        to inspect outcomes, active thresholds, and comparisons, then use{' '}
        <strong>View progression impact</strong> there to pin a policy here.
      </p>

      {!hasRangeStats && (
        <p className="special-rule scs-character-reminder">
          {metricLabel === 'spell power'
            ? 'Enter INT and Magic attack (Matt) in My Character first to estimate progression impact.'
            : `Enter your character stats and ${attackLabel} in My Character first to estimate progression impact.`}
        </p>
      )}

      {!policy.available || !stats || slots <= 0 ? (
        <p className="scs-impact-placeholder">
          {!policy.available
            ? policy.detail ??
              (policy.source === 'deepDive'
                ? 'This pinned Deep Dive policy accepts no outcomes.'
                : 'Select a valid Top N or strict threshold in Batch Planner above.')
            : 'Enter at least one scroll slot to calculate progression impact.'}
        </p>
      ) : (
        hasProgression &&
        metrics && (
          <>
            <div
              className={`result-grid scs-impact-stats${
                supportsDpmImpact ? '' : ' scs-impact-stats-metric-only'
              }`}
            >
              <div className="stat-box accent">
                <span>
                  Estimated {metricLabel} after {slots} slot
                  {slots === 1 ? '' : 's'}
                </span>
                <strong>
                  +{formatNumber(gainValue ?? 0, 0)} (+
                  {formatNumber(gainPercent ?? 0, 2)}%)
                </strong>
                <small className="stat-sub">
                  {formatNumber(metrics.currentValue, 0)} →{' '}
                  {formatNumber(metrics.nextValue, 0)}{' '}
                  {metricLabel === 'spell power'
                    ? 'spell power'
                    : 'average range'}
                </small>
              </div>
              {supportsDpmImpact && (
                <>
                  <div className="stat-box">
                    <span>Farming PP / hour</span>
                    <strong>
                      {ppDelta !== null
                        ? ppDelta === 0
                          ? '0 (0%)'
                          : `${ppDelta > 0 ? '+' : ''}${formatNumber(ppDelta, 2)}${ppPercentChange !== null ? ` (${ppPercentChange > 0 ? '+' : ''}${formatNumber(ppPercentChange, 2)}%)` : ''}`
                        : '—'}
                    </strong>
                    <small className="stat-sub">
                      {farming?.current && farming.next
                        ? `${formatNumber(farming.current.ppPerHour, 2)} → ${formatNumber(farming.next.ppPerHour, 2)} PP/h · ${farmingUnchanged ? 'Unchanged until a whole-cast overkill threshold is crossed' : farmingHint}`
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
                </>
              )}
            </div>

            {!supportsDpmImpact && (
              <p className="sim-meta">
                Farming and boss DPM impact are unavailable for Magician until the
                full Magician damage formula is supported.
              </p>
            )}

            {bossLimitCrossed && boss?.current && boss.next && (
              <p className="scs-impact-note scs-impact-milestone-note">
                Boss milestone: {bossName ? `${bossName} ` : 'Boss kill time '}
                drops below the {bossTimeLimitLabel} limit ({formatDurationSeconds(
                  boss.current.killTimeSeconds,
                )}{' '}
                → {formatDurationSeconds(boss.next.killTimeSeconds)})!
              </p>
            )}

            {farmingUnchanged && (
              <p className="scs-impact-note scs-impact-step-note">
                Farming rates are unchanged: the applied scroll stats do not yet cross a
                kill-cast threshold in the rotation for {farmingMobName}. Overkill-adjusted
                farming uses whole casts in the rotation, so different policies can show the
                same farming gain while payback differs because average scroll cost differs.
              </p>
            )}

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
                    <td>
                      {metricLabel === 'spell power'
                        ? 'Estimated spell power'
                        : 'Estimated range (average)'}
                    </td>
                    <td className="num">
                      {formatNumber(metrics.currentValue, 0)}
                    </td>
                    <td className="num">
                      {formatNumber(metrics.nextValue, 0)}
                    </td>
                    <td className="num">
                      +{formatNumber(gainValue ?? 0, 0)} (+
                      {formatNumber(gainPercent ?? 0, 2)}%)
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
                            <td>
                              <span className="etc-drop-name">
                                <EtcIcon etcId={drop.etcId} name={drop.etcName} />
                                {drop.etcName || 'ETC drop'} / hour
                              </span>
                            </td>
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

          </>
        )
      )}
    </section>
  );
}
