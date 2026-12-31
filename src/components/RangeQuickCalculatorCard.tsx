import type { Dispatch, SetStateAction } from 'react';
import { STAT_LABELS, getClassDef, getWeaponWithMultiplier } from '../data/classes';
import {
  calculateCharacterWeaponAttackMultiplier,
  calculateDamageRange,
  calculateMagicianSpellPower,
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
  const isMagician = classDef.key === 'magician';
  const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
  const mainStatLabel = STAT_LABELS[classDef.mainStat];
  const mainStatValue = toNum(character.stats[classDef.mainStat]);
  const weaponAttackValue = toNum(character.weaponAttack);
  const magicAttackValue = toNum(character.magicAttack);
  const masteryValue = toNum(character.masteryPercent);
  const hasInputs = isMagician
    ? character.stats.int !== '' && character.magicAttack !== ''
    : mainStatValue > 0 && weaponAttackValue > 0 && masteryValue > 0;
  const watkMultiplier = calculateCharacterWeaponAttackMultiplier(
    mode,
    character,
  );

  const addAttribute = toNum(
    isMagician ? character.quickAddInt : character.quickAddAttribute,
  );
  const addWatt = toNum(
    isMagician ? character.quickAddMagicAttack : character.quickAddWatt,
  );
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
  const currentSpellPower = isMagician
    ? calculateMagicianSpellPower(mainStatValue, magicAttackValue)
    : 0;
  const newSpellPower = isMagician
    ? calculateMagicianSpellPower(
        mainStatValue + addAttribute,
        magicAttackValue + panelWattAdded,
      )
    : 0;
  const currentValue = isMagician ? currentSpellPower : currentRange.avg;
  const nextValue = isMagician ? newSpellPower : newRange.avg;
  const averageGain = nextValue - currentValue;
  const averageGainPercent =
    currentValue > 0 ? (averageGain / currentValue) * 100 : 0;

  const updateCharacter = (patch: Partial<AppState['character']>) => {
    setState((prev) => ({
      ...prev,
      character: { ...prev.character, ...patch },
    }));
  };

  const secondStatLabel = isMagician ? 'Matt' : 'Watt';

  return (
    <section className="card range-quick-calculator-card">
      <div className="card-header">
        <div className="card-title">
          <h2>
            {isMagician ? 'Quick Spell Power Calculator' : 'Quick Range Calculator'}
          </h2>
          <HelpHint
            text={
              isMagician
                ? `Optional what-if tool for your saved Magician. ${mainStatLabel} increase adds directly to Total INT. Matt increase is treated as pre-buff gear Matt and is multiplied by your active Matt buff multiplier before adding to final-panel Matt. Spell Power uses S = Total INT + 5 × Matt + max(0, Total INT − 10,000), so gains update automatically across the 10,000 INT breakpoint.`
                : `Optional what-if tool; not required for DPM or SCS planning. Tests an increase on top of your saved character. Attribute increase adds directly to ${mainStatLabel}. Watt increase is treated as pre-buff gear/SCS Watt and is multiplied by your active Watt buff multiplier before adding to final-panel Weapon attack. For a single SCS roll, Roll Checker in SCS Optimizer also checks it against your current Finish gear / Min-Max chase policy.`
            }
          />
        </div>
        <span className="badge">Optional what-if</span>
      </div>

      <div className="form-grid two-columns range-quick-controls">
        <label className="field">
          <span>{mainStatLabel} increase</span>
          <NumInput
            value={
              isMagician ? character.quickAddInt : character.quickAddAttribute
            }
            min={0}
            step="any"
            placeholder="e.g. 20"
            onValueChange={(value) =>
              updateCharacter(
                isMagician
                  ? { quickAddInt: value }
                  : { quickAddAttribute: value },
              )
            }
          />
        </label>
        <label className="field">
          <span>{secondStatLabel} increase (pre-buff)</span>
          <NumInput
            value={
              isMagician
                ? character.quickAddMagicAttack
                : character.quickAddWatt
            }
            min={0}
            step="any"
            placeholder="e.g. 9"
            onValueChange={(value) =>
              updateCharacter(
                isMagician
                  ? { quickAddMagicAttack: value }
                  : { quickAddWatt: value },
              )
            }
          />
        </label>
      </div>

      <p className="hint range-quick-note">
        Active {secondStatLabel} buff multiplier ×
        {formatNumber(watkMultiplier, 3)}
        {addWatt > 0
          ? ` converts +${formatNumber(addWatt, 2)} ${secondStatLabel} into +${formatNumber(
              panelWattAdded,
              2,
            )} panel ${secondStatLabel}.`
          : ` will be applied to any ${secondStatLabel} increase you enter.`}
      </p>

      {!hasInputs ? (
        <p className="sim-placeholder">
          {isMagician
            ? 'Enter INT and Magic attack (Matt) in Character above to use this calculator.'
            : 'Enter main stat, Weapon attack, and Mastery % in Character above to use this calculator.'}
        </p>
      ) : (
        <div className="result-grid range-quick-stats">
          <div className="stat-box">
            <span>{isMagician ? 'Current spell power' : 'Current range'}</span>
            {isMagician ? (
              <strong>{formatNumber(currentSpellPower, 0)}</strong>
            ) : (
              <>
                <strong>
                  {formatNumber(currentRange.min, 0)} –{' '}
                  {formatNumber(currentRange.max, 0)}
                </strong>
                <small className="stat-sub">
                  Avg {formatNumber(currentRange.avg, 0)}
                </small>
              </>
            )}
          </div>
          <div className="stat-box accent">
            <span>{isMagician ? 'New spell power' : 'New range'}</span>
            {isMagician ? (
              <strong>{formatNumber(newSpellPower, 0)}</strong>
            ) : (
              <>
                <strong>
                  {formatNumber(newRange.min, 0)} –{' '}
                  {formatNumber(newRange.max, 0)}
                </strong>
                <small className="stat-sub">
                  Avg {formatNumber(newRange.avg, 0)}
                </small>
              </>
            )}
          </div>
          <div className="stat-box">
            <span>
              {isMagician ? 'Spell power gain' : 'Average range gain'}
            </span>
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
              {formatNumber(addWatt, 2)} {secondStatLabel}
            </strong>
            <small className="stat-sub">
              {isMagician
                ? `Adds ${formatNumber(panelWattAdded, 2)} panel Matt`
                : `Watt becomes +${formatNumber(panelWattAdded, 2)} panel Weapon attack`}
            </small>
          </div>
        </div>
      )}
    </section>
  );
}
