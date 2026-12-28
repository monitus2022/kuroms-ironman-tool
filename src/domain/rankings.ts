import {
  BASE_CLASSES,
  getBaseClassDef,
  getJobCatalogInfo,
  type BaseClassId,
} from './jobCatalog';

export const RANKING_API_BASE = 'https://playkuro.com/api/rankings';
export const ENDGAME_MIN_LEVEL = 280;
export const RANKING_FETCH_LIMIT = 250;
export const RANKING_MAX_PAGES_PER_MODE = 4;
export const RANKING_PAGE_SIZE = 20;
export const RANKING_CACHE_MS = 60_000;
export const GROUP_RANKING_LIST_LIMIT = 100;
export const GROUP_RANKING_MAX_PAGES = 5;
export const GROUP_DETAIL_CONCURRENCY = 6;

export type RankingStatus = 'hardcore' | 'fallen' | 'group';
export type RankingStatusFilter = 'all' | RankingStatus;
export type RankingSortKey =
  | 'level'
  | 'fame'
  | 'quests'
  | 'bosses'
  | 'playtime';

export type RankingClassFilter =
  | { kind: 'all' }
  | { kind: 'baseClass'; baseClassId: BaseClassId }
  | { kind: 'job'; jobLineId: string };

export interface RankingApiPlayer {
  id: number;
  name: string;
  level: number;
  exp: number;
  expPercent: number;
  job: number;
  fame: number;
  guildName?: string | null;
  ironman_mode: number;
  ironman_deaths: number;
  ironman_bosses_killed: number;
  ironman_playtime: number;
  ironman_start_date?: string | null;
  quests_completed?: number;
}

export interface RankingApiResponse {
  players: RankingApiPlayer[];
  pagination?: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface GroupIronmanListApiGroup {
  id: number;
  group_name: string;
  member_count: number;
  total_level: number | string;
  average_level: number | string;
  created_date?: string | null;
  created_days_ago?: number;
  leader_id?: number;
  leader_name?: string;
  member_names?: string;
  members_detail?: string;
  groupRank?: number;
}

export interface GroupIronmanListApiResponse {
  groups: GroupIronmanListApiGroup[];
  pagination?: {
    page: number;
    limit: number;
    totalItems: number;
    totalPages: number;
  };
}

export interface GroupIronmanMemberApi {
  id: number;
  name: string;
  level: number;
  exp: number;
  expPercent?: number;
  job: number;
  fame?: number;
  guildName?: string | null;
  ironman_mode?: number;
  ironman_deaths?: number;
  ironman_bosses_killed?: number;
  ironman_playtime?: number;
  ironman_start_date?: string | null;
  quests_completed?: number;
  is_leader?: number | boolean;
}

export interface GroupIronmanDetailGroupApi {
  id?: number;
  group_name?: string;
  leader_id?: number;
  created_date?: string | null;
  days_active?: number;
  member_count?: number;
  total_level?: number | string;
  average_level?: number | string;
  highest_level?: number;
  lowest_level?: number;
  total_meso?: number | string;
  total_fame?: number | string;
  total_bosses_killed?: number | string;
  total_deaths?: number | string;
  avg_playtime?: number | string;
  [key: string]: unknown;
}

export interface GroupIronmanDetailApiResponse {
  group?: GroupIronmanDetailGroupApi;
  members?: GroupIronmanMemberApi[];
  achievements?: Array<{
    achievement: string;
    tier: string;
    value: string;
  }>;
}

export interface RankingGroupMember {
  name: string;
  level: number;
  job: number;
}

export interface RankingGroupInfo {
  id: number;
  name: string;
  leaderName: string;
  memberCount: number;
  averageLevel: number;
  totalLevel: number;
  highestLevel: number | null;
  lowestLevel: number | null;
  daysActive: number | null;
  totalBossesKilled: number | null;
  totalDeaths: number | null;
  avgPlaytimeMs: number | null;
  members: RankingGroupMember[];
}

export interface IronmanRankingPlayer {
  id: number;
  name: string;
  level: number;
  exp: number;
  expPercent: number;
  job: number;
  currentJobLabel: string;
  jobLineId: string | null;
  jobLineLabel: string | null;
  baseClassId: BaseClassId | null;
  baseClassLabel: string | null;
  fame: number;
  guildName: string;
  groupName: string;
  groupInfo?: RankingGroupInfo;
  questsCompleted: number;
  bossesKilled: number;
  deaths: number;
  playtimeMs: number;
  startDate: string | null;
  status: RankingStatus;
}

export interface RankingDataset {
  players: IronmanRankingPlayer[];
  fetchedAt: number;
  fetchedByMode: Record<RankingStatus, number>;
}

export class RankingFetchError extends Error {
  status: number | null;

