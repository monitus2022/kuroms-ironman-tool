import {
  calculateCharacterWeaponAttackMultiplier,
  calculateDamageRange,
  toNum,
  type RangeResult,
} from './formula';
import type { SiteMode } from '../siteMode';
import type { CharacterState, ClassDef, ScsTier, WeaponDef } from './types';

export interface ScsTierConfig {
  tier: ScsTier;
  generatePp: number;
  rerollPp: number;
  takeoutPp: number;
}

export const SCS_TIERS: Record<ScsTier, ScsTierConfig> = {
  1: { tier: 1, generatePp: 500, rerollPp: 200, takeoutPp: 300 },
  2: { tier: 2, generatePp: 5000, rerollPp: 5000, takeoutPp: 0 },
  3: { tier: 3, generatePp: 10000, rerollPp: 10000, takeoutPp: 0 },
  4: { tier: 4, generatePp: 15000, rerollPp: 15000, takeoutPp: 0 },
  5: { tier: 5, generatePp: 20000, rerollPp: 20000, takeoutPp: 0 },
  6: { tier: 6, generatePp: 25000, rerollPp: 25000, takeoutPp: 0 },
};

export const SCS_ATTRIBUTE_MIN = 10;
export const SCS_ATTRIBUTE_MAX = 20;
export const SCS_ATTACK_MIN = 5;
export const SCS_ATTACK_MAX = 10;
export const SCS_TOTAL_OUTCOMES =
  (SCS_ATTRIBUTE_MAX - SCS_ATTRIBUTE_MIN + 1) *
  (SCS_ATTACK_MAX - SCS_ATTACK_MIN + 1);

export const SCS_ATTRIBUTE_VALUES = Array.from(
  { length: SCS_ATTRIBUTE_MAX - SCS_ATTRIBUTE_MIN + 1 },
  (_, index) => SCS_ATTRIBUTE_MIN + index,
);

export const SCS_ATTACK_VALUES = Array.from(
  { length: SCS_ATTACK_MAX - SCS_ATTACK_MIN + 1 },
  (_, index) => SCS_ATTACK_MIN + index,
);

export interface ScsOutcome {
  id: string;
  attribute: number;
  attack: number;
}

export function outcomeId(attribute: number, attack: number): string {
  return `${attribute}/${attack}`;
}

export function parseScsOutcomeId(id: string): ScsOutcome | null {
  const [attributeRaw, attackRaw] = id.split('/');
  const attribute = Number(attributeRaw);
  const attack = Number(attackRaw);
  if (
    !Number.isInteger(attribute) ||
    !Number.isInteger(attack) ||
    attribute < SCS_ATTRIBUTE_MIN ||
    attribute > SCS_ATTRIBUTE_MAX ||
    attack < SCS_ATTACK_MIN ||
    attack > SCS_ATTACK_MAX
  ) {
    return null;
  }
  return { id, attribute, attack };
}

export function allScsOutcomes(): ScsOutcome[] {
  const outcomes: ScsOutcome[] = [];
  for (const attribute of SCS_ATTRIBUTE_VALUES) {
    for (const attack of SCS_ATTACK_VALUES) {
      outcomes.push({ id: outcomeId(attribute, attack), attribute, attack });
    }
  }
  return outcomes;
}

export function acceptedScsOutcomes(
  minAttribute: number,
  minAttack: number,
): ScsOutcome[] {
  return allScsOutcomes().filter(
    (outcome) => outcome.attribute >= minAttribute && outcome.attack >= minAttack,
  );
}

export function filterScsOutcomesByPercentOfMax<T extends ScsOutcome>(
  outcomes: T[],
  getRangeGain: (outcome: T) => number,
  minPercentOfMax: number,
): T[] {
  if (!Number.isFinite(minPercentOfMax)) return [];
  const maxGain = Math.max(0, ...outcomes.map(getRangeGain));
  if (!(maxGain > 0)) return [];
  return outcomes.filter(
    (outcome) => (getRangeGain(outcome) / maxGain) * 100 >= minPercentOfMax,
  );
}

export interface ScsThresholdEstimate {
  acceptedCount: number;
  probability: number;
  expectedRolls: number | null;
  expectedRerolls: number | null;
  expectedPerScrollPp: number | null;
  expectedTotalPp: number | null;
  averageAttribute: number;
  averageAttack: number;
}

