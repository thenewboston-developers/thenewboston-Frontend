import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesPriceBoard, TribesPriceCandle, TribesPriceItem, TribesState} from 'types/tribes';

import {testState} from '../testState';

import PriceList from './PriceList';
import {PriceSort, Range} from './pricing';
import Ticker from './Ticker';
import {Prices} from './usePrices';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const HOUR = 3600;
const START = Date.parse('2026-12-07T00:00:00Z') / 1000;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const onClearFilters = jest.fn();
const onOpen = jest.fn();
const onPick = jest.fn();
const onRange = jest.fn();
const onRetry = jest.fn();
const onShow = jest.fn();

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
    last_at: '2026-12-10T08:00:00Z',
    low: Math.min(...candles.map((entry) => entry[3])),
    quantity: candles.reduce((sum, entry) => sum + entry[5], 0),
    reference: last,
    trades: candles.length,
    volume: candles.reduce((sum, entry) => sum + entry[6], 0),
    ...fields,
  };
};
// Timber rose from 2 to 9, most of it in the last day. Wheat fell from 4 to 3.
const board = (): TribesPriceBoard => ({
  as_of: '2026-12-10T12:00:00Z',
  interval: HOUR,
  items: [
    priced('timber', [candle(2, 2, 2, 10), candle(30, 3, 4, 5), candle(80, 7, 9, 3)], {
      change: 5,
      day: {high: 9, low: 7, quantity: 3, trades: 2, volume: 27},
      reference: 4,
    }),
    priced('wheat', [candle(5, 4, 4, 8), candle(75, 3, 3, 4)], {
      change: -1,
      day: {high: 3, low: 3, quantity: 4, trades: 1, volume: 12},
      reference: 4,
    }),
  ],
});
const feed = (fields: Partial<Prices> = {}): Prices => ({board: board(), failed: false, onRetry, ...fields});

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text);
const click = async (element: Element | null | undefined) => act(async () => (element as HTMLElement).click());
const good = (name: string) =>
  Array.from(container.querySelectorAll('li')).find((entry) => entry.textContent?.startsWith(name))!;
const goods = () =>
  Array.from(container.querySelectorAll('li'), (entry) => entry.querySelector('span + span')!.textContent);
const says = (element: Element) => element.textContent!.replace(/\s+/g, ' ');

interface Options {
  filtering?: boolean;
  items?: string[];
  open?: string | null;
  prices?: Prices;
  range?: Range;
  sort?: PriceSort;
}

const render = async ({filtering = false, items, open = null, prices, range = 'all', sort = 'item'}: Options = {}) =>
  act(async () => {
    root.render(
      <PriceList
        filtering={filtering}
        items={items ?? ['timber', 'wheat', 'bread']}
        onClearFilters={onClearFilters}
        onOpen={onOpen}
        onRange={onRange}
        onShow={onShow}
        open={open}
        prices={prices ?? feed()}
        range={range}
        sort={sort}
        state={state}
      />,
    );
  });

