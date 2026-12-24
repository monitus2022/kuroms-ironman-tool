import { describe, expect, it } from 'vitest';
import { formatHours, formatSharePercent, formatShortNumber } from './format';

describe('formatShortNumber', () => {
  it('formats large numbers with short suffixes', () => {
    expect(formatShortNumber(202_499_258_191)).toBe('202b');
    expect(formatShortNumber(202_499_258)).toBe('202m');
    expect(formatShortNumber(1_234_567)).toBe('1.23m');
    expect(formatShortNumber(12_345)).toBe('12.3k');
    expect(formatShortNumber(1_250_000_000_000)).toBe('1.25t');
    expect(formatShortNumber(2_800_000_000)).toBe('2.8b');
    expect(formatShortNumber(1_500_000_000)).toBe('1.5b');
    expect(formatShortNumber(3_642_498_476)).toBe('3.64b');
    expect(formatShortNumber(999_999)).toBe('1m');
  });

  it('formats contribution percentages', () => {
    expect(formatSharePercent(25, 100)).toBe('25%');
    expect(formatSharePercent(1, 3)).toBe('33.33%');
    expect(formatSharePercent(100, 100)).toBe('100%');
    expect(formatSharePercent(10, 0)).toBe('—');
  });

  it('formats estimate times under an hour as minutes', () => {
    expect(formatHours(0.5)).toBe('30 minutes');
    expect(formatHours(0.25)).toBe('15 minutes');
    expect(formatHours(1 / 60)).toBe('1 minute');
    expect(formatHours(1)).toBe('1 hour');
    expect(formatHours(1.5)).toBe('1.5 hours');
    expect(formatHours(null)).toBe('—');
  });

  it('keeps small values unchanged', () => {
    expect(formatShortNumber(999)).toBe('999');
    expect(formatShortNumber(0)).toBe('0');
    expect(formatShortNumber(Number.NaN)).toBe('—');
  });
});
