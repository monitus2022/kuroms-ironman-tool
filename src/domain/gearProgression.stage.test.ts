import { describe, expect, it } from 'vitest';
import {
  buildGearProgressionReport,
  detectGearStage,
  getGearItemName,
} from './gearProgression';
import { cardWithGear, gearItem } from './gearProgression.testUtils';

describe('gear progression stage and timeline', () => {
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

  it('skips Pink Bean as a progression stage because it drops no boss equipment', () => {
    const card = cardWithGear([
      gearItem(1202237, 'Beodog Figurine', 'totem', { str: 20, watk: 7 }),
    ]);
    const stage = detectGearStage(card);
    expect(stage.order).toBe(1);
    expect(stage.name).toBe('Castellan Toad');
    const report = buildGearProgressionReport(card);
    expect(report.nextBoss?.name).toBe('Chaos Zakum');
  });

  it('ignores non-boss equipment when detecting progression stage', () => {
    const nonBossOnly = cardWithGear([
      gearItem(1202281, "Lireni's Wish", 'totem', { luk: 67, watk: 61 }),
      gearItem(1122440, 'Mark of Naricain', 'pendant', { luk: 240, watk: 147 }),
    ]);
    expect(detectGearStage(nonBossOnly).order).toBe(0);
    expect(detectGearStage(nonBossOnly).name).toBe('Blackgate gear');

    const cygnusWithNonBoss = cardWithGear([
      gearItem(1112597, 'Cygnus Kohinoor Ring', 'ring', { luk: 50, watk: 50 }),
      gearItem(1202281, "Lireni's Wish", 'totem', { luk: 67, watk: 61 }),
      gearItem(1122440, 'Mark of Naricain', 'pendant', { luk: 240, watk: 147 }),
      gearItem(1182087, 'Crystal Ventus Badge', 'badge', { luk: 53, watk: 57 }),
    ]);
    const stage = detectGearStage(cygnusWithNonBoss);
    expect(stage.order).toBe(6);
    expect(stage.name).toBe('Cygnus');
    expect(stage.evidence.map((item) => item.itemId)).toEqual(['1112597']);
    const report = buildGearProgressionReport(cygnusWithNonBoss);
    expect(report.nextBoss?.name).toBe('Arkarium');
  });

  it('lists non-boss progression items on timeline stages and matches equipped gear', () => {
    const report = buildGearProgressionReport(
      cardWithGear([
        gearItem(1003112, 'Chaos Zakum Helmet', 'cap', {
          str: 35,
          luk: 35,
          watk: 10,
        }),
        gearItem(1182175, 'Golden Flower Badge', 'badge', { str: 5 }),
        gearItem(1162025, 'Pink Holy Cup', 'pocket', { str: 5, watk: 5 }),
        gearItem(1352973, 'Ereve Brilliance', 'emblem', { str: 10 }),
        gearItem(1142123, 'Do or Die', 'medal', { str: 25 }),
      ]),
    );

    const blackgate = report.timeline.find(
      (node) => node.id === 'blackgate-gear',
    );
    expect(
      blackgate?.nonBossItems?.map((item) => [item.name, item.equipped]),
    ).toEqual([
      ['Golden Flower Badge', true],
      ['Lion Castle Emblem', false],
      ['Pink Holy Cup', true],
    ]);
    expect(
      blackgate?.nonBossItems?.find((item) => item.itemId === '1162025'),
    ).toMatchObject({
      name: 'Pink Holy Cup',
      timingLabel: 'Blackgate gear',
      obtainedBy: 'Exchanging ETCs via NPC at Temple of Time',
    });

    const horntail = report.timeline.find(
      (node) => node.id === 'chaos-horntail',
    );
    expect(horntail?.nonBossItems?.map((item) => item.name)).toEqual([
      'Neinheartroid (M)',
      'Neinheart Heart',
    ]);
    expect(horntail?.nonBossItems?.every((item) => !item.equipped)).toBe(true);

    const vonLeon = report.timeline.find((node) => node.id === 'von-leon');
    expect(vonLeon?.nonBossItems?.map((item) => item.name)).toEqual([
      'Ereve Brilliance',
      'Henesys Emblem',
    ]);
    expect(
      report.timeline
        .find((node) => node.id === 'gollux')
        ?.nonBossItems?.map((item) => item.name),
    ).toEqual([
      'Crystal Ventus Badge',
      'Evolution Pendant',
      'Evolution Lab Master',
      'Royal Black Metal Shoulder',
    ]);
    expect(
      vonLeon?.nonBossItems?.find((item) => item.itemId === '1352973')
        ?.equipped,
    ).toBe(true);
    expect(
      vonLeon?.nonBossItems?.find((item) => item.itemId === '1190950')
        ?.equipped,
    ).toBe(false);

    expect(
      report.timeline
        .find((node) => node.id === 'chaos-root-abyss')
        ?.nonBossItems?.map((item) => item.name),
    ).toEqual(['Root Abyss Master']);
    expect(
      report.timeline
        .find((node) => node.id === 'lotus')
        ?.nonBossItems?.map((item) => item.name),
    ).toEqual(['Total Control', 'Annihilation Weapon Lotusroid']);
    expect(
      report.timeline.find((node) => node.id === 'damien')?.nonBossItems,
    ).toBeUndefined();
  });

  it('maps boss clear history as supporting confirmation without changing gear stage', () => {
    const baseCard = cardWithGear([
      gearItem(1003112, 'Chaos Zakum Helmet', 'cap', {
        str: 35,
        luk: 35,
        watk: 10,
      }),
    ]);
    const report = buildGearProgressionReport({
      ...baseCard,
      bossHistory: [
        {
          type: 'CHAOS_ZAKUM',
          clears: 2,
          firstClear: '2026-12-27',
          lastClear: '2026-12-28',
          bestMs: 18049,
        },
        {
          type: 'CHAOS_HORNTAIL',
          clears: 3,
          firstClear: '2026-12-27',
          lastClear: '2026-12-29',
          bestMs: 45062,
        },
        {
          type: 'CHAOS_CRIMSON_QUEEN',
          clears: 1,
          firstClear: '2026-12-21',
          lastClear: '2026-12-21',
          bestMs: 446466,
        },
        {
          type: 'GOLLUX',
          clears: 4,
          firstClear: '2026-12-20',
          lastClear: '2026-12-26',
          bestMs: 987654,
        },
        {
          type: 'CWKPQ',
          clears: 15,
          firstClear: '2026-12-19',
          lastClear: '2027-01-01',
          bestMs: 251054,
        },
        {
          type: 'FUTURE_UNKNOWN_BOSS',
          clears: 5,
          firstClear: '2027-01-01',
          lastClear: '2027-01-01',
          bestMs: null,
        },
      ],
    });
    expect(report.stage.order).toBe(3);
    expect(report.nextBoss?.name).toBe('Chaos Horntail');
    expect(report.nextBoss?.clear).toMatchObject({
      bossId: 'chaos-horntail',
      bossName: 'Chaos Horntail',
      clears: 3,
      firstClear: '2026-12-27',
      lastClear: '2026-12-29',
      bestMs: 45062,
    });
    expect(
      report.timeline.find((node) => node.id === 'chaos-horntail')?.bossClears,
    ).toMatchObject([
      {
        bossId: 'chaos-horntail',
        clears: 3,
      },
    ]);
    expect(
      report.timeline
        .find((node) => node.id === 'chaos-root-abyss')
        ?.bossClears?.map((clear) => clear.bossId),
    ).toEqual(['crimson-queen']);
    expect(
      report.timeline.find((node) => node.id === 'gollux')?.bossClears?.[0]
        ?.clears,
    ).toBe(4);
    expect(
      report.timeline.some((node) =>
        node.bossClears?.some((clear) => clear.apiType === 'FUTURE_UNKNOWN_BOSS'),
      ),
    ).toBe(false);
  });

  it('implies Gollux clear when Magnus is cleared and Gollux history is absent', () => {
    const baseCard = cardWithGear([]);
    const report = buildGearProgressionReport({
      ...baseCard,
      bossHistory: [
        {
          type: 'MAGNUS_HARD',
          clears: 2,
          firstClear: '2026-12-19',
          lastClear: '2026-12-26',
          bestMs: 429228,
        },
      ],
    });
    expect(
      report.timeline.find((node) => node.id === 'gollux')?.bossClears,
    ).toMatchObject([
      {
        bossId: 'gollux',
        derived: true,
      },
    ]);
  });

  it('names crafting materials in boss key-drop tooltips', () => {
    const report = buildGearProgressionReport(cardWithGear([]));
    expect(getGearItemName('4001843')).toBe('Extraordinary Energy Core (Grade S)');
    expect(getGearItemName('4001869')).toBe('Twisted Stigma Spirit Stone');
    expect(getGearItemName('4033767')).toBe('Piece of Destruction');
    expect(
      report.timeline.find((node) => node.id === 'lotus')?.keyDrops,
    ).toEqual(['Berserked', 'Extraordinary Energy Core (Grade S)']);
    expect(
      report.timeline.find((node) => node.id === 'damien')?.keyDrops,
    ).toEqual([
      'Magic Eyepatch',
      'AbsoLab Knight Shoulder',
      'AbsoLab Mage Shoulder',
      'AbsoLab Archer Shoulder',
      'AbsoLab Thief Shoulder',
      'AbsoLab Pirate Shoulder',
      'Twisted Stigma Spirit Stone',
    ]);
  });

  it('splits Absolab checklist items between Lotus and Damien stages', () => {
    const lotusReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1102775, 'AbsoLab Knight Cape', 'cape', { str: 20 }),
        gearItem(1073030, 'AbsoLab Knight Shoes', 'shoes', { str: 20 }),
        gearItem(1082636, 'AbsoLab Knight Gloves', 'glove', { str: 20 }),
      ]),
    );
    expect(lotusReport.stage).toMatchObject({ order: 14, name: 'Lotus' });
    expect(lotusReport.stage.evidence.map((entry) => entry.itemId)).toEqual([
      '1102775',
      '1073030',
      '1082636',
    ]);
    expect(lotusReport.nextBoss?.name).toBe('Damien');
    expect(
      lotusReport.timeline.find((node) => node.id === 'lotus'),
    ).toMatchObject({ status: 'current', upcoming: true });
    expect(
      lotusReport.timeline.find((node) => node.id === 'damien'),
    ).toMatchObject({ status: 'next', upcoming: true });

    const damienReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1004422, 'AbsoLab Knight Helm', 'cap', { str: 20 }),
        gearItem(1042900, 'AbsoLab Knight Suit', 'top', { str: 20 }),
        gearItem(1302333, 'AbsoLab Saber', 'weapon', { str: 20 }),
        gearItem(1152174, 'AbsoLab Knight Shoulder', 'shoulder', { str: 20 }),
      ]),
    );
    expect(damienReport.stage).toMatchObject({ order: 15, name: 'Damien' });
    expect(damienReport.stage.evidence.map((entry) => entry.itemId)).toEqual([
      '1004422',
      '1042900',
      '1302333',
      '1152174',
    ]);
    expect(damienReport.nextBoss).toBeNull();
    expect(
      damienReport.timeline.find((node) => node.id === 'lotus'),
    ).toMatchObject({ status: 'completed', upcoming: true });
    expect(
      damienReport.timeline.find((node) => node.id === 'damien'),
    ).toMatchObject({ status: 'current', upcoming: true });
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

    expect(partialReport.timeline.map((node) => node.id)).toEqual([
      'blackgate-gear',
      'castellan-toad',
      'chaos-zakum',
      'chaos-horntail',
      'von-leon',
      'cygnus',
      'arkarium',
      'gollux',
      'magnus',
      'chaos-root-abyss',
      'lotus',
      'damien',
    ]);
    const partialCra = partialReport.timeline.find(
      (node) => node.id === 'chaos-root-abyss',
    );
    expect(partialCra?.kind).toBe('group');
    expect(partialCra?.status).toBe('current');
    expect(partialCra?.bosses).toEqual([
      'Crimson Queen',
      'Von Bon',
      'Chaos Pierre',
      'Chaos Vellum',
    ]);
    expect(partialCra?.pieces).toHaveLength(6);
    expect(partialCra?.pieces?.filter((piece) => piece.equipped)).toEqual([
      { label: 'CRA hat', equipped: true },
      { label: 'CRA top', equipped: true },
    ]);
    expect(partialCra?.nextBosses).toEqual(['Chaos Pierre', 'Chaos Vellum']);
    expect(
      partialReport.timeline.find((node) => node.id === 'chaos-zakum')?.status,
    ).toBe('completed');
    expect(
      partialReport.timeline.find((node) => node.id === 'lotus')?.status,
    ).toBe('future');

    const completeCra = completeReport.timeline.find(
      (node) => node.id === 'chaos-root-abyss',
    );
    expect(completeCra?.status).toBe('current');
    expect(completeCra?.pieces?.every((piece) => piece.equipped)).toBe(true);
    expect(completeCra?.nextBosses).toBeUndefined();
    expect(
      completeReport.timeline.find((node) => node.id === 'lotus'),
    ).toMatchObject({ status: 'next', upcoming: true });
    expect(
      completeReport.timeline.find((node) => node.id === 'damien'),
    ).toMatchObject({ status: 'future', upcoming: true });

    const zakumStageReport = buildGearProgressionReport(
      cardWithGear([
        gearItem(1003112, 'Chaos Zakum Helmet', 'cap', {
          str: 35,
          luk: 35,
          watk: 10,
        }),
      ]),
    );
    expect(
      zakumStageReport.timeline.find((node) => node.id === 'chaos-zakum')
        ?.status,
    ).toBe('current');
    expect(
      zakumStageReport.timeline.find((node) => node.id === 'chaos-horntail')
        ?.status,
    ).toBe('next');
    expect(
      zakumStageReport.timeline.find((node) => node.id === 'chaos-root-abyss')
        ?.status,
    ).toBe('future');
    expect(
      zakumStageReport.timeline.find((node) => node.id === 'pink-bean'),
    ).toBeUndefined();
  });
});
