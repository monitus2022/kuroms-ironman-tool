import { describe, expect, it } from 'vitest';
import {
  getDefaultPath,
  getDefaultRoute,
  getRoutePath,
  resolveAppLocation,
} from './routing';

describe('app routing', () => {
  it('maps every Ironman and Regular tab to a unique canonical path', () => {
    expect(getRoutePath('ironman', 'scs')).toBe('/ironman/scs');
    expect(getRoutePath('ironman', 'farming')).toBe('/ironman/farming');
    expect(getRoutePath('ironman', 'boss')).toBe('/ironman/boss');
    expect(getRoutePath('ironman', 'characterInfo')).toBe(
      '/ironman/character-lookup',
    );
    expect(getRoutePath('ironman', 'rankings')).toBe('/ironman/rankings');
    expect(getRoutePath('ironman', 'character')).toBe('/ironman/character');
    expect(getRoutePath('ironman', 'hyperPrices')).toBeNull();
    expect(getRoutePath('ironman', 'regulars')).toBeNull();

    expect(getRoutePath('regular', 'hyperPrices')).toBe(
      '/regular/hyper-prices',
    );
    expect(getRoutePath('regular', 'regulars')).toBe('/regular/scs-market');
    expect(getRoutePath('regular', 'scs')).toBe('/regular/scs');
    expect(getRoutePath('regular', 'farming')).toBe('/regular/farming');
    expect(getRoutePath('regular', 'characterInfo')).toBe(
      '/regular/character-lookup',
    );
    expect(getRoutePath('regular', 'rankings')).toBe('/regular/rankings');
    expect(getRoutePath('regular', 'character')).toBe('/regular/character');
    expect(getRoutePath('regular', 'boss')).toBeNull();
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
      tab: 'hyperPrices',
    });
    expect(getDefaultPath('ironman')).toBe('/ironman/scs');
    expect(getDefaultPath('regular')).toBe('/regular/hyper-prices');

    expect(resolveAppLocation('/ironman', 'regular')).toEqual({
      route: { mode: 'ironman', tab: 'scs' },
      canonicalPath: '/ironman/scs',
      needsReplace: true,
    });
    expect(resolveAppLocation('/regular', 'ironman')).toEqual({
      route: { mode: 'regular', tab: 'hyperPrices' },
      canonicalPath: '/regular/hyper-prices',
      needsReplace: true,
    });
    expect(resolveAppLocation('/', 'ironman')).toEqual({
      route: { mode: 'ironman', tab: 'scs' },
      canonicalPath: '/ironman/scs',
      needsReplace: true,
    });
    expect(resolveAppLocation('/', 'regular')).toEqual({
      route: { mode: 'regular', tab: 'hyperPrices' },
      canonicalPath: '/regular/hyper-prices',
      needsReplace: true,
    });
    expect(resolveAppLocation('/regular/farming/', 'ironman')).toEqual({
      route: { mode: 'regular', tab: 'farming' },
      canonicalPath: '/regular/farming',
      needsReplace: true,
    });
  });

  it('falls back to the mode default for invalid paths and unknown routes', () => {
    expect(resolveAppLocation('/regular/boss', 'ironman')).toEqual({
      route: { mode: 'regular', tab: 'hyperPrices' },
      canonicalPath: '/regular/hyper-prices',
      needsReplace: true,
    });
    expect(resolveAppLocation('/ironman/hyper-prices', 'regular')).toEqual({
      route: { mode: 'ironman', tab: 'scs' },
      canonicalPath: '/ironman/scs',
      needsReplace: true,
    });
    expect(resolveAppLocation('/unknown/path', 'ironman')).toEqual({
      route: { mode: 'ironman', tab: 'scs' },
      canonicalPath: '/ironman/scs',
      needsReplace: true,
    });
    expect(resolveAppLocation('/unknown/path', 'regular')).toEqual({
      route: { mode: 'regular', tab: 'hyperPrices' },
      canonicalPath: '/regular/hyper-prices',
      needsReplace: true,
    });
  });
});
