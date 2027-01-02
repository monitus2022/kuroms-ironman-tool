import {
  BOSSES,
  GEAR_SETS,
  GEAR_STAT_LABELS,
  ITEM_BY_ID,
  ITEM_REFERENCES,
  NON_BOSS_PROGRESSION,
  SETS_BY_ITEM_ID,
  SUPERIOR_IDS,
  type GearSet,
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

const SET_LABEL_ALIASES: Record<string, string> = {
  'von leon': 'von-leon',
  empress: 'empress',
  tyrant: 'tyrant',
  'chaos root abyss': 'cra',
  'chaos root abyss (cra)': 'cra',
  cra: 'cra',
  fafnir: 'cra',
  absolab: 'absolab',
};

const NON_BOSS_SOURCE_ORDER: Record<string, number> = {
  'Blackgate gear': 0,
  'Chaos Horntail': 4,
  'Von Leon': 5,
  Cygnus: 6,
  Arkarium: 7,
  Gollux: 8,
  Magnus: 9,
  'Chaos Root Abyss': 10,
  Lotus: 14,
};

function normalizeLabel(value: string): string {
  return value.trim().toLowerCase();
}

function slugify(value: string): string {
  return (
    normalizeLabel(value)
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'other'
  );
}

function setByAlias(label: string | undefined): GearSet | null {
  if (!label) return null;
  const id = SET_LABEL_ALIASES[normalizeLabel(label)];
  if (!id) return null;
  return GEAR_SETS.find((set) => set.id === id) ?? null;
}

function groupOrderForNonSet(
  sourceLabel: string,
  sourceOrder: number | null,
): number {
  if (sourceOrder !== null) return sourceOrder;
  return NON_BOSS_SOURCE_ORDER[sourceLabel] ?? 99;
}

interface ResolvedGroup {
  id: string;
  label: string;
  kind: 'set' | 'progression';
  order: number;
}

function resolveGroup(item: ItemReference): ResolvedGroup {
  const sets = SETS_BY_ITEM_ID.get(item.itemId) ?? [];
  if (sets.length > 0) {
    const set = sets[0];
    return {
      id: `set-${set.id}`,
      label: set.label,
      kind: 'set',
      order: SET_ORDER[set.id] ?? 99,
    };
  }

  const bosses = BOSSES_BY_ITEM_ID.get(item.itemId) ?? [];
  const nonBossEntries = NON_BOSS_BY_ITEM_ID.get(item.itemId) ?? [];
  const boss = bosses[0] ?? null;
  const nonBoss = nonBossEntries[0] ?? null;
  const rawLabel =
    nonBoss?.timingLabel && !/^lv\s/i.test(nonBoss.timingLabel)
      ? nonBoss.timingLabel
      : boss?.name ?? 'Other Progression Gear';
  const matchedSet = setByAlias(rawLabel) ?? setByAlias(boss?.name);
  if (matchedSet) {
    return {
      id: `set-${matchedSet.id}`,
      label: matchedSet.label,
      kind: 'set',
      order: SET_ORDER[matchedSet.id] ?? 99,
    };
  }
  const sourceLabel = rawLabel || 'Other Progression Gear';
  const order = groupOrderForNonSet(
    sourceLabel,
    boss?.order ?? null,
  );
  return {
    id: `source-${slugify(sourceLabel)}`,
    label: sourceLabel,
    kind: 'progression',
    order,
  };
}

export interface GearCatalogueEntry {
  itemId: string;
  name: string;
  category: string;
  iconPath: string;
  reqLevel: number | null;
  reqJob: number | null;
  reqStats: Record<'str' | 'dex' | 'int' | 'luk', number | null>;
  classKeys: GearCatalogueClassKey[];
  classLabels: string[];
  groupId: string;
  groupLabel: string;
  groupKind: 'set' | 'progression';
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
  kind: 'set' | 'progression';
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
  for (const boss of BOSSES_BY_ITEM_ID.get(item.itemId) ?? []) {
    sourceLabels.push(`Boss: ${boss.name}`);
  }
  for (const source of NON_BOSS_PROGRESSION.filter(
    (entry) => entry.itemId === item.itemId,
  )) {
    sourceLabels.push(
      `${source.timingLabel} — ${source.obtainedBy}`,
    );
  }

  return {
    itemId: item.itemId,
    name: item.name,
    category: item.category,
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
      kind: entry.groupKind,
      order: 99,
    };
    let group = groupsById.get(meta.id);
    if (!group) {
      group = {
        id: meta.id,
        label: meta.label,
        kind: meta.kind,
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
      const classes = [...group.classes].sort(
        (a, b) =>
          GEAR_CATALOGUE_CLASS_ORDER.indexOf(a.key) -
          GEAR_CATALOGUE_CLASS_ORDER.indexOf(b.key),
      );
      return {
        group: { ...group, classes },
        order: meta?.order ?? 99,
      };
    })
    .sort((a, b) => {
      if (a.group.kind !== b.group.kind) {
        return a.group.kind === 'set' ? -1 : 1;
      }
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

  return {
    entry,
    mainStat,
    primaryKey,
    attackKey,
    primaryLabel: GEAR_STAT_LABELS[primaryKey],
    attackLabel: GEAR_STAT_LABELS[attackKey],
    statRows,
    stages,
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
