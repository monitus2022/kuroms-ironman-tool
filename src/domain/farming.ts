import type { MobDrop } from './mobs';

export interface FarmingResult {
  kpm: number;
  killsPerHour: number;
  expPerKill: number;
  ppPerKill: number;
  expPerHour: number;
  ppPerHour: number;
  etcPerHour: Array<MobDrop & { perHour: number }>;
}

export const KPM_SOFT_CAP = 999;

export interface FarmingOptions {
  noPp?: boolean;
}

export function calculateFarming(
  dpm: number,
  mobHp: number,
  expRate: number,
  ppRate: number,
  etcRate: number,
  drops: MobDrop[],
  options: FarmingOptions = {},
): FarmingResult {
  const rawKpm = mobHp > 0 ? dpm / mobHp : 0;
  const kpm = Math.min(rawKpm, KPM_SOFT_CAP);
  const killsPerHour = kpm * 60;
  const expPerKill = mobHp / 15;
  const ppPerKill = options.noPp ? 0 : mobHp / 1e8;

  return {
    kpm,
    killsPerHour,
    expPerKill,
    ppPerKill,
    expPerHour: killsPerHour * expPerKill * expRate,
    ppPerHour: killsPerHour * ppPerKill * ppRate,
    etcPerHour: drops.map((drop) => ({
      ...drop,
      perHour: killsPerHour * drop.dropRate * etcRate,
    })),
  };
}

export function estimateHours(targetAmount: number, perHour: number): number | null {
  if (!Number.isFinite(targetAmount) || targetAmount <= 0) return null;
  if (!Number.isFinite(perHour) || perHour <= 0) return null;
  return targetAmount / perHour;
}

export function estimateKillTimeSeconds(bossHp: number, dpm: number): number | null {
  if (!Number.isFinite(bossHp) || bossHp <= 0) return null;
  if (!Number.isFinite(dpm) || dpm <= 0) return null;
  return (bossHp / dpm) * 60;
}
