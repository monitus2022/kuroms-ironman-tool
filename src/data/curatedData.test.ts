import { describe, expect, it } from 'vitest';
import itemReferencesJson from '../../data/curated/item-references.json';
import gearsetItemsJson from '../../data/curated/gearset_items.json';
import fusingJson from '../../data/curated/fusing.json';
import gearRngJson from '../../data/curated/gear-rng.json';
import superiorItemsJson from '../../data/curated/superior-items.json';
import bossProgressionJson from '../../data/curated/boss-progression.json';
import nonBossProgressionJson from '../../data/curated/non-boss-progression.json';
import hyperItemsJson from '../../data/curated/hyper-items.json';
import sourcesJson from '../../data/curated/sources.json';

interface ItemReference {
  itemId: string;
}

interface GearSet {
  id: string;
  itemIds: string[];
}

interface Fusion {
  id: string;
  fromSet: string;
  toSet: string;
  slotMapping: Record<string, string>;
  allowedSourceSlots?: string[];
}

interface GearRngData {
  rules: {
    crafting: { itemIds: string[]; gems: Array<{ id: string }> };
  };
  pools: Array<{ id: string; itemIds: string[] }>;
  overrides: Record<string, unknown>;
}

interface BossProgressionData {
  itemNames?: Record<string, string>;
  bosses: Array<{ id: string; keyItemIds: string[] }>;
}

interface NonBossProgressionData {
  items: Array<{ itemId: string; timelineNodeId: string | null }>;
}

interface HyperItemsData {
  jobs: Array<{
    jobId: string;
    job: string;
    hyper1: string;
    hyper2: string;
    hyper3: string;
    baseClass: string;
  }>;
}

const itemReferences = (itemReferencesJson as { items: ItemReference[] }).items;
const itemIds = new Set(itemReferences.map((item) => item.itemId));
const sources = (sourcesJson as { sources: Array<{ id: string }> }).sources;
const sourceIds = new Set(sources.map((source) => source.id));
const gearSets = (gearsetItemsJson as { sets: GearSet[] }).sets;
const setById = new Map(gearSets.map((set) => [set.id, set]));
const allSetItemIds = new Set(gearSets.flatMap((set) => set.itemIds));
const fusing = fusingJson as unknown as {
  sets: GearSet[];
  fusions: Fusion[];
};
const gearRng = gearRngJson as unknown as GearRngData;
const superiorItems = (
  superiorItemsJson as { items: Array<{ itemId: string }> }
).items;
const bosses = bossProgressionJson as BossProgressionData;
const nonBossItems = (
  nonBossProgressionJson as NonBossProgressionData
).items;
const hyperJobs = (hyperItemsJson as HyperItemsData).jobs;

function collectSourceIds(value: unknown, found = new Set<string>()): Set<string> {
  if (Array.isArray(value)) {
    for (const entry of value) collectSourceIds(entry, found);
  } else if (value && typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const [key, entry] of Object.entries(record)) {
      if (key.toLowerCase().endsWith('sourceid') && typeof entry === 'string') {
        found.add(entry);
      }
      collectSourceIds(entry, found);
    }
  }
  return found;
}

