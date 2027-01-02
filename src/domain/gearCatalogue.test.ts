import { describe, expect, it } from 'vitest';
import { ITEM_REFERENCES } from './gearProgression/data';
import {
  GEAR_CATALOGUE,
  GEAR_CATALOGUE_SERIES_OPTIONS,
  GEAR_PRIME_STAGE_DEFINITIONS,
  cleanItemDescription,
  getGearCatalogueClassKeys,
  getGearCatalogueDefaultMainStat,
  getGearCatalogueDetail,
  getGearCatalogueDisplayCategory,
} from './gearCatalogue';

describe('gear catalogue', () => {
  it('includes every curated item exactly once with metadata and icons', () => {
    expect(GEAR_CATALOGUE.entries).toHaveLength(ITEM_REFERENCES.length);
    expect(new Set(GEAR_CATALOGUE.entries.map((entry) => entry.itemId)).size).toBe(
      ITEM_REFERENCES.length,
    );
    const entryIds = new Set(GEAR_CATALOGUE.entries.map((entry) => entry.itemId));
    for (const item of ITEM_REFERENCES) {
      expect(entryIds.has(item.itemId)).toBe(true);
    }
    for (const entry of GEAR_CATALOGUE.entries) {
      expect(entry.iconPath).toBe(`/item-icons/${entry.itemId}.png`);
      expect(entry.groupLabel).not.toBe('');
      expect(entry.classLabels.length).toBeGreaterThan(0);
    }
    expect(
      GEAR_CATALOGUE.groups.some((group) => group.label === 'Von Leon Weapons'),
    ).toBe(true);
    expect(
      GEAR_CATALOGUE.groups.some((group) => group.label === 'Von Leon Armor'),
    ).toBe(true);
    expect(
      GEAR_CATALOGUE.groups.some((group) => group.label === 'Empress Armor'),
    ).toBe(true);
    expect(
      GEAR_CATALOGUE.groups.some((group) => group.label === 'AbsoLab Armor'),
    ).toBe(true);
  });

  it('groups boss drops/ETC crafts together and keeps non-boss upgrades separate', () => {
    const vonLeonAccessories = GEAR_CATALOGUE.groups.find(
      (group) => group.label === 'Von Leon Accessories',
    );
    const vonLeonAccessoryNames = new Set(
      vonLeonAccessories?.classes.flatMap((classGroup) =>
        classGroup.items.map((entry) => entry.name),
      ),
    );
    expect(vonLeonAccessoryNames.has("Ifia's Earrings")).toBe(true);
    expect(vonLeonAccessoryNames.has("Ifia's Ring")).toBe(true);
    expect(vonLeonAccessoryNames.has('Golden Flower Monocle')).toBe(true);
    expect(vonLeonAccessoryNames.has('Ereve Brilliance')).toBe(false);

    expect(
      GEAR_CATALOGUE.groups.find((group) => group.label === 'Von Leon Armor')
        ?.sourceCategory,
    ).toBe('crafted');
    expect(vonLeonAccessories?.sourceCategory).toBe('bossDrop');
    const vonLeonWeapons = GEAR_CATALOGUE.groups.find(
      (group) => group.label === 'Von Leon Weapons',
    );
    const vonLeonArmor = GEAR_CATALOGUE.groups.find(
      (group) => group.label === 'Von Leon Armor',
    );
    const weaponNames = vonLeonWeapons?.classes.flatMap((classGroup) =>
      classGroup.items.map((entry) => entry.name),
    );
    const armorNames = vonLeonArmor?.classes.flatMap((classGroup) =>
      classGroup.items.map((entry) => entry.name),
    );
    expect(weaponNames).toContain('Royal Von Leon Saber');
    expect(weaponNames).not.toContain('Royal Von Leon Warrior Cape');
    expect(armorNames).toContain('Royal Von Leon Warrior Cape');
    expect(armorNames).not.toContain('Royal Von Leon Saber');
    expect(
      vonLeonWeapons?.classes.find((group) => group.key === 'warrior'),
    ).toBeDefined();
    expect(
      vonLeonArmor?.classes.find((group) => group.key === 'warrior'),
    ).toBeDefined();

    expect(
      GEAR_CATALOGUE.groups.find((group) => group.label === 'Von Leon Armor')
        ?.classes.flatMap((classGroup) =>
          classGroup.items.map((entry) => entry.name),
        ),
    ).not.toContain("Ifia's Earrings");
    expect(
      GEAR_CATALOGUE.byId.get('1052317')?.sourceLabels,
    ).toEqual(['Boss: Cygnus + Von Leon']);
    expect(
      GEAR_CATALOGUE.byId.get('1302333')?.sourceLabels,
    ).toEqual(['Boss: Lotus + Damien']);
    expect(
      GEAR_CATALOGUE.byId.get('1102795')?.sourceLabels,
    ).toEqual(['Boss: Lotus + Chaos Vellum']);
    expect(
      GEAR_CATALOGUE.byId.get('1003797')?.sourceLabels,
    ).toEqual(['Boss: Crimson Queen']);

    const nonBoss = GEAR_CATALOGUE.groups.find(
      (group) => group.label === 'Non-boss upgrades',
    );
    const nonBossNames = new Set(
      nonBoss?.classes.flatMap((classGroup) =>
        classGroup.items.map((entry) => entry.name),
      ),
    );
    expect(nonBoss?.kind).toBe('nonBoss');
    expect(nonBoss?.sourceCategory).toBe('nonBoss');
    expect(nonBossNames.has('Ereve Brilliance')).toBe(true);
    expect(nonBossNames.has('Root Abyss Master')).toBe(true);
    expect(nonBossNames.has('Pink Holy Cup')).toBe(true);
    expect(nonBossNames.has("Ifia's Earrings")).toBe(false);

    const damien = GEAR_CATALOGUE.groups.find(
      (group) => group.label === 'Damien Weapons',
    );
    expect(damien?.sourceCategory).toBe('bossDrop');
    expect(
      damien?.classes
        .flatMap((classGroup) => classGroup.items.map((entry) => entry.name))
        .includes("Damien's Warrior Shield"),
    ).toBe(true);

    const cygnusDrops = GEAR_CATALOGUE.groups.find(
      (group) => group.label === 'Cygnus Accessories',
    );
    const cygnusDropNames = cygnusDrops?.classes.flatMap((classGroup) =>
      classGroup.items.map((entry) => entry.name),
    );
    expect(cygnusDropNames).toEqual(
      expect.arrayContaining([
        'Cygnus Kohinoor Ring',
        'Lionheart Battle Shoulder',
      ]),
    );
    expect(
      GEAR_CATALOGUE.groups
        .find((group) => group.label === 'Empress Armor')
        ?.classes.flatMap((classGroup) =>
          classGroup.items.map((entry) => entry.name),
        ),
    ).not.toContain('Lionheart Battle Shoulder');
    expect(
      GEAR_CATALOGUE.groups
        .find((group) => group.label === 'Magnus Accessories')
        ?.classes.flatMap((classGroup) =>
          classGroup.items.map((entry) => entry.name),
        ),
    ).toContain('Tyrant Hyades Belt');
    expect(
      GEAR_CATALOGUE.groups
        .find((group) => group.label === 'Tyrant Armor')
        ?.classes.flatMap((classGroup) =>
          classGroup.items.map((entry) => entry.name),
        ),
    ).not.toContain('Tyrant Hyades Belt');
    expect(
      GEAR_CATALOGUE.groups
        .find((group) => group.label === 'Damien Accessories')
        ?.classes.flatMap((classGroup) =>
          classGroup.items.map((entry) => entry.name),
        ),
    ).toContain('AbsoLab Knight Shoulder');
    expect(
      GEAR_CATALOGUE.groups
        .find((group) => group.label === 'AbsoLab Armor')
        ?.classes.flatMap((classGroup) =>
          classGroup.items.map((entry) => entry.name),
        ),
    ).not.toContain('AbsoLab Knight Shoulder');
    const other = GEAR_CATALOGUE.groups.find(
      (group) => group.label === 'Other curated gear',
    );
    const otherNames = other?.classes.flatMap((classGroup) =>
      classGroup.items.map((entry) => entry.name),
    );
    expect(other?.sourceCategory).toBe('nonBoss');
    expect(otherNames).toEqual(
      expect.arrayContaining(['Ruin Force Shield', 'Luna Crystal Key']),
    );
  });

  it('orders boss series options with Non-boss first and bosses in progression order', () => {
    expect(GEAR_CATALOGUE_SERIES_OPTIONS[0]).toBe('Non-boss');
    const indexOf = (series: string) =>
      GEAR_CATALOGUE_SERIES_OPTIONS.indexOf(series);
    expect(indexOf('Castellan Toad')).toBeGreaterThan(0);
    expect(indexOf('Castellan Toad')).toBeLessThan(indexOf('Chaos Zakum'));
    expect(indexOf('Chaos Zakum')).toBeLessThan(indexOf('Von Leon'));
    expect(indexOf('Von Leon')).toBeLessThan(indexOf('Empress'));
    expect(indexOf('Empress')).toBeLessThan(indexOf('Tyrant'));
    expect(indexOf('Tyrant')).toBeLessThan(indexOf('AbsoLab'));
    expect(indexOf('AbsoLab')).toBeLessThan(indexOf('Damien'));
  });

  it('orders items consistently by slot/ID across classes inside a boss set', () => {
    const absolabArmor = GEAR_CATALOGUE.groups.find(
      (group) => group.label === 'AbsoLab Armor',
    );
    expect(absolabArmor).toBeDefined();
    for (const classGroup of absolabArmor?.classes ?? []) {
      expect(
        classGroup.items.map((entry) => entry.categoryLabel),
        classGroup.key,
      ).toEqual(['Hat', 'Top', 'Shoes', 'Gloves', 'Cape']);
    }
    const vonLeonArmor = GEAR_CATALOGUE.groups.find(
      (group) => group.label === 'Von Leon Armor',
    );
    for (const classGroup of vonLeonArmor?.classes ?? []) {
      expect(
        classGroup.items.map((entry) => entry.categoryLabel),
        classGroup.key,
      ).toEqual(['Overall', 'Shoes', 'Gloves', 'Cape']);
    }
  });

  it('defaults preview main stat by gear class and universal stat bias', () => {
    const defaultFor = (itemId: string) =>
      getGearCatalogueDefaultMainStat(GEAR_CATALOGUE.byId.get(itemId)!);
    expect(defaultFor('1052314')).toBe('str'); // Warrior
    expect(defaultFor('1052315')).toBe('int'); // Magician
    expect(defaultFor('1052316')).toBe('dex'); // Bowman
    expect(defaultFor('1052317')).toBe('luk'); // Thief
    expect(defaultFor('1052318')).toBe('str'); // Pirate, tied base stats
    expect(defaultFor('1492812')).toBe('dex'); // Pirate gun, DEX-biased base
    expect(defaultFor('1202237')).toBe('str'); // Universal Beodog Figurine
    expect(defaultFor('1202240')).toBe('dex'); // Universal Billy Figurine
    expect(defaultFor('1202239')).toBe('int'); // Universal Adler Figurine
    expect(defaultFor('1202238')).toBe('luk'); // Universal Mansa Figurine
    expect(defaultFor('1099015')).toBe('str'); // Universal tied stats
  });

  it('groups items by set and base class using reqJob bits', () => {
    expect(getGearCatalogueClassKeys(null)).toEqual(['common']);
    expect(getGearCatalogueClassKeys(8)).toEqual(['thief']);
    expect(getGearCatalogueClassKeys(1)).toEqual(['warrior']);

    const empress = GEAR_CATALOGUE.groups.find(
      (group) => group.label === 'Empress Armor',
    );
    expect(empress).toBeDefined();
    const thiefClass = empress?.classes.find((group) => group.key === 'thief');
    expect(
      thiefClass?.items.some((entry) => entry.itemId === '1052317'),
    ).toBe(true);
    const warriorClass = empress?.classes.find(
      (group) => group.key === 'warrior',
    );
    expect(
      warriorClass?.items.some((entry) => entry.itemId === '1052314'),
    ).toBe(true);
    const empressWeapons = GEAR_CATALOGUE.groups.find(
      (group) => group.label === 'Empress Weapons',
    );
    const empressWeaponNames =
      empressWeapons?.classes.flatMap((classGroup) =>
        classGroup.items.map((entry) => entry.name),
      ) ?? [];
    expect(empressWeaponNames).toContain('Empress Thief Shield');
    expect(empressWeaponNames).toContain('Lionheart Cutlass');
    expect(empressWeaponNames).not.toContain('Raven Horn Chaser Armor');
    const empressArmorNames =
      empress?.classes.flatMap((classGroup) =>
        classGroup.items.map((entry) => entry.name),
      ) ?? [];
    expect(empressArmorNames).not.toContain('Empress Thief Shield');

    const armor = GEAR_CATALOGUE.byId.get('1052317');
    expect(armor).toMatchObject({
      name: 'Raven Horn Chaser Armor',
      groupLabel: 'Empress Armor',
      series: 'Empress',
      sourceCategory: 'crafted',
      classKey: 'thief',
      category: 'Longcoat',
      categoryLabel: 'Overall',
    });
    expect(armor?.sets.map((set) => set.label)).toEqual(['Empress']);
    expect(getGearCatalogueDisplayCategory('1052317', 'Longcoat')).toBe(
      'Overall',
    );
    expect(getGearCatalogueDisplayCategory('1672007', 'Weapon')).toBe(
      'Android Heart',
    );
    expect(getGearCatalogueDisplayCategory('1662064', 'Weapon')).toBe(
      'Android',
    );
    expect(GEAR_CATALOGUE.byId.get('1032227')).toMatchObject({
      series: 'Von Leon',
      categoryLabel: 'Earrings',
    });
    expect(GEAR_CATALOGUE.byId.get('1352973')).toMatchObject({
      series: 'Non-boss',
      categoryLabel: 'Weapon',
    });
    expect(GEAR_CATALOGUE.byId.get('1802653')).toMatchObject({
      series: 'Non-boss',
      categoryLabel: 'Pet Equip',
    });
  });

  it('previews prime stages per main stat and handles unavailable stages', () => {
    const armor = getGearCatalogueDetail('1052317', 'luk');
    expect(armor).not.toBeNull();
    expect(armor?.statRows.find((row) => row.key === 'luk')).toMatchObject({
      baseMin: 36,
      baseMax: 44,
      values: { clean: 44 },
    });
    expect(armor?.isFusible).toBe(true);
    expect(armor?.donorName).toBeTruthy();
    expect(armor?.stages.map((stage) => stage.key)).toEqual(
      GEAR_PRIME_STAGE_DEFINITIONS.map((definition) => definition.key),
    );
    expect(armor?.availableStages).toEqual([
      'clean',
      'crafted',
      'preScroll',
      'postScroll',
      'fused',
    ]);
    expect(armor?.stages.find((stage) => stage.key === 'postScroll')).toMatchObject(
      {
        primaryValue: expect.any(Number),
        attackValue: expect.any(Number),
      },
    );
    expect(armor?.stages.find((stage) => stage.key === 'fused')).toMatchObject({
      primaryValue: expect.any(Number),
      attackValue: expect.any(Number),
    });

    const fixedShield = getGearCatalogueDetail('1099015', 'str');
    expect(fixedShield).not.toBeNull();
    expect(fixedShield?.availableStages).toEqual(['clean']);
    expect(fixedShield?.canScroll).toBe(false);
    expect(
      fixedShield?.statRows.find((row) => row.key === 'str')?.values.postScroll,
    ).toBeNull();
    expect(fixedShield?.stages.find((stage) => stage.key === 'postScroll')).toMatchObject(
      {
        primaryValue: null,
        attackValue: null,
        components: [],
      },
    );
    expect(fixedShield?.isFusible).toBe(false);
    expect(fixedShield?.stages.find((stage) => stage.key === 'fused')).toMatchObject({
      primaryValue: null,
      attackValue: null,
    });
  });

  it('computes Luna Crystal Key stages and cleans item description markup', () => {
    const key = getGearCatalogueDetail('1802653', 'luk');
    expect(key).not.toBeNull();
    expect(key?.availableStages).toEqual(['clean', 'postScroll']);
    expect(key?.canScroll).toBe(true);
    expect(key?.isFusible).toBe(false);
    expect(key?.donorName).toBeNull();
    const luk = key?.statRows.find((row) => row.key === 'luk');
    expect(luk).toMatchObject({
      baseMin: 0,
      baseMax: 0,
      values: {
        clean: 0,
        postScroll: 48,
        fused: null,
      },
    });
    const watk = key?.statRows.find((row) => row.key === 'watk');
    expect(watk).toMatchObject({
      baseMin: 10,
      baseMax: 10,
      values: {
        clean: 10,
        postScroll: 58,
        fused: null,
      },
    });
    expect(cleanItemDescription('Equipped by#c all pets#, and#c works.#')).toBe(
      'Equipped by all pets, and works.',
    );
    expect(cleanItemDescription('Boss Damage: +10% Final Damage: +5%')).toBe(
      'Boss Damage: +10% Final Damage: +5%',
    );
  });
});
