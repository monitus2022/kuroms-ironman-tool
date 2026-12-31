import type { CharacterInfoCard } from '../characterInfo';
import {
  DEFAULT_SECONDARY_STAT,
  GEAR_STAT_LABELS,
  GEAR_STAT_ORDER,
} from './data';
import type {
  GearPrimaryStat,
  GearStatColumn,
  GearStatKey,
} from './types';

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
    ...(profile.primary === 'int' && profile.attack === 'matk'
      ? []
      : [
          {
            key: profile.secondary,
            label: GEAR_STAT_LABELS[profile.secondary],
            role: 'secondary' as const,
          },
        ]),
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
