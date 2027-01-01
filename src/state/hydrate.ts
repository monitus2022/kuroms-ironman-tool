import { CLASSES, getClassDef } from '../data/classes';
import { normalizeCharacterJobId } from '../domain/characterJobs';
import type {
  AppState,
  Bucket,
  CharacterClassSelection,
  CharacterState,
  Num,
  Stats,
} from '../domain/types';
import {
  mergeBuckets,
  normalizeGearPlaceholderNames,
  normalizeSkillMultipliers,
  normalizeSkillSet,
} from './buckets';
import { createDefaultState, isCharacterSetupReady } from './defaults';
import { normalizeBossHpScale, normalizeScsState } from './hydrateScs';
import { hydrateCharacterInfo } from './lookup';
import type { StoredCharacter, StoredPartialState } from './types';

export function hydrateCharacter(
  parsed: StoredCharacter | undefined,
  defaults: CharacterState,
): CharacterState {
  const {
    stats: parsedStats,
    powerExPrimary: legacyPrimary,
    powerExSecondary: legacySecondary,
    powerExAttackMultiplier: legacyAttackMultiplier,
    weaponAttackMultiplier: legacyWeaponAttackMultiplier,
    hasEchoOfHero: legacyEchoOfHero,
    hasCallOfTheWild: legacyCallOfTheWild,
    hasEmpressPrayer: legacyEmpressPrayer,
    ...characterRest
  } = parsed ?? {};
  void legacyAttackMultiplier;
  void legacyWeaponAttackMultiplier;
  void legacyEchoOfHero;
  const classKey = characterRest.classKey ?? defaults.classKey;
  const weaponId = characterRest.weaponId ?? defaults.weaponId;
  const hasCallOfTheWild =
    typeof legacyCallOfTheWild === 'boolean'
      ? legacyCallOfTheWild
      : defaults.hasCallOfTheWild;
  const hasEmpressPrayer =
    typeof legacyEmpressPrayer === 'boolean'
      ? legacyEmpressPrayer
      : defaults.hasEmpressPrayer;
  const classDef = getClassDef(classKey);
  const legacyExclusionFor = (stat: 'str' | 'dex' | 'luk'): Num => {
    if (classDef.powerPrimary === stat) return legacyPrimary ?? '';
    if (classDef.powerSecondary === stat) return legacySecondary ?? '';
    return '';
  };
  const pickExclusion = (
    value: Num | undefined,
    legacyFallback: Num,
  ): Num => (value !== undefined && value !== '' ? value : legacyFallback);

  const jobId = normalizeCharacterJobId(
    classKey,
    characterRest.jobId,
    weaponId,
  );

  const stats: Stats = {
    ...defaults.stats,
    ...(parsedStats ?? {}),
  };
  // v3.4.9 stored Magician Matt in weaponAttack; migrate it to the dedicated
  // magicAttack field and leave physical Weapon attack empty.
  const hasStoredMagicAttack = Object.prototype.hasOwnProperty.call(
    characterRest,
    'magicAttack',
  );
  const legacyMagicianWeaponAttack =
    classDef.key === 'magician' && !hasStoredMagicAttack
      ? characterRest.weaponAttack
      : undefined;
  const magicAttack =
    characterRest.magicAttack ??
    legacyMagicianWeaponAttack ??
    defaults.magicAttack;
  const weaponAttack =
    classDef.key === 'magician' && !hasStoredMagicAttack
      ? defaults.weaponAttack
      : (characterRest.weaponAttack ?? defaults.weaponAttack);
  const hasStoredQuickAddInt = Object.prototype.hasOwnProperty.call(
    characterRest,
    'quickAddInt',
  );
  const hasStoredQuickAddMagicAttack = Object.prototype.hasOwnProperty.call(
    characterRest,
    'quickAddMagicAttack',
  );
  const quickAddInt =
    characterRest.quickAddInt ??
    (classDef.key === 'magician' && !hasStoredQuickAddInt
      ? characterRest.quickAddAttribute
      : undefined) ??
    defaults.quickAddInt;
  const quickAddMagicAttack =
    characterRest.quickAddMagicAttack ??
    (classDef.key === 'magician' && !hasStoredQuickAddMagicAttack
      ? characterRest.quickAddWatt
      : undefined) ??
    defaults.quickAddMagicAttack;
  const quickAddAttribute =
    classDef.key === 'magician' && !hasStoredQuickAddInt
      ? defaults.quickAddAttribute
      : (characterRest.quickAddAttribute ?? defaults.quickAddAttribute);
  const quickAddWatt =
    classDef.key === 'magician' && !hasStoredQuickAddMagicAttack
      ? defaults.quickAddWatt
      : (characterRest.quickAddWatt ?? defaults.quickAddWatt);
  const derivedSetupComplete = isCharacterSetupReady({
    classKey,
    jobId,
    stats,
    weaponAttack,
    magicAttack,
    masteryPercent: characterRest.masteryPercent ?? defaults.masteryPercent,
    critRate: characterRest.critRate ?? defaults.critRate,
    critDamage: characterRest.critDamage ?? defaults.critDamage,
  });
  const parseQuickDelta = (value: unknown, fallback: Num): Num => {
    if (value === '') return '';
    return typeof value === 'number' && Number.isFinite(value) && value >= 0
      ? value
      : fallback;
  };
  const parseClassSelections = (
    raw: unknown,
  ): Partial<Record<AppState['character']['classKey'], CharacterClassSelection>> => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
    const result: Partial<
      Record<AppState['character']['classKey'], CharacterClassSelection>
    > = {};
    for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
      const classDefForKey = CLASSES.find((entry) => entry.key === key);
      if (!classDefForKey || !value || typeof value !== 'object') continue;
      const source = value as Record<string, unknown>;
      const rawWeaponId =
        typeof source.weaponId === 'string' ? source.weaponId : '';
      const weaponId = classDefForKey.weapons.some(
        (weapon) => weapon.id === rawWeaponId,
      )
        ? rawWeaponId
        : classDefForKey.weapons[0].id;
      const jobId = normalizeCharacterJobId(
        classDefForKey.key,
        typeof source.jobId === 'string' ? source.jobId : undefined,
        weaponId,
      );
      result[classDefForKey.key] = { jobId, weaponId };
    }
    return result;
  };

  return {
    ...defaults,
    ...characterRest,
    jobId,
    classSelections: parseClassSelections(characterRest.classSelections),
    setupComplete:
      typeof characterRest.setupComplete === 'boolean'
        ? characterRest.setupComplete
        : derivedSetupComplete,
    weaponAttack,
    magicAttack,
    quickAddAttribute: parseQuickDelta(
      quickAddAttribute,
      defaults.quickAddAttribute,
    ),
    quickAddWatt: parseQuickDelta(quickAddWatt, defaults.quickAddWatt),
    quickAddInt: parseQuickDelta(quickAddInt, defaults.quickAddInt),
    quickAddMagicAttack: parseQuickDelta(
      quickAddMagicAttack,
      defaults.quickAddMagicAttack,
    ),
    stats,
    powerExStr: pickExclusion(characterRest.powerExStr, legacyExclusionFor('str')),
    powerExDex: pickExclusion(characterRest.powerExDex, legacyExclusionFor('dex')),
    powerExLuk: pickExclusion(characterRest.powerExLuk, legacyExclusionFor('luk')),
    powerExAttack: characterRest.powerExAttack ?? defaults.powerExAttack,
    hasCallOfTheWild,
    hasEmpressPrayer,
  };
}

