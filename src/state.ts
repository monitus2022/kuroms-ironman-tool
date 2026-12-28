import { getClassDef } from './data/classes';
import {
  CALL_OF_THE_WILD_WATT_MULTIPLIER,
  DEFAULT_WEAPON_ATTACK_MULTIPLIER,
  ECHO_OF_HERO_WATT_MULTIPLIER,
  EMPRESS_PRAYER_WATT_MULTIPLIER,
  toNum,
} from './domain/formula';
import { MOBS } from './data/mobs';
import type {
  AppState,
  BossHpScale,
  BossTabState,
  Bucket,
  CharacterInfoState,
  CharacterLookupSettings,
  CharacterState,
  DamageBonuses,
  FarmingTabState,
  Num,
  ScsAdvisorGoal,
  ScsAdvisorMode,
  ScsBudgetMode,
  ScsConfidenceTarget,
  ScsState,
  ScsThresholdMode,
  ScsTier,
  Skill,
  SkillSet,
  Stats,
} from './domain/types';

const STORAGE_KEY = 'kuroms-ironman-tool-state-v18';
const V17_STORAGE_KEY = 'kuroms-ironman-tool-state-v17';
const V16_STORAGE_KEY = 'kuroms-ironman-tool-state-v16';
const V15_STORAGE_KEY = 'kuroms-ironman-tool-state-v15';
const V14_STORAGE_KEY = 'kuroms-ironman-tool-state-v14';
const V13_STORAGE_KEY = 'kuroms-ironman-tool-state-v13';
const V12_STORAGE_KEY = 'kuroms-ironman-tool-state-v12';
const V11_STORAGE_KEY = 'kuroms-ironman-tool-state-v11';
const V10_STORAGE_KEY = 'kuroms-ironman-tool-state-v10';
const V9_STORAGE_KEY = 'kuroms-ironman-tool-state-v9';
const V8_STORAGE_KEY = 'kuroms-ironman-tool-state-v8';
const V7_STORAGE_KEY = 'kuroms-ironman-tool-state-v7';
const V6_STORAGE_KEY = 'kuroms-ironman-tool-state-v6';
const V5_STORAGE_KEY = 'kuroms-ironman-tool-state-v5';
const V4_STORAGE_KEY = 'kuroms-ironman-tool-state-v4';
const V3_STORAGE_KEY = 'kuroms-ironman-tool-state-v3';
const V2_STORAGE_KEY = 'kuroms-ironman-tool-state-v2';
const LEGACY_STORAGE_KEYS = [V3_STORAGE_KEY, V2_STORAGE_KEY];
const DEFAULT_GUILD_BOSS_DAMAGE = 2;

interface LegacyBucketInput {
  id?: unknown;
  name?: unknown;
  value?: unknown;
  bossOnly?: unknown;
}

type LegacyFarming = Partial<Omit<FarmingTabState, 'skills'>> & {
  skills?: SkillSet;
  hyperStatNormalLevel?: Num;
  normalDamage?: LegacyBucketInput[];
};

type LegacyBoss = Partial<Omit<BossTabState, 'skills'>> & {
  skills?: SkillSet;
  hyper2BossDamageLevel?: Num;
  hyperStatBossLevel?: Num;
  bossDamage?: LegacyBucketInput[];
};

type StoredCharacter = Partial<CharacterState> & {
  stats?: Partial<CharacterState['stats']>;
  powerExPrimary?: Num;
  powerExSecondary?: Num;
  powerExAttackMultiplier?: Num;
  weaponAttackMultiplier?: Num;
};

interface LegacyState {
  character?: StoredCharacter;
  bonuses?: {
    hyper2Level?: Num;
    hyperStatFdLevel?: Num;
    fd?: LegacyBucketInput[];
    hyper1ReinforceLevel?: Num;
    hyper3FdLevel?: Num;
    jobSkills?: LegacyBucketInput[];
  };
  farming?: LegacyFarming;
  boss?: LegacyBoss;
}

interface LegacyV4Bonuses extends Partial<DamageBonuses> {
  hyper1ReinforceLevel?: Num;
}

interface LegacyV4State extends Omit<Partial<AppState>, 'bonuses'> {
  bonuses?: LegacyV4Bonuses;
}

