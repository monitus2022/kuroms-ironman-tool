import type { CharacterInfoCard } from '../characterInfo';
import { BOSSES } from './data';
import type { ProgressionBossClear } from './types';

// API `history.bosses[].type` uses KuroMS's internal uppercase boss keys.
// Unknown or future types are ignored rather than guessed.
const API_BOSS_TYPE_TO_PROGRESSION_ID: Record<string, string> = {
  CASTELLAN_TOAD: 'castellan-toad',
  PINKBEAN: 'pink-bean',
  CHAOS_ZAKUM: 'chaos-zakum',
  CHAOS_HORNTAIL: 'chaos-horntail',
  VONLEON: 'von-leon',
  CYGNUS: 'cygnus',
  ARKARIUM: 'arkarium',
  // Gollux is mapped for completeness, but the KuroMS character info page
  // does not show Gollux clears even when the character has cleared it.
  GOLLUX: 'gollux',
  MAGNUS_HARD: 'magnus',
  CHAOS_CRIMSON_QUEEN: 'crimson-queen',
  CHAOS_VONBON: 'von-bon',
  CHAOS_PIERRE: 'chaos-pierre',
  CHAOS_VELLUM: 'chaos-vellum',
};

const BOSS_NAME_BY_ID = new Map(BOSSES.map((boss) => [boss.id, boss.name]));

function earlierDate(a: string, b: string): string {
  if (!a) return b;
  if (!b) return a;
  return a < b ? a : b;
}

function laterDate(a: string, b: string): string {
  if (!a) return b;
  if (!b) return a;
  return a > b ? a : b;
}

function mergeClear(
  existing: ProgressionBossClear,
  incoming: ProgressionBossClear,
): ProgressionBossClear {
  const bestMs =
    existing.bestMs !== null && incoming.bestMs !== null
      ? Math.min(existing.bestMs, incoming.bestMs)
      : existing.bestMs ?? incoming.bestMs;
  return {
    ...existing,
    clears: existing.clears + incoming.clears,
    firstClear: earlierDate(existing.firstClear, incoming.firstClear),
    lastClear: laterDate(existing.lastClear, incoming.lastClear),
    bestMs,
  };
}

export function getBossClearRecords(
  card: CharacterInfoCard,
): Map<string, ProgressionBossClear> {
  const records = new Map<string, ProgressionBossClear>();
  for (const entry of card.bossHistory ?? []) {
    const bossId =
      API_BOSS_TYPE_TO_PROGRESSION_ID[entry.type.trim().toUpperCase()];
    if (!bossId || entry.clears <= 0) continue;
    const clear: ProgressionBossClear = {
      bossId,
      bossName: BOSS_NAME_BY_ID.get(bossId) ?? bossId,
      apiType: entry.type,
      clears: entry.clears,
      firstClear: entry.firstClear,
      lastClear: entry.lastClear,
      bestMs: entry.bestMs,
    };
    const existing = records.get(bossId);
    records.set(bossId, existing ? mergeClear(existing, clear) : clear);
  }
  // Clearing Magnus requires having cleared Gollux first; the public card
  // history omits Gollux, so mark Gollux as derived-cleared when Magnus exists.
  if (records.has('magnus') && !records.has('gollux')) {
    records.set('gollux', {
      bossId: 'gollux',
      bossName: BOSS_NAME_BY_ID.get('gollux') ?? 'Gollux',
      apiType: 'IMPLIED_FROM_MAGNUS',
      clears: 0,
      firstClear: '',
      lastClear: '',
      bestMs: null,
      derived: true,
    });
  }
  return records;
}
