import { describe, expect, it } from 'vitest';
import {
  getDefaultPath,
  getDefaultRoute,
  getGearCatalogueItemPath,
  getRoutePath,
  resolveAppLocation,
} from './routing';

describe('app routing', () => {
  it('maps every Ironman and Regular tab to a unique canonical path', () => {
    expect(getRoutePath('ironman', 'home')).toBe('/');
    expect(getRoutePath('ironman', 'scs')).toBe('/ironman/scs');
    expect(getRoutePath('ironman', 'farming')).toBe('/ironman/farming');
    expect(getRoutePath('ironman', 'boss')).toBe('/ironman/bossing');
    expect(getRoutePath('ironman', 'characterInfo')).toBe(
      '/ironman/character-lookup',
    );
    expect(getRoutePath('ironman', 'gearCatalogue')).toBe(
      '/ironman/gear-catalogue',
    );
    expect(getRoutePath('ironman', 'rankings')).toBe('/ironman/rankings');
    expect(getRoutePath('ironman', 'character')).toBe('/ironman/character');
    expect(getRoutePath('ironman', 'hyperPrices')).toBeNull();
    expect(getRoutePath('ironman', 'regulars')).toBeNull();

    expect(getRoutePath('regular', 'home')).toBe('/');
    expect(getRoutePath('regular', 'hyperPrices')).toBe(
      '/regular/hyper-prices',
    );
    expect(getRoutePath('regular', 'regulars')).toBe('/regular/scs-market');
    expect(getRoutePath('regular', 'scs')).toBe('/regular/scs');
    expect(getRoutePath('regular', 'farming')).toBe('/regular/farming');
    expect(getRoutePath('regular', 'characterInfo')).toBe(
      '/regular/character-lookup',
    );
    expect(getRoutePath('regular', 'gearCatalogue')).toBe(
      '/regular/gear-catalogue',
    );
    expect(getRoutePath('regular', 'rankings')).toBe('/regular/rankings');
    expect(getRoutePath('regular', 'character')).toBe('/regular/character');
    expect(getRoutePath('regular', 'boss')).toBeNull();
    expect(getGearCatalogueItemPath('ironman', '1332130')).toBe(
      '/ironman/gear-catalogue?item=1332130',
    );
    expect(getGearCatalogueItemPath('regular', '1802653')).toBe(
      '/regular/gear-catalogue?item=1802653',
    );
  });

  it('resolves the canonical Bossing path and redirects the legacy Boss URL', () => {
    expect(resolveAppLocation('/ironman/bossing', 'regular')).toEqual({
      route: { mode: 'ironman', tab: 'boss' },
      canonicalPath: '/ironman/bossing',
      needsReplace: false,
    });
    expect(resolveAppLocation('/ironman/boss', 'regular')).toEqual({
      route: { mode: 'ironman', tab: 'boss' },
      canonicalPath: '/ironman/bossing',
      needsReplace: true,
    });
  });

  it('resolves valid mode paths without rewriting the URL', () => {
    expect(resolveAppLocation('/ironman/farming', 'regular')).toEqual({
      route: { mode: 'ironman', tab: 'farming' },
      canonicalPath: '/ironman/farming',
      needsReplace: false,
    });
    expect(resolveAppLocation('/regular/scs-market', 'ironman')).toEqual({
      route: { mode: 'regular', tab: 'regulars' },
      canonicalPath: '/regular/scs-market',
      needsReplace: false,
    });
  });

  it('redirects mode roots, trailing slashes, and the site root to canonical default pages', () => {
    expect(getDefaultRoute('ironman')).toEqual({
      mode: 'ironman',
      tab: 'scs',
    });
    expect(getDefaultRoute('regular')).toEqual({
      mode: 'regular',
      tab: 'scs',
    });
    expect(getDefaultPath('ironman')).toBe('/ironman/scs');
    expect(getDefaultPath('regular')).toBe('/regular/scs');

    expect(resolveAppLocation('/ironman', 'regular')).toEqual({
      route: { mode: 'ironman', tab: 'scs' },
      canonicalPath: '/ironman/scs',
      needsReplace: true,
    });
    expect(resolveAppLocation('/regular', 'ironman')).toEqual({
      route: { mode: 'regular', tab: 'scs' },
      canonicalPath: '/regular/scs',
      needsReplace: true,
    });
    expect(resolveAppLocation('/', 'ironman')).toEqual({
      route: { mode: 'ironman', tab: 'home' },
      canonicalPath: '/',
      needsReplace: false,
    });
    expect(resolveAppLocation('/', 'regular')).toEqual({
      route: { mode: 'regular', tab: 'home' },
      canonicalPath: '/',
      needsReplace: false,
    });
    expect(resolveAppLocation('/regular/farming/', 'ironman')).toEqual({
      route: { mode: 'regular', tab: 'farming' },
      canonicalPath: '/regular/farming',
      needsReplace: true,
    });
  });

  it('redirects invalid paths and unknown routes to the home page', () => {
    expect(resolveAppLocation('/regular/boss', 'ironman')).toEqual({
      route: { mode: 'regular', tab: 'home' },
      canonicalPath: '/',
      needsReplace: true,
    });
    expect(resolveAppLocation('/ironman/hyper-prices', 'regular')).toEqual({
      route: { mode: 'ironman', tab: 'home' },
      canonicalPath: '/',
      needsReplace: true,
    });
    expect(resolveAppLocation('/unknown/path', 'ironman')).toEqual({
      route: { mode: 'ironman', tab: 'home' },
      canonicalPath: '/',
      needsReplace: true,
    });
    expect(resolveAppLocation('/unknown/path', 'regular')).toEqual({
      route: { mode: 'regular', tab: 'home' },
      canonicalPath: '/',
      needsReplace: true,
    });
  });
});
