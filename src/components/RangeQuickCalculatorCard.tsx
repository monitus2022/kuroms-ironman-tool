import type { Dispatch, SetStateAction } from 'react';
import { STAT_LABELS, getClassDef, getWeaponWithMultiplier } from '../data/classes';
import {
  calculateCharacterWeaponAttackMultiplier,
  calculateDamageRange,
  toNum,
} from '../domain/formula';
import type { AppState } from '../domain/types';
import { formatNumber } from '../format';
import type { SiteMode } from '../siteMode';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';

interface RangeQuickCalculatorCardProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  mode?: SiteMode;
}

export function RangeQuickCalculatorCard({
  state,
  setState,
  mode = 'ironman',
}: RangeQuickCalculatorCardProps) {
  const { character } = state;
  const classDef = getClassDef(character.classKey);
  const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
  const mainStatLabel = STAT_LABELS[classDef.mainStat];
  const mainStatValue = toNum(character.stats[classDef.mainStat]);
  const weaponAttackValue = toNum(character.weaponAttack);
  const masteryValue = toNum(character.masteryPercent);
  const hasRangeInputs =
    mainStatValue > 0 && weaponAttackValue > 0 && masteryValue > 0;
  const watkMultiplier = calculateCharacterWeaponAttackMultiplier(
    mode,
    character.jobId,
  );

  const addAttribute = toNum(character.quickAddAttribute);
  const addWatt = toNum(character.quickAddWatt);
  const panelWattAdded = addWatt * watkMultiplier;

  const currentRange = calculateDamageRange(
    character.stats,
    classDef,
    weapon.multiplier,
    weaponAttackValue,
    masteryValue,
  );
  const nextStats = {
    ...character.stats,
    [classDef.mainStat]: mainStatValue + addAttribute,
  };
  const newRange = calculateDamageRange(
    nextStats,
    classDef,
    weapon.multiplier,
    weaponAttackValue + panelWattAdded,
    masteryValue,
  );
  const averageGain = newRange.avg - currentRange.avg;
  const averageGainPercent =
    currentRange.avg > 0 ? (averageGain / currentRange.avg) * 100 : 0;

  const updateCharacter = (patch: Partial<AppState['character']>) => {
    setState((prev) => ({
      ...prev,
      character: { ...prev.character, ...patch },
    }));
  };

  return (
    <section className="card range-quick-calculator-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Quick Range Calculator</h2>
          <HelpHint text={`Optional what-if tool; not required for DPM or SCS planning. Tests an increase on top of your saved character. Attribute increase adds directly to ${mainStatLabel}. Watt increase is treated as pre-buff gear/SCS Watt and is multiplied by your active Watt buff multiplier before adding to final-panel Weapon attack. For a single SCS roll, Roll Checker in SCS Optimizer also checks it against your current Finish gear / Min-Max chase policy.`} />
        </div>
        <span className="badge">Optional what-if</span>
      </div>

      <div className="form-grid two-columns range-quick-controls">
        <label className="field">
          <span>{mainStatLabel} increase</span>
          <NumInput
            value={character.quickAddAttribute}
            min={0}
            step="any"
            placeholder="e.g. 20"
            onValueChange={(value) =>
              updateCharacter({ quickAddAttribute: value })
            }
          />
        </label>
        <label className="field">
          <span>Watt increase (pre-buff)</span>
          <NumInput
            value={character.quickAddWatt}
            min={0}
            step="any"
            placeholder="e.g. 9"
            onValueChange={(value) => updateCharacter({ quickAddWatt: value })}
          />
        </label>
      </div>

      <p className="hint range-quick-note">
        Active Watt buff multiplier ×{formatNumber(watkMultiplier, 3)}
        {addWatt > 0
          ? ` converts +${formatNumber(addWatt, 2)} Watt into +${formatNumber(
              panelWattAdded,
              2,
            )} panel Watt.`
          : ' will be applied to any Watt increase you enter.'}
      </p>

      {!hasRangeInputs ? (
        <p className="sim-placeholder">
          Enter main stat, Weapon attack, and Mastery % in Character above to use
          this calculator.
        </p>
      ) : (
        <div className="result-grid range-quick-stats">
          <div className="stat-box">
            <span>Current range</span>
            <strong>
              {formatNumber(currentRange.min, 0)} –{' '}
              {formatNumber(currentRange.max, 0)}
            </strong>
            <small className="stat-sub">
              Avg {formatNumber(currentRange.avg, 0)}
            </small>
          </div>
          <div className="stat-box accent">
            <span>New range</span>
            <strong>
              {formatNumber(newRange.min, 0)} – {formatNumber(newRange.max, 0)}
            </strong>
            <small className="stat-sub">
              Avg {formatNumber(newRange.avg, 0)}
            </small>
          </div>
          <div className="stat-box">
            <span>Average range gain</span>
            <strong>
              {averageGain >= 0 ? '+' : ''}
              {formatNumber(averageGain, 0)} (
              {averageGain >= 0 ? '+' : ''}
              {formatNumber(averageGainPercent, 2)}%)
            </strong>
            <small className="stat-sub">
              Compared with current saved stats
            </small>
          </div>
          <div className="stat-box">
            <span>Applied increase</span>
            <strong>
              +{formatNumber(addAttribute, 0)} {mainStatLabel} · +
              {formatNumber(addWatt, 2)} Watt
            </strong>
            <small className="stat-sub">
              Watt becomes +{formatNumber(panelWattAdded, 2)} panel Weapon attack
            </small>
          </div>
        </div>
      )}
    </section>
  );
}
