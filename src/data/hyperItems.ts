import hyperItemsJson from '../../data/curated/hyper-items.json';

export const HYPER_TIERS = [1, 2, 3] as const;
export type HyperTier = (typeof HYPER_TIERS)[number];

export interface HyperJobDef {
  jobId: string;
  job: string;
  hyper1: string;
  hyper2: string;
  hyper3: string;
}

interface HyperItemsData {
  version: number;
  sourceId: string;
  snapshotDate: string;
  fetchedAt: string;
  notes: string;
  jobs: HyperJobDef[];
}

export const HYPER_ITEMS_DATA = hyperItemsJson as HyperItemsData;
export const HYPER_JOBS: HyperJobDef[] = HYPER_ITEMS_DATA.jobs;

export function getHyperItemId(job: HyperJobDef, tier: HyperTier): string {
  if (tier === 1) return job.hyper1;
  if (tier === 2) return job.hyper2;
  return job.hyper3;
}

export function getHyperTierLabel(tier: HyperTier): string {
  return `Hyper ${tier}`;
}
