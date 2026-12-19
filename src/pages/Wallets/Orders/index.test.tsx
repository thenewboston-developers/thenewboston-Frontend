import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getOwnExchangeOrders} from 'api/exchangeOrders';
import {ExchangeOrderSide, ExchangeOrderStatus} from 'enums';
import {ExchangeOrder, Wallet} from 'types';
import {displayErrorToast} from 'utils/toasts';

import Orders from './index';

jest.mock('api/exchangeOrders', () => ({getOwnExchangeOrders: jest.fn()}));
jest.mock('modals/CancelOrderModal', () => ({close, onCancelled, order}: any) => (
  <div data-testid="cancel-modal">
    <button
      onClick={() => {
        onCancelled(order);
        close();
      }}
      type="button"
    >
      Confirm cancelling order {order.id}
    </button>
  </div>
));
jest.mock('modals/TradesModal', () => ({order}: any) => (
  <div data-testid="trades-modal">Trades of order {order.id}</div>
));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
let mockWallets: Record<number, Wallet> = {};
jest.mock('react-redux', () => ({
  useSelector: (selector: (state: unknown) => unknown) => selector({wallets: {wallets: mockWallets}}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
const getOrdersMock = getOwnExchangeOrders as jest.Mock;

const makeOrder = (id: number, overrides: Partial<ExchangeOrder> = {}): ExchangeOrder =>
  ({
    asset_pair: {
      id: 3,
      primary_currency: {id: 9, logo: 'eye.png', ticker: 'EYE'},
      secondary_currency: {id: 1, logo: 'tnb.png', ticker: 'TNB'},
    },
    created_date: '2026-11-20T12:00:00Z',
    filled_quantity: 0,
    id,
    owner: 2,
    price: 12,
    quantity: 100,
    side: ExchangeOrderSide.SELL,
    status: ExchangeOrderStatus.OPEN,
    ...overrides,
  }) as unknown as ExchangeOrder;

const OPEN = makeOrder(1);
const FILLED = makeOrder(2, {filled_quantity: 100, status: ExchangeOrderStatus.FILLED});
const CANCELLED = makeOrder(3, {status: ExchangeOrderStatus.CANCELLED});
const OLDER = makeOrder(4, {filled_quantity: 100, side: ExchangeOrderSide.BUY, status: ExchangeOrderStatus.FILLED});

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent === text) as HTMLElement;
const page = (results: ExchangeOrder[], next: string | null = null) => ({count: results.length, next, results});
const render = async () => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <Orders />
      </MemoryRouter>,
    ),
  );
};
// The orders of a section, by what their rows say
const rows = (title: string) => {
  const heading = Array.from(container.querySelectorAll('h2')).find((element) =>
    element.textContent!.startsWith(title),
  );
  return Array.from(heading!.closest('section')!.querySelectorAll('ul li')).map((row) => row.textContent);
};
// Answers by what was asked for: the orders that wait, or a page of the ones that are over
const setOrders = (open: ExchangeOrder[], past: ExchangeOrder[], next: string | null = null) => {
  getOrdersMock.mockImplementation(async ({is_open}: {is_open: boolean}) => (is_open ? page(open) : page(past, next)));
};

beforeEach(() => {
  jest.clearAllMocks();
  jest.useFakeTimers();
  mockWallets = {};
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  setOrders([OPEN], [FILLED, CANCELLED]);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('lists the orders that wait first, then the ones that are over', async () => {
  await render();

  expect(getOrdersMock).toHaveBeenCalledWith({is_open: true, page_size: 100});
  expect(getOrdersMock).toHaveBeenCalledWith({is_open: false, page_size: 20});
  expect(rows('Open')).toEqual([expect.stringContaining('100 EYE set aside')]);
  expect(rows('Filled and cancelled')).toEqual([
    expect.stringContaining('All filled'),
    expect.stringContaining('Cancelled'),
  ]);
  expect(container.querySelector('h2')!.textContent).toBe('Open1');
  expect(button('Show more')).toBeUndefined();
});

it('says where orders come from when there are none', async () => {
  setOrders([], []);
  await render();

  expect(container.textContent).toContain('No open orders');
  expect(container.textContent).toContain('Orders that were filled or cancelled show up here.');
  expect(container.querySelector('a[href="/currencies/home"]')).not.toBeNull();
});

it('cancels an order after asking, and reads the orders again', async () => {
  await render();

  act(() => button('Cancel').click());
  expect(container.querySelector('[data-testid="cancel-modal"]')).not.toBeNull();

  setOrders([], [CANCELLED, FILLED]);
  await act(async () => button('Confirm cancelling order 1').click());

  expect(container.querySelector('[data-testid="cancel-modal"]')).toBeNull();
  expect(container.textContent).toContain('No open orders');
  expect(rows('Filled and cancelled')).toHaveLength(2);
});

it('shows the trades of an order', async () => {
  await render();

  act(() => button('Trades').click());

  expect(container.querySelector('[data-testid="trades-modal"]')!.textContent).toBe('Trades of order 2');
});

it('adds older orders below the ones already shown', async () => {
  setOrders([OPEN], [FILLED, CANCELLED], 'next');
  await render();
  // The next page repeats an order of the first one, as happens when another order closed in between
  getOrdersMock.mockResolvedValueOnce(page([CANCELLED, OLDER]));

  await act(async () => button('Show more').click());

  expect(getOrdersMock).toHaveBeenLastCalledWith({is_open: false, page: 2, page_size: 20});
  expect(rows('Filled and cancelled')).toHaveLength(3);
  expect(button('Show more')).toBeUndefined();
});

it('reports a failed request for older orders without losing the ones shown', async () => {
  setOrders([OPEN], [FILLED], 'next');
  await render();
  getOrdersMock.mockRejectedValueOnce(new Error('offline'));

  await act(async () => button('Show more').click());

  expect(displayErrorToast).toHaveBeenCalledWith('Error fetching orders');
  expect(rows('Filled and cancelled')).toHaveLength(1);
  expect(button('Show more')).toBeDefined();
});

it('reads the orders again when a wallet moves, which is what a trade does', async () => {
  mockWallets = {4: {balance: 100, id: 4} as Wallet};
  await render();
  expect(getOrdersMock).toHaveBeenCalledTimes(2);

  mockWallets = {4: {balance: 40, id: 4} as Wallet};
  setOrders([], [FILLED, CANCELLED]);
  await render();
  await act(async () => {
    jest.advanceTimersByTime(600);
  });

  expect(getOrdersMock).toHaveBeenCalledTimes(4);
  expect(container.textContent).toContain('No open orders');
});

it('says when the orders could not be loaded and loads them again on request', async () => {
  getOrdersMock.mockRejectedValue(new Error('offline'));
  await render();

  expect(container.textContent).toContain('Your orders could not be loaded');

  setOrders([OPEN], []);
  await act(async () => button('Try again').click());

  expect(rows('Open')).toHaveLength(1);
  expect(container.textContent).not.toContain('Your orders could not be loaded');
});
