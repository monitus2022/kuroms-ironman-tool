import itemReferencesJson from '../../data/curated/item-references.json';
import gearsetItemsJson from '../../data/curated/gearset_items.json';
import fusingJson from '../../data/curated/fusing.json';
import gearRngJson from '../../data/curated/gear-rng.json';
import bossProgressionJson from '../../data/curated/boss-progression.json';
import superiorItemsJson from '../../data/curated/superior-items.json';
import { getEquipmentSlotLabel, type CharacterInfoCard } from './characterInfo';

export type GearStatKey = 'str' | 'dex' | 'int' | 'luk' | 'watk' | 'matk';
export type GearPrimaryStat = 'str' | 'dex' | 'int' | 'luk';
export type GearStatRole = 'primary' | 'secondary' | 'attack';

export interface GearStatColumn {
  key: GearStatKey;
  label: string;
  role: GearStatRole;
}

const GEAR_STAT_LABELS: Record<GearStatKey, string> = {
  str: 'STR',
  dex: 'DEX',
  int: 'INT',
  luk: 'LUK',
  watk: 'Watt',
  matk: 'Matt',
};

const DEFAULT_SECONDARY_STAT: Record<GearPrimaryStat, GearPrimaryStat> = {
  str: 'dex',
  dex: 'str',
  int: 'luk',
  luk: 'dex',
};

const GEAR_STAT_ORDER: Record<GearStatKey, number> = {
  str: 0,
  dex: 1,
  int: 2,
  luk: 3,
  watk: 4,
  matk: 5,
};

interface ItemReference {
  itemId: string;
  name: string;
  category: string;
  reqLevel?: number;
  reqJob?: number | null;
  tuc?: number;
  baseStats: Record<string, number>;
  attributeRoll?: number | null;
  attackRoll?: number | null;
  statRolls?: Partial<Record<GearStatKey, number>> | null;
}

interface GearRngPool {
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

interface GearSet {
  id: string;
  label: string;
  itemIds: string[];
}

interface FusionRule {
  id: string;
  fromSet: string;
  toSet: string;
  allowedSourceSlots?: string[];
  slotMapping: Record<string, string>;
}

interface BossProgressionEntry {
  id: string;
  name: string;
  mobIds: string[];
  order: number;
  keyItemIds: string[];
}

const ITEM_REFERENCES =
  (itemReferencesJson as unknown as { items: ItemReference[] }).items;
const ITEM_BY_ID = new Map(ITEM_REFERENCES.map((item) => [item.itemId, item]));
const GEAR_SETS =
  (gearsetItemsJson as unknown as { sets: GearSet[] }).sets;
const FUSIONS =
  (fusingJson as unknown as { fusions: FusionRule[] }).fusions;
const BOSSES =
  (bossProgressionJson as unknown as { bosses: BossProgressionEntry[] }).bosses;
const SUPERIOR_IDS = new Set(
  (superiorItemsJson as unknown as { items: Array<{ itemId: string }> }).items.map(
    (item) => item.itemId,
  ),
);
const POOLS = (gearRngJson as unknown as { pools: GearRngPool[] }).pools;
const POOL_BY_ITEM_ID = new Map<string, GearRngPool>();
for (const pool of POOLS) {
  for (const itemId of pool.itemIds) {
    POOL_BY_ITEM_ID.set(itemId, pool);
  }
}
const SETS_BY_ITEM_ID = new Map<string, GearSet[]>();
for (const set of GEAR_SETS) {
  for (const itemId of set.itemIds) {
    const list = SETS_BY_ITEM_ID.get(itemId) ?? [];
    list.push(set);
    SETS_BY_ITEM_ID.set(itemId, list);
  }
}
const SET_BY_ID = new Map(GEAR_SETS.map((set) => [set.id, set]));

const SORTED_BOSSES = [...BOSSES].sort((a, b) => a.order - b.order);
const BOSS_BY_ORDER = new Map(SORTED_BOSSES.map((boss) => [boss.order, boss]));

// Non-boss / special item timing from docs/player_progression.md.
const NON_BOSS_STAGE_OVERRIDES: Record<string, number> = {
  // Chaos Horntail timing
  '1662064': 4, // Neinheartroid (M)
  '1672007': 4, // Neinheart Heart
  // Von Leon timing
  '1352973': 5, // Ereve Brilliance
  '1190950': 5, // Henesys Emblem
  '1122441': 5, // Evolution Pendant
  '1142513': 5, // Evolution Lab Master
  // Cygnus timing
  '1112613': 6, // Crusader's Zeal Ring
  '1190900': 6, // Eternal Time Emblem
  // Arkarium timing
  '1202281': 7, // Lireni's Wish
  '1122440': 7, // Mark of Naricain
  '1912101': 7, // Forest's Nightmare
  // Gollux timing
  '1182087': 8, // Crystal Ventus Badge
  '1152170': 8, // Royal Black Metal Shoulder
  // Magnus timing
  '1190951': 9, // Kerning City Emblem
  '1190960': 9, // Innis's Jewel
  '1142999': 9, // Root Abyss Master
  // Chaos Vellum / CRA timing
  '1672200': 13, // Total Control
  // Lotus timing
  '1662062': 14, // Annihilation Weapon Lotusroid
};

const ITEM_STAGE_ORDER = new Map<string, number>();
for (const boss of SORTED_BOSSES) {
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
  absolab: 15,
};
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
  const order = SET_STAGE_ORDER[set.id];
  if (order === undefined) continue;
  for (const itemId of set.itemIds) {
    ITEM_STAGE_ORDER.set(itemId, order);
  }
}
for (const [itemId, order] of Object.entries(NON_BOSS_STAGE_OVERRIDES)) {
  ITEM_STAGE_ORDER.set(itemId, order);
}