export function hydrateCurrentState(parsed: StoredPartialState): AppState {
  const defaults = createDefaultState();
  const {
    jobSkills: legacyJobSkills,
    skillMultipliers: parsedSkillMultipliers,
    ...bonusRest
  } = parsed.bonuses ?? {};
  const legacyRows = Array.isArray(legacyJobSkills)
    ? normalizeSkillMultipliers(legacyJobSkills, [])
    : null;
  const currentRows = Array.isArray(parsedSkillMultipliers)
    ? normalizeSkillMultipliers(parsedSkillMultipliers, [])
    : null;
  const skillMultipliers =
    currentRows && legacyRows
      ? [...legacyRows, ...currentRows]
      : currentRows ??
        legacyRows ??
        defaults.bonuses.skillMultipliers;

  return {
    character: hydrateCharacter(parsed.character, defaults.character),
    bonuses: {
      ...defaults.bonuses,
      ...bonusRest,
      gearFinalDamage: normalizeGearPlaceholderNames(
        mergeBuckets(
          defaults.bonuses.gearFinalDamage,
          parsed.bonuses?.gearFinalDamage,
        ),
      ),
      gearNormalDamage: normalizeGearPlaceholderNames(
        mergeBuckets(
          defaults.bonuses.gearNormalDamage,
          parsed.bonuses?.gearNormalDamage,
        ),
      ),
      gearBossDamage: normalizeGearPlaceholderNames(
        mergeBuckets(
          defaults.bonuses.gearBossDamage,
          parsed.bonuses?.gearBossDamage,
        ),
      ),
      skillMultipliers,
    },
    farming: {
      ...defaults.farming,
      ...(parsed.farming ?? {}),
      dpmMode:
        parsed.farming?.dpmMode === 'calculate'
          ? 'calculate'
          : parsed.farming?.dpmMode === 'kpm'
            ? 'kpm'
            : 'manual',
      manualDpm:
        parsed.farming?.manualDpm === '' || typeof parsed.farming?.manualDpm === 'number'
          ? parsed.farming.manualDpm
          : defaults.farming.manualDpm,
      manualKpm:
        parsed.farming?.manualKpm === '' || typeof parsed.farming?.manualKpm === 'number'
          ? parsed.farming.manualKpm
          : defaults.farming.manualKpm,
      skills: normalizeSkillSet(parsed.farming?.skills, defaults.farming.skills),
      hyperEtcJobCount:
        parsed.farming?.hyperEtcJobCount === ''
          ? ''
          : typeof parsed.farming?.hyperEtcJobCount === 'number' &&
              Number.isFinite(parsed.farming.hyperEtcJobCount)
            ? Math.max(1, Math.round(parsed.farming.hyperEtcJobCount))
            : defaults.farming.hyperEtcJobCount,
    },
    boss: {
      ...defaults.boss,
      ...(parsed.boss ?? {}),
      dpmMode: parsed.boss?.dpmMode === 'calculate' ? 'calculate' : 'manual',
      manualDpm:
        parsed.boss?.manualDpm === '' || typeof parsed.boss?.manualDpm === 'number'
          ? parsed.boss.manualDpm
          : defaults.boss.manualDpm,
      timeLimitMinutes:
        parsed.boss?.timeLimitMinutes === '' ||
        typeof parsed.boss?.timeLimitMinutes === 'number'
          ? parsed.boss.timeLimitMinutes
          : defaults.boss.timeLimitMinutes,
      skills: normalizeSkillSet(parsed.boss?.skills, defaults.boss.skills),
      bossPresetId:
        typeof parsed.boss?.bossPresetId === 'string'
          ? parsed.boss.bossPresetId
          : defaults.boss.bossPresetId,
      bossHpScale: normalizeBossHpScale(
        parsed.boss?.bossHpScale,
        defaults.boss.bossHpScale,
      ),
    },
    scs: normalizeScsState(parsed.scs, defaults.scs),
    characterInfo: hydrateCharacterInfo(parsed.characterInfo, defaults.characterInfo),
  };
}

export function upgradeLegacyGearDefaults(state: AppState): AppState {
  const defaults = createDefaultState().bonuses;
  const upgrade = (
    buckets: Bucket[],
    fallback: Bucket[],
    oldDefaultNames: string[] = [],
  ): Bucket[] => {
    if (buckets.length === 0) return fallback;
    if (
      buckets.length === 1 &&
      buckets[0].value === 0 &&
      oldDefaultNames.includes(buckets[0].name.trim())
    ) {
      return fallback;
    }
    return buckets;
  };
  return {
    ...state,
    bonuses: {
      ...state.bonuses,
      gearFinalDamage: upgrade(
        state.bonuses.gearFinalDamage,
        defaults.gearFinalDamage,
        ['Event item / others'],
      ),
      gearNormalDamage: upgrade(
        state.bonuses.gearNormalDamage,
        defaults.gearNormalDamage,
      ),
      gearBossDamage: upgrade(
        state.bonuses.gearBossDamage,
        defaults.gearBossDamage,
      ),
    },
  };
}
