import { describe, expect, it } from 'vitest';
import type { CharacterInfoCard, CharacterInfoGearItem } from './characterInfo';
import {
  buildGearComparisonRows,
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
        gearItem(900001, 'Shared Ring', 'ring', { luk: 20 }),
        gearItem(900002, 'Left Weapon', 'weapon', { luk: 30 }),
      ]),
    );
    const rightReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1000002, 'Right Hat', 'cap', { luk: 12 }),
        gearItem(900001, 'Shared Ring', 'ring', { luk: 20 }),
        gearItem(900003, 'Extra Ring', 'ring', { luk: 25 }),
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
    expect(rows[2].right?.item.name).toBe('Extra Ring');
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
