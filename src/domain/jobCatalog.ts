import { GAME_JOBS } from './gameRegistry';

export type BaseClassId =
  | 'warrior'
  | 'magician'
  | 'bowman'
  | 'thief'
  | 'pirate';

export interface JobLineDef {
  id: string;
  label: string;
  jobIds: number[];
}

export interface BaseClassDef {
  id: BaseClassId;
  label: string;
  allLabel: string;
  jobs: JobLineDef[];
}

/**
 * Public job catalog is maintained in data/game/jobs.json. The exported shape
 * stays stable for existing selectors/UI code.
 */
export const BASE_CLASSES: BaseClassDef[] = GAME_JOBS.baseClasses.map(
  (baseClass) => ({
    id: baseClass.id as BaseClassId,
    label: baseClass.label,
    allLabel: baseClass.allLabel,
    jobs: baseClass.jobLineIds.map((lineId) => {
      const line = GAME_JOBS.jobLines.find((entry) => entry.id === lineId);
      if (!line) {
        throw new Error(`Missing job line ${lineId} in data/game/jobs.json`);
      }
      return {
        id: line.id,
        label: line.label,
        jobIds: [...line.jobIds],
      };
    }),
  }),
);

const JOB_LABELS: Record<number, string> = Object.fromEntries(
  GAME_JOBS.jobLabels.map((entry) => [entry.jobId, entry.label]),
);

export interface JobCatalogInfo {
  jobId: number;
  currentLabel: string;
  jobLineId: string | null;
  jobLineLabel: string | null;
  baseClassId: BaseClassId | null;
  baseClassLabel: string | null;
}

const JOB_INFO_BY_ID = new Map<number, JobCatalogInfo>();
const BASE_CLASS_BY_ID = new Map(BASE_CLASSES.map((base) => [base.id, base]));

for (const baseClass of BASE_CLASSES) {
  for (const jobLine of baseClass.jobs) {
    for (const jobId of jobLine.jobIds) {
      if (JOB_INFO_BY_ID.has(jobId)) {
        throw new Error(`Duplicate job catalog mapping for job ${jobId}`);
      }
      JOB_INFO_BY_ID.set(jobId, {
        jobId,
        currentLabel: JOB_LABELS[jobId] ?? jobLine.label,
        jobLineId: jobLine.id,
        jobLineLabel: jobLine.label,
        baseClassId: baseClass.id,
        baseClassLabel: baseClass.label,
      });
    }
  }
}

for (const entry of GAME_JOBS.baseJobs) {
  const baseClassId = entry.baseClassId as BaseClassId | null;
  JOB_INFO_BY_ID.set(entry.jobId, {
    jobId: entry.jobId,
    currentLabel: entry.label,
    jobLineId: null,
    jobLineLabel: null,
    baseClassId,
    baseClassLabel: baseClassId
      ? (BASE_CLASS_BY_ID.get(baseClassId)?.label ?? null)
      : null,
  });
}

export function getJobLabel(job: number): string {
  return JOB_INFO_BY_ID.get(job)?.currentLabel ?? `Job ${job}`;
}

export function getJobCatalogInfo(job: number): JobCatalogInfo {
  const known = JOB_INFO_BY_ID.get(job);
  if (known) return known;
  return {
    jobId: job,
    currentLabel: `Job ${job}`,
    jobLineId: null,
    jobLineLabel: null,
    baseClassId: null,
    baseClassLabel: null,
  };
}

export function getBaseClassDef(id: BaseClassId): BaseClassDef | undefined {
  return BASE_CLASS_BY_ID.get(id);
}
