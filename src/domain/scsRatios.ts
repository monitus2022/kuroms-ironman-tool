import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import { calculateWeaponAttackMultiplier, sumStats, toNum } from './formula';
import type { AppState } from './types';

export interface WatkStatReference {
  mainStatPerScsWatk: number;
  rangePerMainStat: number;
  rangePerScsWatk: number;
  watkMultiplier: number;
}

/**
 * Marginal WATK-to-main-stat reference at the saved character's current
 * stats. Uses the average damage-range formula (max/min midpoint), including
 * mastery, weapon multiplier, secondary stats, and active WATK buffs.
 */
export function calculateWatkStatReference(
  state: AppState,
): WatkStatReference | null {
  const { character } = state;
  const classDef = getClassDef(character.classKey);
  const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
  const main = toNum(character.stats[classDef.mainStat]);
  const secondary = sumStats(character.stats, classDef.secondaryStats);
  const weaponAttack = toNum(character.weaponAttack);
  const masteryPercent = toNum(character.masteryPercent);
  if (!(main > 0) || !(weaponAttack > 0) || !(masteryPercent > 0)) return null;

  const effectiveMastery = (masteryPercent * 0.9) / 100;
  const mainCoefficient = weapon.multiplier * (1 + effectiveMastery) / 2;
  const rangePerMainStat = (mainCoefficient * weaponAttack) / 100;
  const rangePerPanelWatk = (main * mainCoefficient + secondary) / 100;
  if (!(rangePerMainStat > 0) || !(rangePerPanelWatk > 0)) return null;
  const watkMultiplier = calculateWeaponAttackMultiplier(character);
  const rangePerScsWatk = rangePerPanelWatk * watkMultiplier;
  const mainStatPerScsWatk = rangePerScsWatk / rangePerMainStat;
  if (
    !Number.isFinite(mainStatPerScsWatk) ||
    mainStatPerScsWatk <= 0 ||
    !Number.isFinite(rangePerScsWatk)
  ) {
    return null;
  }
  return {
    mainStatPerScsWatk,
    rangePerMainStat,
    rangePerScsWatk,
    watkMultiplier,
  };
}