beforeEach(() => {
  jest.clearAllMocks();
  state = testState();
  state.tournament.starts_at = '2026-12-07T00:00:00Z';
  state.listings = [
    {account: 'personal', id: 1, item: 'timber', kind: 'sell', price: 8, quantity: 5, tribe_id: 2, user_id: 3},
    {account: 'personal', id: 2, item: 'timber', kind: 'sell', price: 10, quantity: 2, tribe_id: 2, user_id: 3},
    {account: 'personal', id: 3, item: 'timber', kind: 'buy', price: 6, quantity: 4, tribe_id: 2, user_id: 3},
    {account: 'tribe', id: 4, item: 'bread', kind: 'sell', price: 4, quantity: 6, tribe_id: 2, user_id: 3},
  ];
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('lists what every good last sold for, how far its price moved and what it is offered for now', async () => {
  await render();
  expect(says(good('Timber'))).toContain('Offered at 8 · wanted at 6 TNB');
  expect(says(good('Timber'))).toContain('9 TNB');
  expect(says(good('Timber'))).toContain('up 7 TNB (350%)');
  expect(says(good('Timber'))).toContain('18 traded');
  expect(says(good('Wheat'))).toContain('No open listings');
  expect(says(good('Wheat'))).toContain('down 1 TNB (25%)');
  // A good no one has traded is listed with what it is offered for
  expect(says(good('Bread'))).toContain('Offered at 4 TNB');
  expect(says(good('Bread'))).toContain('No trades yet');
  expect(container).toHaveTextContent('2 goods traded so far');
});

test('sums up the market’s last day over the list', async () => {
  await render();
  const day = container.querySelector('[aria-label="The market in the past 24 hours"]')!;
  expect(says(day)).toContain('TNB moved · 24h39');
  expect(says(day)).toContain('Trades · 24h3');
  expect(says(day)).toContain('Top riser · 24hTimberup 5 TNB (125%)');
  expect(says(day)).toContain('Top faller · 24hWheatdown 1 TNB (25%)');
});

test('tells the changes over the stretch that is picked, and offers every stretch the tournament has run for', async () => {
  await render({range: 'day'});
  expect(says(good('Timber'))).toContain('up 5 TNB (125%)');
  expect(says(good('Timber'))).toContain('3 traded');
  expect(container.querySelector('[aria-hidden="true"]')).not.toBeNull();
  const ranges = Array.from(container.querySelectorAll<HTMLInputElement>('[name="market-range"]'));
  expect(ranges.map((entry) => [entry.value, entry.checked])).toEqual([
    ['day', true],
    ['days', false],
    ['all', false],
  ]);
  await click(ranges[1]);
  expect(onRange).toHaveBeenCalledWith('days');
});

test('leaves out the stretches a young tournament has not run for yet', async () => {
  state.tournament.starts_at = '2026-12-10T00:00:00Z';
  await render({range: 'day'});
  expect(container.querySelector('[name="market-range"]')).toBeNull();
  // The whole tournament is all there is to tell a change over
  expect(says(good('Timber'))).toContain('up 7 TNB (350%)');
});

test('orders the goods by their move, their trade or their price, keeping untraded goods last', async () => {
  await render({sort: 'fall'});
  expect(goods()).toEqual(['Wheat', 'Timber', 'Bread']);
  await render({sort: 'rise'});
  expect(goods()).toEqual(['Timber', 'Wheat', 'Bread']);
  await render({items: ['bread', 'wheat', 'timber'], sort: 'traded'});
  expect(goods()).toEqual(['Timber', 'Wheat', 'Bread']);
  await render({items: ['bread', 'wheat', 'timber'], sort: 'price'});
  expect(goods()).toEqual(['Timber', 'Wheat', 'Bread']);
  await render({items: ['bread', 'wheat', 'timber']});
  expect(goods()).toEqual(['Bread', 'Wheat', 'Timber']);
});

test('opens a good into its chart, its figures and the way to its listings', async () => {
  await render();
  const row = good('Timber').querySelector('button')!;
  expect(row).toHaveAttribute('aria-expanded', 'false');
  await click(row);
  expect(onOpen).toHaveBeenCalledWith('timber');
  await render({open: 'timber'});
  expect(good('Timber').querySelector('button')).toHaveAttribute('aria-expanded', 'true');
  const detail = container.querySelector('#market-price-timber')!;
  expect(detail.querySelector('[role="img"]')).toHaveAttribute(
    'aria-label',
    'Timber price over the whole tournament: 9 TNB, up 7 TNB (350%)',
  );
  expect(says(detail)).toContain('+7 TNB (350%)over the whole tournament');
  expect(says(detail)).toContain('Opened at2 TNB');
  expect(says(detail)).toContain('High9 TNB');
  expect(says(detail)).toContain('Low2 TNB');
  expect(says(detail)).toContain('Traded18');
  expect(says(detail)).toContain('Cheapest offer8 TNB');
  expect(says(detail)).toContain('Best buy order6 TNB');
  await click(button('See 2 offers'));
  expect(onShow).toHaveBeenCalledWith('timber', 'sale');
  await click(button('See 1 buy order'));
  expect(onShow).toHaveBeenCalledWith('timber', 'wanted');
  await click(good('Timber').querySelector('button'));
  expect(onOpen).toHaveBeenLastCalledWith(null);
});

test('says so in the chart’s place for a good no one has traded', async () => {
  await render({open: 'bread'});
  const detail = container.querySelector('#market-price-bread')!;
  expect(detail.querySelector('[role="img"]')).toBeNull();
  expect(detail).toHaveTextContent('No one has traded bread yet.');
  expect(says(detail)).toContain('Best buy orderNo one is asking');
});

test('waits for the prices, and says when they could not be read', async () => {
  await render({prices: feed({board: null})});
  expect(container).toHaveTextContent('Loading prices…');
  await render({prices: feed({board: null, failed: true})});
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('The prices could not be loaded.');
  await click(button('Try again'));
  expect(onRetry).toHaveBeenCalledTimes(1);
});

test('offers the way back when the search hides every good', async () => {
  await render({filtering: true, items: []});
  expect(container).toHaveTextContent('No good matches your search or that category.');
  await click(button('Show everything'));
  expect(onClearFilters).toHaveBeenCalledTimes(1);
});

describe('the tape', () => {
  const tape = async (prices: Prices, live = true) =>
    act(async () => {
      root.render(<Ticker live={live} onPick={onPick} prices={prices} />);
    });

  test('runs every traded good with its last price and its move over the day, the biggest mover first', async () => {
    await tape(feed());
    const ticks = Array.from(container.querySelectorAll('button'), says);
    expect(ticks).toEqual(['Timber9125%up 5 TNB (125%)', 'Wheat325%down 1 TNB (25%)']);
    expect(container).toHaveTextContent('Live24h');
    await click(container.querySelectorAll('button')[1]);
    expect(onPick).toHaveBeenCalledWith('wheat');
  });

  test('keeps its place while the prices are read, when there are none, and after trading closed', async () => {
    await tape(feed({board: null}));
    expect(container).toHaveTextContent('Reading the latest prices…');
    await tape(feed({board: null, failed: true}));
    expect(container).toHaveTextContent('Prices are not available right now.');
    await tape(feed({board: {...board(), items: []}}), false);
    expect(container).toHaveTextContent('No trades yet. Prices show here after the first one.');
    expect(container).toHaveTextContent('Closed24h');
  });
});
