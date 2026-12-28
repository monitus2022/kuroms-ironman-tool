import { describe, expect, it } from 'vitest';
import { getIncompleteGearScrollProgress } from './characterInfo';

describe('gear scroll progress', () => {
  it('returns used/total/left for partially scrolled gear', () => {
    expect(
      getIncompleteGearScrollProgress({ upgrades: 13, slotsLeft: 2 }),
    ).toEqual({ used: 13, total: 15, left: 2 });
    expect(
      getIncompleteGearScrollProgress({ upgrades: 0, slotsLeft: 15 }),
    ).toEqual({ used: 0, total: 15, left: 15 });
  });

  it('returns null for fully scrolled, unknown, or non-scrollable gear', () => {
    expect(
      getIncompleteGearScrollProgress({ upgrades: 15, slotsLeft: 0 }),
    ).toBeNull();
    expect(
      getIncompleteGearScrollProgress({ upgrades: null, slotsLeft: 2 }),
    ).toBeNull();
    expect(
      getIncompleteGearScrollProgress({ upgrades: 0, slotsLeft: 0 }),
    ).toBeNull();
  });
});
