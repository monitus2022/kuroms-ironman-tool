import { getClassDef } from '../data/classes';
import { toNum } from '../domain/formula';
import { DEFAULT_GUILD_BOSS_DAMAGE } from './keys';
import { MOBS } from '../data/mobs';
import type {
  AppState,
  Bucket,
  CharacterState,
  Skill,
  SkillSet,
} from '../domain/types';

export function newId(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function makeSkill(overrides: Partial<Skill>): Skill {
  return {
    id: newId('skill'),
    name: '',
    damagePercent: '',
    hits: '',
    targets: '',
    castsPerMinute: '',
    ...overrides,
  };
}

export function makeBucket(
  id: string,
  name: string,
  value: number,
  bossOnly?: boolean,
): Bucket {
  return {
    id,
    name,
    value,
    ...(bossOnly !== undefined ? { bossOnly } : {}),
  };
}

function defaultFarmingSkills(): SkillSet {
  return {
    signature: makeSkill({
      id: 'farming-signature',
      name: 'MT skill',
      targets: 8,
    }),
    fma: makeSkill({
      id: 'farming-fma',
      name: 'Hyper 3 FMA',
      targets: 15,
      castsPerMinute: 6,
    }),
    extras: [],
    signatureCastMode: 'meter',
    meterSignatureCasts: '',
    meterFmaCasts: '',
  };
}

function defaultBossSkills(): SkillSet {
  return {
    signature: makeSkill({
      id: 'boss-signature',
      name: 'ST skill',
      targets: 1,
    }),
    fma: makeSkill({
      id: 'boss-fma',
      name: 'Hyper 3 FMA',
      targets: 1,
      castsPerMinute: 6,
    }),
    extras: [],
    signatureCastMode: 'meter',
    meterSignatureCasts: '',
    meterFmaCasts: '',
  };
}

export function createDefaultState(): AppState {
  return {
    character: {
      classKey: 'thief',
      jobId: 'shadower',
      weaponId: 'thief-dagger',
      classSelections: {},
      setupComplete: false,
      stats: { str: '', dex: '', int: '', luk: '' },
      weaponAttack: '',
      magicAttack: '',
      masteryPercent: '',
      critRate: '',
      critDamage: '',
      quickAddAttribute: '',
      quickAddWatt: '',
      quickAddInt: '',
      quickAddMagicAttack: '',
      powerExStr: '',
      powerExDex: '',
      powerExLuk: '',
      powerExAttack: '',
      hasCallOfTheWild: true,
      hasEmpressPrayer: true,
    },
    bonuses: {
      hyper1MtReinforceLevel: 10,
      hyper1StReinforceLevel: 10,
      hyper1SpreadLevel: 2,
      hyper2FinalDamageLevel: 10,
      hyper2BossDamageLevel: 10,
      hyper3ExtraLinesLevel: 10,
      hyper3FinalDamageLevel: 10,
      hyperStatFinalDamageLevel: 10,
      hyperStatNormalDamageLevel: 10,
      hyperStatBossDamageLevel: 10,
      legionWildHunterFinalDamageLevel: 0,
      guildFinalDamage: 2,
      guildNormalDamage: 12,
      guildBossDamage: DEFAULT_GUILD_BOSS_DAMAGE,
      hasSoulSplitter: true,
      gearFinalDamage: [makeBucket('gear-event', 'Event item / others', 0)],
      gearNormalDamage: [makeBucket('gear-normal', '', 0)],
      gearBossDamage: [makeBucket('gear-boss', '', 0)],
      skillMultipliers: [
        makeBucket('skill-combat-orders', 'Combat Orders', 5, false),
        makeBucket('skill-holy-shield', 'Holy Shield', 2, false),
        makeBucket('skill-other', 'Other skill / passive', 0, false),
      ],
    },
    farming: {
      dpmMode: 'manual',
      manualDpm: '',
      manualKpm: '',
      skills: defaultFarmingSkills(),
      mobId: MOBS[1]?.id ?? MOBS[0]?.id ?? 'custom',
      customMobName: '',
      customMobHp: '',
      customEtcName: '',
      customEtcRate: '',
      hyperEtcJobCount: 1,
      expRate: 1,
      ppRate: 1,
      etcRate: 1,
      targetMetric: 'pp',
      targetDropIndex: 0,
      targetAmount: '',
      levelingCurrentLevel: '',
      levelingExpPercent: 0,
      levelingHours: 1,
    },
    boss: {
      dpmMode: 'manual',
      manualDpm: '',
      skills: defaultBossSkills(),
      bossName: '',
      bossHp: '',
      timeLimitMinutes: 20,
      bossPresetId: '',
      bossHpScale: 1,
    },
    scs: {
      tier: 3,
      slots: 10,
      minAttribute: 20,
      minAttack: 10,
      rankThreshold: 10,
      maxPercentThreshold: 100,
      budget: '',
      budgetMode: 'pp',
      budgetHours: '',
      advisorConfidence: 80,
      advisorGoal: 'finish',
      minmaxTopN: 4,
      advisorMode: 'fixed',
      advisorTargetMode: 'value',
      advisorTargetMinAttribute: 16,
      advisorTargetMinAttack: 9,
      advisorTargetRank: 1,
      advisorTargetMaxPercent: 100,
      rollCheckAttribute: 20,
      rollCheckAttack: 9,
      simPolicy: 'rank',
      compareAMode: 'value',
      compareAMinAttribute: 17,
      compareAMinAttack: 10,
      compareARank: 10,
      compareAMaxPercent: 100,
      compareBMode: 'value',
      compareBMinAttribute: 20,
      compareBMinAttack: 8,
      compareBRank: 10,
      compareBMaxPercent: 100,
      marketAttribute: 17,
      marketAttack: 10,
      marketPrice: '',
      batchMinAttribute: 16,
      batchMinAttack: 9,
      batchMode: 'rank',
      batchTopN: 10,
    },
    characterInfo: {
      ign: '',
      lookupByIgn: {},
      showGearProgressionTimeline: true,
    },
  };
}

export function isCharacterSetupReady(
  character: Pick<
    CharacterState,
    | 'classKey'
    | 'jobId'
    | 'stats'
    | 'weaponAttack'
    | 'magicAttack'
    | 'masteryPercent'
    | 'critRate'
    | 'critDamage'
  >,
): boolean {
  const classDef = getClassDef(character.classKey);
  const hasJob = character.jobId.trim().length > 0;
  if (classDef.key === 'magician') {
    return (
      hasJob &&
      toNum(character.stats[classDef.mainStat]) > 0 &&
      toNum(character.magicAttack) > 0
    );
  }
  return (
    hasJob &&
    toNum(character.stats[classDef.mainStat]) > 0 &&
    toNum(character.weaponAttack) > 0 &&
    toNum(character.masteryPercent) > 0 &&
    toNum(character.critRate) > 0 &&
    toNum(character.critDamage) > 0
  );
}

export function createExtraSkill(mode: 'farming' | 'boss'): Skill {
  return makeSkill({
    name: 'Extra skill',
    targets: mode === 'farming' ? 8 : 1,
  });
}
