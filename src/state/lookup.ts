import type {
  AppState,
  CharacterInfoState,
  CharacterLookupSettings,
} from '../domain/types';

export function getCharacterLookupKey(ign: string): string {
  return ign.trim().toLowerCase();
}

export function createDefaultCharacterLookupSettings(): CharacterLookupSettings {
  return {
    hasEchoOfHero: false,
    hasCallOfTheWild: true,
    hasEmpressPrayer: true,
    mapleWarriorLevel: 50,
    fusedSelections: {},
  };
}

function normalizeCharacterLookupSettings(raw: unknown): CharacterLookupSettings {
  const defaults = createDefaultCharacterLookupSettings();
  const source =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const fusedRaw =
    source.fusedSelections &&
    typeof source.fusedSelections === 'object' &&
    !Array.isArray(source.fusedSelections)
      ? (source.fusedSelections as Record<string, unknown>)
      : {};
  const fusedSelections: Record<string, boolean> = {};
  for (const [key, value] of Object.entries(fusedRaw)) {
    if (typeof value === 'boolean') fusedSelections[key] = value;
  }
  const maple = Number(source.mapleWarriorLevel);
  return {
    hasEchoOfHero:
      typeof source.hasEchoOfHero === 'boolean'
        ? source.hasEchoOfHero
        : defaults.hasEchoOfHero,
    hasCallOfTheWild:
      typeof source.hasCallOfTheWild === 'boolean'
        ? source.hasCallOfTheWild
        : defaults.hasCallOfTheWild,
    hasEmpressPrayer:
      typeof source.hasEmpressPrayer === 'boolean'
        ? source.hasEmpressPrayer
        : defaults.hasEmpressPrayer,
    mapleWarriorLevel: [10, 20, 30, 40, 50].includes(maple)
      ? maple
      : defaults.mapleWarriorLevel,
    fusedSelections,
  };
}

function normalizeLookupByIgn(
  raw: unknown,
): Record<string, CharacterLookupSettings> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return {};
  const result: Record<string, CharacterLookupSettings> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    const normalizedKey = getCharacterLookupKey(key);
    if (!normalizedKey) continue;
    result[normalizedKey] = normalizeCharacterLookupSettings(value);
  }
  return result;
}

export function getCharacterLookupSettings(
  state: AppState,
  ign: string,
): CharacterLookupSettings {
  return (
    state.characterInfo.lookupByIgn[getCharacterLookupKey(ign)] ??
    createDefaultCharacterLookupSettings()
  );
}

export function hydrateCharacterInfo(
  raw: unknown,
  defaults: CharacterInfoState,
): CharacterInfoState {
  const source =
    raw && typeof raw === 'object' && !Array.isArray(raw)
      ? (raw as Record<string, unknown>)
      : {};
  const ign = typeof source.ign === 'string' ? source.ign : defaults.ign;
  let lookupByIgn = normalizeLookupByIgn(source.lookupByIgn);
  if (Object.keys(lookupByIgn).length === 0 && ign.trim()) {
    const hasLegacySettings =
      typeof source.hasEchoOfHero === 'boolean' ||
      typeof source.hasCallOfTheWild === 'boolean' ||
      typeof source.hasEmpressPrayer === 'boolean' ||
      source.mapleWarriorLevel !== undefined;
    if (hasLegacySettings) {
      lookupByIgn = {
        [getCharacterLookupKey(ign)]: normalizeCharacterLookupSettings(source),
      };
    }
  }
  const showGearProgressionTimeline =
    typeof source.showGearProgressionTimeline === 'boolean'
      ? source.showGearProgressionTimeline
      : defaults.showGearProgressionTimeline;
  return { ign, lookupByIgn, showGearProgressionTimeline };
}
