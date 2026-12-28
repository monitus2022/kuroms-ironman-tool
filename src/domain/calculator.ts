import type { Bucket, DamageBonuses, Mode, Num, Skill, SkillSet } from './types';
import { effectiveCritMultiplier, toNum } from './formula';

export interface MultiplierBreakdown {
  crit: number;
  fd: number;
  hyper3Fd: number;
  hyper3ExtraLineRate: number;
  hyper1Reinforce: number;
  target: number;
  skillMultipliers: number;
  skillMultiplierFactors: Array<{
    id: string;
    name: string;
    factor: number;
    bossOnly: boolean;
  }>;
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
export const KUROS_BLESSING_BOSS_DAMAGE = 5;
export const SOUL_SPLITTER_BOSS_DAMAGE = 10;
export const LEGION_MAX_LEVEL = 5;
export const LEGION_WILD_HUNTER_MAX_FD = 5;

const GLOBAL_FD_SKILL_NAMES = new Set([
  'combat orders',
  'soul link',
  'cross surge',
  'elemental drain',
  'ooparts code',
  'hidden peace',
  'final damage',
  'final damage %',
  'global final damage',
  'global fd',
  'class final damage',
  'class fd',
]);

/**
 * Global Final Damage passives/buffs share the main additive FD% pool.
 * Skill multipliers stay in one UI list; known global FD rows are routed
 * into the FD pool here, while dedicated riders remain multiplicative.
 */
export function isGlobalFinalDamageSkill(name: string): boolean {
  const normalized = name
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');
  if (!normalized) return false;
  if (GLOBAL_FD_SKILL_NAMES.has(normalized)) return true;
  if (!/\bfinal damage\b/.test(normalized)) return false;
  return !/\b(hyper|epic|adventure|final cut|holy shield)\b/.test(normalized);
}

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
  const legionFdPercent = linearLevelValue(
    bonuses.legionWildHunterFinalDamageLevel ?? '',
    LEGION_MAX_LEVEL,
    LEGION_WILD_HUNTER_MAX_FD,
  );
  const activeSkillRows = (bonuses.skillMultipliers ?? []).filter(
    (bucket) => mode === 'boss' || bucket.bossOnly !== true,
  );
  const additiveSkillFdPercent = activeSkillRows
    .filter((bucket) => isGlobalFinalDamageSkill(bucket.name))
    .reduce((sum, bucket) => sum + toNum(bucket.value), 0);
  const fdPercent =
    linearLevelPercent(bonuses.hyper2FinalDamageLevel, HYPER2_MAX_FD) +
    linearLevelPercent(bonuses.hyperStatFinalDamageLevel, HYPER_STAT_MAX_FD) +
    legionFdPercent +
    toNum(bonuses.guildFinalDamage) +
    bucketTotal(bonuses.gearFinalDamage) +
    additiveSkillFdPercent;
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
        bucketTotal(bonuses.gearBossDamage) +
        KUROS_BLESSING_BOSS_DAMAGE +
        (bonuses.hasSoulSplitter ? SOUL_SPLITTER_BOSS_DAMAGE : 0);
  const target = 1 + targetPercent / 100;
  const skillMultiplierFactors = activeSkillRows
    .filter((bucket) => !isGlobalFinalDamageSkill(bucket.name))
    .map((bucket) => ({
      id: bucket.id,
      name: bucket.name,
      factor: 1 + toNum(bucket.value) / 100,
      bossOnly: bucket.bossOnly === true,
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
  const base = breakdown.fd * breakdown.target * breakdown.skillMultipliers;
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
  efficiency: number;
}

export interface OverkillAdjustmentResult {
  theoreticalDpm: number;
  adjustedDpm: number;
  efficiency: number;
  rows: OverkillAdjustmentRow[];
}

const OVERKILL_CYCLE_CASTS = 1200;
const OVERKILL_SIMULATION_LANES = 4;
const OVERKILL_SIMULATION_CYCLES = 4;

interface OverkillRotationSkill {
  rowIndex: number;
  row: SkillDpmRow;
  fullDpm: number;
  perTargetCastDamage: number;
  castsPerMinute: number;
}

/**
 * Deterministic estimate of farming DPM after overkill waste.
 * Simulates the repeating cast rotation in cast order against mob HP, assuming
 * every skill hits its maximum targets and maps are saturated. A killing cast
 * only counts the mob's remaining HP, so excess damage is wasted.
 */
export function estimateOverkillAdjustedDpm(
  dpm: DpmResult,
  breakdown: MultiplierBreakdown,
  mobHp: number,
): OverkillAdjustmentResult {
  const fullRows = dpm.rows.map((row, rowIndex) => {
    const extraLineRate =
      row.kind === 'fma' ? 0 : breakdown.hyper3ExtraLineRate;
    const extraMultiplier = 1 + (Number.isFinite(extraLineRate) ? extraLineRate : 0);
    return {
      rowIndex,
      row,
      fullDpm: row.dpm * extraMultiplier,
      perTargetCastDamage: row.perTargetDamagePerCast * extraMultiplier,
      castsPerMinute: row.castsPerMinute,
    };
  });

  const unchanged = (): OverkillAdjustmentResult => ({
    theoreticalDpm: dpm.totalDpm,
    adjustedDpm: dpm.totalDpm,
    efficiency: 1,
    rows: fullRows.map(({ row, fullDpm }) => ({
      id: row.id,
      name: row.name,
      fullDpm,
      adjustedDpm: fullDpm,
      efficiency: 1,
    })),
  });

  if (!(Number.isFinite(mobHp) && mobHp > 0) || !(dpm.totalDpm > 0)) {
    return unchanged();
  }

  const active: OverkillRotationSkill[] = fullRows.filter(
    (item) =>
      item.perTargetCastDamage > 0 &&
      item.fullDpm > 0 &&
      Number.isFinite(item.castsPerMinute) &&
      item.castsPerMinute > 0,
  );
  if (active.length === 0) return unchanged();

  const totalRate = active.reduce((sum, item) => sum + item.castsPerMinute, 0);
  if (!(Number.isFinite(totalRate) && totalRate > 0)) return unchanged();

  // Build one repeating rotation cycle whose cast counts match each skill's
  // share of casts per minute, evenly interleaved across the cycle.
  const cycleCasts = Math.max(OVERKILL_CYCLE_CASTS, active.length * 8);
  const remainingCasts = cycleCasts - active.length;
  const extraCounts = active.map(
    (item) => (item.castsPerMinute / totalRate) * remainingCasts,
  );
  const counts = extraCounts.map((value) => Math.floor(value) + 1);
  const unallocated =
    cycleCasts - counts.reduce((sum, count) => sum + count, 0);
  const remainderOrder = extraCounts
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort(
      (a, b) =>
        b.fraction - a.fraction || active[a.index].rowIndex - active[b.index].rowIndex,
    );
  for (let k = 0; k < unallocated; k += 1) {
    counts[remainderOrder[k % remainderOrder.length].index] += 1;
  }

  const events: Array<{ time: number; skillIndex: number; damage: number }> = [];
  active.forEach((item, skillIndex) => {
    const count = counts[skillIndex];
    for (let k = 0; k < count; k += 1) {
      events.push({
        time: (k + 0.5) / count,
        skillIndex,
        damage: item.perTargetCastDamage,
      });
    }
  });
  events.sort((a, b) => a.time - b.time || a.skillIndex - b.skillIndex);

  const rotationSkill: number[] = [];
  const rotationDamage: number[] = [];
  for (const event of events) {
    rotationSkill.push(event.skillIndex);
    rotationDamage.push(event.damage);
  }

  const cycleRawBySkill = active.map(
    (item, skillIndex) => counts[skillIndex] * item.perTargetCastDamage,
  );
  const cycleRawDamage = cycleRawBySkill.reduce((sum, value) => sum + value, 0);
  if (!(cycleRawDamage > 0)) return unchanged();

  const cycleLength = rotationDamage.length;
  const rawBySkill = new Array<number>(active.length).fill(0);
  const usefulBySkill = new Array<number>(active.length).fill(0);

  for (let lane = 0; lane < OVERKILL_SIMULATION_LANES; lane += 1) {
    const offset =
      (Math.floor((lane * cycleLength) / OVERKILL_SIMULATION_LANES) + lane) %
      cycleLength;
    let hp = mobHp;
    let cyclesDone = 0;

    while (cyclesDone < OVERKILL_SIMULATION_CYCLES) {
      if (hp > cycleRawDamage) {
        // A cast can only kill by accumulating the cycle's total damage, so
        // full cycles with hp > cycle damage are entirely useful and can be
        // fast-forwarded without iterating every cast.
        const skip = Math.min(
          Math.ceil(hp / cycleRawDamage) - 1,
          OVERKILL_SIMULATION_CYCLES - cyclesDone,
        );
        if (skip > 0) {
          for (let skillIndex = 0; skillIndex < active.length; skillIndex += 1) {
            const skippedRaw = cycleRawBySkill[skillIndex] * skip;
            rawBySkill[skillIndex] += skippedRaw;
            usefulBySkill[skillIndex] += skippedRaw;
          }
          hp -= cycleRawDamage * skip;
          cyclesDone += skip;
          continue;
        }
      }

      for (let k = 0; k < cycleLength; k += 1) {
        const position = (offset + k) % cycleLength;
        const skillIndex = rotationSkill[position];
        const damage = rotationDamage[position];
        rawBySkill[skillIndex] += damage;
        if (damage >= hp) {
          usefulBySkill[skillIndex] += hp;
          hp = mobHp;
        } else {
          usefulBySkill[skillIndex] += damage;
          hp -= damage;
        }
      }
      cyclesDone += 1;
    }
  }

  const activeIndexByRow = new Map<number, number>();
  active.forEach((item, skillIndex) => activeIndexByRow.set(item.rowIndex, skillIndex));

  let adjustedDpm = 0;
  const rows: OverkillAdjustmentRow[] = fullRows.map(
    ({ rowIndex, row, fullDpm }) => {
      const skillIndex = activeIndexByRow.get(rowIndex);
      const raw = skillIndex === undefined ? 0 : rawBySkill[skillIndex];
      if (skillIndex === undefined || !(raw > 0)) {
        return {
          id: row.id,
          name: row.name,
          fullDpm,
          adjustedDpm: fullDpm,
          efficiency: 1,
        };
      }
      const efficiency = Math.min(1, usefulBySkill[skillIndex] / raw);
      const adjusted = fullDpm * efficiency;
      adjustedDpm += adjusted;
      return {
        id: row.id,
        name: row.name,
        fullDpm,
        adjustedDpm: adjusted,
        efficiency,
      };
    },
  );

  const cappedAdjustedDpm = Math.min(dpm.totalDpm, adjustedDpm);
  return {
    theoreticalDpm: dpm.totalDpm,
    adjustedDpm: cappedAdjustedDpm,
    efficiency: dpm.totalDpm > 0 ? cappedAdjustedDpm / dpm.totalDpm : 1,
    rows,
  };
}
