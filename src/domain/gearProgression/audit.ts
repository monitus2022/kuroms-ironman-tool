import {
  buildEquipmentSlotLabels,
  getEquipmentSlotLabel,
  type CharacterInfoCard,
} from '../characterInfo';
import { ITEM_BY_ID, SUPERIOR_IDS } from './data';
import {
  characterStatProfile,
  defaultStatColumnsForMainStat,
  statColumnsFromProfile,
} from './stats';
import { baseRange } from './rules';
import { getGearItemPrimeValues } from './prime';
import {
  buildNonBossLevelMilestones,
  buildProgressionTimeline,
  detectGearStage,
  getNextBossRecommendations,
} from './stage';
import type {
  AuditedGearItem,
  GearAuditStat,
  GearProgressionReport,
  GearRangeWeights,
  GearStatColumn,
  GearStatKey,
} from './types';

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
      upgrades: gearItem.upgrades,
      slotsLeft: gearItem.slotsLeft,
      recognized: false,
      isSuperior: false,
      fusible: false,
      autoFused: false,
      primeUnknown: true,
      stats: [],
      fusion: null,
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
  let fusion: AuditedGearItem['fusion'] = null;
  if (fusible && primeValues?.donor) {
    const bonuses: Array<{ key: GearStatKey; label: string; value: number }> = [];
    let rawGain = 0;
    let rangeGain: number | null = rangeWeights ? 0 : null;
    for (const column of statColumns) {
      const fusionBonus =
        primeValues.breakdowns.fused?.[column.key]?.components.find(
          (component) => component.key === 'fusion',
        )?.value ?? 0;
      if (fusionBonus <= 0) continue;
      bonuses.push({
        key: column.key,
        label: column.label,
        value: fusionBonus,
      });
      rawGain += fusionBonus;
      if (rangeWeights && rangeGain !== null) {
        rangeGain += fusionBonus * rangeGainPerPoint(column, rangeWeights);
      }
    }
    fusion = {
      donor: primeValues.donor,
      bonuses,
      rawGain,
      rangeGain,
    };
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
    upgrades: gearItem.upgrades,
    slotsLeft: gearItem.slotsLeft,
    recognized: true,
    isSuperior,
    fusible,
    autoFused,
    primeUnknown,
    stats,
    fusion,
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
