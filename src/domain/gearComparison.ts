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

function indexGearItems(items: AuditedGearItem[]) {
  const counts = new Map<string, number>();
  const entries: Array<{
    base: string;
    index: number;
    item: AuditedGearItem;
  }> = [];
  for (const item of items) {
    const base = baseSlotLabel(item.slotLabel);
    const index = (counts.get(base) ?? 0) + 1;
    counts.set(base, index);
    entries.push({ base, index, item });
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
  const leftEntries = indexGearItems(left.report.items);
  const rightEntries = indexGearItems(right.report.items);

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
