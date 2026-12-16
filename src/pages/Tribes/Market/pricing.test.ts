import {TribesListing, TribesPriceBoard, TribesPriceCandle, TribesPriceItem} from 'types/tribes';

import {
  bestOffer,
  bestRequest,
  changeLabel,
  changeText,
  movers,
  percent,
  percentText,
  pricePoints,
  priceTicks,
  priceWindow,
  pulse,
  rangesFor,
  timeTicks,
  trendOf,
} from './pricing';

const HOUR = 3600;
// The tournament began at midnight and the board is read three and a half days in
const STARTS_AT = '2026-12-07T00:00:00Z';
const START = Date.parse(STARTS_AT) / 1000;
const AS_OF = '2026-12-10T12:00:00Z';
const END = Date.parse(AS_OF) / 1000;

// One span of the history: the hour it began in, counted from the start, the prices of its first and last trade, and
// the units traded
const candle = (hour: number, open: number, close: number, quantity = 1): TribesPriceCandle => [
  START + hour * HOUR,
  open,
  Math.max(open, close),
  Math.min(open, close),
  close,
  quantity,
  quantity * close,
];
const priced = (item: string, candles: TribesPriceCandle[], fields: Partial<TribesPriceItem> = {}): TribesPriceItem => {
  const last = candles[candles.length - 1][4];
  return {
    basis: 'day',
    candles,
    change: 0,
    day: {high: null, low: null, quantity: 0, trades: 0, volume: 0},
    high: Math.max(...candles.map((entry) => entry[2])),
    item,
    last,
    last_at: AS_OF,
    low: Math.min(...candles.map((entry) => entry[3])),
    quantity: candles.reduce((sum, entry) => sum + entry[5], 0),
    reference: last,
    trades: candles.length,
    volume: candles.reduce((sum, entry) => sum + entry[6], 0),
    ...fields,
  };
};
const board = (items: TribesPriceItem[]): TribesPriceBoard => ({as_of: AS_OF, interval: HOUR, items});
const listing = (id: number, kind: 'buy' | 'sell', price: number, quantity = 5): TribesListing => ({
  account: 'personal',
  id,
  item: 'timber',
  kind,
  price,
  quantity,
  tribe_id: 1,
  user_id: 2,
});

// Timber sold at 2 on the first day, 4 on the second, and from 6 up to 9 in the last day
const timber = priced('timber', [candle(2, 2, 2, 10), candle(30, 3, 4, 5), candle(70, 6, 6, 2), candle(80, 7, 9, 3)], {
  change: 5,
  day: {high: 9, low: 6, quantity: 5, trades: 3, volume: 39},
  reference: 4,
});

test('says a change the way a price list does', () => {
  expect(percent(5, 4)).toBe(125);
  expect(percent(3, 0)).toBe(0);
  // A move under a tenth keeps one decimal, a larger one is rounded, and none carries a sign
  expect([percentText(125), percentText(-12.5), percentText(8.333), percentText(50), percentText(4000)]).toEqual([
    '125%',
    '13%',
    '8.3%',
    '50%',
    '999%+',
  ]);
  expect([changeText(5), changeText(-1200), changeText(0)]).toEqual(['+5 TNB', '−1,200 TNB', '0 TNB']);
  expect([trendOf(2), trendOf(-2), trendOf(0)]).toEqual(['up', 'down', 'flat']);
  expect(changeLabel(5, 4)).toBe('up 5 TNB (125%)');
  expect(changeLabel(-1, 2)).toBe('down 1 TNB (50%)');
  expect(changeLabel(0, 2)).toBe('unchanged');
});

test('offers only the stretches shorter than the tournament has run', () => {
  const ids = (startsAt: string) => rangesFor(board([]), startsAt).map((range) => range.id);
  expect(ids(STARTS_AT)).toEqual(['day', 'days', 'all']);
  expect(ids('2026-12-08T12:00:00Z')).toEqual(['day', 'all']);
  expect(ids('2026-12-10T00:00:00Z')).toEqual(['all']);
});

test('measures the whole tournament from the first trade, over every day of the tournament', () => {
  const stretch = priceWindow(board([timber]), timber, 'all', STARTS_AT);
  expect([stretch.start, stretch.end]).toEqual([START, END]);
  expect([stretch.reference, stretch.change, stretch.carried]).toEqual([2, 7, false]);
  expect([stretch.high, stretch.low, stretch.quantity, stretch.volume]).toEqual([9, 2, 20, 79]);
  // Nothing is drawn before the first trade
  expect(pricePoints(stretch)[0]).toEqual({price: 2, time: START + 2 * HOUR});
  expect(pricePoints(stretch).slice(-1)).toEqual([{price: 9, time: END}]);
});

