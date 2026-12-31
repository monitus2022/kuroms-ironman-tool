import type { CharacterInfoCard, CharacterInfoGearItem } from './characterInfo';
import {
  calculateMagicianSpellPower,
  calculateWeaponAttackMultiplier,
  getJobAttackBuffForCardJob,
  getMagicianIntSpellPowerWeight,
  type CharacterAttackBuff,
  type WeaponAttackBuffFlags,
} from './formula';
import { getGearStatColumns, type GearRangeWeights } from './gearProgression';
import { ITEM_BY_ID } from './gearProgression/data';
import type { SiteMode } from '../siteMode';

export const MAPLE_WARRIOR_LEVELS = [10, 20, 30, 40, 50] as const;
export const IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL = 50;
export const IRONMAN_LOOKUP_WATT_BUFFS: WeaponAttackBuffFlags = {
  hasEchoOfHero: false,
  hasCallOfTheWild: true,
  hasEmpressPrayer: true,
};

export function normalizeMapleWarriorLevel(value: unknown): number {
  return MAPLE_WARRIOR_LEVELS.includes(value as (typeof MAPLE_WARRIOR_LEVELS)[number])
    ? (value as number)
    : 50;
}

export function getMapleWarriorBoostPercent(level: number): number {
  const normalized = normalizeMapleWarriorLevel(level);
  return normalized / 2;
}

function weaponMultiplierForItemId(itemId: number | null): number | null {
  if (itemId === null) return null;
  const prefix = Math.floor(itemId / 10000);
  switch (prefix) {
    case 130:
    case 131:
    case 132:
      return 4.2;
    case 140:
    case 141:
    case 142:
      return 4.6;
    case 143:
    case 144:
      return 5.0;
    case 145:
      return 3.4;
    case 146:
    case 147:
    case 133:
    case 134:
    case 149:
    case 153:
      return 3.6;
    case 148:
      return 4.8;
    default:
      return null;
  }
}

/**
 * Pick the character's main combat weapon when the public card has duplicate
 * weapon-slot entries (for example a real equipped weapon plus an Android's
 * decorative Christmas Tree, which also appears in equipment.gear). Prefer
 * recognized curated combat gear, then the higher relevant attack stat,
 * upgrades, item level, and total visible stats. This is independent of card
 * order so the first cosmetic/decorative weapon cannot set the multiplier.
 */
export function selectMainWeapon(
  card: Pick<CharacterInfoCard, 'equipment'>,
  attackKey: 'watk' | 'matk' = 'watk',
): CharacterInfoGearItem | null {
  const candidates = card.equipment.gear.filter(
    (item) =>
      item.slot === 'weapon' &&
      !item.cosmetic &&
      item.group.toLowerCase() !== 'cosmetic',
  );
  if (candidates.length === 0) return null;
  const attackOf = (item: CharacterInfoGearItem) =>
    Number.isFinite(item.stats[attackKey]) ? item.stats[attackKey] : 0;
  const totalStatsOf = (item: CharacterInfoGearItem) =>
    Object.values(item.stats).reduce(
      (sum, value) => sum + (Number.isFinite(value) ? value : 0),
      0,
    );
  return [...candidates].sort((a, b) => {
    const aRecognized =
      a.itemId !== null && ITEM_BY_ID.has(String(a.itemId));
    const bRecognized =
      b.itemId !== null && ITEM_BY_ID.has(String(b.itemId));
    if (aRecognized !== bRecognized) return aRecognized ? -1 : 1;
    const attackDiff = attackOf(b) - attackOf(a);
    if (attackDiff !== 0) return attackDiff;
    const upgradeDiff = (b.upgrades ?? 0) - (a.upgrades ?? 0);
    if (upgradeDiff !== 0) return upgradeDiff;
    const levelDiff = (b.itemLevel ?? 0) - (a.itemLevel ?? 0);
    if (levelDiff !== 0) return levelDiff;
    const statDiff = totalStatsOf(b) - totalStatsOf(a);
    if (statDiff !== 0) return statDiff;
    return a.name.localeCompare(b.name);
  })[0];
}

