import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTradePriceHistory} from 'api/tradePriceHistory';
import {TradePriceHistory} from 'types';
import {displayErrorToast} from 'utils/toasts';

import {HistoryChartProps} from '../HistoryChart';

import PriceHistory from './index';

jest.mock('api/tradePriceHistory', () => ({getTradePriceHistory: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
// The chart library measures its container, which has no size in a test
jest.mock('../HistoryChart', () => ({
  __esModule: true,
  CHART_HEIGHT: 220,
  default: ({description, formatValue, points}: HistoryChartProps) => (
    <div data-testid="chart">
      {description} | {points.map((point) => formatValue(point.value)).join(', ')}
    </div>
  ),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const HISTORY: TradePriceHistory = {
  asset_pair: 3,
  first_trade_date: '2025-06-14T00:27:28Z',
  high: 80,
  last_trade_date: '2026-03-27T10:00:00Z',
  low: 50,
  open: null,
  points: [
    {date: '2025-06-14T00:27:28Z', price: 80},
    {date: '2026-03-27T10:00:00Z', price: 50},
  ],
  range: 'all',
  start_date: null,
  trade_count: 119,
  volume: 1_234_567,
};
const NEVER_TRADED: TradePriceHistory = {
  asset_pair: 3,
  first_trade_date: null,
  high: null,
  last_trade_date: null,
  low: null,
  open: null,
  points: [],
  range: 'all',
  start_date: null,
  trade_count: 0,
  volume: 0,
};

// The last 7 days of the history above, in which nobody traded
const QUIET_WEEK: TradePriceHistory = {
  ...HISTORY,
  high: null,
  low: null,
  open: 50,
  points: [],
  range: 'week',
  start_date: '2026-11-21T12:00:00Z',
  trade_count: 0,
  volume: 0,
};

const chart = () => container.querySelector('[data-testid="chart"]');
const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });
};
const range = (label: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent === label)!;
const ranges = () =>
  Array.from(container.querySelectorAll('[role="group"] button')).map((element) => element.textContent);
const render = async () => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <PriceHistory assetPairId={3} ticker="BNSI" />
      </MemoryRouter>,
    ),
  );
};
const stats = () =>
  Object.fromEntries(
    Array.from(container.querySelectorAll('dt')).map((label) => [
      label.textContent,
      label.nextElementSibling!.textContent,
    ]),
  );

