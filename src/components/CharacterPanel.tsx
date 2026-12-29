import type { Dispatch, SetStateAction } from 'react';
import {
  CLASSES,
  STAT_LABELS,
  allowsPowerOffHandExclusions,
  getClassDef,
  getWeaponWithMultiplier,
} from '../data/classes';
import type { AppState, ClassKey, Num, StatKey } from '../domain/types';
import {
  calculateDamageRange,
  calculatePower,
  calculateWeaponAttackMultiplier,
  toNum,
} from '../domain/formula';
import { formatNumber } from '../format';
import { isCharacterSetupReady } from '../state';
import type { SiteMode } from '../siteMode';
import { HelpHint } from './HelpHint';
import { NumInput } from './NumInput';

interface CharacterPanelProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  mode?: SiteMode;
  onReset: () => void;
}

export function CharacterPanel({
  state,
  setState,
  mode = 'ironman',
  onReset,
}: CharacterPanelProps) {
  const isRegular = mode === 'regular';
  const { character } = state;
  const classDef = getClassDef(character.classKey);
  const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
  const showPowerExclusions = allowsPowerOffHandExclusions(
    character.classKey,
    weapon.id,
  );
  const weaponAttackMultiplier = calculateWeaponAttackMultiplier(character);
  const activeBuffNames = [
    character.hasCallOfTheWild
      ? 'Call of the Wild'
      : character.hasEchoOfHero
        ? 'Echo of Hero'
        : null,
    character.hasEmpressPrayer ? "Empress's Prayer" : null,
  ].filter((label): label is string => label !== null);
  const echoInactive = character.hasEchoOfHero && character.hasCallOfTheWild;
  const weaponAttackValue = toNum(character.weaponAttack);
  const masteryValue = toNum(character.masteryPercent);
  const mainStatValue = toNum(character.stats[classDef.mainStat]);
  const powerPrimaryValue = toNum(character.stats[classDef.powerPrimary]);
  const hasRangeInputs =
    mainStatValue > 0 && weaponAttackValue > 0 && masteryValue > 0;
  const hasPowerInputs = powerPrimaryValue > 0 && weaponAttackValue > 0;

  const range = calculateDamageRange(
    character.stats,
    classDef,
    weapon.multiplier,
    weaponAttackValue,
    masteryValue,
  );
  const excludedStatForPower = (stat: StatKey): number => {
    if (!showPowerExclusions) return 0;
    if (stat === 'str') return toNum(character.powerExStr);
    if (stat === 'dex') return toNum(character.powerExDex);
    if (stat === 'luk') return toNum(character.powerExLuk);
    return 0;
  };
  const excludedWeaponAttackRaw = showPowerExclusions
    ? toNum(character.powerExAttack)
    : 0;
  const excludedWeaponAttackBuffed =
    excludedWeaponAttackRaw * weaponAttackMultiplier;
  const power = calculatePower(
    character.stats,
    classDef,
    weaponAttackValue,
    excludedWeaponAttackBuffed,
    excludedStatForPower(classDef.powerPrimary),
    excludedStatForPower(classDef.powerSecondary),
  );

  const withSetupReadiness = (character: AppState['character']) => ({
    ...character,
    setupComplete:
      character.setupComplete || isCharacterSetupReady(character),
  });

  const updateCharacter = (patch: Partial<AppState['character']>) => {
    setState((prev) => {
      const character = withSetupReadiness({ ...prev.character, ...patch });
      return { ...prev, character };
    });
  };

  const updateStat = (key: StatKey, value: Num) => {
    setState((prev) => {
      const character = withSetupReadiness({
        ...prev.character,
        stats: { ...prev.character.stats, [key]: value },
      });
      return { ...prev, character };
    });
  };

  const handleClassChange = (classKey: ClassKey) => {
    const nextClass = getClassDef(classKey);
    updateCharacter({
      classKey,
      weaponId: nextClass.weapons[0].id,
    });
  };

  const statOrder: StatKey[] = ['str', 'dex', 'int', 'luk'];
  const usedStats = new Set<StatKey>([classDef.mainStat, ...classDef.secondaryStats]);
  const isStatBlocked = (statKey: StatKey) =>
    statKey === 'int' || !usedStats.has(statKey);
  const statRoleLabel = (statKey: StatKey) => {
    if (statKey === classDef.mainStat) return 'main';
    if (classDef.secondaryStats.includes(statKey)) return 'secondary';
    return 'not used';
  };
  const maxUsedStat = Math.max(
    1,
    ...statOrder
      .filter((statKey) => !isStatBlocked(statKey))
      .map((statKey) => toNum(character.stats[statKey])),
  );
  const estimateHint =
    'Estimated value: in-game display may differ slightly because of rounding/truncation differences in the formula.';

  return (
    <section className="card">
      <div className="card-header">
        <div className="card-title">
          <h2>Character</h2>
          <span className="badge">Essential stats</span>
          <HelpHint
            text={
              isRegular
                ? 'Magician is not included because its damage formula is customized/unknown. For Thieves, damage uses LUK main + STR/DEX secondary while Power uses LUK/DEX only. INT and stats not used by the selected class are locked for entry. Enter stats and Weapon attack as shown in the in-game character panel after all active buffs/multipliers. These are the essential stats for Range and SCS tools.'
                : 'Magician is not included because its damage formula is customized/unknown. For Thieves, damage uses LUK main + STR/DEX secondary while Power uses LUK/DEX only. INT and stats not used by the selected class are locked for entry. Enter stats and Weapon attack as shown in the in-game character panel after all active buffs/multipliers. These are the essential stats for Range, SCS tools, and Calculate DPM.'
            }
          />
        </div>
        <div className="result-header-actions">
          <button
            type="button"
            className="secondary-button character-reset-button"
            onClick={onReset}
          >
            Reset to default
          </button>
        </div>
      </div>

      <div className="form-grid two-columns">
        <label className="field">
          <span>Base class</span>
          <select
            value={character.classKey}
            onChange={(event) => handleClassChange(event.target.value as ClassKey)}
          >
            {CLASSES.map((item) => (
              <option key={item.key} value={item.key}>
                {item.name}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Weapon</span>
          <select
            value={weapon.id}
            onChange={(event) => updateCharacter({ weaponId: event.target.value })}
          >
            {classDef.weapons.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name} (×{item.multiplier})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="character-columns">
        <div className="character-column">
          {statOrder.map((statKey) => {
            const blocked = isStatBlocked(statKey);
            return (
              <label className="field" key={statKey}>
                <span>
                  {STAT_LABELS[statKey]} ({statRoleLabel(statKey)})
                </span>
                <NumInput
                  value={character.stats[statKey]}
                  min={0}
                  step="any"
                  placeholder={blocked ? 'Not used' : '0'}
                  disabled={blocked}
                  title={blocked ? 'Blocked for this class' : undefined}
                  onValueChange={(value) => updateStat(statKey, value)}
                />
              </label>
            );
          })}
        </div>

        <div className="character-column">
          <label className="field">
            <span>Weapon attack</span>
            <NumInput
              value={character.weaponAttack}
              min={0}
              step="any"
              placeholder="0"
              onValueChange={(value) => updateCharacter({ weaponAttack: value })}
            />
          </label>

          <div className="field watk-buff-field">
            <span className="field-label">
              Weapon attack buffs
              <HelpHint
                text={
                  isRegular
                    ? 'Select active multiplicative Watt buffs. Your Weapon attack input above should already be the final in-game panel value after buffs, so these checkboxes do not change Range directly. They set the multiplier used to convert raw/pre-buff off-hand weapon attack entered in Power exclusions and to scale SCS attack gains. Echo of Hero (+4%, all jobs), Call of the Wild (+10%, Wild Hunter), and Empress\'s Prayer (+4%, Dawn Warrior). Echo of Hero and Call of the Wild share one slot, so if both are selected only Call of the Wild applies. Empress\'s Prayer stacks multiplicatively with the active slot buff. Default selection: Call of the Wild × Empress\'s Prayer = 1.144; uncheck buffs your party does not provide.'
                    : 'Select active multiplicative Watt buffs. Your Weapon attack input above should already be the final in-game panel value after buffs, so these checkboxes do not change Range directly. They set the multiplier used to convert raw/pre-buff off-hand weapon attack entered in Power exclusions and to scale SCS attack gains. Echo of Hero (+4%, all jobs), Call of the Wild (+10%, Wild Hunter and Ironman), and Empress\'s Prayer (+4%, Dawn Warrior and Ironman). Echo of Hero and Call of the Wild share one slot, so if both are selected only Call of the Wild applies. Empress\'s Prayer stacks multiplicatively with the active slot buff. Ironman default: Call of the Wild × Empress\'s Prayer = 1.144.'
                }
              />
            </span>
            <div className="watk-buff-options">
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={character.hasEchoOfHero}
                  onChange={(event) =>
                    updateCharacter({ hasEchoOfHero: event.target.checked })
                  }
                />
                <span>Echo of Hero (+4%, all jobs)</span>
              </label>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={character.hasCallOfTheWild}
                  onChange={(event) =>
                    updateCharacter({ hasCallOfTheWild: event.target.checked })
                  }
                />
                <span>Call of the Wild (+10%, Wild Hunter &amp; Ironman)</span>
              </label>
              <label className="checkbox-label">
                <input
                  type="checkbox"
                  checked={character.hasEmpressPrayer}
                  onChange={(event) =>
                    updateCharacter({ hasEmpressPrayer: event.target.checked })
                  }
                />
                <span>Empress&apos;s Prayer (+4%, Dawn Warrior &amp; Ironman)</span>
              </label>
            </div>
            <small className="field-note">
              Final panel Watt already includes buffs · multiplier ×
              {formatNumber(weaponAttackMultiplier, 3)}
              {activeBuffNames.length > 0
                ? ` (${activeBuffNames.join(' + ')})`
                : ' (no buffs selected)'}{' '}
              is used for raw off-hand Watt exclusions and SCS gains.
              {echoInactive
                ? ' Echo of Hero shares a slot with Call of the Wild and is inactive while both are checked.'
                : ''}
            </small>
          </div>

          <label className="field">
            <span className="field-label">
              Mastery %
              <HelpHint text="Enter the mastery % shown in game. Effective mastery (×0.9) is applied automatically." />
            </span>
            <NumInput
              value={character.masteryPercent}
              min={0}
              max={100}
              step="any"
              placeholder="e.g. 50"
              aria-label="Mastery %"
              onValueChange={(value) => updateCharacter({ masteryPercent: value })}
            />
          </label>

          <label className="field">
            <span>Crit rate %</span>
            <NumInput
              value={character.critRate}
              min={0}
              max={100}
              step="any"
              placeholder="e.g. 95"
              onValueChange={(value) => updateCharacter({ critRate: value })}
            />
          </label>

          <label className="field">
            <span>Crit damage %</span>
            <NumInput
              value={character.critDamage}
              min={0}
              step="any"
              placeholder="e.g. 85"
              onValueChange={(value) => updateCharacter({ critDamage: value })}
            />
          </label>
        </div>

        <div className="character-column character-summary">
          <div className="summary-row">
            <span className="summary-label">
              Range (estimated)
              <HelpHint text={estimateHint} />
            </span>
            <strong>
              {hasRangeInputs
                ? `${formatNumber(range.min, 0)} - ${formatNumber(range.max, 0)}`
                : '—'}
            </strong>
            {!hasRangeInputs && (
              <small className="summary-hint">
                Enter main stat, Weapon attack, and Mastery % to estimate Range.
              </small>
            )}
          </div>
          <div className="summary-row">
            <span className="summary-label">
              Power (estimated)
              <HelpHint text={estimateHint} />
            </span>
            <strong>{hasPowerInputs ? formatNumber(power, 0) : '—'}</strong>
            {!hasPowerInputs && (
              <small className="summary-hint">
                Enter main stat and Weapon attack to estimate Power.
              </small>
            )}
          </div>
          <div className="char-stat-bars" aria-label="Used stat distribution">
            {statOrder
              .filter((statKey) => !isStatBlocked(statKey))
              .map((statKey) => {
                const value = toNum(character.stats[statKey]);
                const width =
                  value > 0 ? Math.max(3, (value / maxUsedStat) * 100) : 0;
                return (
                  <div className="char-stat-bar-row" key={statKey}>
                    <span>{STAT_LABELS[statKey]}</span>
                    <div className="char-stat-bar-track">
                      <div
                        className={`char-stat-bar-fill char-stat-${statKey}`}
                        style={{ width: `${width}%` }}
                      />
                    </div>
                    <strong>{formatNumber(value, 0)}</strong>
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {showPowerExclusions && (
        <div className="power-exclusions">
          <div className="power-exclusions-title">
            <span className="field-label">
              Power calculation: off-hand &amp; its set bonus exclusions (optional, Power display only)
              <HelpHint text="Off-hand Shields and Kataras are excluded from the Power display only, including the stat and weapon attack from that off-hand item's own set bonus. Do not include set bonuses from other equipment. Shown for Thief with Dagger (Thief), and Warrior with a 1H weapon or Dagger (non-Thief). Enter the combined excluded stat values if your input stats include them. Enter excluded weapon attack as the raw/pre-buff off-hand value; active Watt buffs multiply it before subtracting it from your final panel Weapon attack. Only the stat pair used in your class's Power formula affects the result." />
            </span>
          </div>
          <div className="form-grid four-columns">
            <label className="field">
              <span>Excluded STR</span>
              <NumInput
                value={character.powerExStr}
                min={0}
                step="any"
                placeholder="0"
                onValueChange={(value) => updateCharacter({ powerExStr: value })}
              />
            </label>
            <label className="field">
              <span>Excluded DEX</span>
              <NumInput
                value={character.powerExDex}
                min={0}
                step="any"
                placeholder="0"
                onValueChange={(value) => updateCharacter({ powerExDex: value })}
              />
            </label>
            <label className="field">
              <span>Excluded LUK</span>
              <NumInput
                value={character.powerExLuk}
                min={0}
                step="any"
                placeholder="0"
                onValueChange={(value) => updateCharacter({ powerExLuk: value })}
              />
            </label>
            <label className="field">
              <span>Excluded weapon attack (pre-buff)</span>
              <NumInput
                value={character.powerExAttack}
                min={0}
                step="any"
                placeholder="0"
                onValueChange={(value) => updateCharacter({ powerExAttack: value })}
              />
            </label>
          </div>
          <p className="power-exclusions-note">
            Excluded Watt is entered pre-buff: {formatNumber(excludedWeaponAttackRaw, 2)} ×{' '}
            {formatNumber(weaponAttackMultiplier, 3)} ={' '}
            {formatNumber(excludedWeaponAttackBuffed, 2)} subtracted from your final panel
            Weapon attack for Power only.
          </p>
        </div>
      )}
    </section>
  );
}
