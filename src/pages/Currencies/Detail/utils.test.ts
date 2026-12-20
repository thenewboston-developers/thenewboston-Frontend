import {Currency, CurrencyActivity, CurrencyBalance, TradePriceHistory} from 'types';

import {
  CurrencyTab,
  formatHistoryTick,
  formatShare,
  getHistoryPoints,
  getPriceChange,
  getPricePoints,
  getPriceRangeOptions,
  getTab,
  getTopHoldersShare,
  groupActivityByDay,
  hasStats,
  mergeActivity,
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

describe('getPriceChange', () => {
  it('says how far the price moved, and which way', () => {
    expect(getPriceChange(116, 112)).toEqual({amount: -4, isUp: false, percent: '3.4%'});
    expect(getPriceChange(101, 133)).toEqual({amount: 32, isUp: true, percent: '31.7%'});
  });

  it('does not round a small move down to nothing', () => {
    expect(getPriceChange(100_000, 100_001)!.percent).toBe('less than 0.1%');
  });

  it('takes no percentage of a price of nothing', () => {
    expect(getPriceChange(0, 5)).toEqual({amount: 5, isUp: true, percent: null});
  });

  it('has nothing to say when the price did not move or is not known', () => {
    expect(getPriceChange(7, 7)).toBeNull();
    expect(getPriceChange(null, 7)).toBeNull();
    expect(getPriceChange(7, null)).toBeNull();
  });
});

describe('getPricePoints', () => {
  const now = new Date('2026-11-28T12:00:00Z').getTime();
  const history = {
    open: 5,
    points: [{date: '2026-11-27T12:00:00Z', price: 7}],
    start_date: '2026-11-21T12:00:00Z',
  } as TradePriceHistory;

  it('starts a stretch of time with the price it began at, and carries the last price on to the present', () => {
    expect(getPricePoints(history, now)).toEqual([
      {time: new Date('2026-11-21T12:00:00Z').getTime(), value: 5},
      {time: new Date('2026-11-27T12:00:00Z').getTime(), value: 7},
      {isNow: true, time: now, value: 7},
    ]);
  });

  it('draws a price that did not trade in the stretch as it stood', () => {
    expect(getPricePoints({...history, points: []}, now)).toEqual([
      {time: new Date('2026-11-21T12:00:00Z').getTime(), value: 5},
      {isNow: true, time: now, value: 5},
    ]);
  });

  it('starts the whole history with its first trade', () => {
    expect(getPricePoints({...history, open: null, start_date: null}, now)).toEqual([
      {time: new Date('2026-11-27T12:00:00Z').getTime(), value: 7},
      {isNow: true, time: now, value: 7},
    ]);
  });
});

describe('getPriceRangeOptions', () => {
  const now = new Date('2026-11-28T12:00:00Z').getTime();
  const labels = (firstTradeDate: string | null) => getPriceRangeOptions(firstTradeDate, now).map(({label}) => label);

  it('offers every stretch of time that is shorter than the trading history, and the whole of it', () => {
    expect(labels('2026-03-01T12:00:00Z')).toEqual(['24H', '7D', '30D', 'All']);
    expect(labels('2026-11-18T12:00:00Z')).toEqual(['24H', '7D', 'All']);
    expect(labels('2026-11-26T12:00:00Z')).toEqual(['24H', 'All']);
  });

  it('offers no choice where every stretch would show the same', () => {
    expect(labels('2026-11-28T09:00:00Z')).toEqual([]);
    expect(labels(null)).toEqual([]);
  });

  it('names each stretch the way a sentence says it', () => {
    expect(getPriceRangeOptions('2026-03-01T12:00:00Z', now).map(({name, value}) => [value, name])).toEqual([
      ['day', 'in the last 24 hours'],
      ['week', 'in the last 7 days'],
      ['month', 'in the last 30 days'],
      ['all', 'since the first trade'],
    ]);
  });
});

describe('getTab', () => {
  it('reads the tab from the address', () => {
    expect(getTab(new URLSearchParams('tab=supply'))).toBe(CurrencyTab.SUPPLY);
    expect(getTab(new URLSearchParams('tab=whitepaper'))).toBe(CurrencyTab.WHITEPAPER);
    expect(getTab(new URLSearchParams('tab=holders'))).toBe(CurrencyTab.HOLDERS);
  });

  it('opens the activity for anything else', () => {
    expect(getTab(new URLSearchParams(''))).toBe(CurrencyTab.ACTIVITY);
    expect(getTab(new URLSearchParams('tab=minting'))).toBe(CurrencyTab.ACTIVITY);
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

describe('groupActivityByDay', () => {
  const now = new Date(2026, 11, 20, 15, 0);
  const at = (id: string, date: Date) => ({id, timestamp: date.toISOString()}) as CurrencyActivity;

  it('puts what happened on one day under the name of that day, newest day first', () => {
    const groups = groupActivityByDay(
      [
        at('trade-3', new Date(2026, 11, 20, 12, 0)),
        at('post-2', new Date(2026, 11, 20, 9, 0)),
        at('mint-1', new Date(2026, 11, 19, 23, 0)),
        at('mint-0', new Date(2026, 8, 19, 8, 0)),
      ],
      now,
    );

    expect(groups.map(({items, label}) => [label, items.map(({id}) => id)])).toEqual([
      ['Today', ['trade-3', 'post-2']],
      ['Yesterday', ['mint-1']],
      ['September 19', ['mint-0']],
    ]);
  });

  it('has no days without activity', () => {
    expect(groupActivityByDay([], now)).toEqual([]);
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

describe('mergeActivity', () => {
  const item = (id: string, amount = 1) => ({amount, id}) as CurrencyActivity;

  it('puts what is new in front of what is shown, and shows nothing twice', () => {
    const merged = mergeActivity(
      [item('trade-2'), item('mint-1'), item('mint-0')],
      [item('trade-3'), item('trade-2', 5), item('mint-1')],
    );

    expect(merged.map(({id}) => id)).toEqual(['trade-3', 'trade-2', 'mint-1', 'mint-0']);
    // The newly read record is the one that is kept
    expect(merged[1].amount).toBe(5);
  });
});
