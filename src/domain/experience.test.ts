import { describe, expect, it } from 'vitest';
import { EXPERIENCE_TABLE } from '../data/experience';
import {
  calculateLevelProgress,
  parseExperienceCsv,
} from './experience';

describe('experience table and leveling progress', () => {
  it('parses the experience CSV and preserves level ordering', () => {
    expect(EXPERIENCE_TABLE).toHaveLength(300);
    expect(EXPERIENCE_TABLE[0]).toMatchObject({
      level: 1,
      expToNext: 15,
      cumulativeExp: 15,
    });
    expect(EXPERIENCE_TABLE[199]).toMatchObject({
      level: 200,
      expToNext: 1_697_021_059,
    });
    expect(EXPERIENCE_TABLE[200]?.level).toBe(201);
    expect(EXPERIENCE_TABLE[279]).toMatchObject({
      level: 280,
      expToNext: 486_093_018_889,
      source: 'estimated_7.3pct',
    });
    expect(EXPERIENCE_TABLE[298]).toMatchObject({
      level: 299,
      expToNext: 1_863_560_881_469,
    });
    expect(EXPERIENCE_TABLE[299]).toMatchObject({
      level: 300,
      expToNext: null,
    });
    expect(parseExperienceCsv('level,exp_to_next,cumulative_exp,source\n1,15,15,x')).toHaveLength(1);
  });

  it('keeps upper-level EXP requirements on a smooth monotonic curve', () => {
    for (let index = 278; index < 298; index += 1) {
      const current = EXPERIENCE_TABLE[index].expToNext!;
      const next = EXPERIENCE_TABLE[index + 1].expToNext!;
      const ratio = next / current;
      expect(ratio).toBeGreaterThan(1.07);
      expect(ratio).toBeLessThan(1.076);
      expect(EXPERIENCE_TABLE[index + 1].cumulativeExp).toBeGreaterThan(
        EXPERIENCE_TABLE[index].cumulativeExp,
      );
    }
  });

  it('carries excess EXP across multiple levels', () => {
    const result = calculateLevelProgress(
      { currentLevel: 1, currentExpPercent: 0, gainedExp: 106 },
      EXPERIENCE_TABLE,
    );
    expect(result).not.toBeNull();
    expect(result!.finalLevel).toBe(4);
    expect(result!.finalExpPercent).toBe(0);
    expect(result!.levelsGained).toBe(3);
    expect(result!.maxLevelReached).toBe(false);
  });

  it('tracks partial current EXP percentage and multi-level progress', () => {
    const result = calculateLevelProgress(
      { currentLevel: 1, currentExpPercent: 50, gainedExp: 10 },
      EXPERIENCE_TABLE,
    );
    expect(result).not.toBeNull();
    expect(result!.finalLevel).toBe(2);
    expect(result!.finalExpPercent).toBeCloseTo((2.5 / 34) * 100, 6);
    expect(result!.expRemainingToNextLevel).toBeCloseTo(31.5, 6);
  });

  it('crosses high-level thresholds using exact/estimated table values', () => {
    const result = calculateLevelProgress(
      { currentLevel: 200, currentExpPercent: 50, gainedExp: 1_000_000_000 },
      EXPERIENCE_TABLE,
    );
    expect(result).not.toBeNull();
    expect(result!.finalLevel).toBe(201);
    expect(result!.finalExpPercent).toBeCloseTo(
      ((1_697_021_059 * 0.5 + 1_000_000_000 - 1_697_021_059) / 1_820_000_000) *
        100,
      6,
    );
  });

  it('handles 100% current EXP and the level 300 cap', () => {
    const levelUp = calculateLevelProgress(
      { currentLevel: 1, currentExpPercent: 100, gainedExp: 0 },
      EXPERIENCE_TABLE,
    );
    expect(levelUp?.finalLevel).toBe(2);
    expect(levelUp?.finalExpPercent).toBe(0);

    const max = calculateLevelProgress(
      { currentLevel: 300, currentExpPercent: 50, gainedExp: 1_000_000 },
      EXPERIENCE_TABLE,
    );
    expect(max?.finalLevel).toBe(300);
    expect(max?.maxLevelReached).toBe(true);
    expect(max?.finalExpPercent).toBe(0);

    const reachedMax = calculateLevelProgress(
      { currentLevel: 299, currentExpPercent: 0, gainedExp: 1_863_560_881_469 },
      EXPERIENCE_TABLE,
    );
    expect(reachedMax?.finalLevel).toBe(300);
    expect(reachedMax?.maxLevelReached).toBe(true);
  });

  it('rejects invalid inputs', () => {
    expect(
      calculateLevelProgress(
        { currentLevel: 0, currentExpPercent: 0, gainedExp: 1 },
        EXPERIENCE_TABLE,
      ),
    ).toBeNull();
    expect(
      calculateLevelProgress(
        { currentLevel: 100, currentExpPercent: 101, gainedExp: 1 },
        EXPERIENCE_TABLE,
      ),
    ).toBeNull();
    expect(
      calculateLevelProgress(
        { currentLevel: 100, currentExpPercent: 0, gainedExp: -1 },
        EXPERIENCE_TABLE,
      ),
    ).toBeNull();
  });
});
