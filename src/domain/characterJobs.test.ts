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

  it('applies Ironman Call of the Wild and Empress Prayer to every job without job buffs', () => {
    for (const jobId of ['shadower', 'bowmaster', 'corsair', 'buccaneer']) {
      expect(getCharacterAttackBuffs('ironman', jobId).map((buff) => buff.label)).toEqual([
        'Call of the Wild',
        "Empress's Prayer",
      ]);
      expect(
        calculateCharacterWeaponAttackMultiplier('ironman', jobId),
      ).toBeCloseTo(1.144, 6);
    }
  });

  it('applies Regular job attack buffs only to matching jobs', () => {
    expect(
      getCharacterAttackBuffs('regular', 'bowmaster').map((buff) => [
        buff.label,
        buff.percent,
      ]),
    ).toEqual([['Marksmanship', 25]]);
    expect(
      calculateCharacterWeaponAttackMultiplier('regular', 'bowmaster'),
    ).toBeCloseTo(1.25, 6);

    expect(
      getCharacterAttackBuffs('regular', 'corsair').map((buff) => [
        buff.label,
        buff.percent,
      ]),
    ).toEqual([['Jolly Roger', 20]]);
    expect(
      calculateCharacterWeaponAttackMultiplier('regular', 'corsair'),
    ).toBeCloseTo(1.2, 6);

    expect(
      getCharacterAttackBuffs('regular', 'buccaneer').map((buff) => [
        buff.label,
        buff.percent,
      ]),
    ).toEqual([['Crossbones', 15]]);
    expect(
      calculateCharacterWeaponAttackMultiplier('regular', 'buccaneer'),
    ).toBeCloseTo(1.15, 6);

    expect(getCharacterAttackBuffs('regular', 'shadower')).toEqual([]);
    expect(
      calculateCharacterWeaponAttackMultiplier('regular', 'shadower'),
    ).toBe(1);

    expect(
      getCharacterAttackBuffs('regular', 'wild-hunter').map((buff) => [
        buff.label,
        buff.percent,
      ]),
    ).toEqual([['Call of the Wild', 10]]);
    expect(
      calculateCharacterWeaponAttackMultiplier('regular', 'wild-hunter'),
    ).toBeCloseTo(1.1, 6);
    expect(
      getCharacterAttackBuffs('regular', 'dawn-warrior').map((buff) => [
        buff.label,
        buff.percent,
      ]),
    ).toEqual([["Empress's Prayer", 4]]);
    expect(
      calculateCharacterWeaponAttackMultiplier('regular', 'dawn-warrior'),
    ).toBeCloseTo(1.04, 6);
  });
});
