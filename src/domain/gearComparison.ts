import type { CharacterInfoCard } from './characterInfo';
import type {
  AuditedGearItem,
  GearProgressionReport,
} from './gearProgression';

export function gearItemKey(item: AuditedGearItem): string {
  return `${item.position ?? 'x'}-${item.slot}-${item.slotIndex ?? 'x'}-${item.itemId ?? item.name}`;
}

export function resolveFusedSelection(
  item: AuditedGearItem,
  key: string,
  fusedSelections: Record<string, boolean>,
): boolean {
  if (!item.fusible) return false;
  if (Object.prototype.hasOwnProperty.call(fusedSelections, key)) {
    return fusedSelections[key] === true;
  }
  return item.autoFused;
}

export function selectedUpgradeGap(
  item: AuditedGearItem,
  selectedFused: boolean,
  usesRangeGain: boolean,
): number | null {
  if (usesRangeGain) {
    return selectedFused && item.rangeGainFused !== null
      ? item.rangeGainFused
      : item.rangeGainUnfused;
  }
  return selectedFused && item.rawGapFused !== null
    ? item.rawGapFused
    : item.rawGapUnfused;
}

export interface GearComparisonStat {
  key: string;
  label: string;
  current: number;
  prime: number | null;
  gap: number | null;
}

export interface GearComparisonCell {
  item: AuditedGearItem;
  key: string;
  selectedFused: boolean;
  stats: GearComparisonStat[];
  percentile: number | null;
  netGain: number | null;
  rangeBasisAvailable: boolean;
}

export interface GearComparisonRow {
  id: string;
  slotLabel: string;
  left: GearComparisonCell | null;
  right: GearComparisonCell | null;
  sameItem: boolean;
}

export interface GearComparisonSide {
  report: GearProgressionReport;
  fusedSelections: Record<string, boolean>;
}

