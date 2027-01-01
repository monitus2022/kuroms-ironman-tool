import { EXPERIENCE_TABLE } from '../data/experience';
import { calculateLevelProgress } from '../domain/experience';
import type { FarmingTabState, Num } from '../domain/types';
import { formatNumber, formatPercent } from '../format';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';
import { VisualMeter, type VisualMeterSegment } from './VisualMeter';

interface LevelingEstimatorCardProps {
  currentLevel: Num;
  expPercent: Num;
  durationHours: Num;
  expPerHour: number;
  expRateBasis: string;
  onChange: (patch: Partial<FarmingTabState>) => void;
}

export function LevelingEstimatorCard({
  currentLevel,
  expPercent,
  durationHours,
  expPerHour,
  expRateBasis,
  onChange,
}: LevelingEstimatorCardProps) {
  const levelValue = currentLevel === '' ? null : Number(currentLevel);
  const expPercentValue = expPercent === '' ? null : Number(expPercent);
  const durationValue = durationHours === '' ? null : Number(durationHours);
  const hasRate = Number.isFinite(expPerHour) && expPerHour > 0;
  const result =
    levelValue !== null &&
    expPercentValue !== null &&
    durationValue !== null &&
    hasRate &&
    durationValue > 0
      ? calculateLevelProgress(
          {
            currentLevel: levelValue,
            currentExpPercent: expPercentValue,
            gainedExp: expPerHour * durationValue,
          },
          EXPERIENCE_TABLE,
        )
      : null;
  const oneHourResult =
    levelValue !== null && expPercentValue !== null && hasRate
      ? calculateLevelProgress(
          {
            currentLevel: levelValue,
            currentExpPercent: expPercentValue,
            gainedExp: expPerHour,
          },
          EXPERIENCE_TABLE,
        )
      : null;
  const leveledUp =
    result !== null && result.finalLevel > result.startLevel;
  const existingShare = result
    ? result.maxLevelReached || leveledUp
      ? 0
      : Math.min(result.startExpPercent, result.finalExpPercent)
    : 0;
  const gainedShare = result
    ? result.maxLevelReached
      ? 100
      : Math.max(0, result.finalExpPercent - existingShare)
    : 0;
  const progressSegments: VisualMeterSegment[] = result
    ? result.maxLevelReached
      ? [
          {
            value: 100,
            tone: 'green',
            label: 'Maximum level reached',
          },
        ]
      : leveledUp
        ? [
            {
              value: gainedShare,
              tone: 'green',
              label: `Gained EXP on final level ${formatNumber(gainedShare, 2)}%`,
            },
          ]
        : [
            ...(existingShare > 0
              ? [
                  {
                    value: existingShare,
                    tone: 'blue' as const,
                    label: `Existing EXP ${formatNumber(existingShare, 2)}%`,
                  },
                ]
              : []),
            {
              value: gainedShare,
              tone: 'green',
              label: `Gained EXP ${formatNumber(gainedShare, 2)}%`,
            },
          ]
    : [];
  const progressLabel = result
    ? result.maxLevelReached
      ? 'Maximum level reached: 100%'
      : leveledUp
        ? `Final Lv ${result.finalLevel} EXP progress: ${formatNumber(result.finalExpPercent, 2)}% gained from farming`
        : `Final EXP progress: ${formatNumber(existingShare, 2)}% existing and ${formatNumber(gainedShare, 2)}% gained`
    : '';

  const placeholder = !hasRate
    ? 'Enter Farming Calculator data above to get a positive EXP / hour.'
    : levelValue === null
      ? 'Enter your current level to estimate leveling progress.'
      : expPercentValue === null
        ? 'Enter your current EXP percentage (0–100).'
        : durationValue === null || durationValue <= 0
          ? 'Enter a farming duration greater than 0 hours.'
          : 'Enter a valid level 1–300 and EXP percentage 0–100.';

  return (
    <section className="card leveling-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Leveling Estimator</h2>
          <HelpHint text="Uses the level 1–300 EXP table (Lv 1–200 exact v83; Lv 201–279 estimated from a smooth ~7.3% per-level curve; Lv 280–299 exact in-game values). Enter current level, current EXP %, and farming duration. Total EXP gained = EXP / hour × duration, carried over across multiple level-ups. Uses overkill-adjusted EXP / hour when available in Calculate DPM mode; otherwise uses theoretical, manual DPM, or manual KPM EXP / hour. Level-ups grant +5 main stat, but DPM/farming gain from level-up stats is ignored because it is negligible at high levels." />
        </div>
        <span className="badge">Level 1–300</span>
      </div>

      <div className="form-grid four-columns leveling-controls">
        <label className="field">
          <span>Current level</span>
          <NumInput
            value={currentLevel}
            min={1}
            max={300}
            step={1}
            placeholder="e.g. 200"
            onValueChange={(value) => onChange({ levelingCurrentLevel: value })}
          />
        </label>
        <label className="field">
          <span>Current EXP %</span>
          <NumInput
            value={expPercent}
            min={0}
            max={100}
            step="any"
            placeholder="e.g. 50"
            onValueChange={(value) => onChange({ levelingExpPercent: value })}
          />
        </label>
        <label className="field">
          <span>Farming duration (hours)</span>
          <NumInput
            value={durationHours}
            min={0}
            step="any"
            placeholder="e.g. 1"
            onValueChange={(value) => onChange({ levelingHours: value })}
          />
        </label>
        <div className="stat-box leveling-rate-box">
          <span>EXP / hour used</span>
          <strong>{hasRate ? formatNumber(expPerHour, 0) : '—'}</strong>
          <small className="stat-sub">{expRateBasis}</small>
        </div>
      </div>

      {result ? (
        <>
          <div className="leveling-visual">
            <div className="leveling-visual-top">
              <div className="leveling-visual-side">
                <span className="leveling-visual-label">Current</span>
                <strong>Lv {result.startLevel}</strong>
                <small>{formatNumber(result.startExpPercent, 2)}%</small>
              </div>
              {result.levelsGained > 0 && (
                <span className="leveling-gain-pill">
                  +{result.levelsGained} level
                  {result.levelsGained === 1 ? '' : 's'}
                </span>
              )}
              <div className="leveling-visual-side leveling-visual-end">
                <span className="leveling-visual-label">
                  After {formatNumber(durationValue ?? 0, 2)}h
                </span>
                <strong>Lv {result.finalLevel}</strong>
                <small>
                  {result.maxLevelReached
                    ? 'MAX'
                    : `${formatNumber(result.finalExpPercent, 2)}%`}
                </small>
              </div>
            </div>
            <VisualMeter
              segments={progressSegments}
              label={progressLabel}
            />
            <div className="leveling-bar-legend">
              {result.maxLevelReached ? (
                <span>
                  <i className="leveling-dot leveling-dot-gained" />
                  Maximum level reached — 100%
                </span>
              ) : leveledUp ? (
                <>
                  <span>
                    <i className="leveling-dot leveling-dot-gained" />
                    Gained EXP on final Lv {result.finalLevel}:{' '}
                    {formatNumber(result.finalExpPercent, 2)}%
                  </span>
                  <span className="leveling-bar-note">
                    Existing EXP from Lv {result.startLevel} (
                    {formatNumber(result.startExpPercent, 2)}%) carried across{' '}
                    {result.levelsGained} level-up
                    {result.levelsGained === 1 ? '' : 's'}; the bar shows progress on the
                    final level.
                  </span>
                </>
              ) : (
                <>
                  {existingShare > 0 && (
                    <span>
                      <i className="leveling-dot leveling-dot-existing" />
                      Existing EXP {formatNumber(existingShare, 2)}%
                    </span>
                  )}
                  <span>
                    <i className="leveling-dot leveling-dot-gained" />
                    Gained EXP {formatNumber(gainedShare, 2)}%
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="result-grid leveling-stats">
            <div className="stat-box accent">
              <span>Total EXP gained</span>
              <strong>{formatNumber(result.totalExpGained, 0)}</strong>
              <small className="stat-sub">
                {formatNumber(expPerHour, 0)} EXP/h ×{' '}
                {formatNumber(durationValue ?? 0, 2)} h
              </small>
            </div>
            <div className="stat-box">
              <span>Levels gained</span>
              <strong>+{result.levelsGained}</strong>
              <small className="stat-sub">
                Lv {result.startLevel} → Lv {result.finalLevel}
              </small>
            </div>
            <div className="stat-box">
              <span>Final level</span>
              <strong>Lv {result.finalLevel}</strong>
              <small className="stat-sub">
                {result.maxLevelReached
                  ? 'Maximum level reached'
                  : `From Lv ${result.startLevel} (${formatNumber(result.startExpPercent, 2)}%)`}
              </small>
            </div>
            <div className="stat-box">
              <span>Final EXP</span>
              <strong>
                {result.maxLevelReached
                  ? 'Max level'
                  : formatPercent(result.finalExpPercent, 2)}
              </strong>
              <small className="stat-sub">
                {result.maxLevelReached
                  ? 'No further EXP progress'
                  : result.expRemainingToNextLevel !== null
                    ? `${formatNumber(result.expRemainingToNextLevel, 0)} EXP to Lv ${result.finalLevel + 1}`
                    : '—'}
              </small>
            </div>
          </div>

          {durationValue !== 1 && oneHourResult && (
            <p className="leveling-hours-note">
              After 1 hour:{' '}
              <strong>
                Lv {oneHourResult.finalLevel}
                {oneHourResult.maxLevelReached
                  ? ' (max)'
                  : ` (${formatNumber(oneHourResult.finalExpPercent, 2)}%)`}
              </strong>
            </p>
          )}
        </>
      ) : (
        <p className="leveling-placeholder">{placeholder}</p>
      )}

      <p className="hint leveling-note">
        Level-ups grant +5 main stat per level, but the resulting DPM/farming gain is ignored
        because it is negligible at high levels.
      </p>
    </section>
  );
}
