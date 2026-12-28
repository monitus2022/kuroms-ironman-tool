import { formatNumber } from '../../format';
import type { CharacterInfoCard } from '../characterInfo';
import {
  CRAFTING_GEMS_BY_ID,
  CRAFTING_RULES,
  CRA_SPIRIT_IDS,
  DEFAULT_SECONDARY_STAT,
  FUSIONS,
  GEAR_STAT_LABELS,
  GEAR_STAT_ORDER,
  ITEM_BY_ID,
  MAKER_CRAFTED_IDS,
  POOL_BY_ITEM_ID,
  PROGRESSION_ITEM_NAMES,
  SETS_BY_ITEM_ID,
  SET_BY_ID,
  STAT_CRYSTAL_BY_MAIN_STAT,
  SUPERIOR_IDS,
  type GearSet,
  type ItemReference,
} from './data';
import type {
  GearPrimaryStat,
  GearPrimeBreakdown,
  GearPrimeComponent,
  GearStatColumn,
  GearStatKey,
  PrimeValues,
} from './types';

interface UnfusedPrimeResult {
  values: Record<GearStatKey, number | null>;
  breakdowns: Record<GearStatKey, GearPrimeBreakdown | null>;
}

export interface CharacterStatProfile {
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

export function characterStatProfile(card: CharacterInfoCard): CharacterStatProfile {
  const fromJob = profileFromJob(card.job);
  if (fromJob) return fromJob;
  const primary = primaryStatFromCardStats(card);
  return {
    primary,
    secondary: DEFAULT_SECONDARY_STAT[primary],
    attack: primary === 'int' ? 'matk' : 'watk',
  };
}

export function statColumnsFromProfile(profile: CharacterStatProfile): GearStatColumn[] {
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

export function defaultStatColumnsForMainStat(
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

export function baseRange(item: ItemReference, key: GearStatKey): { min: number | null; max: number | null; roll: number | null } {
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
