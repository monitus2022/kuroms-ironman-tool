import { describe, expect, it } from 'vitest';
import type { CharacterInfoCard, CharacterInfoGearItem } from './characterInfo';
import {
  auditGearItem,
  buildGearProgressionReport,
  detectGearStage,
  getGearItemPrimeValues,
  getGearStatColumns,
} from './gearProgression';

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
    job: 412,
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

describe('gear progression audit', () => {
  it('detects stage from equipped gear and recommends the next boss', () => {
    const card = cardWithGear([
      gearItem(1003112, 'Chaos Zakum Helmet', 'cap', { str: 35, luk: 35, watk: 10 }),
    ]);
    const stage = detectGearStage(card);
    expect(stage.order).toBe(3);
    expect(stage.name).toBe('Chaos Zakum');
    expect(stage.evidence.map((item) => item.itemId)).toEqual(['1003112']);
    const report = buildGearProgressionReport(card);
    expect(report.nextBoss?.name).toBe('Chaos Horntail');
  });

  it('treats CRA as one grouped stage until all required CRA pieces are present', () => {
    const partialCard = cardWithGear([
      gearItem(1003112, 'Chaos Zakum Helmet', 'cap', { str: 35, luk: 35, watk: 10 }),
      gearItem(1003800, 'Royal Assassin Hood', 'cap', { str: 40, luk: 40, watk: 20 }),
      gearItem(1042257, 'Eagle Eye Assassin Shirt', 'top', { str: 30, luk: 30, watk: 2 }),
    ]);
    const partialStage = detectGearStage(partialCard);
    expect(partialStage.kind).toBe('cra-in-progress');
    expect(partialStage.order).toBe(13);
    expect(partialStage.craMissing).toEqual([
      'CRA bottom',
      'CRA weapon',
      'Fafnir Saddle',
      'CRA Spirit',
    ]);
    const partialReport = buildGearProgressionReport(partialCard);
    expect(partialReport.recommendedBosses.map((boss) => boss.name)).toEqual([
      'Chaos Pierre',
      'Chaos Vellum',
    ]);

    const vellumFirstCard = cardWithGear([
      gearItem(1003800, 'Royal Assassin Hood', 'cap', { str: 40, luk: 40, watk: 20 }),
      gearItem(1042257, 'Eagle Eye Assassin Shirt', 'top', { str: 30, luk: 30, watk: 2 }),
      gearItem(1302275, 'Fafnir Mistilteinn', 'weapon', { str: 40, luk: 40, watk: 180 }),
    ]);
    expect(
      buildGearProgressionReport(vellumFirstCard).recommendedBosses.map(
        (boss) => boss.name,
      ),
    ).toEqual(['Chaos Pierre']);

    const completeCard = cardWithGear([
      gearItem(1003800, 'Royal Assassin Hood', 'cap', { str: 40, luk: 40, watk: 20 }),
      gearItem(1042257, 'Eagle Eye Assassin Shirt', 'top', { str: 30, luk: 30, watk: 2 }),
      gearItem(1062168, 'Trixter Assassin Pants', 'bottom', { str: 30, luk: 30, watk: 2 }),
      gearItem(1302275, 'Fafnir Mistilteinn', 'weapon', { str: 40, luk: 40, watk: 180 }),
      gearItem(1912102, 'Fafnir Saddle', 'saddle', { watk: 2 }),
      gearItem(1922101, 'Pierre Spirit', 'other', { luk: 2, watk: 2 }),
    ]);
    const completeStage = detectGearStage(completeCard);
    expect(completeStage.kind).toBe('cra-complete');
    expect(completeStage.order).toBe(13);
    const completeReport = buildGearProgressionReport(completeCard);
    expect(completeReport.nextBoss?.name).toBe('Lotus');
  });

  it('computes prime values for Chaos Zakum Helmet', () => {
    const prime = getGearItemPrimeValues('1003112', 'luk');
    expect(prime).not.toBeNull();
    expect(prime!.unfused.watk).toBe(139);
    expect(prime!.unfused.luk).toBe(167);
    expect(prime!.fusible).toBe(false);
  });

  it('uses special pendant scrolls for Dominator and Superior Engraved Gollux Pendant', () => {
    const dominator = getGearItemPrimeValues('1122150', 'luk');
    expect(dominator?.unfused.luk).toBe(347);
    expect(dominator?.unfused.dex).toBe(340);
    expect(dominator?.unfused.watk).toBe(175);
    expect(dominator?.unfused.matk).toBe(175);

    const golluxPendant = getGearItemPrimeValues('1122267', 'luk');
    expect(golluxPendant?.unfused.luk).toBe(406);
    expect(golluxPendant?.unfused.dex).toBe(399);
    expect(golluxPendant?.unfused.watk).toBe(197);
    expect(golluxPendant?.unfused.matk).toBe(197);
  });

  it('uses fixed 10-slot totals for no-hammer Evolution and Naricain accessories', () => {
    const medal = getGearItemPrimeValues('1142513', 'luk');
    expect(medal?.unfused.luk).toBe(266);
    expect(medal?.unfused.watk).toBe(162);

    const evolutionPendant = getGearItemPrimeValues('1122441', 'luk');
    expect(evolutionPendant?.unfused.luk).toBe(274);
    expect(evolutionPendant?.unfused.watk).toBe(161);

    const mark = getGearItemPrimeValues('1122440', 'luk');
    expect(mark?.unfused.luk).toBe(269);
    expect(mark?.unfused.watk).toBe(170);
  });

  it('computes fused prime for an Empress item from a Von Leon donor', () => {
    const prime = getGearItemPrimeValues('1072485', 'str');
    expect(prime?.fusible).toBe(true);
    expect(prime?.fused?.watk).toBeGreaterThan(prime?.unfused.watk ?? 0);
  });

  it('marks unrecognized gear and unknown prime gear safely', () => {
    const card = cardWithGear([
      gearItem(9999999, 'Unknown Item', 'ring', { luk: 10 }),
      gearItem(1152174, 'AbsoLab Knight Shoulder', 'shoulder', { str: 14, watk: 10 }),
    ]);
    const report = buildGearProgressionReport(card);
    expect(report.items[0].recognized).toBe(false);
    expect(report.items[1].primeUnknown).toBe(true);
  });

  it('shows only each character primary, secondary, and attack stat columns', () => {
    const thiefCard = cardWithGear([
      gearItem(1003112, 'Chaos Zakum Helmet', 'cap', {
        str: 35,
        luk: 35,
        watk: 10,
      }),
    ]);
    expect(
      getGearStatColumns(thiefCard).map((column) => [column.key, column.role]),
    ).toEqual([
      ['dex', 'secondary'],
      ['luk', 'primary'],
      ['watk', 'attack'],
    ]);
    const report = buildGearProgressionReport(thiefCard);
    expect(report.items[0].stats.map((stat) => stat.key)).toEqual([
      'dex',
      'luk',
      'watk',
    ]);

    const mageCard = { ...thiefCard, job: 222 };
    expect(
      getGearStatColumns(mageCard).map((column) => [column.key, column.role]),
    ).toEqual([
      ['int', 'primary'],
      ['luk', 'secondary'],
      ['matk', 'attack'],
    ]);
  });

  it('calculates gear percentile between absolute base minimum and prime', () => {
    const audit = auditGearItem(
      gearItem(1142513, 'Evolution Lab Master', 'medal', {
        dex: 47,
        luk: 232,
        watk: 142,
      }),
      'luk',
      'Medal',
    );
    expect(audit.percentileUnfused).toBeCloseTo(418 / 484 * 100, 5);
    expect(audit.percentileFused).toBeNull();
  });

  it('creates an audit gap from current stats to prime', () => {
    const audit = auditGearItem(
      gearItem(1003112, 'Chaos Zakum Helmet', 'cap', {
        str: 35,
        luk: 35,
        watk: 10,
        matk: 10,
      }),
      'luk',
      'Hat',
    );
    const watk = audit.stats.find((stat) => stat.key === 'watk');
    expect(watk?.primeUnfused).toBe(139);
    expect(watk?.gapUnfused).toBe(129);
  });
});