interface StoredPartialState {
  character?: StoredCharacter;
  bonuses?: Partial<Omit<DamageBonuses, 'skillMultipliers'>> & {
    jobSkills?: LegacyBucketInput[];
    skillMultipliers?: LegacyBucketInput[];
  };
  farming?: Partial<FarmingTabState>;
  boss?: Partial<BossTabState>;
  scs?: Partial<ScsState>;
  characterInfo?: Partial<CharacterInfoState>;
}

function newId(prefix: string): string {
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

function makeBucket(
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
      weaponId: 'thief-dagger',
      setupComplete: false,
      stats: { str: '', dex: '', int: '', luk: '' },
      weaponAttack: '',
      masteryPercent: '',
      critRate: '',
      critDamage: '',
      quickAddAttribute: '',
      quickAddWatt: '',
      powerExStr: '',
      powerExDex: '',
      powerExLuk: '',
      powerExAttack: '',
      hasEchoOfHero: false,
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
      dpmMode: 'calculate',
      manualDpm: '',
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
      dpmMode: 'calculate',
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
    },
    characterInfo: {
      ign: '',
      lookupByIgn: {},
      showGearProgressionTimeline: true,
    },
  };
}

function mergeBuckets(fallback: Bucket[], incoming: unknown): Bucket[] {
  if (!Array.isArray(incoming)) return fallback;
  return incoming
    .filter((item): item is LegacyBucketInput => Boolean(item) && typeof item === 'object')
    .map((item) => ({
      id: typeof item.id === 'string' ? item.id : newId('bucket'),
      name: typeof item.name === 'string' ? item.name : '',
      value: typeof item.value === 'number' || item.value === '' ? item.value : '',
      ...(typeof item.bossOnly === 'boolean'
        ? { bossOnly: item.bossOnly }
        : {}),
    }));
}

function normalizeGearPlaceholderNames(buckets: Bucket[]): Bucket[] {
  return buckets.map((bucket) =>
    bucket.name.trim() === 'Gear / source' ? { ...bucket, name: '' } : bucket,
  );
}

function normalizeSkillMultipliers(
  incoming: unknown,
  fallback: Bucket[] = [],
): Bucket[] {
  return mergeBuckets(fallback, incoming).map((bucket) => ({
    ...bucket,
    bossOnly: bucket.bossOnly === true,
  }));
}

function splitGuildBucket(
  buckets: Bucket[],
  fallbackValue: Num,
): { guild: Num; gear: Bucket[] } {
  const guildIndex = buckets.findIndex((bucket) => {
    const name = bucket.name.trim().toLowerCase();
    return bucket.id.endsWith('-guild') || name === 'guild skill';
  });
  if (guildIndex === -1) {
    return { guild: fallbackValue, gear: buckets };
  }
  return {
    guild: buckets[guildIndex].value,
    gear: buckets.filter((_, index) => index !== guildIndex),
  };
}

function normalizeSkillSet(incoming: unknown, defaults: SkillSet): SkillSet {
  if (!incoming || typeof incoming !== 'object') return defaults;
  const parsed = incoming as Partial<SkillSet>;
  return {
    signature:
      parsed.signature && typeof parsed.signature === 'object'
        ? { ...defaults.signature, ...parsed.signature }
        : defaults.signature,
    fma:
      parsed.fma && typeof parsed.fma === 'object'
        ? { ...defaults.fma, ...parsed.fma }
        : defaults.fma,
    extras: Array.isArray(parsed.extras) ? parsed.extras : defaults.extras,
    signatureCastMode: parsed.signatureCastMode === 'manual' ? 'manual' : 'meter',
    meterSignatureCasts:
      parsed.meterSignatureCasts === '' || typeof parsed.meterSignatureCasts === 'number'
        ? parsed.meterSignatureCasts
        : defaults.meterSignatureCasts,
    meterFmaCasts:
      parsed.meterFmaCasts === '' || typeof parsed.meterFmaCasts === 'number'
        ? parsed.meterFmaCasts
        : defaults.meterFmaCasts,
  };
}

