import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOBS } from './data/mobs';
import {
  createDefaultCharacterLookupSettings,
  createDefaultState,
  getCharacterLookupSettings,
  isCharacterSetupReady,
  loadState,
} from './state';

const V18_KEY = 'kuroms-ironman-tool-state-v18';
const V17_KEY = 'kuroms-ironman-tool-state-v17';
const V16_KEY = 'kuroms-ironman-tool-state-v16';
const V15_KEY = 'kuroms-ironman-tool-state-v15';
const V14_KEY = 'kuroms-ironman-tool-state-v14';
const V12_KEY = 'kuroms-ironman-tool-state-v12';
const V11_KEY = 'kuroms-ironman-tool-state-v11';
const V10_KEY = 'kuroms-ironman-tool-state-v10';
const V9_KEY = 'kuroms-ironman-tool-state-v9';
const V8_KEY = 'kuroms-ironman-tool-state-v8';
const V7_KEY = 'kuroms-ironman-tool-state-v7';
const V6_KEY = 'kuroms-ironman-tool-state-v6';
const V5_KEY = 'kuroms-ironman-tool-state-v5';
const V4_KEY = 'kuroms-ironman-tool-state-v4';
const V3_KEY = 'kuroms-ironman-tool-state-v3';
const V2_KEY = 'kuroms-ironman-tool-state-v2';

function fakeStorage(entries: Record<string, string>): Storage {
  const store = new Map(Object.entries(entries));
  const storage: Storage = {
    getItem: (key) => store.get(key) ?? null,
    setItem: (key, value) => {
      store.set(key, value);
    },
    removeItem: (key) => {
      store.delete(key);
    },
    clear: () => {
      store.clear();
    },
    key: (index) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
  vi.stubGlobal('localStorage', storage);
  return storage;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('state storage', () => {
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

  it('loads v10 state with default calculate farming mode and empty manual DPM', () => {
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
    expect(state.farming.dpmMode).toBe('calculate');
    expect(state.farming.manualDpm).toBe('');
  });

  it('loads v11 state with default calculate boss mode and empty manual DPM', () => {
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
    expect(state.boss.dpmMode).toBe('calculate');
    expect(state.boss.manualDpm).toBe('');
  });

  it('migrates v12 state and defaults the weapon attack multiplier to 1.144', () => {
    const defaults = createDefaultState();
    const legacyCharacter = {
      ...defaults.character,
      weaponAttackMultiplier: undefined,
      powerExAttackMultiplier: undefined,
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
    expect(state.character.hasCallOfTheWild).toBe(true);
    expect(state.character.hasEmpressPrayer).toBe(true);
    expect(state.character.hasEchoOfHero).toBe(false);
  });

  it('migrates v14 weaponAttackMultiplier into buff checkboxes', () => {
    const defaults = createDefaultState();
    fakeStorage({
      [V14_KEY]: JSON.stringify({
        ...defaults,
        character: {
          ...defaults.character,
          hasEchoOfHero: undefined,
          hasCallOfTheWild: undefined,
          hasEmpressPrayer: undefined,
          weaponAttackMultiplier: 1.1,
        },
      }),
    });

    const state = loadState();
    expect(state.character.hasCallOfTheWild).toBe(true);
    expect(state.character.hasEmpressPrayer).toBe(false);
    expect(state.character.hasEchoOfHero).toBe(false);
  });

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
    expect(state.character.hasEchoOfHero).toBe(true);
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
    expect(state.character.hasEchoOfHero).toBe(false);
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
    expect(state.farming.dpmMode).toBe('calculate');
    expect(state.farming.manualDpm).toBe('');
    expect(state.farming.levelingCurrentLevel).toBe('');
    expect(state.farming.levelingExpPercent).toBe(0);
    expect(state.farming.levelingHours).toBe(1);
    expect(state.boss.dpmMode).toBe('calculate');
    expect(state.boss.manualDpm).toBe('');
    expect(state.farming.skills.signatureCastMode).toBe('meter');
    expect(state.farming.skills.meterSignatureCasts).toBe('');
    expect(state.farming.skills.meterFmaCasts).toBe('');
    expect(state.boss.skills.signatureCastMode).toBe('meter');
    expect(state.characterInfo.ign).toBe('');
  });
});
