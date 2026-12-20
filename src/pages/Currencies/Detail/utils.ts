import {getDayLabel} from 'pages/Wallets/Home/utils';
import {Currency, CurrencyActivity, CurrencyBalance, CurrencyListing, TradePriceHistory, TradePriceRange} from 'types';

export enum CurrencyTab {
  ACTIVITY = 'activity',
  HOLDERS = 'holders',
  ORDER_BOOK = 'order-book',
  SUPPLY = 'supply',
  WHITEPAPER = 'whitepaper',
}

// The activity of one day, under the name of the day
export interface ActivityGroup {
  items: CurrencyActivity[];
  label: string;
}

// A value at a moment, as the history charts draw it
export interface HistoryPoint {
  // Marks the point that extends the last known value to the present
  isNow?: boolean;
  time: number;
  value: number;
}

// How far a price moved between two moments
export interface PriceChange {
  amount: number;
  isUp: boolean;
  // Null when the price started from nothing, which no percentage can be taken of
  percent: string | null;
}

// A stretch of time the price history can be limited to
export interface PriceRangeOption {
  // On its button
  label: string;
  // In a sentence
  name: string;
  value: TradePriceRange;
}

// The tab a currency opens with, which the address does not have to name
export const DEFAULT_TAB = CurrencyTab.ACTIVITY;

export const TAB_PARAM = 'tab';

const DAY_MS = 24 * 60 * 60 * 1000;

const ALL_RANGE_OPTION: PriceRangeOption = {label: 'All', name: 'since the first trade', value: 'all'};

const RANGE_OPTIONS: (PriceRangeOption & {duration: number})[] = [
  {duration: DAY_MS, label: '24H', name: 'in the last 24 hours', value: 'day'},
  {duration: 7 * DAY_MS, label: '7D', name: 'in the last 7 days', value: 'week'},
  {duration: 30 * DAY_MS, label: '30D', name: 'in the last 30 days', value: 'month'},
];

// A short span shows the days, a long one the months
export const formatHistoryTick = (time: number, spanMs: number): string => {
  const date = new Date(time);

  if (spanMs <= 2 * DAY_MS) return date.toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'});
  if (spanMs <= 120 * DAY_MS) return date.toLocaleDateString(undefined, {day: 'numeric', month: 'short'});
  return date.toLocaleDateString(undefined, {month: 'short', year: 'numeric'});
};

// What part of the total an amount is, null where there is no total to be a part of
export const formatShare = (amount: number, total: number): string | null => {
  if (total <= 0 || amount <= 0) return null;

  const share = Math.min((amount / total) * 100, 100);
  if (share < 0.1) return 'less than 0.1%';
  return `${Number(share.toFixed(1))}%`;
};

// A value holds until the next one replaces it, so the last one is carried on to the present
export const getHistoryPoints = (values: {date: string; value: number}[], now: number = Date.now()): HistoryPoint[] => {
  const points: HistoryPoint[] = values.map(({date, value}) => ({time: new Date(date).getTime(), value}));
  const last = points[points.length - 1];

  if (last && now > last.time) points.push({isNow: true, time: now, value: last.value});

  return points;
};

// How far the price moved, null when it did not move or when one of the two prices is not known
export const getPriceChange = (from: number | null, to: number | null): PriceChange | null => {
  if (from === null || to === null || from === to) return null;

  const amount = to - from;
  let percent: string | null = null;

  if (from > 0) {
    const share = (Math.abs(amount) / from) * 100;
    percent = share < 0.1 ? 'less than 0.1%' : `${Number(share.toFixed(1)).toLocaleString()}%`;
  }

  return {amount, isUp: amount > 0, percent};
};

// The price over the stretch of time of a history. The price the stretch began with holds until its first trade
export const getPricePoints = (history: TradePriceHistory, now: number = Date.now()): HistoryPoint[] => {
  const values = history.points.map(({date, price}) => ({date, value: price}));

  if (history.open !== null && history.start_date) values.unshift({date: history.start_date, value: history.open});

  return getHistoryPoints(values, now);
};

// The stretches of time on offer. One that reaches back further than the first trade would show nothing that the
// whole history does not, so a currency that is new to trading has none to choose from
export const getPriceRangeOptions = (firstTradeDate: string | null, now: number = Date.now()): PriceRangeOption[] => {
  if (!firstTradeDate) return [];

  const age = now - new Date(firstTradeDate).getTime();
  const options = RANGE_OPTIONS.filter(({duration}) => duration < age).map(({label, name, value}) => ({
    label,
    name,
    value,
  }));

  return options.length ? [...options, ALL_RANGE_OPTION] : [];
};

// Anything the address does not say, or says wrong, opens the activity
export const getTab = (params: URLSearchParams): CurrencyTab => {
  const tab = params.get(TAB_PARAM) as CurrencyTab;
  return Object.values(CurrencyTab).includes(tab) ? tab : DEFAULT_TAB;
};

// The share of the supply that the largest holders have between them, in percent. The balances arrive largest first
export const getTopHoldersShare = (balances: CurrencyBalance[], count: number): number => {
  return Math.min(
    balances.slice(0, count).reduce((total, {percentage}) => total + percentage, 0),
    100,
  );
};

// The activity arrives newest first, so each day is one unbroken run
export const groupActivityByDay = (activity: CurrencyActivity[], now: Date = new Date()): ActivityGroup[] => {
  const groups: ActivityGroup[] = [];

  for (const item of activity) {
    const label = getDayLabel(new Date(item.timestamp), now);
    const lastGroup = groups[groups.length - 1];

    if (lastGroup?.label === label) {
      lastGroup.items.push(item);
    } else {
      groups.push({items: [item], label});
    }
  }

  return groups;
};

// A currency that came from the currencies API has its figures, one that arrived inside another object does not
export const hasStats = (currency: Currency): currency is CurrencyListing => 'holder_count' in currency;

// Newly fetched activity goes in front of what is already shown, without repeating any of it
export const mergeActivity = (current: CurrencyActivity[], latest: CurrencyActivity[]): CurrencyActivity[] => {
  const latestIds = new Set(latest.map(({id}) => id));
  return [...latest, ...current.filter(({id}) => !latestIds.has(id))];
};
