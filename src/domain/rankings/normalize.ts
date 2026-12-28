import { getJobCatalogInfo } from '../jobCatalog';
import type {
  GroupIronmanMemberApi,
  IronmanRankingPlayer,
  RankingApiPlayer,
  RankingStatus,
} from './types';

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
