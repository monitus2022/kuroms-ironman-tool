import {
  CRA_SPIRIT_IDS,
  ITEM_BY_ID,
  POOL_BY_ITEM_ID,
  SETS_BY_ITEM_ID,
  type GearSet,
  type ItemReference,
} from './data';
import type { GearStatKey } from './types';

export function statRollFor(item: ItemReference, key: GearStatKey): number | null {
  const base = item.baseStats[key] ?? 0;
  if (base <= 0) return 0;
  if (item.statRolls && key in item.statRolls) {
    const value = item.statRolls[key];
    return value === null || value === undefined ? null : value;
  }
  if (key === 'watk' || key === 'matk') {
    return item.attackRoll === null || item.attackRoll === undefined
      ? null
      : item.attackRoll;
  }
  return item.attributeRoll === null || item.attributeRoll === undefined
    ? null
    : item.attributeRoll;
}

export function baseRange(item: ItemReference, key: GearStatKey): { min: number | null; max: number | null; roll: number | null } {
  const base = item.baseStats[key] ?? 0;
  if (base <= 0) return { min: 0, max: 0, roll: 0 };
  const roll = statRollFor(item, key);
  if (roll === null) return { min: null, max: null, roll: null };
  return { min: Math.max(0, base - roll), max: base + roll, roll };
}

export function levelingMax(itemId: string, key: GearStatKey): number {
  const pool = POOL_BY_ITEM_ID.get(itemId);
  if (!pool?.leveling) return 0;
  const range = pool.leveling.perLevel[key];
  if (!range) return 0;
  let applies = true;
  if (key === 'watk' || key === 'matk') {
    applies = (ITEM_BY_ID.get(itemId)?.baseStats[key] ?? 0) > 0;
  }
  return applies ? range[1] * pool.leveling.maxLevel : 0;
}

export function absorptionMax(itemId: string, key: GearStatKey): number {
  const pool = POOL_BY_ITEM_ID.get(itemId);
  if (!pool?.absorption) return 0;
  const range = pool.absorption.perRoll[key];
  if (!range) return 0;
  if (key === 'watk' || key === 'matk') {
    const base = ITEM_BY_ID.get(itemId)?.baseStats[key] ?? 0;
    if (base <= 0) return 0;
  }
  return range[1] * pool.absorption.maxRolls;
}

export function itemSlotKey(item: ItemReference): string {
  const sets = SETS_BY_ITEM_ID.get(item.itemId) ?? [];
  const inCra = sets.some((set) => set.id === 'cra');
  switch (item.category) {
    case 'Cap':
      return 'cap';
    case 'Longcoat':
      return 'overall';
    case 'Coat':
      return inCra ? 'top' : 'overall';
    case 'Pants':
      return inCra ? 'bottom' : 'bottom';
    case 'Shoes':
      return 'shoes';
    case 'Glove':
      return 'gloves';
    case 'Cape':
      return 'cape';
    case 'Weapon':
      return 'weapon';
    case 'Shield':
      return 'shield';
    case 'Accessory':
      return item.name.includes('Shoulder') ? 'shoulder' : 'accessory';
    default:
      return item.category.toLowerCase();
  }
}

function mainStatForWeaponScroll(item: ItemReference, characterMainStat: GearStatKey): GearStatKey {
  // CRA Spirits have a small flavor stat matching one class, but players use
  // them on any job for their gear. Prime scrolling should follow the
  // character's main stat instead of the spirit's own base stat.
  if (CRA_SPIRIT_IDS.has(item.itemId)) return characterMainStat;
  const candidates: GearStatKey[] = ['str', 'dex', 'int', 'luk'];
  const nonzero = candidates.filter((key) => (item.baseStats[key] ?? 0) > 0);
  if (nonzero.includes(characterMainStat)) return characterMainStat;
  if (nonzero.length === 0) return characterMainStat;
  return nonzero.reduce((best, key) =>
    (item.baseStats[key] ?? 0) > (item.baseStats[best] ?? 0) ? key : best,
  );
}

// These items have 10 fixed upgrade slots and cannot use Golden Hammers.
const NO_HAMMER_ITEM_IDS = new Set([
  '1122440', // Mark of Naricain
  '1122441', // Evolution Pendant
  '1142513', // Evolution Lab Master
  '1802653', // Luna Crystal Key (pet equip, 8 fixed slots)
]);

interface ScrollingRule {
  perSlot: number;
  label: string;
}

interface ScrollingSlots {
  tuc: number;
  hammerSlots: number;
  slots: number;
}

export function scrollingSlots(item: ItemReference): ScrollingSlots {
  const tuc = item.tuc ?? 0;
  if (tuc <= 0) return { tuc: 0, hammerSlots: 0, slots: 0 };
  const hammerSlots = NO_HAMMER_ITEM_IDS.has(item.itemId) ? 0 : 2;
  return { tuc, hammerSlots, slots: tuc + hammerSlots };
}

