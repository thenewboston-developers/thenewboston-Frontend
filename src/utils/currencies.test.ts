import {formatAmount, isNewCurrency} from './currencies';

describe('formatAmount', () => {
  it('writes out everything below a million', () => {
    expect(formatAmount(0)).toBe('0');
    expect(formatAmount(30000)).toBe('30,000');
    expect(formatAmount(999999)).toBe('999,999');
  });

  it('rounds the large amounts', () => {
    expect(formatAmount(1_000_000)).toBe('1M');
    expect(formatAmount(1_540_000)).toBe('1.5M');
    expect(formatAmount(1_000_000_000)).toBe('1B');
  });
});

describe('isNewCurrency', () => {
  const now = new Date('2026-11-28T12:00:00Z');

  it('is true for the first thirty days', () => {
    expect(isNewCurrency('2026-11-28T11:00:00Z', now)).toBe(true);
    expect(isNewCurrency('2026-10-30T12:00:00Z', now)).toBe(true);
    expect(isNewCurrency('2026-10-28T12:00:00Z', now)).toBe(false);
    expect(isNewCurrency(new Date('2025-06-14T00:00:00Z'), now)).toBe(false);
  });
});
