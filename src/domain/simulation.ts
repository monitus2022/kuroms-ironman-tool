import {
  nonCritMultiplierForSkill,
  resolveSkillSetCasts,
  type MultiplierBreakdown,
  type SkillKind,
} from './calculator';
import { toNum, type RangeResult } from './formula';
import type { Mode, Skill, SkillSet } from './types';

export interface HistogramBin {
  start: number;
  end: number;
  count: number;
}

export interface DpmSimulationResult {
  expectedDpm: number;
  trials: number;
  mean: number;
  stdDev: number;
  min: number;
  max: number;
  p5: number;
  p25: number;
  p50: number;
  p75: number;
  p95: number;
  bins: HistogramBin[];
}

export interface DpmSimulationOptions {
  critRate: number;
  critDamage: number;
  /** Defaults to an adaptive trial count for fast live updates. */
  trials?: number;
  /** Set explicitly for reproducible tests or a fixed chart. */
  seed?: number;
  /** Used only when trials is not specified. */
  maxLineSamples?: number;
  binCount?: number;
}

const DEFAULT_TRIALS = 1000;
const MIN_TRIALS = 200;
const DEFAULT_MAX_LINE_SAMPLES = 4_000_000;
const DEFAULT_BIN_COUNT = 24;
const DEFAULT_SEED = 0x1f3a5c7d;
const MAX_LINES_PER_CAST = 2_000;

interface SimSkillConfig {
  linesPerCast: number;
  nonCritFactor: number;
  castsPerMinute: number;
  hasExtraLine: boolean;
  extraLineRate: number;
}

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

