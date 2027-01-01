import { MOBS } from '../data/mobs';
import type { AppState, DamageBonuses } from '../domain/types';
import {
  mergeBuckets,
  normalizeSkillMultipliers,
  normalizeSkillSet,
  splitGuildBucket,
} from './buckets';
import { createDefaultState, makeBucket } from './defaults';
import {
  hydrateCharacter,
  hydrateCurrentState,
  upgradeLegacyGearDefaults,
} from './hydrate';
import { normalizeBossHpScale } from './hydrateScs';
import { DEFAULT_GUILD_BOSS_DAMAGE } from './keys';
import type { LegacyState, LegacyV4Bonuses, LegacyV4State, StoredPartialState } from './types';

export function migrateV8State(parsed: StoredPartialState): AppState {
  return upgradeLegacyGearDefaults(hydrateCurrentState(parsed));
}

function upgradeLegacyGuildBossDefault(
  bonuses: LegacyV4Bonuses,
): LegacyV4Bonuses {
  const value = bonuses.guildBossDamage;
  if (value === undefined || value === 0 || value === '') {
    return { ...bonuses, guildBossDamage: DEFAULT_GUILD_BOSS_DAMAGE };
  }
  return bonuses;
}

export function migrateV4State(legacy: LegacyV4State): AppState {
  const { hyper1ReinforceLevel, ...bonusRest } = legacy.bonuses ?? {};
  const upgraded = upgradeLegacyGuildBossDefault(bonusRest);
  const bonuses =
    hyper1ReinforceLevel !== undefined
      ? {
          ...upgraded,
          hyper1MtReinforceLevel:
            upgraded.hyper1MtReinforceLevel ?? hyper1ReinforceLevel,
          hyper1StReinforceLevel:
            upgraded.hyper1StReinforceLevel ?? hyper1ReinforceLevel,
        }
      : upgraded;
  return upgradeLegacyGearDefaults(hydrateCurrentState({ ...legacy, bonuses }));
}

