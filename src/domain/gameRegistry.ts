import manifestJson from '../../data/game/manifest.json';
import sourcesJson from '../../data/game/sources.json';
import jobsJson from '../../data/game/jobs.json';
import effectsJson from '../../data/game/effects.json';
import weaponTypesJson from '../../data/game/weapon-types.json';
import equipmentSlotsJson from '../../data/game/equipment-slots.json';
import supportJson from '../../data/game/support.json';

export type GameFactStatus =
  | 'confirmed'
  | 'observed'
  | 'provisional'
  | 'legacy'
  | 'unknown';

export interface GameStatProfile {
  primary: 'str' | 'dex' | 'int' | 'luk';
  secondary: Array<'str' | 'dex' | 'int' | 'luk'>;
  attack: 'watk' | 'matk';
}

export interface GameBaseClass {
  id: string;
  label: string;
  allLabel: string;
  jobLineIds: string[];
  statProfile: GameStatProfile;
  status: GameFactStatus;
  sourceIds: string[];
}

export interface GameJobLine {
  id: string;
  baseClassId: string;
  label: string;
  jobIds: number[];
  statProfile: GameStatProfile | null;
  profilePolicy: 'job-line' | 'inferred-from-card';
  status: GameFactStatus;
  sourceIds: string[];
}

export interface GameJobLabel {
  jobId: number;
  label: string;
}

export interface GameBaseJob {
  jobId: number;
  label: string;
  baseClassId: string | null;
}

export interface GameEffectsFile {
  schemaVersion: number;
  asOf: string;
  effects: Array<{
    id: string;
    kind: string;
    jobLineId: string | null;
    skillId: number | null;
    label: string;
    source: string;
    effect: {
      target: string;
      operation: 'percent' | 'flat';
      value: number;
      appliesTo: string;
      scope: 'self' | 'party';
      activation: 'passive' | 'active' | 'aura';
    };
    status: GameFactStatus;
    sourceIds: string[];
  }>;
}

export interface GameWeaponType {
  id: string;
  label: string;
  itemIdPrefixes: number[];
  multiplier: number | null;
  spellPowerOnly: boolean;
  compatibleClasses: string[];
  status: GameFactStatus;
  sourceIds: string[];
}

export interface GameEquipmentSlot {
  apiSlot: string;
  label: string;
  category: string;
  canonicalSlot: string;
  status: GameFactStatus;
  sourceIds: string[];
}

export interface GameSupportCapability {
  id: string;
  status: 'supported' | 'partial' | 'legacy' | 'unsupported' | 'unknown';
  subjectType: string;
  subjects: string[];
  reason?: string;
  sourceIds: string[];
}

export const GAME_MANIFEST = manifestJson as {
  schemaVersion: number;
  asOf: string;
  game: string;
  registries: Record<string, string>;
};

export const GAME_SOURCES = sourcesJson as {
  schemaVersion: number;
  asOf: string;
  sources: Array<{
    id: string;
    type: string;
    url?: string;
    retrievedAt: string;
    notes?: string;
  }>;
};

export const GAME_JOBS = jobsJson as unknown as {
  schemaVersion: number;
  asOf: string;
  baseClasses: GameBaseClass[];
  jobLines: GameJobLine[];
  jobLabels: GameJobLabel[];
  baseJobs: GameBaseJob[];
  classJobOrder: Record<string, string[]>;
};

export const GAME_EFFECTS = effectsJson as unknown as GameEffectsFile;

export const GAME_WEAPON_TYPES = weaponTypesJson as unknown as {
  schemaVersion: number;
  asOf: string;
  weaponTypes: GameWeaponType[];
};

export const GAME_EQUIPMENT_SLOTS = equipmentSlotsJson as unknown as {
  schemaVersion: number;
  asOf: string;
  slots: GameEquipmentSlot[];
  unknownSlotPolicy: {
    displayFallback: string;
    calculation: string;
    diagnostic: string;
  };
};

