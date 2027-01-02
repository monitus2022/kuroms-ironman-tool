import { describe, expect, it } from 'vitest';
import {
  auditGearItem,
  buildGearProgressionReport,
  getGearItemPrimeValues,
  getGearStatColumns,
} from './gearProgression';
import { cardWithGear, gearItem } from './gearProgression.testUtils';

describe('gear progression prime and audit', () => {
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
    const postScroll = audit.primeStages?.find(
      (stage) => stage.key === 'postScroll',
    );
    expect(postScroll).toMatchObject({
      primaryValue: null,
      attackValue: null,
      components: [],
    });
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

  it('adds stat-bearing Luna Crystal Key pet equipment to prime comparison with 8 fixed slots', () => {
    const prime = getGearItemPrimeValues('1802653', 'luk');
    expect(prime).not.toBeNull();
    expect(prime?.fusible).toBe(false);
    expect(prime?.unfused).toEqual({
      str: 48,
      dex: 48,
      int: 48,
      luk: 48,
      watk: 58,
      matk: 58,
    });
    expect(
      prime?.breakdowns.unfused.watk?.components.find(
        (component) => component.key === 'base',
      ),
    ).toMatchObject({ value: 10, detail: 'Fixed base 10' });
    expect(
      prime?.breakdowns.unfused.luk?.components.find(
        (component) => component.key === 'scrolling',
      ),
    ).toEqual({
      key: 'scrolling',
      label: 'Scrolling',
      value: 48,
      detail:
        '8 slots × +6 — Scroll for Pet Equip. for All Stats and Attack 100% (+1–6 all stats / Watt-Matt per slot; +6 max)',
    });

    const card = cardWithGear([
      gearItem(1092088, 'Empress Thief Shield', 'shield', {
        dex: 149,
        luk: 149,
        watk: 159,
      }),
    ]);
    const petEquip = (
      position: number,
      slotIndex: number,
      stats: Record<string, number>,
    ) => ({
      ...gearItem(1802653, 'Luna Crystal Key', 'petEquip', stats),
      position,
      slotIndex,
      layer: 'pet',
      group: 'pet',
      upgrades: 8,
      slotsLeft: 0,
      hammers: 0,
      itemLevel: 1,
    });
    card.equipment.pet = [
      petEquip(-14, 1, {
        str: 29,
        dex: 31,
        int: 28,
        luk: 20,
        watk: 40,
        matk: 35,
      }),
      petEquip(-130, 2, {
        str: 24,
        dex: 29,
        int: 40,
        luk: 24,
        watk: 33,
        matk: 52,
      }),
      {
        ...gearItem(1812009, 'Auto All Cure Potion Pouch', 'petItem', {}),
        position: -200,
        layer: 'pet',
        group: 'pet',
        upgrades: 0,
        slotsLeft: 0,
        hammers: 0,
        itemLevel: 1,
      },
    ];
    const cosmeticPetEquip = {
      ...petEquip(-181, 0, { watk: 10, matk: 10 }),
      slotIndex: null,
      layer: 'cover',
      group: 'cosmetic',
      cosmetic: true,
      upgrades: 0,
      slotsLeft: 8,
    };
    card.equipment.cosmetic = [
      {
        ...gearItem(9000001, 'Cosmetic Ring', 'ring', { luk: 100, watk: 10 }),
        position: -112,
        layer: 'cover',
        group: 'cosmetic',
        cosmetic: true,
      },
      cosmeticPetEquip,
    ];
    const report = buildGearProgressionReport(card);
    expect(report.items.map((item) => item.name)).toEqual([
      'Empress Thief Shield',
    ]);
    expect(report.petItems).toHaveLength(3);
    expect(report.petItems.map((item) => item.slotLabel)).toEqual([
      'Pet Equip #1',
      'Pet Equip #2',
      'Pet Equip #3',
    ]);
    const first = report.petItems[0];
    expect(first).toMatchObject({
      itemId: '1802653',
      name: 'Luna Crystal Key',
      recognized: true,
      primeUnknown: false,
      rawGapUnfused: 63,
      rangeGainUnfused: null,
    });
    expect(first.stats.map((stat) => [stat.key, stat.current, stat.primeUnfused, stat.gapUnfused])).toEqual([
      ['dex', 31, 48, 17],
      ['luk', 20, 48, 28],
      ['watk', 40, 58, 18],
    ]);
    expect(first.percentileUnfused).toBeCloseTo((81 / 144) * 100, 5);
    const cosmeticOverflow = report.petItems[2];
    expect(cosmeticOverflow).toMatchObject({
      itemId: '1802653',
      slot: 'petEquip',
      slotLabel: 'Pet Equip #3',
      recognized: true,
      rawGapUnfused: 144,
      percentileUnfused: 0,
    });
    expect(cosmeticOverflow.stats.map((stat) => [stat.key, stat.current, stat.primeUnfused])).toEqual([
      ['dex', 0, 48],
      ['luk', 0, 48],
      ['watk', 10, 58],
    ]);
    expect(report.suggestions.map((item) => item.name)).toEqual([
      'Empress Thief Shield',
    ]);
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
    const absolabGloveScroll =
      absolabGloves?.breakdowns.unfused.watk?.components.find(
        (component) => component.key === 'scrolling',
      );
    expect(absolabGloveScroll?.detail).toContain("AbsoLab's Glove Scroll");
    expect(absolabGloveScroll?.detail).not.toContain("Tyrant's Glove Scroll");

    const tyrantGloves = getGearItemPrimeValues('1082546', 'luk');
    const tyrantGloveScroll =
      tyrantGloves?.breakdowns.unfused.watk?.components.find(
        (component) => component.key === 'scrolling',
      );
    expect(tyrantGloveScroll?.detail).toContain("Tyrant's Glove Scroll");
    expect(tyrantGloveScroll?.detail).not.toContain("AbsoLab's Glove Scroll");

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

  it('uses the donor fused final prime for multi-tier fusion bonuses', () => {
    const raven = getGearItemPrimeValues('1332130', 'luk');
    expect(raven?.unfused.watk).toBe(276);
    expect(raven?.fused?.watk).toBe(326);

    const fafnirDagger = getGearItemPrimeValues('1332225', 'luk');
    expect(fafnirDagger?.unfused.watk).toBe(402);
    expect(fafnirDagger?.fused?.watk).toBe(467);
    expect(fafnirDagger?.fused?.luk).toBe(446);
    const daggerFusion = fafnirDagger?.breakdowns.fused?.watk?.components.find(
      (component) => component.key === 'fusion',
    );
    expect(daggerFusion).toMatchObject({
      value: 65,
      detail:
        '20% of Raven Horn Baselard Watt fused prime 326 → round(326 × 0.20) = 65',
    });

    const fafnirKatara = getGearItemPrimeValues('1342082', 'luk');
    expect(fafnirKatara?.unfused.watk).toBe(340);
    expect(fafnirKatara?.fused?.watk).toBe(390);
    expect(fafnirKatara?.fused?.luk).toBe(445);
    expect(
      fafnirKatara?.breakdowns.fused?.watk?.components.find(
        (component) => component.key === 'fusion',
      )?.detail,
    ).toBe(
      '20% of Raven Horn Shadow Katara Watt fused prime 251 → round(251 × 0.20) = 50',
    );

    const absolabGloves = getGearItemPrimeValues('1082636', 'str');
    expect(absolabGloves?.fused?.str).toBe(287);
    expect(absolabGloves?.fused?.watk).toBe(190);
    expect(
      absolabGloves?.breakdowns.fused?.str?.components.find(
        (component) => component.key === 'fusion',
      )?.detail,
    ).toBe(
      '20% of Tyrant Hyades Gloves STR fused prime 251 → round(251 × 0.20) = 50',
    );
  });

  it('uses live 149-band Hand Cannons and ignores the removed 1532098 stub', () => {
    expect(getGearItemPrimeValues('1532098', 'str')).toBeNull();
    for (const itemId of ['1492717', '1492785', '1492812', '1492815']) {
      expect(getGearItemPrimeValues(itemId, 'str')).not.toBeNull();
    }
    expect(getGearItemPrimeValues('1492717', 'str')?.fusible).toBe(true);
    expect(getGearItemPrimeValues('1492785', 'str')?.fusible).toBe(true);
    expect(getGearItemPrimeValues('1492815', 'str')?.fusible).toBe(true);
    expect(getGearItemPrimeValues('1492812', 'str')?.fusible).toBe(false);
  });

  it('computes an unfused fusible item fusion suggestion from current stats', () => {
    const report = buildGearProgressionReport(
      cardWithGear([
        gearItem(1332225, 'Fafnir Damascus', 'weapon', {
          dex: 40,
          luk: 300,
          watk: 300,
        }),
      ]),
      { primary: 100, secondary: 10, attack: 500 },
    );
    const item = report.items[0];
    expect(item.fusion).toEqual({
      donor: { itemId: '1332130', name: 'Raven Horn Baselard' },
      bonuses: [
        { key: 'dex', label: 'DEX', value: 12 },
        { key: 'luk', label: 'LUK', value: 32 },
        { key: 'watk', label: 'Watt', value: 65 },
      ],
      rawGain: 109,
      rangeGain: 32 * 100 + 12 * 10 + 65 * 500,
    });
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

  it('evaluates magician gear spell-power gain exactly across the 10,000 INT breakpoint', () => {
    const columns = getGearStatColumns({ ...cardWithGear([]), job: 222 });
    const audit = auditGearItem(
      gearItem(1092089, 'Empress Mage Shield', 'shield', {
        int: 100,
        luk: 100,
        matk: 100,
      }),
      'int',
      'Shield',
      columns,
      {
        primary: 1,
        secondary: 0,
        attack: 5 * 1.144,
        magician: {
          totalInt: 9_990,
          gearMatk: 100,
          attackMultiplier: 1.144,
          spellPower: 10_562,
        },
      },
    );
    // Current S = 9,990 + 5 × (100 × 1.144) = 10,562.
    // Unfused prime: INT 165 (+65), LUK 160 (+60, ignored), Matt 158 (+58).
    // Buffed prime Matt = 158 × 1.144 = 180.752; prime S =
    // 10,055 + 5 × 180.752 + 55 excess INT = 11,013.76.
    expect(audit.rangeGainUnfused).toBeCloseTo(11_013.76 - 10_562, 6);
    expect(audit.rangeGainUnfused).toBeCloseTo(451.76, 6);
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

  it('builds cumulative main stat and attack prime stages for gear audit', () => {
    const prime = getGearItemPrimeValues('1332225', 'luk')!;
    const luk = prime.breakdowns.unfused.luk!;
    const watk = prime.breakdowns.unfused.watk!;
    const value = (
      breakdown: typeof luk,
      key: (typeof luk.components)[number]['key'],
    ) => breakdown.components.find((component) => component.key === key)?.value ?? 0;
    const columns = getGearStatColumns(cardWithGear([]));
    const audit = auditGearItem(
      gearItem(1332225, 'Fafnir Damascus', 'weapon', {
        dex: 40,
        luk: 300,
        watk: 300,
      }),
      'luk',
      'Weapon',
      columns,
    );
    const stages = audit.primeStages!;
    expect(stages.map((stage) => stage.key)).toEqual([
      'clean',
      'crafted',
      'preScroll',
      'postScroll',
      'fused',
    ]);
    expect(stages.map((stage) => stage.label)).toEqual([
      'Clean',
      'Crafted',
      'Pre-scroll',
      'Post-scroll',
      'Fused',
    ]);

    const [clean, crafted, preScroll, postScroll, fused] = stages;
    expect(clean.primaryValue).toBe(value(luk, 'base'));
    expect(clean.attackValue).toBe(value(watk, 'base'));
    expect(crafted.primaryValue).toBe(
      value(luk, 'base') +
        value(luk, 'crafting') +
        value(luk, 'superiorGems'),
    );
    expect(crafted.attackValue).toBe(
      value(watk, 'base') +
        value(watk, 'crafting') +
        value(watk, 'superiorGems'),
    );
    expect(preScroll.primaryValue).toBe(
      crafted.primaryValue! + value(luk, 'leveling') + value(luk, 'absorption'),
    );
    expect(preScroll.attackValue).toBe(
      crafted.attackValue! + value(watk, 'leveling') + value(watk, 'absorption'),
    );
    expect(postScroll.primaryValue).toBe(
      preScroll.primaryValue! + value(luk, 'scrolling'),
    );
    expect(postScroll.attackValue).toBe(
      preScroll.attackValue! + value(watk, 'scrolling'),
    );
    expect(fused.primaryValue).toBe(prime.fused!.luk);
    expect(fused.attackValue).toBe(prime.fused!.watk);

    expect(crafted.components.map((component) => component.key)).toEqual([
      'crafting',
      'superiorGems',
    ]);
    expect(preScroll.components.map((component) => component.key)).toEqual([
      'leveling',
      'absorption',
    ]);
    expect(postScroll.components.map((component) => component.key)).toEqual([
      'scrolling',
    ]);
    expect(fused.components.map((component) => component.key)).toEqual([
      'fusion',
    ]);
  });

  it('leaves the fused stage empty for non-fusible items and uses magician INT/Matt columns', () => {
    const helmetColumns = getGearStatColumns(cardWithGear([]));
    const helmet = auditGearItem(
      gearItem(1003112, 'Chaos Zakum Helmet', 'cap', {
        str: 35,
        luk: 35,
        watk: 10,
        matk: 10,
      }),
      'luk',
      'Hat',
      helmetColumns,
    );
    const fused = helmet.primeStages!.find((stage) => stage.key === 'fused')!;
    expect(fused.primaryValue).toBeNull();
    expect(fused.attackValue).toBeNull();
    expect(fused.components).toEqual([]);

    const mageColumns = getGearStatColumns({ ...cardWithGear([]), job: 222 });
    const magePrime = getGearItemPrimeValues('1092089', 'int')!;
    const mage = auditGearItem(
      gearItem(1092089, 'Empress Mage Shield', 'shield', {
        int: 100,
        luk: 100,
        matk: 100,
      }),
      'int',
      'Shield',
      mageColumns,
    );
    const postScroll = mage.primeStages!.find(
      (stage) => stage.key === 'postScroll',
    )!;
    expect(postScroll.primaryValue).toBe(magePrime.unfused.int);
    expect(postScroll.attackValue).toBe(magePrime.unfused.matk);
  });
});
