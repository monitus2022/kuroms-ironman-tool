import { vi } from 'vitest';

export function fakeStorage(entries: Record<string, string>): Storage {
  const store = new Map(Object.entries(entries));
  const storage: Storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
  vi.stubGlobal('localStorage', storage);
  return storage;
}

export const V18_KEY = 'kuroms-ironman-tool-state-v18';
export const V17_KEY = 'kuroms-ironman-tool-state-v17';
export const V16_KEY = 'kuroms-ironman-tool-state-v16';
export const V15_KEY = 'kuroms-ironman-tool-state-v15';
export const V14_KEY = 'kuroms-ironman-tool-state-v14';
export const V12_KEY = 'kuroms-ironman-tool-state-v12';
export const V11_KEY = 'kuroms-ironman-tool-state-v11';
export const V10_KEY = 'kuroms-ironman-tool-state-v10';
export const V9_KEY = 'kuroms-ironman-tool-state-v9';
export const V8_KEY = 'kuroms-ironman-tool-state-v8';
export const V7_KEY = 'kuroms-ironman-tool-state-v7';
export const V6_KEY = 'kuroms-ironman-tool-state-v6';
export const V5_KEY = 'kuroms-ironman-tool-state-v5';
export const V4_KEY = 'kuroms-ironman-tool-state-v4';
export const V3_KEY = 'kuroms-ironman-tool-state-v3';
export const V2_KEY = 'kuroms-ironman-tool-state-v2';
