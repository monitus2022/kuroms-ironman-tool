import { describe, expect, it } from 'vitest';
import type { CharacterInfoCard, CharacterInfoGearItem } from './characterInfo';
import {
  buildGearComparisonRows,
  gearItemKey,
  hasMatchingStatProfiles,
} from './gearComparison';
import { buildGearProgressionReport } from './gearProgression';

function gearItem(
  itemId: number,
  name: string,
  slot: string,
  stats: Record<string, number> = {},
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
    hammers: 2,
    itemLevel: 0,
    gems: 0,
  };
}

function cardWithGear(
  gear: CharacterInfoGearItem[],
  job = 422,
): CharacterInfoCard {
  return {
    id: 1,
    name: 'Test',
    level: 280,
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
    equipment: { gear, cosmetic: [], pet: [] },
  };
}

describe('gear comparison', () => {
  it('aligns gear by slot category and occurrence across two characters', () => {
    const leftReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1000001, 'Left Hat', 'cap', { luk: 10 }),
        gearItem(900001, 'Shared Ring', 'ring', { luk: 25 }),
        gearItem(900002, 'Left Weapon', 'weapon', { luk: 30 }),
      ]),
    );
    const rightReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1000002, 'Right Hat', 'cap', { luk: 12 }),
        gearItem(900001, 'Shared Ring', 'ring', { luk: 25 }),
        gearItem(900001, 'Shared Ring', 'ring', { luk: 25 }),
        gearItem(900004, 'Right Belt', 'belt', { luk: 15 }),
      ]),
    );

    const rows = buildGearComparisonRows(
      { report: leftReport, fusedSelections: {} },
      { report: rightReport, fusedSelections: {} },
    );
    expect(rows.map((row) => row.slotLabel)).toEqual([
      'Hat',
      'Ring #1',
      'Ring #2',
      'Weapon',
      'Belt',
    ]);
    expect(rows[0]).toMatchObject({ sameItem: false });
    expect(rows[0].left?.item.name).toBe('Left Hat');
    expect(rows[0].right?.item.name).toBe('Right Hat');
    expect(rows[1]).toMatchObject({ sameItem: true });
    expect(rows[1].left?.item.name).toBe('Shared Ring');
    expect(rows[1].right?.item.name).toBe('Shared Ring');
    expect(rows[2].left).toBeNull();
    expect(rows[2].right?.item.name).toBe('Shared Ring');
    expect(rows[3].left?.item.name).toBe('Left Weapon');
    expect(rows[3].right).toBeNull();
    expect(rows[4].left).toBeNull();
    expect(rows[4].right?.item.name).toBe('Right Belt');
  });

  it('uses each side auto-fused default and explicit fused override', () => {
    const card = cardWithGear([
      gearItem(1332130, 'Raven Horn Baselard', 'weapon', {
        dex: 44,
        luk: 148,
        watk: 316,
      }),
    ]);
    const report = buildGearProgressionReport(card);
    const item = report.items[0];
    const key = gearItemKey(item);
    expect(item.autoFused).toBe(true);

    const autoRows = buildGearComparisonRows(
      { report, fusedSelections: {} },
      { report, fusedSelections: {} },
    );
    expect(autoRows[0].left?.selectedFused).toBe(true);
    expect(autoRows[0].right?.selectedFused).toBe(true);
    expect(autoRows[0].sameItem).toBe(true);

    const overrideRows = buildGearComparisonRows(
      { report, fusedSelections: { [key]: false } },
      { report, fusedSelections: {} },
    );
    expect(overrideRows[0].left?.selectedFused).toBe(false);
    expect(overrideRows[0].right?.selectedFused).toBe(true);
  });

  it('places combat weapons before decorative unknown weapons', () => {
    const leftReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(999999, 'Decorative Weapon', 'weapon', { watk: 0 }),
        gearItem(1332130, 'Raven Horn Baselard', 'weapon', { watk: 316 }),
      ]),
    );
    const rightReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1332130, 'Raven Horn Baselard', 'weapon', { watk: 316 }),
      ]),
    );
    const rows = buildGearComparisonRows(
      { report: leftReport, fusedSelections: {} },
      { report: rightReport, fusedSelections: {} },
    );
    expect(rows.map((row) => row.slotLabel)).toEqual(['Weapon #1', 'Weapon #2']);
    expect(rows[0].left?.item.name).toBe('Raven Horn Baselard');
    expect(rows[0].right?.item.name).toBe('Raven Horn Baselard');
    expect(rows[0].sameItem).toBe(true);
    expect(rows[1].left?.item.name).toBe('Decorative Weapon');
    expect(rows[1].right).toBeNull();
  });

  it('pairs common non-weapon items together even when quality order differs', () => {
    const leftReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1112664, "Guardian's Eternal Ring", 'ring', { watk: 200 }),
        gearItem(1113075, 'Superior Gollux Ring', 'ring', { watk: 100 }),
      ]),
    );
    const rightReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1112613, "Crusader's Zeal Ring", 'ring', { watk: 220 }),
        gearItem(1113075, 'Superior Gollux Ring', 'ring', { watk: 100 }),
      ]),
    );
    const rows = buildGearComparisonRows(
      { report: leftReport, fusedSelections: {} },
      { report: rightReport, fusedSelections: {} },
    );
    expect(rows.map((row) => row.slotLabel)).toEqual(['Ring #1', 'Ring #2']);
    expect(rows[0].sameItem).toBe(true);
    expect(rows[0].left?.item.name).toBe('Superior Gollux Ring');
    expect(rows[0].right?.item.name).toBe('Superior Gollux Ring');
    expect(rows[1].sameItem).toBe(false);
    expect(rows[1].left?.item.name).toBe("Guardian's Eternal Ring");
    expect(rows[1].right?.item.name).toBe("Crusader's Zeal Ring");
  });

  it('computes per-gear current stat differences for Player 1 minus Player 2', () => {
    const leftReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1332130, 'Raven Horn Baselard', 'weapon', {
          dex: 44,
          luk: 148,
          watk: 316,
        }),
      ]),
    );
    const rightReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1332130, 'Raven Horn Baselard', 'weapon', {
          dex: 50,
          luk: 140,
          watk: 300,
        }),
      ]),
    );
    const rows = buildGearComparisonRows(
      { report: leftReport, fusedSelections: {} },
      { report: rightReport, fusedSelections: {} },
    );
    expect(rows[0].statDiffs).toEqual([
      { key: 'dex', label: 'DEX', left: 44, right: 50, difference: -6 },
      { key: 'luk', label: 'LUK', left: 148, right: 140, difference: 8 },
      { key: 'watk', label: 'Watt', left: 316, right: 300, difference: 16 },
    ]);
  });

  it('includes Luna Crystal Key pet equipment rows in gear comparison', () => {
    const makeCard = (stats: Record<string, number>) => {
      const card = cardWithGear([]);
      card.equipment.pet = [
        {
          ...gearItem(1802653, 'Luna Crystal Key', 'petEquip', stats),
          position: -14,
          slotIndex: 1,
          layer: 'pet',
          group: 'pet',
          upgrades: 8,
          slotsLeft: 0,
          hammers: 0,
          itemLevel: 1,
        },
      ];
      return card;
    };
    const leftReport = buildGearProgressionReport(
      makeCard({ str: 29, dex: 31, int: 28, luk: 20, watk: 40, matk: 35 }),
    );
    const rightReport = buildGearProgressionReport(
      makeCard({ str: 48, dex: 48, int: 48, luk: 48, watk: 58, matk: 58 }),
    );
    const rows = buildGearComparisonRows(
      { report: leftReport, fusedSelections: {} },
      { report: rightReport, fusedSelections: {} },
    );
    expect(rows.map((row) => row.slotLabel)).toEqual(['Pet Equip']);
    expect(rows[0].sameItem).toBe(true);
    expect(rows[0].left?.item.name).toBe('Luna Crystal Key');
    expect(rows[0].left?.percentile).toBeCloseTo((81 / 144) * 100, 5);
    expect(rows[0].left?.netGain).toBe(63);
    expect(rows[0].right?.percentile).toBe(100);
    expect(rows[0].right?.netGain).toBe(0);
    expect(rows[0].statDiffs).toEqual([
      { key: 'dex', label: 'DEX', left: 31, right: 48, difference: -17 },
      { key: 'luk', label: 'LUK', left: 20, right: 48, difference: -28 },
      { key: 'watk', label: 'Watt', left: 40, right: 58, difference: -18 },
    ]);
  });

  it('skips stat differences when item slots cannot be compared', () => {
    const leftReport = buildGearProgressionReport(
      cardWithGear([gearItem(1332130, 'Raven Horn Baselard', 'weapon', { watk: 316 })]),
    );
    const rightReport = buildGearProgressionReport(cardWithGear([]));
    const rows = buildGearComparisonRows(
      { report: leftReport, fusedSelections: {} },
      { report: rightReport, fusedSelections: {} },
    );
    expect(rows[0].statDiffs).toEqual([]);
  });

  it('hides per-gear stat advantages when the two characters have different stat profiles', () => {
    const leftReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1332130, 'Raven Horn Baselard', 'weapon', {
          dex: 44,
          luk: 148,
          watk: 316,
        }),
      ]),
    );
    const rightReport = buildGearProgressionReport(
      cardWithGear(
        [
          gearItem(1332130, 'Raven Horn Baselard', 'weapon', {
            str: 44,
            dex: 148,
            watk: 300,
          }),
        ],
        112,
      ),
    );
    expect(hasMatchingStatProfiles(leftReport, rightReport)).toBe(false);
    const rows = buildGearComparisonRows(
      { report: leftReport, fusedSelections: {} },
      { report: rightReport, fusedSelections: {} },
    );
    expect(rows[0].left?.stats.map((stat) => stat.key)).toEqual([
      'dex',
      'luk',
      'watk',
    ]);
    expect(rows[0].right?.stats.map((stat) => stat.key)).toEqual([
      'str',
      'dex',
      'watk',
    ]);
    expect(rows[0].statDiffs).toEqual([]);
  });
});
