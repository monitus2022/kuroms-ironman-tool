import { describe, expect, it } from 'vitest';
import {
  getCharacterAttackBuffs,
  calculateCharacterWeaponAttackMultiplier,
} from './formula';
import {
  getCharacterJobOptions,
  getDefaultCharacterJobId,
  normalizeCharacterJobId,
} from './characterJobs';

describe('character jobs and automatic attack buffs', () => {
  it('lists job options per supported class and splits pirate jobs by class variant', () => {
    expect(getCharacterJobOptions('bowman').map((job) => job.id)).toEqual([
      'bowmaster',
      'marksman',
      'pathfinder',
      'wind-archer',
      'mercedes',
      'wild-hunter',
    ]);
    expect(getCharacterJobOptions('magician').map((job) => job.id)).toEqual([
      'fp-arch-mage',
      'il-arch-mage',
      'bishop',
      'blaze-wizard',
      'luminous',
      'battle-mage',
    ]);
    expect(getCharacterJobOptions('pirateMelee').map((job) => job.id)).toEqual([
      'buccaneer',
      'thunder-breaker',
      'shade',
    ]);
    expect(getCharacterJobOptions('pirateRanged').map((job) => job.id)).toEqual([
      'corsair',
      'cannoneer',
      'mechanic',
    ]);
  });

  it('derives default jobs from class and weapon, and normalizes invalid jobs', () => {
    expect(getDefaultCharacterJobId('magician', 'magician-wand')).toBe(
      'fp-arch-mage',
    );
    expect(getDefaultCharacterJobId('warrior', 'warrior-1h-sword')).toBe('hero');
    expect(getDefaultCharacterJobId('bowman', 'bowman-bow')).toBe('bowmaster');
    expect(getDefaultCharacterJobId('bowman', 'bowman-crossbow')).toBe('marksman');
    expect(getDefaultCharacterJobId('thief', 'thief-claw')).toBe('night-lord');
    expect(getDefaultCharacterJobId('thief', 'thief-dagger')).toBe('shadower');
    expect(getDefaultCharacterJobId('thief', 'thief-cane')).toBe('phantom');
    expect(getDefaultCharacterJobId('pirateMelee', 'pirate-knuckle')).toBe(
      'buccaneer',
    );
    expect(getDefaultCharacterJobId('pirateRanged', 'pirate-gun')).toBe('corsair');
    expect(getDefaultCharacterJobId('pirateRanged', 'pirate-hand-cannon')).toBe(
      'cannoneer',
    );
    expect(normalizeCharacterJobId('bowman', 'corsair', 'bowman-bow')).toBe(
      'bowmaster',
    );
    expect(normalizeCharacterJobId('bowman', 'marksman', 'bowman-bow')).toBe(
      'marksman',
    );
  });

  it('applies Ironman Call of the Wild + Empress Prayer and individual job buffs', () => {
    expect(
      getCharacterAttackBuffs('ironman', {
        jobId: 'shadower',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }).map((buff) => buff.label),
    ).toEqual(['Call of the Wild', "Empress's Prayer"]);
    expect(
      calculateCharacterWeaponAttackMultiplier('ironman', { jobId: 'shadower' }),
    ).toBeCloseTo(1.144, 6);

    expect(
      getCharacterAttackBuffs('ironman', {
        jobId: 'bowmaster',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }).map((buff) => [buff.label, buff.percent]),
    ).toEqual([
      ['Marksmanship', 25],
      ['Call of the Wild', 10],
      ["Empress's Prayer", 4],
    ]);
    expect(
      calculateCharacterWeaponAttackMultiplier('ironman', { jobId: 'bowmaster' }),
    ).toBeCloseTo(1.43, 6);
    expect(
      calculateCharacterWeaponAttackMultiplier('ironman', { jobId: 'corsair' }),
    ).toBeCloseTo(1.3728, 6);
    expect(
      calculateCharacterWeaponAttackMultiplier('ironman', { jobId: 'buccaneer' }),
    ).toBeCloseTo(1.3156, 6);
  });

  it('applies Magician percentage Magic ATT job buffs to the active attack multiplier', () => {
    expect(
      getCharacterAttackBuffs('ironman', {
        jobId: 'blaze-wizard',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }).map((buff) => [buff.label, buff.percent]),
    ).toEqual([
      ['Final Flame Elemental', 3],
      ['Call of the Wild', 10],
      ["Empress's Prayer", 4],
    ]);
    expect(
      calculateCharacterWeaponAttackMultiplier('ironman', {
        jobId: 'blaze-wizard',
      }),
    ).toBeCloseTo(1.144 * 1.03, 6);
    expect(
      getCharacterAttackBuffs('ironman', {
        jobId: 'battle-mage',
      }).map((buff) => [buff.label, buff.percent]),
    ).toEqual([
      ['Dark Aura', 7],
      ['Call of the Wild', 10],
      ["Empress's Prayer", 4],
    ]);
    expect(
      calculateCharacterWeaponAttackMultiplier('ironman', {
        jobId: 'battle-mage',
      }),
    ).toBeCloseTo(1.144 * 1.07, 6);
    expect(
      calculateCharacterWeaponAttackMultiplier('ironman', {
        jobId: 'fp-arch-mage',
      }),
    ).toBeCloseTo(1.144, 6);

    expect(
      getCharacterAttackBuffs('regular', {
        jobId: 'blaze-wizard',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }).map((buff) => [buff.label, buff.percent]),
    ).toEqual([
      ['Final Flame Elemental', 3],
      ['Echo of Hero', 4],
    ]);
    expect(
      calculateCharacterWeaponAttackMultiplier('regular', {
        jobId: 'blaze-wizard',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }),
    ).toBeCloseTo(1.03 * 1.04, 6);
    expect(
      calculateCharacterWeaponAttackMultiplier('regular', {
        jobId: 'battle-mage',
        hasCallOfTheWild: true,
        hasEmpressPrayer: true,
      }),
    ).toBeCloseTo(1.07 * 1.1 * 1.04, 6);
  });

  it('applies Regular individual job buffs and personal Echo of Hero, with Call overriding Echo', () => {
    expect(
      getCharacterAttackBuffs('regular', {
        jobId: 'bowmaster',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }).map((buff) => [buff.label, buff.percent]),
    ).toEqual([
      ['Marksmanship', 25],
      ['Echo of Hero', 4],
    ]);
    expect(
      calculateCharacterWeaponAttackMultiplier('regular', {
        jobId: 'bowmaster',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }),
    ).toBeCloseTo(1.25 * 1.04, 6);

    expect(
      getCharacterAttackBuffs('regular', {
        jobId: 'bowmaster',
        hasCallOfTheWild: true,
        hasEmpressPrayer: false,
      }).map((buff) => [buff.label, buff.percent]),
    ).toEqual([
      ['Marksmanship', 25],
      ['Call of the Wild', 10],
    ]);
    expect(
      calculateCharacterWeaponAttackMultiplier('regular', {
        jobId: 'bowmaster',
        hasCallOfTheWild: true,
        hasEmpressPrayer: true,
      }),
    ).toBeCloseTo(1.25 * 1.1 * 1.04, 6);

    expect(
      getCharacterAttackBuffs('regular', {
        jobId: 'corsair',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }).map((buff) => [buff.label, buff.percent]),
    ).toEqual([
      ['Jolly Roger', 20],
      ['Echo of Hero', 4],
    ]);
    expect(
      getCharacterAttackBuffs('regular', {
        jobId: 'buccaneer',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }).map((buff) => [buff.label, buff.percent]),
    ).toEqual([
      ['Crossbones', 15],
      ['Echo of Hero', 4],
    ]);

    expect(
      getCharacterAttackBuffs('regular', {
        jobId: 'shadower',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }).map((buff) => [buff.label, buff.percent]),
    ).toEqual([['Echo of Hero', 4]]);
    expect(
      calculateCharacterWeaponAttackMultiplier('regular', {
        jobId: 'shadower',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }),
    ).toBeCloseTo(1.04, 6);
    expect(
      getCharacterAttackBuffs('regular', {
        jobId: 'shadower',
        hasCallOfTheWild: true,
        hasEmpressPrayer: false,
      }).map((buff) => [buff.label, buff.percent]),
    ).toEqual([['Call of the Wild', 10]]);

    expect(
      getCharacterAttackBuffs('regular', {
        jobId: 'wild-hunter',
        hasCallOfTheWild: false,
        hasEmpressPrayer: false,
      }).map((buff) => buff.label),
    ).toEqual(['Echo of Hero']);
  });
});
