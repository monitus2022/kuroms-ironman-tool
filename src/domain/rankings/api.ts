import {
  ENDGAME_MIN_LEVEL,
  GROUP_DETAIL_CONCURRENCY,
  GROUP_RANKING_LIST_LIMIT,
  GROUP_RANKING_MAX_PAGES,
  RANKING_API_BASE,
  RANKING_CACHE_MS,
  RANKING_FETCH_LIMIT,
  RANKING_MAX_PAGES_PER_MODE,
  REGULAR_RANKING_API_MODE,
  REGULAR_RANKING_FETCH_LIMIT,
  REGULAR_RANKING_PREFETCH_PAGES,
} from './constants';
import { normalizeGroupRankingPlayer, normalizeRankingPlayer } from './normalize';
import {
  RankingFetchError,
  type GroupIronmanDetailApiResponse,
  type GroupIronmanDetailGroupApi,
  type GroupIronmanListApiGroup,
  type GroupIronmanListApiResponse,
  type GroupIronmanMemberApi,
  type IronmanRankingPlayer,
  type RankingApiResponse,
  type RankingDataset,
  type RankingGroupInfo,
  type RankingStatus,
} from './types';

function rankingUrl(
  apiMode: string,
  page: number,
  limit: number = RANKING_FETCH_LIMIT,
): string {
  const params = new URLSearchParams({
    page: String(page),
    limit: String(limit),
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

async function fetchRankingModePaged(
  apiMode: string,
  status: RankingStatus,
  minLevel: number,
  pageLimit: number,
  fetcher: typeof fetch,
  signal?: AbortSignal,
): Promise<IronmanRankingPlayer[]> {
  const collected: IronmanRankingPlayer[] = [];
  const fetchPage = async (page: number): Promise<RankingApiResponse> => {
    const payload = await fetchRankingJson<Partial<RankingApiResponse>>(
      rankingUrl(apiMode, page, pageLimit),
      fetcher,
      signal,
    );
    if (!payload || !Array.isArray(payload.players)) {
      throw new RankingFetchError(
        'The KuroMS ranking service returned an unexpected response.',
      );
    }
    return payload as RankingApiResponse;
  };

  const first = await fetchPage(1);
  if (first.players.length === 0) return collected;
  collected.push(
    ...first.players.map((row) => normalizeRankingPlayer(row, status)),
  );
  const firstRows = first.players;
  const firstLastLevel = Number(firstRows[firstRows.length - 1].level) || 0;
  const totalPages =
    typeof first.pagination?.totalPages === 'number'
      ? first.pagination.totalPages
      : 1;
  if (firstLastLevel < minLevel || totalPages <= 1) return collected;

  let nextPage = 2;
  while (nextPage <= totalPages) {
    const batchPages = Array.from(
      { length: REGULAR_RANKING_PREFETCH_PAGES },
      (_, index) => nextPage + index,
    ).filter((page) => page <= totalPages);
    const payloads = await Promise.all(batchPages.map((page) => fetchPage(page)));
    let stop = false;
    for (let index = 0; index < payloads.length; index += 1) {
      const payload = payloads[index];
      const rows = payload.players;
      if (rows.length === 0) {
        stop = true;
        break;
      }
      collected.push(
        ...rows.map((row) => normalizeRankingPlayer(row, status)),
      );
      const lastLevel = Number(rows[rows.length - 1].level) || 0;
      const payloadTotalPages =
        typeof payload.pagination?.totalPages === 'number'
          ? payload.pagination.totalPages
          : totalPages;
      if (
        lastLevel < minLevel ||
        batchPages[index] >= payloadTotalPages
      ) {
        stop = true;
        break;
      }
    }
    if (stop) break;
    nextPage += batchPages.length;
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
      regular: 0,
      hardcore: hardcore.length,
      fallen: fallen.length,
      group: 0,
    },
  };
}

export async function fetchRegularRankings(
  fetcher: typeof fetch = fetch,
  signal?: AbortSignal,
): Promise<RankingDataset> {
  const [regular, hardcore, fallen] = await Promise.all([
    fetchRankingModePaged(
      REGULAR_RANKING_API_MODE,
      'regular',
      ENDGAME_MIN_LEVEL,
      REGULAR_RANKING_FETCH_LIMIT,
      fetcher,
      signal,
    ),
    fetchRankingMode('hardcore', 'hardcore', fetcher, signal),
    fetchRankingMode('hardcore-fallen', 'fallen', fetcher, signal),
  ]);
  const byId = new Map<string, IronmanRankingPlayer>();
  for (const player of [...regular, ...hardcore, ...fallen]) {
    if (player.level < ENDGAME_MIN_LEVEL) continue;
    byId.set(`${player.status}:${player.id}`, player);
  }
  return {
    players: [...byId.values()],
    fetchedAt: Date.now(),
    fetchedByMode: {
      regular: regular.length,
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
      regular: 0,
      hardcore: 0,
      fallen: 0,
      group: group.fetchedMembers,
    },
  };
}

let rankingCache: RankingDataset | null = null;
let regularRankingCache: RankingDataset | null = null;
let groupRankingCache: RankingDataset | null = null;

export function clearRankingsCache(): void {
  rankingCache = null;
  regularRankingCache = null;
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

export async function loadRegularRankings(options?: {
  forceRefresh?: boolean;
  signal?: AbortSignal;
  fetcher?: typeof fetch;
}): Promise<RankingDataset> {
  if (
    !options?.forceRefresh &&
    regularRankingCache &&
    Date.now() - regularRankingCache.fetchedAt < RANKING_CACHE_MS
  ) {
    return regularRankingCache;
  }
  const dataset = await fetchRegularRankings(
    options?.fetcher ?? fetch,
    options?.signal,
  );
  regularRankingCache = dataset;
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