test('measures a stretch of days from the last trade before it', () => {
  const stretch = priceWindow(board([timber]), timber, 'days', STARTS_AT);
  expect(stretch.start).toBe(END - 3 * 86400);
  expect(stretch.candles.map((entry) => entry[0])).toEqual([30, 70, 80].map((hour) => START + hour * HOUR));
  expect([stretch.reference, stretch.change, stretch.carried]).toEqual([2, 7, true]);
  expect([stretch.high, stretch.low, stretch.quantity]).toEqual([9, 3, 10]);
  // The price it opened at is carried from the start of the stretch to the first trade inside it
  expect(pricePoints(stretch).slice(0, 2)).toEqual([
    {price: 2, time: stretch.start},
    {price: 4, time: START + 30 * HOUR},
  ]);
});

test('takes the last day from the server, which counts it to the second', () => {
  const stretch = priceWindow(board([timber]), timber, 'day', STARTS_AT);
  expect(stretch.candles).toHaveLength(2);
  expect([stretch.reference, stretch.change]).toEqual([4, 5]);
  expect([stretch.high, stretch.low, stretch.quantity, stretch.volume]).toEqual([9, 6, 5, 39]);
});

test('holds the price flat over a stretch nothing was traded in', () => {
  const coal = priced('coal', [candle(1, 3, 3)]);
  const stretch = priceWindow(board([coal]), coal, 'day', STARTS_AT);
  expect(stretch.candles).toEqual([]);
  expect([stretch.change, stretch.high, stretch.low]).toEqual([0, null, null]);
  expect(pricePoints(stretch)).toEqual([
    {price: 3, time: stretch.start},
    {price: 3, time: END},
  ]);
});

test('ranks the goods that moved the most, and sums up the market’s last day', () => {
  const coal = priced('coal', [candle(60, 4, 2)], {
    change: -2,
    day: {high: 4, low: 2, quantity: 6, trades: 2, volume: 18},
    reference: 4,
  });
  const stone = priced('stone', [candle(1, 3, 3)]);
  const live = board([coal, stone, timber]);
  expect(movers(live).map((entry) => entry.item)).toEqual(['timber', 'coal', 'stone']);
  const day = pulse(live);
  expect([day.riser?.item, day.faller?.item]).toEqual(['timber', 'coal']);
  expect([day.volume, day.trades, day.quantity]).toEqual([57, 5, 11]);
  expect(pulse(board([stone]))).toMatchObject({faller: undefined, riser: undefined, volume: 0});
});

test('quotes the cheapest open offer and the best paid buy order of a good', () => {
  const listings = [
    listing(1, 'sell', 5),
    listing(2, 'sell', 3, 2),
    listing(3, 'sell', 1, 0),
    listing(4, 'buy', 2),
    listing(5, 'buy', 4, 9),
    {...listing(6, 'sell', 1), item: 'stone'},
  ];
  expect(bestOffer(listings, 'timber')).toEqual({listings: 2, price: 3, quantity: 7});
  expect(bestRequest(listings, 'timber')).toEqual({listings: 2, price: 4, quantity: 14});
  expect(bestRequest(listings, 'stone')).toEqual({listings: 0, price: null, quantity: 0});
});

test('picks round prices and clock times for a chart’s scales', () => {
  expect(priceTicks(2, 9)).toEqual([2, 4, 6, 8]);
  expect(priceTicks(3, 4)).toEqual([3, 4]);
  expect(priceTicks(120, 980)).toEqual([250, 500, 750]);
  const midnight = new Date(2026, 11, 8).getTime() / 1000;
  // A day is marked every six hours, a week every two days, and a mark at midnight is named by its day
  expect(timeTicks(midnight - 4 * HOUR, midnight + 20 * HOUR)).toEqual([
    {day: true, time: midnight},
    {day: false, time: midnight + 6 * HOUR},
    {day: false, time: midnight + 12 * HOUR},
    {day: false, time: midnight + 18 * HOUR},
  ]);
  const week = timeTicks(midnight + HOUR, midnight + 7 * 86400);
  expect(week.map((tick) => (tick.time - midnight) / 86400)).toEqual([2, 4, 6]);
  expect(week.every((tick) => tick.day)).toBe(true);
});
