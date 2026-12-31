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
          matk: 100,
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
    // Regular Lookup now matches My Character: Echo of Hero (+4%) applies
    // automatically whenever Call of the Wild is off.
    expect(lowerBuff!.primary).toBeCloseTo(182.48256, 5);
    expect(lowerBuff!.attack).toBeLessThan(weights!.attack);
  });

  it('selects the main combat weapon instead of an Android decorative Christmas Tree', () => {
    const options = {
      mode: 'ironman' as const,
      mapleWarriorLevel: 50,
      buffs: {
        hasEchoOfHero: false,
        hasCallOfTheWild: true,
        hasEmpressPrayer: true,
      },
    };
    const christmasTree = {
      ...gearItem(1332032, 'Christmas Tree', 'weapon', {
        watk: 26,
        matk: 26,
        avoid: 10,
      }),
      position: -11,
      upgrades: 0,
      itemLevel: 1,
    };
    const fafnirBow = {
      ...gearItem(1452205, 'Fafnir Wind Chaser', 'weapon', {
        dex: 100,
        str: 50,
        watk: 181,
      }),
      position: -11,
      upgrades: 15,
      hammers: 2,
      itemLevel: 10,
    };

    // Bowman (job 312): bow multiplier 3.4, not Christmas Tree's dagger 3.6.
    const bowCard = sampleCard(312, 1452205);
    bowCard.equipment.gear = [christmasTree, fafnirBow];
    const bowBasis = resolveLookupRangeBasis(bowCard, options).basis!;
    expect(bowBasis.weaponName).toBe('Fafnir Wind Chaser');
    expect(bowBasis.weaponMultiplier).toBeCloseTo(3.4, 6);

    // Reversing card order must not change the selected main weapon.
    bowCard.equipment.gear = [fafnirBow, christmasTree];
    const reversedBasis = resolveLookupRangeBasis(bowCard, options).basis!;
    expect(reversedBasis.weaponName).toBe('Fafnir Wind Chaser');
    expect(reversedBasis.weaponMultiplier).toBeCloseTo(3.4, 6);

    // A newly added combat bow missing from curated references still outranks
    // the decorative weapon by combat stats, upgrades, and item level.
    const newBow = {
      ...gearItem(1459999, 'New Event Bow', 'weapon', {
        dex: 80,
        watk: 160,
      }),
      upgrades: 10,
      itemLevel: 20,
    };
    bowCard.equipment.gear = [christmasTree, newBow];
    const newBowBasis = resolveLookupRangeBasis(bowCard, options).basis!;
    expect(newBowBasis.weaponName).toBe('New Event Bow');
    expect(newBowBasis.weaponMultiplier).toBeCloseTo(3.4, 6);

    // Magician weapon name also comes from the real weapon, not the Android item.
    const mageCard = sampleCard(222, 1372177);
    const fafnirWand = {
      ...gearItem(1372177, 'Fafnir Mana Taker', 'weapon', {
        int: 100,
        matk: 258,
      }),
      upgrades: 15,
      hammers: 2,
      itemLevel: 10,
    };
    mageCard.equipment.gear = [christmasTree, fafnirWand];
    const mageBasis = resolveLookupRangeBasis(mageCard, options).basis!;
    expect(mageBasis.kind).toBe('magician');
    expect(mageBasis.weaponName).toBe('Fafnir Mana Taker');
  });

  it('honors job stat profile and supports the magician spell power basis', () => {
    const options = {
      mode: 'regular' as const,
      mapleWarriorLevel: 50,
      buffs: {
        hasEchoOfHero: false,
        hasCallOfTheWild: true,
        hasEmpressPrayer: true,
      },
    };
    const warrior = calculateLookupRangeWeights(sampleCard(112, 1302316), options);
    expect(warrior).not.toBeNull();
    expect(warrior!.primary).toBeGreaterThan(0);

    const mageResolution = resolveLookupRangeBasis(
      sampleCard(222, 1372084),
      options,
    );
    expect(mageResolution.unavailableReason).toBeNull();
    expect(mageResolution.basis?.kind).toBe('magician');
    // 4 base INT × 1.25 Maple Warrior + 3376 equipment INT = 3381 total INT.
    // 100 gear Matt × (Call + Empress 1.144) = 114.4 buffed Matt.
    // S = 3381 + 5 × 114.4 = 3953 (below the 10,000 breakpoint).
    expect(mageResolution.basis?.spellPower).toBeCloseTo(3953, 6);
    expect(mageResolution.basis?.watkMultiplier).toBeCloseTo(1.144, 6);
    expect(mageResolution.basis?.weights.primary).toBe(1);
    expect(mageResolution.basis?.weights.secondary).toBe(0);
    expect(mageResolution.basis?.weights.attack).toBeCloseTo(5 * 1.144, 6);
    expect(mageResolution.basis?.weights.magician).toMatchObject({
      totalInt: 3381,
      gearMatk: 100,
    });
    expect(mageResolution.basis?.weights.magician?.attackMultiplier).toBeCloseTo(
      1.144,
      6,
    );
    expect(mageResolution.basis?.weights.magician?.spellPower).toBeCloseTo(
      3953,
      6,
    );
    expect(mageResolution.basis?.activeBuffLabels).toEqual([
      'Call of the Wild',
      "Empress's Prayer",
    ]);

    const noMatk = sampleCard(222, 1372084);
    noMatk.equipment.gear[0].stats = { int: 3376, watk: 4874 };
    expect(
      resolveLookupRangeBasis(noMatk, options).unavailableReason,
    ).toBe('missing-stats');
  });

  it('applies the magician 10,000 INT breakpoint to S and marginal weights', () => {
    const options = {
      mode: 'regular' as const,
      mapleWarriorLevel: 10,
      buffs: {
        hasEchoOfHero: false,
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      },
    };
    const card = sampleCard(222, 1372084);
    card.equipment.gear[0].stats = { int: 0, matk: 100 };

    card.stats.int = 10_000; // Lv 10 Maple Warrior (+5%) → 10,500 INT
    const above = resolveLookupRangeBasis(card, { ...options, mapleWarriorLevel: 10 });
    // 10,500 + 5 × (100 × 1.04 Echo) + 500 excess INT = 11,520
    expect(above.basis?.kind).toBe('magician');
    expect(above.basis?.spellPower).toBe(11_520);
    expect(above.basis?.weights.primary).toBe(2);

    card.stats.int = 9_500; // +5% → 9,975 INT, below breakpoint
    const below = resolveLookupRangeBasis(card, { ...options, mapleWarriorLevel: 10 });
    // 9,975 + 5 × (100 × 1.04 Echo) = 10,495
    expect(below.basis?.spellPower).toBe(10_495);
    expect(below.basis?.weights.primary).toBe(1);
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
    expect(bowmasterRegular.watkMultiplier).toBeCloseTo(1.25 * 1.04, 6);
    expect(bowmasterRegular.activeBuffLabels).toEqual([
      'Marksmanship',
      'Echo of Hero',
    ]);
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
