import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import { calculateDpm, calculateMultipliers } from './calculator';
import {
  calculateCharacterWeaponAttackMultiplier,
  calculateDamageRange,
  calculateWeaponAttackMultiplier,
  getMagicianIntSpellPowerWeight,
  MAGICIAN_SPELL_POWER_INT_THRESHOLD,
  sumStats,
  toNum,
} from './formula';
import type { SiteMode } from '../siteMode';
import type { AppState, Mode } from './types';
import type { WeaponAttackBuffFlags } from './formula';

export interface ScsStatReferenceTier {
  id: 'below-threshold' | 'at-or-above-threshold';
  label: string;
  intWeight: number;
  valuePerMainStat: number;
  valuePerScsAttack: number;
  mainStatPerScsAttack: number;
  /** How much +1 main stat is worth in attack (SCS Matt/Watt). */
  attackPerMainStat: number;
  isCurrent: boolean;
}

export interface ScsStatReference {
  kind: 'range' | 'spellPower';
  metricLabel: string;
  metricTitle: string;
  attackLabel: 'Watt' | 'Matt';
  attackMultiplier: number;
  mainStatPerScsAttack: number;
  valuePerMainStat: number;
  valuePerScsAttack: number;
  /** Magician only: both INT scaling tiers, with the saved INT tier marked current. */
  tiers?: ScsStatReferenceTier[];
}

export function calculateScsStatReference(
  state: AppState,
  options: { buffFlags?: WeaponAttackBuffFlags; mode?: SiteMode } = {},
): ScsStatReference | null {
  const { character } = state;
  const classDef = getClassDef(character.classKey);
  if (classDef.key === 'magician') {
    const totalInt = toNum(character.stats.int);
    const gearMatt = toNum(character.magicAttack);
    if (
      character.stats.int === '' ||
      character.magicAttack === '' ||
      !(totalInt > 0 || gearMatt > 0)
    ) {
      return null;
    }
    const attackMultiplier = calculateCharacterWeaponAttackMultiplier(
      options.mode ?? 'ironman',
      character,
    );
    const intWeight = getMagicianIntSpellPowerWeight(totalInt);
    const valuePerScsAttack = 5 * attackMultiplier;
    const thresholdLabel =
      MAGICIAN_SPELL_POWER_INT_THRESHOLD.toLocaleString('en-US');
    const makeTier = (
      id: ScsStatReferenceTier['id'],
      label: string,
      tierIntWeight: number,
    ): ScsStatReferenceTier => {
      const mainStatPerScsAttack = valuePerScsAttack / tierIntWeight;
      return {
        id,
        label,
        intWeight: tierIntWeight,
        valuePerMainStat: tierIntWeight,
        valuePerScsAttack,
        mainStatPerScsAttack,
        attackPerMainStat: 1 / mainStatPerScsAttack,
        isCurrent: tierIntWeight === intWeight,
      };
    };
    const tiers: ScsStatReferenceTier[] = [
      makeTier(
        'below-threshold',
        `INT below ${thresholdLabel}`,
        1,
      ),
      makeTier(
        'at-or-above-threshold',
        `INT ${thresholdLabel} or higher`,
        2,
      ),
    ];
    return {
      kind: 'spellPower',
      metricLabel: 'spell power',
      metricTitle: 'Spell Power',
      attackLabel: 'Matt',
      attackMultiplier,
      mainStatPerScsAttack: valuePerScsAttack / intWeight,
      valuePerMainStat: intWeight,
      valuePerScsAttack,
      tiers,
    };
  }
  const reference = calculateWatkStatReference(state, options);
  if (!reference) return null;
  return {
    kind: 'range',
    metricLabel: 'range',
    metricTitle: 'Range',
    attackLabel: 'Watt',
    attackMultiplier: reference.watkMultiplier,
    mainStatPerScsAttack: reference.mainStatPerScsWatk,
    valuePerMainStat: reference.rangePerMainStat,
    valuePerScsAttack: reference.rangePerScsWatk,
  };
}

export interface WatkStatReference {
  mainStatPerScsWatk: number;
  rangePerMainStat: number;
  rangePerSecondaryStat: number;
  rangePerScsWatk: number;
  watkMultiplier: number;
  farmingDpmPerMainStat: number | null;
  farmingDpmPerScsWatk: number | null;
  bossDpmPerMainStat: number | null;
  bossDpmPerScsWatk: number | null;
}

function rotationDpm(
  state: AppState,
  mode: Mode,
  averageRange: number,
): number | null {
  const tab = mode === 'farming' ? state.farming : state.boss;
  if (tab.dpmMode !== 'calculate') return null;
  const multipliers = calculateMultipliers(
    state.bonuses,
    mode,
    state.character.critRate,
    state.character.critDamage,
  );
  const dpm = calculateDpm(averageRange, tab.skills, multipliers, mode);
  return dpm.totalDpm > 0 && Number.isFinite(dpm.totalDpm)
    ? dpm.totalDpm
    : null;
}

/**
 * Marginal Watt-to-main-stat reference at the saved character's current
 * stats. Uses the average damage-range formula (max/min midpoint), including
 * mastery, weapon multiplier, secondary stats, and active Watt buffs. When a
 * saved Farming or Boss rotation produces DPM, also returns marginal DPM gains
 * for +1 main stat and +1 SCS Watt.
 */
export function calculateWatkStatReference(
  state: AppState,
  options: { buffFlags?: WeaponAttackBuffFlags; mode?: SiteMode } = {},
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
  const rangePerSecondaryStat = weaponAttack / 100;
  const rangePerPanelWatk = (main * mainCoefficient + secondary) / 100;
  if (!(rangePerMainStat > 0) || !(rangePerPanelWatk > 0)) return null;
  const watkMultiplier = options.buffFlags
    ? calculateWeaponAttackMultiplier(options.buffFlags)
    : calculateCharacterWeaponAttackMultiplier(
        options.mode ?? 'ironman',
        character,
      );
  const rangePerScsWatk = rangePerPanelWatk * watkMultiplier;
  const mainStatPerScsWatk = rangePerScsWatk / rangePerMainStat;
  if (
    !Number.isFinite(mainStatPerScsWatk) ||
    mainStatPerScsWatk <= 0 ||
    !Number.isFinite(rangePerScsWatk)
  ) {
    return null;
  }

  const baseRange = calculateDamageRange(
    character.stats,
    classDef,
    weapon.multiplier,
    weaponAttack,
    masteryPercent,
  );
  const dpmGainsForMode = (mode: Mode) => {
    const dpm = rotationDpm(state, mode, baseRange.avg);
    if (dpm === null || !(baseRange.avg > 0)) return { main: null, watt: null };
    return {
      main: dpm * (rangePerMainStat / baseRange.avg),
      watt: dpm * (rangePerScsWatk / baseRange.avg),
    };
  };
  const farmingGains = dpmGainsForMode('farming');
  const bossGains = dpmGainsForMode('boss');

  return {
    mainStatPerScsWatk,
    rangePerMainStat,
    rangePerSecondaryStat,
    rangePerScsWatk,
    watkMultiplier,
    farmingDpmPerMainStat: farmingGains.main,
    farmingDpmPerScsWatk: farmingGains.watt,
    bossDpmPerMainStat: bossGains.main,
    bossDpmPerScsWatk: bossGains.watt,
  };
}
