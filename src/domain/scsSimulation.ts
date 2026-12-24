import { calculateDamageRange, calculateWeaponAttackMultiplier, toNum } from './formula';
import { SCS_TIERS } from './scs';
import type {
  CharacterState,
  ClassDef,
  ScsTier,
  WeaponDef,
} from './types';

export interface ScsSimulationHistogramBin {
  start: number;
  end: number;
  count: number;
}

export interface ScsSimulationHistogram {
  min: number;
  max: number;
  mean: number;
  median: number;
  p5: number;
  p90: number;
  p95: number;
  bins: ScsSimulationHistogramBin[];
}

export interface ScsSimulationResult {
  trials: number;
  completedTrials: number;
  completionProbability: number;
  averageFilledSlots: number;
  averageIncompleteFilledSlots: number | null;
  averageAcceptedAttribute: number;
  averageAcceptedAttack: number;
  cost: ScsSimulationHistogram | null;
  rangeGainPercent: ScsSimulationHistogram | null;
}

export interface ScsSimulationInput {
  tier: ScsTier;
  slots: number;
  /** 0 means no budget limit. */
  budget: number;
  acceptedOutcomeIds: string[];
  character: CharacterState;
  classDef: ClassDef;
  weapon: WeaponDef;
  baselineRange: { min: number; max: number; avg: number };
}

export interface ScsAdaptiveSimulationInput
  extends Omit<ScsSimulationInput, 'acceptedOutcomeIds'> {
  strictAcceptedOutcomeIds: string[];
  fallbackAcceptedOutcomeIds: string[];
  switchAtRemainingPp: number;
}

export interface ScsSimulationOptions {
  trials?: number;
  seed?: number;
  binCount?: number;
}

const DEFAULT_BIN_COUNT = 18;
const DEFAULT_SEED = 0x51c5f00d;
const TARGET_ROLLS = 2_000_000;
const MIN_TRIALS = 1000;
const MAX_TRIALS = 4000;

function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = state;
    value = Math.imul(value ^ (value >>> 15), value | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 4_294_967_296;
  };
}

function percentile(sorted: number[], fraction: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0];
  const position = (sorted.length - 1) * fraction;
  const lower = Math.floor(position);
  const upper = Math.min(sorted.length - 1, lower + 1);
  const weight = position - lower;
  return sorted[lower] + (sorted[upper] - sorted[lower]) * weight;
}

function summarize(
  samples: number[],
  binCount: number,
): ScsSimulationHistogram | null {
  if (samples.length === 0) return null;
  const sorted = [...samples].sort((a, b) => a - b);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  const mean = samples.reduce((sum, value) => sum + value, 0) / samples.length;
  const span = max - min;
  let bins: ScsSimulationHistogramBin[];
  if (span <= 0) {
    bins = [{ start: min, end: max, count: samples.length }];
  } else {
    bins = Array.from({ length: binCount }, (_, index) => ({
      start: min + (span * index) / binCount,
      end: min + (span * (index + 1)) / binCount,
      count: 0,
    }));
    for (const value of samples) {
      const index = Math.min(
        binCount - 1,
        Math.max(0, Math.floor(((value - min) / span) * binCount)),
      );
      bins[index].count += 1;
    }
  }
  return {
    min,
    max,
    mean,
    median: percentile(sorted, 0.5),
    p5: percentile(sorted, 0.05),
    p90: percentile(sorted, 0.9),
    p95: percentile(sorted, 0.95),
    bins,
  };
}

export function getScsSimulationTrialCount(
  acceptedCount: number,
  slots: number,
): number {
  const safeSlots = Math.max(0, Math.floor(slots));
  const safeCount = Math.min(66, Math.max(0, Math.floor(acceptedCount)));
  if (safeSlots === 0 || safeCount === 0) return 0;
  const probability = safeCount / 66;
  const expectedRollsPerTrial = safeSlots / probability;
  const adaptiveTrials = Math.floor(
    TARGET_ROLLS / Math.max(1, expectedRollsPerTrial),
  );
  return Math.max(
    1,
    Math.min(MAX_TRIALS, Math.max(MIN_TRIALS, adaptiveTrials)),
  );
}

function emptyResult(): ScsSimulationResult {
  return {
    trials: 0,
    completedTrials: 0,
    completionProbability: 0,
    averageFilledSlots: 0,
    averageIncompleteFilledSlots: null,
    averageAcceptedAttribute: 0,
    averageAcceptedAttack: 0,
    cost: null,
    rangeGainPercent: null,
  };
}

type AcceptedSetResolver = (remainingBudget: number | null) => Set<string>;

