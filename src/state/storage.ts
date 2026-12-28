import type { AppState } from '../domain/types';
import { createDefaultState } from './defaults';
import { hydrateCurrentState } from './hydrate';
import {
  LEGACY_STORAGE_KEYS,
  STORAGE_KEY,
  V17_STORAGE_KEY,
  V16_STORAGE_KEY,
  V15_STORAGE_KEY,
  V14_STORAGE_KEY,
  V13_STORAGE_KEY,
  V12_STORAGE_KEY,
  V11_STORAGE_KEY,
  V10_STORAGE_KEY,
  V9_STORAGE_KEY,
  V8_STORAGE_KEY,
  V7_STORAGE_KEY,
  V6_STORAGE_KEY,
  V5_STORAGE_KEY,
  V4_STORAGE_KEY,
  V2_STORAGE_KEY,
} from './keys';
import { migrateLegacyState, migrateV4State, migrateV8State } from './migrations';
import type { LegacyState, LegacyV4State, StoredPartialState } from './types';

const CURRENT_AND_V17_TO_V9_KEYS = [
  V17_STORAGE_KEY,
  V16_STORAGE_KEY,
  V15_STORAGE_KEY,
  V14_STORAGE_KEY,
  V13_STORAGE_KEY,
  V12_STORAGE_KEY,
  V11_STORAGE_KEY,
  V10_STORAGE_KEY,
  V9_STORAGE_KEY,
];

const V7_TO_V4_KEYS = [
  V7_STORAGE_KEY,
  V6_STORAGE_KEY,
  V5_STORAGE_KEY,
  V4_STORAGE_KEY,
];

export function loadState(): AppState {
  try {
    const currentRaw = localStorage.getItem(STORAGE_KEY);
    if (currentRaw) {
      const parsed = JSON.parse(currentRaw) as StoredPartialState;
      return hydrateCurrentState(parsed);
    }

    for (const key of CURRENT_AND_V17_TO_V9_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        return hydrateCurrentState(JSON.parse(raw) as StoredPartialState);
      }
    }

    const v8Raw = localStorage.getItem(V8_STORAGE_KEY);
    if (v8Raw) {
      return migrateV8State(JSON.parse(v8Raw) as StoredPartialState);
    }

    for (const key of V7_TO_V4_KEYS) {
      const raw = localStorage.getItem(key);
      if (raw) {
        return migrateV4State(JSON.parse(raw) as LegacyV4State);
      }
    }

    const legacyKey = LEGACY_STORAGE_KEYS.find(
      (key) => localStorage.getItem(key) !== null,
    );
    if (!legacyKey) return createDefaultState();
    const legacyRaw = localStorage.getItem(legacyKey);
    if (!legacyRaw) return createDefaultState();
    const parsed = JSON.parse(legacyRaw) as LegacyState;
    return migrateLegacyState(parsed, legacyKey === V2_STORAGE_KEY);
  } catch {
    return createDefaultState();
  }
}

export function saveState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage errors (private browsing, quota, etc.).
  }
}
