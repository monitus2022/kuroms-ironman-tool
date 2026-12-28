import { describe, expect, it } from 'vitest';
import type { CharacterInfoCard, CharacterInfoGearItem } from './characterInfo';
import {
  auditGearItem,
  buildGearProgressionReport,
  detectGearStage,
  getGearItemName,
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
    ]);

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

    expect(
      report.nonBossLevelMilestones.map((item) => [
        item.name,
        item.timingLabel,
        item.equipped,
      ]),
    ).toEqual([
      ['Do or Die', 'Lv 250', true],
      ['Go West', 'Lv 270', false],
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

  it('auto-selects fused only when current attack exceeds the unfused prime attack', () => {
    const prime = getGearItemPrimeValues('1332130', 'luk');
    expect(prime?.fusible).toBe(true);
    const attack = prime?.unfused.watk ?? 0;
    expect(attack).toBeGreaterThan(0);

    const reportFor = (stats: Record<string, number>) =>
      buildGearProgressionReport(
        cardWithGear([gearItem(1332130, 'Raven Horn Baselard', 'weapon', stats)]),
      );

    expect(
      reportFor({ dex: 1, luk: 1, watk: attack + 1 }).items[0].autoFused,
    ).toBe(true);
    expect(
      reportFor({ dex: 1, luk: 1, watk: attack }).items[0].autoFused,
    ).toBe(false);
    expect(
      reportFor({
        dex: (prime?.unfused.dex ?? 0) + 100,
        luk: (prime?.unfused.luk ?? 0) + 100,
        watk: attack - 1,
      }).items[0].autoFused,
    ).toBe(false);
  });

  it('treats Ruin Force Shield as a fixed non-upgradeable Demon Slayer shield', () => {
    const prime = getGearItemPrimeValues('1099015', 'luk');
    expect(prime?.fusible).toBe(false);
    expect(prime?.unfused).toEqual({
      str: 160,
      dex: 160,
      int: 160,
      luk: 160,
      watk: 160,
      matk: 160,
    });
    const scrollBreakdown = prime?.breakdowns.unfused.watk;
    expect(
      scrollBreakdown?.components.find((component) => component.key === 'scrolling'),
    ).toMatchObject({ value: 0, detail: 'No upgrade slots' });

    const audit = auditGearItem(
      gearItem(1099015, 'Ruin Force Shield', 'shield', {
        str: 160,
        dex: 160,
        int: 160,
        luk: 160,
        watk: 160,
        matk: 160,
      }),
      'luk',
      'Shield',
    );
    expect(audit.recognized).toBe(true);
    expect(audit.primeUnknown).toBe(false);
    expect(audit.rangeGainUnfused).toBeNull();
    expect(audit.rawGapUnfused).toBe(0);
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

  it('uses Athena Pierce scrolls for Von Leon/Empress weapons, kataras, and Empress shields', () => {
    const empressWeapon = getGearItemPrimeValues('1302152', 'str');
    expect(empressWeapon?.unfused.str).toBe(137);
    expect(empressWeapon?.unfused.dex).toBe(54);
    expect(empressWeapon?.unfused.watk).toBe(276);

    const vonLeonKatara = getGearItemPrimeValues('1342035', 'luk');
    expect(vonLeonKatara?.unfused.luk).toBe(112);
    expect(vonLeonKatara?.unfused.dex).toBe(107);
    expect(vonLeonKatara?.unfused.watk).toBe(187);

    const empressKatara = getGearItemPrimeValues('1342036', 'luk');
    expect(empressKatara?.unfused.luk).toBe(131);
    expect(empressKatara?.unfused.dex).toBe(126);
    expect(empressKatara?.unfused.watk).toBe(214);

    const physicalShield = getGearItemPrimeValues('1092088', 'luk');
    expect(physicalShield?.unfused.dex).toBe(160);
    expect(physicalShield?.unfused.luk).toBe(165);
    expect(physicalShield?.unfused.watk).toBe(169);

    const mageShield = getGearItemPrimeValues('1092089', 'int');
    expect(mageShield?.unfused.int).toBe(165);
    expect(mageShield?.unfused.luk).toBe(160);
    expect(mageShield?.unfused.matk).toBe(158);
  });

  it('uses static special scrolls for earrings, gloves, and Fafnir/AbsoLab weapons', () => {
    const golluxEarrings = getGearItemPrimeValues('1032223', 'luk');
    expect(golluxEarrings?.unfused.luk).toBe(232);
    expect(golluxEarrings?.unfused.dex).toBe(225);
    expect(golluxEarrings?.unfused.watk).toBe(152);

    const ifiaEarrings = getGearItemPrimeValues('1032227', 'luk');
    expect(ifiaEarrings?.unfused.luk).toBe(56);
    expect(ifiaEarrings?.unfused.dex).toBe(56);
    expect(ifiaEarrings?.unfused.watk).toBe(51);

    const absolabGloves = getGearItemPrimeValues('1082636', 'str');
    expect(absolabGloves?.unfused.str).toBe(237);
    expect(absolabGloves?.unfused.dex).toBe(225);
    expect(absolabGloves?.unfused.watk).toBe(156);

    const fafnirWeapon = getGearItemPrimeValues('1342082', 'luk');
    expect(fafnirWeapon?.unfused.luk).toBe(414);
    expect(fafnirWeapon?.unfused.dex).toBe(402);
    expect(fafnirWeapon?.unfused.watk).toBe(340);

    const absolabWeapon = getGearItemPrimeValues('1302333', 'str');
    expect(absolabWeapon?.unfused.str).toBe(435);
    expect(absolabWeapon?.unfused.dex).toBe(423);
    expect(absolabWeapon?.unfused.watk).toBe(432);
  });

  it('includes Maker crafting gems and Production Stimulator in crafted gear prime', () => {
    const tyrantBoots = getGearItemPrimeValues('1072746', 'luk');
    expect(tyrantBoots?.unfused.watk).toBe(247);
    expect(tyrantBoots?.unfused.luk).toBe(430);
    expect(
      tyrantBoots?.breakdowns.unfused.watk?.components.find(
        (component) => component.key === 'crafting',
      ),
    ).toEqual({
      key: 'crafting',
      label: 'Maker crafting',
      value: 5,
      detail: 'Advanced Black Crystal +3 + Production Stimulator +2',
    });
    expect(
      tyrantBoots?.breakdowns.unfused.luk?.components.find(
        (component) => component.key === 'crafting',
      ),
    ).toEqual({
      key: 'crafting',
      label: 'Maker crafting',
      value: 12,
      detail:
        'Advanced Dark Crystal +5 + Advanced Luk Crystal +5 + Production Stimulator +2',
    });

    const empressWeapon = getGearItemPrimeValues('1302152', 'str');
    expect(
      empressWeapon?.breakdowns.unfused.str?.components.find(
        (component) => component.key === 'crafting',
      ),
    ).toEqual({
      key: 'crafting',
      label: 'Maker crafting',
      value: 7,
      detail: 'Advanced Power Crystal +5 + Production Stimulator +2',
    });
    expect(
      empressWeapon?.breakdowns.unfused.watk?.components.find(
        (component) => component.key === 'crafting',
      ),
    ).toEqual({
      key: 'crafting',
      label: 'Maker crafting',
      value: 8,
      detail:
        'Advanced Diamond +3 + Advanced Black Crystal +3 + Production Stimulator +2',
    });
    expect(
      empressWeapon?.breakdowns.unfused.watk?.components.find(
        (component) => component.key === 'crafting',
      )?.detail,
    ).not.toContain('Dark Crystal');

    const droppedBelt = getGearItemPrimeValues('1132177', 'luk');
    expect(
      droppedBelt?.breakdowns.unfused.watk?.components.find(
        (component) => component.key === 'crafting',
      ),
    ).toMatchObject({ value: 0, detail: 'Not a Maker-crafted item' });
  });

  it('gives Fafnir Saddle and CRA Spirits Superior absorption duplicates', () => {
    const saddle = getGearItemPrimeValues('1912102', 'luk');
    expect(saddle?.unfused.luk).toBe(278);
    expect(saddle?.unfused.dex).toBe(71);
    expect(saddle?.unfused.watk).toBe(174);
    expect(
      saddle?.breakdowns.unfused.luk?.components.find(
        (component) => component.key === 'absorption',
      ),
    ).toMatchObject({ value: 12, detail: '4 absorbs × +3 max' });

    for (const spiritId of ['1922100', '1922101', '1922102', '1922103']) {
      const spirit = getGearItemPrimeValues(spiritId, 'luk');
      expect(
        spirit?.breakdowns.unfused.luk?.components.find(
          (component) => component.key === 'absorption',
        ),
      ).toMatchObject({ value: 12, detail: '4 absorbs × +3 max' });
    }
  });

  it('uses the character main stat for CRA Spirit prime scrolling', () => {
    const vonBon = getGearItemPrimeValues('1922102', 'luk');
    expect(vonBon?.unfused.luk).toBe(275);
    expect(vonBon?.unfused.dex).toBe(68);
    expect(vonBon?.unfused.watk).toBe(174);

    const lukBreakdown = vonBon?.breakdowns.unfused.luk;
    expect(lukBreakdown?.total).toBe(275);
    expect(
      lukBreakdown?.components.find((component) => component.key === 'scrolling'),
    ).toMatchObject({
      value: 200,
      detail:
        '10 slots (8+2) × +20 — Superior Chaos Scroll (chosen main stat +20 max per slot)',
    });
    expect(
      lukBreakdown?.components.find((component) => component.key === 'absorption'),
    ).toMatchObject({ value: 12, detail: '4 absorbs × +3 max' });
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

  it('weights Gear % by max-range weights when provided', () => {
    const columns = getGearStatColumns(cardWithGear([]));
    const audit = auditGearItem(
      gearItem(1092088, 'Empress Thief Shield', 'shield', {
        dex: 149,
        luk: 149,
        watk: 159,
      }),
      'luk',
      'Shield',
      columns,
      { primary: 100, secondary: 10, attack: 500 },
    );
    expect(audit.percentileUnfused).toBeCloseTo(
      (95890 - 15480) / (102600 - 15480) * 100,
      5,
    );
  });

  it('returns auditable prime breakdown components for unfused and fused values', () => {
    const shieldAudit = auditGearItem(
      gearItem(1092088, 'Empress Thief Shield', 'shield', { luk: 149, watk: 159 }),
      'luk',
      'Shield',
    );
    const shieldWatk = shieldAudit.stats.find((stat) => stat.key === 'watk');
    const shieldBreakdown = shieldWatk?.breakdownUnfused;
    expect(shieldBreakdown?.total).toBe(169);
    expect(
      shieldBreakdown?.components.map((component) => [
        component.key,
        component.value,
      ]),
    ).toEqual([
      ['base', 33],
      ['crafting', 5],
      ['leveling', 35],
      ['absorption', 0],
      ['scrolling', 96],
      ['superiorGems', 0],
    ]);
    expect(
      shieldBreakdown?.components.find((component) => component.key === 'crafting'),
    ).toEqual({
      key: 'crafting',
      label: 'Maker crafting',
      value: 5,
      detail: 'Advanced Black Crystal +3 + Production Stimulator +2',
    });
    expect(
      shieldBreakdown?.components.find((component) => component.key === 'scrolling')
        ?.detail,
    ).toBe(
      '16 slots (14+2) × +6 — Athena Pierce shield scroll (+6 all stats / +6 Watt-Matt per slot)',
    );

    const noHammerAudit = auditGearItem(
      gearItem(1142513, 'Evolution Lab Master', 'medal', {
        dex: 47,
        luk: 232,
        watk: 142,
      }),
      'luk',
      'Medal',
    );
    const noHammerWatk = noHammerAudit.stats.find((stat) => stat.key === 'watk');
    expect(
      noHammerWatk?.breakdownUnfused?.components.find(
        (component) => component.key === 'scrolling',
      )?.detail,
    ).toContain('10 slots × +');

    const fusedPrime = getGearItemPrimeValues('1072485', 'str');
    const fusedBreakdown = fusedPrime?.breakdowns.fused?.watk;
    expect(fusedBreakdown).not.toBeNull();
    expect(fusedBreakdown?.components.at(-1)?.key).toBe('fusion');
    expect(
      fusedBreakdown?.components.reduce(
        (sum, component) => sum + component.value,
        0,
      ),
    ).toBe(fusedPrime?.fused?.watk);
    expect(fusedBreakdown?.components.at(-1)?.detail).toContain('20% of');
  });

  it('weights range gain by main, secondary, and Watt range ratios', () => {
    const columns = getGearStatColumns(cardWithGear([]));
    const audit = auditGearItem(
      gearItem(1092088, 'Empress Thief Shield', 'shield', {
        dex: 149,
        luk: 149,
        watk: 159,
      }),
      'luk',
      'Shield',
      columns,
      { primary: 100, secondary: 10, attack: 500 },
    );
    expect(audit.rawGapUnfused).toBe(37);
    expect(audit.rangeGainUnfused).toBe(16 * 100 + 11 * 10 + 10 * 500);
    expect(audit.rangeGainFused).toBeNull();
  });

  it('uses net signed gaps for range gain and excludes net-loss replacements from suggestions', () => {
    const item = gearItem(1332130, 'Raven Horn Baselard', 'weapon', {
      dex: 44,
      luk: 148,
      watk: 316,
    });
    const columns = getGearStatColumns(cardWithGear([]));
    const weights = { primary: 206, secondary: 57.22, attack: 447.67 };
    const audit = auditGearItem(item, 'luk', 'Weapon', columns, weights);
    expect(audit.rawGapUnfused).toBe(10 - 11 - 40);
    expect(audit.rangeGainUnfused).toBeCloseTo(
      10 * 57.22 - 11 * 206 - 40 * 447.67,
      6,
    );
    expect(audit.rangeGainUnfused).toBeLessThan(0);
    const report = buildGearProgressionReport(cardWithGear([item]), weights);
    expect(report.suggestions).toHaveLength(0);
  });

  it('keeps net-positive upgrades while excluding sidegrades from suggestions', () => {
    const lossItem = gearItem(1332130, 'Raven Horn Baselard', 'weapon', {
      dex: 44,
      luk: 148,
      watk: 316,
    });
    const gainItem = gearItem(1092088, 'Empress Thief Shield', 'shield', {
      dex: 149,
      luk: 149,
      watk: 159,
    });
    const weights = { primary: 206, secondary: 57.22, attack: 447.67 };
    const report = buildGearProgressionReport(
      cardWithGear([lossItem, gainItem]),
      weights,
    );
    expect(report.suggestions.map((entry) => entry.name)).toEqual([
      'Empress Thief Shield',
    ]);
    expect(report.suggestions[0].rangeGainUnfused).toBeGreaterThan(0);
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