function runScsSimulation(
  input: Omit<ScsSimulationInput, 'acceptedOutcomeIds'>,
  options: ScsSimulationOptions,
  resolveAccepted: AcceptedSetResolver,
  acceptedCountForTrials: number,
): ScsSimulationResult {
  const slots = Math.max(0, Math.floor(input.slots));
  if (slots === 0 || acceptedCountForTrials === 0) return emptyResult();

  const trials = Math.max(
    1,
    Math.round(
      options.trials ??
        getScsSimulationTrialCount(acceptedCountForTrials, slots),
    ),
  );
  const rng = createRng(options.seed ?? DEFAULT_SEED);
  const config = SCS_TIERS[input.tier];
  const watkMultiplier = calculateWeaponAttackMultiplier(input.character);
  const binCount = options.binCount ?? DEFAULT_BIN_COUNT;
  const costs: number[] = [];
  const rangeGains: number[] = [];
  const budget = input.budget;
  let totalFilledSlots = 0;
  let incompleteTrials = 0;
  let incompleteFilledSlots = 0;
  let totalAcceptedAttribute = 0;
  let totalAcceptedAttack = 0;

  const roll = () => {
    const attribute = 10 + Math.floor(rng() * 11);
    const attack = 5 + Math.floor(rng() * 6);
    return { attribute, attack, id: `${attribute}/${attack}` };
  };
  const acceptedSetForCost = (spent: number) =>
    resolveAccepted(budget > 0 ? budget - spent : null);

  for (let trial = 0; trial < trials; trial += 1) {
    let cost = 0;
    let totalAttribute = 0;
    let totalAttack = 0;
    let filledSlots = 0;
    let completed = true;

    for (let slot = 0; slot < slots; slot += 1) {
      if (budget > 0 && cost + config.generatePp > budget) {
        completed = false;
        break;
      }
      cost += config.generatePp;

      let outcome = roll();
      let acceptedRoll = acceptedSetForCost(cost).has(outcome.id);
      while (!acceptedRoll) {
        if (budget > 0 && cost + config.rerollPp > budget) {
          completed = false;
          break;
        }
        cost += config.rerollPp;
        outcome = roll();
        acceptedRoll = acceptedSetForCost(cost).has(outcome.id);
      }
      if (!completed) break;

      if (budget > 0 && cost + config.takeoutPp > budget) {
        completed = false;
        break;
      }
      cost += config.takeoutPp;
      filledSlots += 1;
      totalAttribute += outcome.attribute;
      totalAttack += outcome.attack;
    }

    totalFilledSlots += filledSlots;
    totalAcceptedAttribute += totalAttribute;
    totalAcceptedAttack += totalAttack;

    if (!completed) {
      incompleteTrials += 1;
      incompleteFilledSlots += filledSlots;
      continue;
    }
    costs.push(cost);
    const nextStats = {
      ...input.character.stats,
      [input.classDef.mainStat]:
        toNum(input.character.stats[input.classDef.mainStat]) + totalAttribute,
    };
    const nextWeaponAttack =
      toNum(input.character.weaponAttack) + totalAttack * watkMultiplier;
    const newRange = calculateDamageRange(
      nextStats,
      input.classDef,
      input.weapon.multiplier,
      nextWeaponAttack,
      toNum(input.character.masteryPercent),
    );
    rangeGains.push(
      input.baselineRange.avg > 0
        ? (newRange.avg / input.baselineRange.avg - 1) * 100
        : 0,
    );
  }

  return {
    trials,
    completedTrials: costs.length,
    completionProbability: costs.length / trials,
    averageFilledSlots: totalFilledSlots / trials,
    averageIncompleteFilledSlots:
      incompleteTrials > 0 ? incompleteFilledSlots / incompleteTrials : null,
    averageAcceptedAttribute:
      totalFilledSlots > 0 ? totalAcceptedAttribute / totalFilledSlots : 0,
    averageAcceptedAttack:
      totalFilledSlots > 0 ? totalAcceptedAttack / totalFilledSlots : 0,
    cost: summarize(costs, binCount),
    rangeGainPercent: summarize(rangeGains, binCount),
  };
}

export function simulateScs(
  input: ScsSimulationInput,
  options: ScsSimulationOptions = {},
): ScsSimulationResult {
  const slots = Math.max(0, Math.floor(input.slots));
  const accepted = new Set(input.acceptedOutcomeIds);
  if (slots === 0 || accepted.size === 0) return emptyResult();
  return runScsSimulation(input, options, () => accepted, accepted.size);
}

export function simulateScsAdaptive(
  input: ScsAdaptiveSimulationInput,
  options: ScsSimulationOptions = {},
): ScsSimulationResult {
  const slots = Math.max(0, Math.floor(input.slots));
  const strict = new Set(input.strictAcceptedOutcomeIds);
  const fallback = new Set(input.fallbackAcceptedOutcomeIds);
  if (slots === 0 || strict.size === 0 || fallback.size === 0) {
    return emptyResult();
  }
  const switchAt = input.budget > 0 ? Math.max(0, input.switchAtRemainingPp) : -1;
  const resolve: AcceptedSetResolver = (remainingBudget) =>
    remainingBudget !== null && remainingBudget < switchAt ? fallback : strict;
  return runScsSimulation(input, options, resolve, strict.size);
}
