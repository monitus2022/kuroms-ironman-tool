import itemReferencesJson from '../../data/curated/item-references.json';
import gearsetItemsJson from '../../data/curated/gearset_items.json';
import fusingJson from '../../data/curated/fusing.json';
import gearRngJson from '../../data/curated/gear-rng.json';
import bossProgressionJson from '../../data/curated/boss-progression.json';
import nonBossProgressionJson from '../../data/curated/non-boss-progression.json';
import superiorItemsJson from '../../data/curated/superior-items.json';
import { formatNumber } from '../format';
import {
  buildEquipmentSlotLabels,
  getEquipmentSlotLabel,
  type CharacterInfoCard,
} from './characterInfo';

export type GearStatKey = 'str' | 'dex' | 'int' | 'luk' | 'watk' | 'matk';
export type GearPrimaryStat = 'str' | 'dex' | 'int' | 'luk';
export type GearStatRole = 'primary' | 'secondary' | 'attack';

export interface GearStatColumn {
  key: GearStatKey;
  label: string;
  role: GearStatRole;
}

export interface GearRangeWeights {
  /** Estimated average range gain per +1 primary stat. */
  primary: number;
  /** Estimated average range gain per +1 secondary stat. */
  secondary: number;
  /** Estimated average range gain per +1 pre-buff Watt/Matt. */
  attack: number;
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

interface CraftingGemRule {
  id: string;
  label: string;
  stats: Record<string, [number, number]>;
}

interface CraftingRules {
  itemIds?: string[];
  gems?: CraftingGemRule[];
  productionStimulator?: {
    label?: string;
    stats: Record<string, [number, number]>;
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
  progressionStage?: boolean;
  upcoming?: boolean;
}

interface BossProgressionData {
  bosses: BossProgressionEntry[];
  itemNames?: Record<string, string>;
}

interface NonBossProgressionEntry {
  itemId: string;
  timelineNodeId: string | null;
  timingLabel: string;
  obtainedBy: string;
}

const ITEM_REFERENCES =
  (itemReferencesJson as unknown as { items: ItemReference[] }).items;
const ITEM_BY_ID = new Map(ITEM_REFERENCES.map((item) => [item.itemId, item]));
const GEAR_SETS =
  (gearsetItemsJson as unknown as { sets: GearSet[] }).sets;
const FUSIONS =
  (fusingJson as unknown as { fusions: FusionRule[] }).fusions;
const BOSS_PROGRESSION_DATA =
  bossProgressionJson as unknown as BossProgressionData;
const BOSSES = BOSS_PROGRESSION_DATA.bosses;
const PROGRESSION_ITEM_NAMES = BOSS_PROGRESSION_DATA.itemNames ?? {};
const NON_BOSS_PROGRESSION = (
  nonBossProgressionJson as unknown as { items: NonBossProgressionEntry[] }
).items;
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
const CRAFTING_RULES = (
  gearRngJson as unknown as { rules?: { crafting?: CraftingRules } }
).rules?.crafting;
const MAKER_CRAFTED_IDS = new Set(CRAFTING_RULES?.itemIds ?? []);
const CRAFTING_GEMS_BY_ID = new Map(
  (CRAFTING_RULES?.gems ?? []).map((gem) => [gem.id, gem]),
);
const STAT_CRYSTAL_BY_MAIN_STAT: Record<GearPrimaryStat, string> = {
  str: 'advanced-power-crystal',
  dex: 'advanced-dex-crystal',
  int: 'advanced-wisdom-crystal',
  luk: 'advanced-luk-crystal',
};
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
const PROGRESSION_BOSSES = SORTED_BOSSES.filter(
  (boss) => boss.progressionStage !== false,
);
const BOSS_BY_ORDER = new Map(
  PROGRESSION_BOSSES.map((boss) => [boss.order, boss]),
);

const ITEM_STAGE_ORDER = new Map<string, number>();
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
const ABSOLAB_LOTUS_CATEGORIES = new Set(['Cape', 'Shoes', 'Glove']);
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

export type ProgressionTimelineStatus =
  | 'completed'
  | 'current'
  | 'next'
  | 'future';

export type ProgressionTimelineNodeKind = 'start' | 'boss' | 'group';

export interface ProgressionTimelinePiece {
  label: string;
  equipped: boolean;
}

export interface ProgressionNonBossItem {
  itemId: string;
  name: string;
  timingLabel: string;
  obtainedBy: string;
  equipped: boolean;
}

export interface ProgressionTimelineNode {
  id: string;
  name: string;
  kind: ProgressionTimelineNodeKind;
  status: ProgressionTimelineStatus;
  upcoming: boolean;
  bosses?: string[];
  pieces?: ProgressionTimelinePiece[];
  nonBossItems?: ProgressionNonBossItem[];
  nextBosses?: string[];
  keyDrops?: string[];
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
  breakdownUnfused: GearPrimeBreakdown | null;
  breakdownFused: GearPrimeBreakdown | null;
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
  autoFused: boolean;
  primeUnknown: boolean;
  stats: GearAuditStat[];
  rawGapUnfused: number | null;
  rawGapFused: number | null;
  rangeGainUnfused: number | null;
  rangeGainFused: number | null;
  percentileUnfused: number | null;
  percentileFused: number | null;
  currentSummary: string;
}

export interface GearProgressionReport {
  stage: DetectedGearStage;
  nextBoss: NextBossRecommendation | null;
  recommendedBosses: NextBossRecommendation[];
  timeline: ProgressionTimelineNode[];
  nonBossLevelMilestones: ProgressionNonBossItem[];
  statColumns: GearStatColumn[];
  rangeWeights: GearRangeWeights | null;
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

function scrollingSlots(item: ItemReference): ScrollingSlots {
  const tuc = item.tuc ?? 0;
  if (tuc <= 0) return { tuc: 0, hammerSlots: 0, slots: 0 };
  const hammerSlots = NO_HAMMER_ITEM_IDS.has(item.itemId) ? 0 : 2;
  return { tuc, hammerSlots, slots: tuc + hammerSlots };
}

function scrollingRuleForStat(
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
    if (
      item.category === 'Glove' &&
      (setIds.has('tyrant') || setIds.has('absolab'))
    ) {
      return allOrAttack(
        20,
        10,
        "Tyrant's Glove Scroll (+20 all stats / +10 Watt-Matt per slot)",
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

function craftingGemMax(
  item: ItemReference,
  key: GearStatKey,
  characterMainStat: GearStatKey,
): { value: number; parts: string[] } {
  if (!MAKER_CRAFTED_IDS.has(item.itemId)) {
    return { value: 0, parts: [] };
  }
  const baseStat = item.baseStats[key] ?? 0;
  const isWeapon = item.category === 'Weapon';
  let value = 0;
  const parts: string[] = [];
  const addGem = (gemId: string) => {
    const gem = CRAFTING_GEMS_BY_ID.get(gemId);
    const max = gem?.stats[key]?.[1] ?? 0;
    if (!gem || max <= 0) return;
    value += max;
    parts.push(`${gem.label} +${formatNumber(max, 0)}`);
  };

  if (isWeapon) {
    if (key === 'watk') addGem('advanced-diamond');
    if (key === 'matk') addGem('advanced-sapphire');
    if (baseStat > 0) addGem('advanced-black-crystal');
  } else if (baseStat > 0) {
    addGem('advanced-black-crystal');
    addGem('advanced-dark-crystal');
  }

  if (
    key === characterMainStat &&
    (key === 'str' || key === 'dex' || key === 'int' || key === 'luk')
  ) {
    addGem(STAT_CRYSTAL_BY_MAIN_STAT[key]);
  }

  const stimulator = CRAFTING_RULES?.productionStimulator;
  const stimulatorMax = stimulator?.stats[key]?.[1] ?? 0;
  if (stimulatorMax > 0 && (baseStat > 0 || value > 0)) {
    value += stimulatorMax;
    parts.push(
      `${stimulator?.label ?? 'Production Stimulator'} +${formatNumber(stimulatorMax, 0)}`,
    );
  }
  return { value, parts };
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

export type GearPrimeComponentKey =
  | 'base'
  | 'crafting'
  | 'leveling'
  | 'absorption'
  | 'scrolling'
  | 'superiorGems'
  | 'fusion';

export interface GearPrimeComponent {
  key: GearPrimeComponentKey;
  label: string;
  value: number;
  detail: string;
}

export interface GearPrimeBreakdown {
  statKey: GearStatKey;
  statLabel: string;
  mode: 'unfused' | 'fused';
  total: number;
  components: GearPrimeComponent[];
}

interface PrimeValues {
  unfused: Record<GearStatKey, number | null>;
  fused: Record<GearStatKey, number | null> | null;
  fusible: boolean;
  breakdowns: {
    unfused: Record<GearStatKey, GearPrimeBreakdown | null>;
    fused: Record<GearStatKey, GearPrimeBreakdown | null> | null;
  };
  donor: { itemId: string; name: string } | null;
}

interface UnfusedPrimeResult {
  values: Record<GearStatKey, number | null>;
  breakdowns: Record<GearStatKey, GearPrimeBreakdown | null>;
}

function buildUnfusedBreakdown(
  item: ItemReference,
  key: GearStatKey,
  characterMainStat: GearStatKey,
): GearPrimeBreakdown | null {
  const statLabel = GEAR_STAT_LABELS[key];
  const base = baseRange(item, key);
  if (base.max === null) return null;

  const sets = SETS_BY_ITEM_ID.get(item.itemId) ?? [];
  const isSuperior = SUPERIOR_IDS.has(item.itemId);
  const isAttack = key === 'watk' || key === 'matk';
  const baseStat = item.baseStats[key] ?? 0;
  const pool = POOL_BY_ITEM_ID.get(item.itemId);

  const baseDetail =
    baseStat <= 0
      ? 'Not on base item'
      : (base.roll ?? 0) > 0
        ? `Midpoint ${formatNumber(baseStat, 0)} + max roll ${formatNumber(base.roll ?? 0, 0)}`
        : `Fixed base ${formatNumber(base.max, 0)}`;

  const levelingApplies = !isAttack || baseStat > 0;
  const levelingValue = levelingMax(item.itemId, key);
  const levelingRange = pool?.leveling?.perLevel[key];
  const levelingDetail =
    !levelingApplies
      ? 'No attack stat on base item'
      : pool?.leveling && levelingRange
        ? `${formatNumber(pool.leveling.maxLevel, 0)} levels × +${formatNumber(levelingRange[1], 0)} max`
        : 'No leveling data';

  const absorptionApplies = !isAttack || baseStat > 0;
  const absorptionValue = absorptionMax(item.itemId, key);
  const absorptionRange = pool?.absorption?.perRoll[key];
  const absorptionDetail =
    !pool?.absorption
      ? 'No absorption (not a boss drop)'
      : !absorptionApplies
        ? 'No attack stat on base item'
        : `${formatNumber(pool.absorption.maxRolls, 0)} absorbs × +${formatNumber(absorptionRange?.[1] ?? 0, 0)} max`;

  const slots = scrollingSlots(item);
  const scrollingRule =
    slots.slots > 0
      ? scrollingRuleForStat(item, key, characterMainStat, isSuperior, sets)
      : null;
  const scrollingValue =
    isAttack && baseStat <= 0
      ? 0
      : scrollingRule
        ? scrollingRule.perSlot * slots.slots
        : 0;
  const scrollingDetail =
    slots.slots <= 0
      ? 'No upgrade slots'
      : !scrollingRule
        ? 'No scrolling data'
        : `${formatNumber(slots.slots, 0)} slots${
            slots.hammerSlots > 0
              ? ` (${formatNumber(slots.tuc, 0)}+${formatNumber(slots.hammerSlots, 0)})`
              : ''
          } × +${formatNumber(scrollingRule.perSlot, 0)} — ${scrollingRule.label}`;

  const superiorValue = isSuperior
    ? superiorGemMax(key, item.baseStats, characterMainStat)
    : 0;
  const superiorDetail = !isSuperior
    ? 'Not a Superior item'
    : isAttack
      ? (item.baseStats.watk ?? 0) > 0 || (item.baseStats.matk ?? 0) > 0
        ? 'Superior Stimulator + Diamond/Sapphire + Black Crystal (+14 attack max)'
        : 'No attack stat on base item'
      : key === characterMainStat
        ? 'Superior Stimulator + Dark Crystal (+11 all stats) + chosen main-stat crystal (+7)'
        : 'Superior Stimulator + Dark Crystal (+11 all stats)';

  const crafting = craftingGemMax(item, key, characterMainStat);
  const craftingDetail = !MAKER_CRAFTED_IDS.has(item.itemId)
    ? 'Not a Maker-crafted item'
    : crafting.value > 0
      ? crafting.parts.join(' + ')
      : 'No crafting bonus for this stat';

  const components: GearPrimeComponent[] = [
    {
      key: 'base',
      label: 'Base roll',
      value: base.max,
      detail: baseDetail,
    },
    {
      key: 'crafting',
      label: 'Maker crafting',
      value: crafting.value,
      detail: craftingDetail,
    },
    {
      key: 'leveling',
      label: 'Leveling',
      value: levelingValue,
      detail: levelingDetail,
    },
    {
      key: 'absorption',
      label: 'Absorption',
      value: absorptionValue,
      detail: absorptionDetail,
    },
    {
      key: 'scrolling',
      label: 'Scrolling',
      value: scrollingValue,
      detail: scrollingDetail,
    },
    {
      key: 'superiorGems',
      label: 'Superior gems',
      value: superiorValue,
      detail: superiorDetail,
    },
  ];

  return {
    statKey: key,
    statLabel,
    mode: 'unfused',
    total: components.reduce((sum, component) => sum + component.value, 0),
    components,
  };
}

function computeUnfusedPrime(
  item: ItemReference,
  characterMainStat: GearStatKey,
): UnfusedPrimeResult {
  const values = {} as Record<GearStatKey, number | null>;
  const breakdowns = {} as Record<GearStatKey, GearPrimeBreakdown | null>;
  for (const key of ['str', 'dex', 'int', 'luk', 'watk', 'matk'] as GearStatKey[]) {
    const breakdown = buildUnfusedBreakdown(item, key, characterMainStat);
    breakdowns[key] = breakdown;
    values[key] = breakdown?.total ?? null;
  }
  return { values, breakdowns };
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
      const prime = computeUnfusedPrime(candidate, characterMainStat).values;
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
  return (
    ITEM_BY_ID.get(itemId)?.name ??
    PROGRESSION_ITEM_NAMES[itemId] ??
    `Item ${itemId}`
  );
}

export function getGearItemPrimeValues(
  itemId: string,
  characterMainStat: GearStatKey,
): PrimeValues | null {
  const item = ITEM_BY_ID.get(itemId);
  if (!item) return null;
  const unfusedResult = computeUnfusedPrime(item, characterMainStat);
  const donor = findFusionDonor(item, characterMainStat);
  let fused: Record<GearStatKey, number | null> | null = null;
  let fusedBreakdowns: Record<GearStatKey, GearPrimeBreakdown | null> | null = null;
  if (donor) {
    fused = {} as Record<GearStatKey, number | null>;
    fusedBreakdowns = {} as Record<GearStatKey, GearPrimeBreakdown | null>;
    for (const key of Object.keys(unfusedResult.values) as GearStatKey[]) {
      const targetBreakdown = unfusedResult.breakdowns[key];
      const targetValue = unfusedResult.values[key];
      const donorValue = donor.donorPrime[key];
      if (!targetBreakdown || targetValue === null || donorValue === null) {
        fused[key] = null;
        fusedBreakdowns[key] = null;
        continue;
      }
      const fusionValue = Math.round(donorValue * 0.2);
      const fusionComponent: GearPrimeComponent = {
        key: 'fusion',
        label: 'Fusion donor bonus',
        value: fusionValue,
        detail: `20% of ${donor.donor.name} ${GEAR_STAT_LABELS[key]} prime ${formatNumber(donorValue, 0)} → round(${formatNumber(donorValue, 0)} × 0.20) = ${formatNumber(fusionValue, 0)}`,
      };
      const total = targetBreakdown.total + fusionValue;
      fused[key] = total;
      fusedBreakdowns[key] = {
        ...targetBreakdown,
        mode: 'fused',
        total,
        components: [...targetBreakdown.components, fusionComponent],
      };
    }
  }
  return {
    unfused: unfusedResult.values,
    fused,
    fusible: Boolean(donor),
    breakdowns: {
      unfused: unfusedResult.breakdowns,
      fused: fusedBreakdowns,
    },
    donor: donor
      ? { itemId: donor.donor.itemId, name: donor.donor.name }
      : null,
  };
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
        name: 'Chaos Root Abyss (complete)',
        kind: 'cra-complete',
        evidence: craEvidence,
        craMissing: [],
      };
    }
    return {
      order: 13,
      name: 'Chaos Root Abyss (in progress)',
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
  const next = PROGRESSION_BOSSES.find((boss) => boss.order > stage.order);
  if (!next) return [];
  const recommendation = bossRecommendationByOrder(next.order);
  return recommendation ? [recommendation] : [];
}

const CRA_GROUP_BOSS_ORDERS = new Set([10, 11, 12, 13]);
const CRA_GROUP_ID = 'chaos-root-abyss';
const CRA_GROUP_BOSS_NAMES = PROGRESSION_BOSSES.filter((boss) =>
  CRA_GROUP_BOSS_ORDERS.has(boss.order),
).map((boss) => boss.name);

const NON_BOSS_BY_NODE = new Map<string, NonBossProgressionEntry[]>();
for (const entry of NON_BOSS_PROGRESSION) {
  if (!entry.timelineNodeId) continue;
  const list = NON_BOSS_BY_NODE.get(entry.timelineNodeId) ?? [];
  list.push(entry);
  NON_BOSS_BY_NODE.set(entry.timelineNodeId, list);
}

function equippedItemIds(card: CharacterInfoCard): Set<string> {
  const ids = new Set<string>();
  for (const item of card.equipment.gear) {
    if (item.itemId !== null) ids.add(String(item.itemId));
  }
  return ids;
}

function toNonBossItem(
  entry: NonBossProgressionEntry,
  equippedIds: Set<string>,
): ProgressionNonBossItem {
  return {
    itemId: entry.itemId,
    name: getGearItemName(entry.itemId),
    timingLabel: entry.timingLabel,
    obtainedBy: entry.obtainedBy,
    equipped: equippedIds.has(entry.itemId),
  };
}

export function buildNonBossLevelMilestones(
  card: CharacterInfoCard,
): ProgressionNonBossItem[] {
  const equippedIds = equippedItemIds(card);
  return NON_BOSS_PROGRESSION.filter((entry) => entry.timelineNodeId === null).map(
    (entry) => toNonBossItem(entry, equippedIds),
  );
}

/**
 * Build the full opt-in gear progression timeline from the curated boss data.
 * Pink Bean is skipped, CRA is one grouped node, and statuses reflect the
 * detected equipped-gear stage (not cleared boss records).
 */
export function buildProgressionTimeline(
  stage: DetectedGearStage,
  card: CharacterInfoCard,
): ProgressionTimelineNode[] {
  const nodes: ProgressionTimelineNode[] = [
    {
      id: 'blackgate-gear',
      name: 'Blackgate gear',
      kind: 'start',
      status: 'future',
      upcoming: false,
    },
  ];
  let insertedCra = false;
  for (const boss of PROGRESSION_BOSSES) {
    if (CRA_GROUP_BOSS_ORDERS.has(boss.order)) {
      if (!insertedCra) {
        insertedCra = true;
        nodes.push({
          id: CRA_GROUP_ID,
          name: 'Chaos Root Abyss',
          kind: 'group',
          status: 'future',
          upcoming: false,
          bosses: CRA_GROUP_BOSS_NAMES,
        });
      }
      continue;
    }
    const keyDrops = boss.keyItemIds
      .map(getGearItemName)
      .filter((name) => !name.startsWith('Item '));
    nodes.push({
      id: boss.id,
      name: boss.name,
      kind: 'boss',
      status: 'future',
      upcoming: boss.upcoming === true,
      ...(keyDrops.length > 0 ? { keyDrops } : {}),
    });
  }

  const equipped = equippedItemIds(card);
  for (const node of nodes) {
    const entries = NON_BOSS_BY_NODE.get(node.id);
    if (entries && entries.length > 0) {
      node.nonBossItems = entries.map((entry) =>
        toNonBossItem(entry, equipped),
      );
    }
  }

  const isCraInProgress = stage.kind === 'cra-in-progress';
  const isCraComplete = stage.kind === 'cra-complete';
  const currentNodeId =
    isCraInProgress || isCraComplete
      ? CRA_GROUP_ID
      : stage.kind === 'standard' && stage.order === 0
        ? 'blackgate-gear'
        : (PROGRESSION_BOSSES.find((boss) => boss.order === stage.order)?.id ??
          null);
  const foundCurrentIndex = nodes.findIndex((node) => node.id === currentNodeId);
  const currentIndex = foundCurrentIndex === -1 ? 0 : foundCurrentIndex;

  nodes.forEach((node, index) => {
    if (index < currentIndex) node.status = 'completed';
    else if (index === currentIndex) node.status = 'current';
    else if (
      !isCraInProgress &&
      index === currentIndex + 1
    ) {
      node.status = 'next';
    } else {
      node.status = 'future';
    }
  });

  const craNode = nodes.find((node) => node.id === CRA_GROUP_ID);
  if (craNode) {
    if (isCraInProgress || isCraComplete) {
      const missing = new Set(stage.craMissing ?? []);
      craNode.pieces = CRA_REQUIRED_CATEGORIES.map((category) => {
        const label = CRA_CATEGORY_LABELS[category];
        return { label, equipped: !missing.has(label) };
      });
    }
    if (isCraInProgress) {
      const nextBosses = getNextBossRecommendations(stage).map(
        (boss) => boss.name,
      );
      if (nextBosses.length > 0) craNode.nextBosses = nextBosses;
    }
  }

  return nodes;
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
  statColumns: GearStatColumn[],
  rangeWeights: GearRangeWeights | null,
): number | null {
  if (stats.length === 0) return null;
  let currentTotal = 0;
  let minTotal = 0;
  let primeTotal = 0;
  for (const stat of stats) {
    const prime = selectedFused ? stat.primeFused : stat.primeUnfused;
    if (stat.baseMin === null || prime === null) return null;
    const column = statColumns.find((entry) => entry.key === stat.key);
    const weight =
      rangeWeights && column ? rangeGainPerPoint(column, rangeWeights) : 1;
    currentTotal += stat.current * weight;
    minTotal += stat.baseMin * weight;
    primeTotal += prime * weight;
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

function rangeGainPerPoint(
  column: GearStatColumn,
  rangeWeights: GearRangeWeights,
): number {
  if (column.role === 'primary') return rangeWeights.primary;
  if (column.role === 'secondary') return rangeWeights.secondary;
  return rangeWeights.attack;
}

export function auditGearItem(
  gearItem: CharacterInfoCard['equipment']['gear'][number],
  characterMainStat: GearStatKey,
  slotLabel: string,
  statColumns: GearStatColumn[] = defaultStatColumnsForMainStat(
    characterMainStat,
  ),
  rangeWeights: GearRangeWeights | null = null,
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
      autoFused: false,
      primeUnknown: true,
      stats: [],
      rawGapUnfused: null,
      rawGapFused: null,
      rangeGainUnfused: null,
      rangeGainFused: null,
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
  let rangeGainUnfused: number | null = rangeWeights ? 0 : null;
  let rangeGainFused: number | null = rangeWeights && fusible ? 0 : null;
  let primeUnknown = false;
  for (const column of statColumns) {
    const { key, label } = column;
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
    else if (rawGapUnfused !== null) rawGapUnfused += gapUnfused;
    if (fusible) {
      if (gapFused === null) rawGapFused = null;
      else if (rawGapFused !== null) rawGapFused += gapFused;
    }
    if (rangeWeights) {
      const perPoint = rangeGainPerPoint(column, rangeWeights);
      if (gapUnfused === null) rangeGainUnfused = null;
      else if (rangeGainUnfused !== null) {
        rangeGainUnfused += gapUnfused * perPoint;
      }
      if (fusible) {
        if (gapFused === null) rangeGainFused = null;
        else if (rangeGainFused !== null) {
          rangeGainFused += gapFused * perPoint;
        }
      }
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
      breakdownUnfused: primeValues?.breakdowns.unfused[key] ?? null,
      breakdownFused: primeValues?.breakdowns.fused?.[key] ?? null,
    });
  }
  const attackColumn = statColumns.find((column) => column.role === 'attack');
  const attackStat = stats.find((stat) => stat.key === attackColumn?.key);
  const autoFused =
    fusible &&
    attackStat !== undefined &&
    attackStat.primeUnfused !== null &&
    attackStat.current > attackStat.primeUnfused;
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
    autoFused,
    primeUnknown,
    stats,
    rawGapUnfused,
    rawGapFused,
    rangeGainUnfused,
    rangeGainFused,
    percentileUnfused: gearPercentile(
      stats,
      false,
      statColumns,
      rangeWeights,
    ),
    percentileFused: gearPercentile(stats, true, statColumns, rangeWeights),
    currentSummary: formatCurrentSummary(gearItem.stats, statColumns),
  };
}

export function buildGearProgressionReport(
  card: CharacterInfoCard,
  rangeWeights: GearRangeWeights | null = null,
): GearProgressionReport {
  const profile = characterStatProfile(card);
  const statColumns = statColumnsFromProfile(profile);
  const stage = detectGearStage(card);
  const recommendedBosses = getNextBossRecommendations(stage);
  const nextBoss = recommendedBosses[0] ?? null;
  const timeline = buildProgressionTimeline(stage, card);
  const nonBossLevelMilestones = buildNonBossLevelMilestones(card);
  const slotLabels = buildEquipmentSlotLabels(card.equipment);
  const items = card.equipment.gear.map((gearItem) =>
    auditGearItem(
      gearItem,
      profile.primary,
      slotLabels.get(gearItem) ??
        getEquipmentSlotLabel(gearItem.slot, gearItem.slotIndex, gearItem.name),
      statColumns,
      rangeWeights,
    ),
  );
  const scoreOf = (item: AuditedGearItem) =>
    rangeWeights ? item.rangeGainUnfused : item.rawGapUnfused;
  const suggestions = [...items]
    .filter((item) => {
      const score = scoreOf(item);
      return score !== null && score > 0;
    })
    .sort((a, b) => (scoreOf(b) ?? 0) - (scoreOf(a) ?? 0));
  return {
    stage,
    nextBoss,
    recommendedBosses,
    timeline,
    nonBossLevelMilestones,
    statColumns,
    rangeWeights,
    items,
    suggestions,
  };
}
