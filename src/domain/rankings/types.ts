import type { BaseClassId } from '../jobCatalog';

export type RankingStatus = 'regular' | 'hardcore' | 'fallen' | 'group';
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
