import { describe, expect, it } from 'vitest';
import gearRngJson from '../../data/curated/gear-rng.json';

interface CraftingGem {
  id: string;
  stats: Record<string, [number, number]>;
  reqLevel?: number;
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
  it('uses the official advanced Maker gem bonuses', () => {
    expect(gem('advanced-diamond')?.stats).toEqual({ watk: [3, 3] });
    expect(gem('advanced-sapphire')?.stats).toEqual({ matk: [3, 3] });
    expect(gem('advanced-black-crystal')?.stats).toEqual({
      watk: [1, 3],
      matk: [1, 3],
      wdef: [1, 3],
      mdef: [1, 3],
      speed: [1, 3],
      jump: [1, 3],
      hp: [1, 3],
      mp: [1, 3],
    });
    expect(gem('advanced-power-crystal')?.stats).toEqual({ str: [5, 5] });
    expect(gem('advanced-dex-crystal')?.stats).toEqual({ dex: [5, 5] });
    expect(gem('advanced-wisdom-crystal')?.stats).toEqual({ int: [5, 5] });
    expect(gem('advanced-luk-crystal')?.stats).toEqual({ luk: [5, 5] });
    expect(gem('advanced-garnet')?.stats).toEqual({ acc: [5, 5] });
    expect(gem('advanced-opal')?.stats).toEqual({ avoid: [5, 5] });
    expect(gem('advanced-amethyst')?.stats).toEqual({ speed: [5, 5] });
    expect(gem('advanced-aquamarine')?.stats).toEqual({ jump: [3, 3] });
    expect(gem('advanced-topaz')?.stats).toEqual({ hp: [30, 30] });
    expect(gem('advanced-emerald')?.stats).toEqual({ mp: [30, 30] });
    expect(gem('advanced-dark-crystal')?.stats).toEqual({
      str: [1, 5],
      dex: [1, 5],
      int: [1, 5],
      luk: [1, 5],
      acc: [1, 5],
      avoid: [1, 5],
    });
    expect(gem('secret-crystal')?.reqLevel).toBe(-3);
  });
});