export function estimateScsOutcomeSet(
  tier: ScsTier,
  accepted: ScsOutcome[],
  slots: number,
): ScsThresholdEstimate {
  const count = accepted.length;
  const probability = count / SCS_TOTAL_OUTCOMES;
  const config = SCS_TIERS[tier];
  if (count === 0) {
    return {
      acceptedCount: 0,
      probability: 0,
      expectedRolls: null,
      expectedRerolls: null,
      expectedPerScrollPp: null,
      expectedTotalPp: null,
      averageAttribute: 0,
      averageAttack: 0,
    };
  }
  const expectedRolls = 1 / probability;
  const expectedRerolls = Math.max(0, expectedRolls - 1);
  const expectedPerScrollPp =
    config.generatePp + expectedRerolls * config.rerollPp + config.takeoutPp;
  const safeSlots = Math.max(0, slots);
  return {
    acceptedCount: count,
    probability,
    expectedRolls,
    expectedRerolls,
    expectedPerScrollPp,
    expectedTotalPp: expectedPerScrollPp * safeSlots,
    averageAttribute:
      accepted.reduce((sum, outcome) => sum + outcome.attribute, 0) / count,
    averageAttack: accepted.reduce((sum, outcome) => sum + outcome.attack, 0) / count,
  };
}

export function estimateScsThreshold(
  tier: ScsTier,
  minAttribute: number,
  minAttack: number,
  slots: number,
): ScsThresholdEstimate {
  return estimateScsOutcomeSet(
    tier,
    acceptedScsOutcomes(minAttribute, minAttack),
    slots,
  );
}

export type ScsMarketVerdict = 'buy' | 'even' | 'self';

export function classifyScsMarketPrice(
  marketPrice: number,
  selfGenCost: number | null,
): ScsMarketVerdict | null {
  if (
    !Number.isFinite(marketPrice) ||
    marketPrice < 0 ||
    selfGenCost === null ||
    !Number.isFinite(selfGenCost)
  ) {
    return null;
  }
  if (marketPrice < selfGenCost) return 'buy';
  if (marketPrice > selfGenCost) return 'self';
  return 'even';
}

function normalCdf(z: number): number {
  // Abramowitz & Stegun approximation for erf-based normal CDF.
  const t = 1 / (1 + 0.3275911 * Math.abs(z) / Math.SQRT2);
  const a1 = 0.254829592;
  const a2 = -0.284496736;
  const a3 = 1.421413741;
  const a4 = -1.453152027;
  const a5 = 1.061405429;
  const poly = (((a5 * t + a4) * t + a3) * t + a2) * t + a1;
  const erf = 1 - poly * t * Math.exp(-(z * z) / 2);
  return z >= 0 ? 0.5 * (1 + erf) : 0.5 * (1 - erf);
}

/**
 * Probability of generating the required number of accepted scrolls within a
 * PP budget under a fixed acceptance threshold.
 * Rolls per accepted scroll follow a geometric distribution; total rolls for
 * N accepted scrolls follow a negative binomial distribution.
 */
export function scsBudgetCompletionProbability(
  tier: ScsTier,
  probability: number,
  slots: number,
  budget: number,
): number | null {
  if (
    !(probability > 0) ||
    !(probability <= 1) ||
    !Number.isFinite(budget) ||
    !Number.isFinite(slots) ||
    slots <= 0 ||
    budget <= 0
  ) {
    return null;
  }
  const config = SCS_TIERS[tier];
  const n = Math.max(1, Math.round(slots));
  const fixedCost = n * (config.generatePp + config.takeoutPp);
  if (probability >= 1) return budget >= fixedCost ? 1 : 0;
  if (config.rerollPp <= 0) return budget >= fixedCost ? 1 : 0;
  if (budget < fixedCost) return 0;

  const extraRollsAllowed = Math.floor((budget - fixedCost) / config.rerollPp);
  const maxTrials = n + extraRollsAllowed;
  const mean = n / probability;
  const stdDev = Math.sqrt((n * (1 - probability)) / (probability * probability));

  if (maxTrials > 200_000 && stdDev > 0) {
    return normalCdf((maxTrials - mean) / stdDev);
  }

  let pmf = probability ** n;
  let cdf = 0;
  for (let k = n; k <= maxTrials; k += 1) {
    cdf += pmf;
    if (k === maxTrials) break;
    pmf *= (k / (k - n + 1)) * (1 - probability);
    if (pmf === 0) break;
  }
  return Math.min(1, cdf);
}

