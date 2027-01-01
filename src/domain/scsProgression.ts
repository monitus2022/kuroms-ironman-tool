import { MOBS } from '../data/mobs';
import { toNum } from './formula';
import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import {
  calculateDpm,
  calculateMultipliers,
  estimateOverkillAdjustedDpm,
} from './calculator';
import { calculateFarming, estimateKillTimeSeconds } from './farming';
import { createScsMetricProfile, type ScsMetricProfile } from './scsMetric';
import type { SiteMode } from '../siteMode';
import type { AppState } from './types';

export interface ScsFarmingSnapshot {
  dpm: number;
  kpm: number;
  killsPerHour: number;
  expPerHour: number;
  ppPerHour: number;
  etcPerHour: Array<{
    etcName: string;
    etcId?: string;
    dropRate: number;
    perHour: number;
  }>;
}

export interface ScsBossSnapshot {
  dpm: number;
  killTimeSeconds: number | null;
}

export type ScsProgressionUnavailableReason = 'manual' | 'missing' | 'unsupported';

export interface ScsProgressionMetrics {
  metricKind: ScsMetricProfile['kind'];
  metricLabel: string;
  metricTitle: string;
  attackLabel: 'Watt' | 'Matt';
  supportsDpmImpact: boolean;
  currentValue: number;
  nextValue: number;
  gainValue: number;
  gainPercent: number;
  addedMainStat: number;
  addedAttackValue: number;
  farmingCurrent: ScsFarmingSnapshot | null;
  farmingNext: ScsFarmingSnapshot | null;
  farmingUnavailableReason: ScsProgressionUnavailableReason | null;
  bossCurrent: ScsBossSnapshot | null;
  bossNext: ScsBossSnapshot | null;
  bossUnavailableReason: ScsProgressionUnavailableReason | null;
}

function farmingSnapshot(
  state: AppState,
  rangeAvg: number,
): ScsFarmingSnapshot | null {
  const { character, bonuses, farming } = state;
  if (farming.dpmMode !== 'calculate') return null;

  const multipliers = calculateMultipliers(
    bonuses,
    'farming',
    character.critRate,
    character.critDamage,
  );
  const dpm = calculateDpm(rangeAvg, farming.skills, multipliers, 'farming');
  const selectedMob = MOBS.find((mob) => mob.id === farming.mobId) ?? null;
  const isCustom = farming.mobId === 'custom' || !selectedMob;
  const mobHp = isCustom ? toNum(farming.customMobHp) : selectedMob.hp;
  if (!(dpm.totalDpm > 0) || !(mobHp > 0)) return null;

  const customDropRate = toNum(farming.customEtcRate);
  const drops = isCustom
    ? farming.customEtcName.trim() || customDropRate > 0
      ? [
          {
            etcName: farming.customEtcName.trim() || 'Custom ETC',
            dropRate: customDropRate,
          },
        ]
      : []
    : selectedMob.drops;
  const noPp = !isCustom && selectedMob.location === 'Lionheart Castle';
  const overkill = estimateOverkillAdjustedDpm(dpm, multipliers, mobHp);
  const hyperEtcJobCount = Math.max(
    1,
    Math.floor(toNum(farming.hyperEtcJobCount) || 1),
  );
  const adjustedFarm = calculateFarming(
    overkill.adjustedDpm,
    mobHp,
    toNum(farming.expRate),
    toNum(farming.ppRate),
    toNum(farming.etcRate),
    drops,
    { noPp, hyperEtcJobCount },
  );

  return {
    dpm: overkill.adjustedDpm,
    kpm: adjustedFarm.kpm,
    killsPerHour: adjustedFarm.killsPerHour,
    expPerHour: adjustedFarm.expPerHour,
    ppPerHour: adjustedFarm.ppPerHour,
    etcPerHour: adjustedFarm.etcPerHour.map((drop) => ({
      etcName: drop.etcName,
      etcId: drop.etcId,
      dropRate: drop.dropRate,
      perHour: drop.perHour,
    })),
  };
}

function bossSnapshot(state: AppState, rangeAvg: number): ScsBossSnapshot | null {
  const { character, bonuses, boss } = state;
  if (boss.dpmMode !== 'calculate') return null;

  const multipliers = calculateMultipliers(
    bonuses,
    'boss',
    character.critRate,
    character.critDamage,
  );
  const dpm = calculateDpm(rangeAvg, boss.skills, multipliers, 'boss');
  if (!(dpm.totalDpm > 0)) return null;
  const bossHp = toNum(boss.bossHp);
  return {
    dpm: dpm.totalDpm,
    killTimeSeconds:
      bossHp > 0 ? estimateKillTimeSeconds(bossHp, dpm.totalDpm) : null,
  };
}

export function calculateScsProgressionMetrics(
  state: AppState,
  averageAttribute: number,
  averageAttack: number,
  slots: number,
  mode: SiteMode = 'ironman',
): ScsProgressionMetrics {
  const { character } = state;
  const classDef = getClassDef(character.classKey);
  const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
  const profile = createScsMetricProfile(character, classDef, weapon, mode);
  const projection = profile.project(averageAttribute, averageAttack, slots);

  if (!profile.supportsDpmImpact) {
    return {
      metricKind: profile.kind,
      metricLabel: profile.metricLabel,
      metricTitle: profile.metricTitle,
      attackLabel: profile.attackLabel,
      supportsDpmImpact: false,
      currentValue: projection.currentValue,
      nextValue: projection.nextValue,
      gainValue: projection.gainValue,
      gainPercent: projection.gainPercent,
      addedMainStat: projection.addedMainStat,
      addedAttackValue: projection.addedAttackValue,
      farmingCurrent: null,
      farmingNext: null,
      farmingUnavailableReason: 'unsupported',
      bossCurrent: null,
      bossNext: null,
      bossUnavailableReason: 'unsupported',
    };
  }

  const farmingCurrent =
    state.farming.dpmMode === 'calculate'
      ? farmingSnapshot(state, projection.currentValue)
      : null;
  const farmingNext =
    farmingCurrent !== null
      ? farmingSnapshot(state, projection.nextValue)
      : null;
  const farmingUnavailableReason: ScsProgressionUnavailableReason | null =
    farmingCurrent !== null
      ? null
      : state.farming.dpmMode === 'manual' || state.farming.dpmMode === 'kpm'
        ? 'manual'
        : 'missing';

  const bossCurrent =
    state.boss.dpmMode === 'calculate'
      ? bossSnapshot(state, projection.currentValue)
      : null;
  const bossNext =
    bossCurrent !== null ? bossSnapshot(state, projection.nextValue) : null;
  const bossUnavailableReason: ScsProgressionUnavailableReason | null =
    bossCurrent !== null
      ? null
      : state.boss.dpmMode === 'manual'
        ? 'manual'
        : 'missing';

  return {
    metricKind: profile.kind,
    metricLabel: profile.metricLabel,
    metricTitle: profile.metricTitle,
    attackLabel: profile.attackLabel,
    supportsDpmImpact: true,
    currentValue: projection.currentValue,
    nextValue: projection.nextValue,
    gainValue: projection.gainValue,
    gainPercent: projection.gainPercent,
    addedMainStat: projection.addedMainStat,
    addedAttackValue: projection.addedAttackValue,
    farmingCurrent,
    farmingNext,
    farmingUnavailableReason,
    bossCurrent,
    bossNext,
    bossUnavailableReason,
  };
}
