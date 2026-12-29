import type { SiteMode } from '../siteMode';
import type { ClassDef, Num, Stats } from './types';

export const ECHO_OF_HERO_WATT_MULTIPLIER = 1.04;
export const CALL_OF_THE_WILD_WATT_MULTIPLIER = 1.1;
export const EMPRESS_PRAYER_WATT_MULTIPLIER = 1.04;
export const DEFAULT_WEAPON_ATTACK_MULTIPLIER =
  CALL_OF_THE_WILD_WATT_MULTIPLIER * EMPRESS_PRAYER_WATT_MULTIPLIER;

export interface CharacterAttackBuff {
  id: string;
  label: string;
  percent: number;
  source: string;
}

export const IRONMAN_CHARACTER_ATTACK_BUFFS: CharacterAttackBuff[] = [
  {
    id: 'call-of-the-wild',
    label: 'Call of the Wild',
    percent: 10,
    source: 'Ironman mode · always on',
  },
  {
    id: 'empress-prayer',
    label: "Empress's Prayer",
    percent: 4,
    source: 'Ironman mode · always on',
  },
];

// Regular-only job attack buffs (not included in Ironman mode). Values use the
// max skill level bonuses confirmed from kurobot.
export const REGULAR_JOB_ATTACK_BUFFS: Record<string, CharacterAttackBuff> = {
  'wild-hunter': {
    id: 'call-of-the-wild',
    label: 'Call of the Wild',
    percent: 10,
    source: 'Wild Hunter job buff',
  },
  'dawn-warrior': {
    id: 'empress-prayer',
    label: "Empress's Prayer",
    percent: 4,
    source: 'Dawn Warrior job buff',
  },
  bowmaster: {
    id: 'marksmanship',
    label: 'Marksmanship',
    percent: 25,
    source: 'Bowmaster 3rd job passive · max level',
  },
  corsair: {
    id: 'jolly-roger',
    label: 'Jolly Roger',
    percent: 20,
    source: 'Corsair 4th job buff · max level',
  },
  buccaneer: {
    id: 'crossbones',
    label: 'Crossbones',
    percent: 15,
    source: 'Buccaneer 4th job passive · max level',
  },
};

export function getCharacterAttackBuffs(
  mode: SiteMode,
  jobId: string,
): CharacterAttackBuff[] {
  if (mode === 'ironman') return IRONMAN_CHARACTER_ATTACK_BUFFS;
  const jobBuff = REGULAR_JOB_ATTACK_BUFFS[jobId];
  return jobBuff ? [jobBuff] : [];
}

export function calculateCharacterWeaponAttackMultiplier(
  mode: SiteMode,
  jobId: string,
): number {
  return getCharacterAttackBuffs(mode, jobId).reduce(
    (multiplier, buff) => multiplier * (1 + buff.percent / 100),
    1,
  );
}

/** Character Lookup's independent Watt buff flags (still user-toggled there). */
export interface WeaponAttackBuffFlags {
  hasEchoOfHero: boolean;
  hasCallOfTheWild: boolean;
  hasEmpressPrayer: boolean;
}

export function calculateWeaponAttackMultiplier(
  flags: Pick<
    WeaponAttackBuffFlags,
    'hasEchoOfHero' | 'hasCallOfTheWild' | 'hasEmpressPrayer'
  >,
): number {
  const primaryBuff = flags.hasCallOfTheWild
    ? CALL_OF_THE_WILD_WATT_MULTIPLIER
    : flags.hasEchoOfHero
      ? ECHO_OF_HERO_WATT_MULTIPLIER
      : 1;
  const empressBuff = flags.hasEmpressPrayer
    ? EMPRESS_PRAYER_WATT_MULTIPLIER
    : 1;
  return primaryBuff * empressBuff;
}

export function toNum(value: Num): number {
  if (value === '') return 0;
  return Number.isFinite(value) ? value : 0;
}

export function sumStats(stats: Stats, keys: Array<keyof Stats>): number {
  return keys.reduce((sum, key) => sum + toNum(stats[key]), 0);
}

export interface RangeResult {
  min: number;
  max: number;
  avg: number;
  effectiveMasteryPercent: number;
}

export function calculateDamageRange(
  stats: Stats,
  classDef: ClassDef,
  weaponMultiplier: number,
  weaponAttack: number,
  masteryPercent: number,
): RangeResult {
  const main = toNum(stats[classDef.mainStat]);
  const secondary = sumStats(stats, classDef.secondaryStats);
  const effectiveMasteryPercent = masteryPercent * 0.9;
  const effectiveMastery = effectiveMasteryPercent / 100;

  const max = Math.trunc(((main * weaponMultiplier + secondary) * weaponAttack) / 100);
  const min = Math.trunc(
    ((main * weaponMultiplier * effectiveMastery + secondary) * weaponAttack) / 100,
  );

  return {
    min,
    max,
    avg: (min + max) / 2,
    effectiveMasteryPercent,
  };
}

export function calculatePower(
  stats: Stats,
  classDef: ClassDef,
  weaponAttack: number,
  excludedAttack = 0,
  excludedPrimary = 0,
  excludedSecondary = 0,
): number {
  const primary = toNum(stats[classDef.powerPrimary]) - excludedPrimary;
  const secondary = toNum(stats[classDef.powerSecondary]) - excludedSecondary;
  return Math.max(
    0,
    Math.trunc(25 * (weaponAttack - excludedAttack) + 5 * primary + secondary),
  );
}

export function effectiveCritMultiplier(critRatePercent: number, critDamagePercent: number): number {
  const rate = critRatePercent / 100;
  return rate * (1 + critDamagePercent / 100) + (1 - rate);
}