export function isCharacterSetupReady(
  character: Pick<
    CharacterState,
    'classKey' | 'stats' | 'weaponAttack' | 'masteryPercent' | 'critRate' | 'critDamage'
  >,
): boolean {
  const classDef = getClassDef(character.classKey);
  return (
    toNum(character.stats[classDef.mainStat]) > 0 &&
    toNum(character.weaponAttack) > 0 &&
    toNum(character.masteryPercent) > 0 &&
    toNum(character.critRate) > 0 &&
    toNum(character.critDamage) > 0
  );
}

function hydrateCharacter(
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

const validOutcomeId = /^(1\d|20)\/([5-9]|10)$/;

function normalizeScsState(
  parsed: Partial<ScsState> | undefined,
  defaults: ScsState,
): ScsState {
  const tierNumber = Number(parsed?.tier);
  const tier: ScsTier =
    [1, 2, 3, 4, 5, 6].includes(tierNumber) ? (tierNumber as ScsTier) : defaults.tier;
  const minAttribute =
    typeof parsed?.minAttribute === 'number' && Number.isFinite(parsed.minAttribute)
      ? Math.min(20, Math.max(10, Math.round(parsed.minAttribute)))
      : defaults.minAttribute;
  const minAttack =
    typeof parsed?.minAttack === 'number' && Number.isFinite(parsed.minAttack)
      ? Math.min(10, Math.max(5, Math.round(parsed.minAttack)))
      : defaults.minAttack;
  const clampAttr = (value: unknown, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.min(20, Math.max(10, Math.round(value)))
      : fallback;
  const clampAttack = (value: unknown, fallback: number): number =>
    typeof value === 'number' && Number.isFinite(value)
      ? Math.min(10, Math.max(5, Math.round(value)))
      : fallback;
  const parseMode = (
    value: unknown,
    fallback: ScsThresholdMode,
  ): ScsThresholdMode =>
    value === 'value' || value === 'rank' || value === 'maxPercent'
      ? value
      : fallback;
  const clampPercent = (value: unknown, fallback: Num): Num => {
    if (value === '') return '';
    return typeof value === 'number' && Number.isFinite(value)
      ? Math.min(100, Math.max(0, value))
      : fallback;
  };
  const numOrEmpty = (value: unknown, fallback: Num, min = 0): Num => {
    if (value === '') return '';
    return typeof value === 'number' && Number.isFinite(value) && value >= min
      ? value
      : fallback;
  };
  const parseBudgetMode = (value: unknown): ScsBudgetMode =>
    value === 'hours' ? 'hours' : 'pp';
  const parseConfidence = (value: unknown): ScsConfidenceTarget =>
    value === 50 || value === 80 || value === 90 || value === 95 ? value : 80;
  const parseAdvisorMode = (value: unknown): ScsAdvisorMode =>
    value === 'recommend' ? 'recommend' : 'fixed';
  const parseAdvisorGoal = (
    value: unknown,
    fallback: ScsAdvisorGoal,
  ): ScsAdvisorGoal =>
    value === 'minmax' ? 'minmax' : value === 'finish' ? 'finish' : fallback;
  const legacy = parsed as
    | (Partial<ScsState> & { compareAId?: string; compareBId?: string })
    | undefined;
  const parseLegacy = (id: string | undefined) => {
    if (!id || !validOutcomeId.test(id)) return null;
    const [attribute, attack] = id.split('/').map(Number);
    return { attribute, attack };
  };
  const legacyA = parseLegacy(legacy?.compareAId);
  const legacyB = parseLegacy(legacy?.compareBId);
  return {
    tier,
    slots:
      parsed?.slots === '' || typeof parsed?.slots === 'number'
        ? parsed.slots
        : defaults.slots,
    minAttribute,
    minAttack,
    rankThreshold:
      parsed?.rankThreshold === '' || typeof parsed?.rankThreshold === 'number'
        ? parsed.rankThreshold
        : defaults.rankThreshold,
    maxPercentThreshold: clampPercent(
      parsed?.maxPercentThreshold,
      defaults.maxPercentThreshold,
    ),
    budget:
      parsed?.budget === '' || typeof parsed?.budget === 'number'
        ? parsed.budget
        : defaults.budget,
    budgetMode: parseBudgetMode(parsed?.budgetMode),
    budgetHours: numOrEmpty(parsed?.budgetHours, defaults.budgetHours),
    advisorConfidence: parseConfidence(parsed?.advisorConfidence),
    advisorGoal: parseAdvisorGoal(parsed?.advisorGoal, defaults.advisorGoal),
    minmaxTopN: (() => {
      const value = parsed?.minmaxTopN;
      if (typeof value !== 'number' || !Number.isFinite(value)) {
        return defaults.minmaxTopN;
      }
      return Math.min(6, Math.max(1, Math.round(value)));
    })(),
    advisorMode: parseAdvisorMode(parsed?.advisorMode),
    advisorTargetMode: parseMode(parsed?.advisorTargetMode, 'value'),
    advisorTargetMinAttribute: clampAttr(
      parsed?.advisorTargetMinAttribute,
      defaults.advisorTargetMinAttribute,
    ),
    advisorTargetMinAttack: clampAttack(
      parsed?.advisorTargetMinAttack,
      defaults.advisorTargetMinAttack,
    ),
    advisorTargetRank: numOrEmpty(
      parsed?.advisorTargetRank,
      defaults.advisorTargetRank,
      1,
    ),
    advisorTargetMaxPercent: clampPercent(
      parsed?.advisorTargetMaxPercent,
      defaults.advisorTargetMaxPercent,
    ),
    rollCheckAttribute:
      typeof parsed?.rollCheckAttribute === 'number' &&
      Number.isFinite(parsed.rollCheckAttribute)
        ? Math.min(20, Math.max(10, Math.round(parsed.rollCheckAttribute)))
        : defaults.rollCheckAttribute,
    rollCheckAttack:
      typeof parsed?.rollCheckAttack === 'number' &&
      Number.isFinite(parsed.rollCheckAttack)
        ? Math.min(10, Math.max(5, Math.round(parsed.rollCheckAttack)))
        : defaults.rollCheckAttack,
    simPolicy: parseMode(parsed?.simPolicy, 'rank'),
    compareAMode: parseMode(parsed?.compareAMode, 'value'),
    compareAMinAttribute: clampAttr(
      parsed?.compareAMinAttribute ?? legacyA?.attribute,
      defaults.compareAMinAttribute,
    ),
    compareAMinAttack: clampAttack(
      parsed?.compareAMinAttack ?? legacyA?.attack,
      defaults.compareAMinAttack,
    ),
    compareARank:
      parsed?.compareARank === '' || typeof parsed?.compareARank === 'number'
        ? parsed.compareARank
        : defaults.compareARank,
    compareAMaxPercent: clampPercent(
      parsed?.compareAMaxPercent,
      defaults.compareAMaxPercent,
    ),
    compareBMode: parseMode(parsed?.compareBMode, 'value'),
    compareBMinAttribute: clampAttr(
      parsed?.compareBMinAttribute ?? legacyB?.attribute,
      defaults.compareBMinAttribute,
    ),
    compareBMinAttack: clampAttack(
      parsed?.compareBMinAttack ?? legacyB?.attack,
      defaults.compareBMinAttack,
    ),
    compareBRank:
      parsed?.compareBRank === '' || typeof parsed?.compareBRank === 'number'
        ? parsed.compareBRank
        : defaults.compareBRank,
    compareBMaxPercent: clampPercent(
      parsed?.compareBMaxPercent,
      defaults.compareBMaxPercent,
    ),
    marketAttribute: clampAttr(
      parsed?.marketAttribute,
      defaults.marketAttribute,
    ),
    marketAttack: clampAttack(parsed?.marketAttack, defaults.marketAttack),
    marketPrice:
      parsed?.marketPrice === '' || typeof parsed?.marketPrice === 'number'
        ? parsed.marketPrice
        : defaults.marketPrice,
  };
}

function normalizeBossHpScale(
  value: unknown,
  fallback: BossHpScale,
): BossHpScale {
  return value === 1 ||
    value === 2 ||
    value === 3 ||
    value === 4 ||
    value === 5 ||
    value === 6
    ? value
    : fallback;
}

export function getCharacterLookupKey(ign: string): string {
  return ign.trim().toLowerCase();
}

export function createDefaultCharacterLookupSettings(): CharacterLookupSettings {
  return {
    hasEchoOfHero: false,
    hasCallOfTheWild: true,
    hasEmpressPrayer: true,
    mapleWarriorLevel: 50,
    fusedSelections: {},
  };
}

function normalizeCharacterLookupSettings(raw: unknown): CharacterLookupSettings {
  const defaults = createDefaultCharacterLookupSettings();
  const source =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const fusedRaw =
    source.fusedSelections &&
    typeof source.fusedSelections === 'object' &&
    !Array.isArray(source.fusedSelections)
      ? (source.fusedSelections as Record<string, unknown>)
      : {};
  const fusedSelections: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(fusedRaw)) {
    if (typeof value === 'boolean') fusedSelections[key] = value;
  }
  const maple = Number(source.mapleWarriorLevel);
  return {
    hasEchoOfHero:
      typeof source.hasEchoOfHero === 'boolean'
        ? source.hasEchoOfHero
        : defaults.hasEchoOfHero,
    hasCallOfTheWild:
      typeof source.hasCallOfTheWild === 'boolean'
        ? source.hasCallOfTheWild
        : defaults.hasCallOfTheWild,
    hasEmpressPrayer:
      typeof source.hasEmpressPrayer === 'boolean'
        ? source.hasEmpressPrayer
        : defaults.hasEmpressPrayer,
    mapleWarriorLevel: [10, 20, 30, 40, 50].includes(maple)
      ? maple
      : defaults.mapleWarriorLevel,
    fusedSelections,
  };
}

function normalizeLookupByIgn(
  raw: unknown,
): Record<string, CharacterLookupSettings> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, CharacterLookupSettings> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const normalizedKey = getCharacterLookupKey(key);
    if (!normalizedKey) continue;
    result[normalizedKey] = normalizeCharacterLookupSettings(value);
  }
  return result;
}

