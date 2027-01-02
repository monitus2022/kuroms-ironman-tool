import { describe, expect, it, vi } from 'vitest';
import {
  buildEquipmentSlotLabels,
  CharacterInfoLookupError,
  fetchCharacterInfo,
  fetchCharacterInfoById,
  formatCharacterPlaytime,
  getAssumedMainStat,
  getCharacterCardDiagnostics,
  getCharacterJobLabel,
  getEmphasizedStatKeys,
  getEquipmentSlotLabel,
  getEquipmentStatColumns,
  hasEquipmentTableStats,
  type CharacterInfoCard,
} from './characterInfo';

function minimalPayload() {
  return {
    id: 30395,
    name: 'EclairFarron',
    level: 292,
    exp: 48_804_214_521_798,
    expToNext: 356_109_619_712_257,
    expRemaining: 307_305_405_190_459,
    expPercent: 13.7,
    maxLevel: 300,
    job: 422,
    gender: 1,
    fame: 54,
    rank: 444,
    guildName: 'Ironman',
    mapName: 'Free Market Entrance',
    created: '2026-12-15',
    generatedAt: '2026-12-26T07:58:49.006Z',
    stats: {
      str: 4,
      dex: 4,
      int: 4,
      luk: 1478,
      maxhp: 76534,
      maxmp: 99000,
    },
    ironman: {
      mode: 2,
      deaths: 0,
      bossesKilled: 104,
      playtimeMs: 621846128,
      startDate: '2026-12-15',
    },
    grinding: {
      avgPerDay: 11_581_593_242_935,
      etaDays: 27,
      lastFullWeekExp: 81_071_152_700_547,
    },
    history: {
      bosses: [
        {
          type: 'CHAOS_ZAKUM',
          clears: 2,
          firstClear: '2026-12-27',
          lastClear: '2026-12-28',
          bestMs: 18049,
        },
        {
          type: 'GOLLUX',
          clears: 3,
          firstClear: '2026-12-20',
          lastClear: '2026-12-25',
          bestMs: 123456,
        },
        { type: '', clears: 1, firstClear: '', lastClear: '', bestMs: null },
        { type: 'UNKNOWN', clears: 0, firstClear: '', lastClear: '', bestMs: null },
      ],
    },
    equipment: {
      gear: [
        {
          position: -11,
          itemId: 1332130,
          name: 'Raven Horn Baselard',
          slot: 'weapon',
          slotIndex: null,
          layer: 'gear',
          group: 'gear',
          cosmetic: false,
          stats: { str: 32, luk: 148, watk: 316, matk: 30 },
          upgrades: 13,
          slotsLeft: 0,
          hammers: 2,
          itemLevel: 8,
          gems: 0,
        },
      ],
      cosmetic: [],
      pet: [],
    },
  };
}

