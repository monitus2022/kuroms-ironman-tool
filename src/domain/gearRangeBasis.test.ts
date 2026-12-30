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
      mode: 'regular',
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
      mode: 'regular',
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
      mode: 'regular',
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
      mode: 'regular',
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
        mode: 'regular',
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
        mode: 'regular',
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
        mode: 'regular',
        mapleWarriorLevel: 50,
        buffs: {
          hasEchoOfHero: false,
          hasCallOfTheWild: true,
          hasEmpressPrayer: true,
        },
      }).unavailableReason,
    ).toBe('missing-stats');
  });

  it('uses fixed Ironman settings and automatic job buffs, while Regular honors lookup settings plus job buffs', () => {
    const baseOptions = {
      mode: 'regular' as const,
      mapleWarriorLevel: 50,
      buffs: {
        hasEchoOfHero: false,
        hasCallOfTheWild: true,
        hasEmpressPrayer: true,
      },
    };
    const reference = resolveLookupRangeBasis(sampleCard(), baseOptions).basis!;
    const ironman = resolveLookupRangeBasis(sampleCard(), {
      mode: 'ironman',
      mapleWarriorLevel: 10,
      buffs: {
        hasEchoOfHero: true,
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      },
    }).basis!;
    expect(ironman.mapleWarriorLevel).toBe(50);
    expect(ironman.watkMultiplier).toBeCloseTo(1.144, 6);
    expect(ironman.activeBuffLabels).toEqual(['Call of the Wild', "Empress's Prayer"]);
    expect(ironman.weights).toEqual(reference.weights);

    const bowmasterCard = sampleCard(312);
    const marksmanCard = sampleCard(322);
    const ironmanOptions = {
      mode: 'ironman' as const,
      mapleWarriorLevel: 10,
      buffs: {
        hasEchoOfHero: true,
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      },
    };
    const bowmasterIronman = resolveLookupRangeBasis(
      bowmasterCard,
      ironmanOptions,
    ).basis!;
    const marksmanIronman = resolveLookupRangeBasis(
      marksmanCard,
      ironmanOptions,
    ).basis!;
    expect(bowmasterIronman.jobAttackBuff?.label).toBe('Marksmanship');
    expect(bowmasterIronman.watkMultiplier).toBeCloseTo(1.144 * 1.25, 6);
    expect(bowmasterIronman.activeBuffLabels).toEqual([
      'Marksmanship',
      'Call of the Wild',
      "Empress's Prayer",
    ]);
    expect(bowmasterIronman.weights.primary).toBeCloseTo(
      marksmanIronman.weights.primary * 1.25,
      5,
    );
    expect(bowmasterIronman.weights.secondary).toBeCloseTo(
      marksmanIronman.weights.secondary * 1.25,
      5,
    );
    expect(bowmasterIronman.weights.attack).toBeCloseTo(
      marksmanIronman.weights.attack * 1.25,
      5,
    );

    const regularOptions = {
      mode: 'regular' as const,
      mapleWarriorLevel: 10,
      buffs: {
        hasEchoOfHero: false,
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      },
    };
    const bowmasterRegular = resolveLookupRangeBasis(
      bowmasterCard,
      regularOptions,
    ).basis!;
    const marksmanRegular = resolveLookupRangeBasis(
      marksmanCard,
      regularOptions,
    ).basis!;
    expect(bowmasterRegular.mapleWarriorLevel).toBe(10);
    expect(bowmasterRegular.watkMultiplier).toBeCloseTo(1.25, 6);
    expect(bowmasterRegular.activeBuffLabels).toEqual(['Marksmanship']);
    expect(bowmasterRegular.weights.primary).toBeCloseTo(
      marksmanRegular.weights.primary * 1.25,
      5,
    );
    expect(bowmasterRegular.weights.secondary).toBeCloseTo(
      marksmanRegular.weights.secondary * 1.25,
      5,
    );
    expect(bowmasterRegular.weights.attack).toBeCloseTo(
      marksmanRegular.weights.attack * 1.25,
      5,
    );
    expect(bowmasterRegular.weights.attack).toBeLessThan(ironman.weights.attack);

    expect(
      resolveLookupRangeBasis(sampleCard(522), {
        ...regularOptions,
      }).basis?.jobAttackBuff?.label,
    ).toBe('Jolly Roger');
    expect(
      resolveLookupRangeBasis(sampleCard(512), {
        ...regularOptions,
      }).basis?.jobAttackBuff?.label,
    ).toBe('Crossbones');
  });
});
