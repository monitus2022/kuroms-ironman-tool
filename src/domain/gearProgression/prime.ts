import { formatNumber } from '../../format';
import {
  FUSIONS,
  GEAR_STAT_LABELS,
  ITEM_BY_ID,
  MAKER_CRAFTED_IDS,
  POOL_BY_ITEM_ID,
  PROGRESSION_ITEM_NAMES,
  SETS_BY_ITEM_ID,
  SET_BY_ID,
  SUPERIOR_IDS,
  type ItemReference,
} from './data';
import { craftingGemMax, superiorGemMax } from './gems';
import {
  absorptionMax,
  baseRange,
  itemSlotKey,
  levelingMax,
  scrollingRuleForStat,
  scrollingSlots,
} from './rules';
import type {
  GearPrimeBreakdown,
  GearPrimeComponent,
  GearStatKey,
  PrimeValues,
} from './types';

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
