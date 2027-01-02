import itemReferencesJson from '../../../data/curated/item-references.json';
import gearsetItemsJson from '../../../data/curated/gearset_items.json';
import fusingJson from '../../../data/curated/fusing.json';
import gearRngJson from '../../../data/curated/gear-rng.json';
import bossProgressionJson from '../../../data/curated/boss-progression.json';
import nonBossProgressionJson from '../../../data/curated/non-boss-progression.json';
import superiorItemsJson from '../../../data/curated/superior-items.json';
import type { GearPrimaryStat, GearStatKey } from './types';

export const GEAR_STAT_LABELS: Record<GearStatKey, string> = {
  str: 'STR',
  dex: 'DEX',
  int: 'INT',
  luk: 'LUK',
  watk: 'Watt',
  matk: 'Matt',
};

export const DEFAULT_SECONDARY_STAT: Record<GearPrimaryStat, GearPrimaryStat> = {
  str: 'dex',
  dex: 'str',
  int: 'luk',
  luk: 'dex',
};

export const GEAR_STAT_ORDER: Record<GearStatKey, number> = {
  str: 0,
  dex: 1,
  int: 2,
  luk: 3,
  watk: 4,
  matk: 5,
};

export interface ItemReference {
  itemId: string;
  name: string;
  category: string;
  reqLevel?: number;
  reqJob?: number | null;
  reqStats?: Partial<Record<GearPrimaryStat, number | null>> | null;
  tuc?: number;
  baseStats: Record<string, number>;
  attributeRoll?: number | null;
  attackRoll?: number | null;
  statRolls?: Partial<Record<GearStatKey, number>> | null;
  description?: string;
  wzSource?: string;
}

export interface GearRngPool {
  id: string;
  itemIds: string[];
  leveling?: {
    maxLevel: number;
    perLevel: Record<string, [number, number]>;
  };
  absorption?: {
    maxRolls: number;
    perRoll: Record<string, [number, number]>;
  };
}

export interface CraftingGemRule {
  id: string;
  label: string;
  stats: Record<string, [number, number]>;
}

export interface CraftingRules {
  itemIds?: string[];
  gems?: CraftingGemRule[];
  productionStimulator?: {
    label?: string;
    stats: Record<string, [number, number]>;
  };
}

export interface GearSet {
  id: string;
  label: string;
  itemIds: string[];
}

export interface FusionRule {
  id: string;
  fromSet: string;
  toSet: string;
  allowedSourceSlots?: string[];
  slotMapping: Record<string, string>;
  weaponClassMustMatch?: boolean;
}

export interface BossProgressionEntry {
  id: string;
  name: string;
  mobIds: string[];
  order: number;
  keyItemIds: string[];
  progressionStage?: boolean;
  upcoming?: boolean;
}

export interface BossProgressionData {
  bosses: BossProgressionEntry[];
  itemNames?: Record<string, string>;
}

export interface NonBossProgressionEntry {
  itemId: string;
  timelineNodeId: string | null;
  timingLabel: string;
  obtainedBy: string;
}

export const ITEM_REFERENCES =
  (itemReferencesJson as unknown as { items: ItemReference[] }).items;
export const ITEM_BY_ID = new Map(ITEM_REFERENCES.map((item) => [item.itemId, item]));
export const GEAR_SETS =
  (gearsetItemsJson as unknown as { sets: GearSet[] }).sets;
export const FUSIONS =
  (fusingJson as unknown as { fusions: FusionRule[] }).fusions;
export const BOSS_PROGRESSION_DATA =
  bossProgressionJson as unknown as BossProgressionData;
