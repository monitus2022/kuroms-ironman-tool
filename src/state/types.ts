import type {
  AppState,
  BossTabState,
  CharacterInfoState,
  CharacterState,
  DamageBonuses,
  FarmingTabState,
  Num,
  ScsState,
  SkillSet,
} from '../domain/types';

export interface LegacyBucketInput {
  id?: unknown;
  name?: unknown;
  value?: unknown;
  bossOnly?: unknown;
}

export type LegacyFarming = Partial<Omit<FarmingTabState, 'skills'>> & {
  skills?: SkillSet;
  hyperStatNormalLevel?: Num;
  normalDamage?: LegacyBucketInput[];
};

export type LegacyBoss = Partial<Omit<BossTabState, 'skills'>> & {
  skills?: SkillSet;
  hyper2BossDamageLevel?: Num;
  hyperStatBossLevel?: Num;
  bossDamage?: LegacyBucketInput[];
};

export type StoredCharacter = Partial<CharacterState> & {
  stats?: Partial<CharacterState['stats']>;
  powerExPrimary?: Num;
  powerExSecondary?: Num;
  powerExAttackMultiplier?: Num;
  weaponAttackMultiplier?: Num;
  /** Legacy My Character Watt-buff checkboxes; replaced by automatic mode/job buffs. */
  hasEchoOfHero?: boolean;
  hasCallOfTheWild?: boolean;
  hasEmpressPrayer?: boolean;
};

export interface LegacyState {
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

export interface LegacyV4Bonuses extends Partial<DamageBonuses> {
  hyper1ReinforceLevel?: Num;
}

export interface LegacyV4State extends Omit<Partial<AppState>, 'bonuses'> {
  bonuses?: LegacyV4Bonuses;
}

export interface StoredPartialState {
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