function skillConfig(
  skill: Skill,
  kind: SkillKind,
  breakdown: MultiplierBreakdown,
  mode: Mode,
): SimSkillConfig {
  const hits = Math.max(0, toNum(skill.hits));
  const targets = Math.max(
    0,
    mode === 'boss'
      ? 1
      : kind === 'signature'
        ? breakdown.signatureTargets
        : toNum(skill.targets),
  );
  const linesPerCast = Math.min(
    MAX_LINES_PER_CAST,
    Math.max(0, Math.round(hits * targets)),
  );
  const damagePercent = Math.max(0, toNum(skill.damagePercent));
  const nonCritFactor =
    (damagePercent / 100) * nonCritMultiplierForSkill(kind, breakdown);
  const castsPerMinute = Math.max(0, toNum(skill.castsPerMinute));
  const extraLineRate = kind !== 'fma' ? breakdown.hyper3ExtraLineRate : 0;

  return {
    linesPerCast,
    nonCritFactor,
    castsPerMinute,
    hasExtraLine: extraLineRate > 0,
    extraLineRate,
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

function buildHistogram(samples: number[], binCount: number): HistogramBin[] {
  if (samples.length === 0) return [];
  let min = samples[0];
  let max = samples[0];
  for (const value of samples) {
    if (value < min) min = value;
    if (value > max) max = value;
  }
  const span = max - min;
  if (span <= 0) {
    return [{ start: min, end: max, count: samples.length }];
  }

  const bins: HistogramBin[] = Array.from({ length: binCount }, (_, index) => {
    const start = min + (span * index) / binCount;
    const end = min + (span * (index + 1)) / binCount;
    return { start, end, count: 0 };
  });

  for (const value of samples) {
    const index = Math.min(
      binCount - 1,
      Math.max(0, Math.floor(((value - min) / span) * binCount)),
    );
    bins[index].count += 1;
  }
  return bins;
}

export function simulateDpm(
  range: Pick<RangeResult, 'min' | 'max'>,
  skills: SkillSet,
  breakdown: MultiplierBreakdown,
  mode: Mode,
  options: DpmSimulationOptions,
): DpmSimulationResult {
  const rangeMin = Math.max(0, range.min);
  const rangeMax = Math.max(rangeMin, range.max);
  const rangeSpan = rangeMax - rangeMin;
  const critChance = Math.min(1, Math.max(0, options.critRate / 100));
  const critBonus = Math.max(0, options.critDamage / 100);
  const critFactor = 1 + critBonus;
  const lineMean = (rangeMin + rangeMax) / 2;
  const expectedCritFactor = 1 + critChance * critBonus;

  const resolvedSkills = resolveSkillSetCasts(skills);
  const configs: SimSkillConfig[] = [
    skillConfig(resolvedSkills.signature, 'signature', breakdown, mode),
    skillConfig(resolvedSkills.fma, 'fma', breakdown, mode),
    ...resolvedSkills.extras.map((skill) => skillConfig(skill, 'other', breakdown, mode)),
  ];

  const expectedDpm = configs.reduce((sum, config) => {
    const extraFactor = config.hasExtraLine ? 1 + config.extraLineRate : 1;
    return (
      sum +
      config.castsPerMinute *
        config.linesPerCast *
        config.nonCritFactor *
        lineMean *
        expectedCritFactor *
        extraFactor
    );
  }, 0);

  const linesPerTrial = configs.reduce(
    (sum, config) =>
      sum +
      config.castsPerMinute *
        config.linesPerCast *
        (config.hasExtraLine ? 2 : 1),
    0,
  );

  let trials: number;
  if (options.trials !== undefined) {
    trials = Math.max(1, Math.round(options.trials));
  } else {
    const maxSamples = options.maxLineSamples ?? DEFAULT_MAX_LINE_SAMPLES;
    const adaptive = Math.floor(maxSamples / Math.max(1, linesPerTrial));
    trials = Math.max(MIN_TRIALS, Math.min(DEFAULT_TRIALS, adaptive));
  }

  if (expectedDpm <= 0 || linesPerTrial <= 0) {
    return {
      expectedDpm,
      trials,
      mean: 0,
      stdDev: 0,
      min: 0,
      max: 0,
      p5: 0,
      p25: 0,
      p50: 0,
      p75: 0,
      p95: 0,
      bins: [{ start: 0, end: 0, count: trials }],
    };
  }

  const rng = createRng(options.seed ?? DEFAULT_SEED);
  const samples: number[] = new Array(trials);

  for (let trial = 0; trial < trials; trial += 1) {
    let total = 0;

    for (const config of configs) {
      if (
        config.linesPerCast <= 0 ||
        config.castsPerMinute <= 0 ||
        config.nonCritFactor <= 0
      ) {
        continue;
      }

      const wholeCasts = Math.floor(config.castsPerMinute);
      const castRemainder = config.castsPerMinute - wholeCasts;
      const castCount =
        wholeCasts + (castRemainder > 0 && rng() < castRemainder ? 1 : 0);

      let skillTotal = 0;
      for (let cast = 0; cast < castCount; cast += 1) {
        let castSum = 0;
        for (let line = 0; line < config.linesPerCast; line += 1) {
          const baseRoll = rangeMin + rng() * rangeSpan;
          let lineCrit = 1;
          if (critChance >= 1) {
            lineCrit = critFactor;
          } else if (critChance > 0 && rng() < critChance) {
            lineCrit = critFactor;
          }
          castSum += baseRoll * lineCrit;

          if (config.hasExtraLine) {
            const extraRoll = rangeMin + rng() * rangeSpan;
            let extraCrit = 1;
            if (critChance >= 1) {
              extraCrit = critFactor;
            } else if (critChance > 0 && rng() < critChance) {
              extraCrit = critFactor;
            }
            castSum += extraRoll * extraCrit * config.extraLineRate;
          }
        }
        skillTotal += castSum;
      }

      total += skillTotal * config.nonCritFactor;
    }

    samples[trial] = total;
  }

  const sorted = [...samples].sort((a, b) => a - b);
  const mean = samples.reduce((sum, value) => sum + value, 0) / trials;
  const variance =
    samples.reduce((sum, value) => sum + (value - mean) ** 2, 0) / trials;

  return {
    expectedDpm,
    trials,
    mean,
    stdDev: Math.sqrt(variance),
    min: sorted[0],
    max: sorted[sorted.length - 1],
    p5: percentile(sorted, 0.05),
    p25: percentile(sorted, 0.25),
    p50: percentile(sorted, 0.5),
    p75: percentile(sorted, 0.75),
    p95: percentile(sorted, 0.95),
    bins: buildHistogram(samples, options.binCount ?? DEFAULT_BIN_COUNT),
  };
}