beforeEach(() => {
  (displayErrorToast as jest.Mock).mockReset();
  (getTradePriceHistory as jest.Mock).mockReset();
  jest.useFakeTimers().setSystemTime(new Date('2026-11-28T12:00:00Z'));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('draws the price over time up to the present and lists the totals', async () => {
  (getTradePriceHistory as jest.Mock).mockResolvedValue(HISTORY);
  await render();

  expect(getTradePriceHistory).toHaveBeenCalledWith(3, 'all');
  expect(container.textContent).toContain('Last traded 8 months ago');
  // The last price is carried on to the present, which gives the chart a third point
  expect(chart()!.textContent).toContain('80 TNB, 50 TNB, 50 TNB');
  expect(chart()!.textContent).toContain(
    'Price of BNSI in TNB since the first trade, 50 TNB now, with trades between 50 TNB and 80 TNB',
  );
  // The price of now, and how far it is from where the history began
  expect(container.textContent).toContain('50 TNB');
  expect(container.textContent).toContain('Down 30 TNB (37.5%) since the first trade');
  expect(stats()).toEqual({
    'Coins traded': '1.2M',
    'Highest trade': '80 TNB',
    'Lowest trade': '50 TNB',
    Trades: '119',
  });
});

it('offers the stretches of time that are shorter than the history, with the whole of it chosen', async () => {
  (getTradePriceHistory as jest.Mock).mockResolvedValue(HISTORY);
  await render();

  expect(ranges()).toEqual(['24H', '7D', '30D', 'All']);
  expect(range('All').getAttribute('aria-pressed')).toBe('true');
  expect(range('7D').getAttribute('aria-pressed')).toBe('false');
});

it('shows the stretch of time that was chosen, with the price it began at', async () => {
  (getTradePriceHistory as jest.Mock).mockResolvedValue(HISTORY);
  await render();
  let deliver: (history: TradePriceHistory) => void = () => undefined;
  (getTradePriceHistory as jest.Mock).mockReturnValue(
    new Promise((resolve) => {
      deliver = resolve;
    }),
  );

  await click(range('7D'));

  expect(getTradePriceHistory).toHaveBeenLastCalledWith(3, 'week');
  expect(range('7D').getAttribute('aria-pressed')).toBe('true');
  // The chart that is there stays until the new one arrives, so nothing on the page moves
  expect(chart()!.textContent).toContain('since the first trade');
  expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();

  await act(async () => deliver(QUIET_WEEK));

  expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  // Nobody traded, so the price it began at is the price of now
  expect(chart()!.textContent).toContain('Price of BNSI in TNB in the last 7 days, 50 TNB now, without a trade');
  expect(chart()!.textContent).toContain('50 TNB, 50 TNB');
  expect(container.textContent).toContain('Unchanged in the last 7 days');
  expect(stats()).toEqual({'Coins traded': '0', 'Highest trade': '—', 'Lowest trade': '—', Trades: '0'});
  // When it was last traded is a fact of the whole history
  expect(container.textContent).toContain('Last traded 8 months ago');
});

it('says which way the price went', async () => {
  (getTradePriceHistory as jest.Mock).mockResolvedValue({
    ...HISTORY,
    points: [
      {date: '2025-06-14T00:27:28Z', price: 50},
      {date: '2026-03-27T10:00:00Z', price: 80},
    ],
  });
  await render();

  expect(container.textContent).toContain('Up 30 TNB (60%) since the first trade');
});

it('keeps the stretch on display when another could not be read', async () => {
  (getTradePriceHistory as jest.Mock).mockResolvedValue(HISTORY);
  await render();
  (getTradePriceHistory as jest.Mock).mockRejectedValueOnce(new Error('offline'));

  await click(range('30D'));

  expect(displayErrorToast).toHaveBeenCalledWith('The price history could not be loaded');
  expect(range('All').getAttribute('aria-pressed')).toBe('true');
  expect(chart()!.textContent).toContain('since the first trade');
  expect(container.querySelector('[aria-busy="true"]')).toBeNull();
  expect(container.querySelector('[role="alert"]')).toBeNull();
});

it('has no stretches to choose from for a currency that only began to trade', async () => {
  (getTradePriceHistory as jest.Mock).mockResolvedValue({
    ...HISTORY,
    first_trade_date: '2026-11-28T09:00:00Z',
    last_trade_date: '2026-11-28T11:00:00Z',
    points: [
      {date: '2026-11-28T09:00:00Z', price: 80},
      {date: '2026-11-28T11:00:00Z', price: 50},
    ],
  });
  await render();

  expect(ranges()).toEqual([]);
  expect(chart()).not.toBeNull();
});

it('states a single trade instead of drawing a line through it', async () => {
  (getTradePriceHistory as jest.Mock).mockResolvedValue({
    ...HISTORY,
    first_trade_date: '2026-11-28T11:00:00Z',
    high: 1,
    last_trade_date: '2026-11-28T11:00:00Z',
    low: 1,
    points: [{date: '2026-11-28T11:00:00Z', price: 1}],
    trade_count: 1,
    volume: 1000,
  });
  await render();

  expect(container.textContent).toContain('Last traded 1 hour ago');
  expect(container.textContent).toContain('One trade so far');
  expect(container.textContent).toContain('1,000 BNSI changed hands at 1 TNB each. The next trade starts the chart.');
  expect(chart()).toBeNull();
  expect(ranges()).toEqual([]);
});

it('says that a currency was never traded', async () => {
  (getTradePriceHistory as jest.Mock).mockResolvedValue(NEVER_TRADED);
  await render();

  expect(container.textContent).toContain('No trades yet');
  expect(container.textContent).toContain('BNSI has not been traded yet');
  expect(container.textContent).toContain('The first trade sets its price.');
  expect(container.querySelector('a')).toBeNull();
  expect(chart()).toBeNull();
  expect(ranges()).toEqual([]);
});

it('holds the room of the chart while the history is on its way', async () => {
  (getTradePriceHistory as jest.Mock).mockReturnValue(new Promise(() => {}));
  await render();

  expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  expect(container.querySelector('[data-testid="chart"]')).toBeNull();
});

it('keeps a failure inside its own panel', async () => {
  (getTradePriceHistory as jest.Mock).mockRejectedValue(new Error('offline'));
  await render();

  expect(container.querySelector('[role="alert"]')!.textContent).toBe('The price history could not be loaded.');
});
