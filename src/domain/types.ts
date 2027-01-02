export type Num = number | '';

export type StatKey = 'str' | 'dex' | 'int' | 'luk';

export type Stats = Record<StatKey, Num>;

export interface Bucket {
  id: string;
  name: string;
  value: Num;
  bossOnly?: boolean;
}

export type ClassKey =
  | 'warrior'
  | 'magician'
  | 'bowman'
  | 'thief'
  | 'pirateMelee'
  | 'pirateRanged';

export interface WeaponDef {
  id: string;
  name: string;
  multiplier: number;
}

export interface ClassDef {
  key: ClassKey;
  name: string;
  mainStat: StatKey;
  secondaryStats: StatKey[];
  powerPrimary: StatKey;
  powerSecondary: StatKey;
  weapons: WeaponDef[];
}

export interface Skill {
  id: string;
  name: string;
  damagePercent: Num;
  hits: Num;
  targets: Num;
  castsPerMinute: Num;
}

export type SignatureCastMode = 'manual' | 'meter';

export interface SkillSet {
  signature: Skill;
  fma: Skill;
  extras: Skill[];
  signatureCastMode: SignatureCastMode;
  meterSignatureCasts: Num;
  meterFmaCasts: Num;
}

export type Mode = 'farming' | 'boss';

export interface CharacterClassSelection {
  jobId: string;
  weaponId: string;
}

export interface CharacterState {
  classKey: ClassKey;
  jobId: string;
  weaponId: string;
  classSelections: Partial<Record<ClassKey, CharacterClassSelection>>;
  setupComplete: boolean;
  stats: Stats;
  weaponAttack: Num;
  magicAttack: Num;
  masteryPercent: Num;
  critRate: Num;
  critDamage: Num;
  quickAddAttribute: Num;
  quickAddWatt: Num;
  quickAddInt: Num;
  quickAddMagicAttack: Num;
  powerExStr: Num;
  powerExDex: Num;
  powerExLuk: Num;
  powerExAttack: Num;
  hasCallOfTheWild: boolean;
  hasEmpressPrayer: boolean;
}

export interface DamageBonuses {
  hyper1MtReinforceLevel: Num;
  hyper1StReinforceLevel: Num;
  hyper1SpreadLevel: Num;
  hyper2FinalDamageLevel: Num;
  hyper2BossDamageLevel: Num;
  hyper3ExtraLinesLevel: Num;
  hyper3FinalDamageLevel: Num;
  hyperStatFinalDamageLevel: Num;
  hyperStatNormalDamageLevel: Num;
  hyperStatBossDamageLevel: Num;
  legionWildHunterFinalDamageLevel: Num;
  guildFinalDamage: Num;
  guildNormalDamage: Num;
  guildBossDamage: Num;
  hasSoulSplitter: boolean;
  gearFinalDamage: Bucket[];
  gearNormalDamage: Bucket[];
  gearBossDamage: Bucket[];
  skillMultipliers: Bucket[];
}

export type TargetMetric = 'exp' | 'pp' | 'etc';

export type DpmMode = 'calculate' | 'manual';
export type BossHpScale = 1 | 2 | 3 | 4 | 5 | 6;
export type FarmingDpmMode = DpmMode | 'kpm';

export interface FarmingTabState {
  dpmMode: FarmingDpmMode;
  manualDpm: Num;
  manualKpm: Num;
  skills: SkillSet;
  mobId: string;
  customMobName: string;
  customMobHp: Num;
  customEtcName: string;
  customEtcRate: Num;
  hyperEtcJobCount: Num;
  expRate: Num;
  ppRate: Num;
  etcRate: Num;
  targetMetric: TargetMetric;
  targetDropIndex: number;
  targetAmount: Num;
  levelingCurrentLevel: Num;
  levelingExpPercent: Num;
  levelingHours: Num;
}

export interface BossTabState {
  dpmMode: DpmMode;
  manualDpm: Num;
  skills: SkillSet;
  bossName: string;
  bossHp: Num;
  timeLimitMinutes: Num;
  bossPresetId: string;
  bossHpScale: BossHpScale;
}

export type ScsTier = 1 | 2 | 3 | 4 | 5 | 6;
export type ScsThresholdMode = 'value' | 'rank' | 'maxPercent';
export type ScsBudgetMode = 'pp' | 'hours';
export type ScsConfidenceTarget = 50 | 80 | 90 | 95;
export type ScsAdvisorMode = 'recommend' | 'fixed';
export type ScsAdvisorGoal = 'finish' | 'minmax';
export type ScsBatchMode = 'rank' | 'threshold';

export interface ScsState {
  tier: ScsTier;
  slots: Num;
  minAttribute: number;
  minAttack: number;
  rankThreshold: Num;
  maxPercentThreshold: Num;
  budget: Num;
  budgetMode: ScsBudgetMode;
  budgetHours: Num;
  advisorConfidence: ScsConfidenceTarget;
  advisorGoal: ScsAdvisorGoal;
  minmaxTopN: Num;
  advisorMode: ScsAdvisorMode;
  advisorTargetMode: ScsThresholdMode;
  advisorTargetMinAttribute: number;
  advisorTargetMinAttack: number;
  advisorTargetRank: Num;
  advisorTargetMaxPercent: Num;
  rollCheckAttribute: number;
  rollCheckAttack: number;
  simPolicy: ScsThresholdMode;
  compareAMode: ScsThresholdMode;
  compareAMinAttribute: number;
  compareAMinAttack: number;
  compareARank: Num;
  compareAMaxPercent: Num;
  compareBMode: ScsThresholdMode;
  compareBMinAttribute: number;
  compareBMinAttack: number;
  compareBRank: Num;
  compareBMaxPercent: Num;
  marketAttribute: number;
  marketAttack: number;
  marketPrice: Num;
  batchMinAttribute: number;
  batchMinAttack: number;
  batchMode: ScsBatchMode;
  batchTopN: Num;
}

export interface CharacterLookupSettings {
  hasEchoOfHero: boolean;
  hasCallOfTheWild: boolean;
  hasEmpressPrayer: boolean;
  mapleWarriorLevel: number;
  fusedSelections: Record<string, boolean>;
}

export interface CharacterInfoState {
  ign: string;
  lookupByIgn: Record<string, CharacterLookupSettings>;
  showGearProgressionTimeline: boolean;
}

export interface AppState {
  character: CharacterState;
  bonuses: DamageBonuses;
  farming: FarmingTabState;
  boss: BossTabState;
  scs: ScsState;
  characterInfo: CharacterInfoState;
}

export type TabKey =
  | 'home'
  | 'farming'
  | 'boss'
  | 'scs'
  | 'character'
  | 'characterInfo'
  | 'gearCatalogue'
  | 'rankings'
  | 'regulars'
  | 'hyperPrices';
