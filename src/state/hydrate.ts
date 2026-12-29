import {
  CALL_OF_THE_WILD_WATT_MULTIPLIER,
  DEFAULT_WEAPON_ATTACK_MULTIPLIER,
  ECHO_OF_HERO_WATT_MULTIPLIER,
  EMPRESS_PRAYER_WATT_MULTIPLIER,
} from '../domain/formula';
import { getClassDef } from '../data/classes';
import type {
  AppState,
  Bucket,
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
    ...characterRest
  } = parsed ?? {};
  const classKey = characterRest.classKey ?? defaults.classKey;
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

  const hasBuffFlags =
    typeof characterRest.hasEchoOfHero === 'boolean' ||
    typeof characterRest.hasCallOfTheWild === 'boolean' ||
    typeof characterRest.hasEmpressPrayer === 'boolean';
  const buffFlags = hasBuffFlags
    ? {
        hasEchoOfHero: characterRest.hasEchoOfHero ?? defaults.hasEchoOfHero,
        hasCallOfTheWild:
          characterRest.hasCallOfTheWild ?? defaults.hasCallOfTheWild,
        hasEmpressPrayer:
          characterRest.hasEmpressPrayer ?? defaults.hasEmpressPrayer,
      }
    : (() => {
        const raw =
          legacyWeaponAttackMultiplier ?? legacyAttackMultiplier;
        const value =
          raw !== undefined && raw !== '' && Number.isFinite(Number(raw))
            ? Number(raw)
            : DEFAULT_WEAPON_ATTACK_MULTIPLIER;
        const candidates = [
          {
            value: 1,
            flags: { hasEchoOfHero: false, hasCallOfTheWild: false, hasEmpressPrayer: false },
          },
          {
            value: EMPRESS_PRAYER_WATT_MULTIPLIER,
            flags: { hasEchoOfHero: false, hasCallOfTheWild: false, hasEmpressPrayer: true },
          },
          {
            value: ECHO_OF_HERO_WATT_MULTIPLIER * EMPRESS_PRAYER_WATT_MULTIPLIER,
            flags: { hasEchoOfHero: true, hasCallOfTheWild: false, hasEmpressPrayer: true },
          },
          {
            value: CALL_OF_THE_WILD_WATT_MULTIPLIER,
            flags: { hasEchoOfHero: false, hasCallOfTheWild: true, hasEmpressPrayer: false },
          },
          {
            value: DEFAULT_WEAPON_ATTACK_MULTIPLIER,
            flags: { hasEchoOfHero: false, hasCallOfTheWild: true, hasEmpressPrayer: true },
          },
        ];
        return candidates.reduce((closest, candidate) =>
          Math.abs(candidate.value - value) < Math.abs(closest.value - value)
            ? candidate
            : closest,
        ).flags;
      })();

  const stats: Stats = {
    ...defaults.stats,
    ...(parsedStats ?? {}),
  };
  const derivedSetupComplete = isCharacterSetupReady({
    classKey,
    stats,
    weaponAttack: characterRest.weaponAttack ?? defaults.weaponAttack,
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

  return {
    ...defaults,
    ...characterRest,
    setupComplete:
      typeof characterRest.setupComplete === 'boolean'
        ? characterRest.setupComplete
        : derivedSetupComplete,
    quickAddAttribute: parseQuickDelta(
      characterRest.quickAddAttribute,
      defaults.quickAddAttribute,
    ),
    quickAddWatt: parseQuickDelta(
      characterRest.quickAddWatt,
      defaults.quickAddWatt,
    ),
    stats,
    powerExStr: pickExclusion(characterRest.powerExStr, legacyExclusionFor('str')),
    powerExDex: pickExclusion(characterRest.powerExDex, legacyExclusionFor('dex')),
    powerExLuk: pickExclusion(characterRest.powerExLuk, legacyExclusionFor('luk')),
    powerExAttack: characterRest.powerExAttack ?? defaults.powerExAttack,
    hasEchoOfHero: buffFlags.hasEchoOfHero,
    hasCallOfTheWild: buffFlags.hasCallOfTheWild,
    hasEmpressPrayer: buffFlags.hasEmpressPrayer,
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
      dpmMode: parsed.farming?.dpmMode === 'calculate' ? 'calculate' : 'manual',
      manualDpm:
        parsed.farming?.manualDpm === '' || typeof parsed.farming?.manualDpm === 'number'
          ? parsed.farming.manualDpm
          : defaults.farming.manualDpm,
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
