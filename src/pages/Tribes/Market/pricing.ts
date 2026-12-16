// What the Marketplace works out from the price board: how far a good's price has moved over a stretch of time, the
// line its chart draws, the goods that moved the most, and what is offered and asked for a good right now. Prices are
// whole TNB, and a price holds until the next trade changes it.

import {TribesListing, TribesPriceBoard, TribesPriceCandle, TribesPriceItem} from 'types/tribes';

import {count} from '../common';

export type PriceSort = 'fall' | 'item' | 'price' | 'rise' | 'traded';
export type Range = 'all' | 'day' | 'days';
export type Trend = 'down' | 'flat' | 'up';

export interface Point {
  price: number;
  // Seconds since 1970, as the board counts its spans
  time: number;
}

// A good's price over one stretch of time
export interface PriceWindow {
  candles: TribesPriceCandle[];
  // Whether the good had a price before the stretch began. Otherwise its first trade falls inside the stretch.
  carried: boolean;
  change: number;
  end: number;
  // Null when nothing was traded in the stretch
  high: number | null;
  low: number | null;
  // Units traded in the stretch
  quantity: number;
  // The price the stretch opened at: the last trade before it, or the first trade in it
  reference: number;
  start: number;
  // TNB the trades moved
  volume: number;
}

export interface Quote {
  listings: number;
  price: number | null;
  quantity: number;
}

export const DAY = 86400;

export const PRICE_SORTS: {id: PriceSort; text: string}[] = [
  {id: 'item', text: 'Item'},
  {id: 'rise', text: 'Biggest rise'},
  {id: 'fall', text: 'Biggest fall'},
  {id: 'traded', text: 'Most traded'},
  {id: 'price', text: 'Highest price'},
];

// The stretches a price is told over. `text` finishes "over …" and `title` heads a column.
export const RANGES: {id: Range; seconds: number | null; short: string; text: string; title: string}[] = [
  {id: 'day', seconds: DAY, short: '24H', text: 'the past 24 hours', title: '24h'},
  {id: 'days', seconds: 3 * DAY, short: '3D', text: 'the past 3 days', title: '3d'},
  {id: 'all', seconds: null, short: 'All', text: 'the whole tournament', title: 'all'},
];

// What the last and the first trade of a span of the history were made at
const closingPrice = (candle: TribesPriceCandle) => candle[4];
const openingPrice = (candle: TribesPriceCandle) => candle[1];

const seconds = (value: string) => Math.floor(new Date(value).getTime() / 1000);

// The highest asking price that is still the best one to sell into, or the lowest offer to buy from
const quote = (listings: TribesListing[], item: string, kind: 'buy' | 'sell'): Quote => {
  const open = listings.filter((listing) => listing.item === item && listing.kind === kind && listing.quantity > 0);
  const prices = open.map((listing) => listing.price);
  let price: number | null = null;
  if (prices.length) price = kind === 'sell' ? Math.min(...prices) : Math.max(...prices);
  return {listings: open.length, price, quantity: open.reduce((sum, listing) => sum + listing.quantity, 0)};
};

// What a good can be bought for right now: the cheapest open offer
export const bestOffer = (listings: TribesListing[], item: string) => quote(listings, item, 'sell');

// What a good can be sold for right now: the best paid open buy order
export const bestRequest = (listings: TribesListing[], item: string) => quote(listings, item, 'buy');

// "+3 TNB", "−3 TNB" or "0 TNB"
export const changeText = (change: number) => {
  if (!change) return '0 TNB';
  return `${change > 0 ? '+' : '−'}${count(Math.abs(change))} TNB`;
};

// How far a price moved from where it stood, in percent
export const percent = (change: number, reference: number) => (reference > 0 ? (change / reference) * 100 : 0);

// "12.5%" for a small move and "125%" for a large one, always without a sign: the arrow beside it gives the direction
export const percentText = (value: number) => {
  const size = Math.abs(value);
  if (size >= 1000) return '999%+';
  if (size >= 10 || Number.isInteger(size)) return `${Math.round(size)}%`;
  return `${size.toFixed(1)}%`;
};

export const trendOf = (change: number): Trend => {
  if (change > 0) return 'up';
  return change < 0 ? 'down' : 'flat';
};

// "up 3 TNB (50%)", as a screen reader says a change
export const changeLabel = (change: number, reference: number) => {
  if (!change) return 'unchanged';
  return `${change > 0 ? 'up' : 'down'} ${count(Math.abs(change))} TNB (${percentText(percent(change, reference))})`;
};

// The stretches worth offering: one as long as the tournament has run says no more than the whole of it does
export const rangesFor = (board: TribesPriceBoard, startsAt: string) => {
  const elapsed = seconds(board.as_of) - seconds(startsAt);
  return RANGES.filter((range) => range.seconds === null || range.seconds < elapsed);
};

