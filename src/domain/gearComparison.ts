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
  netGainKind: 'range' | 'spellPower';
  rangeBasisAvailable: boolean;
}

export interface GearComparisonStatDiff {
  key: string;
  label: string;
  left: number;
  right: number;
  difference: number;
}

export interface GearComparisonRow {
  id: string;
  slotLabel: string;
  left: GearComparisonCell | null;
  right: GearComparisonCell | null;
  sameItem: boolean;
  statDiffs: GearComparisonStatDiff[];
}

export interface GearComparisonSide {
  report: GearProgressionReport;
  fusedSelections: Record<string, boolean>;
}

export function hasMatchingStatProfiles(
  leftReport: GearProgressionReport,
  rightReport: GearProgressionReport,
): boolean {
  return (
    leftReport.statColumns.length === rightReport.statColumns.length &&
    leftReport.statColumns.every(
      (column, index) => column.key === rightReport.statColumns[index]?.key,
    )
  );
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

function sortByQuality(
  items: AuditedGearItem[],
  report: GearProgressionReport,
): AuditedGearItem[] {
  return [...items].sort((a, b) => {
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
}

function groupGearItems(items: AuditedGearItem[]) {
  const groups = new Map<string, AuditedGearItem[]>();
  for (const item of items) {
    const base = baseSlotLabel(item.slotLabel);
    const group = groups.get(base);
    if (group) group.push(item);
    else groups.set(base, [item]);
  }
  return groups;
}

function itemNameKey(item: AuditedGearItem): string {
  return item.name.trim().toLowerCase();
}

function makeComparisonCell(
  item: AuditedGearItem,
  side: GearComparisonSide,
): GearComparisonCell {
  const usesRangeGain = side.report.rangeWeights !== null;
  const netGainKind = side.report.rangeWeights?.magician
    ? 'spellPower'
    : 'range';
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
    netGainKind,
    rangeBasisAvailable: usesRangeGain,
  };
}

function buildStatDiffs(
  left: GearComparisonCell | null,
  right: GearComparisonCell | null,
  sharedColumns: GearProgressionReport['statColumns'],
): GearComparisonStatDiff[] {
  if (!left || !right || !left.item.recognized || !right.item.recognized) {
    return [];
  }
  const leftStats = new Map(left.stats.map((stat) => [stat.key, stat]));
  const rightStats = new Map(right.stats.map((stat) => [stat.key, stat]));
  return sharedColumns
    .map((column) => {
      const leftValue = leftStats.get(column.key)?.current ?? 0;
      const rightValue = rightStats.get(column.key)?.current ?? 0;
      return {
        key: column.key,
        label: column.label,
        left: leftValue,
        right: rightValue,
        difference: leftValue - rightValue,
      };
    })
    .filter((diff) => diff.difference !== 0);
}

function pairDuplicateItems(
  leftItems: AuditedGearItem[],
  rightItems: AuditedGearItem[],
  leftReport: GearProgressionReport,
  rightReport: GearProgressionReport,
  base: string,
): Array<{ left: AuditedGearItem | null; right: AuditedGearItem | null }> {
  const leftSorted = sortByQuality(leftItems, leftReport);
  const rightSorted = sortByQuality(rightItems, rightReport);
  if (base === 'Weapon') {
    const count = Math.max(leftSorted.length, rightSorted.length);
    return Array.from({ length: count }, (_, index) => ({
      left: leftSorted[index] ?? null,
      right: rightSorted[index] ?? null,
    }));
  }

  const rightQueues = new Map<string, AuditedGearItem[]>();
  for (const item of rightSorted) {
    const key = itemNameKey(item);
    const queue = rightQueues.get(key);
    if (queue) queue.push(item);
    else rightQueues.set(key, [item]);
  }
  const pairs: Array<{
    left: AuditedGearItem | null;
    right: AuditedGearItem | null;
  }> = [];
  const remainingLeft: AuditedGearItem[] = [];
  for (const leftItem of leftSorted) {
    const queue = rightQueues.get(itemNameKey(leftItem));
    if (queue && queue.length > 0) {
      pairs.push({ left: leftItem, right: queue.shift() ?? null });
    } else {
      remainingLeft.push(leftItem);
    }
  }
  const remainingRight = Array.from(rightQueues.values())
    .flat()
    .sort((a, b) => {
      if (a.recognized !== b.recognized) return a.recognized ? -1 : 1;
      const aScore = duplicateQualityScore(a, rightReport);
      const bScore = duplicateQualityScore(b, rightReport);
      if (aScore.attack !== bScore.attack) {
        return bScore.attack - aScore.attack;
      }
      if (aScore.currentStatSum !== bScore.currentStatSum) {
        return bScore.currentStatSum - aScore.currentStatSum;
      }
      return a.name.localeCompare(b.name);
    });
  const remainingCount = Math.max(remainingLeft.length, remainingRight.length);
  for (let index = 0; index < remainingCount; index += 1) {
    pairs.push({
      left: remainingLeft[index] ?? null,
      right: remainingRight[index] ?? null,
    });
  }
  return pairs;
}

/**
 * Align two characters' equipped progression gear by slot category. Duplicate
 * slots with the same item name are paired first for non-weapon slots (for
 * example common rings/pendants), then remaining items are paired by quality.
 * Weapons are paired by quality so combat weapons appear before decorations.
 */
export function buildGearComparisonRows(
  left: GearComparisonSide,
  right: GearComparisonSide,
): GearComparisonRow[] {
  const leftGroups = groupGearItems([
    ...left.report.items,
    ...left.report.petItems,
  ]);
  const rightGroups = groupGearItems([
    ...right.report.items,
    ...right.report.petItems,
  ]);
  const baseOrder: string[] = [];
  for (const base of leftGroups.keys()) baseOrder.push(base);
  for (const base of rightGroups.keys()) {
    if (!baseOrder.includes(base)) baseOrder.push(base);
  }

  const sharedStatColumns = hasMatchingStatProfiles(left.report, right.report)
    ? left.report.statColumns
    : [];

  const rows: GearComparisonRow[] = [];
  for (const base of baseOrder) {
    const leftItems = leftGroups.get(base) ?? [];
    const rightItems = rightGroups.get(base) ?? [];
    const pairs = pairDuplicateItems(
      leftItems,
      rightItems,
      left.report,
      right.report,
      base,
    );
    pairs.forEach((pair, index) => {
      const leftCell = pair.left
        ? makeComparisonCell(pair.left, left)
        : null;
      const rightCell = pair.right
        ? makeComparisonCell(pair.right, right)
        : null;
      const sameItem =
        leftCell !== null &&
        rightCell !== null &&
        (leftCell.item.itemId ?? leftCell.item.name) ===
          (rightCell.item.itemId ?? rightCell.item.name);
      rows.push({
        id: `${base}-${index + 1}`,
        slotLabel:
          pairs.length > 1 ? `${base} #${index + 1}` : base,
        left: leftCell,
        right: rightCell,
        sameItem,
        statDiffs: buildStatDiffs(leftCell, rightCell, sharedStatColumns),
      });
    });
  }
  return rows;
}
