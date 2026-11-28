import {Currency, CurrencyBalance} from 'types';

import {
  CurrencyTab,
  formatHistoryTick,
  formatShare,
  getHistoryPoints,
  getTab,
  getTopHoldersShare,
  hasStats,
} from './utils';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('formatShare', () => {
  it('says what part of the total an amount is', () => {
    expect(formatShare(22025, 30000)).toBe('73.4%');
    expect(formatShare(300, 30000)).toBe('1%');
    expect(formatShare(30000, 30000)).toBe('100%');
  });

  it('does not round a small part down to nothing', () => {
    expect(formatShare(1, 1_000_000)).toBe('less than 0.1%');
  });

  it('has nothing to say without a total or an amount', () => {
    expect(formatShare(500, 0)).toBeNull();
    expect(formatShare(0, 30000)).toBeNull();
  });
});

describe('getHistoryPoints', () => {
  const now = new Date('2026-11-28T12:00:00Z').getTime();

  it('carries the last value on to the present', () => {
    const points = getHistoryPoints(
      [
        {date: '2026-03-01T12:00:00Z', value: 5},
        {date: '2026-03-27T12:00:00Z', value: 7},
      ],
      now,
    );

    expect(points).toEqual([
      {time: new Date('2026-03-01T12:00:00Z').getTime(), value: 5},
      {time: new Date('2026-03-27T12:00:00Z').getTime(), value: 7},
      {isNow: true, time: now, value: 7},
    ]);
  });

  it('has no points without values', () => {
    expect(getHistoryPoints([], now)).toEqual([]);
  });
});

describe('getTab', () => {
  it('reads the tab from the address', () => {
    expect(getTab(new URLSearchParams('tab=supply'))).toBe(CurrencyTab.SUPPLY);
    expect(getTab(new URLSearchParams('tab=whitepaper'))).toBe(CurrencyTab.WHITEPAPER);
  });

  it('opens the holders for anything else', () => {
    expect(getTab(new URLSearchParams(''))).toBe(CurrencyTab.HOLDERS);
    expect(getTab(new URLSearchParams('tab=minting'))).toBe(CurrencyTab.HOLDERS);
  });
});

describe('getTopHoldersShare', () => {
  const balances = [73.42, 3.43, 0.33, 0.32, 0.23, 0.17].map((percentage) => ({percentage}) as CurrencyBalance);

  it('adds up the shares of the largest holders', () => {
    expect(getTopHoldersShare(balances, 5)).toBeCloseTo(77.73);
    expect(getTopHoldersShare(balances, 1)).toBeCloseTo(73.42);
    expect(getTopHoldersShare(balances, 20)).toBeCloseTo(77.9);
  });

  it('never claims more than the whole supply', () => {
    const rounded = [60, 30, 10.004].map((percentage) => ({percentage}) as CurrencyBalance);
    expect(getTopHoldersShare(rounded, 3)).toBe(100);
  });
});

describe('hasStats', () => {
  it('tells a currency of the currencies API from one that arrived inside another object', () => {
    expect(hasStats({holder_count: 0, id: 7} as unknown as Currency)).toBe(true);
    expect(hasStats({id: 7} as Currency)).toBe(false);
  });
});

describe('formatHistoryTick', () => {
  const time = new Date(2026, 2, 27, 14, 5).getTime();

  it('shows the time of day for a short span, the day for a longer one and the month for a long one', () => {
    expect(formatHistoryTick(time, DAY_MS)).toMatch(/2:05/);
    expect(formatHistoryTick(time, 30 * DAY_MS)).toMatch(/Mar 27/);
    expect(formatHistoryTick(time, 400 * DAY_MS)).toMatch(/Mar 2026/);
  });
});
