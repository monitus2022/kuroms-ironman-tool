import type { ClassDef, ClassKey, StatKey, WeaponDef } from '../domain/types';

export const CLASSES: ClassDef[] = [
  {
    key: 'warrior',
    name: 'Warrior',
    mainStat: 'str',
    secondaryStats: ['dex'],
    powerPrimary: 'str',
    powerSecondary: 'dex',
    weapons: [
      { id: 'warrior-1h-sword', name: '1H Sword', multiplier: 4.2 },
      { id: 'warrior-1h-axe', name: '1H Axe', multiplier: 4.2 },
      { id: 'warrior-1h-blunt', name: '1H Blunt', multiplier: 4.2 },
      { id: 'warrior-2h-sword', name: '2H Sword', multiplier: 4.6 },
      { id: 'warrior-2h-axe', name: '2H Axe', multiplier: 4.6 },
      { id: 'warrior-2h-blunt', name: '2H Blunt', multiplier: 4.6 },
      { id: 'warrior-spear', name: 'Spear', multiplier: 5.0 },
      { id: 'warrior-polearm', name: 'Polearm', multiplier: 5.0 },
      { id: 'warrior-dagger', name: 'Dagger (non-Thief)', multiplier: 4.0 },
    ],
  },
  {
    key: 'magician',
    name: 'Magician',
    mainStat: 'int',
    secondaryStats: [],
    powerPrimary: 'int',
    powerSecondary: 'int',
    // Spell Power does not use a weapon multiplier; Wand/Staff are tracked for
    // character identity and summary display only.
    weapons: [
      { id: 'magician-wand', name: 'Wand', multiplier: 1 },
      { id: 'magician-staff', name: 'Staff', multiplier: 1 },
    ],
  },
  {
    key: 'bowman',
    name: 'Bowman',
    mainStat: 'dex',
    secondaryStats: ['str'],
    powerPrimary: 'dex',
    powerSecondary: 'str',
    weapons: [
      { id: 'bowman-bow', name: 'Bow', multiplier: 3.4 },
      { id: 'bowman-crossbow', name: 'Crossbow', multiplier: 3.6 },
    ],
  },
  {
    key: 'thief',
    name: 'Thief',
    mainStat: 'luk',
    secondaryStats: ['str', 'dex'],
    powerPrimary: 'luk',
    powerSecondary: 'dex',
    weapons: [
      { id: 'thief-claw', name: 'Claw', multiplier: 3.6 },
      { id: 'thief-dagger', name: 'Dagger (Thief)', multiplier: 3.6 },
      { id: 'thief-cane', name: 'Cane (Phantom)', multiplier: 3.6 },
    ],
  },
  {
    key: 'pirateMelee',
    name: 'Pirate (Melee)',
    mainStat: 'str',
    secondaryStats: ['dex'],
    powerPrimary: 'str',
    powerSecondary: 'dex',
    weapons: [{ id: 'pirate-knuckle', name: 'Knuckle', multiplier: 4.8 }],
  },
  {
    key: 'pirateRanged',
    name: 'Pirate (Ranged)',
    mainStat: 'dex',
    secondaryStats: ['str'],
    powerPrimary: 'dex',
    powerSecondary: 'str',
    weapons: [
      { id: 'pirate-gun', name: 'Gun', multiplier: 3.6 },
      { id: 'pirate-hand-cannon', name: 'Hand Cannon', multiplier: 3.6 },
    ],
  },
];

export function getClassDef(key: ClassKey): ClassDef {
  return CLASSES.find((c) => c.key === key) ?? CLASSES[0];
}

export function isMagicianClassKey(classKey: ClassKey): boolean {
  return classKey === 'magician';
}

export function getWeaponWithMultiplier(classKey: ClassKey, weaponId: string): WeaponDef {
  const classDef = getClassDef(classKey);
  return classDef.weapons.find((w) => w.id === weaponId) ?? classDef.weapons[0];
}

const WARRIOR_OFFHAND_WEAPONS = new Set([
  'warrior-1h-sword',
  'warrior-1h-axe',
  'warrior-1h-blunt',
  'warrior-dagger',
]);

export function allowsPowerOffHandExclusions(
  classKey: ClassKey,
  weaponId: string,
): boolean {
  if (classKey === 'thief') return weaponId === 'thief-dagger';
  if (classKey === 'warrior') return WARRIOR_OFFHAND_WEAPONS.has(weaponId);
  return false;
}

export const STAT_LABELS: Record<StatKey, string> = {
  str: 'STR',
  dex: 'DEX',
  int: 'INT',
  luk: 'LUK',
};
