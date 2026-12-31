import type { CharacterInfoCard } from '../characterInfo';
import { getJobStatProfileForJob } from '../gameRegistry';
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
  const profile = getJobStatProfileForJob(job);
  if (!profile) return null;
  return {
    primary: profile.primary,
    secondary: profile.secondary[0] ?? profile.primary,
    attack: profile.attack,
  };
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
