export type ThemeMode = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'kuroms-ironman-tool-theme';

export function normalizeTheme(value: unknown): ThemeMode {
  return value === 'dark' ? 'dark' : 'light';
}

export function readStoredTheme(): ThemeMode {
  try {
    return normalizeTheme(globalThis.localStorage?.getItem(THEME_STORAGE_KEY));
  } catch {
    return 'light';
  }
}

export function saveTheme(theme: ThemeMode): void {
  try {
    globalThis.localStorage?.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Ignore storage failures (private browsing / blocked storage).
  }
}

export function applyTheme(theme: ThemeMode): void {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', theme === 'dark' ? '#141311' : '#7f1111');
}
