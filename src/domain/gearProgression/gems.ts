import { formatNumber } from '../../format';
import {
  CRAFTING_GEMS_BY_ID,
  CRAFTING_RULES,
  MAKER_CRAFTED_IDS,
  STAT_CRYSTAL_BY_MAIN_STAT,
  type ItemReference,
} from './data';
import type { GearStatKey } from './types';

export function craftingGemMax(
  item: ItemReference,
  key: GearStatKey,
  characterMainStat: GearStatKey,
): { value: number; parts: string[] } {
  if (!MAKER_CRAFTED_IDS.has(item.itemId)) {
    return { value: 0, parts: [] };
  }
  const baseStat = item.baseStats[key] ?? 0;
  const isWeapon = item.category === 'Weapon';
  let value = 0;
  const parts: string[] = [];
  const addGem = (gemId: string) => {
    const gem = CRAFTING_GEMS_BY_ID.get(gemId);
    const max = gem?.stats[key]?.[1] ?? 0;
    if (!gem || max <= 0) return;
    value += max;
    parts.push(`${gem.label} +${formatNumber(max, 0)}`);
  };

  if (isWeapon) {
    if (key === 'watk') addGem('advanced-diamond');
    if (key === 'matk') addGem('advanced-sapphire');
    if (baseStat > 0) addGem('advanced-black-crystal');
  } else if (baseStat > 0) {
    addGem('advanced-black-crystal');
    addGem('advanced-dark-crystal');
  }

  if (
    key === characterMainStat &&
    (key === 'str' || key === 'dex' || key === 'int' || key === 'luk')
  ) {
    addGem(STAT_CRYSTAL_BY_MAIN_STAT[key]);
  }

  const stimulator = CRAFTING_RULES?.productionStimulator;
  const stimulatorMax = stimulator?.stats[key]?.[1] ?? 0;
  if (stimulatorMax > 0 && (baseStat > 0 || value > 0)) {
    value += stimulatorMax;
    parts.push(
      `${stimulator?.label ?? 'Production Stimulator'} +${formatNumber(stimulatorMax, 0)}`,
    );
  }
  return { value, parts };
}

export function superiorGemMax(
  key: GearStatKey,
  baseStats: Record<string, number>,
  characterMainStat: GearStatKey,
): number {
  if (key === 'str' || key === 'dex' || key === 'int' || key === 'luk') {
    return 11 + (key === characterMainStat ? 7 : 0);
  }
  const hasAttack = (baseStats.watk ?? 0) > 0 || (baseStats.matk ?? 0) > 0;
  return hasAttack ? 14 : 0;
}
