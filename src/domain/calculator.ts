import type { Bucket, DamageBonuses, Mode, Num, Skill, SkillSet } from './types';
import { effectiveCritMultiplier, toNum } from './formula';

export interface MultiplierBreakdown {
  crit: number;
  fd: number;
  hyper3Fd: number;
  hyper3ExtraLineRate: number;
  hyper1Reinforce: number;
  target: number;
  jobSkills: number;
  jobSkillFactors: Array<{ id: string; name: string; factor: number }>;
  skillMultipliers: number;
  skillMultiplierFactors: Array<{ id: string; name: string; factor: number }>;
  signatureTargets: number;
}

export const MAX_LEVEL = 10;
export const HYPER2_MAX_FD = 20;
export const HYPER_STAT_MAX_FD = 10;
export const HYPER1_MAX_REINFORCE = 20;
export const HYPER3_MAX_FD = 10;
export const HYPER3_EXTRA_LINES_MAX = 20;
export const HYPER_STAT_MAX_TARGET_DAMAGE = 10;
export const HYPER2_BOSS_DAMAGE_MAX = 20;
export const MT_BASE_TARGETS = 6;
export const HYPER1_SPREAD_MAX_LEVEL = 2;
export const FMA_CASTS_PER_MINUTE = 6;

export function castsPerMinuteFromMeter(
  signatureCasts: Num,
  fmaCasts: Num,
  fmaCastsPerMinute = FMA_CASTS_PER_MINUTE,
): number {
  const signatureCount = Math.max(0, toNum(signatureCasts));
  const fmaCount = toNum(fmaCasts);
  if (fmaCount <= 0) return 0;
  return (signatureCount / fmaCount) * fmaCastsPerMinute;
}

export function signatureCastsPerMinute(skills: SkillSet): number {
  if (skills.signatureCastMode === 'meter') {
    return castsPerMinuteFromMeter(skills.meterSignatureCasts, skills.meterFmaCasts);
  }
  return toNum(skills.signature.castsPerMinute);
}

export function resolveSkillSetCasts(skills: SkillSet): SkillSet {
  const signatureCasts = signatureCastsPerMinute(skills);
  if (signatureCasts === toNum(skills.signature.castsPerMinute)) return skills;
  return {
    ...skills,
    signature: { ...skills.signature, castsPerMinute: signatureCasts },
  };
}

export function linearLevelValue(
  level: Num,
  maxLevel: number,
  maxValueAtMax: number,
): number {
  if (maxLevel <= 0) return 0;
  const clamped = Math.min(Math.max(toNum(level), 0), maxLevel);
  return (clamped / maxLevel) * maxValueAtMax;
}

export function linearLevelPercent(level: Num, maxPercentAtLevel10: number): number {
  return linearLevelValue(level, MAX_LEVEL, maxPercentAtLevel10);
}

export function mtSignatureTargets(spreadLevel: Num): number {
  const clamped = Math.min(
    Math.max(toNum(spreadLevel), 0),
    HYPER1_SPREAD_MAX_LEVEL,
  );
  return MT_BASE_TARGETS + Math.round(clamped);
}

function bucketTotal(buckets: Bucket[]): number {
  return buckets.reduce((sum, bucket) => sum + toNum(bucket.value), 0);
}

