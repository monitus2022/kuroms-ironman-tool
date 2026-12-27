import { describe, expect, it } from 'vitest';
import type { CharacterInfoCard, CharacterInfoGearItem } from './characterInfo';
import {
  buildGearComparisonRows,
  buildGearComparisonStatRows,
  gearItemKey,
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

function cardWithGear(gear: CharacterInfoGearItem[]): CharacterInfoCard {
  return {
    id: 1,
    name: 'Test',
    level: 280,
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
});

  it('places higher-quality duplicate slot items first and recognized combat items before decorations', () => {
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

  it('computes shared stat and attack totals with base + equipment and differences', () => {
    const leftCard = cardWithGear([
      gearItem(1000001, 'Left Hat', 'cap', { dex: 10, luk: 100 }),
      gearItem(900002, 'Left Weapon', 'weapon', { watk: 300 }),
    ]);
    leftCard.stats.luk = 1000;
    leftCard.stats.dex = 40;
    const rightCard = cardWithGear([
      gearItem(1000002, 'Right Hat', 'cap', { dex: 15, luk: 80 }),
      gearItem(900003, 'Right Weapon', 'weapon', { watk: 250 }),
    ]);
    rightCard.stats.luk = 900;
    rightCard.stats.dex = 50;
    const leftReport = buildGearProgressionReport(leftCard);
    const rightReport = buildGearProgressionReport(rightCard);
    const rows = buildGearComparisonStatRows(
      leftCard,
      leftReport,
      rightCard,
      rightReport,
    );
    expect(rows).toEqual([
      {
        key: 'dex',
        label: 'DEX',
        leftBase: 40,
        leftEquipment: 10,
        leftTotal: 50,
        rightBase: 50,
        rightEquipment: 15,
        rightTotal: 65,
        difference: -15,
      },
      {
        key: 'luk',
        label: 'LUK',
        leftBase: 1000,
        leftEquipment: 100,
        leftTotal: 1100,
        rightBase: 900,
        rightEquipment: 80,
        rightTotal: 980,
        difference: 120,
      },
      {
        key: 'watk',
        label: 'Watt',
        leftBase: 0,
        leftEquipment: 300,
        leftTotal: 300,
        rightBase: 0,
        rightEquipment: 250,
        rightTotal: 250,
        difference: 50,
      },
    ]);
  });