export type DetectedGearStageKind = 'standard' | 'cra-in-progress' | 'cra-complete';

export interface DetectedGearStage {
  order: number;
  name: string;
  kind: DetectedGearStageKind;
  evidence: Array<{ itemId: string; name: string }>;
  craMissing?: string[];
}

export interface NextBossRecommendation {
  id: string;
  name: string;
  order: number;
  keyItemIds: string[];
}

const CRA_REQUIRED_CATEGORIES = [
  'hat',
  'top',
  'bottom',
  'weapon',
  'saddle',
  'spirit',
] as const;
type CraCategory = (typeof CRA_REQUIRED_CATEGORIES)[number];

const CRA_CATEGORY_LABELS: Record<CraCategory, string> = {
  hat: 'CRA hat',
  top: 'CRA top',
  bottom: 'CRA bottom',
  weapon: 'CRA weapon',
  saddle: 'Fafnir Saddle',
  spirit: 'CRA Spirit',
};

const CRA_CATEGORY_BOSS_ORDER: Partial<Record<CraCategory, number>> = {
  hat: 10,
  top: 11,
  bottom: 12,
  weapon: 13,
};

const CRA_SPIRIT_IDS = new Set(['1922100', '1922101', '1922102', '1922103']);

function craCategoryForItem(itemId: string): CraCategory | null {
  if (itemId === '1912102') return 'saddle';
  if (CRA_SPIRIT_IDS.has(itemId)) return 'spirit';
  const item = ITEM_BY_ID.get(itemId);
  if (!item) return null;
  const inCraSet = (SETS_BY_ITEM_ID.get(itemId) ?? []).some(
    (set) => set.id === 'cra',
  );
  if (!inCraSet) return null;
  if (item.category === 'Cap') return 'hat';
  if (item.category === 'Coat') return 'top';
  if (item.category === 'Pants') return 'bottom';
  if (item.category === 'Weapon') return 'weapon';
  return null;
}

