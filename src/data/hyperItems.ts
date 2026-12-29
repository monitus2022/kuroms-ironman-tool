import hyperItemsJson from '../../data/curated/hyper-items.json';
import { BASE_CLASSES, type BaseClassId } from '../domain/jobCatalog';

export const HYPER_TIERS = [1, 2, 3] as const;
export type HyperTier = (typeof HYPER_TIERS)[number];
export type HyperBaseClassId = BaseClassId;

const HYPER_BASE_CLASS_ORDER: HyperBaseClassId[] = [
  'warrior',
  'magician',
  'bowman',
  'thief',
  'pirate',
];

export const HYPER_BASE_CLASSES: Array<{ id: HyperBaseClassId; label: string }> =
  HYPER_BASE_CLASS_ORDER.map((id) => ({
    id,
    label: BASE_CLASSES.find((baseClass) => baseClass.id === id)?.label ?? id,
  }));

export interface HyperJobDef {
  jobId: string;
  job: string;
  hyper1: string;
  hyper2: string;
  hyper3: string;
  baseClass: HyperBaseClassId;
}

interface HyperItemsData {
  version: number;
  sourceId: string;
  baseClassSourceId: string;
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

export function isHyperBaseClassId(value: unknown): value is HyperBaseClassId {
  return HYPER_BASE_CLASSES.some((baseClass) => baseClass.id === value);
}

export function getHyperBaseClassLabel(id: HyperBaseClassId): string {
  return (
    HYPER_BASE_CLASSES.find((baseClass) => baseClass.id === id)?.label ?? id
  );
}
