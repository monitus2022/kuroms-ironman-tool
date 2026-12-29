import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOBS } from './data/mobs';
import { fakeStorage } from './state.testUtils';
import {
  createDefaultCharacterLookupSettings,
  createDefaultState,
  getCharacterLookupSettings,
  loadState,
} from './state';
import {
  V18_KEY,
  V17_KEY,
  V14_KEY,
  V12_KEY,
  V11_KEY,
  V10_KEY,
  V9_KEY,
  V8_KEY,
  V7_KEY,
  V6_KEY,
  V5_KEY,
  V4_KEY,
  V3_KEY,
  V2_KEY,
} from './state.testUtils';


afterEach(() => {
  vi.unstubAllGlobals();
});

describe('state migrations', () => {
  it('migrates v3 grouped damage inputs into the unified bonuses model', () => {
    const savedMobId = MOBS[2]?.id ?? 'saved-mob';
    fakeStorage({
      [V3_KEY]: JSON.stringify({
        character: {
          classKey: 'thief',
          weaponId: 'thief-dagger',
          stats: { str: 1, dex: 2, int: 0, luk: 3 },
          weaponAttack: 100,
          masteryPercent: 50,
          critRate: 95,
          critDamage: 85,
        },
        bonuses: {
          hyper2Level: 7,
          hyperStatFdLevel: 4,
          fd: [
            { id: 'fd-guild', name: 'Guild skill', value: 5 },
            { id: 'fd-event', name: 'Event item / others', value: 20 },
            { id: 'fd-custom', name: 'Pet', value: 3 },
          ],
          hyper1ReinforceLevel: 3,
          hyper3FdLevel: 8,
          jobSkills: [
            { id: 'job-combat-orders', name: 'Combat Orders', value: 5 },
            { id: 'job-holy-shield', name: 'Holy Shield', value: 2 },
            { id: 'job-custom', name: 'Dagger Mastery', value: 9 },
          ],
        },
        farming: {
          hyperStatNormalLevel: 6,
          normalDamage: [
            { id: 'normal-guild', name: 'Guild skill', value: 15 },
            { id: 'normal-custom', name: 'Ring', value: 4 },
          ],
          mobId: savedMobId,
        },
        boss: {
          hyper2BossDamageLevel: 9,
          hyperStatBossLevel: 2,
          bossDamage: [
            { id: 'boss-guild', name: 'Guild skill', value: 3 },
            { id: 'boss-custom', name: 'Hat', value: 1 },
          ],
          bossName: 'Zakum',
          bossHp: 1000,
        },
      }),
    });

    const state = loadState();

    expect(state.bonuses.hyper1MtReinforceLevel).toBe(3);
    expect(state.bonuses.hyper1StReinforceLevel).toBe(3);
    expect(state.bonuses.hyper1SpreadLevel).toBe(2);
    expect(state.bonuses.hyper2FinalDamageLevel).toBe(7);
    expect(state.bonuses.hyper2BossDamageLevel).toBe(9);
    expect(state.bonuses.hyper3ExtraLinesLevel).toBe(10);
    expect(state.bonuses.hyper3FinalDamageLevel).toBe(8);
    expect(state.bonuses.hyperStatFinalDamageLevel).toBe(4);
    expect(state.bonuses.hyperStatNormalDamageLevel).toBe(6);
    expect(state.bonuses.hyperStatBossDamageLevel).toBe(2);
    expect(state.bonuses.guildFinalDamage).toBe(5);
    expect(state.bonuses.guildNormalDamage).toBe(15);
    expect(state.bonuses.guildBossDamage).toBe(3);
    expect(state.bonuses.gearFinalDamage.map((bucket) => bucket.name)).toEqual([
      'Event item / others',
      'Pet',
    ]);
    expect(state.bonuses.gearNormalDamage.map((bucket) => bucket.name)).toEqual(['Ring']);
    expect(state.bonuses.gearBossDamage.map((bucket) => bucket.name)).toEqual(['Hat']);
    expect(
      state.bonuses.skillMultipliers.map((bucket) => bucket.name),
    ).toEqual(['Combat Orders', 'Holy Shield', 'Dagger Mastery']);
    expect(state.bonuses.skillMultipliers.map((bucket) => bucket.bossOnly)).toEqual([
      false,
      false,
      false,
    ]);
    expect('jobSkills' in state.bonuses).toBe(false);
    expect(state.farming.mobId).toBe(savedMobId);
    expect(state.boss.bossName).toBe('Zakum');
    expect(state.boss.bossHp).toBe(1000);
    expect('normalDamage' in state.farming).toBe(false);
    expect('fd' in state.bonuses).toBe(false);
  });

  it('shows the gear progression timeline by default and persists user toggle', () => {
    const defaults = createDefaultState();
    expect(defaults.characterInfo.showGearProgressionTimeline).toBe(true);
    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        characterInfo: {
          ign: 'EclairFarron',
          lookupByIgn: {},
        },
      }),
    });
    expect(loadState().characterInfo.showGearProgressionTimeline).toBe(true);

    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        characterInfo: {
          ign: 'EclairFarron',
          lookupByIgn: {},
          showGearProgressionTimeline: false,
        },
      }),
    });
    expect(loadState().characterInfo.showGearProgressionTimeline).toBe(false);
  });

  it('defaults batch SCS planner fields for older saved state', () => {
    const defaults = createDefaultState();
    const scs = { ...defaults.scs } as Partial<typeof defaults.scs>;
    delete scs.batchMinAttribute;
    delete scs.batchMinAttack;
    fakeStorage({
      [V18_KEY]: JSON.stringify({ ...defaults, scs }),
    });
    const loaded = loadState();
    expect(loaded.scs.batchMinAttribute).toBe(16);
    expect(loaded.scs.batchMinAttack).toBe(9);
    expect(loaded.scs.batchMode).toBe('rank');
    expect(loaded.scs.batchTopN).toBe(10);
  });

  it('defaults Character Lookup Ironman Watt buffs on per character', () => {
    const defaults = createDefaultState();
    const defaultLookup = createDefaultCharacterLookupSettings();
    expect(defaultLookup.hasEchoOfHero).toBe(false);
    expect(defaultLookup.hasCallOfTheWild).toBe(true);
    expect(defaultLookup.hasEmpressPrayer).toBe(true);
    expect(defaultLookup.mapleWarriorLevel).toBe(50);
    expect(defaultLookup.fusedSelections).toEqual({});

    fakeStorage({
      [V17_KEY]: JSON.stringify({
        ...defaults,
        characterInfo: { ign: 'EclairFarron' },
      }),
    });
    const migrated = loadState();
    const migratedLookup = getCharacterLookupSettings(migrated, 'EclairFarron');
    expect(migratedLookup.hasEchoOfHero).toBe(false);
    expect(migratedLookup.hasCallOfTheWild).toBe(true);
    expect(migratedLookup.hasEmpressPrayer).toBe(true);
    expect(migratedLookup.mapleWarriorLevel).toBe(50);
  });

  it('persists lookup settings and fused flags per IGN', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        characterInfo: {
          ign: 'PlayerA',
          lookupByIgn: {
            playera: {
              hasEchoOfHero: true,
              hasCallOfTheWild: false,
              hasEmpressPrayer: true,
              mapleWarriorLevel: 20,
              fusedSelections: { 'slot-item': true, ignored: 'nope' },
            },
            playerb: {
              hasEchoOfHero: false,
              hasCallOfTheWild: true,
              hasEmpressPrayer: false,
              mapleWarriorLevel: 50,
              fusedSelections: {},
            },
          },
        },
      }),
    });
    const state = loadState();
    expect(getCharacterLookupSettings(state, 'PlayerA')).toEqual({
      hasEchoOfHero: true,
      hasCallOfTheWild: false,
      hasEmpressPrayer: true,
      mapleWarriorLevel: 20,
      fusedSelections: { 'slot-item': true },
    });
    expect(getCharacterLookupSettings(state, 'PlayerB')).toMatchObject({
      hasEchoOfHero: false,
      hasCallOfTheWild: true,
      hasEmpressPrayer: false,
      mapleWarriorLevel: 50,
    });
    expect(getCharacterLookupSettings(state, 'Unknown')).toMatchObject({
      hasCallOfTheWild: true,
      hasEmpressPrayer: true,
      mapleWarriorLevel: 50,
    });
  });

  it('persists boss preset and HP scaling with safe defaults', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V18_KEY]: JSON.stringify({
        boss: {
          ...defaults.boss,
          bossPresetId: 'chaos-zakum',
          bossHpScale: 6,
          timeLimitMinutes: 25,
        },
      }),
    });
    const saved = loadState();
    expect(saved.boss.bossPresetId).toBe('chaos-zakum');
    expect(saved.boss.bossHpScale).toBe(6);
    expect(saved.boss.timeLimitMinutes).toBe(25);

    fakeStorage({
      [V18_KEY]: JSON.stringify({
        boss: {
          ...defaults.boss,
          bossPresetId: 42,
          bossHpScale: 99,
          timeLimitMinutes: 'bad',
        },
      }),
    });
    const fallback = loadState();
    expect(fallback.boss.bossPresetId).toBe('');
    expect(fallback.boss.bossHpScale).toBe(1);
    expect(fallback.boss.timeLimitMinutes).toBe(20);
  });

  it('moves the old v2 first-mob default to the second mob', () => {
    fakeStorage({
      [V2_KEY]: JSON.stringify({
        farming: { mobId: MOBS[0]?.id },
      }),
    });

    const state = loadState();
    expect(state.farming.mobId).toBe(MOBS[1]?.id);
  });

  it('migrates v4 Hyper 1 Reinforce into MT and ST Reinforce', () => {
    const defaults = createDefaultState();
    const legacyBonuses = {
      ...defaults.bonuses,
      hyper1ReinforceLevel: 4,
      guildFinalDamage: 7,
      hyper2FinalDamageLevel: 3,
      gearFinalDamage: [],
    } as Record<string, unknown>;
    delete legacyBonuses.hyper1MtReinforceLevel;
    delete legacyBonuses.hyper1StReinforceLevel;
    delete legacyBonuses.hyper1SpreadLevel;
    fakeStorage({
      [V4_KEY]: JSON.stringify({
        ...defaults,
        bonuses: legacyBonuses,
        farming: {
          ...defaults.farming,
          mobId: MOBS[0]?.id,
        },
      }),
    });

    const state = loadState();
    expect(state.bonuses.hyper1MtReinforceLevel).toBe(4);
    expect(state.bonuses.hyper1StReinforceLevel).toBe(4);
    expect(state.bonuses.hyper1SpreadLevel).toBe(2);
    expect(state.bonuses.hyper3ExtraLinesLevel).toBe(10);
    expect(state.bonuses.guildFinalDamage).toBe(7);
    expect(state.bonuses.hyper2FinalDamageLevel).toBe(3);
    expect(state.bonuses.gearFinalDamage.map((bucket) => bucket.name)).toEqual([
      'Event item / others',
    ]);
    expect(state.farming.mobId).toBe(MOBS[0]?.id);
    expect('hyper1ReinforceLevel' in state.bonuses).toBe(false);
  });

  it('migrates v5 state and defaults Hyper 3 Extra Lines to Lv 10', () => {
    const defaults = createDefaultState();
    const legacyBonuses = {
      ...defaults.bonuses,
      guildFinalDamage: 7,
      hyper2FinalDamageLevel: 3,
      hyper3ExtraLinesLevel: 4,
      gearFinalDamage: [],
    } as Record<string, unknown>;
    delete legacyBonuses.hyper3ExtraLinesLevel;
    fakeStorage({
      [V5_KEY]: JSON.stringify({
        ...defaults,
        bonuses: legacyBonuses,
        farming: {
          ...defaults.farming,
          mobId: MOBS[0]?.id,
        },
      }),
    });

    const state = loadState();
    expect(state.bonuses.guildFinalDamage).toBe(7);
    expect(state.bonuses.hyper2FinalDamageLevel).toBe(3);
    expect(state.bonuses.hyper3ExtraLinesLevel).toBe(10);
    expect(state.bonuses.gearFinalDamage.map((bucket) => bucket.name)).toEqual([
      'Event item / others',
    ]);
    expect(state.farming.mobId).toBe(MOBS[0]?.id);
  });

  it('migrates v6 state without overriding empty gear lists or selected mob', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V6_KEY]: JSON.stringify({
        ...defaults,
        bonuses: {
          ...defaults.bonuses,
          guildFinalDamage: 7,
          hyper2FinalDamageLevel: 3,
          hyper3ExtraLinesLevel: 5,
          gearFinalDamage: [],
        },
        farming: {
          ...defaults.farming,
          mobId: MOBS[0]?.id,
        },
      }),
    });

    const state = loadState();
    expect(state.bonuses.guildFinalDamage).toBe(7);
    expect(state.bonuses.hyper2FinalDamageLevel).toBe(3);
    expect(state.bonuses.hyper3ExtraLinesLevel).toBe(5);
    expect(state.bonuses.gearFinalDamage.map((bucket) => bucket.name)).toEqual([
      'Event item / others',
    ]);
    expect(state.farming.mobId).toBe(MOBS[0]?.id);
    expect(state.farming.skills.signatureCastMode).toBe('meter');
    expect(state.farming.skills.meterSignatureCasts).toBe('');
    expect(state.farming.skills.meterFmaCasts).toBe('');
    expect(state.boss.skills.signatureCastMode).toBe('meter');
  });

  it('loads v7 state with saved damage meter cast counts', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V7_KEY]: JSON.stringify({
        ...defaults,
        farming: {
          ...defaults.farming,
          skills: {
            ...defaults.farming.skills,
            signatureCastMode: 'meter',
            meterSignatureCasts: 3942,
            meterFmaCasts: 284,
          },
        },
        boss: {
          ...defaults.boss,
          skills: {
            ...defaults.boss.skills,
            signatureCastMode: 'meter',
            meterSignatureCasts: 120,
            meterFmaCasts: 40,
          },
        },
      }),
    });

    const state = loadState();
    expect(state.farming.skills.signatureCastMode).toBe('meter');
    expect(state.farming.skills.meterSignatureCasts).toBe(3942);
    expect(state.farming.skills.meterFmaCasts).toBe(284);
    expect(state.boss.skills.signatureCastMode).toBe('meter');
    expect(state.boss.skills.meterSignatureCasts).toBe(120);
    expect(state.boss.skills.meterFmaCasts).toBe(40);
  });

  it('migrates the old v7 guild Boss Damage default of 0 to 2%', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V7_KEY]: JSON.stringify({
        ...defaults,
        bonuses: {
          ...defaults.bonuses,
          guildBossDamage: 0,
          guildNormalDamage: 12,
        },
      }),
    });

    const state = loadState();
    expect(state.bonuses.guildBossDamage).toBe(2);
    expect(state.bonuses.guildNormalDamage).toBe(12);
  });

  it('preserves an explicitly saved v8 guild Boss Damage value of 0', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V8_KEY]: JSON.stringify({
        ...defaults,
        bonuses: {
          ...defaults.bonuses,
          guildBossDamage: 0,
        },
      }),
    });

    const state = loadState();
    expect(state.bonuses.guildBossDamage).toBe(0);
  });

  it('defaults Soul Splitter on and preserves an explicitly saved off value', () => {
    const defaults = createDefaultState();
    const legacyBonuses: Record<string, unknown> = { ...defaults.bonuses };
    delete legacyBonuses.hasSoulSplitter;
    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        bonuses: legacyBonuses,
      }),
    });
    expect(loadState().bonuses.hasSoulSplitter).toBe(true);

    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        bonuses: {
          ...defaults.bonuses,
          hasSoulSplitter: false,
        },
      }),
    });
    expect(loadState().bonuses.hasSoulSplitter).toBe(false);
  });

  it('preserves saved Legion bonus levels and defaults missing ones to Lv 0', () => {
    const defaults = createDefaultState();
    const legacyBonuses: Record<string, unknown> = { ...defaults.bonuses };
    delete legacyBonuses.legionWildHunterFinalDamageLevel;
    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        bonuses: legacyBonuses,
      }),
    });
    expect(loadState().bonuses.legionWildHunterFinalDamageLevel).toBe(0);

    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        bonuses: {
          ...defaults.bonuses,
          legionWildHunterFinalDamageLevel: 4,
        },
      }),
    });
    expect(loadState().bonuses.legionWildHunterFinalDamageLevel).toBe(4);
  });

  it('preserves an explicitly saved manual cast mode', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V7_KEY]: JSON.stringify({
        ...defaults,
        farming: {
          ...defaults.farming,
          skills: {
            ...defaults.farming.skills,
            signatureCastMode: 'manual',
            signature: {
              ...defaults.farming.skills.signature,
              castsPerMinute: 77.5,
            },
          },
        },
      }),
    });

    const state = loadState();
    expect(state.farming.skills.signatureCastMode).toBe('manual');
    expect(state.farming.skills.signature.castsPerMinute).toBe(77.5);
  });

  it('migrates v8 empty gear lists to one 0% example item each', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V8_KEY]: JSON.stringify({
        ...defaults,
        bonuses: {
          ...defaults.bonuses,
          gearFinalDamage: [
            { id: 'gear-event', name: 'Event item / others', value: 0 },
          ],
          gearNormalDamage: [],
          gearBossDamage: [],
        },
      }),
    });

    const state = loadState();
    expect(state.bonuses.gearNormalDamage).toEqual([
      expect.objectContaining({ name: '', value: 0 }),
    ]);
    expect(state.bonuses.gearBossDamage).toEqual([
      expect.objectContaining({ name: '', value: 0 }),
    ]);
    expect(state.bonuses.gearFinalDamage).toEqual([
      expect.objectContaining({ name: 'Event item / others', value: 0 }),
    ]);
  });

  it('migrates v9 off-hand exclusion fields to named stats', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V9_KEY]: JSON.stringify({
        ...defaults,
        character: {
          ...defaults.character,
          classKey: 'thief',
          weaponId: 'thief-dagger',
          powerExAttack: 160,
          powerExPrimary: 159,
          powerExSecondary: 149,
        },
      }),
    });

    const state = loadState();
    expect(state.character.powerExStr).toBe('');
    expect(state.character.powerExDex).toBe(149);
    expect(state.character.powerExLuk).toBe(159);
    expect(state.character.powerExAttack).toBe(160);
    expect('powerExPrimary' in state.character).toBe(false);
    expect('powerExSecondary' in state.character).toBe(false);
  });

  it('loads v10 state with default manual farming mode and empty manual DPM', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V10_KEY]: JSON.stringify({
        ...defaults,
        farming: {
          ...defaults.farming,
          dpmMode: undefined,
          manualDpm: undefined,
        },
      }),
    });

    const state = loadState();
    expect(state.farming.dpmMode).toBe('manual');
    expect(state.farming.manualDpm).toBe('');
  });

  it('loads v11 state with default manual boss mode and empty manual DPM', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V11_KEY]: JSON.stringify({
        ...defaults,
        boss: {
          ...defaults.boss,
          dpmMode: undefined,
          manualDpm: undefined,
        },
      }),
    });

    const state = loadState();
    expect(state.boss.dpmMode).toBe('manual');
    expect(state.boss.manualDpm).toBe('');
  });

  it('migrates v12 state and derives job from class and weapon', () => {
    const defaults = createDefaultState();
    const legacyCharacter = {
      ...defaults.character,
      weaponAttackMultiplier: undefined,
      powerExAttackMultiplier: undefined,
      jobId: undefined,
      hasEchoOfHero: undefined,
      hasCallOfTheWild: undefined,
      hasEmpressPrayer: undefined,
    };
    fakeStorage({
      [V12_KEY]: JSON.stringify({
        ...defaults,
        character: legacyCharacter,
      }),
    });

    const state = loadState();
    expect(state.character.jobId).toBe('shadower');
    expect('hasCallOfTheWild' in state.character).toBe(false);
    expect('hasEmpressPrayer' in state.character).toBe(false);
    expect('hasEchoOfHero' in state.character).toBe(false);
  });

  it('migrates legacy buff checkboxes and weaponAttackMultiplier to automatic job buffs', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V14_KEY]: JSON.stringify({
        ...defaults,
        character: {
          ...defaults.character,
          classKey: 'bowman',
          weaponId: 'bowman-crossbow',
          jobId: undefined,
          hasEchoOfHero: undefined,
          hasCallOfTheWild: undefined,
          hasEmpressPrayer: undefined,
          weaponAttackMultiplier: 1.1,
        },
      }),
    });

    const state = loadState();
    expect(state.character.jobId).toBe('marksman');
    expect('hasCallOfTheWild' in state.character).toBe(false);
    expect('hasEmpressPrayer' in state.character).toBe(false);
    expect('hasEchoOfHero' in state.character).toBe(false);
  });

  it('preserves a saved valid job and falls back to the class default for invalid jobs', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        character: {
          ...defaults.character,
          classKey: 'warrior',
          weaponId: 'warrior-2h-sword',
          jobId: 'paladin',
        },
      }),
    });
    expect(loadState().character.jobId).toBe('paladin');

    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        character: {
          ...defaults.character,
          classKey: 'pirateRanged',
          weaponId: 'pirate-hand-cannon',
          jobId: 'corsair',
        },
      }),
    });
    expect(loadState().character.jobId).toBe('corsair');

    fakeStorage({
      [V18_KEY]: JSON.stringify({
        ...defaults,
        character: {
          ...defaults.character,
          classKey: 'bowman',
          weaponId: 'bowman-crossbow',
          jobId: 'hero',
        },
      }),
    });
    expect(loadState().character.jobId).toBe('marksman');
  });
});
