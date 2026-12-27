import { describe, expect, it } from 'vitest';
import {
  DEFAULT_BOSS_TIME_LIMIT_MINUTES,
  formatBossTimeLimit,
  getBossTimeLimitMinutes,
  getBossTimeLimitSeconds,
} from './bossTime';

describe('boss time limit', () => {
  it('defaults to 20 minutes when blank or invalid', () => {
    expect(DEFAULT_BOSS_TIME_LIMIT_MINUTES).toBe(20);
    expect(getBossTimeLimitMinutes('')).toBe(20);
    expect(getBossTimeLimitMinutes(0)).toBe(20);
    expect(getBossTimeLimitSeconds('')).toBe(1200);
    expect(getBossTimeLimitSeconds(25)).toBe(1500);
  });

  it('formats the limit for results labels', () => {
    expect(formatBossTimeLimit(1200)).toBe('20m');
    expect(formatBossTimeLimit(1500)).toBe('25m');
    expect(formatBossTimeLimit(90)).toBe('1m 30s');
    expect(formatBossTimeLimit(30)).toBe('30s');
  });
});