export function getCharacterLookupSettings(
  state: AppState,
  ign: string,
): CharacterLookupSettings {
  return (
    state.characterInfo.lookupByIgn[getCharacterLookupKey(ign)] ??
    createDefaultCharacterLookupSettings()
  );
}

function hydrateCharacterInfo(
  raw: unknown,
  defaults: CharacterInfoState,
): CharacterInfoState {
  const source =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const ign = typeof source.ign === 'string' ? source.ign : defaults.ign;
  let lookupByIgn = normalizeLookupByIgn(source.lookupByIgn);
  if (Object.keys(lookupByIgn).length === 0 && ign.trim()) {
    const hasLegacySettings =
      typeof source.hasEchoOfHero === 'boolean' ||
      typeof source.hasCallOfTheWild === 'boolean' ||
      typeof source.hasEmpressPrayer === 'boolean' ||
      source.mapleWarriorLevel !== undefined;
    if (hasLegacySettings) {
      lookupByIgn = {
        [getCharacterLookupKey(ign)]: normalizeCharacterLookupSettings(source),
      };
    }
  }
  const showGearProgressionTimeline =
    typeof source.showGearProgressionTimeline === 'boolean'
      ? source.showGearProgressionTimeline
      : defaults.showGearProgressionTimeline;
  return { ign, lookupByIgn, showGearProgressionTimeline };
}