export function scrollingRuleForStat(
  item: ItemReference,
  key: GearStatKey,
  characterMainStat: GearStatKey,
  isSuperior: boolean,
  sets: GearSet[],
): ScrollingRule {
  const setIds = new Set(sets.map((set) => set.id));
  const mainStat = mainStatForWeaponScroll(item, characterMainStat);
  const isAllStat = key === 'str' || key === 'dex' || key === 'int' || key === 'luk';
  const isAttack = key === 'watk' || key === 'matk';
  const baseHasWatk = (item.baseStats.watk ?? 0) > 0;
  const baseHasMatk = (item.baseStats.matk ?? 0) > 0;
  const baseHasAttack = baseHasWatk || baseHasMatk;
  const isVonLeonOrEmpress =
    setIds.has('von-leon') || setIds.has('empress');
  const attackValue = (perSlot: number) => {
    if (key === 'watk') return baseHasWatk ? perSlot : 0;
    if (key === 'matk') return baseHasMatk ? perSlot : 0;
    return 0;
  };
  const allOrAttack = (
    allPerSlot: number,
    attackPerSlot: number,
    label: string,
  ): ScrollingRule => {
    if (isAllStat) return { perSlot: allPerSlot, label };
    if (isAttack) return { perSlot: attackValue(attackPerSlot), label };
    return { perSlot: 0, label };
  };

  if (item.itemId === '1802653') {
    return allOrAttack(
      6,
      6,
      'Scroll for Pet Equip. for All Stats and Attack 100% (+1–6 all stats / Watt-Matt per slot; +6 max)',
    );
  }
  if (item.itemId === '1122076') {
    return allOrAttack(
      20,
      5,
      'Chaos Dragon Stone Scroll 100% (+20 all stats / +5 Watt-Matt per slot)',
    );
  }
  if (item.itemId === '1122150') {
    return allOrAttack(
      25,
      10,
      'Fragment of Distorted Time (+25 all stats / +10 Watt-Matt per slot)',
    );
  }
  if (item.itemId === '1122267') {
    return allOrAttack(
      30,
      12,
      'Advanced Gollux Scroll (+30 all stats / +12 Watt-Matt per slot)',
    );
  }
  if (isSuperior) {
    if (item.itemId === '1032223') {
      return allOrAttack(
        20,
        10,
        "Forest's Earring Scroll (+20 all stats / +10 Watt-Matt per slot)",
      );
    }
    if (item.category === 'Glove' && setIds.has('tyrant')) {
      return allOrAttack(
        20,
        10,
        "Tyrant's Glove Scroll (+20 all stats / +10 Watt-Matt per slot)",
      );
    }
    if (item.category === 'Glove' && setIds.has('absolab')) {
      return allOrAttack(
        20,
        10,
        "AbsoLab's Glove Scroll (+20 all stats / +10 Watt-Matt per slot)",
      );
    }
    if (item.category === 'Weapon' && setIds.has('cra')) {
      return allOrAttack(
        20,
        10,
        'Fafnir Weapon Scroll (+20 all stats / +10 Watt-Matt per slot)',
      );
    }
    if (item.category === 'Weapon' && setIds.has('absolab')) {
      return allOrAttack(
        20,
        10,
        'AbsoLab Weapon Scroll (+20 all stats / +10 Watt-Matt per slot)',
      );
    }
    if (isAllStat) {
      return key === mainStat
        ? {
            perSlot: 20,
            label: 'Superior Chaos Scroll (chosen main stat +20 max per slot)',
          }
        : {
            perSlot: 0,
            label: 'Superior Chaos Scroll (does not add this stat)',
          };
    }
    if (isAttack) {
      return baseHasAttack
        ? {
            perSlot: 10,
            label: 'Superior Chaos Scroll (attack +10 max per slot)',
          }
        : {
            perSlot: 0,
            label: 'No attack stat on base item',
          };
    }
    return { perSlot: 0, label: 'Superior Chaos Scroll (does not add this stat)' };
  }
  if (isVonLeonOrEmpress) {
    if (item.category === 'Weapon') {
      if (item.itemId.startsWith('134')) {
        return allOrAttack(
          6,
          6,
          'Athena Pierce Katara scroll (+6 all stats / +6 Watt per slot)',
        );
      }
      if (key === mainStat) {
        return {
          perSlot: 6,
          label: 'Athena Pierce weapon scroll (+6 main stat per slot)',
        };
      }
      if (isAttack) {
        const isMagicWeapon = mainStat === 'int';
        if ((isMagicWeapon && key === 'matk') || (!isMagicWeapon && key === 'watk')) {
          return {
            perSlot: 6,
            label: 'Athena Pierce weapon scroll (+6 Watt/Matt per slot)',
          };
        }
      }
      return {
        perSlot: 0,
        label: 'Athena Pierce weapon scroll (main stat / attack only)',
      };
    }
    if (item.category === 'Shield' && setIds.has('empress')) {
      return allOrAttack(
        6,
        6,
        'Athena Pierce shield scroll (+6 all stats / +6 Watt-Matt per slot)',
      );
    }
    if (item.category === 'Glove') {
      return allOrAttack(
        5,
        5,
        "Ruin's Gloves Scroll (+5 all stats / +5 Watt-Matt per slot)",
      );
    }
  }
  if (item.itemId === '1032227') {
    return allOrAttack(
      5,
      5,
      "Ruin's Earrings Scroll (+5 all stats / +5 Watt-Matt per slot)",
    );
  }
  return allOrAttack(
    7,
    7,
    'Miraculous Chaos Scroll max (+7 all stats / +7 Watt-Matt per slot)',
  );
}
