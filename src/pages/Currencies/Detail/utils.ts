import {Currency, CurrencyBalance, CurrencyListing} from 'types';

export enum CurrencyTab {
  HOLDERS = 'holders',
  ORDER_BOOK = 'order-book',
  SUPPLY = 'supply',
  WHITEPAPER = 'whitepaper',
}

// A value at a moment, as the history charts draw it
export interface HistoryPoint {
  // Marks the point that extends the last known value to the present
  isNow?: boolean;
  time: number;
  value: number;
}

export const TAB_PARAM = 'tab';

const DAY_MS = 24 * 60 * 60 * 1000;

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

// Anything the address does not say, or says wrong, opens the holders
export const getTab = (params: URLSearchParams): CurrencyTab => {
  const tab = params.get(TAB_PARAM) as CurrencyTab;
  return Object.values(CurrencyTab).includes(tab) ? tab : CurrencyTab.HOLDERS;
};

// The share of the supply that the largest holders have between them, in percent. The balances arrive largest first
export const getTopHoldersShare = (balances: CurrencyBalance[], count: number): number => {
  return Math.min(
    balances.slice(0, count).reduce((total, {percentage}) => total + percentage, 0),
    100,
  );
};

// A currency that came from the currencies API has its figures, one that arrived inside another object does not
export const hasStats = (currency: Currency): currency is CurrencyListing => 'holder_count' in currency;
