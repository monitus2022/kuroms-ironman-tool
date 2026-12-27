import { toNum } from './formula';
import type { Num } from './types';

export const DEFAULT_BOSS_TIME_LIMIT_MINUTES = 20;

export function getBossTimeLimitMinutes(value: Num): number {
  const parsed = toNum(value);
  return parsed > 0 ? parsed : DEFAULT_BOSS_TIME_LIMIT_MINUTES;
}

export function getBossTimeLimitSeconds(value: Num): number {
  return getBossTimeLimitMinutes(value) * 60;
}

export function formatBossTimeLimit(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds <= 0) return '—';
  const totalSeconds = Math.round(seconds);
  const minutes = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  if (minutes > 0 && secs === 0) return `${minutes}m`;
  if (minutes > 0) return `${minutes}m ${secs}s`;
  return `${secs}s`;
}
