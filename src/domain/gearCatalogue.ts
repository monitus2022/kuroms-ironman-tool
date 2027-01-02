import {
  BOSSES,
  GEAR_STAT_LABELS,
  ITEM_BY_ID,
  ITEM_REFERENCES,
  ITEM_STAGE_ORDER,
  NON_BOSS_PROGRESSION,
  SETS_BY_ITEM_ID,
  SUPERIOR_IDS,
  type ItemReference,
  type NonBossProgressionEntry,
} from './gearProgression/data';
import { baseRange, scrollingSlots } from './gearProgression/rules';
import { getGearItemPrimeValues } from './gearProgression/prime';
import {
  buildGearPrimeStages,
  GEAR_PRIME_STAGE_DEFINITIONS,
} from './gearProgression/primeStages';
import type {
  GearPrimaryStat,
  GearPrimeBreakdown,
  GearPrimeComponentKey,
  GearPrimeStage,
  GearPrimeStageKey,
  GearStatKey,
} from './gearProgression/types';

export type GearCatalogueClassKey =
  | 'common'
  | 'warrior'
  | 'magician'
  | 'bowman'
  | 'thief'
  | 'pirate';

export const GEAR_CATALOGUE_CLASS_ORDER: GearCatalogueClassKey[] = [
  'common',
  'warrior',
  'magician',
  'bowman',
  'thief',
  'pirate',
];

export const GEAR_CATALOGUE_CLASS_LABELS: Record<GearCatalogueClassKey, string> = {
  common: 'All Classes',
  warrior: 'Warrior',
  magician: 'Magician',
  bowman: 'Bowman',
  thief: 'Thief',
  pirate: 'Pirate',
};

export type GearCatalogueItemCategoryGroup =
  | 'weapon'
  | 'armor'
  | 'accessory'
  | 'other';

const ITEM_CATEGORY_GROUP_ORDER: Record<
  GearCatalogueItemCategoryGroup,
  number
> = {
  weapon: 0,
  armor: 1,
  accessory: 2,
  other: 3,
};

const ITEM_CATEGORY_GROUP_LABELS: Record<
  GearCatalogueItemCategoryGroup,
  string
> = {
  weapon: 'Weapons',
  armor: 'Armor',
  accessory: 'Accessories',
  other: 'Other Gear',
};

export function getGearCatalogueItemCategoryGroup(
  category: string,
): GearCatalogueItemCategoryGroup {
  if (category === 'Weapon' || category === 'Shield') return 'weapon';
  if (
    category === 'Accessory' ||
    category === 'Ring' ||
    category === 'PetEquip'
  ) {
    return 'accessory';
  }
  if (
    category === 'Cap' ||
    category === 'Coat' ||
    category === 'Longcoat' ||
    category === 'Pants' ||
    category === 'Shoes' ||
    category === 'Glove' ||
    category === 'Cape'
  ) {
    return 'armor';
  }
  return 'other';
}

const REQ_JOB_CLASS_BITS: Array<[number, GearCatalogueClassKey]> = [
  [1, 'warrior'],
  [2, 'magician'],
  [4, 'bowman'],
  [8, 'thief'],
  [16, 'pirate'],
];

export function getGearCatalogueClassKeys(
  reqJob: number | null | undefined,
): GearCatalogueClassKey[] {
  if (!reqJob) return ['common'];
  const keys = REQ_JOB_CLASS_BITS.filter(([bit]) => (reqJob & bit) !== 0).map(
    ([, key]) => key,
  );
  return keys.length > 0 ? keys : ['common'];
}

const ITEM_CATEGORY_LABELS_BY_PREFIX: Record<string, string> = {
  '100': 'Hat',
  '101': 'Face Accessory',
  '102': 'Eye Accessory',
  '103': 'Earrings',
  '104': 'Top',
  '105': 'Overall',
  '106': 'Bottom',
  '107': 'Shoes',
  '108': 'Gloves',
  '109': 'Shield',
  '110': 'Cape',
  '111': 'Ring',
  '112': 'Pendant',
  '113': 'Belt',
  '114': 'Medal',
  '115': 'Shoulder',
  '116': 'Pocket Item',
  '118': 'Badge',
  '119': 'Emblem',
  '120': 'Totem',
  '166': 'Android',
  '167': 'Android Heart',
  '180': 'Pet Equip',
  '191': 'Saddle / Spirit',
  '192': 'Saddle / Spirit',
};

