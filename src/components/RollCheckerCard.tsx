import {
  SCS_ATTACK_VALUES,
  SCS_ATTRIBUTE_VALUES,
  SCS_TOTAL_OUTCOMES,
} from '../domain/scs';
import { formatNumber } from '../format';
import { HelpHint } from './HelpHint';

interface RollCheckerCardProps {
  mainStatLabel: string;
  metricLabel: string;
  metricTitle: string;
  attackLabel: string;
  checkedAttribute: number;
  checkedAttack: number;
  hasRangeStats: boolean;
  policyLabel: string;
  policyTone: 'rank' | 'value' | 'percent';
  policyAvailable: boolean;
  policyAccepts: boolean | null;
  rank: number | null;
  rangeGain: number;
  rangeGainPercent: number;
  percentOfMax: number;
  perfectRangeGain: number;
  onChange: (patch: {
    rollCheckAttribute?: number;
    rollCheckAttack?: number;
  }) => void;
}

export function RollCheckerCard({
  mainStatLabel,
  metricLabel,
  metricTitle,
  attackLabel,
  checkedAttribute,
  checkedAttack,
  hasRangeStats,
  policyLabel,
  policyTone,
  policyAvailable,
  policyAccepts,
  rank,
  rangeGain,
  rangeGainPercent,
  percentOfMax,
  perfectRangeGain,
  onChange,
}: RollCheckerCardProps) {
  const isPerfect = checkedAttribute === 20 && checkedAttack === 10;
  const accepted = policyAccepts === true;
  const verdictTitle = !hasRangeStats
    ? '—'
    : !policyAvailable || policyAccepts === null
      ? 'Policy unavailable'
      : accepted
        ? isPerfect
          ? 'Perfect — keep'
          : 'Take it'
        : 'Pass / reroll';
  const verdictDetail = !hasRangeStats
    ? metricLabel === 'spell power'
      ? 'Enter INT and Magic attack (Matt) in My Character first.'
      : 'Enter character stats and Weapon attack in My Character first.'
    : !policyAvailable || policyAccepts === null
      ? 'Complete My Character and Step 1 inputs to compare against the current policy.'
      : accepted
        ? `Meets ${policyLabel}`
        : `Not accepted by ${policyLabel}`;
  const rangeGainText = hasRangeStats
    ? `+${formatNumber(rangeGain, 0)} (+${formatNumber(rangeGainPercent, 2)}%)`
    : '—';
  const rankText =
    hasRangeStats && rank !== null ? `#${rank} / ${SCS_TOTAL_OUTCOMES}` : '—';
  const topPercent =
    hasRangeStats && rank !== null
      ? (rank / SCS_TOTAL_OUTCOMES) * 100
      : null;
  const percentOfMaxText =
    hasRangeStats && perfectRangeGain > 0
      ? `${formatNumber(percentOfMax, 2)}%`
      : '—';
  const perfectDifference = rangeGain - perfectRangeGain;
  const perfectDifferencePercent =
    perfectRangeGain > 0 ? (perfectDifference / perfectRangeGain) * 100 : 0;
  const perfectDifferenceText = !hasRangeStats || perfectRangeGain <= 0
    ? 'Enter stats to compare with +20/+10'
    : Math.abs(perfectDifference) < 0.005
      ? `Same ${metricLabel} increase as +20/+10`
      : `${perfectDifference > 0 ? '+' : '−'}${formatNumber(
          Math.abs(perfectDifference),
          0,
        )} ${metricLabel} (${perfectDifference > 0 ? '+' : ''}${formatNumber(
          perfectDifferencePercent,
          2,
        )}%) vs +20/+10`;

  return (
    <section className="card roll-checker-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Should I take this roll?</h2>
          <HelpHint
            text={
              metricLabel === 'spell power'
                ? 'Pick the roll currently shown in the scroll window. Compares it with your current Batch Planner policy (selected Top N or strict threshold) or a pinned Deep Dive policy, ranks it among all 66 outcomes for your saved Magician, and shows its exact Spell Power increase compared with the perfect +20/+10 roll.'
                : 'Pick the roll currently shown in the scroll window. Compares it with your current Batch Planner policy (selected Top N or strict threshold) or a pinned Deep Dive policy, ranks it among all 66 outcomes for your saved character, and shows its range increase compared with the perfect +20/+10 roll. Range increase is estimated damage-range gain; actual DPM scales with range and skill multipliers.'
            }
          />
        </div>
        <span className="badge">Roll checker</span>
      </div>

      <div className="scs-roll-checker-controls">
        <label className="field">
          <span>Roll main attribute</span>
          <select
            value={checkedAttribute}
            onChange={(event) =>
              onChange({
                rollCheckAttribute: Number(event.target.value),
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
          <span>Roll {attackLabel}</span>
          <select
            value={checkedAttack}
            onChange={(event) =>
              onChange({ rollCheckAttack: Number(event.target.value) })
            }
          >
            {SCS_ATTACK_VALUES.map((value) => (
              <option key={value} value={value}>
                +{value} {attackLabel}
              </option>
            ))}
          </select>
        </label>
        <div className={`scs-roll-policy-box scs-tone-${policyTone}`}>
          <span className="field-label">Checking against</span>
          <strong>{policyLabel}</strong>
        </div>
      </div>

      {!hasRangeStats ? (
        <p className="sim-placeholder">
          {metricLabel === 'spell power'
            ? 'Enter INT and Magic attack (Matt) in My Character to check a roll.'
            : 'Enter your character stats, Weapon attack, and Mastery % in My Character to check a roll.'}
        </p>
      ) : (
        <div className="result-grid scs-roll-checker-stats">
          <div
            className={`stat-box roll-verdict ${
              policyAvailable && policyAccepts !== null
                ? accepted
                  ? 'roll-verdict-accepted'
                  : 'roll-verdict-rejected'
                : ''
            }`}
          >
            <span>Verdict for +{checkedAttribute}/{checkedAttack}</span>
            <strong>{verdictTitle}</strong>
            <small className="stat-sub">{verdictDetail}</small>
          </div>
          <div className="stat-box">
            <span>Rank by {metricLabel} gain</span>
            <strong>{rankText}</strong>
            <small className="stat-sub">
              {topPercent !== null
                ? `Top ${formatNumber(topPercent, 1)}% of all outcomes`
                : 'Rank unavailable'}
            </small>
          </div>
          <div className="stat-box">
            <span>{metricTitle} increase / scroll</span>
            <strong>{rangeGainText}</strong>
            <small className="stat-sub">On your saved character</small>
          </div>
          <div className="stat-box">
            <span>Compared with +20/+10</span>
            <strong>{percentOfMaxText} of perfect</strong>
            <small className="stat-sub">{perfectDifferenceText}</small>
          </div>
        </div>
      )}

    </section>
  );
}