// A good's price over a stretch that ends at the board's moment. The whole tournament begins when the tournament did,
// so every good is drawn over the same days.
export const priceWindow = (
  board: TribesPriceBoard,
  item: TribesPriceItem,
  range: Range,
  startsAt: string,
): PriceWindow => {
  const end = seconds(board.as_of);
  const length = RANGES.find((entry) => entry.id === range)?.seconds ?? null;
  const first = item.candles[0];
  if (length === null) {
    const reference = first ? first[1] : item.last;
    return {
      candles: item.candles,
      carried: false,
      change: item.last - reference,
      end,
      high: item.high,
      low: item.low,
      quantity: item.quantity,
      reference,
      start: Math.min(seconds(startsAt), first ? first[0] : end),
      volume: item.volume,
    };
  }
  const start = end - length;
  const candles = item.candles.filter((candle) => candle[0] + board.interval > start);
  const before = item.candles.filter((candle) => candle[0] + board.interval <= start);
  let reference = item.last;
  if (before.length) reference = closingPrice(before[before.length - 1]);
  else if (candles.length) reference = openingPrice(candles[0]);
  const stretch: PriceWindow = {
    candles,
    carried: before.length > 0,
    change: item.last - reference,
    end,
    high: candles.length ? Math.max(...candles.map((candle) => candle[2])) : null,
    low: candles.length ? Math.min(...candles.map((candle) => candle[3])) : null,
    quantity: candles.reduce((sum, candle) => sum + candle[5], 0),
    reference,
    start,
    volume: candles.reduce((sum, candle) => sum + candle[6], 0),
  };
  // The server counts the last day to the second, which the spans of the history cannot
  if (range === 'day')
    return {
      ...stretch,
      change: item.change,
      high: item.day.high,
      low: item.day.low,
      quantity: item.day.quantity,
      reference: item.reference,
      volume: item.day.volume,
    };
  return stretch;
};

// The corners of the line a chart draws: the price the stretch opened at, each span's closing price from the moment
// the span began, and the last price carried to the end. Nothing is known about a good before its first trade, so
// the line of a good first traded inside the stretch begins at that trade.
export const pricePoints = (stretch: PriceWindow): Point[] => {
  const points: Point[] = [];
  const [first] = stretch.candles;
  if (stretch.carried) points.push({price: stretch.reference, time: stretch.start});
  else if (first) points.push({price: first[1], time: Math.max(first[0], stretch.start)});
  stretch.candles.forEach((candle) => points.push({price: candle[4], time: Math.max(candle[0], stretch.start)}));
  const last = points[points.length - 1];
  if (last && last.time < stretch.end) points.push({price: last.price, time: stretch.end});
  return points;
};

// The goods whose price moved over the last day, the largest move first, then every other traded good by the TNB it
// moved
export const movers = (board: TribesPriceBoard) =>
  [...board.items].sort(
    (a, b) =>
      Math.abs(percent(b.change, b.reference)) - Math.abs(percent(a.change, a.reference)) ||
      b.day.volume - a.day.volume ||
      a.item.localeCompare(b.item),
  );

// The market's last day in a few numbers: what changed hands, and the goods that rose and fell the most
export const pulse = (board: TribesPriceBoard) => {
  const moved = (item: TribesPriceItem) => percent(item.change, item.reference);
  const risers = board.items.filter((item) => item.change > 0).sort((a, b) => moved(b) - moved(a));
  const fallers = board.items.filter((item) => item.change < 0).sort((a, b) => moved(a) - moved(b));
  return {
    faller: fallers[0] as TribesPriceItem | undefined,
    quantity: board.items.reduce((sum, item) => sum + item.day.quantity, 0),
    riser: risers[0] as TribesPriceItem | undefined,
    trades: board.items.reduce((sum, item) => sum + item.day.trades, 0),
    volume: board.items.reduce((sum, item) => sum + item.day.volume, 0),
  };
};

// Round prices for the lines across a chart: at most four of them between the lowest and the highest price shown
export const priceTicks = (low: number, high: number) => {
  const span = Math.max(1, high - low);
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000, 10000].find((size) => span / size <= 4);
  const size = step ?? 10 ** Math.ceil(Math.log10(span / 4));
  const ticks: number[] = [];
  for (let value = Math.ceil(low / size) * size; value <= high; value += size) ticks.push(value);
  return ticks;
};

// The moments named under a chart: every few hours of a short stretch and every day or two of a long one, on the
// reader's own clock. A moment at midnight is named by its day.
export const timeTicks = (start: number, end: number) => {
  const hour = 3600;
  const step = [3 * hour, 6 * hour, 12 * hour, DAY, 2 * DAY, 7 * DAY].find((size) => (end - start) / size <= 6);
  const size = step ?? 14 * DAY;
  const midnight = new Date(start * 1000).setHours(0, 0, 0, 0) / 1000;
  const ticks: {day: boolean; time: number}[] = [];
  for (let time = midnight; time <= end; time += size) {
    if (time > start) ticks.push({day: size >= DAY || new Date(time * 1000).getHours() === 0, time});
  }
  return ticks;
};
