import type { CharacterInfoCard } from '../characterInfo';
import {
  BOSS_BY_ORDER,
  CRA_SPIRIT_IDS,
  ITEM_BY_ID,
  ITEM_STAGE_ORDER,
  NON_BOSS_PROGRESSION,
  PROGRESSION_BOSSES,
  SETS_BY_ITEM_ID,
  type NonBossProgressionEntry,
} from './data';
import { getBossClearRecords } from './bossHistory';
import { getGearItemName } from './prime';
import type {
  DetectedGearStage,
  NextBossRecommendation,
  ProgressionNonBossItem,
  ProgressionTimelineNode,
} from './types';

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

/**
 * Build the full opt-in gear progression timeline from the curated boss data.
 * Pink Bean is skipped, CRA is one grouped node, and statuses reflect the
 * detected equipped-gear stage (not cleared boss records).
 */
export function buildProgressionTimeline(
  stage: DetectedGearStage,
  card: CharacterInfoCard,
): ProgressionTimelineNode[] {
  const clearRecords = getBossClearRecords(card);
  const craBossIds = PROGRESSION_BOSSES.filter((boss) =>
    CRA_GROUP_BOSS_ORDERS.has(boss.order),
  ).map((boss) => boss.id);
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
        const craClears = craBossIds
          .map((bossId) => clearRecords.get(bossId))
          .filter((clear): clear is NonNullable<typeof clear> => Boolean(clear));
        nodes.push({
          id: CRA_GROUP_ID,
          name: 'Chaos Root Abyss',
          kind: 'group',
          status: 'future',
          upcoming: false,
          bosses: CRA_GROUP_BOSS_NAMES,
          ...(craClears.length > 0 ? { bossClears: craClears } : {}),
        });
      }
      continue;
    }
    const keyDrops = boss.keyItemIds
      .map(getGearItemName)
      .filter((name) => !name.startsWith('Item '));
    const clear = clearRecords.get(boss.id);
    nodes.push({
      id: boss.id,
      name: boss.name,
      kind: 'boss',
      status: 'future',
      upcoming: boss.upcoming === true,
      ...(keyDrops.length > 0 ? { keyDrops } : {}),
      ...(clear ? { bossClears: [clear] } : {}),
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