export function calculateMultipliers(
  bonuses: DamageBonuses,
  mode: Mode,
  critRate: Num,
  critDamage: Num,
): MultiplierBreakdown {
  const crit = effectiveCritMultiplier(toNum(critRate), toNum(critDamage));
  const fdPercent =
    linearLevelPercent(bonuses.hyper2FinalDamageLevel, HYPER2_MAX_FD) +
    linearLevelPercent(bonuses.hyperStatFinalDamageLevel, HYPER_STAT_MAX_FD) +
    toNum(bonuses.guildFinalDamage) +
    bucketTotal(bonuses.gearFinalDamage);
  const fd = 1 + fdPercent / 100;
  const hyper3Fd =
    1 + linearLevelPercent(bonuses.hyper3FinalDamageLevel, HYPER3_MAX_FD) / 100;
  const hyper3ExtraLineRate =
    linearLevelPercent(bonuses.hyper3ExtraLinesLevel, HYPER3_EXTRA_LINES_MAX) / 100;
  const hyper1Percent =
    mode === 'farming'
      ? linearLevelPercent(bonuses.hyper1MtReinforceLevel, HYPER1_MAX_REINFORCE)
      : linearLevelPercent(bonuses.hyper1StReinforceLevel, HYPER1_MAX_REINFORCE);
  const hyper1Reinforce = 1 + hyper1Percent / 100;
  const signatureTargets = mtSignatureTargets(bonuses.hyper1SpreadLevel);
  const targetPercent =
    mode === 'farming'
      ? linearLevelPercent(bonuses.hyperStatNormalDamageLevel, HYPER_STAT_MAX_TARGET_DAMAGE) +
        toNum(bonuses.guildNormalDamage) +
        bucketTotal(bonuses.gearNormalDamage)
      : linearLevelPercent(bonuses.hyper2BossDamageLevel, HYPER2_BOSS_DAMAGE_MAX) +
        linearLevelPercent(bonuses.hyperStatBossDamageLevel, HYPER_STAT_MAX_TARGET_DAMAGE) +
        toNum(bonuses.guildBossDamage) +
        bucketTotal(bonuses.gearBossDamage);
  const target = 1 + targetPercent / 100;
  const jobSkillFactors = bonuses.jobSkills.map((bucket) => ({
    id: bucket.id,
    name: bucket.name,
    factor: 1 + toNum(bucket.value) / 100,
  }));
  const jobSkills = jobSkillFactors.reduce((product, row) => product * row.factor, 1);
  const skillMultiplierFactors = bonuses.skillMultipliers.map((bucket) => ({
    id: bucket.id,
    name: bucket.name,
    factor: 1 + toNum(bucket.value) / 100,
  }));
  const skillMultipliers = skillMultiplierFactors.reduce(
    (product, row) => product * row.factor,
    1,
  );

  return {
    crit,
    fd,
    hyper3Fd,
    hyper3ExtraLineRate,
    hyper1Reinforce,
    target,
    jobSkills,
    jobSkillFactors,
    skillMultipliers,
    skillMultiplierFactors,
    signatureTargets,
  };
}

export type SkillKind = 'signature' | 'fma' | 'other';

export function nonCritMultiplierForSkill(
  kind: SkillKind,
  breakdown: MultiplierBreakdown,
): number {
  const base =
    breakdown.fd *
    breakdown.target *
    breakdown.jobSkills *
    breakdown.skillMultipliers;
  if (kind === 'fma') return base;
  if (kind === 'signature') return base * breakdown.hyper3Fd * breakdown.hyper1Reinforce;
  return base * breakdown.hyper3Fd;
}

export function multiplierForSkill(kind: SkillKind, breakdown: MultiplierBreakdown): number {
  return breakdown.crit * nonCritMultiplierForSkill(kind, breakdown);
}

export interface SkillDpmRow {
  id: string;
  name: string;
  kind: SkillKind;
  kindLabel: string;
  perTargetDamagePerCast: number;
  damagePerCast: number;
  castsPerMinute: number;
  dpm: number;
  multiplier: number;
}

export interface DpmResult {
  rows: SkillDpmRow[];
  extraLineDpm: number;
  totalDpm: number;
}

const KIND_LABELS: Record<SkillKind, string> = {
  signature: 'Signature',
  fma: 'Hyper 3 FMA',
  other: 'Other active',
};

export function calculateSkillDpmRow(
  rangeAvg: number,
  skill: Skill,
  kind: SkillKind,
  breakdown: MultiplierBreakdown,
  mode: Mode,
): SkillDpmRow {
  const targets =
    mode === 'boss'
      ? 1
      : kind === 'signature'
        ? breakdown.signatureTargets
        : toNum(skill.targets);
  const damagePercent = toNum(skill.damagePercent);
  const hits = toNum(skill.hits);
  const multiplier = multiplierForSkill(kind, breakdown);
  const perTargetDamagePerCast =
    rangeAvg * (damagePercent / 100) * hits * multiplier;
  const damagePerCast = perTargetDamagePerCast * targets;
  const castsPerMinute = toNum(skill.castsPerMinute);

  return {
    id: skill.id,
    name: skill.name || KIND_LABELS[kind],
    kind,
    kindLabel: KIND_LABELS[kind],
    perTargetDamagePerCast,
    damagePerCast,
    castsPerMinute,
    dpm: damagePerCast * castsPerMinute,
    multiplier,
  };
}