export interface GearAuditStat {
  key: GearStatKey;
  label: string;
  current: number;
  baseMin: number | null;
  baseMax: number | null;
  primeUnfused: number | null;
  primeFused: number | null;
  gapUnfused: number | null;
  gapFused: number | null;
}

export interface AuditedGearItem {
  position: number | null;
  slot: string;
  slotIndex: number | null;
  slotLabel: string;
  itemId: string | null;
  name: string;
  recognized: boolean;
  isSuperior: boolean;
  fusible: boolean;
  primeUnknown: boolean;
  stats: GearAuditStat[];
  rawGapUnfused: number | null;
  rawGapFused: number | null;
  percentileUnfused: number | null;
  percentileFused: number | null;
  currentSummary: string;
}

export interface GearProgressionReport {
  stage: DetectedGearStage;
  nextBoss: NextBossRecommendation | null;
  recommendedBosses: NextBossRecommendation[];
  statColumns: GearStatColumn[];
  items: AuditedGearItem[];
  suggestions: AuditedGearItem[];
}

interface CharacterStatProfile {
  primary: GearPrimaryStat;
  secondary: GearPrimaryStat;
  attack: 'watk' | 'matk';
}

function profileFromJob(job: number | null): CharacterStatProfile | null {
  if (job === null || !Number.isFinite(job)) return null;
  if (job >= 100 && job < 200) {
    return { primary: 'str', secondary: 'dex', attack: 'watk' };
  }
  if (job >= 200 && job < 300) {
    return { primary: 'int', secondary: 'luk', attack: 'matk' };
  }
  if (job >= 300 && job < 400) {
    return { primary: 'dex', secondary: 'str', attack: 'watk' };
  }
  if (job >= 400 && job < 500) {
    return { primary: 'luk', secondary: 'dex', attack: 'watk' };
  }
  if (job >= 520 && job < 530) {
    // Gunslinger / Outlaw / Corsair
    return { primary: 'dex', secondary: 'str', attack: 'watk' };
  }
  if (job >= 500 && job < 600) {
    // Brawler / Buccaneer / Cannoneer
    return { primary: 'str', secondary: 'dex', attack: 'watk' };
  }
  return null;
}

function primaryStatFromCardStats(card: CharacterInfoCard): GearPrimaryStat {
  let best: GearPrimaryStat = 'str';
  let bestValue = -Infinity;
  (['str', 'dex', 'int', 'luk'] as const).forEach((key) => {
    const value = card.stats[key] ?? 0;
    if (value > bestValue) {
      bestValue = value;
      best = key;
    }
  });
  return best;
}

function characterStatProfile(card: CharacterInfoCard): CharacterStatProfile {
  const fromJob = profileFromJob(card.job);
  if (fromJob) return fromJob;
  const primary = primaryStatFromCardStats(card);
  return {
    primary,
    secondary: DEFAULT_SECONDARY_STAT[primary],
    attack: primary === 'int' ? 'matk' : 'watk',
  };
}

function statColumnsFromProfile(profile: CharacterStatProfile): GearStatColumn[] {
  const columns: GearStatColumn[] = [
    {
      key: profile.primary,
      label: GEAR_STAT_LABELS[profile.primary],
      role: 'primary',
    },
    {
      key: profile.secondary,
      label: GEAR_STAT_LABELS[profile.secondary],
      role: 'secondary',
    },
    {
      key: profile.attack,
      label: GEAR_STAT_LABELS[profile.attack],
      role: 'attack',
    },
  ];
  // Keep the canonical STR/DEX/INT/LUK order regardless of which stat is
  // primary for the character; Watt/Matt remains last.
  return columns.sort(
    (a, b) => GEAR_STAT_ORDER[a.key] - GEAR_STAT_ORDER[b.key],
  );
}

function defaultStatColumnsForMainStat(
  mainStat: GearStatKey,
): GearStatColumn[] {
  const primary: GearPrimaryStat =
    mainStat === 'dex' || mainStat === 'int' || mainStat === 'luk'
      ? mainStat
      : 'str';
  return statColumnsFromProfile({
    primary,
    secondary: DEFAULT_SECONDARY_STAT[primary],
    attack: primary === 'int' ? 'matk' : 'watk',
  });
}