function hydrateCurrentState(parsed: StoredPartialState): AppState {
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
      dpmMode: parsed.farming?.dpmMode === 'manual' ? 'manual' : 'calculate',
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
      dpmMode: parsed.boss?.dpmMode === 'manual' ? 'manual' : 'calculate',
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

function upgradeLegacyGearDefaults(state: AppState): AppState {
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

function migrateV8State(parsed: StoredPartialState): AppState {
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

function migrateV4State(legacy: LegacyV4State): AppState {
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

function migrateLegacyState(legacy: LegacyState, fromV2: boolean): AppState {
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
      dpmMode: farmingRest.dpmMode === 'manual' ? 'manual' : 'calculate',
      manualDpm:
        farmingRest.manualDpm === '' || typeof farmingRest.manualDpm === 'number'
          ? farmingRest.manualDpm
          : defaults.farming.manualDpm,
      skills: normalizeSkillSet(legacyFarming.skills, defaults.farming.skills),
      ...(shouldMoveLegacyDefaultMob ? { mobId: defaults.farming.mobId } : {}),
    },
    boss: {
      ...defaults.boss,
      ...bossRest,
      dpmMode: bossRest.dpmMode === 'manual' ? 'manual' : 'calculate',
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

export function loadState(): AppState {
  try {
    const currentRaw = localStorage.getItem(STORAGE_KEY);
    if (currentRaw) {
      const parsed = JSON.parse(currentRaw) as StoredPartialState;
      return hydrateCurrentState(parsed);
    }

    const v17Raw = localStorage.getItem(V17_STORAGE_KEY);
    if (v17Raw) {
      return hydrateCurrentState(JSON.parse(v17Raw) as StoredPartialState);
    }

    const v16Raw = localStorage.getItem(V16_STORAGE_KEY);
    if (v16Raw) {
      return hydrateCurrentState(JSON.parse(v16Raw) as StoredPartialState);
    }

    const v15Raw = localStorage.getItem(V15_STORAGE_KEY);
    if (v15Raw) {
      return hydrateCurrentState(JSON.parse(v15Raw) as StoredPartialState);
    }

    const v14Raw = localStorage.getItem(V14_STORAGE_KEY);
    if (v14Raw) {
      return hydrateCurrentState(JSON.parse(v14Raw) as StoredPartialState);
    }

    const v13Raw = localStorage.getItem(V13_STORAGE_KEY);
    if (v13Raw) {
      return hydrateCurrentState(JSON.parse(v13Raw) as StoredPartialState);
    }

    const v12Raw = localStorage.getItem(V12_STORAGE_KEY);
    if (v12Raw) {
      return hydrateCurrentState(JSON.parse(v12Raw) as StoredPartialState);
    }

    const v11Raw = localStorage.getItem(V11_STORAGE_KEY);
    if (v11Raw) {
      return hydrateCurrentState(JSON.parse(v11Raw) as StoredPartialState);
    }

    const v10Raw = localStorage.getItem(V10_STORAGE_KEY);
    if (v10Raw) {
      return hydrateCurrentState(JSON.parse(v10Raw) as StoredPartialState);
    }

    const v9Raw = localStorage.getItem(V9_STORAGE_KEY);
    if (v9Raw) {
      return hydrateCurrentState(JSON.parse(v9Raw) as StoredPartialState);
    }

    const v8Raw = localStorage.getItem(V8_STORAGE_KEY);
    if (v8Raw) {
      return migrateV8State(JSON.parse(v8Raw) as StoredPartialState);
    }

    const v7Raw = localStorage.getItem(V7_STORAGE_KEY);
    if (v7Raw) {
      return migrateV4State(JSON.parse(v7Raw) as LegacyV4State);
    }

    const v6Raw = localStorage.getItem(V6_STORAGE_KEY);
    if (v6Raw) {
      return migrateV4State(JSON.parse(v6Raw) as LegacyV4State);
    }

    const v5Raw = localStorage.getItem(V5_STORAGE_KEY);
    if (v5Raw) {
      return migrateV4State(JSON.parse(v5Raw) as LegacyV4State);
    }

    const v4Raw = localStorage.getItem(V4_STORAGE_KEY);
    if (v4Raw) {
      return migrateV4State(JSON.parse(v4Raw) as LegacyV4State);
    }

    const legacyKey = LEGACY_STORAGE_KEYS.find(
      (key) => localStorage.getItem(key) !== null,
    );
    if (!legacyKey) return createDefaultState();
    const legacyRaw = localStorage.getItem(legacyKey);
    if (!legacyRaw) return createDefaultState();
    const parsed = JSON.parse(legacyRaw) as LegacyState;
    return migrateLegacyState(parsed, legacyKey === V2_STORAGE_KEY);
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors (private browsing, quota, etc.).
  }
}

export function createExtraSkill(mode: 'farming' | 'boss'): Skill {
  return makeSkill({
    name: 'Extra skill',
    targets: mode === 'farming' ? 8 : 1,
  });
}

export { newId };
