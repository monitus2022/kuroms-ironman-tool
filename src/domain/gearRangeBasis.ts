import type { CharacterInfoCard, CharacterInfoGearItem } from './characterInfo';
import {
  calculateWeaponAttackMultiplier,
  type WeaponAttackBuffFlags,
} from './formula';
import { getGearStatColumns, type GearRangeWeights } from './gearProgression';

export const MAPLE_WARRIOR_LEVELS = [10, 20, 30, 40, 50] as const;
export const LOOKUP_ASSUMED_MASTERY_PERCENT = 50;

export function normalizeMapleWarriorLevel(value: unknown): number {
  return MAPLE_WARRIOR_LEVELS.includes(value as (typeof MAPLE_WARRIOR_LEVELS)[number])
    ? (value as number)
    : 50;
}

export function getMapleWarriorBoostPercent(level: number): number {
  const normalized = normalizeMapleWarriorLevel(level);
  return normalized / 2;
}

function weaponMultiplierForItemId(itemId: number | null): number | null {
  if (itemId === null) return null;
  const prefix = Math.floor(itemId / 10000);
  switch (prefix) {
    case 130:
    case 131:
    case 132:
      return 4.2;
    case 140:
    case 141:
    case 142:
      return 4.6;
    case 143:
    case 144:
      return 5.0;
    case 145:
      return 3.4;
    case 146:
    case 147:
    case 133:
    case 134:
    case 149:
    case 153:
      return 3.6;
    case 148:
      return 4.8;
    default:
      return null;
  }
}

function sumItemStats(items: CharacterInfoGearItem[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const item of items) {
    for (const [key, value] of Object.entries(item.stats)) {
      if (typeof value === 'number' && Number.isFinite(value)) {
        totals[key] = (totals[key] ?? 0) + value;
      }
    }
  }
  return totals;
}

export interface LookupRangeBasisOptions {
  mapleWarriorLevel: number;
  buffs: WeaponAttackBuffFlags;
}

/**
 * Estimate average range weights from the looked-up character's public card:
 * boosted base stats + sum of displayed equipment stats, gear attack with
 * active Watt buffs, equipped weapon multiplier, and 50% assumed mastery.
 * Other passives and set bonuses are intentionally not invented.
 */
export function calculateLookupRangeWeights(
  card: CharacterInfoCard,
  options: LookupRangeBasisOptions,
): GearRangeWeights | null {
  const profile = getGearStatColumns(card);
  const primaryColumn = profile.find((column) => column.role === 'primary');
  const attackColumn = profile.find((column) => column.role === 'attack');
  // Magician damage formula is not publicly known in the tool docs.
  if (!primaryColumn || attackColumn?.key !== 'watk') return null;

  const weapon = card.equipment.gear.find((item) => item.slot === 'weapon');
  const weaponMultiplier = weaponMultiplierForItemId(weapon?.itemId ?? null);
  if (!weaponMultiplier) return null;

  const gearStats = sumItemStats([
    ...card.equipment.gear,
    ...card.equipment.cosmetic,
    ...card.equipment.pet,
  ]);
  const boostMultiplier = 1 + getMapleWarriorBoostPercent(options.mapleWarriorLevel) / 100;
  const finalStats: Record<'str' | 'dex' | 'int' | 'luk', number> = {
    str: (card.stats.str ?? 0) * boostMultiplier + (gearStats.str ?? 0),
    dex: (card.stats.dex ?? 0) * boostMultiplier + (gearStats.dex ?? 0),
    int: (card.stats.int ?? 0) * boostMultiplier + (gearStats.int ?? 0),
    luk: (card.stats.luk ?? 0) * boostMultiplier + (gearStats.luk ?? 0),
  };

  const mainKey = primaryColumn.key;
  if (
    mainKey !== 'str' &&
    mainKey !== 'dex' &&
    mainKey !== 'int' &&
    mainKey !== 'luk'
  ) {
    return null;
  }
  const secondaryKeys: Array<'str' | 'dex' | 'int' | 'luk'> =
    mainKey === 'luk'
      ? ['str', 'dex']
      : mainKey === 'str'
        ? ['dex']
        : mainKey === 'dex'
          ? ['str']
          : ['luk'];
  const mainStat = finalStats[mainKey];
  const secondaryStat = secondaryKeys.reduce(
    (sum, key) => sum + finalStats[key],
    0,
  );
  const gearAttack = gearStats.watk ?? 0;
  if (!(mainStat > 0) || !(gearAttack > 0)) return null;

  const watkMultiplier = calculateWeaponAttackMultiplier(options.buffs);
  const panelWatt = gearAttack * watkMultiplier;
  const effectiveMasteryFraction = (LOOKUP_ASSUMED_MASTERY_PERCENT * 0.9) / 100;
  const mainCoefficient =
    (weaponMultiplier * (1 + effectiveMasteryFraction)) / 2;
  const rangePerMainStat = (mainCoefficient * panelWatt) / 100;
  const rangePerSecondaryStat = panelWatt / 100;
  const rangePerPanelWatk = (mainStat * mainCoefficient + secondaryStat) / 100;
  const rangePerPreBuffWatt = rangePerPanelWatk * watkMultiplier;

  if (
    !(rangePerMainStat > 0) ||
    !(rangePerSecondaryStat > 0) ||
    !(rangePerPreBuffWatt > 0)
  ) {
    return null;
  }

  return {
    primary: rangePerMainStat,
    secondary: rangePerSecondaryStat,
    attack: rangePerPreBuffWatt,
  };
}