function baseSlotLabel(slotLabel: string): string {
  return slotLabel.replace(/ #\d+$/, '');
}

function duplicateQualityScore(
  item: AuditedGearItem,
  report: GearProgressionReport,
) {
  const attackKey = report.statColumns.find(
    (column) => column.role === 'attack',
  )?.key;
  const attack = item.stats.find((stat) => stat.key === attackKey)?.current ?? 0;
  const currentStatSum = item.stats.reduce(
    (sum, stat) => sum + stat.current,
    0,
  );
  return { attack, currentStatSum };
}

function indexGearItems(
  items: AuditedGearItem[],
  report: GearProgressionReport,
) {
  const groups = new Map<string, AuditedGearItem[]>();
  for (const item of items) {
    const base = baseSlotLabel(item.slotLabel);
    const group = groups.get(base);
    if (group) group.push(item);
    else groups.set(base, [item]);
  }
  const entries: Array<{
    base: string;
    index: number;
    item: AuditedGearItem;
  }> = [];
  for (const [base, group] of groups) {
    const sorted = [...group].sort((a, b) => {
      if (a.recognized !== b.recognized) return a.recognized ? -1 : 1;
      const aScore = duplicateQualityScore(a, report);
      const bScore = duplicateQualityScore(b, report);
      if (aScore.attack !== bScore.attack) {
        return bScore.attack - aScore.attack;
      }
      if (aScore.currentStatSum !== bScore.currentStatSum) {
        return bScore.currentStatSum - aScore.currentStatSum;
      }
      return a.name.localeCompare(b.name);
    });
    sorted.forEach((item, index) => {
      entries.push({ base, index: index + 1, item });
    });
  }
  return entries;
}

function makeComparisonCell(
  item: AuditedGearItem,
  side: GearComparisonSide,
): GearComparisonCell {
  const usesRangeGain = side.report.rangeWeights !== null;
  const key = gearItemKey(item);
  const selectedFused = resolveFusedSelection(
    item,
    key,
    side.fusedSelections,
  );
  const stats: GearComparisonStat[] = item.stats.map((stat) => ({
    key: stat.key,
    label: stat.label,
    current: stat.current,
    prime: selectedFused ? stat.primeFused : stat.primeUnfused,
    gap: selectedFused ? stat.gapFused : stat.gapUnfused,
  }));
  return {
    item,
    key,
    selectedFused,
    stats,
    percentile: selectedFused
      ? item.percentileFused
      : item.percentileUnfused,
    netGain: selectedUpgradeGap(item, selectedFused, usesRangeGain),
    rangeBasisAvailable: usesRangeGain,
  };
}

/**
 * Align two characters' equipped progression gear by slot category and
 * occurrence order so comparisons pair Hat #1 with Hat #1 and so on.
 */
export function buildGearComparisonRows(
  left: GearComparisonSide,
  right: GearComparisonSide,
): GearComparisonRow[] {
  const leftEntries = indexGearItems(left.report.items, left.report);
  const rightEntries = indexGearItems(right.report.items, right.report);

  const baseOrder: string[] = [];
  const addBases = (entries: ReturnType<typeof indexGearItems>) => {
    for (const entry of entries) {
      if (!baseOrder.includes(entry.base)) baseOrder.push(entry.base);
    }
  };
  addBases(leftEntries);
  addBases(rightEntries);

  const leftBySlot = new Map(
    leftEntries.map((entry) => [`${entry.base}|${entry.index}`, entry.item]),
  );
  const rightBySlot = new Map(
    rightEntries.map((entry) => [`${entry.base}|${entry.index}`, entry.item]),
  );

  const rows: GearComparisonRow[] = [];
  for (const base of baseOrder) {
    const leftCount = leftEntries.filter((entry) => entry.base === base).length;
    const rightCount = rightEntries.filter(
      (entry) => entry.base === base,
    ).length;
    const maxCount = Math.max(leftCount, rightCount);
    for (let index = 1; index <= maxCount; index += 1) {
      const leftItem = leftBySlot.get(`${base}|${index}`) ?? null;
      const rightItem = rightBySlot.get(`${base}|${index}`) ?? null;
      const leftCell = leftItem
        ? makeComparisonCell(leftItem, left)
        : null;
      const rightCell = rightItem
        ? makeComparisonCell(rightItem, right)
        : null;
      const sameItem =
        leftCell !== null &&
        rightCell !== null &&
        (leftCell.item.itemId ?? leftCell.item.name) ===
          (rightCell.item.itemId ?? rightCell.item.name);
      rows.push({
        id: `${base}-${index}`,
        slotLabel: maxCount > 1 ? `${base} #${index}` : base,
        left: leftCell,
        right: rightCell,
        sameItem,
      });
    }
  }
  return rows;
}


export interface GearComparisonStatRow {
  key: string;
  label: string;
  leftBase: number | null;
  leftEquipment: number;
  leftTotal: number | null;
  rightBase: number | null;
  rightEquipment: number;
  rightTotal: number | null;
  difference: number | null;
}

const BASE_STAT_KEYS = new Set(['str', 'dex', 'int', 'luk']);

function equipmentStatTotal(
  card: CharacterInfoCard,
  statKey: string,
): number {
  const items = [
    ...card.equipment.gear,
    ...card.equipment.cosmetic,
    ...card.equipment.pet,
  ];
  return items.reduce((sum, item) => {
    const value = item.stats[statKey];
    return sum + (typeof value === 'number' && Number.isFinite(value) ? value : 0);
  }, 0);
}

function cardBaseStat(
  card: CharacterInfoCard,
  statKey: string,
): number | null {
  if (!BASE_STAT_KEYS.has(statKey)) return 0;
  const value = card.stats[statKey as 'str' | 'dex' | 'int' | 'luk'];
  return value === null || value === undefined ? null : value;
}

/**
 * Compare shared relevant stat totals for two characters. Totals are public
 * card base stats + displayed equipment stats (no skills/passives/set bonuses).
 */
export function buildGearComparisonStatRows(
  leftCard: CharacterInfoCard,
  leftReport: GearProgressionReport,
  rightCard: CharacterInfoCard,
  rightReport: GearProgressionReport,
): GearComparisonStatRow[] {
  const columns: Array<{ key: string; label: string }> = [];
  const seen = new Set<string>();
  for (const column of [...leftReport.statColumns, ...rightReport.statColumns]) {
    if (seen.has(column.key)) continue;
    seen.add(column.key);
    columns.push({ key: column.key, label: column.label });
  }
  const statOrder = ['str', 'dex', 'int', 'luk', 'watk', 'matk'];
  columns.sort(
    (a, b) => statOrder.indexOf(a.key) - statOrder.indexOf(b.key),
  );
  return columns.map(({ key, label }) => {
    const leftBase = cardBaseStat(leftCard, key);
    const rightBase = cardBaseStat(rightCard, key);
    const leftEquipment = equipmentStatTotal(leftCard, key);
    const rightEquipment = equipmentStatTotal(rightCard, key);
    const leftTotal = leftBase === null ? null : leftBase + leftEquipment;
    const rightTotal = rightBase === null ? null : rightBase + rightEquipment;
    return {
      key,
      label,
      leftBase,
      leftEquipment,
      leftTotal,
      rightBase,
      rightEquipment,
      rightTotal,
      difference:
        leftTotal === null || rightTotal === null
          ? null
          : leftTotal - rightTotal,
    };
  });
}
