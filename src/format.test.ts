import { describe, expect, it } from 'vitest';
import { formatSharePercent, formatShortNumber } from './format';

describe('formatShortNumber', () => {
  it('formats large numbers with short suffixes', () => {
    expect(formatShortNumber(202_499_258_191)).toBe('202b');
    expect(formatShortNumber(202_499_258)).toBe('202m');
    expect(formatShortNumber(1_234_567)).toBe('1m');
    expect(formatShortNumber(12_345)).toBe('12k');
    expect(formatShortNumber(1_250_000_000_000)).toBe('1t');
  });

  it('formats contribution percentages', () => {
    expect(formatSharePercent(25, 100)).toBe('25%');
    expect(formatSharePercent(1, 3)).toBe('33.33%');
    expect(formatSharePercent(100, 100)).toBe('100%');
    expect(formatSharePercent(10, 0)).toBe('—');
  });

  it('keeps small values unchanged', () => {
    expect(formatShortNumber(999)).toBe('999');
    expect(formatShortNumber(0)).toBe('0');
    expect(formatShortNumber(Number.NaN)).toBe('—');
  });
});