function sumItemStats(items: CharacterInfoGearItem[]): Record<string, number> {
  const totals: Record<string, number> = {};
  for (const item of items) {
    for (const [key, value] of Object.entries(item.stats)) {
      if (typeof value === 'number' && Number.isFinite(value)) {
        totals[key] = (totals[key] ?? 0) + value;
      }
    }
  }
  return totals;
}

export interface LookupRangeBasisOptions {
  mode: SiteMode;
  mapleWarriorLevel: number;
  buffs: WeaponAttackBuffFlags;
}

export type LookupRangeBasisKind = 'physical' | 'magician';

export interface LookupRangeBasisDetails {
  kind: LookupRangeBasisKind;
  weights: GearRangeWeights;
  mapleWarriorLevel: number;
  mapleWarriorBoostPercent: number;
  baseStats: Record<'str' | 'dex' | 'int' | 'luk', number>;
  boostedBaseStats: Record<'str' | 'dex' | 'int' | 'luk', number>;
  equipmentStats: Record<string, number>;
  finalStats: Record<'str' | 'dex' | 'int' | 'luk', number>;
  mainStatKey: 'str' | 'dex' | 'int' | 'luk';
  secondaryStatKeys: Array<'str' | 'dex' | 'int' | 'luk'>;
  attackKey: 'watk' | 'matk';
  mainStat: number;
  secondaryStat: number;
  gearAttack: number;
  watkMultiplier: number;
  panelWatt: number;
  /** Magician current Spell Power S; undefined for physical weapon range bases. */
  spellPower?: number;
  weaponName: string;
  weaponMultiplier: number;
  rangePerMainStat: number;
  rangePerSecondaryStat: number;
  rangePerPanelWatk: number;
  rangePerPreBuffWatt: number;
  activeBuffLabels: string[];
  jobAttackBuff: CharacterAttackBuff | null;
}

export type LookupRangeBasisUnavailableReason =
  | 'unsupported-job'
  | 'missing-weapon'
  | 'missing-stats';

export interface LookupRangeBasisResolution {
  basis: LookupRangeBasisDetails | null;
  unavailableReason: LookupRangeBasisUnavailableReason | null;
}

export function getLookupRangeBasisUnavailableMessage(
  reason: LookupRangeBasisUnavailableReason | null,
): string | null {
  switch (reason) {
    case 'unsupported-job':
      return "Gain estimate is unavailable because this job's damage formula is not supported by the tool. Showing raw stat gaps.";
    case 'missing-weapon':
      return 'Range gain is unavailable because no equipped weapon with a known multiplier was found on the public card. Showing raw stat gaps.';
    case 'missing-stats':
      return 'Gain estimate is unavailable because the public card is missing base main stat or gear attack stats. Showing raw stat gaps.';
    default:
      return null;
  }
}

/**
 * Estimate maximum-range weights from the looked-up character's public card:
 * boosted base stats + sum of displayed equipment stats, gear attack with
 * active Watt buffs (including the automatic individual job attack buff), and
 * equipped weapon multiplier. Using maximum range avoids assuming a job mastery
 * percentage; other passives and set bonuses are intentionally not invented.
 * Ironman mode uses fixed @buffme values (Monkey Warrior Lv 50 and Call of the
 * Wild + Empress's Prayer); Regular mode uses the supplied lookup settings.
 * Magician cards use base spell power S = total INT + 5 × buffed gear Matt +
 * max(0, total INT − 10,000), with the same active attack-buff multiplier
 * applied to equipment Matt.
 */