  constructor(message: string, status: number | null = null) {
    super(message);
    this.name = 'RankingFetchError';
    this.status = status;
  }
}

export function normalizeRankingPlayer(
  raw: RankingApiPlayer,
  status: RankingStatus,
): IronmanRankingPlayer {
  const jobInfo = getJobCatalogInfo(Number(raw.job));
  return {
    id: Number(raw.id),
    name: String(raw.name ?? '').trim(),
    level: Number(raw.level) || 0,
    exp: Number(raw.exp) || 0,
    expPercent: Number.isFinite(Number(raw.expPercent))
      ? Number(raw.expPercent)
      : 0,
    job: Number(raw.job) || 0,
    currentJobLabel: jobInfo.currentLabel,
    jobLineId: jobInfo.jobLineId,
    jobLineLabel: jobInfo.jobLineLabel,
    baseClassId: jobInfo.baseClassId,
    baseClassLabel: jobInfo.baseClassLabel,
    fame: Number(raw.fame) || 0,
    guildName: raw.guildName?.trim() ?? '',
    groupName: '',
    questsCompleted: Number(raw.quests_completed) || 0,
    bossesKilled: Number(raw.ironman_bosses_killed) || 0,
    deaths: Number(raw.ironman_deaths) || 0,
    playtimeMs: Number(raw.ironman_playtime) || 0,
    startDate: raw.ironman_start_date ?? null,
    status,
  };
}

export function normalizeGroupRankingPlayer(
  raw: GroupIronmanMemberApi,
  groupName = '',
): IronmanRankingPlayer {
  const player = normalizeRankingPlayer(
    {
      id: Number(raw.id),
      name: String(raw.name ?? ''),
      level: Number(raw.level),
      exp: Number(raw.exp),
      expPercent: Number(raw.expPercent ?? 0),
      job: Number(raw.job),
      fame: Number(raw.fame ?? 0),
      guildName: raw.guildName ?? null,
      ironman_mode: Number(raw.ironman_mode ?? 3),
      ironman_deaths: Number(raw.ironman_deaths ?? 0),
      ironman_bosses_killed: Number(raw.ironman_bosses_killed ?? 0),
      ironman_playtime: Number(raw.ironman_playtime ?? 0),
      ironman_start_date: raw.ironman_start_date ?? null,
      quests_completed: Number(raw.quests_completed ?? 0),
    },
    'group',
  );
  return { ...player, groupName: groupName.trim() };
}

function rankingUrl(apiMode: string, page: number): string {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(RANKING_FETCH_LIMIT),
    job: 'all',
    mode: apiMode,
    sort: 'level',
    search: '',
  });
  return `${RANKING_API_BASE}?${params.toString()}`;
}

function groupRankingUrl(page: number): string {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(GROUP_RANKING_LIST_LIMIT),
    sort: 'average_level',
  });
  return `${RANKING_API_BASE}/group-ironman?${params.toString()}`;
}

function groupDetailUrl(groupId: number | string): string {
  return `${RANKING_API_BASE}/group/${encodeURIComponent(String(groupId))}`;
}

