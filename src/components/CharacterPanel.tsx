import type { Dispatch, SetStateAction } from 'react';
import {
  CLASSES,
  STAT_LABELS,
  allowsPowerOffHandExclusions,
  getClassDef,
  getWeaponWithMultiplier,
} from '../data/classes';
import {
  getCharacterJobOptions,
  normalizeCharacterJobId,
} from '../domain/characterJobs';
import type { AppState, ClassKey, Num, StatKey } from '../domain/types';
import {
  calculateCharacterWeaponAttackMultiplier,
  calculateDamageRange,
  calculateMagicianSpellPower,
  calculatePower,
  getCharacterAttackBuffs,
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
  const isMagician = classDef.key === 'magician';
  const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
  const showPowerExclusions = allowsPowerOffHandExclusions(
    character.classKey,
    weapon.id,
  );
  const weaponAttackMultiplier = calculateCharacterWeaponAttackMultiplier(
    mode,
    character,
  );
  const attackBuffs = getCharacterAttackBuffs(mode, character);
  const visibleBuffList = isRegular
    ? attackBuffs.filter(
        (buff) =>
          buff.id !== 'call-of-the-wild' && buff.id !== 'empress-prayer',
      )
    : attackBuffs;
  const jobOptions = getCharacterJobOptions(character.classKey);
  const selectedJobLabel =
    jobOptions.find((option) => option.id === character.jobId)?.label ?? 'this job';
  const weaponAttackValue = toNum(character.weaponAttack);
  const magicAttackValue = toNum(character.magicAttack);
  const attackInputValue = isMagician
    ? character.magicAttack
    : character.weaponAttack;
  const weaponAttackLabel = isMagician ? 'Magic attack (Matt)' : 'Weapon attack';
  const attackStatUnit = isMagician ? 'Matt' : 'Watt';
  const masteryValue = toNum(character.masteryPercent);
  const mainStatValue = toNum(character.stats[classDef.mainStat]);
  const powerPrimaryValue = toNum(character.stats[classDef.powerPrimary]);
  const hasRangeInputs =
    mainStatValue > 0 && weaponAttackValue > 0 && masteryValue > 0;
  const hasSpellPowerInputs =
    character.stats.int !== '' && character.magicAttack !== '';
  const hasPowerInputs = powerPrimaryValue > 0 && weaponAttackValue > 0;
  const spellPower = isMagician
    ? calculateMagicianSpellPower(mainStatValue, magicAttackValue)
    : 0;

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
    if (classKey === character.classKey) return;
    setState((prev) => {
      const previous = prev.character;
      const classSelections = {
        ...previous.classSelections,
        [previous.classKey]: {
          jobId: previous.jobId,
          weaponId: previous.weaponId,
        },
      };
      const nextClass = getClassDef(classKey);
      const savedSelection = classSelections[classKey];
      const weaponId =
        savedSelection &&
        nextClass.weapons.some((item) => item.id === savedSelection.weaponId)
          ? savedSelection.weaponId
          : nextClass.weapons[0].id;
      const jobId = normalizeCharacterJobId(
        classKey,
        savedSelection?.jobId,
        weaponId,
      );
      return {
        ...prev,
        character: withSetupReadiness({
          ...previous,
          classKey,
          weaponId,
          jobId,
          classSelections,
        }),
      };
    });
  };

  const statOrder: StatKey[] = ['str', 'dex', 'int', 'luk'];
  const visibleStatKeys: StatKey[] = isMagician ? ['int'] : statOrder;
  const usedStats = new Set<StatKey>([classDef.mainStat, ...classDef.secondaryStats]);
  const isStatBlocked = (statKey: StatKey) =>
    !isMagician && (statKey === 'int' || !usedStats.has(statKey));
  const statRoleLabel = (statKey: StatKey) => {
    if (statKey === classDef.mainStat) return 'main';
    if (classDef.secondaryStats.includes(statKey)) return 'secondary';
    return 'not used';
  };
  const maxUsedStat = Math.max(
    1,
    ...visibleStatKeys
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
              isMagician
                ? isRegular
                  ? 'Magician uses INT and Magic attack (Matt) to calculate static Spell Power instead of physical Range. Enter the final in-game panel values after buffs; LUK is not used. Regular party buff checkboxes affect the pre-buff Matt multiplier in the Quick Spell Power Calculator.'
                  : 'Magician uses INT and Magic attack (Matt) to calculate static Spell Power instead of physical Range. Enter the final in-game panel values after buffs; LUK is not used. Ironman Call of the Wild and Empress\'s Prayer are applied automatically to pre-buff Matt increases in the Quick Spell Power Calculator.'
                : isRegular
                  ? 'For Thieves, damage uses LUK main + STR/DEX secondary while Power uses LUK/DEX only. INT and stats not used by the selected class are locked for entry. Enter stats and Weapon attack as shown in the in-game character panel after all active buffs/multipliers. These are the essential stats for Range and SCS tools.'
                  : 'For Thieves, damage uses LUK main + STR/DEX secondary while Power uses LUK/DEX only. INT and stats not used by the selected class are locked for entry. Enter stats and Weapon attack as shown in the in-game character panel after all active buffs/multipliers. These are the essential stats for Range, SCS tools, and Calculate DPM.'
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

      <div className="form-grid three-columns">
        <label className="field">
          <span>Base class</span>
          <select
            aria-label="Base class"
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
          <span>Job</span>
          <select
            aria-label="Job"
            value={character.jobId}
            onChange={(event) => updateCharacter({ jobId: event.target.value })}
          >
            {jobOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <label className="field">
          <span>Weapon</span>
          <select
            aria-label="Weapon"
            value={weapon.id}
            onChange={(event) => updateCharacter({ weaponId: event.target.value })}
          >
            {classDef.weapons.map((item) => (
              <option key={item.id} value={item.id}>
                {isMagician ? item.name : `${item.name} (×${item.multiplier})`}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="character-columns">
        <div className="character-column">
          {visibleStatKeys.map((statKey) => {
            const blocked = isStatBlocked(statKey);
            return (
              <label
                className={`field character-stat-field${
                  blocked ? ' is-unused' : ' is-used'
                }`}
                key={statKey}
              >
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
            <span>{weaponAttackLabel}</span>
            <NumInput
              value={attackInputValue}
              min={0}
              step="any"
              placeholder="0"
              onValueChange={(value) =>
                updateCharacter(
                  isMagician
                    ? { magicAttack: value }
                    : { weaponAttack: value },
                )
              }
            />
          </label>

          <div className="field watk-buff-field">
            <span className="field-label">
              {isMagician ? 'Magic attack buffs' : 'Weapon attack buffs'}
              <HelpHint
                text={
                  isMagician
                    ? isRegular
                      ? 'Magic attack buffs combine automatic individual job buffs with party/personal options and apply to pre-buff Matt increases in the Quick Spell Power Calculator and SCS tools. Individual job buffs apply in both modes: Blaze Wizard Final Flame Elemental (+3% Magic ATT passive) and Battle Mage Dark Aura (+7% Magic ATT passive); other Magician jobs have none (max-level values from KuroDB). The flat +40 / active +10 from those skills are not added separately because the Matt input above is the final in-game panel value. Echo of Hero (+4%) applies automatically unless Call of the Wild is checked; Call of the Wild (+10% party buff) overrides Echo of Hero, while Empress\'s Prayer (+4% party buff) stacks separately. Tick Call of the Wild / Empress\'s Prayer only if your party provides them.'
                      : 'Magic attack buffs are set automatically in Ironman mode: the character\'s individual job Magic ATT buff when applicable (Blaze Wizard Final Flame Elemental +3%, Battle Mage Dark Aura +7%) plus Call of the Wild (+10%) and Empress\'s Prayer (+4%), always on from @buffme (×1.144 multiplied by the job buff when present). Echo of Hero is overwritten by Call of the Wild. Your Magic attack input above should already be the final in-game panel Matt after buffs; these buffs multiply pre-buff Matt increases in the Quick Spell Power Calculator and SCS tools.'
                    : isRegular
                      ? 'Weapon attack buffs combine automatic individual job buffs with mode/personal/party buffs. Individual job buffs apply in both modes: Bowmaster Marksmanship (+25% Weapon ATT passive), Corsair Jolly Roger (+20% Weapon ATT buff), Buccaneer Crossbones (+15% Weapon ATT passive); other jobs have none (max-level values confirmed by kurobot). In Regular mode, Echo of Hero (+4%) is a personal buff everyone has and applies automatically unless Call of the Wild is checked; Call of the Wild (+10% party buff) has higher priority and overrides Echo of Hero, while Empress\'s Prayer (+4% party buff) stacks separately. Tick Call of the Wild / Empress\'s Prayer only if your party provides them. Your Weapon attack input above should already be the final in-game panel value after buffs, so these buffs do not change Range directly; they set the multiplier used to convert raw/pre-buff off-hand weapon attack entered in Power exclusions and to scale SCS attack gains.'
                      : 'Weapon attack buffs are set automatically in Ironman mode: the character\'s individual job attack buff when applicable (Bowmaster Marksmanship +25%, Corsair Jolly Roger +20%, Buccaneer Crossbones +15%) plus Call of the Wild (+10%) and Empress\'s Prayer (+4%), which are always on from @buffme. Echo of Hero is overwritten by Call of the Wild. Your Weapon attack input above should already be the final in-game panel value after buffs, so these buffs do not change Range directly; they set the multiplier used to convert raw/pre-buff off-hand weapon attack entered in Power exclusions and to scale SCS attack gains.'
                }
              />
            </span>
            {isRegular && (
              <div className="watk-buff-options">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={character.hasCallOfTheWild}
                    onChange={(event) =>
                      updateCharacter({
                        hasCallOfTheWild: event.target.checked,
                      })
                    }
                  />
                  <span>
                    Call of the Wild (+10% {attackStatUnit}, party buff — overrides
                    Echo of Hero)
                  </span>
                </label>
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={character.hasEmpressPrayer}
                    onChange={(event) =>
                      updateCharacter({
                        hasEmpressPrayer: event.target.checked,
                      })
                    }
                  />
                  <span>
                    Empress&apos;s Prayer (+4% {attackStatUnit}, party buff)
                  </span>
                </label>
              </div>
            )}
            {(!isRegular || visibleBuffList.length > 0) && (
              <ul
                className="watk-buff-list"
                aria-label={
                  isMagician
                    ? 'Active magic attack buffs'
                    : 'Active weapon attack buffs'
                }
              >
                {visibleBuffList.length > 0 ? (
                  visibleBuffList.map((buff) => (
                    <li className="watk-buff-item" key={buff.id}>
                      <span className="watk-buff-item-name">{buff.label}</span>
                      <strong>
                        +{formatNumber(buff.percent, 0)}% {attackStatUnit}
                      </strong>
                      <small>{buff.source}</small>
                    </li>
                  ))
                ) : (
                  <li className="watk-buff-item is-empty">
                    <span>
                      No job or personal attack buffs for {selectedJobLabel}
                    </span>
                  </li>
                )}
              </ul>
            )}
            {isRegular && character.hasCallOfTheWild && (
              <p className="hint watk-buff-note">
                Echo of Hero (+4%) is overridden by Call of the Wild.
              </p>
            )}
            {isRegular && !character.hasCallOfTheWild && (
              <p className="hint watk-buff-note">
                Echo of Hero (+4% {attackStatUnit}) applies automatically while Call
                of the Wild is off.
              </p>
            )}
            <small className="field-note">
              {isMagician ? (
                <>
                  Final panel Matt already includes buffs · automatic multiplier ×
                  {formatNumber(weaponAttackMultiplier, 3)} · applied to pre-buff
                  Matt increases in the Quick Spell Power Calculator.
                </>
              ) : (
                <>
                  Final panel Watt already includes buffs · automatic multiplier ×
                  {formatNumber(weaponAttackMultiplier, 3)} · used for raw off-hand
                  Watt exclusions and SCS gains.
                </>
              )}
            </small>
          </div>

          {!isMagician && (
            <>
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
                  onValueChange={(value) =>
                    updateCharacter({ masteryPercent: value })
                  }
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
                  onValueChange={(value) =>
                    updateCharacter({ critRate: value })
                  }
                />
              </label>

              <label className="field">
                <span>Crit damage %</span>
                <NumInput
                  value={character.critDamage}
                  min={0}
                  step="any"
                  placeholder="e.g. 85"
                  onValueChange={(value) =>
                    updateCharacter({ critDamage: value })
                  }
                />
              </label>
            </>
          )}
        </div>

        <div className="character-column character-summary">
          {isMagician ? (
            <div className="summary-row">
              <span className="summary-label">
                Spell power
                <HelpHint text="KuroMS Magician Spell Power S = Total INT + 5 × Matt + max(0, Total INT − 10,000). Uses the final panel INT and Magic attack values entered above; no weapon multiplier, LUK, Mastery, or Crit is used." />
              </span>
              <strong>
                {hasSpellPowerInputs ? formatNumber(spellPower, 0) : '—'}
              </strong>
              {!hasSpellPowerInputs && (
                <small className="summary-hint">
                  Enter INT and Magic attack to calculate Spell Power.
                </small>
              )}
            </div>
          ) : (
            <>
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
            </>
          )}
          <div className="char-stat-bars" aria-label="Used stat distribution">
            {visibleStatKeys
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
