import type { SiteMode } from '../siteMode';
import { getJobCatalogInfo } from './jobCatalog';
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

export interface CharacterAttackBuffInput {
  jobId: string;
  hasCallOfTheWild?: boolean;
  hasEmpressPrayer?: boolean;
}

// Individual job attack buffs apply in both modes; values use the max skill
// level bonuses confirmed from kurobot.
export const JOB_ATTACK_BUFFS: Record<string, CharacterAttackBuff> = {
  bowmaster: {
    id: 'marksmanship',
    label: 'Marksmanship',
    percent: 25,
    source: 'Individual job passive · Bowmaster 3rd job · max level',
  },
  corsair: {
    id: 'jolly-roger',
    label: 'Jolly Roger',
    percent: 20,
    source: 'Individual job buff · Corsair 4th job · max level',
  },
  buccaneer: {
    id: 'crossbones',
    label: 'Crossbones',
    percent: 15,
    source: 'Individual job passive · Buccaneer 4th job · max level',
  },
  'blaze-wizard': {
    id: 'final-flame-elemental',
    label: 'Final Flame Elemental',
    percent: 3,
    source: 'Individual job passive · Blaze Wizard 4th job · max level',
  },
  'battle-mage': {
    id: 'dark-aura',
    label: 'Dark Aura',
    percent: 7,
    source: 'Individual job passive · Battle Mage 4th job · max level',
  },
};

const PARTY_CALL_OF_THE_WILD: CharacterAttackBuff = {
  id: 'call-of-the-wild',
  label: 'Call of the Wild',
  percent: 10,
  source: 'Party checkbox · overrides Echo of Hero',
};

const PERSONAL_ECHO_OF_HERO: CharacterAttackBuff = {
  id: 'echo-of-hero',
  label: 'Echo of Hero',
  percent: 4,
  source: 'Personal buff · active when Call of the Wild is off',
};

const PARTY_EMPRESS_PRAYER: CharacterAttackBuff = {
  id: 'empress-prayer',
  label: "Empress's Prayer",
  percent: 4,
  source: 'Party checkbox · stacks with Echo of Hero / Call of the Wild',
};

export function getCharacterAttackBuffs(
  mode: SiteMode,
  character: CharacterAttackBuffInput,
): CharacterAttackBuff[] {
  const buffs: CharacterAttackBuff[] = [];
  const jobBuff = JOB_ATTACK_BUFFS[character.jobId];
  if (jobBuff) buffs.push(jobBuff);
  if (mode === 'ironman') {
    return [...buffs, ...IRONMAN_CHARACTER_ATTACK_BUFFS];
  }
  buffs.push(
    character.hasCallOfTheWild ?? true
      ? PARTY_CALL_OF_THE_WILD
      : PERSONAL_ECHO_OF_HERO,
  );
  if (character.hasEmpressPrayer ?? true) {
    buffs.push(PARTY_EMPRESS_PRAYER);
  }
  return buffs;
}

export function getJobAttackBuffForCardJob(
  job: number | null,
): CharacterAttackBuff | null {
  if (job === null) return null;
  const jobLineId = getJobCatalogInfo(job).jobLineId;
  return jobLineId ? (JOB_ATTACK_BUFFS[jobLineId] ?? null) : null;
}

export function calculateCharacterWeaponAttackMultiplier(
  mode: SiteMode,
  character: CharacterAttackBuffInput,
): number {
  return getCharacterAttackBuffs(mode, character).reduce(
    (multiplier, buff) => multiplier * (1 + buff.percent / 100),
    1,
  );
}

/** Regular-mode Character Lookup Watt buff flags; Ironman uses fixed @buffme values. */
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

export const MAGICIAN_SPELL_POWER_INT_THRESHOLD = 10_000;

/**
 * KuroMS magician base spell power:
 * S = Total INT + 5 * Gear Matt + max(0, Total INT - 10,000)
 * Gear Matt includes equipment/buff Magic Attack and excludes Base INT.
 */
export function calculateMagicianSpellPower(
  totalInt: number,
  gearMatk: number,
): number {
  const safeInt = Number.isFinite(totalInt) ? totalInt : 0;
  const safeMatk = Number.isFinite(gearMatk) ? gearMatk : 0;
  return (
    safeInt +
    5 * safeMatk +
    Math.max(0, safeInt - MAGICIAN_SPELL_POWER_INT_THRESHOLD)
  );
}

export function getMagicianIntSpellPowerWeight(totalInt: number): number {
  return totalInt >= MAGICIAN_SPELL_POWER_INT_THRESHOLD ? 2 : 1;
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
