import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  applyTheme,
  normalizeTheme,
  readStoredTheme,
  saveTheme,
  THEME_STORAGE_KEY,
} from './theme';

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

describe('theme preference', () => {
  it('defaults to light and persists dark/light choices', () => {
    vi.stubGlobal('localStorage', fakeStorage());
    expect(readStoredTheme()).toBe('light');
    saveTheme('dark');
    expect(readStoredTheme()).toBe('dark');
    saveTheme('light');
    expect(readStoredTheme()).toBe('light');
    expect(normalizeTheme('unexpected')).toBe('light');
    expect(readStoredTheme()).toBe('light');
  });

  it('applies data-theme and updates the theme-color meta tag', () => {
    const meta = { content: '', setAttribute: vi.fn() };
    vi.stubGlobal('document', {
      documentElement: { dataset: {} as Record<string, string> },
      querySelector: vi.fn(() => meta),
    });
    vi.stubGlobal('localStorage', fakeStorage({ [THEME_STORAGE_KEY]: 'dark' }));
    const doc = document as unknown as {
      documentElement: { dataset: Record<string, string> };
    };
    applyTheme('dark');
    expect(doc.documentElement.dataset.theme).toBe('dark');
    expect(meta.setAttribute).toHaveBeenCalledWith('content', '#141311');
    applyTheme('light');
    expect(doc.documentElement.dataset.theme).toBe('light');
    expect(meta.setAttribute).toHaveBeenLastCalledWith('content', '#7f1111');
  });
});
