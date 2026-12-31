import {
  calculateCharacterWeaponAttackMultiplier,
  calculateDamageRange,
  calculateMagicianSpellPower,
  toNum,
} from './formula';
import type { ScsOutcome } from './scs';
import type { SiteMode } from '../siteMode';
import type {
  CharacterState,
  ClassDef,
  WeaponDef,
} from './types';

export type ScsMetricKind = 'range' | 'spellPower';

export interface ScsMetricValue {
  value: number;
  gain: number;
  gainPercent: number;
}

export interface ScsMetricProjection {
  currentValue: number;
  nextValue: number;
  gainValue: number;
  gainPercent: number;
  addedMainStat: number;
  addedAttackValue: number;
}

export interface ScsMetricProfile {
  kind: ScsMetricKind;
  /** Lower-case noun used inside sentences, e.g. "range" / "spell power". */
  metricLabel: string;
  /** Title-case noun used in headings and table labels. */
  metricTitle: string;
  attackLabel: 'Watt' | 'Matt';
  attackInputLabel: 'Weapon attack' | 'Magic attack (Matt)';
  currentValue: number;
  /** Stable key for the inputs that affect outcome gains and projections. */
  signature: string;
  hasStats: boolean;
  supportsDpmImpact: boolean;
  valueForOutcome: (outcome: ScsOutcome) => ScsMetricValue;
  project: (
    averageAttribute: number,
    averageAttack: number,
    slots: number,
  ) => ScsMetricProjection;
}

export function createScsMetricProfile(
  character: CharacterState,
  classDef: ClassDef,
  weapon: WeaponDef,
  mode: SiteMode = 'ironman',
): ScsMetricProfile {
  const isMagician = classDef.key === 'magician';
  const attackMultiplier = calculateCharacterWeaponAttackMultiplier(
    mode,
    character,
  );
  const mainStat = toNum(character.stats[classDef.mainStat]);
  const weaponAttack = toNum(character.weaponAttack);
  const magicAttack = toNum(character.magicAttack);
  const masteryPercent = toNum(character.masteryPercent);

  if (isMagician) {
    const currentValue = calculateMagicianSpellPower(mainStat, magicAttack);
    const hasStats =
      character.stats.int !== '' &&
      character.magicAttack !== '' &&
      (mainStat > 0 || magicAttack > 0);
    const valueForTotals = (totalAttribute: number, totalAttack: number) =>
      calculateMagicianSpellPower(
        mainStat + totalAttribute,
        magicAttack + totalAttack * attackMultiplier,
      );
    return {
      kind: 'spellPower',
      metricLabel: 'spell power',
      metricTitle: 'Spell Power',
      attackLabel: 'Matt',
      attackInputLabel: 'Magic attack (Matt)',
      currentValue,
      signature: `${classDef.key}:${mainStat}:${magicAttack}:${attackMultiplier}`,
      hasStats,
      supportsDpmImpact: false,
      valueForOutcome: (outcome) => {
        const value = valueForTotals(outcome.attribute, outcome.attack);
        return {
          value,
          gain: value - currentValue,
          gainPercent:
            currentValue > 0 ? (value / currentValue - 1) * 100 : 0,
        };
      },
      project: (averageAttribute, averageAttack, slots) => {
        const safeSlots = Math.max(0, slots);
        const addedMainStat = Math.max(0, averageAttribute) * safeSlots;
        const addedAttackValue =
          Math.max(0, averageAttack) * safeSlots * attackMultiplier;
        const nextValue = calculateMagicianSpellPower(
          mainStat + addedMainStat,
          magicAttack + addedAttackValue,
        );
        return {
          currentValue,
          nextValue,
          gainValue: nextValue - currentValue,
          gainPercent:
            currentValue > 0 ? (nextValue / currentValue - 1) * 100 : 0,
          addedMainStat,
          addedAttackValue,
        };
      },
    };
  }

  const currentRange = calculateDamageRange(
    character.stats,
    classDef,
    weapon.multiplier,
    weaponAttack,
    masteryPercent,
  );
  const currentValue = currentRange.avg;
  const hasStats = weaponAttack > 0 && mainStat > 0;
  const secondaryStats = classDef.secondaryStats.reduce(
    (sum, key) => sum + toNum(character.stats[key]),
    0,
  );
  return {
    kind: 'range',
    metricLabel: 'range',
    metricTitle: 'Range',
    attackLabel: 'Watt',
    attackInputLabel: 'Weapon attack',
    currentValue,
    signature: `${classDef.key}:${classDef.mainStat}:${mainStat}:${secondaryStats}:${weaponAttack}:${weapon.multiplier}:${masteryPercent}:${attackMultiplier}`,
    hasStats,
    supportsDpmImpact: true,
    valueForOutcome: (outcome) => {
      const nextStats = {
        ...character.stats,
        [classDef.mainStat]: mainStat + outcome.attribute,
      };
      const nextRange = calculateDamageRange(
        nextStats,
        classDef,
        weapon.multiplier,
        weaponAttack + outcome.attack * attackMultiplier,
        masteryPercent,
      );
      return {
        value: nextRange.avg,
        gain: nextRange.avg - currentValue,
        gainPercent:
          currentValue > 0 ? (nextRange.avg / currentValue - 1) * 100 : 0,
      };
    },
    project: (averageAttribute, averageAttack, slots) => {
      const safeSlots = Math.max(0, slots);
      const addedMainStat = Math.max(0, averageAttribute) * safeSlots;
      const addedAttackValue =
        Math.max(0, averageAttack) * safeSlots * attackMultiplier;
      const nextStats = {
        ...character.stats,
        [classDef.mainStat]: mainStat + addedMainStat,
      };
      const nextRange = calculateDamageRange(
        nextStats,
        classDef,
        weapon.multiplier,
        weaponAttack + addedAttackValue,
        masteryPercent,
      );
      return {
        currentValue,
        nextValue: nextRange.avg,
        gainValue: nextRange.avg - currentValue,
        gainPercent:
          currentValue > 0 ? (nextRange.avg / currentValue - 1) * 100 : 0,
        addedMainStat,
        addedAttackValue,
      };
    },
  };
}

export function buildMaxPercentHelp(
  metricLabel: string,
  attackLabel: string,
): string {
  return `Percentage of the +20/10 outcome (perfect +20 main stat / +10 ${attackLabel}) ${metricLabel} increase for your saved character. Example: if +20/10 adds +100 ${metricLabel}, 90% of max accepts outcomes adding at least +90 ${metricLabel}. The same % can mean different rolls for different characters.`;
}