export function resolveLookupRangeBasis(
  card: CharacterInfoCard,
  options: LookupRangeBasisOptions,
): LookupRangeBasisResolution {
  const profile = getGearStatColumns(card);
  const primaryColumn = profile.find((column) => column.role === 'primary');
  const attackColumn = profile.find((column) => column.role === 'attack');
  const isMagician =
    primaryColumn?.key === 'int' && attackColumn?.key === 'matk';
  if (
    !primaryColumn ||
    !attackColumn ||
    (!isMagician && attackColumn.key !== 'watk')
  ) {
    return { basis: null, unavailableReason: 'unsupported-job' };
  }

  const weapon = selectMainWeapon(
    card,
    isMagician ? 'matk' : 'watk',
  );
  const weaponMultiplier = weaponMultiplierForItemId(weapon?.itemId ?? null);
  if (!isMagician && !weaponMultiplier) {
    return { basis: null, unavailableReason: 'missing-weapon' };
  }

  const equipmentStats = sumItemStats([
    ...card.equipment.gear,
    ...card.equipment.cosmetic,
    ...card.equipment.pet,
  ]);
  const mapleWarriorLevel =
    options.mode === 'ironman'
      ? IRONMAN_LOOKUP_MAPLE_WARRIOR_LEVEL
      : normalizeMapleWarriorLevel(options.mapleWarriorLevel);
  const mapleWarriorBoostPercent = getMapleWarriorBoostPercent(mapleWarriorLevel);
  const boostMultiplier = 1 + mapleWarriorBoostPercent / 100;
  const baseStats: Record<'str' | 'dex' | 'int' | 'luk', number> = {
    str: card.stats.str ?? 0,
    dex: card.stats.dex ?? 0,
    int: card.stats.int ?? 0,
    luk: card.stats.luk ?? 0,
  };
  const boostedBaseStats: Record<'str' | 'dex' | 'int' | 'luk', number> = {
    str: baseStats.str * boostMultiplier,
    dex: baseStats.dex * boostMultiplier,
    int: baseStats.int * boostMultiplier,
    luk: baseStats.luk * boostMultiplier,
  };
  const finalStats: Record<'str' | 'dex' | 'int' | 'luk', number> = {
    str: boostedBaseStats.str + (equipmentStats.str ?? 0),
    dex: boostedBaseStats.dex + (equipmentStats.dex ?? 0),
    int: boostedBaseStats.int + (equipmentStats.int ?? 0),
    luk: boostedBaseStats.luk + (equipmentStats.luk ?? 0),
  };

  const mainKey = primaryColumn.key;
  if (
    mainKey !== 'str' &&
    mainKey !== 'dex' &&
    mainKey !== 'int' &&
    mainKey !== 'luk'
  ) {
    return { basis: null, unavailableReason: 'unsupported-job' };
  }
  const secondaryStatKeys: Array<'str' | 'dex' | 'int' | 'luk'> =
    mainKey === 'luk'
      ? ['str', 'dex']
      : mainKey === 'str'
        ? ['dex']
        : mainKey === 'dex'
          ? ['str']
          : ['luk'];
  const mainStat = finalStats[mainKey];
  const secondaryStat = secondaryStatKeys.reduce(
    (sum, key) => sum + finalStats[key],
    0,
  );
  const gearAttack = equipmentStats[attackColumn.key] ?? 0;
  if (!(mainStat > 0) || !(gearAttack > 0)) {
    return { basis: null, unavailableReason: 'missing-stats' };
  }

  const resolvedWeaponMultiplier = weaponMultiplier ?? 1;
  const effectiveBuffs: WeaponAttackBuffFlags =
    options.mode === 'ironman'
      ? IRONMAN_LOOKUP_WATT_BUFFS
      : {
          ...options.buffs,
          // Match My Character: Echo of Hero is a personal buff that applies
          // automatically whenever Call of the Wild is off.
          hasEchoOfHero: !options.buffs.hasCallOfTheWild,
        };
  const jobAttackBuff = getJobAttackBuffForCardJob(card.job);
  const watkMultiplier =
    calculateWeaponAttackMultiplier(effectiveBuffs) *
    (jobAttackBuff ? 1 + jobAttackBuff.percent / 100 : 1);
  const activeBuffLabels: string[] = [];
  if (jobAttackBuff) activeBuffLabels.push(jobAttackBuff.label);
  if (effectiveBuffs.hasCallOfTheWild) {
    activeBuffLabels.push('Call of the Wild');
  } else if (effectiveBuffs.hasEchoOfHero) {
    activeBuffLabels.push('Echo of Hero');
  }
  if (effectiveBuffs.hasEmpressPrayer) {
    activeBuffLabels.push("Empress's Prayer");
  }

  if (isMagician) {
    const panelMatk = gearAttack * watkMultiplier;
    const spellPower = calculateMagicianSpellPower(mainStat, panelMatk);
    const intWeight = getMagicianIntSpellPowerWeight(mainStat);
    const matkWeight = 5;
    const preBuffMatkWeight = matkWeight * watkMultiplier;
    if (!(spellPower > 0)) {
      return { basis: null, unavailableReason: 'missing-stats' };
    }
    return {
      unavailableReason: null,
      basis: {
        kind: 'magician',
        weights: {
          primary: intWeight,
          secondary: 0,
          attack: preBuffMatkWeight,
          magician: {
            totalInt: mainStat,
            gearMatk: gearAttack,
            attackMultiplier: watkMultiplier,
            spellPower,
          },
        },
        mapleWarriorLevel,
        mapleWarriorBoostPercent,
        baseStats,
        boostedBaseStats,
        equipmentStats,
        finalStats,
        mainStatKey: 'int',
        secondaryStatKeys: [],
        attackKey: 'matk',
        mainStat,
        secondaryStat: 0,
        gearAttack,
        watkMultiplier,
        panelWatt: panelMatk,
        spellPower,
        weaponName: weapon?.name ?? 'Equipped weapon',
        weaponMultiplier: resolvedWeaponMultiplier,
        rangePerMainStat: intWeight,
        rangePerSecondaryStat: 0,
        rangePerPanelWatk: matkWeight,
        rangePerPreBuffWatt: preBuffMatkWeight,
        activeBuffLabels,
        jobAttackBuff,
      },
    };
  }

  const panelWatt = gearAttack * watkMultiplier;
  const rangePerMainStat =
    (resolvedWeaponMultiplier * panelWatt) / 100;
  const rangePerSecondaryStat = panelWatt / 100;
  const rangePerPanelWatk =
    (mainStat * resolvedWeaponMultiplier + secondaryStat) / 100;
  const rangePerPreBuffWatt = rangePerPanelWatk * watkMultiplier;

  if (
    !(rangePerMainStat > 0) ||
    !(rangePerSecondaryStat > 0) ||
    !(rangePerPreBuffWatt > 0)
  ) {
    return { basis: null, unavailableReason: 'missing-stats' };
  }

  return {
    unavailableReason: null,
    basis: {
      kind: 'physical',
      weights: {
        primary: rangePerMainStat,
        secondary: rangePerSecondaryStat,
        attack: rangePerPreBuffWatt,
      },
      mapleWarriorLevel,
      mapleWarriorBoostPercent,
      baseStats,
      boostedBaseStats,
      equipmentStats,
      finalStats,
      mainStatKey: mainKey,
      secondaryStatKeys,
      attackKey: 'watk',
      mainStat,
      secondaryStat,
      gearAttack,
      watkMultiplier,
      panelWatt,
      weaponName: weapon?.name ?? 'Equipped weapon',
      weaponMultiplier: resolvedWeaponMultiplier,
      rangePerMainStat,
      rangePerSecondaryStat,
      rangePerPanelWatk,
      rangePerPreBuffWatt,
      activeBuffLabels,
      jobAttackBuff,
    },
  };
}

export function calculateLookupRangeBasis(
  card: CharacterInfoCard,
  options: LookupRangeBasisOptions,
): LookupRangeBasisDetails | null {
  return resolveLookupRangeBasis(card, options).basis;
}

export function calculateLookupRangeWeights(
  card: CharacterInfoCard,
  options: LookupRangeBasisOptions,
): GearRangeWeights | null {
  return calculateLookupRangeBasis(card, options)?.weights ?? null;
}
