import { BASE_CLASSES } from './jobCatalog';
import type { ClassKey } from './types';

const JOB_IDS_BY_CLASS: Record<ClassKey, string[]> = {
  warrior: [
    'hero',
    'paladin',
    'dark-knight',
    'dawn-warrior',
    'aran',
    'demon-slayer',
  ],
  magician: [
    'fp-arch-mage',
    'il-arch-mage',
    'bishop',
    'blaze-wizard',
    'luminous',
    'battle-mage',
  ],
  bowman: [
    'bowmaster',
    'marksman',
    'pathfinder',
    'wind-archer',
    'mercedes',
    'wild-hunter',
  ],
  thief: [
    'night-lord',
    'shadower',
    'dual-blade',
    'night-walker',
    'phantom',
    'xenon',
  ],
  pirateMelee: ['buccaneer', 'thunder-breaker', 'shade'],
  pirateRanged: ['corsair', 'cannoneer', 'mechanic'],
};

export interface CharacterJobOption {
  id: string;
  label: string;
}

const JOB_LABEL_BY_ID = new Map<string, string>();
for (const baseClass of BASE_CLASSES) {
  for (const job of baseClass.jobs) {
    JOB_LABEL_BY_ID.set(job.id, job.label);
  }
}

export function getCharacterJobOptions(classKey: ClassKey): CharacterJobOption[] {
  const jobIds = JOB_IDS_BY_CLASS[classKey] ?? [];
  return jobIds.map((id) => ({
    id,
    label: JOB_LABEL_BY_ID.get(id) ?? id,
  }));
}

export function getDefaultCharacterJobId(
  classKey: ClassKey,
  weaponId: string,
): string {
  if (classKey === 'bowman') {
    return weaponId === 'bowman-crossbow' ? 'marksman' : 'bowmaster';
  }
  if (classKey === 'thief') {
    if (weaponId === 'thief-claw') return 'night-lord';
    if (weaponId === 'thief-cane') return 'phantom';
    return 'shadower';
  }
  if (classKey === 'pirateMelee') return 'buccaneer';
  if (classKey === 'pirateRanged') {
    return weaponId === 'pirate-hand-cannon' ? 'cannoneer' : 'corsair';
  }
  if (classKey === 'magician') return 'fp-arch-mage';
  if (classKey === 'warrior') return 'hero';
  return getCharacterJobOptions(classKey)[0]?.id ?? 'hero';
}

export function normalizeCharacterJobId(
  classKey: ClassKey,
  jobId: string | undefined,
  weaponId: string,
): string {
  const options = getCharacterJobOptions(classKey);
  if (jobId && options.some((option) => option.id === jobId)) return jobId;
  return getDefaultCharacterJobId(classKey, weaponId);
}
