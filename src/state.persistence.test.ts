import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeStorage } from './state.testUtils';
import {
  createDefaultState,
  getCharacterLookupSettings,
  isCharacterSetupReady,
  loadState,
} from './state';
import {
  V18_KEY,
  V17_KEY,
  V16_KEY,
  V15_KEY,
} from './state.testUtils';


afterEach(() => {
  vi.unstubAllGlobals();
});

describe('state persistence and defaults', () => {
  it('persists Character Lookup IGN and combined skill multipliers in v18, migrating v17 and v16 rows', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        bonuses: {
          ...defaults.bonuses,
          skillMultipliers: [
            {
              id: 'shadow',
              name: 'Shadow Partner',
              value: 50,
              bossOnly: true,
            },
          ],
        },
        characterInfo: {
          ign: 'EclairFarron',
          hasEchoOfHero: true,
          hasCallOfTheWild: false,
          hasEmpressPrayer: false,
        },
      }),
    });
    const current = loadState();
    expect(current.characterInfo.ign).toBe('EclairFarron');
    const currentLookup = getCharacterLookupSettings(current, 'EclairFarron');
    expect(currentLookup.hasEchoOfHero).toBe(true);
    expect(currentLookup.hasCallOfTheWild).toBe(false);
    expect(currentLookup.hasEmpressPrayer).toBe(false);
    expect(currentLookup.mapleWarriorLevel).toBe(50);
    expect(current.bonuses.skillMultipliers).toEqual([
      { id: 'shadow', name: 'Shadow Partner', value: 50, bossOnly: true },
    ]);

    fakeStorage({
      [V17_KEY]: JSON.stringify({
        ...defaults,
        bonuses: {
          ...defaults.bonuses,
          jobSkills: [{ id: 'old-job', name: 'Combat Orders', value: 5 }],
          skillMultipliers: [
            { id: 'custom', name: 'Shadow Partner', value: 50 },
            { id: 'st', name: 'ST only', value: 20, bossOnly: true },
          ],
        },
        characterInfo: { ign: 'EclairFarron' },
      }),
    });
    const migratedV17 = loadState();
    expect(migratedV17.characterInfo.ign).toBe('EclairFarron');
    expect(migratedV17.bonuses.skillMultipliers).toEqual([
      { id: 'old-job', name: 'Combat Orders', value: 5, bossOnly: false },
      { id: 'custom', name: 'Shadow Partner', value: 50, bossOnly: false },
      { id: 'st', name: 'ST only', value: 20, bossOnly: true },
    ]);
    expect('jobSkills' in migratedV17.bonuses).toBe(false);

    const legacyV16Bonuses: Record<string, unknown> = {
      ...defaults.bonuses,
      jobSkills: [
        { id: 'v16-job', name: 'Dagger Mastery', value: 9 },
        { id: 'v16-other', name: 'Other job skill', value: 0 },
      ],
    };
    delete legacyV16Bonuses.skillMultipliers;
    fakeStorage({
      [V16_KEY]: JSON.stringify({
        ...defaults,
        bonuses: legacyV16Bonuses,
        characterInfo: { ign: 'EclairFarron' },
      }),
    });
    const migratedV16 = loadState();
    expect(migratedV16.characterInfo.ign).toBe('EclairFarron');
    expect(migratedV16.bonuses.skillMultipliers).toEqual([
      { id: 'v16-job', name: 'Dagger Mastery', value: 9, bossOnly: false },
      { id: 'v16-other', name: 'Other job skill', value: 0, bossOnly: false },
    ]);

    fakeStorage({
      [V15_KEY]: JSON.stringify(defaults),
    });
    expect(loadState().characterInfo.ign).toBe('');

    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        characterInfo: { ign: 123 },
      }),
    });
    expect(loadState().characterInfo.ign).toBe('');
  });

  it('preserves saved manual KPM farming mode and value', () => {
    const defaults = createDefaultState();
    expect(defaults.farming.manualKpm).toBe('');
    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        farming: {
          ...defaults.farming,
          dpmMode: 'kpm',
          manualKpm: 120,
        },
      }),
    });
    const state = loadState();
    expect(state.farming.dpmMode).toBe('kpm');
    expect(state.farming.manualKpm).toBe(120);
  });

  it('loads v15 state preserving empty gear lists, manual DPM, buff checkboxes, and SCS state', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V15_KEY]: JSON.stringify({
        ...defaults,
        character: {
          ...defaults.character,
          hasEchoOfHero: true,
          hasCallOfTheWild: false,
          hasEmpressPrayer: true,
        },
        scs: {
          ...defaults.scs,
          tier: 5,
          slots: 12,
          minAttribute: 18,
          minAttack: 9,
          maxPercentThreshold: 92.5,
          budget: 1_000_000,
          budgetMode: 'hours',
          budgetHours: 2.5,
          advisorConfidence: 90,
          advisorGoal: 'minmax',
          minmaxTopN: 6,
          advisorMode: 'fixed',
          advisorTargetMode: 'maxPercent',
          advisorTargetMinAttribute: 18,
          advisorTargetMinAttack: 9,
          advisorTargetRank: 3,
          advisorTargetMaxPercent: 87,
          rollCheckAttribute: 18,
          rollCheckAttack: 8,
          simPolicy: 'maxPercent',
          compareAMode: 'rank',
          compareARank: 7,
          compareAMaxPercent: 96,
          compareBMode: 'value',
          compareBMinAttribute: 19,
          compareBMinAttack: 9,
          compareBMaxPercent: 97,
          marketAttribute: 19,
          marketAttack: 9,
          marketPrice: 250_000,
        },
        bonuses: {
          ...defaults.bonuses,
          guildBossDamage: 0,
          gearNormalDamage: [],
          gearBossDamage: [],
          gearFinalDamage: [],
        },
        farming: {
          ...defaults.farming,
          dpmMode: 'manual',
          manualDpm: 202_499_258_191,
          levelingCurrentLevel: 199,
          levelingExpPercent: 42.5,
          levelingHours: 3,
        },
        boss: {
          ...defaults.boss,
          dpmMode: 'manual',
          manualDpm: 150_000_000_000,
        },
      }),
    });

    const state = loadState();
    expect(state.character.jobId).toBe('shadower');
    expect('hasEchoOfHero' in state.character).toBe(false);
    expect(state.character.hasCallOfTheWild).toBe(false);
    expect(state.character.hasEmpressPrayer).toBe(true);
    expect(state.scs.tier).toBe(5);
    expect(state.scs.slots).toBe(12);
    expect(state.scs.minAttribute).toBe(18);
    expect(state.scs.minAttack).toBe(9);
    expect(state.scs.maxPercentThreshold).toBe(92.5);
    expect(state.scs.budget).toBe(1_000_000);
    expect(state.scs.budgetMode).toBe('hours');
    expect(state.scs.budgetHours).toBe(2.5);
    expect(state.scs.advisorConfidence).toBe(90);
    expect(state.scs.advisorGoal).toBe('minmax');
    expect(state.scs.minmaxTopN).toBe(6);
    expect(state.scs.advisorMode).toBe('fixed');
    expect(state.scs.advisorTargetMode).toBe('maxPercent');
    expect(state.scs.advisorTargetMinAttribute).toBe(18);
    expect(state.scs.advisorTargetMinAttack).toBe(9);
    expect(state.scs.advisorTargetRank).toBe(3);
    expect(state.scs.advisorTargetMaxPercent).toBe(87);
    expect(state.scs.rollCheckAttribute).toBe(18);
    expect(state.scs.rollCheckAttack).toBe(8);
    expect(state.scs.simPolicy).toBe('maxPercent');
    expect(state.scs.compareAMode).toBe('rank');
    expect(state.scs.compareARank).toBe(7);
    expect(state.scs.compareAMaxPercent).toBe(96);
    expect(state.scs.compareBMode).toBe('value');
    expect(state.scs.compareBMinAttribute).toBe(19);
    expect(state.scs.compareBMinAttack).toBe(9);
    expect(state.scs.compareBMaxPercent).toBe(97);
    expect(state.scs.marketAttribute).toBe(19);
    expect(state.scs.marketAttack).toBe(9);
    expect(state.scs.marketPrice).toBe(250_000);
    expect(state.bonuses.guildBossDamage).toBe(0);
    expect(state.bonuses.gearNormalDamage).toEqual([]);
    expect(state.bonuses.gearBossDamage).toEqual([]);
    expect(state.bonuses.gearFinalDamage).toEqual([]);
    expect(state.farming.dpmMode).toBe('manual');
    expect(state.farming.manualDpm).toBe(202_499_258_191);
    expect(state.farming.levelingCurrentLevel).toBe(199);
    expect(state.farming.levelingExpPercent).toBe(42.5);
    expect(state.farming.levelingHours).toBe(3);
    expect(state.boss.dpmMode).toBe('manual');
    expect(state.boss.manualDpm).toBe(150_000_000_000);
  });

  it('migrates v3.4.9 Magician weaponAttack into magicAttack without overwriting physical Weapon attack', () => {
    const defaults = createDefaultState();
    const legacyMagician = {
      ...defaults.character,
      classKey: 'magician',
      jobId: 'blaze-wizard',
      weaponId: 'magician-wand',
      stats: { ...defaults.character.stats, int: 2130 },
      weaponAttack: 1441,
      quickAddAttribute: 10,
      quickAddWatt: 5,
    };
    delete (legacyMagician as Record<string, unknown>).magicAttack;
    delete (legacyMagician as Record<string, unknown>).quickAddInt;
    delete (legacyMagician as Record<string, unknown>).quickAddMagicAttack;
    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        character: legacyMagician,
      }),
    });
    const migratedMagician = loadState().character;
    expect(migratedMagician.magicAttack).toBe(1441);
    expect(migratedMagician.weaponAttack).toBe('');
    expect(migratedMagician.quickAddInt).toBe(10);
    expect(migratedMagician.quickAddMagicAttack).toBe(5);
    expect(migratedMagician.quickAddAttribute).toBe('');
    expect(migratedMagician.quickAddWatt).toBe('');

    const physical = {
      ...defaults.character,
      classKey: 'thief',
      jobId: 'shadower',
      weaponId: 'thief-dagger',
      weaponAttack: 600,
    };
    delete (physical as Record<string, unknown>).magicAttack;
    delete (physical as Record<string, unknown>).quickAddInt;
    delete (physical as Record<string, unknown>).quickAddMagicAttack;
    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        character: physical,
      }),
    });
    const migratedPhysical = loadState().character;
    expect(migratedPhysical.weaponAttack).toBe(600);
    expect(migratedPhysical.magicAttack).toBe('');
  });

  it('clears legacy Gear / source placeholder names while loading gear buckets', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        bonuses: {
          ...defaults.bonuses,
          gearNormalDamage: [{ id: 'gear-normal', name: 'Gear / source', value: 0 }],
          gearBossDamage: [{ id: 'gear-boss', name: 'Gear / source', value: 0 }],
        },
      }),
    });
    const state = loadState();
    expect(state.bonuses.gearNormalDamage[0].name).toBe('');
    expect(state.bonuses.gearBossDamage[0].name).toBe('');
  });

  it('treats required character inputs as ready even before the setup flag is set', () => {
    const character = createDefaultState().character;
    expect(isCharacterSetupReady(character)).toBe(false);
    expect(
      isCharacterSetupReady({
        ...character,
        stats: { ...character.stats, luk: 2500 },
        weaponAttack: 600,
        masteryPercent: 95,
        critRate: 90,
        critDamage: 85,
      }),
    ).toBe(true);
    expect(
      isCharacterSetupReady({
        ...character,
        classKey: 'magician',
        jobId: 'blaze-wizard',
        stats: { ...character.stats, int: 2130 },
        magicAttack: 1441,
      }),
    ).toBe(true);
    expect(
      isCharacterSetupReady({
        ...character,
        classKey: 'magician',
        jobId: 'blaze-wizard',
        stats: { ...character.stats, int: 2130 },
        magicAttack: '',
      }),
    ).toBe(false);
  });

  it('derives character setup completion for older saves and preserves explicit flags', () => {
    const defaults = createDefaultState();
    const filledCharacter = {
      ...defaults.character,
      stats: { ...defaults.character.stats, luk: 1000 },
      weaponAttack: 600,
      masteryPercent: 95,
      critRate: 90,
      critDamage: 85,
    };
    const { setupComplete: _ignored, ...legacyFilled } = filledCharacter;
    fakeStorage({
      [V15_KEY]: JSON.stringify({
        ...defaults,
        character: legacyFilled,
      }),
    });
    expect(loadState().character.setupComplete).toBe(true);

    fakeStorage({
      [V15_KEY]: JSON.stringify({
        ...defaults,
        character: { ...legacyFilled, critRate: '' },
      }),
    });
    expect(loadState().character.setupComplete).toBe(false);

    fakeStorage({
      [V15_KEY]: JSON.stringify({
        ...defaults,
        character: { ...filledCharacter, setupComplete: false },
      }),
    });
    expect(loadState().character.setupComplete).toBe(false);
  });

  it('defaults market and percentage thresholds when loading older v15 SCS state', () => {
    const defaults = createDefaultState();
    const legacyScs = { ...defaults.scs } as Partial<typeof defaults.scs>;
    delete legacyScs.marketAttribute;
    delete legacyScs.marketAttack;
    delete legacyScs.marketPrice;
    delete legacyScs.maxPercentThreshold;
    delete legacyScs.compareAMaxPercent;
    delete legacyScs.compareBMaxPercent;
    delete legacyScs.budgetMode;
    delete legacyScs.budgetHours;
    delete legacyScs.advisorConfidence;
    delete legacyScs.advisorGoal;
    delete legacyScs.minmaxTopN;
    delete legacyScs.advisorMode;
    delete legacyScs.advisorTargetMode;
    delete legacyScs.advisorTargetMinAttribute;
    delete legacyScs.advisorTargetMinAttack;
    delete legacyScs.advisorTargetRank;
    delete legacyScs.advisorTargetMaxPercent;
    delete legacyScs.rollCheckAttribute;
    delete legacyScs.rollCheckAttack;
    fakeStorage({
      [V15_KEY]: JSON.stringify({ ...defaults, scs: legacyScs }),
    });

    const state = loadState();
    expect(state.scs.marketAttribute).toBe(17);
    expect(state.scs.marketAttack).toBe(10);
    expect(state.scs.marketPrice).toBe('');
    expect(state.scs.maxPercentThreshold).toBe(100);
    expect(state.scs.compareAMaxPercent).toBe(100);
    expect(state.scs.compareBMaxPercent).toBe(100);
    expect(state.scs.budgetMode).toBe('pp');
    expect(state.scs.budgetHours).toBe('');
    expect(state.scs.advisorConfidence).toBe(80);
    expect(state.scs.advisorGoal).toBe('finish');
    expect(state.scs.minmaxTopN).toBe(4);
    expect(state.scs.advisorMode).toBe('fixed');
    expect(state.scs.advisorTargetMode).toBe('value');
    expect(state.scs.advisorTargetMinAttribute).toBe(16);
    expect(state.scs.advisorTargetMinAttack).toBe(9);
    expect(state.scs.advisorTargetRank).toBe(1);
    expect(state.scs.advisorTargetMaxPercent).toBe(100);
    expect(state.scs.rollCheckAttribute).toBe(20);
    expect(state.scs.rollCheckAttack).toBe(9);
  });

  it('uses Hyper 1 MT/ST Reinforce, Spread Lv 2, Hyper 3 Extra Lines Lv 10, and meter counts by default', () => {
    const state = createDefaultState();
    expect(state.bonuses.hyper1MtReinforceLevel).toBe(10);
    expect(state.bonuses.hyper1StReinforceLevel).toBe(10);
    expect(state.bonuses.hyper1SpreadLevel).toBe(2);
    expect(state.bonuses.hyper3ExtraLinesLevel).toBe(10);
    expect(state.bonuses.guildFinalDamage).toBe(2);
    expect(state.bonuses.guildNormalDamage).toBe(12);
    expect(state.bonuses.guildBossDamage).toBe(2);
    expect(state.bonuses.hasSoulSplitter).toBe(true);
    expect(state.bonuses.legionWildHunterFinalDamageLevel).toBe(0);
    expect(state.bonuses.gearNormalDamage).toHaveLength(1);
    expect(state.bonuses.gearBossDamage).toHaveLength(1);
    expect(state.bonuses.gearFinalDamage).toHaveLength(1);
    expect(state.bonuses.gearNormalDamage[0].name).toBe('');
    expect(state.bonuses.gearBossDamage[0].name).toBe('');
    expect(state.bonuses.gearFinalDamage[0].name).toBe('Event item / others');
    expect(state.bonuses.gearNormalDamage[0].value).toBe(0);
    expect(state.bonuses.gearBossDamage[0].value).toBe(0);
    expect(state.bonuses.gearFinalDamage[0].value).toBe(0);
    expect(state.bonuses.skillMultipliers).toEqual([
      expect.objectContaining({
        name: 'Combat Orders',
        value: 5,
        bossOnly: false,
      }),
      expect.objectContaining({
        name: 'Holy Shield',
        value: 2,
        bossOnly: false,
      }),
      expect.objectContaining({
        name: 'Other skill / passive',
        value: 0,
        bossOnly: false,
      }),
    ]);
    expect(state.character.powerExStr).toBe('');
    expect(state.character.powerExDex).toBe('');
    expect(state.character.powerExLuk).toBe('');
    expect(state.character.powerExAttack).toBe('');
    expect(state.character.jobId).toBe('shadower');
    expect('hasEchoOfHero' in state.character).toBe(false);
    expect(state.character.hasCallOfTheWild).toBe(true);
    expect(state.character.hasEmpressPrayer).toBe(true);
    expect(state.character.setupComplete).toBe(false);
    expect(state.character.quickAddAttribute).toBe('');
    expect(state.character.quickAddWatt).toBe('');
    expect(state.scs.tier).toBe(3);
    expect(state.scs.slots).toBe(10);
    expect(state.scs.minAttribute).toBe(20);
    expect(state.scs.minAttack).toBe(10);
    expect(state.scs.rankThreshold).toBe(10);
    expect(state.scs.maxPercentThreshold).toBe(100);
    expect(state.scs.simPolicy).toBe('rank');
    expect(state.scs.compareAMaxPercent).toBe(100);
    expect(state.scs.compareBMaxPercent).toBe(100);
    expect(state.scs.marketAttribute).toBe(17);
    expect(state.scs.marketAttack).toBe(10);
    expect(state.scs.marketPrice).toBe('');
    expect(state.scs.budgetMode).toBe('pp');
    expect(state.scs.budgetHours).toBe('');
    expect(state.scs.advisorConfidence).toBe(80);
    expect(state.scs.advisorGoal).toBe('finish');
    expect(state.scs.minmaxTopN).toBe(4);
    expect(state.scs.advisorMode).toBe('fixed');
    expect(state.scs.advisorTargetMode).toBe('value');
    expect(state.scs.advisorTargetMinAttribute).toBe(16);
    expect(state.scs.advisorTargetMinAttack).toBe(9);
    expect(state.scs.advisorTargetRank).toBe(1);
    expect(state.scs.advisorTargetMaxPercent).toBe(100);
    expect(state.scs.rollCheckAttribute).toBe(20);
    expect(state.scs.rollCheckAttack).toBe(9);
    expect(state.farming.dpmMode).toBe('manual');
    expect(state.farming.manualDpm).toBe('');
    expect(state.farming.levelingCurrentLevel).toBe('');
    expect(state.farming.levelingExpPercent).toBe(0);
    expect(state.farming.levelingHours).toBe(1);
    expect(state.boss.dpmMode).toBe('manual');
    expect(state.boss.manualDpm).toBe('');
    expect(state.farming.skills.signatureCastMode).toBe('meter');
    expect(state.farming.skills.meterSignatureCasts).toBe('');
    expect(state.farming.skills.meterFmaCasts).toBe('');
    expect(state.boss.skills.signatureCastMode).toBe('meter');
    expect(state.characterInfo.ign).toBe('');
  });
});
