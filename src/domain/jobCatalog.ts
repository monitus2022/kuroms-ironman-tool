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

export const BASE_CLASSES: BaseClassDef[] = [
  {
    id: 'warrior',
    label: 'Warrior',
    allLabel: 'All Warriors',
    jobs: [
      { id: 'hero', label: 'Hero', jobIds: [110, 111, 112] },
      { id: 'paladin', label: 'Paladin', jobIds: [120, 121, 122] },
      { id: 'dark-knight', label: 'Dark Knight', jobIds: [130, 131, 132] },
      {
        id: 'dawn-warrior',
        label: 'Dawn Warrior',
        jobIds: [1100, 1110, 1111, 1112],
      },
      { id: 'aran', label: 'Aran', jobIds: [2100, 2110, 2111, 2112] },
      {
        id: 'demon-slayer',
        label: 'Demon Slayer',
        jobIds: [3100, 3110, 3111, 3112],
      },
    ],
  },
  {
    id: 'magician',
    label: 'Magician',
    allLabel: 'All Magicians',
    jobs: [
      {
        id: 'fp-arch-mage',
        label: 'F/P Arch Mage',
        jobIds: [210, 211, 212],
      },
      {
        id: 'il-arch-mage',
        label: 'I/L Arch Mage',
        jobIds: [220, 221, 222],
      },
      { id: 'bishop', label: 'Bishop', jobIds: [230, 231, 232] },
      {
        id: 'blaze-wizard',
        label: 'Blaze Wizard',
        jobIds: [1200, 1210, 1211, 1212],
      },
      { id: 'luminous', label: 'Luminous', jobIds: [2700, 2710, 2711, 2712] },
      {
        id: 'battle-mage',
        label: 'Battle Mage',
        jobIds: [3200, 3210, 3211, 3212],
      },
    ],
  },
  {
    id: 'bowman',
    label: 'Bowman',
    allLabel: 'All Bowmen',
    jobs: [
      { id: 'bowmaster', label: 'Bowmaster', jobIds: [310, 311, 312] },
      { id: 'marksman', label: 'Marksman', jobIds: [320, 321, 322] },
      { id: 'pathfinder', label: 'Pathfinder', jobIds: [330, 331, 332] },
      {
        id: 'wind-archer',
        label: 'Wind Archer',
        jobIds: [1300, 1310, 1311, 1312],
      },
      { id: 'mercedes', label: 'Mercedes', jobIds: [2300, 2310, 2311, 2312] },
      {
        id: 'wild-hunter',
        label: 'Wild Hunter',
        jobIds: [3300, 3310, 3311, 3312],
      },
    ],
  },
  {
    id: 'thief',
    label: 'Thief',
    allLabel: 'All Thieves',
    jobs: [
      { id: 'night-lord', label: 'Night Lord', jobIds: [410, 411, 412] },
      { id: 'shadower', label: 'Shadower', jobIds: [420, 421, 422] },
      {
        id: 'dual-blade',
        label: 'Dual Blade',
        jobIds: [430, 431, 432, 433, 434],
      },
      {
        id: 'night-walker',
        label: 'Night Walker',
        jobIds: [1400, 1410, 1411, 1412],
      },
      { id: 'phantom', label: 'Phantom', jobIds: [2400, 2410, 2411, 2412] },
      { id: 'xenon', label: 'Xenon', jobIds: [3600, 3610, 3611, 3612] },
    ],
  },
  {
    id: 'pirate',
    label: 'Pirate',
    allLabel: 'All Pirates',
    jobs: [
      { id: 'buccaneer', label: 'Buccaneer', jobIds: [510, 511, 512] },
      { id: 'corsair', label: 'Corsair', jobIds: [520, 521, 522] },
      { id: 'cannoneer', label: 'Cannon Master', jobIds: [530, 531, 532] },
      {
        id: 'thunder-breaker',
        label: 'Thunder Breaker',
        jobIds: [1500, 1510, 1511, 1512],
      },
      { id: 'shade', label: 'Shade', jobIds: [2500, 2501, 2502, 2504] },
      { id: 'mechanic', label: 'Mechanic', jobIds: [3500, 3510, 3511, 3512] },
    ],
  },
];

const JOB_LABELS: Record<number, string> = {
  0: 'Beginner',
  100: 'Swordsman',
  110: 'Fighter',
  111: 'Crusader',
  112: 'Hero',
  120: 'Page',
  121: 'White Knight',
  122: 'Paladin',
  130: 'Spearman',
  131: 'Dragon Knight',
  132: 'Dark Knight',
  200: 'Magician',
  210: 'F/P Wizard',
  211: 'F/P Mage',
  212: 'F/P Arch Mage',
  220: 'I/L Wizard',
  221: 'I/L Mage',
  222: 'I/L Arch Mage',
  230: 'Cleric',
  231: 'Priest',
  232: 'Bishop',
  300: 'Archer',
  310: 'Hunter',
  311: 'Ranger',
  312: 'Bowmaster',
  320: 'Crossbowman',
  321: 'Sniper',
  322: 'Marksman',
  400: 'Thief',
  410: 'Assassin',
  411: 'Hermit',
  412: 'Night Lord',
  420: 'Bandit',
  421: 'Chief Bandit',
  422: 'Shadower',
  430: 'Blade Recruit',
  431: 'Blade Acolyte',
  432: 'Dual Blade',
  433: 'Blade Lord',
  434: 'Dual Blade',
  500: 'Pirate',
  510: 'Brawler',
  511: 'Marauder',
  512: 'Buccaneer',
  520: 'Gunslinger',
  521: 'Outlaw',
  522: 'Corsair',
  530: 'Cannoneer',
  531: 'Cannon Trooper',
  532: 'Cannon Master',
  1000: 'Noblesse',
};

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

const BASE_JOB_ENTRIES: Array<{
  jobId: number;
  label: string;
  baseClassId: BaseClassId | null;
}> = [
  { jobId: 0, label: 'Beginner', baseClassId: null },
  { jobId: 100, label: 'Swordsman', baseClassId: 'warrior' },
  { jobId: 200, label: 'Magician', baseClassId: 'magician' },
  { jobId: 300, label: 'Archer', baseClassId: 'bowman' },
  { jobId: 400, label: 'Thief', baseClassId: 'thief' },
  { jobId: 500, label: 'Pirate', baseClassId: 'pirate' },
  { jobId: 1000, label: 'Noblesse', baseClassId: null },
];

for (const entry of BASE_JOB_ENTRIES) {
  JOB_INFO_BY_ID.set(entry.jobId, {
    jobId: entry.jobId,
    currentLabel: entry.label,
    jobLineId: null,
    jobLineLabel: null,
    baseClassId: entry.baseClassId,
    baseClassLabel: entry.baseClassId
      ? (BASE_CLASS_BY_ID.get(entry.baseClassId)?.label ?? null)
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
