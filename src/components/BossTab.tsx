import type { Dispatch, SetStateAction } from 'react';
import {
  BOSS_HP_SCALES,
  BOSS_PRESETS,
  getBossPreset,
  getScaledBossHp,
} from '../data/bosses';
import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import { calculateDpm, calculateMultipliers } from '../domain/calculator';
import { formatBossTimeLimit, getBossTimeLimitMinutes } from '../domain/bossTime';
import { estimateKillTimeSeconds } from '../domain/farming';
import { calculateDamageRange, toNum } from '../domain/formula';
import { CUSTOM_MOB_ICON_ID } from '../domain/mobs';
import type { AppState, BossHpScale } from '../domain/types';
import {
  formatDurationSeconds,
  formatNumber,
  formatSharePercent,
  formatShortNumber,
} from '../format';
import { DpmContributionChart } from './DpmContributionChart';
import { DpmDistributionCard } from './DpmDistributionCard';
import { HelpHint } from './HelpHint';
import { ManualDpmField } from './ManualDpmField';
import { MobIcon } from './MobIcon';
import { NumInput } from './NumInput';
import { SkillEditor } from './SkillEditor';
import { VisualMeter } from './VisualMeter';

interface BossTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

export function BossTab({ state, setState }: BossTabProps) {
  const { character, bonuses, boss } = state;
  const classDef = getClassDef(character.classKey);
  const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
  const range = calculateDamageRange(
    character.stats,
    classDef,
    weapon.multiplier,
    toNum(character.weaponAttack),
    toNum(character.masteryPercent),
  );
  const multipliers = calculateMultipliers(
    bonuses,
    'boss',
    character.critRate,
    character.critDamage,
  );
  const dpm = calculateDpm(range.avg, boss.skills, multipliers, 'boss');
  const isManualDpm = boss.dpmMode === 'manual';
  const effectiveDpm = isManualDpm ? toNum(boss.manualDpm) : dpm.totalDpm;
  const bossHpValue = toNum(boss.bossHp);
  const timeLimitMinutes = getBossTimeLimitMinutes(boss.timeLimitMinutes);
  const timeLimitSeconds = timeLimitMinutes * 60;
  const timeLimitLabel = formatBossTimeLimit(timeLimitSeconds);
  const missingBossHp = !(bossHpValue > 0);
  const missingDpm = !(effectiveDpm > 0);
  const killTime = estimateKillTimeSeconds(bossHpValue, effectiveDpm);
  const limitDeltaSeconds =
    killTime === null ? null : killTime - timeLimitSeconds;
  const timeLimitClass =
    limitDeltaSeconds === null
      ? 'neutral'
      : limitDeltaSeconds > 0.5
        ? 'over'
        : 'ok';
  const timeScaleMax =
    killTime === null ? null : Math.max(timeLimitSeconds, killTime);
  const timeMeterValue =
    killTime !== null && timeScaleMax
      ? (killTime / timeScaleMax) * 100
      : 0;
  const timeLimitMarker =
    timeScaleMax !== null ? (timeLimitSeconds / timeScaleMax) * 100 : 100;
  const markerLabelClass =
    timeLimitMarker >= 85
      ? 'boss-time-marker-label align-end'
      : timeLimitMarker <= 15
        ? 'boss-time-marker-label align-start'
        : 'boss-time-marker-label';
  const isOverTimeLimit =
    killTime !== null && killTime > timeLimitSeconds + 0.5;
  const timeLimitNote =
    killTime === null || limitDeltaSeconds === null
      ? missingBossHp
        ? 'Enter Boss HP in the Boss section above to estimate kill time.'
        : missingDpm
          ? 'Enter valid DPM from skills or Manual DPM to estimate kill time.'
          : `Boss kill time limit: ${timeLimitLabel}.`
      : Math.abs(limitDeltaSeconds) <= 0.5
        ? `At the ${timeLimitLabel} boss kill time limit`
        : limitDeltaSeconds > 0
          ? `Over ${timeLimitLabel} boss limit by ${formatDurationSeconds(limitDeltaSeconds)}`
          : `Under ${timeLimitLabel} boss limit by ${formatDurationSeconds(-limitDeltaSeconds)}`;

  const updateBoss = (patch: Partial<AppState['boss']>) => {
    setState((prev) => ({ ...prev, boss: { ...prev.boss, ...patch } }));
  };

  const selectedBoss = getBossPreset(boss.bossPresetId);
  const trimmedBossName = boss.bossName.trim();
  const bossResultLabel = trimmedBossName
    ? `${trimmedBossName}${selectedBoss ? '' : ' (custom HP)'}`
    : !selectedBoss && bossHpValue > 0
      ? 'Custom HP'
      : '';

  const handleBossPresetChange = (presetId: string) => {
    const preset = getBossPreset(presetId);
    if (!preset) {
      updateBoss({ bossPresetId: '' });
      return;
    }
    updateBoss({
      bossPresetId: preset.id,
      bossName: preset.name,
      bossHp: getScaledBossHp(preset.fullHp, boss.bossHpScale),
    });
  };

  const handleBossScaleChange = (rawScale: string) => {
    const scale = Number(rawScale) as BossHpScale;
    if (!BOSS_HP_SCALES.includes(scale)) return;
    const patch: Partial<AppState['boss']> = { bossHpScale: scale };
    if (selectedBoss) {
      patch.bossHp = getScaledBossHp(selectedBoss.fullHp, scale);
    }
    updateBoss(patch);
  };

  return (
    <div className="tab-content">
      {!isManualDpm && (
        <section className="card boss-formula-warning-card" role="note">
          <p>
            <strong>Under construction:</strong> the formula for calculating
            DPM from skills is still under construction and may not match
            in-game results. <strong>Let me input my DPM</strong> still works
            normally.
          </p>
        </section>
      )}

      {!isManualDpm && (
        <SkillEditor
          mode="boss"
          skills={boss.skills}
          signatureTargets={multipliers.signatureTargets}
          onChange={(skills) => updateBoss({ skills })}
        />
      )}

      <section className="card">
        <div className="card-header">
          <h2>Boss</h2>
        </div>
        <div className="form-grid two-columns">
          <label className="field">
            <span>
              Boss preset
              <HelpHint text="KuroMS boss HP values are listed for a full 6-player expedition (6/6). Selecting a boss fills its name and scaled HP; you can still edit the name or HP manually." />
            </span>
            <div className="mob-select-control mob-select-above">
              <MobIcon
                mobId={selectedBoss?.mobId ?? CUSTOM_MOB_ICON_ID}
                name={selectedBoss?.name ?? 'Custom boss'}
              />
              <select
                value={selectedBoss?.id ?? ''}
                aria-label="Boss preset"
                onChange={(event) => handleBossPresetChange(event.target.value)}
              >
                <option value="">Custom / manual HP</option>
                {BOSS_PRESETS.map((preset) => (
                  <option key={preset.id} value={preset.id}>
                    {preset.name}
                  </option>
                ))}
              </select>
            </div>
          </label>
          <label className="field">
            <span>
              Boss HP scaling
              <HelpHint text="KuroMS lets you scale boss HP from 1/6 to 6/6. Higher scaling drops more loot. Ironman players enter solo, and 1/6 still gives the same loot as 6/6." />
            </span>
            <select
              value={boss.bossHpScale}
              aria-label="Boss HP scaling"
              disabled={!selectedBoss}
              onChange={(event) => handleBossScaleChange(event.target.value)}
            >
              {BOSS_HP_SCALES.map((scale) => (
                <option key={scale} value={scale}>
                  {scale}/6{scale === 1 ? ' — Ironman solo' : scale === 6 ? ' — full party' : ''}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="form-grid two-columns boss-hp-fields">
          <label className="field">
            <span>Boss name (optional label)</span>
            <input
              type="text"
              value={boss.bossName}
              placeholder="e.g. Zakum"
              onChange={(event) => updateBoss({ bossName: event.target.value })}
            />
          </label>
          <label className="field">
            <span>
              Boss HP
              <HelpHint text="Enter the boss's total HP in digits. Example: 5000000000 = 5B HP. Commas are added in the preview below. Editing this manually switches the preset to Custom / manual HP." />
            </span>
            <NumInput
              value={boss.bossHp}
              min={0}
              step="any"
              placeholder="e.g. 5000000000"
              aria-label="Boss HP"
              onValueChange={(value) =>
                updateBoss({ bossHp: value, bossPresetId: '' })
              }
            />
            <small className="field-note">
              {bossHpValue > 0
                ? selectedBoss
                  ? `${selectedBoss.name}: ${formatShortNumber(selectedBoss.fullHp)} (6/6) × ${boss.bossHpScale}/6 = ${formatNumber(bossHpValue, 0)} total HP`
                  : `${formatNumber(bossHpValue, 0)} total HP`
                : 'Enter digits only; commas are added in this preview.'}
            </small>
          </label>
        </div>
      </section>

      <section className="card results-card">
        <div className="card-header">
          <h2>Boss Results</h2>
          <div className="result-header-actions">
            {isManualDpm && <span className="badge">Manual DPM</span>}
            <span className="badge">Single target</span>
          </div>
        </div>

        <div className="boss-time-limit-field">
          <label className="field">
            <span>
              Boss time limit (minutes)
              <HelpHint text="Maximum time allowed for the boss fight. Defaults to 20 minutes. Used for the kill-time comparison, meter marker, and boss milestone in SCS Progression Impact." />
            </span>
            <NumInput
              value={boss.timeLimitMinutes}
              min={0}
              step="any"
              placeholder="20"
              aria-label="Boss time limit (minutes)"
              onValueChange={(value) => updateBoss({ timeLimitMinutes: value })}
            />
          </label>
        </div>

        {isManualDpm && (
          <div className="manual-dpm-panel">
            <ManualDpmField
              value={boss.manualDpm}
              onValueChange={(value) => updateBoss({ manualDpm: value })}
            />
            <p className="hint">
              You can use <code>@bossdpm 1</code> to find out the value.
            </p>
          </div>
        )}

        {!isManualDpm && (
          <>
            <DpmContributionChart
              dpm={dpm}
              extraLineRate={multipliers.hyper3ExtraLineRate}
            />
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Skill</th>
                <th>Type</th>
                <th className="num">Damage / cast</th>
                <th className="num">Casts / min</th>
                <th className="num">DPM</th>
                <th className="num">% of total</th>
              </tr>
            </thead>
            <tbody>
              {dpm.rows.map((row) => (
                <tr key={row.id}>
                  <td>{row.name}</td>
                  <td>{row.kindLabel}</td>
                  <td className="num">{formatNumber(row.damagePerCast, 0)}</td>
                  <td className="num">{formatNumber(row.castsPerMinute, 2)}</td>
                  <td className="num">{formatNumber(row.dpm, 0)}</td>
                  <td className="num">{formatSharePercent(row.dpm, dpm.totalDpm)}</td>
                </tr>
              ))}
              <tr className="extra-row">
                <td colSpan={4}>
                  Hyper 3 extra line ({formatNumber(multipliers.hyper3ExtraLineRate * 100, 2)}% on
                  non-FMA active skills)
                </td>
                <td className="num">{formatNumber(dpm.extraLineDpm, 0)}</td>
                <td className="num">{formatSharePercent(dpm.extraLineDpm, dpm.totalDpm)}</td>
              </tr>
              <tr className="total-row">
                <td colSpan={4}>Total boss DPM</td>
                <td className="num">{formatNumber(dpm.totalDpm, 2)}</td>
                <td className="num">{formatSharePercent(dpm.totalDpm, dpm.totalDpm)}</td>
              </tr>
            </tbody>
          </table>
            </div>
          </>
        )}

        <div className="result-grid">
          <div className="stat-box accent wide">
            <span>Total boss DPM{isManualDpm ? ' (manual)' : ''}</span>
            <strong>{formatNumber(effectiveDpm, 0)}</strong>
          </div>
          <div className="stat-box wide">
            <span>
              Estimated kill time
              {bossResultLabel ? ` — ${bossResultLabel}` : ''}
            </span>
            <strong>{formatDurationSeconds(killTime)}</strong>
            <small className={`time-limit-note ${timeLimitClass}`}>{timeLimitNote}</small>
          </div>
        </div>

        {killTime !== null && timeScaleMax !== null && (
          <div className="boss-time-visual">
            <div className="boss-time-visual-header">
              <span>Kill time vs {timeLimitLabel} limit</span>
              <strong className={timeLimitClass === 'over' ? 'over' : 'ok'}>
                {formatDurationSeconds(killTime)}
              </strong>
            </div>
            <VisualMeter
              value={timeMeterValue}
              marker={timeLimitMarker}
              tone={timeLimitClass === 'over' ? 'warning' : 'green'}
              label={`Boss kill time relative to ${timeLimitLabel} limit`}
              valueText={`Kill time ${formatDurationSeconds(killTime)}. ${timeLimitLabel} limit. ${timeLimitNote}`}
            />
            <div className="boss-time-marker-row">
              <span
                className={markerLabelClass}
                style={{ left: `${timeLimitMarker}%` }}
              >
                {timeLimitLabel} limit marker
              </span>
            </div>
            <div className="boss-time-visual-foot">
              <span>0m</span>
              {isOverTimeLimit ? (
                <span>{formatDurationSeconds(timeScaleMax)}</span>
              ) : (
                <span />
              )}
            </div>
          </div>
        )}

        {!isManualDpm && (
          <DpmDistributionCard
            label="Boss DPM"
            rangeMin={range.min}
            rangeMax={range.max}
            skills={boss.skills}
            breakdown={multipliers}
            mode="boss"
            expectedDpm={dpm.totalDpm}
            critRate={character.critRate}
            critDamage={character.critDamage}
          />
        )}
      </section>
    </div>
  );
}
