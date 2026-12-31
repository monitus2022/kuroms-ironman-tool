import type { Dispatch, FormEvent, SetStateAction } from 'react';
import {
  CLASSES,
  STAT_LABELS,
  getClassDef,
  getWeaponWithMultiplier,
} from '../data/classes';
import type { AppState, ClassKey, Num, StatKey } from '../domain/types';
import { isCharacterSetupReady } from '../state';
import {
  getCharacterJobOptions,
  getDefaultCharacterJobId,
} from '../domain/characterJobs';
import { NumInput } from './NumInput';

interface CharacterOnboardingCardProps {
  state: AppState;
  setState: Dispatch<SetStateAction<AppState>>;
  badgeLabel: string;
}

export function CharacterOnboardingCard({
  state,
  setState,
  badgeLabel,
}: CharacterOnboardingCardProps) {
  const { character } = state;
  const classDef = getClassDef(character.classKey);
  const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
  const isReady = isCharacterSetupReady(character);

  const updateCharacter = (patch: Partial<AppState['character']>) => {
    setState((prev) => ({ ...prev, character: { ...prev.character, ...patch } }));
  };

  const updateStat = (key: StatKey, value: Num) => {
    setState((prev) => ({
      ...prev,
      character: {
        ...prev.character,
        stats: { ...prev.character.stats, [key]: value },
      },
    }));
  };

  const handleClassChange = (classKey: ClassKey) => {
    const nextClass = getClassDef(classKey);
    const weaponId = nextClass.weapons[0].id;
    updateCharacter({
      classKey,
      weaponId,
      jobId: getDefaultCharacterJobId(classKey, weaponId),
    });
  };
  const jobOptions = getCharacterJobOptions(character.classKey);

  const statOrder: StatKey[] = ['str', 'dex', 'int', 'luk'];
  const usedStats = new Set<StatKey>([classDef.mainStat, ...classDef.secondaryStats]);
  const visibleStats = statOrder.filter(
    (statKey) => statKey !== 'int' && usedStats.has(statKey),
  );
  const statRoleLabel = (statKey: StatKey) => {
    if (statKey === classDef.mainStat) return 'main';
    if (classDef.secondaryStats.includes(statKey)) return 'secondary';
    return 'not used';
  };
  const statPlaceholder = (statKey: StatKey) =>
    statKey === classDef.mainStat ? 'e.g. 2500' : 'e.g. 400';

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!isReady) return;
    setState((prev) => ({
      ...prev,
      character: { ...prev.character, setupComplete: true },
    }));
  };

  return (
    <section className="card character-onboarding-card">
      <div className="card-header">
        <div className="card-title">
          <h2>Set up your character first</h2>
        </div>
        <span className="badge">{badgeLabel}</span>
      </div>
      <p className="character-onboarding-intro">
        Enter your final in-game panel values once. After saving, you can still edit
        everything in <strong>My Character</strong>.
      </p>

      <form onSubmit={handleSubmit}>
        <div className="form-grid four-columns character-onboarding-fields">
          <label className="field">
            <span>Base class</span>
            <select
              aria-label="Base class"
              value={character.classKey}
              onChange={(event) =>
                handleClassChange(event.target.value as ClassKey)
              }
            >
              {CLASSES.filter((item) => item.key !== 'magician').map((item) => (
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
              onChange={(event) =>
                updateCharacter({ weaponId: event.target.value })
              }
            >
              {classDef.weapons.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} (×{item.multiplier})
                </option>
              ))}
            </select>
          </label>

          {visibleStats.map((statKey) => (
            <label className="field" key={statKey}>
              <span>
                {STAT_LABELS[statKey]} ({statRoleLabel(statKey)}
                {statKey === classDef.mainStat ? ', required' : ''})
              </span>
              <NumInput
                value={character.stats[statKey]}
                min={0}
                step="any"
                placeholder={statPlaceholder(statKey)}
                onValueChange={(value) => updateStat(statKey, value)}
              />
            </label>
          ))}

          <label className="field">
            <span>Weapon attack (final panel, required)</span>
            <NumInput
              value={character.weaponAttack}
              min={0}
              step="any"
              placeholder="e.g. 600"
              onValueChange={(value) => updateCharacter({ weaponAttack: value })}
            />
          </label>

          <label className="field">
            <span>Mastery % (required)</span>
            <NumInput
              value={character.masteryPercent}
              min={0}
              max={100}
              step="any"
              placeholder="e.g. 50"
              aria-label="Mastery %"
              aria-describedby="onboarding-mastery-note"
              onValueChange={(value) =>
                updateCharacter({ masteryPercent: value })
              }
            />
            <small id="onboarding-mastery-note" className="field-note">
              Enter panel Mastery %; effective mastery ×0.9 is applied automatically.
            </small>
          </label>

          <label className="field">
            <span>Crit rate % (required)</span>
            <NumInput
              value={character.critRate}
              min={0}
              max={100}
              step="any"
              placeholder="e.g. 90"
              onValueChange={(value) => updateCharacter({ critRate: value })}
            />
          </label>

          <label className="field">
            <span>Crit damage % (required)</span>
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
        </div>

        <div className="character-onboarding-footer">
          <p
            className={
              isReady
                ? 'field-note'
                : 'field-note character-onboarding-missing'
            }
          >
            {isReady
              ? 'Ready to save. Weapon attack buffs follow your job and mode automatically; other values and Power exclusions can be edited later in My Character.'
              : 'Enter main stat, Weapon attack, Mastery %, Crit rate %, and Crit damage % to continue. Weapon attack buffs follow your job and mode automatically, and Power exclusions are in My Character.'}
          </p>
          <button
            type="submit"
            className="json-button character-onboarding-submit"
            disabled={!isReady}
          >
            Save character &amp; continue
          </button>
        </div>
      </form>
    </section>
  );
}
