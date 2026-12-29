import {
  BASE_CLASSES,
  getBaseClassDef,
  type BaseClassId,
} from '../jobCatalog';
import { ENDGAME_MIN_LEVEL, RANKING_PAGE_SIZE } from './constants';
import type {
  IronmanRankingPlayer,
  RankingClassFilter,
  RankingSortKey,
  RankingStatusFilter,
} from './types';

export function parseRankingClassOption(value: string): RankingClassFilter {
  if (value.startsWith('base:')) {
    const id = value.slice('base:'.length) as BaseClassId;
    if (getBaseClassDef(id)) return { kind: 'baseClass', baseClassId: id };
  }
  if (value.startsWith('job:')) {
    const id = value.slice('job:'.length);
    for (const baseClass of BASE_CLASSES) {
      if (baseClass.jobs.some((job) => job.id === id)) {
        return { kind: 'job', jobLineId: id };
      }
    }
  }
  return { kind: 'all' };
}

export function filterRankingPlayers(
  players: IronmanRankingPlayer[],
  filters: {
    search?: string;
    status?: RankingStatusFilter;
    classFilter?: RankingClassFilter;
    minLevel?: number;
  },
): IronmanRankingPlayer[] {
  const query = (filters.search ?? '').trim().toLowerCase();
  const status = filters.status ?? 'all';
  const classFilter = filters.classFilter ?? { kind: 'all' as const };
  const minLevel = filters.minLevel ?? 0;
  return players.filter((player) => {
    if (player.level < minLevel) return false;
    if (status !== 'all' && player.status !== status) return false;
    if (classFilter.kind === 'baseClass') {
      if (player.baseClassId !== classFilter.baseClassId) return false;
    } else if (classFilter.kind === 'job') {
      if (player.jobLineId !== classFilter.jobLineId) return false;
    }
    if (query && !player.name.toLowerCase().includes(query)) return false;
    return true;
  });
}

function compareRankingTieBreak(
  a: IronmanRankingPlayer,
  b: IronmanRankingPlayer,
): number {
  return (
    b.level - a.level ||
    b.exp - a.exp ||
    a.name.localeCompare(b.name) ||
    a.id - b.id ||
    a.status.localeCompare(b.status)
  );
}

export function sortRankingPlayers(
  players: IronmanRankingPlayer[],
  sortKey: RankingSortKey,
): IronmanRankingPlayer[] {
  const sorted = [...players];
  sorted.sort((a, b) => {
    let primary = 0;
    switch (sortKey) {
      case 'fame':
        primary = b.fame - a.fame;
        break;
      case 'quests':
        primary = b.questsCompleted - a.questsCompleted;
        break;
      case 'bosses':
        primary = b.bossesKilled - a.bossesKilled;
        break;
      case 'playtime':
        primary = b.playtimeMs - a.playtimeMs;
        break;
      case 'level':
      default:
        primary = b.level - a.level || b.exp - a.exp;
        break;
    }
    return primary || compareRankingTieBreak(a, b);
  });
  return sorted;
}

export type RankingDistributionDimension = 'base-class' | 'job' | 'guild';

export interface RankingDistributionEntry {
  key: string;
  label: string;
  count: number;
  percentage: number;
  baseClassId: BaseClassId | null;
}

export const OTHER_GUILDS_KEY = 'other-guilds';

export function buildRankingDistribution(
  players: IronmanRankingPlayer[],
  dimension: RankingDistributionDimension,
): RankingDistributionEntry[] {
  const counts = new Map<
    string,
    { label: string; count: number; baseClassId: BaseClassId | null }
  >();
  const eligiblePlayers =
    dimension === 'guild'
      ? players.filter((player) => player.status !== 'group')
      : players;
  const total = eligiblePlayers.length;
  for (const player of eligiblePlayers) {
    let key: string;
    let label: string;
    let baseClassId: BaseClassId | null;
    if (dimension === 'base-class') {
      key = player.baseClassId ?? 'other';
      label = player.baseClassLabel ?? 'Other / Unknown';
      baseClassId = player.baseClassId;
    } else if (dimension === 'job') {
      key = player.jobLineId ?? `job:${player.job}`;
      label = player.jobLineLabel ?? player.currentJobLabel;
      baseClassId = player.baseClassId;
    } else {
      const guildName = player.guildName.trim();
      key = guildName ? `guild:${guildName.toLowerCase()}` : 'no-guild';
      label = guildName || 'No guild';
      baseClassId = null;
    }
    const existing = counts.get(key);
    if (existing) {
      existing.count += 1;
    } else {
      counts.set(key, { label, count: 1, baseClassId });
    }
  }
  const entries = [...counts.entries()]
    .map(([key, value]) => ({
      key,
      label: value.label,
      count: value.count,
      percentage: total > 0 ? (value.count / total) * 100 : 0,
      baseClassId: value.baseClassId,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
  if (dimension !== 'guild') return entries;

  const visibleEntries = entries.filter(
    (entry) => entry.key === 'no-guild' || entry.count * 100 >= total,
  );
  const otherCount = entries.reduce(
    (sum, entry) =>
      entry.key !== 'no-guild' && entry.count * 100 < total
        ? sum + entry.count
        : sum,
    0,
  );
  if (otherCount > 0) {
    visibleEntries.push({
      key: OTHER_GUILDS_KEY,
      label: 'Other',
      count: otherCount,
      percentage: total > 0 ? (otherCount / total) * 100 : 0,
      baseClassId: null,
    });
  }
  return visibleEntries;
}

export function buildRankingLevelDistribution(
  players: IronmanRankingPlayer[],
  minLevel: number = ENDGAME_MIN_LEVEL,
): RankingDistributionEntry[] {
  if (players.length === 0) return [];
  const total = players.length;
  let highestLevel = minLevel;
  const counts = new Map<number, number>();
  for (const player of players) {
    highestLevel = Math.max(highestLevel, player.level);
    counts.set(player.level, (counts.get(player.level) ?? 0) + 1);
  }
  const entries: RankingDistributionEntry[] = [];
  for (let level = highestLevel; level >= minLevel; level -= 1) {
    const count = counts.get(level) ?? 0;
    entries.push({
      key: `level:${level}`,
      label: `Lv ${level}`,
      count,
      percentage: (count / total) * 100,
      baseClassId: null,
    });
  }
  return entries;
}

export interface RankedRankingPlayer extends IronmanRankingPlayer {
  rank: number;
}

export function rankRankingPlayers(
  players: IronmanRankingPlayer[],
): RankedRankingPlayer[] {
  return players.map((player, index) => ({ ...player, rank: index + 1 }));
}

export function paginateRankingPlayers<T>(
  players: T[],
  page: number,
  pageSize: number = RANKING_PAGE_SIZE,
): {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  pageItems: T[];
} {
  const totalItems = players.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const safePage =
    totalPages === 0 ? 1 : Math.min(Math.max(Math.round(page) || 1, 1), totalPages);
  const start = (safePage - 1) * pageSize;
  return {
    page: safePage,
    pageSize,
    totalItems,
    totalPages,
    pageItems: players.slice(start, start + pageSize),
  };
}