export function getGearStatColumns(card: CharacterInfoCard): GearStatColumn[] {
  return statColumnsFromProfile(characterStatProfile(card));
}

function statRollFor(item: ItemReference, key: GearStatKey): number | null {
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

function baseRange(item: ItemReference, key: GearStatKey): { min: number | null; max: number | null; roll: number | null } {
  const base = item.baseStats[key] ?? 0;
  if (base <= 0) return { min: 0, max: 0, roll: 0 };
  const roll = statRollFor(item, key);
  if (roll === null) return { min: null, max: null, roll: null };
  return { min: Math.max(0, base - roll), max: base + roll, roll };
}

function levelingMax(itemId: string, key: GearStatKey): number {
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

function absorptionMax(itemId: string, key: GearStatKey): number {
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

function itemSlotKey(item: ItemReference): string {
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
]);

function scrollingMaxForStat(
  item: ItemReference,
  key: GearStatKey,
  characterMainStat: GearStatKey,
  isSuperior: boolean,
  sets: GearSet[],
): number {
  const tuc = item.tuc ?? 0;
  if (tuc <= 0) return 0;
  const hammerSlots = NO_HAMMER_ITEM_IDS.has(item.itemId) ? 0 : 2;
  const slots = tuc + hammerSlots;
  const setIds = new Set(sets.map((set) => set.id));
  const mainStat = mainStatForWeaponScroll(item, characterMainStat);
  const isAllStat = key === 'str' || key === 'dex' || key === 'int' || key === 'luk';
  const isAttack = key === 'watk' || key === 'matk';
  const baseHasWatk = (item.baseStats.watk ?? 0) > 0;
  const baseHasMatk = (item.baseStats.matk ?? 0) > 0;
  const baseHasAttack = baseHasWatk || baseHasMatk;
  const isVonLeonOrEmpress =
    setIds.has('von-leon') || setIds.has('empress');
  const add = (perSlot: number) => perSlot * slots;
  const addAttack = (perSlot: number) => {
    if (key === 'watk') return baseHasWatk ? add(perSlot) : 0;
    if (key === 'matk') return baseHasMatk ? add(perSlot) : 0;
    return 0;
  };

  if (item.itemId === '1122076') {
    // Chaos Dragon Stone Scroll 100%: +20 all stat, +5 Watt/Matt
    if (isAllStat) return add(20);
    return addAttack(5);
  }
  if (item.itemId === '1122150') {
    // Fragment of Distorted Time: +25 all stat, +10 Watt/Matt
    if (isAllStat) return add(25);
    return addAttack(10);
  }
  if (item.itemId === '1122267') {
    // Advanced Gollux Scroll: +30 all stat, +12 Watt/Matt
    if (isAllStat) return add(30);
    return addAttack(12);
  }
  if (isSuperior) {
    if (item.itemId === '1032223') {
      // Forest's Earring Scroll: +20 all stat, +10 Watt/Matt
      if (isAllStat) return add(20);
      return addAttack(10);
    }
    if (
      item.category === 'Glove' &&
      (setIds.has('tyrant') || setIds.has('absolab'))
    ) {
      // Tyrant's Glove Scroll: +20 all stat, +10 Watt/Matt
      if (isAllStat) return add(20);
      return addAttack(10);
    }
    if (item.category === 'Weapon' && setIds.has('cra')) {
      // Fafnir Weapon Scroll: +20 all stat, +10 Watt/Matt
      if (isAllStat) return add(20);
      return addAttack(10);
    }
    if (item.category === 'Weapon' && setIds.has('absolab')) {
      // AbsoLab Weapon Scroll: +20 all stat, +10 Watt/Matt
      if (isAllStat) return add(20);
      return addAttack(10);
    }
    // Standard Superior Chaos Scroll target: chosen stat +20, attack +10.
    if (isAllStat) return key === mainStat ? add(20) : 0;
    if (isAttack) return baseHasAttack ? add(10) : 0;
    return 0;
  }
  if (isVonLeonOrEmpress) {
    if (item.category === 'Weapon') {
      if (item.itemId.startsWith('134')) {
        // Athena Pierce Scroll for Shield and Katara: +6 all stat, +6 Watt/Matt
        if (isAllStat) return add(6);
        return addAttack(6);
      }
      // Athena Pierce weapon scroll: +6 main stat, +6 Watt/Matt
      if (key === mainStat) return add(6);
      if (isAttack) {
        const isMagicWeapon = mainStat === 'int';
        if ((isMagicWeapon && key === 'matk') || (!isMagicWeapon && key === 'watk')) {
          return add(6);
        }
      }
      return 0;
    }
    if (item.category === 'Shield' && setIds.has('empress')) {
      // Athena Pierce Scroll for Shield: +6 all stat, +6 Watt/Matt
      if (isAllStat) return add(6);
      return addAttack(6);
    }
    if (item.category === 'Glove') {
      // Ruin's Gloves Scroll: +5 all stat, +5 Watt/Matt
      if (isAllStat) return add(5);
      return addAttack(5);
    }
  }
  if (item.itemId === '1032227') {
    // Ruin's Earrings Scroll: +5 all stat, +5 Watt/Matt
    if (isAllStat) return add(5);
    return addAttack(5);
  }
  // Miraculous Chaos Scroll / Chaos Boss Accessory Scroll max
  if (isAllStat) return add(7);
  if (isAttack) return baseHasAttack ? add(7) : 0;
  return 0;
}

function superiorGemMax(
  key: GearStatKey,
  baseStats: Record<string, number>,
  characterMainStat: GearStatKey,
): number {
  if (key === 'str' || key === 'dex' || key === 'int' || key === 'luk') {
    return 11 + (key === characterMainStat ? 7 : 0);
  }
  const hasAttack = (baseStats.watk ?? 0) > 0 || (baseStats.matk ?? 0) > 0;
  return hasAttack ? 14 : 0;
}

interface PrimeValues {
  unfused: Record<GearStatKey, number | null>;
  fused: Record<GearStatKey, number | null> | null;
  fusible: boolean;
}

function computeUnfusedPrime(
  item: ItemReference,
  characterMainStat: GearStatKey,
): Record<GearStatKey, number | null> {
  const sets = SETS_BY_ITEM_ID.get(item.itemId) ?? [];
  const isSuperior = SUPERIOR_IDS.has(item.itemId);
  const result = {} as Record<GearStatKey, number | null>;
  for (const key of ['str', 'dex', 'int', 'luk', 'watk', 'matk'] as GearStatKey[]) {
    const base = baseRange(item, key);
    if (base.max === null) {
      result[key] = null;
      continue;
    }
    const leveling = levelingMax(item.itemId, key);
    const absorption = absorptionMax(item.itemId, key);
    const rolling =
      (key === 'watk' || key === 'matk') && (item.baseStats[key] ?? 0) <= 0
        ? 0
        : scrollingMaxForStat(item, key, characterMainStat, isSuperior, sets);
    const superior = isSuperior
      ? superiorGemMax(key, item.baseStats, characterMainStat)
      : 0;
    result[key] = base.max + leveling + absorption + rolling + superior;
  }
  return result;
}

function findFusionDonor(
  target: ItemReference,
  characterMainStat: GearStatKey,
): { donor: ItemReference; donorPrime: Record<GearStatKey, number | null> } | null {
  const sets = SETS_BY_ITEM_ID.get(target.itemId) ?? [];
  if (sets.length === 0) return null;
  const targetSetIds = new Set(sets.map((set) => set.id));
  const targetSlot = itemSlotKey(target);
  for (const fusion of FUSIONS) {
    if (!targetSetIds.has(fusion.toSet)) continue;
    const allowed = fusion.allowedSourceSlots ?? Object.keys(fusion.slotMapping);
    const sourceSlot = Object.entries(fusion.slotMapping).find(
      ([slot, mappedTarget]) => allowed.includes(slot) && mappedTarget === targetSlot,
    )?.[0];
    if (!sourceSlot) continue;
    const donorSet = SET_BY_ID.get(fusion.fromSet);
    if (!donorSet) continue;
    const allCandidates = donorSet.itemIds
      .map((id) => ITEM_BY_ID.get(id))
      .filter((candidate): candidate is ItemReference => Boolean(candidate))
      .filter((candidate) => itemSlotKey(candidate) === sourceSlot);
    const sameJob = target.reqJob == null
      ? allCandidates
      : allCandidates.filter((candidate) => candidate.reqJob === target.reqJob);
    const candidates = sameJob.length > 0 ? sameJob : allCandidates;
    if (candidates.length === 0) continue;
    let best: { donor: ItemReference; donorPrime: Record<GearStatKey, number | null>; score: number } | null = null;
    for (const candidate of candidates) {
      const prime = computeUnfusedPrime(candidate, characterMainStat);
      const score = (prime.watk ?? 0) + (prime.matk ?? 0);
      if (!best || score > best.score) {
        best = { donor: candidate, donorPrime: prime, score };
      }
    }
    if (best) return { donor: best.donor, donorPrime: best.donorPrime };
  }
  return null;
}

export function getGearItemName(itemId: string): string {
  return ITEM_BY_ID.get(itemId)?.name ?? `Item ${itemId}`;
}

export function getGearItemPrimeValues(
  itemId: string,
  characterMainStat: GearStatKey,
): PrimeValues | null {
  const item = ITEM_BY_ID.get(itemId);
  if (!item) return null;
  const unfused = computeUnfusedPrime(item, characterMainStat);
  const donor = findFusionDonor(item, characterMainStat);
  let fused: Record<GearStatKey, number | null> | null = null;
  if (donor) {
    fused = {} as Record<GearStatKey, number | null>;
    for (const key of Object.keys(unfused) as GearStatKey[]) {
      const targetValue = unfused[key];
      const donorValue = donor.donorPrime[key];
      fused[key] =
        targetValue === null || donorValue === null
          ? null
          : targetValue + Math.round(donorValue * 0.2);
    }
  }
  return { unfused, fused, fusible: Boolean(donor) };
}

export function detectGearStage(card: CharacterInfoCard): DetectedGearStage {
  const matched: Array<{ itemId: string; name: string; order: number }> = [];
  const craEvidence: Array<{ itemId: string; name: string }> = [];
  const craEquipped = new Set<CraCategory>();
  for (const item of card.equipment.gear) {
    if (item.itemId === null) continue;
    const itemId = String(item.itemId);
    const craCategory = craCategoryForItem(itemId);
    if (craCategory) {
      craEquipped.add(craCategory);
      craEvidence.push({ itemId, name: item.name });
      continue;
    }
    const order = ITEM_STAGE_ORDER.get(itemId);
    if (order === undefined) continue;
    matched.push({ itemId, name: item.name, order });
  }
  const maxOrder = matched.reduce((max, entry) => Math.max(max, entry.order), 0);
  const matchedEvidence = matched
    .filter((entry) => entry.order === maxOrder)
    .map(({ itemId, name }) => ({ itemId, name }));

  // Anything at Lotus/Damien or later means the player is already past CRA.
  if (maxOrder >= 14) {
    return {
      order: maxOrder,
      name: BOSS_BY_ORDER.get(maxOrder)?.name ?? 'Unknown stage',
      kind: 'standard',
      evidence: matchedEvidence,
    };
  }

  // CRA is a single progression block: all six gear categories are required
  // to count CRA complete, regardless of which CRA boss was killed first.
  const craPhase = craEvidence.length > 0 || maxOrder >= 10;
  if (craPhase) {
    const missing = CRA_REQUIRED_CATEGORIES.filter(
      (category) => !craEquipped.has(category),
    );
    if (missing.length === 0) {
      return {
        order: 13,
        name: 'Crimson Root Abyss (complete)',
        kind: 'cra-complete',
        evidence: craEvidence,
        craMissing: [],
      };
    }
    return {
      order: 13,
      name: 'Crimson Root Abyss (in progress)',
      kind: 'cra-in-progress',
      evidence: craEvidence.length > 0 ? craEvidence : matchedEvidence,
      craMissing: missing.map((category) => CRA_CATEGORY_LABELS[category]),
    };
  }

  const stageName =
    maxOrder === 0
      ? 'Blackgate gear'
      : (BOSS_BY_ORDER.get(maxOrder)?.name ?? 'Unknown stage');
  return {
    order: maxOrder,
    name: stageName,
    kind: 'standard',
    evidence: matchedEvidence,
  };
}

function bossRecommendationByOrder(order: number): NextBossRecommendation | null {
  const boss = BOSS_BY_ORDER.get(order);
  if (!boss) return null;
  return {
    id: boss.id,
    name: boss.name,
    order: boss.order,
    keyItemIds: boss.keyItemIds,
  };
}

export function getNextBossRecommendations(
  stage: DetectedGearStage,
): NextBossRecommendation[] {
  if (stage.kind === 'cra-in-progress') {
    const orders = new Set<number>();
    for (const category of CRA_REQUIRED_CATEGORIES) {
      if (stage.craMissing && stage.craMissing.includes(CRA_CATEGORY_LABELS[category])) {
        const order = CRA_CATEGORY_BOSS_ORDER[category];
        if (order !== undefined) orders.add(order);
      }
    }
    // If only saddle/spirit are missing, all four CRA bosses can provide them.
    if (orders.size === 0) {
      for (const order of [10, 11, 12, 13]) orders.add(order);
    }
    return [...orders]
      .sort((a, b) => a - b)
      .map(bossRecommendationByOrder)
      .filter((boss): boss is NextBossRecommendation => Boolean(boss));
  }
  const next = SORTED_BOSSES.find((boss) => boss.order > stage.order);
  if (!next) return [];
  const recommendation = bossRecommendationByOrder(next.order);
  return recommendation ? [recommendation] : [];
}

export function getNextBossRecommendation(
  stage: DetectedGearStage,
): NextBossRecommendation | null {
  return getNextBossRecommendations(stage)[0] ?? null;
}

function formatCurrentSummary(
  stats: Record<string, number>,
  columns: GearStatColumn[],
): string {
  const parts: string[] = [];
  for (const { key, label } of columns) {
    const value = stats[key];
    if (typeof value === 'number' && value !== 0) {
      parts.push(`${label} ${value}`);
    }
  }
  return parts.length > 0 ? parts.join(' · ') : 'No relevant stats';
}

function gearPercentile(
  stats: GearAuditStat[],
  selectedFused: boolean,
): number | null {
  if (stats.length === 0) return null;
  let currentTotal = 0;
  let minTotal = 0;
  let primeTotal = 0;
  for (const stat of stats) {
    const prime = selectedFused ? stat.primeFused : stat.primeUnfused;
    if (stat.baseMin === null || prime === null) return null;
    currentTotal += stat.current;
    minTotal += stat.baseMin;
    primeTotal += prime;
  }
  if (primeTotal <= minTotal) {
    return currentTotal >= primeTotal ? 100 : 0;
  }
  return Math.max(
    0,
    Math.min(
      100,
      ((currentTotal - minTotal) / (primeTotal - minTotal)) * 100,
    ),
  );
}

export function auditGearItem(
  gearItem: CharacterInfoCard['equipment']['gear'][number],
  characterMainStat: GearStatKey,
  slotLabel: string,
  statColumns: GearStatColumn[] = defaultStatColumnsForMainStat(
    characterMainStat,
  ),
): AuditedGearItem {
  const itemId = gearItem.itemId === null ? null : String(gearItem.itemId);
  const item = itemId ? ITEM_BY_ID.get(itemId) : undefined;
  if (!itemId || !item) {
    return {
      position: gearItem.position,
      slot: gearItem.slot,
      slotIndex: gearItem.slotIndex,
      slotLabel,
      itemId,
      name: gearItem.name,
      recognized: false,
      isSuperior: false,
      fusible: false,
      primeUnknown: true,
      stats: [],
      rawGapUnfused: null,
      rawGapFused: null,
      percentileUnfused: null,
      percentileFused: null,
      currentSummary: formatCurrentSummary(gearItem.stats, statColumns),
    };
  }
  const primeValues = getGearItemPrimeValues(itemId, characterMainStat);
  const isSuperior = SUPERIOR_IDS.has(itemId);
  const fusible = Boolean(primeValues?.fusible);
  const stats: GearAuditStat[] = [];
  let rawGapUnfused: number | null = 0;
  let rawGapFused: number | null = fusible ? 0 : null;
  let primeUnknown = false;
  for (const { key, label } of statColumns) {
    const current = gearItem.stats[key] ?? 0;
    const base = baseRange(item, key);
    const primeUnfused = primeValues?.unfused[key] ?? null;
    const primeFused = primeValues?.fused?.[key] ?? null;
    const relevant =
      (item.baseStats[key] ?? 0) !== 0 ||
      current !== 0 ||
      (primeUnfused ?? 0) !== 0 ||
      (primeFused ?? 0) !== 0;
    if (!relevant) continue;
    if (primeUnfused === null) primeUnknown = true;
    const gapUnfused = primeUnfused === null ? null : primeUnfused - current;
    const gapFused = primeFused === null ? null : primeFused - current;
    if (gapUnfused === null) rawGapUnfused = null;
    else if (rawGapUnfused !== null) rawGapUnfused += Math.max(0, gapUnfused);
    if (fusible) {
      if (gapFused === null) rawGapFused = null;
      else if (rawGapFused !== null) rawGapFused += Math.max(0, gapFused);
    }
    stats.push({
      key,
      label,
      current,
      baseMin: base.min,
      baseMax: base.max,
      primeUnfused,
      primeFused,
      gapUnfused,
      gapFused,
    });
  }
  return {
    position: gearItem.position,
    slot: gearItem.slot,
    slotIndex: gearItem.slotIndex,
    slotLabel,
    itemId,
    name: gearItem.name,
    recognized: true,
    isSuperior,
    fusible,
    primeUnknown,
    stats,
    rawGapUnfused,
    rawGapFused,
    percentileUnfused: gearPercentile(stats, false),
    percentileFused: gearPercentile(stats, true),
    currentSummary: formatCurrentSummary(gearItem.stats, statColumns),
  };
}

export function buildGearProgressionReport(card: CharacterInfoCard): GearProgressionReport {
  const profile = characterStatProfile(card);
  const statColumns = statColumnsFromProfile(profile);
  const stage = detectGearStage(card);
  const recommendedBosses = getNextBossRecommendations(stage);
  const nextBoss = recommendedBosses[0] ?? null;
  const items = card.equipment.gear.map((gearItem) =>
    auditGearItem(
      gearItem,
      profile.primary,
      getEquipmentSlotLabel(gearItem.slot, gearItem.slotIndex),
      statColumns,
    ),
  );
  const suggestions = [...items]
    .filter((item) => item.rawGapUnfused !== null && item.rawGapUnfused > 0)
    .sort((a, b) => (b.rawGapUnfused ?? 0) - (a.rawGapUnfused ?? 0));
  return {
    stage,
    nextBoss,
    recommendedBosses,
    statColumns,
    items,
    suggestions,
  };
}
