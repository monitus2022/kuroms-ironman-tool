export type SiteMode = 'ironman' | 'regular';

export const SITE_MODE_STORAGE_KEY = 'kuroms-tool-site-mode';

export function normalizeSiteMode(value: unknown): SiteMode {
  return value === 'regular' ? 'regular' : 'ironman';
}

export function readStoredSiteMode(): SiteMode {
  try {
    return normalizeSiteMode(globalThis.localStorage?.getItem(SITE_MODE_STORAGE_KEY));
  } catch {
    return 'ironman';
  }
}

export function saveSiteMode(mode: SiteMode): void {
  try {
    globalThis.localStorage?.setItem(SITE_MODE_STORAGE_KEY, mode);
  } catch {
    // Ignore storage failures (private browsing / blocked storage).
  }
}

export function getSiteTitle(mode: SiteMode): string {
  return mode === 'regular' ? 'KuroMS Regular Tool' : 'KuroMS Ironman Tool';
}
