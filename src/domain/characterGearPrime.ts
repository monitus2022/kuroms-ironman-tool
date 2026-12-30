import type {
  AuditedGearItem,
  GearStatColumn,
} from './gearProgression/types';
import { gearItemKey, resolveFusedSelection } from './gearComparison';
import type { LookupRangeBasisDetails } from './gearRangeBasis';

export interface CharacterGearPrimeEstimate {
  currentMaxRange: number;
  primeMaxRange: number;
  percent: number;
  knownItemCount: number;
  unknownItemCount: number;
}

export function calculateCharacterGearPrime(
  items: AuditedGearItem[],
  statColumns: GearStatColumn[],
  fusedSelections: Record<string, boolean>,
  rangeBasis: LookupRangeBasisDetails | null,
): CharacterGearPrimeEstimate | null {
  if (!rangeBasis || items.length === 0) return null;
  const primaryKey = statColumns.find((column) => column.role === 'primary')?.key;
  const secondaryKey = statColumns.find(
    (column) => column.role === 'secondary',
  )?.key;
  const attackKey = statColumns.find((column) => column.role === 'attack')?.key;
  if (!primaryKey || !secondaryKey || !attackKey) return null;

  let deltaPrimary = 0;
  let deltaSecondary = 0;
  let deltaAttack = 0;
  let knownItemCount = 0;
  let unknownItemCount = 0;

  for (const item of items) {
    const key = gearItemKey(item);
    const selectedFused = resolveFusedSelection(item, key, fusedSelections);
    const relevantStats: AuditedGearItem['stats'] = item.stats.filter(
      (stat) =>
        stat.key === primaryKey ||
        stat.key === secondaryKey ||
        stat.key === attackKey,
    );
    const hasUnknownPrime =
      !item.recognized ||
      item.primeUnknown ||
      relevantStats.some((stat) => {
        const prime = selectedFused ? stat.primeFused : stat.primeUnfused;
        return prime === null;
      });
    if (hasUnknownPrime) {
      unknownItemCount += 1;
      continue;
    }
    knownItemCount += 1;
    for (const stat of relevantStats) {
      const prime = selectedFused ? stat.primeFused : stat.primeUnfused;
      if (prime === null) continue;
      const delta = prime - stat.current;
      if (stat.key === primaryKey) deltaPrimary += delta;
      else if (stat.key === secondaryKey) deltaSecondary += delta;
      else if (stat.key === attackKey) deltaAttack += delta;
    }
  }

  if (knownItemCount === 0) return null;

  const currentMaxRange =
    ((rangeBasis.mainStat * rangeBasis.weaponMultiplier +
      rangeBasis.secondaryStat) *
      rangeBasis.panelWatt) /
    100;
  const primeMainStat = rangeBasis.mainStat + deltaPrimary;
  const primeSecondaryStat = rangeBasis.secondaryStat + deltaSecondary;
  const primeGearAttack = rangeBasis.gearAttack + deltaAttack;
  const primePanelWatt = primeGearAttack * rangeBasis.watkMultiplier;
  const primeMaxRange =
    ((primeMainStat * rangeBasis.weaponMultiplier + primeSecondaryStat) *
      primePanelWatt) /
    100;
  if (
    !(currentMaxRange > 0) ||
    !(primeMaxRange > 0) ||
    !Number.isFinite(currentMaxRange) ||
    !Number.isFinite(primeMaxRange)
  ) {
    return null;
  }
  const percent = Math.max(
    0,
    Math.min(100, (currentMaxRange / primeMaxRange) * 100),
  );
  return {
    currentMaxRange,
    primeMaxRange,
    percent,
    knownItemCount,
    unknownItemCount,
  };
}