describe('Character Lookup domain', () => {
  it('fetches a card by trimmed and URL-encoded IGN and normalizes gear', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify(minimalPayload()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    const card = await fetchCharacterInfo('  Eclair Farron  ', { fetchImpl });

    expect(fetchImpl).toHaveBeenCalledWith(
      'https://playkuro.com/api/rankings/card/by-name/Eclair%20Farron',
      expect.objectContaining({
        method: 'GET',
        headers: { Accept: 'application/json' },
      }),
    );
    expect(card.name).toBe('EclairFarron');
    expect(card.level).toBe(292);
    expect(card.job).toBe(422);
    expect(card.stats.luk).toBe(1478);
    expect(card.ironman.bossesKilled).toBe(104);
    expect(card.bossHistory).toEqual([
      {
        type: 'CHAOS_ZAKUM',
        clears: 2,
        firstClear: '2026-12-27',
        lastClear: '2026-12-28',
        bestMs: 18049,
      },
      {
        type: 'GOLLUX',
        clears: 3,
        firstClear: '2026-12-20',
        lastClear: '2026-12-25',
        bestMs: 123456,
      },
    ]);
    expect(card.equipment.gear).toHaveLength(1);
    expect(card.equipment.gear[0]).toMatchObject({
      name: 'Raven Horn Baselard',
      slot: 'weapon',
      upgrades: 13,
      hammers: 2,
      stats: { luk: 148, watk: 316 },
    });
  });

  it('fetches a card by stable ranking player ID', async () => {
    const fetchImpl = vi.fn(async () =>
      new Response(JSON.stringify(minimalPayload()), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }),
    );
    const card = await fetchCharacterInfoById(25033, { fetchImpl });

    expect(fetchImpl).toHaveBeenCalledWith(
      'https://playkuro.com/api/rankings/25033/card',
      expect.objectContaining({
        method: 'GET',
        headers: { Accept: 'application/json' },
      }),
    );
    expect(card.name).toBe('EclairFarron');
    expect(card.equipment.gear).toHaveLength(1);
    await expect(
      fetchCharacterInfoById(0, { fetchImpl }),
    ).rejects.toMatchObject({ kind: 'invalid' });
  });

  it('distinguishes missing characters from network and invalid responses', async () => {
    const notFound = vi.fn(async () =>
      new Response(JSON.stringify({ msg: 'Player not found' }), {
        status: 404,
      }),
    );
    await expect(
      fetchCharacterInfo('NotARealIgn', { fetchImpl: notFound }),
    ).rejects.toMatchObject({
      kind: 'not-found',
      status: 404,
    });

    const network = vi.fn(async () => {
      throw new TypeError('Failed to fetch');
    });
    await expect(
      fetchCharacterInfo('EclairFarron', { fetchImpl: network }),
    ).rejects.toBeInstanceOf(CharacterInfoLookupError);

    const invalid = vi.fn(async () =>
      new Response(JSON.stringify({ msg: 'unexpected' }), { status: 200 }),
    );
    await expect(
      fetchCharacterInfo('EclairFarron', { fetchImpl: invalid }),
    ).rejects.toMatchObject({ kind: 'invalid' });
  });

  it('rejects empty IGNs without making a request and times out stalled lookups', async () => {
    const fetchImpl = vi.fn();
    await expect(
      fetchCharacterInfo('   ', { fetchImpl }),
    ).rejects.toMatchObject({ kind: 'empty' });
    expect(fetchImpl).not.toHaveBeenCalled();

    const stalled = vi.fn(
      (_url: string | URL | Request, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener('abort', () =>
            reject(new DOMException('Aborted', 'AbortError')),
          );
        }),
    );
    await expect(
      fetchCharacterInfo('EclairFarron', {
        fetchImpl: stalled as typeof fetch,
        timeoutMs: 5,
      }),
    ).rejects.toMatchObject({ kind: 'timeout' });
  });

  it('formats job, slot, and playtime labels', () => {
    expect(getCharacterJobLabel(422)).toBe('Shadower');
    expect(getCharacterJobLabel(999)).toBe('Job 999');
    expect(getEquipmentSlotLabel('ring', 2)).toBe('Ring #2');
    expect(getEquipmentSlotLabel('faceAcc', null)).toBe('Face Accessory');
    expect(getEquipmentSlotLabel('other', null, 'Von Bon Spirit')).toBe('Spirit');
    expect(
      getEquipmentSlotLabel('other', null, 'Arcane Symbol: Vanishing Journey'),
    ).toBe('Arcane Symbol');
    expect(formatCharacterPlaytime(621_846_128)).toBe('172h 44m');
    expect(formatCharacterPlaytime(null)).toBe('—');
  });

  it('builds consistent numbered slot labels and names Spirit and Arcane Symbol slots', () => {
    const makeItem = (
      name: string,
      slot: string,
      slotIndex: number | null = null,
    ) => ({
      position: 1,
      itemId: 1,
      name,
      slot,
      slotIndex,
      layer: 'gear',
      group: 'gear',
      cosmetic: false,
      stats: {},
      upgrades: null,
      slotsLeft: null,
      hammers: null,
      itemLevel: null,
      gems: null,
    });
    const hat1 = makeItem('Rudolph\'s Horn', 'cap');
    const hat2 = makeItem('Royal Assassin Hood', 'cap');
    const pendant1 = makeItem('Mark of Naricain', 'pendant');
    const pendant2 = makeItem('Dominator Pendant', 'pendant', 1);
    const spirit = makeItem('Von Bon Spirit', 'other');
    const symbol = makeItem('Arcane Symbol: Esfera', 'other');
    const cosmeticPet = makeItem('Luna Crystal Key', 'petEquip');
    const labels = buildEquipmentSlotLabels({
      gear: [hat1, hat2, pendant1, pendant2, spirit, symbol],
      cosmetic: [cosmeticPet],
      pet: [],
    } as CharacterInfoCard['equipment']);
    expect(labels.get(hat1)).toBe('Hat #1');
    expect(labels.get(hat2)).toBe('Hat #2');
    expect(labels.get(pendant1)).toBe('Pendant #1');
    expect(labels.get(pendant2)).toBe('Pendant #2');
    expect(labels.get(spirit)).toBe('Spirit');
    expect(labels.get(symbol)).toBe('Arcane Symbol');
    expect(labels.get(cosmeticPet)).toBe('Pet Equip');
  });

  it('numbers pet equipment slot indices first and cosmetic overflow after', () => {
    const makeItem = (
      name: string,
      slot: string,
      slotIndex: number | null = null,
    ) => ({
      position: 1,
      itemId: 1802653,
      name,
      slot,
      slotIndex,
      layer: 'pet',
      group: 'pet',
      cosmetic: false,
      stats: { watk: 10, matk: 10 },
      upgrades: 0,
      slotsLeft: 8,
      hammers: 0,
      itemLevel: 1,
      gems: 0,
    });
    const petKey1 = makeItem('Luna Crystal Key', 'petEquip', 1);
    const petKey2 = makeItem('Luna Crystal Key', 'petEquip', 2);
    const cosmeticOverflow = {
      ...makeItem('Luna Crystal Key', 'petEquip'),
      layer: 'cover',
      group: 'cosmetic',
      cosmetic: true,
    };
    const labels = buildEquipmentSlotLabels({
      gear: [],
      cosmetic: [cosmeticOverflow],
      pet: [petKey1, petKey2],
    } as CharacterInfoCard['equipment']);
    expect(labels.get(petKey1)).toBe('Pet Equip #1');
    expect(labels.get(petKey2)).toBe('Pet Equip #2');
    expect(labels.get(cosmeticOverflow)).toBe('Pet Equip #3');
  });

  it('detects unknown jobs, slots, weapons, and duplicate weapons for maintainers', () => {
    const baseCard: CharacterInfoCard = {
      id: 1,
      name: 'Test',
      level: 1,
      exp: null,
      expToNext: null,
      expRemaining: null,
      expPercent: null,
      maxLevel: 300,
      job: 422,
      fame: null,
      rank: null,
      guildName: '',
      mapName: '',
      created: '',
      generatedAt: '',
      stats: { str: 4, dex: 4, int: 4, luk: 100, maxHp: 1, maxMp: 1 },
      ironman: { mode: null, deaths: null, bossesKilled: null, playtimeMs: null, startDate: '' },
      grinding: { avgPerDay: null, etaDays: null, lastFullWeekExp: null },
      equipment: { gear: [], cosmetic: [], pet: [] },
    };
    const item = (
      itemId: number | null,
      name: string,
      slot: string,
      group = 'gear',
    ) => ({
      position: 1,
      itemId,
      name,
      slot,
      slotIndex: null,
      layer: 'gear',
      group,
      cosmetic: false,
      stats: {},
      upgrades: null,
      slotsLeft: null,
      hammers: null,
      itemLevel: null,
      gems: null,
    });
    expect(getCharacterCardDiagnostics(baseCard)).toEqual([]);
    const unknown = getCharacterCardDiagnostics({
      ...baseCard,
      job: 999999,
      equipment: {
        gear: [
          item(999999, 'New Weapon', 'weapon'),
          item(1000000, 'New Slot Item', 'futureSlot'),
        ],
        cosmetic: [],
        pet: [],
      },
    });
    expect(unknown.map((diagnostic) => diagnostic.code)).toEqual([
      'unknown-job',
      'unknown-equipment-slot',
      'unknown-weapon-type',
    ]);
    const duplicate = getCharacterCardDiagnostics({
      ...baseCard,
      equipment: {
        gear: [
          item(1332130, 'Raven Horn Baselard', 'weapon'),
          item(1332032, 'Christmas Tree', 'weapon'),
        ],
        cosmetic: [],
        pet: [],
      },
    });
    expect(duplicate.map((diagnostic) => diagnostic.code)).toEqual([
      'duplicate-weapon-slot',
    ]);
  });

  it('filters ignored table stats and orders known stats before extras', () => {
    expect(
      getEquipmentStatColumns([
        {
          position: -1,
          itemId: 1,
          name: 'Test',
          slot: 'cap',
          slotIndex: null,
          layer: 'gear',
          group: 'gear',
          cosmetic: false,
          stats: {
            str: 0,
            luk: 20,
            hp: 100,
            mp: 100,
            watk: 10,
            matk: 7,
            wdef: 99,
            acc: 50,
            avoid: 50,
            speed: 10,
            jump: 10,
            customStat: 5,
          },
          upgrades: 0,
          slotsLeft: 0,
          hammers: 0,
          itemLevel: 1,
          gems: 0,
        },
      ]),
    ).toEqual([
      { key: 'luk', label: 'LUK' },
      { key: 'watk', label: 'Watt' },
      { key: 'matk', label: 'Matt' },
      { key: 'customStat', label: 'Custom Stat' },
    ]);
    expect(hasEquipmentTableStats({ hp: 100, mp: 100 })).toBe(false);
    expect(hasEquipmentTableStats({ wdef: 10, acc: 20, speed: 5 })).toBe(false);
    expect(hasEquipmentTableStats({ luk: 1, hp: 100 })).toBe(true);
  });

  it('assumes the main stat from the highest character base stat', () => {
    expect(
      getAssumedMainStat({ str: 4, dex: 4, int: 4, luk: 1478 }),
    ).toBe('luk');
    expect(
      getAssumedMainStat({ str: 999, dex: 100, int: 4, luk: 50 }),
    ).toBe('str');
    expect(
      getAssumedMainStat({ str: 4, dex: 1200, int: 4, luk: 50 }),
    ).toBe('dex');
    expect(
      getAssumedMainStat({ str: 4, dex: 60, int: 1800, luk: 50 }),
    ).toBe('int');
    expect(
      getAssumedMainStat({ str: 0, dex: 0, int: 0, luk: 0 }),
    ).toBeNull();
    expect(
      getAssumedMainStat({ str: null, dex: null, int: null, luk: null }),
    ).toBeNull();
    expect(
      getEmphasizedStatKeys({ str: 4, dex: 4, int: 4, luk: 1478 }),
    ).toEqual(['luk', 'watk']);
    expect(
      getEmphasizedStatKeys({ str: 999, dex: 100, int: 4, luk: 50 }),
    ).toEqual(['str', 'watk']);
    expect(
      getEmphasizedStatKeys({ str: 4, dex: 1200, int: 4, luk: 50 }),
    ).toEqual(['dex', 'watk']);
    expect(
      getEmphasizedStatKeys({ str: 4, dex: 60, int: 1800, luk: 50 }),
    ).toEqual(['int', 'matk']);
    expect(
      getEmphasizedStatKeys({ str: 0, dex: 0, int: 0, luk: 0 }),
    ).toEqual([]);
  });
});