export function migrateLegacyState(legacy: LegacyState, fromV2: boolean): AppState {
  const defaults = createDefaultState();
  const legacyBonuses = legacy.bonuses ?? {};
  const legacyFarming = legacy.farming ?? {};
  const legacyBoss = legacy.boss ?? {};

  const oldFd = Array.isArray(legacyBonuses.fd)
    ? mergeBuckets([], legacyBonuses.fd)
    : [
        makeBucket('fd-guild', 'Guild skill', 2),
        makeBucket('fd-event', 'Event item / others', 0),
      ];
  const oldNormalDamage = Array.isArray(legacyFarming.normalDamage)
    ? mergeBuckets([], legacyFarming.normalDamage)
    : [makeBucket('normal-guild', 'Guild skill', 12)];
  const oldBossDamage = Array.isArray(legacyBoss.bossDamage)
    ? mergeBuckets([], legacyBoss.bossDamage)
    : [
        makeBucket(
          'boss-guild',
          'Guild skill',
          typeof defaults.bonuses.guildBossDamage === 'number'
            ? defaults.bonuses.guildBossDamage
            : 0,
        ),
      ];

  const fd = splitGuildBucket(oldFd, defaults.bonuses.guildFinalDamage);
  const normal = splitGuildBucket(oldNormalDamage, defaults.bonuses.guildNormalDamage);
  const boss = splitGuildBucket(oldBossDamage, defaults.bonuses.guildBossDamage);
  const legacyGuildBossDamage =
    boss.guild === 0 || boss.guild === ''
      ? DEFAULT_GUILD_BOSS_DAMAGE
      : boss.guild;

  const legacyHyper1 = legacyBonuses.hyper1ReinforceLevel;
  const bonuses: DamageBonuses = {
    hyper1MtReinforceLevel:
      legacyHyper1 ?? defaults.bonuses.hyper1MtReinforceLevel,
    hyper1StReinforceLevel:
      legacyHyper1 ?? defaults.bonuses.hyper1StReinforceLevel,
    hyper1SpreadLevel: defaults.bonuses.hyper1SpreadLevel,
    hyper2FinalDamageLevel:
      legacyBonuses.hyper2Level ?? defaults.bonuses.hyper2FinalDamageLevel,
    hyper2BossDamageLevel:
      legacyBoss.hyper2BossDamageLevel ?? defaults.bonuses.hyper2BossDamageLevel,
    hyper3ExtraLinesLevel: defaults.bonuses.hyper3ExtraLinesLevel,
    hyper3FinalDamageLevel:
      legacyBonuses.hyper3FdLevel ?? defaults.bonuses.hyper3FinalDamageLevel,
    hyperStatFinalDamageLevel:
      legacyBonuses.hyperStatFdLevel ?? defaults.bonuses.hyperStatFinalDamageLevel,
    hyperStatNormalDamageLevel:
      legacyFarming.hyperStatNormalLevel ?? defaults.bonuses.hyperStatNormalDamageLevel,
    hyperStatBossDamageLevel:
      legacyBoss.hyperStatBossLevel ?? defaults.bonuses.hyperStatBossDamageLevel,
    legionWildHunterFinalDamageLevel:
      defaults.bonuses.legionWildHunterFinalDamageLevel,
    guildFinalDamage: fd.guild,
    guildNormalDamage: normal.guild,
    guildBossDamage: legacyGuildBossDamage,
    hasSoulSplitter: defaults.bonuses.hasSoulSplitter,
    gearFinalDamage: fd.gear,
    gearNormalDamage: normal.gear,
    gearBossDamage: boss.gear,
    skillMultipliers: normalizeSkillMultipliers(
      legacyBonuses.jobSkills,
      defaults.bonuses.skillMultipliers,
    ),
  };

  // The old default was the first mob; move it to the new second-item default
  // when upgrading from v2 while preserving every other saved value.
  const shouldMoveLegacyDefaultMob =
    fromV2 &&
    legacyFarming.mobId === MOBS[0]?.id &&
    defaults.farming.mobId !== MOBS[0]?.id;

  const {
    hyperStatNormalLevel: legacyNormalLevel,
    normalDamage: legacyNormalDamage,
    ...farmingRest
  } = legacyFarming;
  const {
    hyper2BossDamageLevel: legacyHyper2Boss,
    hyperStatBossLevel: legacyStatBoss,
    bossDamage: legacyBossDamage,
    ...bossRest
  } = legacyBoss;
  void legacyNormalLevel;
  void legacyNormalDamage;
  void legacyHyper2Boss;
  void legacyStatBoss;
  void legacyBossDamage;

  return upgradeLegacyGearDefaults({
    character: hydrateCharacter(legacy.character, defaults.character),
    bonuses,
    farming: {
      ...defaults.farming,
      ...farmingRest,
      dpmMode:
        farmingRest.dpmMode === 'calculate'
          ? 'calculate'
          : farmingRest.dpmMode === 'kpm'
            ? 'kpm'
            : 'manual',
      manualDpm:
        farmingRest.manualDpm === '' || typeof farmingRest.manualDpm === 'number'
          ? farmingRest.manualDpm
          : defaults.farming.manualDpm,
      manualKpm:
        farmingRest.manualKpm === '' || typeof farmingRest.manualKpm === 'number'
          ? farmingRest.manualKpm
          : defaults.farming.manualKpm,
      skills: normalizeSkillSet(legacyFarming.skills, defaults.farming.skills),
      ...(shouldMoveLegacyDefaultMob ? { mobId: defaults.farming.mobId } : {}),
    },
    boss: {
      ...defaults.boss,
      ...bossRest,
      dpmMode: bossRest.dpmMode === 'calculate' ? 'calculate' : 'manual',
      manualDpm:
        bossRest.manualDpm === '' || typeof bossRest.manualDpm === 'number'
          ? bossRest.manualDpm
          : defaults.boss.manualDpm,
      timeLimitMinutes:
        bossRest.timeLimitMinutes === '' ||
        typeof bossRest.timeLimitMinutes === 'number'
          ? bossRest.timeLimitMinutes
          : defaults.boss.timeLimitMinutes,
      skills: normalizeSkillSet(legacyBoss.skills, defaults.boss.skills),
      bossPresetId:
        typeof bossRest.bossPresetId === 'string'
          ? bossRest.bossPresetId
          : defaults.boss.bossPresetId,
      bossHpScale: normalizeBossHpScale(
        bossRest.bossHpScale,
        defaults.boss.bossHpScale,
      ),
    },
    scs: defaults.scs,
    characterInfo: defaults.characterInfo,
  });
}
