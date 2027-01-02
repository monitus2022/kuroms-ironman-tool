import type { TabKey } from './domain/types';
import type { SiteMode } from './siteMode';

export interface AppRoute {
  mode: SiteMode;
  tab: TabKey;
}

export interface ResolvedAppLocation {
  route: AppRoute;
  canonicalPath: string;
  needsReplace: boolean;
}

const IRONMAN_ROUTE_TABS: Record<string, TabKey> = {
  scs: 'scs',
  farming: 'farming',
  bossing: 'boss',
  'character-lookup': 'characterInfo',
  'gear-catalogue': 'gearCatalogue',
  rankings: 'rankings',
  character: 'character',
};

// Legacy path kept as a redirect alias so existing /ironman/boss bookmarks work.
const IRONMAN_LEGACY_ROUTE_TABS: Record<string, TabKey> = {
  boss: 'boss',
};

const REGULAR_ROUTE_TABS: Record<string, TabKey> = {
  'hyper-prices': 'hyperPrices',
  'scs-market': 'regulars',
  scs: 'scs',
  farming: 'farming',
  'character-lookup': 'characterInfo',
  'gear-catalogue': 'gearCatalogue',
  rankings: 'rankings',
  character: 'character',
};

function routeTabsForMode(mode: SiteMode): Record<string, TabKey> {
  return mode === 'regular' ? REGULAR_ROUTE_TABS : IRONMAN_ROUTE_TABS;
}

export function getRoutePath(mode: SiteMode, tab: TabKey): string | null {
  if (tab === 'home') return '/';
  const match = Object.entries(routeTabsForMode(mode)).find(
    ([, routeTab]) => routeTab === tab,
  );
  return match ? `/${mode}/${match[0]}` : null;
}

export function getGearCatalogueItemPath(
  mode: SiteMode,
  itemId: string,
): string {
  const base = getRoutePath(mode, 'gearCatalogue');
  return `${base ?? `/${mode}/gear-catalogue`}?item=${encodeURIComponent(itemId)}`;
}

export function getDefaultRoute(mode: SiteMode): AppRoute {
  return { mode, tab: 'scs' };
}

export function getDefaultPath(mode: SiteMode): string {
  const route = getDefaultRoute(mode);
  return getRoutePath(route.mode, route.tab) as string;
}

function withCanonicalPath(
  route: AppRoute,
  canonicalPath: string,
  pathname: string,
): ResolvedAppLocation {
  return {
    route,
    canonicalPath,
    needsReplace: pathname !== canonicalPath,
  };
}

/**
 * Resolve an app pathname to a mode + tab route. `/` is the shared home page;
 * mode roots and trailing-slash variants redirect to canonical pages; legacy
 * `/ironman/boss` redirects to `/ironman/bossing`. Unknown paths and invalid
 * tabs redirect to the home page while preserving the inferred mode context.
 */
export function resolveAppLocation(
  pathname: string,
  fallbackMode: SiteMode,
): ResolvedAppLocation {
  const normalized = pathname.replace(/\/+$/, '') || '/';
  const segments = normalized.split('/').filter(Boolean);

  if (segments.length === 0) {
    return {
      route: { mode: fallbackMode, tab: 'home' },
      canonicalPath: '/',
      needsReplace: pathname !== '/',
    };
  }

  const [modeSegment, tabSegment, ...rest] = segments;
  const prefixMode: SiteMode | null =
    modeSegment === 'ironman' || modeSegment === 'regular'
      ? modeSegment
      : null;

  if (prefixMode && segments.length === 1) {
    return withCanonicalPath(
      getDefaultRoute(prefixMode),
      getDefaultPath(prefixMode),
      pathname,
    );
  }

  if (prefixMode && tabSegment && rest.length === 0) {
    const tab = routeTabsForMode(prefixMode)[tabSegment];
    if (tab) {
      const route: AppRoute = { mode: prefixMode, tab };
      return withCanonicalPath(
        route,
        getRoutePath(prefixMode, tab) ?? `/${prefixMode}/${tabSegment}`,
        pathname,
      );
    }
    if (prefixMode === 'ironman') {
      const legacyTab = IRONMAN_LEGACY_ROUTE_TABS[tabSegment];
      if (legacyTab) {
        const route: AppRoute = { mode: 'ironman', tab: legacyTab };
        return withCanonicalPath(
          route,
          getRoutePath('ironman', legacyTab) as string,
          pathname,
        );
      }
    }
    return {
      route: { mode: prefixMode, tab: 'home' },
      canonicalPath: '/',
      needsReplace: normalized !== '/',
    };
  }

  const fallback = prefixMode ?? fallbackMode;
  return {
    route: { mode: fallback, tab: 'home' },
    canonicalPath: '/',
    needsReplace: normalized !== '/',
  };
}