export function getGearCatalogueDisplayCategory(
  itemId: string,
  category: string,
): string {
  return ITEM_CATEGORY_LABELS_BY_PREFIX[itemId.slice(0, 3)] ?? category;
}

export function cleanItemDescription(description: string | undefined): string {
  return (description ?? '')
    .replace(/#[A-Za-z0-9]/g, '')
    .replace(/#/g, '')
    .trim();
}

interface BossSource {
  id: string;
  name: string;
  order: number;
}

const BOSSES_BY_ITEM_ID = new Map<string, BossSource[]>();
for (const boss of BOSSES) {
  for (const itemId of boss.keyItemIds) {
    const list = BOSSES_BY_ITEM_ID.get(itemId) ?? [];
    list.push({ id: boss.id, name: boss.name, order: boss.order });
    BOSSES_BY_ITEM_ID.set(itemId, list);
  }
}

const NON_BOSS_BY_ITEM_ID = new Map<string, NonBossProgressionEntry[]>();
for (const entry of NON_BOSS_PROGRESSION) {
  const list = NON_BOSS_BY_ITEM_ID.get(entry.itemId) ?? [];
  list.push(entry);
  NON_BOSS_BY_ITEM_ID.set(entry.itemId, list);
}

const SET_ORDER: Record<string, number> = {
  'von-leon': 1,
  empress: 2,
  tyrant: 3,
  cra: 4,
  absolab: 5,
};

export type GearCatalogueGroupKind = 'set' | 'boss' | 'nonBoss' | 'other';

export type GearCatalogueSourceCategory = 'crafted' | 'bossDrop' | 'nonBoss';

export const GEAR_CATALOGUE_SOURCE_CATEGORY_ORDER: GearCatalogueSourceCategory[] =
  ['crafted', 'bossDrop', 'nonBoss'];

export const GEAR_CATALOGUE_SOURCE_CATEGORY_LABELS: Record<
  GearCatalogueSourceCategory,
  string
> = {
  crafted: 'Crafted',
  bossDrop: 'Boss drops',
  nonBoss: 'Non-boss',
};

const SOURCE_CATEGORY_ORDER: Record<GearCatalogueSourceCategory, number> = {
  crafted: 0,
  bossDrop: 1,
  nonBoss: 2,
};

interface ResolvedGroup {
  id: string;
  label: string;
  series: string;
  kind: GearCatalogueGroupKind;
  sourceCategory: GearCatalogueSourceCategory;
  order: number;
}

function getBossSourcesForItem(item: ItemReference): BossSource[] {
  const mapped = BOSSES_BY_ITEM_ID.get(item.itemId) ?? [];
  if (mapped.length > 0) return mapped;
  const prefixBoss = BOSSES.find((candidate) =>
    item.name.toLowerCase().startsWith(`${candidate.name.toLowerCase()}'s `),
  );
  return prefixBoss
    ? [{ id: prefixBoss.id, name: prefixBoss.name, order: prefixBoss.order }]
    : [];
}

const CRAFTED_SET_BOSS_SOURCES: Record<
  string,
  (item: ItemReference) => string[]
> = {
  'von-leon': () => ['Von Leon', 'Pink Bean'],
  empress: () => ['Cygnus', 'Von Leon'],
  tyrant: () => ['Magnus', 'Cygnus'],
  cra: (item) => {
    if (item.category === 'Cap') return ['Crimson Queen'];
    if (item.category === 'Coat') return ['Von Bon'];
    if (item.category === 'Pants') return ['Chaos Pierre'];
    if (item.category === 'Weapon') return ['Chaos Vellum'];
    return ['Chaos Root Abyss'];
  },
  absolab: (item) => {
    if (
      item.category === 'Cape' ||
      item.category === 'Shoes' ||
      item.category === 'Glove'
    ) {
      return ['Lotus', 'Chaos Vellum'];
    }
    return ['Lotus', 'Damien'];
  },
};

function getCraftedBossSources(item: ItemReference): string[] {
  const sets = SETS_BY_ITEM_ID.get(item.itemId) ?? [];
  if (sets.length === 0) return [];
  return CRAFTED_SET_BOSS_SOURCES[sets[0].id]?.(item) ?? [];
}

function bossGroup(boss: BossSource): ResolvedGroup {
  return {
    id: `boss-${boss.id}`,
    label: boss.name,
    series: boss.name,
    kind: 'boss',
    sourceCategory: 'bossDrop',
    order: boss.order,
  };
}

function splitBossGroupByCategory(
  base: ResolvedGroup,
  item: ItemReference,
): ResolvedGroup {
  if (base.kind !== 'set' && base.kind !== 'boss') return base;
  const categoryGroup = getGearCatalogueItemCategoryGroup(item.category);
  return {
    id: `${base.id}-${categoryGroup}`,
    label: `${base.label} ${ITEM_CATEGORY_GROUP_LABELS[categoryGroup]}`,
    series: base.series,
    kind: base.kind,
    sourceCategory: base.sourceCategory,
    order: base.order * 10 + ITEM_CATEGORY_GROUP_ORDER[categoryGroup],
  };
}

function resolveGroup(item: ItemReference): ResolvedGroup {
  const boss = getBossSourcesForItem(item)[0] ?? null;
  if (boss) return splitBossGroupByCategory(bossGroup(boss), item);

  const sets = SETS_BY_ITEM_ID.get(item.itemId) ?? [];
  if (sets.length > 0) {
    const set = sets[0];
    return splitBossGroupByCategory(
      {
        id: `set-${set.id}`,
        label: set.label,
        series: set.label,
        kind: 'set',
        sourceCategory: 'crafted',
        order: SET_ORDER[set.id] ?? 99,
      },
      item,
    );
  }

  if (NON_BOSS_BY_ITEM_ID.has(item.itemId)) {
    return {
      id: 'non-boss-upgrades',
      label: 'Non-boss upgrades',
      series: 'Non-boss',
      kind: 'nonBoss',
      sourceCategory: 'nonBoss',
      order: 0,
    };
  }

  return {
    id: 'other-curated-gear',
    label: 'Other curated gear',
    series: 'Non-boss',
    kind: 'other',
    sourceCategory: 'nonBoss',
    order: 1,
  };
}

const CLASS_DEFAULT_MAIN_STAT: Partial<
  Record<GearCatalogueClassKey, GearPrimaryStat>
> = {
  warrior: 'str',
  magician: 'int',
  bowman: 'dex',
  thief: 'luk',
};

export function getGearCatalogueDefaultMainStat(
  entry: GearCatalogueEntry,
): GearPrimaryStat {
  const nonCommonClasses = entry.classKeys.filter((key) => key !== 'common');
  if (nonCommonClasses.length === 1) {
    const mapped = CLASS_DEFAULT_MAIN_STAT[nonCommonClasses[0]];
    if (mapped) return mapped;
  }
  const item = ITEM_BY_ID.get(entry.itemId);
  if (item) {
    const keys: GearPrimaryStat[] = ['str', 'dex', 'int', 'luk'];
    let best: GearPrimaryStat = 'str';
    let bestValue = item.baseStats[best] ?? 0;
    for (const key of keys.slice(1)) {
      const value = item.baseStats[key] ?? 0;
      if (value > bestValue) {
        best = key;
        bestValue = value;
      }
    }
    if (bestValue > 0) return best;
  }
  return 'str';
}

export interface GearCatalogueEntry {
  itemId: string;
  name: string;
  category: string;
  categoryLabel: string;
  series: string;
  sourceCategory: GearCatalogueSourceCategory;
  sourceCategoryLabel: string;
  iconPath: string;
  reqLevel: number | null;
  reqJob: number | null;
  reqStats: Record<'str' | 'dex' | 'int' | 'luk', number | null>;
  classKeys: GearCatalogueClassKey[];
  classLabels: string[];
  groupId: string;
  groupLabel: string;
  groupKind: GearCatalogueGroupKind;
  classKey: GearCatalogueClassKey;
  sets: Array<{ id: string; label: string }>;
  sourceLabels: string[];
  isSuperior: boolean;
  isFusible: boolean;
  canScroll: boolean;
  tuc: number;
  hammerSlots: number;
  totalSlots: number;
  description: string;
}

export interface GearCatalogueClassGroup {
  key: GearCatalogueClassKey;
  label: string;
  items: GearCatalogueEntry[];
}

export interface GearCatalogueGroup {
  id: string;
  label: string;
  series: string;
  kind: GearCatalogueGroupKind;
  sourceCategory: GearCatalogueSourceCategory;
  classes: GearCatalogueClassGroup[];
  itemCount: number;
}

export interface GearCatalogue {
  groups: GearCatalogueGroup[];
  entries: GearCatalogueEntry[];
  byId: Map<string, GearCatalogueEntry>;
}

function buildEntry(item: ItemReference): GearCatalogueEntry {
  const sets = (SETS_BY_ITEM_ID.get(item.itemId) ?? []).map((set) => ({
    id: set.id,
    label: set.label,
  }));
  const group = resolveGroup(item);
  const classKeys = getGearCatalogueClassKeys(item.reqJob);
  const classKey: GearCatalogueClassKey =
    classKeys.length === 1 ? classKeys[0] : 'common';
  const slots = scrollingSlots(item);
  const sourceLabels: string[] = [];
  if (group.sourceCategory === 'bossDrop') {
    for (const boss of getBossSourcesForItem(item)) {
      sourceLabels.push(`Boss: ${boss.name}`);
    }
  } else if (group.sourceCategory === 'crafted') {
    const bossNames = getCraftedBossSources(item);
    if (bossNames.length > 0) {
      sourceLabels.push(`Boss: ${bossNames.join(' + ')}`);
    }
  } else {
    for (const source of NON_BOSS_BY_ITEM_ID.get(item.itemId) ?? []) {
      sourceLabels.push(`${source.timingLabel} — ${source.obtainedBy}`);
    }
  }

  return {
    itemId: item.itemId,
    name: item.name,
    category: item.category,
    categoryLabel: getGearCatalogueDisplayCategory(item.itemId, item.category),
    series: group.series,
    sourceCategory: group.sourceCategory,
    sourceCategoryLabel:
      GEAR_CATALOGUE_SOURCE_CATEGORY_LABELS[group.sourceCategory],
    iconPath: `/item-icons/${item.itemId}.png`,
    reqLevel: item.reqLevel ?? null,
    reqJob: item.reqJob ?? null,
    reqStats: {
      str: item.reqStats?.str ?? null,
      dex: item.reqStats?.dex ?? null,
      int: item.reqStats?.int ?? null,
      luk: item.reqStats?.luk ?? null,
    },
    classKeys,
    classLabels: classKeys.map((key) => GEAR_CATALOGUE_CLASS_LABELS[key]),
    groupId: group.id,
    groupLabel: group.label,
    groupKind: group.kind,
    classKey,
    sets,
    sourceLabels,
    isSuperior: SUPERIOR_IDS.has(item.itemId),
    isFusible: Boolean(getGearItemPrimeValues(item.itemId, 'str')?.fusible),
    canScroll: slots.slots > 0,
    tuc: slots.tuc,
    hammerSlots: slots.hammerSlots,
    totalSlots: slots.slots,
    description: cleanItemDescription(item.description),
  };
}

export function buildGearCatalogue(): GearCatalogue {
  const entries = ITEM_REFERENCES.map(buildEntry).sort((a, b) =>
    a.name.localeCompare(b.name) || a.itemId.localeCompare(b.itemId),
  );
  const groupMeta = new Map<string, ResolvedGroup>();
  for (const item of ITEM_REFERENCES) {
    const group = resolveGroup(item);
    if (!groupMeta.has(group.id)) groupMeta.set(group.id, group);
  }
  const groupsById = new Map<string, GearCatalogueGroup>();
  for (const entry of entries) {
    const meta = groupMeta.get(entry.groupId) ?? {
      id: entry.groupId,
      label: entry.groupLabel,
      series: entry.series,
      kind: entry.groupKind,
      sourceCategory: entry.sourceCategory,
      order: 99,
    };
    let group = groupsById.get(meta.id);
    if (!group) {
      group = {
        id: meta.id,
        label: meta.label,
        series: meta.series,
        kind: meta.kind,
        sourceCategory: meta.sourceCategory,
        classes: [],
        itemCount: 0,
      };
      groupsById.set(meta.id, group);
    }
    let classGroup = group.classes.find(
      (candidate) => candidate.key === entry.classKey,
    );
    if (!classGroup) {
      classGroup = {
        key: entry.classKey,
        label: GEAR_CATALOGUE_CLASS_LABELS[entry.classKey],
        items: [],
      };
      group.classes.push(classGroup);
    }
    classGroup.items.push(entry);
    group.itemCount += 1;
  }
  const groups = Array.from(groupsById.values())
    .map((group) => {
      const meta = groupMeta.get(group.id);
      const classes = [...group.classes]
        .sort(
          (a, b) =>
            GEAR_CATALOGUE_CLASS_ORDER.indexOf(a.key) -
            GEAR_CATALOGUE_CLASS_ORDER.indexOf(b.key),
        )
        .map((classGroup) => ({
          ...classGroup,
          items: [...classGroup.items].sort(
            (a, b) =>
              a.itemId.localeCompare(b.itemId) ||
              a.name.localeCompare(b.name),
          ),
        }));
      return {
        group: { ...group, classes },
        order: meta?.order ?? 99,
      };
    })
    .sort((a, b) => {
      const aCategory = SOURCE_CATEGORY_ORDER[a.group.sourceCategory];
      const bCategory = SOURCE_CATEGORY_ORDER[b.group.sourceCategory];
      if (aCategory !== bCategory) return aCategory - bCategory;
      if (a.order !== b.order) return a.order - b.order;
      return a.group.label.localeCompare(b.group.label);
    })
    .map(({ group }) => group);
  return {
    groups,
    entries,
    byId: new Map(entries.map((entry) => [entry.itemId, entry])),
  };
}

export const GEAR_CATALOGUE = buildGearCatalogue();

function buildGearCatalogueSeriesOptions(): string[] {
  const seriesSet = new Set(
    GEAR_CATALOGUE.groups.map((group) => group.series),
  );
  const progressionOrder = new Map<string, number>();
  const seriesKind = new Map<string, GearCatalogueGroupKind>();
  for (const group of GEAR_CATALOGUE.groups) {
    seriesKind.set(group.series, group.kind);
    if (group.series === 'Non-boss') continue;
    for (const classGroup of group.classes) {
      for (const entry of classGroup.items) {
        const stageOrder = ITEM_STAGE_ORDER.get(entry.itemId);
        if (stageOrder === undefined) continue;
        const current = progressionOrder.get(group.series);
        if (current === undefined || stageOrder < current) {
          progressionOrder.set(group.series, stageOrder);
        }
      }
    }
  }
  const nonBoss = seriesSet.has('Non-boss') ? ['Non-boss'] : [];
  const bossSeries = Array.from(seriesSet)
    .filter((series) => series !== 'Non-boss')
    .sort((a, b) => {
      const aOrder = progressionOrder.get(a) ?? 999;
      const bOrder = progressionOrder.get(b) ?? 999;
      if (aOrder !== bOrder) return aOrder - bOrder;
      const aKind = seriesKind.get(a) === 'set' ? 0 : 1;
      const bKind = seriesKind.get(b) === 'set' ? 0 : 1;
      if (aKind !== bKind) return aKind - bKind;
      return a.localeCompare(b);
    });
  return [...nonBoss, ...bossSeries];
}

export const GEAR_CATALOGUE_SERIES_OPTIONS =
  buildGearCatalogueSeriesOptions();

const STAGE_COMPONENT_KEYS: Record<
  Exclude<GearPrimeStageKey, 'fused'>,
  GearPrimeComponentKey[]
> = {
  clean: ['base'],
  crafted: ['base', 'crafting', 'superiorGems'],
  preScroll: ['base', 'crafting', 'superiorGems', 'leveling', 'absorption'],
  postScroll: [
    'base',
    'crafting',
    'superiorGems',
    'leveling',
    'absorption',
    'scrolling',
  ],
};

export interface GearCatalogueStatRow {
  key: GearStatKey;
  label: string;
  baseMin: number | null;
  baseMax: number | null;
  values: Record<GearPrimeStageKey, number | null>;
}

export interface GearCatalogueDetail {
  entry: GearCatalogueEntry;
  mainStat: GearPrimaryStat;
  primaryKey: GearStatKey;
  attackKey: GearStatKey;
  primaryLabel: string;
  attackLabel: string;
  statRows: GearCatalogueStatRow[];
  stages: GearPrimeStage[];
  availableStages: GearPrimeStageKey[];
  canScroll: boolean;
  isFusible: boolean;
  donorName: string | null;
  tuc: number;
  hammerSlots: number;
  totalSlots: number;
  description: string;
}

function cumulativeValue(
  breakdown: GearPrimeBreakdown | null,
  keys: GearPrimeComponentKey[],
): number | null {
  if (!breakdown) return null;
  const components = new Map(
    breakdown.components.map((component) => [component.key, component.value]),
  );
  return keys.reduce((sum, key) => sum + (components.get(key) ?? 0), 0);
}

export function getGearCatalogueDetail(
  itemId: string,
  mainStat: GearPrimaryStat,
): GearCatalogueDetail | null {
  const entry = GEAR_CATALOGUE.byId.get(itemId);
  const item = ITEM_BY_ID.get(itemId);
  if (!entry || !item) return null;
  const prime = getGearItemPrimeValues(itemId, mainStat);
  const slots = scrollingSlots(item);
  const canScroll = slots.slots > 0;
  const isFusible = Boolean(prime?.fusible);
  const primaryKey: GearStatKey = mainStat;
  const attackKey: GearStatKey = mainStat === 'int' ? 'matk' : 'watk';

  const statRows: GearCatalogueStatRow[] = [];
  for (const key of ['str', 'dex', 'int', 'luk', 'watk', 'matk'] as GearStatKey[]) {
    const base = baseRange(item, key);
    const unfused = prime?.breakdowns.unfused[key] ?? null;
    const values: Record<GearPrimeStageKey, number | null> = {
      clean: cumulativeValue(unfused, STAGE_COMPONENT_KEYS.clean),
      crafted: cumulativeValue(unfused, STAGE_COMPONENT_KEYS.crafted),
      preScroll: cumulativeValue(unfused, STAGE_COMPONENT_KEYS.preScroll),
      postScroll: canScroll
        ? cumulativeValue(unfused, STAGE_COMPONENT_KEYS.postScroll)
        : null,
      fused: isFusible
        ? (prime?.fused?.[key] ?? prime?.breakdowns.fused?.[key]?.total ?? null)
        : null,
    };
    const relevant =
      (item.baseStats[key] ?? 0) !== 0 ||
      base.min !== null ||
      base.max !== null ||
      Object.values(values).some((value) => value !== null && value !== 0);
    if (!relevant) continue;
    statRows.push({
      key,
      label: GEAR_STAT_LABELS[key],
      baseMin: base.min,
      baseMax: base.max,
      values,
    });
  }

  const stages = buildGearPrimeStages(
    prime?.breakdowns.unfused[primaryKey] ?? null,
    prime?.breakdowns.unfused[attackKey] ?? null,
    isFusible ? (prime?.breakdowns.fused?.[primaryKey] ?? null) : null,
    isFusible ? (prime?.breakdowns.fused?.[attackKey] ?? null) : null,
    isFusible,
    canScroll,
  );

  const allStatKeys: GearStatKey[] = ['str', 'dex', 'int', 'luk', 'watk', 'matk'];
  const hasUnfusedComponent = (keys: GearPrimeComponentKey[]) =>
    allStatKeys.some((statKey) =>
      (prime?.breakdowns.unfused[statKey]?.components ?? []).some(
        (component) =>
          keys.includes(component.key) && component.value > 0,
      ),
    );
  const availableStages: GearPrimeStageKey[] = ['clean'];
  if (hasUnfusedComponent(['crafting', 'superiorGems'])) {
    availableStages.push('crafted');
  }
  if (hasUnfusedComponent(['leveling', 'absorption'])) {
    availableStages.push('preScroll');
  }
  if (canScroll && hasUnfusedComponent(['scrolling'])) {
    availableStages.push('postScroll');
  }
  if (isFusible) {
    availableStages.push('fused');
  }

  return {
    entry,
    mainStat,
    primaryKey,
    attackKey,
    primaryLabel: GEAR_STAT_LABELS[primaryKey],
    attackLabel: GEAR_STAT_LABELS[attackKey],
    statRows,
    stages,
    availableStages,
    canScroll,
    isFusible,
    donorName: prime?.donor?.name ?? null,
    tuc: slots.tuc,
    hammerSlots: slots.hammerSlots,
    totalSlots: slots.slots,
    description: entry.description,
  };
}

export { GEAR_PRIME_STAGE_DEFINITIONS };