export const BOSSES = BOSS_PROGRESSION_DATA.bosses;
export const PROGRESSION_ITEM_NAMES = BOSS_PROGRESSION_DATA.itemNames ?? {};
export const NON_BOSS_PROGRESSION = (
  nonBossProgressionJson as unknown as { items: NonBossProgressionEntry[] }
).items;
export const SUPERIOR_IDS = new Set(
  (superiorItemsJson as unknown as { items: Array<{ itemId: string }> }).items.map(
    (item) => item.itemId,
  ),
);
export const POOLS = (gearRngJson as unknown as { pools: GearRngPool[] }).pools;
export const POOL_BY_ITEM_ID = new Map<string, GearRngPool>();
for (const pool of POOLS) {
  for (const itemId of pool.itemIds) {
    POOL_BY_ITEM_ID.set(itemId, pool);
  }
}
export const CRAFTING_RULES = (
  gearRngJson as unknown as { rules?: { crafting?: CraftingRules } }
).rules?.crafting;
export const MAKER_CRAFTED_IDS = new Set(CRAFTING_RULES?.itemIds ?? []);
export const CRAFTING_GEMS_BY_ID = new Map(
  (CRAFTING_RULES?.gems ?? []).map((gem) => [gem.id, gem]),
);
export const STAT_CRYSTAL_BY_MAIN_STAT: Record<GearPrimaryStat, string> = {
  str: 'advanced-power-crystal',
  dex: 'advanced-dex-crystal',
  int: 'advanced-wisdom-crystal',
  luk: 'advanced-luk-crystal',
};
export const SETS_BY_ITEM_ID = new Map<string, GearSet[]>();
for (const set of GEAR_SETS) {
  for (const itemId of set.itemIds) {
    const list = SETS_BY_ITEM_ID.get(itemId) ?? [];
    list.push(set);
    SETS_BY_ITEM_ID.set(itemId, list);
  }
}
export const SET_BY_ID = new Map(GEAR_SETS.map((set) => [set.id, set]));

export const SORTED_BOSSES = [...BOSSES].sort((a, b) => a.order - b.order);
export const PROGRESSION_BOSSES = SORTED_BOSSES.filter(
  (boss) => boss.progressionStage !== false,
);
export const BOSS_BY_ORDER = new Map(
  PROGRESSION_BOSSES.map((boss) => [boss.order, boss]),
);

export const ITEM_STAGE_ORDER = new Map<string, number>();
for (const boss of PROGRESSION_BOSSES) {
  for (const itemId of boss.keyItemIds) {
    if (!ITEM_STAGE_ORDER.has(itemId) && ITEM_BY_ID.has(itemId)) {
      ITEM_STAGE_ORDER.set(itemId, boss.order);
    }
  }
}
const SET_STAGE_ORDER: Record<string, number> = {
  'von-leon': 5,
  empress: 6,
  tyrant: 9,
};
export const ABSOLAB_LOTUS_CATEGORIES = new Set(['Cape', 'Shoes', 'Glove']);
export const CRA_SPIRIT_IDS = new Set(['1922100', '1922101', '1922102', '1922103']);
for (const set of GEAR_SETS) {
  if (set.id === 'cra') {
    // CRA pieces come from specific CRA bosses:
    // hats = Crimson Queen, coats/tops = Von Bon, pants/bottoms = Chaos Pierre, weapons = Chaos Vellum.
    for (const itemId of set.itemIds) {
      const item = ITEM_BY_ID.get(itemId);
      if (!item) continue;
      const order =
        item.category === 'Cap'
          ? 10
          : item.category === 'Coat'
            ? 11
            : item.category === 'Pants'
              ? 12
              : item.category === 'Weapon'
                ? 13
                : undefined;
      if (order !== undefined) ITEM_STAGE_ORDER.set(itemId, order);
    }
    continue;
  }
  if (set.id === 'absolab') {
    // Absolab checklist items are split by stage: capes/shoes/gloves count
    // toward Lotus (order 14), while hats/overalls/weapons/shoulders count
    // toward Damien (order 15). Acquisition method is intentionally ignored.
    for (const itemId of set.itemIds) {
      const item = ITEM_BY_ID.get(itemId);
      const order = item && ABSOLAB_LOTUS_CATEGORIES.has(item.category) ? 14 : 15;
      ITEM_STAGE_ORDER.set(itemId, order);
    }
    continue;
  }
  const order = SET_STAGE_ORDER[set.id];
  if (order === undefined) continue;
  for (const itemId of set.itemIds) {
    ITEM_STAGE_ORDER.set(itemId, order);
  }
}
