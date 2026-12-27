import { describe, expect, it } from 'vitest';
import type { CharacterInfoCard, CharacterInfoGearItem } from './characterInfo';
import {
  calculateLookupRangeWeights,
  getMapleWarriorBoostPercent,
  resolveLookupRangeBasis,
} from './gearRangeBasis';

function gearItem(
  itemId: number,
  name: string,
  slot: string,
  stats: Record<string, number>,
): CharacterInfoGearItem {
  return {
    position: 1,
    itemId,
    name,
    slot,
    slotIndex: null,
    layer: 'gear',
    group: 'gear',
    cosmetic: false,
    stats,
    upgrades: 0,
    slotsLeft: 0,
    hammers: 0,
    itemLevel: 0,
    gems: 0,
  };
}

function sampleCard(job = 412, weaponId = 1332130): CharacterInfoCard {
  return {
    id: 1,
    name: 'Test',
    level: 292,
    exp: null,
    expToNext: null,
    expRemaining: null,
    expPercent: null,
    maxLevel: 300,
    job,
    fame: null,
    rank: null,
    guildName: '',
    mapName: '',
    created: '',
    generatedAt: '',
    stats: { str: 4, dex: 4, int: 4, luk: 1478, maxHp: 1, maxMp: 1 },
    ironman: { mode: 1, deaths: 0, bossesKilled: 0, playtimeMs: 0, startDate: '' },
    grinding: { avgPerDay: null, etaDays: null, lastFullWeekExp: null },
    equipment: {
      gear: [
        gearItem(weaponId, 'Test Weapon', 'weapon', {
          str: 3420,
          dex: 3736,
          int: 3376,
          luk: 6929,
          watk: 4874,
        }),
      ],
      cosmetic: [],
      pet: [],
    },
  };
}

describe('lookup range basis', () => {
  it('uses boosted base stats plus equipment stats and equipped weapon multiplier', () => {
    const weights = calculateLookupRangeWeights(sampleCard(), {
      mapleWarriorLevel: 50,
      buffs: {
        hasEchoOfHero: false,
        hasCallOfTheWild: true,
        hasEmpressPrayer: true,
      },
    });
    expect(weights).not.toBeNull();
    expect(weights!.primary).toBeCloseTo(200.730816, 5);
    expect(weights!.secondary).toBeCloseTo(55.75856, 5);
    expect(weights!.attack).toBeCloseTo(443.430416, 5);
    expect(getMapleWarriorBoostPercent(10)).toBe(5);
    expect(getMapleWarriorBoostPercent(50)).toBe(25);

    const lowerBuff = calculateLookupRangeWeights(sampleCard(), {
      mapleWarriorLevel: 10,
      buffs: {
        hasEchoOfHero: false,
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      },
    });
    expect(lowerBuff).not.toBeNull();
    expect(lowerBuff!.primary).toBeCloseTo(175.464, 5);
    expect(lowerBuff!.attack).toBeLessThan(weights!.attack);
  });

  it('honors job stat profile and skips unsupported magician formula', () => {
    const warrior = calculateLookupRangeWeights(sampleCard(112, 1302316), {
      mapleWarriorLevel: 50,
      buffs: {
        hasEchoOfHero: false,
        hasCallOfTheWild: true,
        hasEmpressPrayer: true,
      },
    });
    expect(warrior).not.toBeNull();
    expect(warrior!.primary).toBeGreaterThan(0);
    const mage = calculateLookupRangeWeights(sampleCard(222, 1372084), {
      mapleWarriorLevel: 50,
      buffs: {
        hasEchoOfHero: false,
        hasCallOfTheWild: true,
        hasEmpressPrayer: true,
      },
    });
    expect(mage).toBeNull();
    expect(
      resolveLookupRangeBasis(sampleCard(222, 1372084), {
        mapleWarriorLevel: 50,
        buffs: {
          hasEchoOfHero: false,
          hasCallOfTheWild: true,
          hasEmpressPrayer: true,
        },
      }).unavailableReason,
    ).toBe('unsupported-job');
  });

  it('explains missing weapon and missing stats fallback reasons', () => {
    const noWeapon = sampleCard();
    noWeapon.equipment.gear = [];
    expect(
      resolveLookupRangeBasis(noWeapon, {
        mapleWarriorLevel: 50,
        buffs: {
          hasEchoOfHero: false,
          hasCallOfTheWild: true,
          hasEmpressPrayer: true,
        },
      }).unavailableReason,
    ).toBe('missing-weapon');

    const noStats = sampleCard();
    noStats.stats.luk = 0;
    noStats.equipment.gear[0].stats = { luk: 0, watk: 0 };
    expect(
      resolveLookupRangeBasis(noStats, {
        mapleWarriorLevel: 50,
        buffs: {
          hasEchoOfHero: false,
          hasCallOfTheWild: true,
          hasEmpressPrayer: true,
        },
      }).unavailableReason,
    ).toBe('missing-stats');
  });
});
