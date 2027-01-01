import { getClassDef, getWeaponWithMultiplier } from '../data/classes';
import { MOBS } from '../data/mobs';
import {
  calculateDpm,
  calculateMultipliers,
  estimateOverkillAdjustedDpm,
} from './calculator';
import { calculateFarming, calculateFarmingFromKpm } from './farming';
import { calculateDamageRange, toNum } from './formula';
import type { AppState } from './types';

export type SavedFarmingRateBasis =
  | 'overkill-adjusted'
  | 'theoretical'
  | 'manual'
  | 'manual-kpm'
  | 'unavailable';

export interface SavedFarmingRate {
  ppPerHour: number;
  expPerHour: number;
  basis: SavedFarmingRateBasis;
  label: string;
}

function basisLabel(basis: SavedFarmingRateBasis): string {
  switch (basis) {
    case 'overkill-adjusted':
      return 'overkill-adjusted';
    case 'theoretical':
      return 'theoretical';
    case 'manual':
      return 'manual DPM';
    case 'manual-kpm':
      return 'manual KPM';
    default:
      return 'unavailable';
  }
}

/**
 * Saved Farming Calculator rates used by SCS planning. Uses the same
 * overkill-adjusted estimate shown in Farming Results when available, falling
 * back to manual DPM or the theoretical calculation.
 */
export function getSavedFarmingRate(state: AppState): SavedFarmingRate {
  const { character, bonuses, farming } = state;
  const classDef = getClassDef(character.classKey);
  const weapon = getWeaponWithMultiplier(character.classKey, character.weaponId);
  const range = calculateDamageRange(
    character.stats,
    classDef,
    weapon.multiplier,
    toNum(character.weaponAttack),
    toNum(character.masteryPercent),
  );
  const multipliers = calculateMultipliers(
    bonuses,
    'farming',
    character.critRate,
    character.critDamage,
  );
  const dpm = calculateDpm(range.avg, farming.skills, multipliers, 'farming');
  const selectedMob = MOBS.find((mob) => mob.id === farming.mobId) ?? null;
  const isCustom = farming.mobId === 'custom' || !selectedMob;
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
  const mobHp = isCustom ? toNum(farming.customMobHp) : selectedMob.hp;
  const noPp = !isCustom && selectedMob.location === 'Lionheart Castle';
  const isManual = farming.dpmMode === 'manual';
  const isKpm = farming.dpmMode === 'kpm';
  const overkill =
    !isManual && !isKpm && mobHp > 0 && dpm.totalDpm > 0
      ? estimateOverkillAdjustedDpm(dpm, multipliers, mobHp)
      : null;
  const effectiveDpm = isManual
    ? toNum(farming.manualDpm)
    : overkill
      ? overkill.adjustedDpm
      : dpm.totalDpm;
  const hyperEtcJobCount = Math.max(
    1,
    Math.floor(toNum(farming.hyperEtcJobCount) || 1),
  );
  const farm = isKpm
    ? calculateFarmingFromKpm(
        toNum(farming.manualKpm),
        mobHp,
        toNum(farming.expRate),
        toNum(farming.ppRate),
        toNum(farming.etcRate),
        drops,
        { noPp, hyperEtcJobCount },
      )
    : calculateFarming(
        effectiveDpm,
        mobHp,
        toNum(farming.expRate),
        toNum(farming.ppRate),
        toNum(farming.etcRate),
        drops,
        { noPp, hyperEtcJobCount },
      );
  const hasRate =
    Number.isFinite(farm.ppPerHour) &&
    Number.isFinite(farm.expPerHour) &&
    (farm.ppPerHour > 0 || farm.expPerHour > 0);
  const basis: SavedFarmingRateBasis = !hasRate
    ? 'unavailable'
    : isKpm
      ? 'manual-kpm'
      : isManual
        ? 'manual'
        : overkill
          ? 'overkill-adjusted'
          : 'theoretical';

  return {
    ppPerHour: hasRate && farm.ppPerHour > 0 ? farm.ppPerHour : 0,
    expPerHour: hasRate && farm.expPerHour > 0 ? farm.expPerHour : 0,
    basis,
    label: basisLabel(basis),
  };
}