export const GAME_SUPPORT = supportJson as unknown as {
  schemaVersion: number;
  asOf: string;
  capabilities: GameSupportCapability[];
};

export function getGameBaseClass(id: string): GameBaseClass | null {
  return GAME_JOBS.baseClasses.find((baseClass) => baseClass.id === id) ?? null;
}

export function getGameJobLine(id: string): GameJobLine | null {
  return GAME_JOBS.jobLines.find((line) => line.id === id) ?? null;
}

export function isRegisteredGameJob(jobId: number | null): boolean {
  if (jobId === null || !Number.isFinite(jobId)) return false;
  return (
    getJobLineForJobId(jobId) !== null ||
    GAME_JOBS.baseJobs.some((entry) => entry.jobId === jobId)
  );
}

export function getJobLineForJobId(jobId: number | null): GameJobLine | null {
  if (jobId === null || !Number.isFinite(jobId)) return null;
  return (
    GAME_JOBS.jobLines.find((line) => line.jobIds.includes(jobId)) ?? null
  );
}

export function getJobStatProfileForJob(
  jobId: number | null,
): GameStatProfile | null {
  if (jobId === null || !Number.isFinite(jobId)) return null;
  const line = getJobLineForJobId(jobId);
  if (line) return line.statProfile;
  const baseJob = GAME_JOBS.baseJobs.find((entry) => entry.jobId === jobId);
  if (!baseJob?.baseClassId) return null;
  return getGameBaseClass(baseJob.baseClassId)?.statProfile ?? null;
}

export function getClassJobLineIds(classKey: string): string[] {
  return GAME_JOBS.classJobOrder[classKey] ?? [];
}

export function getWeaponTypeForItemId(
  itemId: number | null,
): GameWeaponType | null {
  if (itemId === null || !Number.isFinite(itemId)) return null;
  const prefix = Math.floor(itemId / 10000);
  return (
    GAME_WEAPON_TYPES.weaponTypes.find((type) =>
      type.itemIdPrefixes.includes(prefix),
    ) ?? null
  );
}

export function getEquipmentSlotDefinition(
  apiSlot: string,
): GameEquipmentSlot | null {
  return (
    GAME_EQUIPMENT_SLOTS.slots.find((slot) => slot.apiSlot === apiSlot) ?? null
  );
}

export function getSupportCapability(
  id: string,
  subject?: string,
): GameSupportCapability | null {
  const entries = GAME_SUPPORT.capabilities.filter(
    (capability) => capability.id === id,
  );
  if (entries.length === 0) return null;
  if (subject === undefined) return entries[0];
  return (
    entries.find(
      (capability) =>
        capability.subjects.includes('all') ||
        capability.subjects.includes(subject),
    ) ?? null
  );
}

export function getSupportStatus(
  id: string,
  subject?: string,
): GameSupportCapability['status'] | null {
  return getSupportCapability(id, subject)?.status ?? null;
}

const GAME_FACT_STATUSES = new Set<GameFactStatus>([
  'confirmed',
  'observed',
  'provisional',
  'legacy',
  'unknown',
]);

const SUPPORT_STATUSES = new Set<GameSupportCapability['status']>([
  'supported',
  'partial',
  'legacy',
  'unsupported',
  'unknown',
]);

const SOURCE_TYPES = new Set([
  'official-announcement',
  'kurodb',
  'maintainer-patch-notes',
  'kurobot',
  'in-game-test',
  'community',
  'repository-data',
  'repository-doc',
  'maintainer-decision',
]);

const CLASS_KEYS = new Set([
  'warrior',
  'magician',
  'bowman',
  'thief',
  'pirateMelee',
  'pirateRanged',
  'pirate',
]);

const STAT_KEYS = new Set(['str', 'dex', 'int', 'luk']);

/**
 * Validate the bundled game registries. Returns a list of human-readable
 * errors; callers/tests treat an empty list as valid. This is intentionally a
 * pure check over small bundled data, not a runtime database dependency.
 */