function optionalNumber(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function buildRankingGroupInfo(
  listGroup: GroupIronmanListApiGroup,
  detailGroup: GroupIronmanDetailGroupApi | undefined,
  members: GroupIronmanMemberApi[],
): RankingGroupInfo {
  const id = Number(detailGroup?.id ?? listGroup.id) || 0;
  const name = String(detailGroup?.group_name ?? listGroup.group_name ?? '').trim();
  const leaderId = optionalNumber(detailGroup?.leader_id ?? listGroup.leader_id);
  const leaderMember =
    members.find((member) => Number(member.is_leader) === 1) ??
    (leaderId !== null
      ? members.find((member) => Number(member.id) === leaderId)
      : undefined);
  const memberCount =
    optionalNumber(detailGroup?.member_count) ??
    optionalNumber(listGroup.member_count) ??
    members.length;
  return {
    id,
    name,
    leaderName: String(
      listGroup.leader_name ?? leaderMember?.name ?? '',
    ).trim(),
    memberCount,
    averageLevel:
      optionalNumber(detailGroup?.average_level) ??
      optionalNumber(listGroup.average_level) ??
      0,
    totalLevel:
      optionalNumber(detailGroup?.total_level) ??
      optionalNumber(listGroup.total_level) ??
      0,
    highestLevel: optionalNumber(detailGroup?.highest_level),
    lowestLevel: optionalNumber(detailGroup?.lowest_level),
    daysActive:
      optionalNumber(detailGroup?.days_active) ??
      optionalNumber(listGroup.created_days_ago),
    totalBossesKilled: optionalNumber(detailGroup?.total_bosses_killed),
    totalDeaths: optionalNumber(detailGroup?.total_deaths),
    avgPlaytimeMs: optionalNumber(detailGroup?.avg_playtime),
    members: members.map((member) => ({
      name: String(member.name ?? '').trim(),
      level: Number(member.level) || 0,
      job: Number(member.job) || 0,
    })),
  };
}

async function fetchRankingJson<T>(
  url: string,
  fetcher: typeof fetch,
  signal?: AbortSignal,
): Promise<T> {
  let response: Response;
  try {
    response = await fetcher(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new RankingFetchError(
      'Could not reach the KuroMS ranking service. Check your connection and try again.',
    );
  }
  if (!response.ok) {
    throw new RankingFetchError(
      `The KuroMS ranking service returned HTTP ${response.status}. Try again later.`,
      response.status,
    );
  }
  try {
    return (await response.json()) as T;
  } catch {
    throw new RankingFetchError(
      'The KuroMS ranking service returned an unexpected response.',
    );
  }
}

async function fetchRankingMode(
  apiMode: string,
  status: RankingStatus,
  fetcher: typeof fetch,
  signal?: AbortSignal,
): Promise<IronmanRankingPlayer[]> {
  const collected: IronmanRankingPlayer[] = [];
  for (let page = 1; page <= RANKING_MAX_PAGES_PER_MODE; page += 1) {
    const payload = await fetchRankingJson<Partial<RankingApiResponse>>(
      rankingUrl(apiMode, page),
      fetcher,
      signal,
    );
    if (!payload || !Array.isArray(payload.players)) {
      throw new RankingFetchError(
        'The KuroMS ranking service returned an unexpected response.',
      );
    }
    const rows = payload.players;
    if (rows.length === 0) break;
    collected.push(...rows.map((row) => normalizeRankingPlayer(row, status)));
    const lastLevel = Number(rows[rows.length - 1].level) || 0;
    const totalPages = payload.pagination?.totalPages;
    if (
      lastLevel < ENDGAME_MIN_LEVEL ||
      (typeof totalPages === 'number' && page >= totalPages)
    ) {
      break;
    }
  }
  return collected;
}

function groupMayContainEndgamePlayer(group: GroupIronmanListApiGroup): boolean {
  const memberCount = Math.max(1, Number(group.member_count) || 1);
  const totalLevel = Number(group.total_level);
  if (!Number.isFinite(totalLevel)) return true;
  return totalLevel - (memberCount - 1) >= ENDGAME_MIN_LEVEL;
}

async function fetchGroupRankingList(
  fetcher: typeof fetch,
  signal?: AbortSignal,
): Promise<GroupIronmanListApiGroup[]> {
  const groups: GroupIronmanListApiGroup[] = [];
  for (let page = 1; page <= GROUP_RANKING_MAX_PAGES; page += 1) {
    const payload = await fetchRankingJson<Partial<GroupIronmanListApiResponse>>(
      groupRankingUrl(page),
      fetcher,
      signal,
    );
    if (!payload || !Array.isArray(payload.groups)) {
      throw new RankingFetchError(
        'The KuroMS ranking service returned an unexpected response.',
      );
    }
    groups.push(...payload.groups);
    const totalPages = payload.pagination?.totalPages;
    if (
      payload.groups.length === 0 ||
      (typeof totalPages === 'number' && page >= totalPages)
    ) {
      break;
    }
  }
  return groups;
}

async function fetchGroupRankingPlayers(
  fetcher: typeof fetch,
  signal?: AbortSignal,
): Promise<{ players: IronmanRankingPlayer[]; fetchedMembers: number }> {
  const groups = await fetchGroupRankingList(fetcher, signal);
  const candidates = groups.filter(groupMayContainEndgamePlayer);
  const players: IronmanRankingPlayer[] = [];
  let fetchedMembers = 0;
  let cursor = 0;

  const worker = async () => {
    while (cursor < candidates.length) {
      const group = candidates[cursor];
      cursor += 1;
      let payload: Partial<GroupIronmanDetailApiResponse>;
      try {
        payload = await fetchRankingJson<Partial<GroupIronmanDetailApiResponse>>(
          groupDetailUrl(group.id),
          fetcher,
          signal,
        );
      } catch (error) {
        if (error instanceof RankingFetchError && error.status === 404) {
          continue;
        }
        throw error;
      }
      if (!payload || !Array.isArray(payload.members)) {
        throw new RankingFetchError(
          'The KuroMS ranking service returned an unexpected response.',
        );
      }
      const groupName =
        typeof payload.group?.group_name === 'string' &&
        payload.group.group_name.trim()
          ? payload.group.group_name.trim()
          : String(group.group_name ?? '').trim();
      const groupInfo = buildRankingGroupInfo(
        group,
        payload.group,
        payload.members,
      );
      fetchedMembers += payload.members.length;
      for (const member of payload.members) {
        const player = normalizeGroupRankingPlayer(member, groupName);
        if (player.level >= ENDGAME_MIN_LEVEL) {
          players.push({ ...player, groupInfo });
        }
      }
    }
  };

  const workerCount = Math.min(GROUP_DETAIL_CONCURRENCY, candidates.length);
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return { players, fetchedMembers };
}

export async function fetchEndgameRankings(
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<RankingDataset> {
  const [hardcore, fallen] = await Promise.all([
    fetchRankingMode('hardcore', 'hardcore', fetcher, signal),
    fetchRankingMode('hardcore-fallen', 'fallen', fetcher, signal),
  ]);
  const byId = new Map<string, IronmanRankingPlayer>();
  for (const player of [...hardcore, ...fallen]) {
    if (player.level < ENDGAME_MIN_LEVEL) continue;
    byId.set(`${player.status}:${player.id}`, player);
  }
  return {
    players: [...byId.values()],
    fetchedAt: Date.now(),
    fetchedByMode: {
      hardcore: hardcore.length,
      fallen: fallen.length,
      group: 0,
    },
  };
}

export async function fetchGroupIronmanRankings(
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<RankingDataset> {
  const group = await fetchGroupRankingPlayers(fetcher, signal);
  return {
    players: group.players,
    fetchedAt: Date.now(),
    fetchedByMode: {
      hardcore: 0,
      fallen: 0,
      group: group.fetchedMembers,
    },
  };
}

let rankingCache: RankingDataset | null = null;
let groupRankingCache: RankingDataset | null = null;

export function clearRankingsCache(): void {
  rankingCache = null;
  groupRankingCache = null;
}

export async function loadEndgameRankings(options?: {
  forceRefresh?: boolean;
  signal?: AbortSignal;
  fetcher?: typeof fetch;
}): Promise<RankingDataset> {
  if (
    !options?.forceRefresh &&
    rankingCache &&
    Date.now() - rankingCache.fetchedAt < RANKING_CACHE_MS
  ) {
    return rankingCache;
  }
  const dataset = await fetchEndgameRankings(
    options?.fetcher ?? fetch,
    options?.signal,
  );
  rankingCache = dataset;
  return dataset;
}

export async function loadGroupIronmanRankings(options?: {
  forceRefresh?: boolean;
  signal?: AbortSignal;
  fetcher?: typeof fetch;
}): Promise<RankingDataset> {
  if (
    !options?.forceRefresh &&
    groupRankingCache &&
    Date.now() - groupRankingCache.fetchedAt < RANKING_CACHE_MS
  ) {
    return groupRankingCache;
  }
  const dataset = await fetchGroupIronmanRankings(
    options?.fetcher ?? fetch,
    options?.signal,
  );
  groupRankingCache = dataset;
  return dataset;
}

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
  return [...counts.entries()]
    .map(([key, value]) => ({
      key,
      label: value.label,
      count: value.count,
      percentage: total > 0 ? (value.count / total) * 100 : 0,
      baseClassId: value.baseClassId,
    }))
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label));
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
