import type { Dispatch, SetStateAction } from 'react';
import { MOBS } from '../data/mobs';
import {
  CUSTOM_MOB_ICON_ID,
  isHyperSkillEtc,
  type MobDrop,
} from '../domain/mobs';
import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import {
  calculateMultipliers,
  calculateDpm,
  estimateOverkillAdjustedDpm,
} from '../domain/calculator';
import {
  calculateFarming,
  calculateFarmingFromKpm,
  estimateHours,
} from '../domain/farming';
import { calculateDamageRange, toNum } from '../domain/formula';
import type { AppState, TargetMetric } from '../domain/types';
import {
  formatNumber,
  formatPercent,
  formatHours,
  formatSharePercent,
} from '../format';
import { DpmContributionChart } from './DpmContributionChart';
import { DpmDistributionCard } from './DpmDistributionCard';
import { EtcIcon } from './EtcIcon';
import { HelpHint } from './HelpHint';
import { LevelingEstimatorCard } from './LevelingEstimatorCard';
import { ManualDpmField } from './ManualDpmField';
import { MobIcon } from './MobIcon';
import { NumInput } from './NumInput';
import { SkillEditor } from './SkillEditor';
import { VisualMeter } from './VisualMeter';

function formatJobVariants(count: number): string {
  return `× ${formatNumber(count, 0)} ${count === 1 ? 'job' : 'jobs'}`;
}

interface FarmingTabProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
}

