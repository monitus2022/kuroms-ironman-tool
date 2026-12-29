import {
  calculateCharacterWeaponAttackMultiplier,
  calculateDamageRange,
  toNum,
} from './formula';
import type { SiteMode } from '../siteMode';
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
  p95: number;
  bins: ScsSimulationHistogramBin[];
}

export interface ScsSimulationResult {
  trials: number;
  completedTrials: number;
  completionProbability: number;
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
  mode?: SiteMode;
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
    p95: percentile(sorted, 0.95),
    bins,
  };
}

export function simulateScs(
  input: ScsSimulationInput,
  options: ScsSimulationOptions = {},
): ScsSimulationResult {
  const slots = Math.max(0, Math.floor(input.slots));
  const accepted = new Set(input.acceptedOutcomeIds);
  if (slots === 0 || accepted.size === 0) {
    return {
      trials: 0,
      completedTrials: 0,
      completionProbability: 0,
      cost: null,
      rangeGainPercent: null,
    };
  }

  const probability = accepted.size / 66;
  const expectedRollsPerTrial = slots / probability;
  const adaptiveTrials = Math.floor(
    TARGET_ROLLS / Math.max(1, expectedRollsPerTrial),
  );
  const trials = Math.max(
    1,
    Math.round(
      options.trials ??
        Math.min(MAX_TRIALS, Math.max(MIN_TRIALS, adaptiveTrials)),
    ),
  );
  const rng = createRng(options.seed ?? DEFAULT_SEED);
  const config = SCS_TIERS[input.tier];
  const watkMultiplier = calculateCharacterWeaponAttackMultiplier(
    input.mode ?? 'ironman',
    input.character.jobId,
  );
  const binCount = options.binCount ?? DEFAULT_BIN_COUNT;
  const costs: number[] = [];
  const rangeGains: number[] = [];
  const budget = input.budget;

  const roll = () => {
    const attribute = 10 + Math.floor(rng() * 11);
    const attack = 5 + Math.floor(rng() * 6);
    return { attribute, attack, id: `${attribute}/${attack}` };
  };

  for (let trial = 0; trial < trials; trial += 1) {
    let cost = 0;
    let totalAttribute = 0;
    let totalAttack = 0;
    let completed = true;

    for (let slot = 0; slot < slots; slot += 1) {
      if (budget > 0 && cost + config.generatePp > budget) {
        completed = false;
        break;
      }
      cost += config.generatePp;

      let outcome = roll();
      let acceptedRoll = accepted.has(outcome.id);
      while (!acceptedRoll) {
        if (budget > 0 && cost + config.rerollPp > budget) {
          completed = false;
          break;
        }
        cost += config.rerollPp;
        outcome = roll();
        acceptedRoll = accepted.has(outcome.id);
      }
      if (!completed) break;

      if (budget > 0 && cost + config.takeoutPp > budget) {
        completed = false;
        break;
      }
      cost += config.takeoutPp;
      totalAttribute += outcome.attribute;
      totalAttack += outcome.attack;
    }

    if (!completed) continue;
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
    cost: summarize(costs, binCount),
    rangeGainPercent: summarize(rangeGains, binCount),
  };
}
