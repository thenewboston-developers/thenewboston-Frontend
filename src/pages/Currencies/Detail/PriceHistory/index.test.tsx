import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTradePriceHistory} from 'api/tradePriceHistory';
import {TradePriceHistory} from 'types';

import {HistoryChartProps} from '../HistoryChart';

import PriceHistory from './index';

jest.mock('api/tradePriceHistory', () => ({getTradePriceHistory: jest.fn()}));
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
  points: [
    {date: '2025-06-14T00:27:28Z', price: 80},
    {date: '2026-03-27T10:00:00Z', price: 50},
  ],
  trade_count: 119,
  volume: 1_234_567,
};
const NEVER_TRADED: TradePriceHistory = {
  asset_pair: 3,
  first_trade_date: null,
  high: null,
  last_trade_date: null,
  low: null,
  points: [],
  trade_count: 0,
  volume: 0,
};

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

  expect(getTradePriceHistory).toHaveBeenCalledWith(3);
  expect(container.textContent).toContain('Last traded 8 months ago');
  // The last price is carried on to the present, which gives the chart a third point
  expect(container.querySelector('[data-testid="chart"]')!.textContent).toContain('80 TNB, 50 TNB, 50 TNB');
  expect(container.querySelector('[data-testid="chart"]')!.textContent).toContain(
    'Price of BNSI in TNB since its first trade, 50 TNB now, with trades between 50 TNB and 80 TNB',
  );
  expect(stats()).toEqual({
    'Coins traded': '1.2M',
    'Highest trade': '80 TNB',
    'Lowest trade': '50 TNB',
    Trades: '119',
  });
});

it('says that a currency was never traded and points to its trading desk', async () => {
  (getTradePriceHistory as jest.Mock).mockResolvedValue(NEVER_TRADED);
  await render();

  expect(container.textContent).toContain('No trades yet');
  expect(container.textContent).toContain('BNSI has not been traded yet');
  expect(container.querySelector('a[href="/exchange/trade/3"]')!.textContent).toBe('trading desk');
  expect(container.querySelector('[data-testid="chart"]')).toBeNull();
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