/**
 * Smallest PP budget that reaches the requested completion probability for
 * filling N slots under a fixed acceptance threshold.
 */
export function scsRequiredBudgetForConfidence(
  tier: ScsTier,
  probability: number,
  slots: number,
  confidence: number,
): number | null {
  if (
    !(probability > 0) ||
    !(probability <= 1) ||
    !Number.isFinite(confidence) ||
    !(confidence > 0) ||
    !(confidence < 1) ||
    !Number.isFinite(slots) ||
    slots <= 0
  ) {
    return null;
  }
  const config = SCS_TIERS[tier];
  const n = Math.max(1, Math.round(slots));
  const fixedCost = n * (config.generatePp + config.takeoutPp);
  if (probability >= 1 || config.rerollPp <= 0) return fixedCost;

  const completionProbability = (extraRolls: number) =>
    scsBudgetCompletionProbability(
      tier,
      probability,
      n,
      fixedCost + Math.max(0, Math.floor(extraRolls)) * config.rerollPp,
    ) ?? 0;

  if (completionProbability(0) >= confidence) return fixedCost;

  let high = 1;
  while (completionProbability(high) < confidence) {
    high *= 2;
    if (high > 1_000_000_000) return null;
  }
  let low = 0;
  while (low + 1 < high) {
    const middle = Math.floor((low + high) / 2);
    if (completionProbability(middle) >= confidence) high = middle;
    else low = middle;
  }
  return fixedCost + high * config.rerollPp;
}

export function calculateScsOutcomeRangeGain(
  character: CharacterState,
  classDef: ClassDef,
  weapon: WeaponDef,
  outcome: ScsOutcome,
  baselineRange: RangeResult,
  mode: SiteMode = 'ironman',
): { newRange: RangeResult; rangeGainPercent: number } {
  const multiplier = calculateCharacterWeaponAttackMultiplier(
    mode,
    character.jobId,
  );
  const nextStats = {
    ...character.stats,
    [classDef.mainStat]:
      toNum(character.stats[classDef.mainStat]) + outcome.attribute,
  };
  const nextWeaponAttack = toNum(character.weaponAttack) + outcome.attack * multiplier;
  const newRange = calculateDamageRange(
    nextStats,
    classDef,
    weapon.multiplier,
    nextWeaponAttack,
    toNum(character.masteryPercent),
  );
  const rangeGainPercent =
    baselineRange.avg > 0 ? (newRange.avg / baselineRange.avg - 1) * 100 : 0;
  return { newRange, rangeGainPercent };
}

export interface ScsProjectedRange {
  nextRange: RangeResult;
  addedMainStat: number;
  addedWeaponAttack: number;
  rangeGainValue: number;
  rangeGainPercent: number;
}

/**
 * Applies an accepted-roll average to every scroll slot together and
 * recalculates final range. Used consistently by Advisor totals and
 * Progression Impact.
 */
export function calculateProjectedScsRange(
  character: CharacterState,
  classDef: ClassDef,
  weapon: WeaponDef,
  baselineRange: RangeResult,
  averageAttribute: number,
  averageAttack: number,
  slots: number,
  mode: SiteMode = 'ironman',
): ScsProjectedRange {
  const safeSlots = Math.max(0, slots);
  const watkMultiplier = calculateCharacterWeaponAttackMultiplier(
    mode,
    character.jobId,
  );
  const addedMainStat = Math.max(0, averageAttribute) * safeSlots;
  const addedWeaponAttack =
    Math.max(0, averageAttack) * safeSlots * watkMultiplier;
  const nextStats = {
    ...character.stats,
    [classDef.mainStat]:
      toNum(character.stats[classDef.mainStat]) + addedMainStat,
  };
  const nextRange = calculateDamageRange(
    nextStats,
    classDef,
    weapon.multiplier,
    toNum(character.weaponAttack) + addedWeaponAttack,
    toNum(character.masteryPercent),
  );
  return {
    nextRange,
    addedMainStat,
    addedWeaponAttack,
    rangeGainValue: nextRange.avg - baselineRange.avg,
    rangeGainPercent:
      baselineRange.avg > 0 ? (nextRange.avg / baselineRange.avg - 1) * 100 : 0,
  };
}