export function calculateDpm(
  rangeAvg: number,
  skills: SkillSet,
  breakdown: MultiplierBreakdown,
  mode: Mode,
): DpmResult {
  const resolvedSkills = resolveSkillSetCasts(skills);
  const rows: SkillDpmRow[] = [
    calculateSkillDpmRow(rangeAvg, resolvedSkills.signature, 'signature', breakdown, mode),
    calculateSkillDpmRow(rangeAvg, resolvedSkills.fma, 'fma', breakdown, mode),
    ...resolvedSkills.extras.map((skill) =>
      calculateSkillDpmRow(rangeAvg, skill, 'other', breakdown, mode),
    ),
  ];

  // Hyper 3 adds an extra damage line to every active skill except FMA.
  const extraLineBase = rows
    .filter((row) => row.kind !== 'fma')
    .reduce((sum, row) => sum + row.dpm, 0);
  const extraLineDpm = extraLineBase * breakdown.hyper3ExtraLineRate;
  const totalDpm = rows.reduce((sum, row) => sum + row.dpm, 0) + extraLineDpm;

  return { rows, extraLineDpm, totalDpm };
}

export interface OverkillAdjustmentRow {
  id: string;
  name: string;
  fullDpm: number;
  adjustedDpm: number;
  castsToKill: number;
  efficiency: number;
}

export interface OverkillAdjustmentResult {
  theoreticalDpm: number;
  adjustedDpm: number;
  efficiency: number;
  rows: OverkillAdjustmentRow[];
}

/**
 * Deterministic estimate of farming DPM after overkill waste.
 * Assumes each skill hits its maximum targets and each cast's damage is applied
 * against one mob's HP; the final cast needed to kill a mob overkills it.
 */
export function estimateOverkillAdjustedDpm(
  dpm: DpmResult,
  breakdown: MultiplierBreakdown,
  mobHp: number,
): OverkillAdjustmentResult {
  if (!(mobHp > 0) || !(dpm.totalDpm > 0)) {
    return {
      theoreticalDpm: dpm.totalDpm,
      adjustedDpm: dpm.totalDpm,
      efficiency: 1,
      rows: dpm.rows.map((row) => ({
        id: row.id,
        name: row.name,
        fullDpm: row.dpm,
        adjustedDpm: row.dpm,
        castsToKill: 0,
        efficiency: 1,
      })),
    };
  }

  let adjustedDpm = 0;
  const rows: OverkillAdjustmentRow[] = dpm.rows.map((row) => {
    const extraLineRate = row.kind === 'fma' ? 0 : breakdown.hyper3ExtraLineRate;
    const fullDpm = row.dpm * (1 + extraLineRate);
    const perTargetCastDamage = row.perTargetDamagePerCast * (1 + extraLineRate);

    if (!(perTargetCastDamage > 0) || !(fullDpm > 0)) {
      return {
        id: row.id,
        name: row.name,
        fullDpm,
        adjustedDpm: fullDpm,
        castsToKill: 0,
        efficiency: 1,
      };
    }

    const castsToKill = Math.ceil(mobHp / perTargetCastDamage);
    const efficiency = Math.min(1, mobHp / (castsToKill * perTargetCastDamage));
    const adjusted = fullDpm * efficiency;
    adjustedDpm += adjusted;

    return {
      id: row.id,
      name: row.name,
      fullDpm,
      adjustedDpm: adjusted,
      castsToKill,
      efficiency,
    };
  });

  return {
    theoreticalDpm: dpm.totalDpm,
    adjustedDpm,
    efficiency: dpm.totalDpm > 0 ? adjustedDpm / dpm.totalDpm : 1,
    rows,
  };
}
