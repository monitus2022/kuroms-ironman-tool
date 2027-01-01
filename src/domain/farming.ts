import { isHyperSkillEtc, type MobDrop } from './mobs';

export interface FarmingEtcDrop extends MobDrop {
  perHour: number;
  effectiveDropRate: number;
  jobVariants: number;
}

export interface FarmingResult {
  kpm: number;
  killsPerHour: number;
  expPerKill: number;
  ppPerKill: number;
  expPerHour: number;
  ppPerHour: number;
  etcPerHour: FarmingEtcDrop[];
}

export const KPM_SOFT_CAP = 999;

export interface FarmingOptions {
  noPp?: boolean;
  hyperEtcJobCount?: number;
}

function buildFarmingResult(
  rawKpm: number,
  mobHp: number,
  expRate: number,
  ppRate: number,
  etcRate: number,
  drops: MobDrop[],
  options: FarmingOptions = {},
): FarmingResult {
  const kpm = Math.min(Math.max(0, rawKpm), KPM_SOFT_CAP);
  const killsPerHour = kpm * 60;
  const expPerKill = mobHp / 15;
  const ppPerKill = options.noPp ? 0 : mobHp / 1e8;
  const rawHyperJobCount = options.hyperEtcJobCount;
  const hyperEtcJobCount =
    typeof rawHyperJobCount === 'number' &&
    Number.isFinite(rawHyperJobCount) &&
    rawHyperJobCount >= 1
      ? Math.floor(rawHyperJobCount)
      : 1;

  return {
    kpm,
    killsPerHour,
    expPerKill,
    ppPerKill,
    expPerHour: killsPerHour * expPerKill * expRate,
    ppPerHour: killsPerHour * ppPerKill * ppRate,
    etcPerHour: drops.map((drop) => {
      const jobVariants = isHyperSkillEtc(drop.etcName) ? hyperEtcJobCount : 1;
      const effectiveDropRate = drop.dropRate * jobVariants;
      return {
        ...drop,
        jobVariants,
        effectiveDropRate,
        perHour: killsPerHour * effectiveDropRate * etcRate,
      };
    }),
  };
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
  return buildFarmingResult(
    rawKpm,
    mobHp,
    expRate,
    ppRate,
    etcRate,
    drops,
    options,
  );
}

export function calculateFarmingFromKpm(
  kpm: number,
  mobHp: number,
  expRate: number,
  ppRate: number,
  etcRate: number,
  drops: MobDrop[],
  options: FarmingOptions = {},
): FarmingResult {
  const rawKpm = Number.isFinite(kpm) && kpm > 0 ? kpm : 0;
  return buildFarmingResult(
    rawKpm,
    mobHp,
    expRate,
    ppRate,
    etcRate,
    drops,
    options,
  );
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