export function FarmingTab({ state, setState }: FarmingTabProps) {
  const { character, bonuses, farming } = state;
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
    'farming',
    character.critRate,
    character.critDamage,
  );
  const dpm = calculateDpm(range.avg, farming.skills, multipliers, 'farming');
  const isCalculate = farming.dpmMode === 'calculate';
  const isManualDpm = farming.dpmMode === 'manual';
  const isKpm = farming.dpmMode === 'kpm';
  const manualKpm = Math.max(0, toNum(farming.manualKpm));
  const effectiveDpm = isManualDpm ? toNum(farming.manualDpm) : dpm.totalDpm;

  const selectedMob = MOBS.find((mob) => mob.id === farming.mobId) ?? null;
  const isCustom = farming.mobId === 'custom' || !selectedMob;
  const customDropRate = toNum(farming.customEtcRate);
  const customDrops: MobDrop[] =
    farming.customEtcName.trim() || customDropRate > 0
      ? [
          {
            etcName: farming.customEtcName.trim() || 'Custom ETC',
            dropRate: customDropRate,
          },
        ]
      : [];

  const mobHp = isCustom ? toNum(farming.customMobHp) : selectedMob.hp;
  const drops = isCustom ? customDrops : selectedMob.drops;
  const noPp = !isCustom && selectedMob.location === 'Lionheart Castle';
  const hyperEtcJobCount = Math.max(
    1,
    Math.floor(toNum(farming.hyperEtcJobCount) || 1),
  );
  const farm = isKpm
    ? calculateFarmingFromKpm(
        manualKpm,
        mobHp,
        toNum(farming.expRate),
        toNum(farming.ppRate),
        toNum(farming.etcRate),
        drops,
        { noPp, hyperEtcJobCount },
      )
    : calculateFarming(
        effectiveDpm,
        mobHp,
        toNum(farming.expRate),
        toNum(farming.ppRate),
        toNum(farming.etcRate),
        drops,
        { noPp, hyperEtcJobCount },
      );
  const overkill = estimateOverkillAdjustedDpm(dpm, multipliers, mobHp);
  const overkillHintText =
    "Estimated farming rates after overkill waste. Simulates the repeating cast rotation in cast order against mob HP, assuming every skill hits its maximum target count and maps are saturated. Each cast's per-target damage includes the Hyper 3 extra line for non-FMA skills; a killing cast only contributes the mob's remaining HP, so excess damage is wasted. Adjusted DPM = sum(theoretical DPM × that skill's rotation efficiency). Uses average range and expected crit; manual DPM and manual KPM modes skip this estimate.";
  const adjustedFarm = calculateFarming(
    overkill.adjustedDpm,
    mobHp,
    toNum(farming.expRate),
    toNum(farming.ppRate),
    toNum(farming.etcRate),
    drops,
    { noPp, hyperEtcJobCount },
  );

  const updateFarming = (patch: Partial<AppState['farming']>) => {
    setState((prev) => ({ ...prev, farming: { ...prev.farming, ...patch } }));
  };

  const showOverkillEstimate = isCalculate && mobHp > 0 && dpm.totalDpm > 0;
  const targetFarm = showOverkillEstimate ? adjustedFarm : farm;
  const targetRateBasis = showOverkillEstimate
    ? 'overkill-adjusted'
    : isKpm
      ? 'manual KPM'
      : isManualDpm
        ? 'manual DPM'
        : 'theoretical';
  const safeDropIndex = Math.min(
    Math.max(farming.targetDropIndex, 0),
    Math.max(drops.length - 1, 0),
  );
  const targetRate =
    farming.targetMetric === 'exp'
      ? targetFarm.expPerHour
      : farming.targetMetric === 'pp'
        ? targetFarm.ppPerHour
        : (targetFarm.etcPerHour[safeDropIndex]?.perHour ?? 0);
  const targetHours = estimateHours(toNum(farming.targetAmount), targetRate);
  const levelingExpPerHour = showOverkillEstimate
    ? adjustedFarm.expPerHour
    : farm.expPerHour;
  const levelingExpBasis = showOverkillEstimate
    ? 'Overkill-adjusted EXP / hour'
    : isKpm
      ? 'EXP / hour (manual KPM)'
      : isManualDpm
        ? 'Theoretical EXP / hour (manual DPM)'
        : 'Theoretical EXP / hour';
  const theoreticalStatStack = (
    <div className="stat-stack">
      <div className="stat-box accent">
        <span>{isKpm ? 'Kills / min (manual KPM)' : `Total DPM${isManualDpm ? ' (manual)' : ''}`}</span>
        <strong>{formatNumber(isKpm ? farm.kpm : effectiveDpm, isKpm ? 2 : 0)}</strong>
      </div>
      {!isKpm && (
        <div className="stat-box">
          <span>Kills / min (soft cap 999)</span>
          <strong>{formatNumber(farm.kpm, 2)}</strong>
        </div>
      )}
      <div className="stat-box">
        <span>Kills / hour</span>
        <strong>{formatNumber(farm.killsPerHour, 0)}</strong>
      </div>
      <div className="stat-box">
        <span>EXP / hour</span>
        <strong>{formatNumber(farm.expPerHour, 0)}</strong>
      </div>
      <div className="stat-box">
        <span>PP / hour</span>
        <strong>{formatNumber(farm.ppPerHour, 2)}</strong>
      </div>
    </div>
  );
  const theoreticalEtcTable =
    farm.etcPerHour.length > 0 ? (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>ETC drop</th>
              <th className="num">Base drop rate</th>
              <th className="num">Drops / hour</th>
            </tr>
          </thead>
          <tbody>
            {farm.etcPerHour.map((drop, index) => (
              <tr key={`${drop.etcName}-${index}`}>
                <td>
                  <span className="etc-drop-name">
                    <EtcIcon etcId={drop.etcId} name={drop.etcName} />
                    {drop.etcName}
                  </span>
                </td>
                <td className="num">
                  {formatPercent(drop.dropRate * 100)}
                  {isHyperSkillEtc(drop.etcName) && (
                    <span className="etc-job-variants">
                      {' '}{formatJobVariants(drop.jobVariants)}
                    </span>
                  )}
                </td>
                <td className="num">{formatNumber(drop.perHour, 2)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    ) : null;


  return (
    <div className="tab-content">
      {isCalculate && (
        <SkillEditor
          mode="farming"
          skills={farming.skills}
          signatureTargets={multipliers.signatureTargets}
          onChange={(skills) => updateFarming({ skills })}
        />
      )}

      <section className="card farming-location-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Farming Location</h2>
            <HelpHint text="Rates default to 1. The math is decided by KuroMS: EXP = HP / 15, PP = HP / 100,000,000, and the ETC drop rates listed for each mob. Mobs in Lionheart Castle never drop PP. Kills per minute are soft-capped at 999." />
          </div>
          <span className="badge">Mob &amp; rates</span>
        </div>

        <div className="farming-mob-icon-banner">
          <MobIcon
            mobId={isCustom ? CUSTOM_MOB_ICON_ID : selectedMob?.mobId ?? CUSTOM_MOB_ICON_ID}
            name={
              isCustom
                ? farming.customMobName.trim() || 'Custom mob'
                : selectedMob?.name ?? 'Mob'
            }
          />
        </div>

        <div className={`farming-mob-top-row${isCustom ? ' is-custom' : ''}`}>
          <label className="field farming-mob-select-field">
            <span>Mob</span>
            <div className="mob-select-control">
              <select
                value={isCustom ? 'custom' : farming.mobId}
                onChange={(event) => {
                  const value = event.target.value;
                  updateFarming({ mobId: value, targetDropIndex: 0 });
                }}
              >
                {MOBS.map((mob) => (
                  <option key={mob.id} value={mob.id}>
                    {mob.location} — {mob.name}
                  </option>
                ))}
                <option value="custom">Custom mob</option>
              </select>
            </div>
          </label>

          {!isCustom && selectedMob && (
            <div className="stat-stack mob-hp-row farming-mob-hp">
              <div className="stat-box">
                <span>Mob HP</span>
                <strong>{formatNumber(selectedMob.hp, 0)}</strong>
              </div>
            </div>
          )}
        </div>

        {isCustom && (
          <div className="form-grid two-columns">
            <label className="field">
              <span>Mob name (optional)</span>
              <input
                type="text"
                value={farming.customMobName}
                placeholder="Custom mob"
                onChange={(event) => updateFarming({ customMobName: event.target.value })}
              />
            </label>
            <label className="field">
              <span>Mob HP</span>
              <NumInput
                value={farming.customMobHp}
                min={0}
                step="any"
                placeholder="e.g. 3500000000"
                onValueChange={(value) => updateFarming({ customMobHp: value })}
              />
            </label>
          </div>
        )}

        <div className="yield-grid">
          <div className="yield-column">
            <div className="stat-box">
              <span>EXP / kill</span>
              <strong>{formatNumber(mobHp / 15, 0)}</strong>
            </div>
            <label className="field">
              <span>EXP rate multiplier</span>
              <NumInput
                value={farming.expRate}
                min={0}
                step="any"
                placeholder="1"
                title="Default 1. Enter the total multiplier for EXP gain, e.g. 2 for a 2x event."
                onValueChange={(value) => updateFarming({ expRate: value })}
              />
            </label>
          </div>

          <div className="yield-column">
            <div className="stat-box">
              <span>PP / kill</span>
              <strong>{noPp ? '0 (no drop)' : formatNumber(mobHp / 1e8, 3)}</strong>
            </div>
            <label className="field">
              <span>PP rate multiplier</span>
              <NumInput
                value={farming.ppRate}
                min={0}
                step="any"
                placeholder="1"
                title="Default 1. Enter the total multiplier for PP gain."
                onValueChange={(value) => updateFarming({ ppRate: value })}
              />
            </label>
          </div>

          <div className="yield-column">
            {isCustom ? (
              <div className="custom-etc-fields">
                <label className="field">
                  <span>ETC name (optional)</span>
                  <input
                    type="text"
                    value={farming.customEtcName}
                    placeholder="Custom ETC"
                    onChange={(event) => updateFarming({ customEtcName: event.target.value })}
                  />
                </label>
                <label className="field">
                  <span>ETC drop rate (0–1)</span>
                  <NumInput
                    value={farming.customEtcRate}
                    min={0}
                    max={1}
                    step="any"
                    placeholder="e.g. 0.1"
                    onValueChange={(value) => updateFarming({ customEtcRate: value })}
                  />
                </label>
              </div>
            ) : (
              <div className="stat-box etc-yield-box">
                <span>ETC drops</span>
                {selectedMob.drops.length > 0 ? (
                  <div className="drop-list">
                    {selectedMob.drops.map((drop, index) => (
                      <div
                        className="drop-row"
                        key={`${selectedMob.id}-${drop.etcName}-${index}`}
                      >
                        <EtcIcon etcId={drop.etcId} name={drop.etcName} />
                        <div className="etc-drop-info">
                          <span className="etc-drop-title">{drop.etcName}</span>
                          <span className="etc-drop-badges">
                            <span className="badge">
                              {formatPercent(drop.dropRate * 100)} base drop
                            </span>
                            {isHyperSkillEtc(drop.etcName) && (
                              <span className="badge">
                                {formatJobVariants(hyperEtcJobCount)}
                              </span>
                            )}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <strong>No ETC drop</strong>
                )}
              </div>
            )}
            <label className="field">
              <span>ETC rate multiplier</span>
              <NumInput
                value={farming.etcRate}
                min={0}
                step="any"
                placeholder="1"
                title="Default 1. Multiplies all ETC drop rates for this mob."
                onValueChange={(value) => updateFarming({ etcRate: value })}
              />
            </label>
            <label className="field">
              <span>Hyper ETC job variants</span>
              <NumInput
                value={farming.hyperEtcJobCount}
                min={1}
                step={1}
                placeholder="e.g. 30"
                title="Number of distinct job-specific Hyper 1/2/3 ETCs you see in your inventory or storage. Each job ETC rolls independently, so expected drops = base rate × this count."
                onValueChange={(value) =>
                  updateFarming({ hyperEtcJobCount: value })
                }
              />
            </label>
            <p className="field-note">
              Applies to Hyper 1/2/3 ETC drops. Enter how many job variants you
              see in your inventory or storage; expected drops = base rate × variants.
            </p>
          </div>
        </div>

        {noPp && (
          <p className="special-rule">Lionheart Castle rule: mobs here never drop PP.</p>
        )}
        <p className="hint rate-hint">
          You can use <code>@rates</code> in-game to show the effective rate multiplier.
        </p>
      </section>

      <section className="card results-card">
        <div className="card-header">
          <div className="card-title">
            <h2>Farming Results</h2>
            <HelpHint text="Kills per minute are soft-capped at 999 because the server cannot spawn mobs fast enough for faster kill rates. Hourly EXP, PP, and ETC yields use the capped kill rate." />
          </div>
          <div className="result-header-actions">
            {isManualDpm && <span className="badge">Manual DPM</span>}
            {isKpm && <span className="badge">Manual KPM</span>}
            <span className="badge">Per hour</span>
          </div>
        </div>

        {isManualDpm && (
          <div className="manual-dpm-panel">
            <ManualDpmField
              value={farming.manualDpm}
              onValueChange={(value) => updateFarming({ manualDpm: value })}
            />
            <p className="hint">
              You can use <code>@dpm 1</code> in a mobbing area to find out the value.
            </p>
          </div>
        )}

        {isKpm && (
          <div className="manual-dpm-panel">
            <label className="field manual-dpm-field">
              <span>Kills per minute (KPM)</span>
              <span className="manual-dpm-input-row">
                <NumInput
                  aria-label="Kills per minute (KPM)"
                  value={farming.manualKpm ?? ''}
                  min={0}
                  step="any"
                  placeholder="e.g. 100"
                  onValueChange={(value) => updateFarming({ manualKpm: value })}
                />
              </span>
            </label>
            <p className="hint">
              Use <strong>Kuro Widget</strong> (<code>F9</code> to toggle on) →{' '}
              <strong>Progress</strong> → <strong>Start tracking</strong> to
              observe the stat.
            </p>
          </div>
        )}

        {isCalculate && (
          <>
            <h3 className="results-section-title">DPM by skill</h3>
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
                  <td colSpan={4}>Total DPM</td>
                  <td className="num">{formatNumber(dpm.totalDpm, 2)}</td>
                  <td className="num">{formatSharePercent(dpm.totalDpm, dpm.totalDpm)}</td>
                </tr>
              </tbody>
            </table>
            </div>
          </>
        )}

        {showOverkillEstimate ? (
          <div className="overkill-panel comparison-panel">
            <div className="overkill-header">
              <div className="overkill-title">
                <h3>Theoretical vs Overkill-adjusted</h3>
                <HelpHint text={overkillHintText} />
              </div>
              <span className="badge">
                {formatPercent(overkill.efficiency * 100)} efficiency
              </span>
            </div>
            <div className="overkill-efficiency-visual">
              <VisualMeter
                value={overkill.efficiency * 100}
                tone="green"
                label="Overkill-adjusted DPM efficiency"
              />
            </div>
            <div className="table-wrap">
              <table className="comparison-table">
                <thead>
                  <tr>
                    <th>Metric</th>
                    <th className="num">Theoretical</th>
                    <th className="num">Overkill-adjusted</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="comparison-primary-row">
                    <td>Total DPM</td>
                    <td className="num">{formatNumber(dpm.totalDpm, 0)}</td>
                    <td className="num">{formatNumber(overkill.adjustedDpm, 0)}</td>
                  </tr>
                  <tr>
                    <td>Kills / min (soft cap 999)</td>
                    <td className="num">{formatNumber(farm.kpm, 2)}</td>
                    <td className="num">{formatNumber(adjustedFarm.kpm, 2)}</td>
                  </tr>
                  <tr>
                    <td>Kills / hour</td>
                    <td className="num">{formatNumber(farm.killsPerHour, 0)}</td>
                    <td className="num">{formatNumber(adjustedFarm.killsPerHour, 0)}</td>
                  </tr>
                  <tr>
                    <td>EXP / hour</td>
                    <td className="num">{formatNumber(farm.expPerHour, 0)}</td>
                    <td className="num">{formatNumber(adjustedFarm.expPerHour, 0)}</td>
                  </tr>
                  <tr>
                    <td>PP / hour</td>
                    <td className="num">{formatNumber(farm.ppPerHour, 2)}</td>
                    <td className="num">{formatNumber(adjustedFarm.ppPerHour, 2)}</td>
                  </tr>
                  {farm.etcPerHour.map((drop, index) => (
                    <tr key={`compare-${drop.etcName}-${index}`}>
                      <td>
                        <span className="etc-drop-name">
                          <EtcIcon etcId={drop.etcId} name={drop.etcName} />
                          <span>
                            {drop.etcName} (drops / hour ·{' '}
                            {formatPercent(drop.dropRate * 100)} base
                            {isHyperSkillEtc(drop.etcName)
                              ? ` ${formatJobVariants(drop.jobVariants)}`
                              : ''}
                            )
                          </span>
                        </span>
                      </td>
                      <td className="num">{formatNumber(drop.perHour, 2)}</td>
                      <td className="num">
                        {formatNumber(adjustedFarm.etcPerHour[index]?.perHour ?? 0, 2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <>
            {theoreticalStatStack}
            {theoreticalEtcTable}
          </>
        )}

        <div className="target-panel">
          <div className="target-panel-heading">
            <h3>Target estimator</h3>
            <HelpHint
              text={`Uses ${targetRateBasis} rates from Farming Results above so target hours match the same farming estimate as the leveling projection. Overkill-adjusted rates account for wasted damage on the final cast against the selected mob.`}
            />
            <span className="badge">{targetRateBasis}</span>
          </div>
          <div className="form-grid three-columns">
            <label className="field">
              <span>Target metric</span>
              <select
                value={farming.targetMetric}
                onChange={(event) =>
                  updateFarming({ targetMetric: event.target.value as TargetMetric })
                }
              >
                <option value="exp">EXP</option>
                <option value="pp">PP</option>
                {drops.length > 0 && <option value="etc">ETC drop</option>}
              </select>
            </label>
            {farming.targetMetric === 'etc' && drops.length > 0 && (
              <label className="field">
                <span>ETC item</span>
                <div className="mob-select-control etc-select-control">
                  <EtcIcon
                    etcId={drops[safeDropIndex]?.etcId}
                    name={drops[safeDropIndex]?.etcName ?? ''}
                  />
                  <select
                    value={safeDropIndex}
                    onChange={(event) =>
                      updateFarming({ targetDropIndex: Number(event.target.value) })
                    }
                  >
                    {drops.map((drop, index) => (
                      <option key={`${drop.etcName}-${index}`} value={index}>
                        {drop.etcName}
                      </option>
                    ))}
                  </select>
                </div>
              </label>
            )}
            <label className="field">
              <span>Target amount</span>
              <NumInput
                value={farming.targetAmount}
                min={0}
                step="any"
                placeholder="e.g. 660000"
                onValueChange={(value) => updateFarming({ targetAmount: value })}
              />
            </label>
          </div>
          <div className="target-result">
            <span>Estimated time ({targetRateBasis})</span>
            <strong>{formatHours(targetHours)}</strong>
          </div>
        </div>
      </section>

      <LevelingEstimatorCard
        currentLevel={farming.levelingCurrentLevel}
        expPercent={farming.levelingExpPercent}
        durationHours={farming.levelingHours}
        expPerHour={levelingExpPerHour}
        expRateBasis={levelingExpBasis}
        onChange={(patch) => updateFarming(patch)}
      />

      {isCalculate && (
          <section className="card sim-card">
            <DpmDistributionCard
              label="Total DPM"
              rangeMin={range.min}
              rangeMax={range.max}
              skills={farming.skills}
              breakdown={multipliers}
              mode="farming"
              expectedDpm={dpm.totalDpm}
              critRate={character.critRate}
              critDamage={character.critDamage}
            />
          </section>
      )}
    </div>
  );
}
