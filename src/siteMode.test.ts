import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  SITE_MODE_STORAGE_KEY,
  getSiteTitle,
  normalizeSiteMode,
  readStoredSiteMode,
  saveSiteMode,
} from './siteMode';

function fakeStorage(initial: Record<string, string> = {}): Storage {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('site mode preference', () => {
  it('defaults to Ironman and persists Regular/Ironman choices', () => {
    vi.stubGlobal('localStorage', fakeStorage());
    expect(readStoredSiteMode()).toBe('ironman');
    saveSiteMode('regular');
    expect(readStoredSiteMode()).toBe('regular');
    saveSiteMode('ironman');
    expect(readStoredSiteMode()).toBe('ironman');
    expect(normalizeSiteMode('unexpected')).toBe('ironman');
  });

  it('reads a stored Regular preference and returns matching titles', () => {
    vi.stubGlobal(
      'localStorage',
      fakeStorage({ [SITE_MODE_STORAGE_KEY]: 'regular' }),
    );
    expect(readStoredSiteMode()).toBe('regular');
    expect(getSiteTitle('ironman')).toBe('KuroMS Ironman Tool');
    expect(getSiteTitle('regular')).toBe('KuroMS Regular Tool');
  });
});
