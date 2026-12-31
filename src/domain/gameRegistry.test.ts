import { describe, expect, it } from 'vitest';
import {
  GAME_MANIFEST,
  getClassJobLineIds,
  getEquipmentSlotDefinition,
  getJobLineForJobId,
  getJobStatProfileForJob,
  getSupportCapability,
  getSupportStatus,
  getWeaponTypeForItemId,
  validateGameRegistries,
} from './gameRegistry';

describe('bundled game registries', () => {
  it('validates schema/references/statuses', () => {
    expect(validateGameRegistries()).toEqual([]);
    expect(GAME_MANIFEST.schemaVersion).toBe(1);
  });

  it('maps jobs and stat profiles without changing known legacy behavior', () => {
    expect(getJobLineForJobId(422)?.id).toBe('shadower');
    expect(getClassJobLineIds('magician')).toEqual([
      'fp-arch-mage',
      'il-arch-mage',
      'bishop',
      'blaze-wizard',
      'luminous',
      'battle-mage',
    ]);
    expect(getJobStatProfileForJob(422)).toEqual({
      primary: 'luk',
      secondary: ['dex'],
      attack: 'watk',
    });
    expect(getJobStatProfileForJob(522)).toEqual({
      primary: 'dex',
      secondary: ['str'],
      attack: 'watk',
    });
    expect(getJobStatProfileForJob(112)).toEqual({
      primary: 'str',
      secondary: ['dex'],
      attack: 'watk',
    });
    // Legacy behavior: non-classic job lines have no hardcoded profile and
    // fall back to card-stat inference until explicitly filled in.
    expect(getJobStatProfileForJob(1212)).toBeNull();
    expect(getJobStatProfileForJob(100)).toEqual({
      primary: 'str',
      secondary: ['dex'],
      attack: 'watk',
    });
  });

  it('maps weapon types, Magician spell-power weapons, slots, and support status', () => {
    expect(getWeaponTypeForItemId(1452205)).toMatchObject({
      id: 'bow',
      multiplier: 3.4,
    });
    expect(getWeaponTypeForItemId(1332032)).toMatchObject({
      id: 'dagger',
      multiplier: 3.6,
    });
    expect(getWeaponTypeForItemId(1372177)).toMatchObject({
      id: 'wand',
      spellPowerOnly: true,
      multiplier: null,
    });
    expect(getWeaponTypeForItemId(999999)).toBeNull();
    expect(getEquipmentSlotDefinition('faceAcc')?.label).toBe('Face Accessory');
    expect(getEquipmentSlotDefinition('newSlot')).toBeNull();
    expect(getSupportStatus('calculated-dpm', 'shadower')).toBeNull();
    expect(getSupportStatus('calculated-dpm', 'thief')).toBe('legacy');
    expect(getSupportStatus('calculated-dpm', 'magician')).toBe('unsupported');
    expect(getSupportCapability('calculated-dpm')?.status).toBe('legacy');
    expect(getSupportStatus('manual-dpm', 'magician')).toBe('supported');
    expect(getSupportStatus('v-matrix', 'magician')).toBe('unknown');
  });
});
