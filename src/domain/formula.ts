import type { ClassDef, Num, Stats } from './types';

export const ECHO_OF_HERO_Watt_MULTIPLIER = 1.04;
export const CALL_OF_THE_WILD_Watt_MULTIPLIER = 1.1;
export const EMPRESS_PRAYER_Watt_MULTIPLIER = 1.04;
export const DEFAULT_WEAPON_ATTACK_MULTIPLIER =
  CALL_OF_THE_WILD_Watt_MULTIPLIER * EMPRESS_PRAYER_Watt_MULTIPLIER;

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
    ? CALL_OF_THE_WILD_Watt_MULTIPLIER
    : flags.hasEchoOfHero
      ? ECHO_OF_HERO_Watt_MULTIPLIER
      : 1;
  const empressBuff = flags.hasEmpressPrayer
    ? EMPRESS_PRAYER_Watt_MULTIPLIER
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
