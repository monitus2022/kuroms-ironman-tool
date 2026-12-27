import { describe, expect, it } from 'vitest';
import gearRngJson from '../../data/curated/gear-rng.json';

interface CraftingGem {
  id: string;
  stats: Record<string, [number, number]>;
}

const craftingGems = (
  gearRngJson as unknown as {
    rules: { crafting: { gems: CraftingGem[] } };
  }
).rules.crafting.gems;

function gem(id: string): CraftingGem | undefined {
  return craftingGems.find((entry) => entry.id === id);
}

describe('curated crafting rules', () => {
  it('uses corrected advanced weapon gem bonuses', () => {
    expect(gem('advanced-diamond')?.stats).toEqual({ watk: [7, 7] });
    expect(gem('advanced-sapphire')?.stats).toEqual({ matk: [7, 7] });
    expect(gem('advanced-black-crystal')?.stats).toEqual({
      watk: [0, 3],
      matk: [0, 3],
    });
  });
});