describe('curated data integrity', () => {
  it('uses unique item references and known source IDs', () => {
    expect(itemIds.size).toBe(itemReferences.length);
    for (const source of sources) {
      expect(source.id.trim()).not.toBe('');
    }
    for (const dataset of [
      itemReferencesJson,
      gearsetItemsJson,
      fusingJson,
      gearRngJson,
      superiorItemsJson,
      bossProgressionJson,
      nonBossProgressionJson,
      hyperItemsJson,
    ]) {
      for (const sourceId of collectSourceIds(dataset)) {
        expect(sourceIds.has(sourceId), `unknown sourceId ${sourceId}`).toBe(true);
      }
    }
  });

  it('keeps gear sets and fusion rules internally consistent', () => {
    for (const set of gearSets) {
      expect(set.itemIds.length, `empty gear set ${set.id}`).toBeGreaterThan(0);
      for (const itemId of set.itemIds) {
        expect(itemIds.has(itemId), `${set.id} references unknown item ${itemId}`).toBe(true);
      }
    }
    for (const set of fusing.sets) {
      for (const itemId of set.itemIds) {
        expect(itemIds.has(itemId), `fusion set ${set.id} references unknown item ${itemId}`).toBe(true);
      }
    }
    const fusionSetIds = new Set(fusing.sets.map((set) => set.id));
    for (const fusion of fusing.fusions) {
      expect(fusionSetIds.has(fusion.fromSet), `${fusion.id} unknown fromSet`).toBe(true);
      expect(fusionSetIds.has(fusion.toSet), `${fusion.id} unknown toSet`).toBe(true);
      for (const sourceSlot of fusion.allowedSourceSlots ?? Object.keys(fusion.slotMapping)) {
        expect(
          fusion.slotMapping[sourceSlot],
          `${fusion.id} missing slot mapping for ${sourceSlot}`,
        ).toBeTruthy();
      }
    }
  });

  it('uses canonical 153 Hand Cannon items without duplicate 149 gun-stat entries', () => {
    const duplicateIds = ['1492717', '1492785', '1492812', '1492815'];
    for (const itemId of duplicateIds) {
      expect(itemIds.has(itemId), `duplicate item ${itemId} should be removed`).toBe(false);
      expect(allSetItemIds.has(itemId), `duplicate item ${itemId} should not be in gear sets`).toBe(
        false,
      );
    }
    for (const itemId of ['1532018', '1532098', '1532131', '1532151']) {
      expect(itemIds.has(itemId), `canonical Hand Cannon ${itemId} missing from references`).toBe(
        true,
      );
      expect(allSetItemIds.has(itemId), `canonical Hand Cannon ${itemId} missing from gear sets`).toBe(
        true,
      );
    }
  });

  it('keeps the all-jobs Hyper item ID mapping complete and unique', () => {
    expect(hyperJobs).toHaveLength(40);
    expect(new Set(hyperJobs.map((entry) => entry.jobId)).size).toBe(40);
    expect(new Set(hyperJobs.map((entry) => entry.job)).size).toBe(40);
    const hyperIds = hyperJobs.flatMap((entry) => [
      entry.hyper1,
      entry.hyper2,
      entry.hyper3,
    ]);
    expect(hyperIds).toHaveLength(120);
    expect(new Set(hyperIds).size).toBe(120);
    for (const itemId of hyperIds) {
      expect(itemId).toMatch(/^4037\d{3}$/);
    }
    const baseClasses = new Set(['warrior', 'magician', 'bowman', 'thief', 'pirate']);
    expect(new Set(hyperJobs.map((entry) => entry.baseClass))).toEqual(baseClasses);
    for (const entry of hyperJobs) {
      expect(baseClasses.has(entry.baseClass), `${entry.jobId} baseClass`).toBe(true);
    }
    expect(hyperJobs.find((entry) => entry.jobId === 'hero')).toMatchObject({
      hyper1: '4037000',
      hyper2: '4037030',
      hyper3: '4037060',
      baseClass: 'warrior',
    });
    expect(hyperJobs.find((entry) => entry.jobId === 'angelic-buster')).toMatchObject({
      baseClass: 'pirate',
    });
    expect(hyperJobs.find((entry) => entry.jobId === 'kain')).toMatchObject({
      baseClass: 'bowman',
    });
    expect(hyperJobs.find((entry) => entry.jobId === 'khali')).toMatchObject({
      baseClass: 'thief',
    });
    expect(hyperJobs.find((entry) => entry.jobId === 'illium')).toMatchObject({
      baseClass: 'magician',
    });
    expect(hyperJobs.find((entry) => entry.jobId === 'xenon')).toMatchObject({
      hyper1: '4037102',
      hyper2: '4037132',
      hyper3: '4037162',
    });
    expect(hyperJobs.find((entry) => entry.jobId === 'iel')).toMatchObject({
      hyper1: '4037114',
      hyper2: '4037144',
      hyper3: '4037174',
    });
  });

  it('keeps curated progression, superior, and crafting references resolvable', () => {
    for (const itemId of gearRng.rules.crafting.itemIds) {
      expect(itemIds.has(itemId), `crafting item ${itemId} missing from item references`).toBe(true);
      expect(allSetItemIds.has(itemId), `crafting item ${itemId} not in a gear set`).toBe(true);
    }
    const gemIds = gearRng.rules.crafting.gems.map((gem) => gem.id);
    expect(new Set(gemIds).size).toBe(gemIds.length);
    for (const pool of gearRng.pools) {
      for (const itemId of pool.itemIds) {
        expect(itemIds.has(itemId), `pool ${pool.id} references unknown item ${itemId}`).toBe(true);
      }
    }
    for (const itemId of Object.keys(gearRng.overrides)) {
      expect(itemIds.has(itemId), `override references unknown item ${itemId}`).toBe(true);
    }
    for (const item of superiorItems) {
      expect(itemIds.has(item.itemId), `superior item ${item.itemId} missing from references`).toBe(true);
    }
    const bossItemNames = new Set(Object.keys(bosses.itemNames ?? {}));
    for (const boss of bosses.bosses) {
      for (const itemId of boss.keyItemIds) {
        expect(
          itemIds.has(itemId) || bossItemNames.has(itemId),
          `boss ${boss.id} references unresolved item ${itemId}`,
        ).toBe(true);
      }
    }
    const timelineNodeIds = new Set([
      'blackgate-gear',
      ...bosses.bosses.map((boss) => boss.id),
    ]);
    for (const item of nonBossItems) {
      expect(itemIds.has(item.itemId), `non-boss item ${item.itemId} missing from references`).toBe(true);
      if (item.timelineNodeId && !item.timelineNodeId.startsWith('level-milestone')) {
        expect(
          timelineNodeIds.has(item.timelineNodeId) ||
            item.timelineNodeId === 'chaos-root-abyss',
          `non-boss item ${item.itemId} references unknown timeline node ${item.timelineNodeId}`,
        ).toBe(true);
      }
    }
    for (const set of gearSets) {
      expect(setById.get(set.id)?.itemIds).toBe(set.itemIds);
    }
  });
});