export function validateGameRegistries(): string[] {
  const errors: string[] = [];
  const sourceIds = new Set(GAME_SOURCES.sources.map((source) => source.id));
  if (sourceIds.size !== GAME_SOURCES.sources.length) {
    errors.push('sources.json: duplicate source ids');
  }
  for (const source of GAME_SOURCES.sources) {
    if (!source.id || !source.type || !source.retrievedAt) {
      errors.push(`sources.json: incomplete source ${source.id || '(missing id)'}`);
    }
    if (!SOURCE_TYPES.has(source.type)) {
      errors.push(`sources.json: unknown source type ${source.type} for ${source.id}`);
    }
  }
  const checkSources = (location: string, ids: string[]) => {
    if (!Array.isArray(ids) || ids.length === 0) {
      errors.push(`${location}: missing sourceIds`);
      return;
    }
    for (const id of ids) {
      if (!sourceIds.has(id)) {
        errors.push(`${location}: unknown source ${id}`);
      }
    }
  };
  const checkStatus = (location: string, status: string) => {
    if (!GAME_FACT_STATUSES.has(status as GameFactStatus)) {
      errors.push(`${location}: invalid status ${status}`);
    }
  };

  const baseClassIds = new Set<string>();
  for (const baseClass of GAME_JOBS.baseClasses) {
    if (baseClassIds.has(baseClass.id)) {
      errors.push(`jobs.json: duplicate base class ${baseClass.id}`);
    }
    baseClassIds.add(baseClass.id);
    if (!CLASS_KEYS.has(baseClass.id)) {
      errors.push(`jobs.json: unknown class key ${baseClass.id}`);
    }
    if (!baseClass.label || !baseClass.allLabel) {
      errors.push(`jobs.json: base class ${baseClass.id} missing label`);
    }
    if (!STAT_KEYS.has(baseClass.statProfile.primary)) {
      errors.push(`jobs.json: base class ${baseClass.id} invalid primary stat`);
    }
    checkStatus(`jobs.json base class ${baseClass.id}`, baseClass.status);
    checkSources(`jobs.json base class ${baseClass.id}`, baseClass.sourceIds);
  }
  const baseClassById = new Map(
    GAME_JOBS.baseClasses.map((baseClass) => [baseClass.id, baseClass]),
  );

  const jobLineIds = new Set<string>();
  const seenJobIds = new Map<number, string>();
  for (const line of GAME_JOBS.jobLines) {
    if (jobLineIds.has(line.id)) {
      errors.push(`jobs.json: duplicate job line ${line.id}`);
    }
    jobLineIds.add(line.id);
    if (!baseClassById.has(line.baseClassId)) {
      errors.push(`jobs.json: job line ${line.id} unknown base class ${line.baseClassId}`);
    }
    if (line.jobIds.length === 0) {
      errors.push(`jobs.json: job line ${line.id} has no jobIds`);
    }
    for (const jobId of line.jobIds) {
      if (!Number.isInteger(jobId) || jobId <= 0) {
        errors.push(`jobs.json: job line ${line.id} invalid job id ${jobId}`);
      }
      const previous = seenJobIds.get(jobId);
      if (previous) {
        errors.push(`jobs.json: job id ${jobId} appears in ${previous} and ${line.id}`);
      }
      seenJobIds.set(jobId, line.id);
    }
    if (line.statProfile === null) {
      if (line.profilePolicy !== 'inferred-from-card') {
        errors.push(`jobs.json: job line ${line.id} null profile needs inferred-from-card policy`);
      }
    } else {
      if (!STAT_KEYS.has(line.statProfile.primary)) {
        errors.push(`jobs.json: job line ${line.id} invalid primary stat`);
      }
      if (line.statProfile.attack !== 'watk' && line.statProfile.attack !== 'matk') {
        errors.push(`jobs.json: job line ${line.id} invalid attack stat`);
      }
      for (const key of line.statProfile.secondary) {
        if (!STAT_KEYS.has(key)) {
          errors.push(`jobs.json: job line ${line.id} invalid secondary stat ${key}`);
        }
      }
    }
    checkStatus(`jobs.json job line ${line.id}`, line.status);
    checkSources(`jobs.json job line ${line.id}`, line.sourceIds);
  }
  for (const baseClass of GAME_JOBS.baseClasses) {
    for (const lineId of baseClass.jobLineIds) {
      const line = GAME_JOBS.jobLines.find((entry) => entry.id === lineId);
      if (!line) {
        errors.push(`jobs.json: base class ${baseClass.id} references missing job line ${lineId}`);
      } else if (line.baseClassId !== baseClass.id) {
        errors.push(`jobs.json: job line ${line.id} base class mismatch`);
      }
    }
  }
  const classOrderSeen = new Set<string>();
  for (const [classKey, lineIds] of Object.entries(GAME_JOBS.classJobOrder)) {
    if (!CLASS_KEYS.has(classKey)) {
      errors.push(`jobs.json: classJobOrder unknown class key ${classKey}`);
    }
    for (const lineId of lineIds) {
      if (!jobLineIds.has(lineId)) {
        errors.push(`jobs.json: classJobOrder ${classKey} references missing job line ${lineId}`);
      }
      classOrderSeen.add(lineId);
    }
    if (new Set(lineIds).size !== lineIds.length) {
      errors.push(`jobs.json: classJobOrder ${classKey} has duplicate job line`);
    }
  }
  for (const lineId of jobLineIds) {
    if (!classOrderSeen.has(lineId)) {
      errors.push(`jobs.json: job line ${lineId} is not in classJobOrder`);
    }
  }
  const jobLabelIds = new Set<number>();
  for (const entry of GAME_JOBS.jobLabels) {
    if (jobLabelIds.has(entry.jobId)) {
      errors.push(`jobs.json: duplicate job label for job ${entry.jobId}`);
    }
    jobLabelIds.add(entry.jobId);
    if (!entry.label) {
      errors.push(`jobs.json: job ${entry.jobId} has empty label`);
    }
  }
  for (const entry of GAME_JOBS.baseJobs) {
    if (seenJobIds.has(entry.jobId)) {
      errors.push(`jobs.json: base job ${entry.jobId} collides with job line`);
    }
    if (entry.baseClassId !== null && !baseClassById.has(entry.baseClassId)) {
      errors.push(`jobs.json: base job ${entry.jobId} unknown base class ${entry.baseClassId}`);
    }
    const named = GAME_JOBS.jobLabels.find((label) => label.jobId === entry.jobId);
    if (named && named.label !== entry.label) {
      errors.push(`jobs.json: base job ${entry.jobId} label mismatch`);
    }
  }

  const effectIds = new Set<string>();
  for (const effect of GAME_EFFECTS.effects) {
    if (effectIds.has(effect.id)) {
      errors.push(`effects.json: duplicate effect ${effect.id}`);
    }
    effectIds.add(effect.id);
    if (effect.jobLineId !== null && !jobLineIds.has(effect.jobLineId)) {
      errors.push(`effects.json: effect ${effect.id} unknown job line ${effect.jobLineId}`);
    }
    if (!effect.label || !effect.source) {
      errors.push(`effects.json: effect ${effect.id} missing label/source`);
    }
    if (!Number.isFinite(effect.effect.value)) {
      errors.push(`effects.json: effect ${effect.id} invalid value`);
    }
    if (effect.effect.operation !== 'percent' && effect.effect.operation !== 'flat') {
      errors.push(`effects.json: effect ${effect.id} invalid operation`);
    }
    checkStatus(`effects.json effect ${effect.id}`, effect.status);
    checkSources(`effects.json effect ${effect.id}`, effect.sourceIds);
  }

  const weaponIds = new Set<string>();
  const seenPrefixes = new Map<number, string>();
  for (const weapon of GAME_WEAPON_TYPES.weaponTypes) {
    if (weaponIds.has(weapon.id)) {
      errors.push(`weapon-types.json: duplicate weapon type ${weapon.id}`);
    }
    weaponIds.add(weapon.id);
    if (!weapon.label || weapon.itemIdPrefixes.length === 0) {
      errors.push(`weapon-types.json: weapon ${weapon.id} missing label/prefixes`);
    }
    for (const prefix of weapon.itemIdPrefixes) {
      if (!Number.isInteger(prefix) || prefix <= 0) {
        errors.push(`weapon-types.json: weapon ${weapon.id} invalid prefix ${prefix}`);
      }
      const previous = seenPrefixes.get(prefix);
      if (previous) {
        errors.push(`weapon-types.json: prefix ${prefix} used by ${previous} and ${weapon.id}`);
      }
      seenPrefixes.set(prefix, weapon.id);
    }
    if (weapon.spellPowerOnly) {
      if (weapon.multiplier !== null) {
        errors.push(`weapon-types.json: spellPowerOnly weapon ${weapon.id} must have null multiplier`);
      }
    } else if (typeof weapon.multiplier !== 'number' || !(weapon.multiplier > 0)) {
      errors.push(`weapon-types.json: weapon ${weapon.id} invalid multiplier`);
    }
    for (const classKey of weapon.compatibleClasses) {
      if (!CLASS_KEYS.has(classKey)) {
        errors.push(`weapon-types.json: weapon ${weapon.id} unknown class ${classKey}`);
      }
    }
    checkStatus(`weapon-types.json weapon ${weapon.id}`, weapon.status);
    checkSources(`weapon-types.json weapon ${weapon.id}`, weapon.sourceIds);
  }

  const slotKeys = new Set<string>();
  for (const slot of GAME_EQUIPMENT_SLOTS.slots) {
    if (slotKeys.has(slot.apiSlot)) {
      errors.push(`equipment-slots.json: duplicate slot ${slot.apiSlot}`);
    }
    slotKeys.add(slot.apiSlot);
    if (!slot.label || !slot.canonicalSlot) {
      errors.push(`equipment-slots.json: slot ${slot.apiSlot} missing label/canonicalSlot`);
    }
    checkStatus(`equipment-slots.json slot ${slot.apiSlot}`, slot.status);
    checkSources(`equipment-slots.json slot ${slot.apiSlot}`, slot.sourceIds);
  }
  if (!GAME_EQUIPMENT_SLOTS.unknownSlotPolicy.diagnostic) {
    errors.push('equipment-slots.json: missing unknownSlotPolicy.diagnostic');
  }

  const capabilitySubjects = new Map<string, Set<string>>();
  for (const capability of GAME_SUPPORT.capabilities) {
    if (!SUPPORT_STATUSES.has(capability.status)) {
      errors.push(`support.json: capability ${capability.id} invalid status`);
    }
    if (capability.status !== 'supported' && !capability.reason) {
      errors.push(`support.json: capability ${capability.id} non-supported status needs reason`);
    }
    if (!Array.isArray(capability.subjects) || capability.subjects.length === 0) {
      errors.push(`support.json: capability ${capability.id} missing subjects`);
    }
    let seenSubjects = capabilitySubjects.get(capability.id);
    if (!seenSubjects) {
      seenSubjects = new Set<string>();
      capabilitySubjects.set(capability.id, seenSubjects);
    }
    for (const subject of capability.subjects) {
      if (seenSubjects.has(subject)) {
        errors.push(`support.json: duplicate capability ${capability.id} subject ${subject}`);
      }
      seenSubjects.add(subject);
    }
    checkSources(`support.json capability ${capability.id}`, capability.sourceIds);
  }

  if (GAME_MANIFEST.schemaVersion !== 1) {
    errors.push(`manifest.json: unsupported schemaVersion ${GAME_MANIFEST.schemaVersion}`);
  }
  return errors;
}
