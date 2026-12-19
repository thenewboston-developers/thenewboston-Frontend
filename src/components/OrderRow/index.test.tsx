import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {ExchangeOrderSide, ExchangeOrderStatus} from 'enums';
import {ExchangeOrder} from 'types';

import OrderRow, {OrderRowProps} from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
const onCancelClick = jest.fn();
const onTradesClick = jest.fn();

const makeOrder = (overrides: Partial<ExchangeOrder> = {}): ExchangeOrder =>
  ({
    asset_pair: {
      id: 3,
      primary_currency: {id: 9, logo: 'eye.png', ticker: 'EYE'},
      secondary_currency: {id: 1, logo: 'tnb.png', ticker: 'TNB'},
    },
    created_date: '2026-11-20T12:00:00Z',
    filled_quantity: 0,
    id: 5,
    owner: 2,
    price: 12,
    quantity: 1500,
    side: ExchangeOrderSide.SELL,
    status: ExchangeOrderStatus.OPEN,
    ...overrides,
  }) as unknown as ExchangeOrder;

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent === text);
const render = async (order: ExchangeOrder, props: Partial<OrderRowProps> = {}) => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <OrderRow onCancelClick={onCancelClick} onTradesClick={onTradesClick} order={order} {...props} />
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('says what a waiting offer to sell holds and lets it be cancelled', async () => {
  const order = makeOrder();
  await render(order);

  expect(container.textContent).toContain('Sell 1,500 EYE at 12 TNB each');
  expect(container.textContent).toContain('0 of 1,500 filled');
  expect(container.textContent).toContain('1,500 EYE set aside');
  expect(container.textContent).toContain('Waiting');
  expect(container.querySelector('a')!.getAttribute('href')).toBe('/currencies/9');
  // Nothing was traded yet, so there are no trades to show
  expect(button('Trades')).toBeUndefined();

  act(() => button('Cancel')!.click());
  expect(onCancelClick).toHaveBeenCalledWith(order);
});

it('says what a partly filled offer to buy still holds, in what it pays with', async () => {
  const order = makeOrder({
    filled_quantity: 500,
    side: ExchangeOrderSide.BUY,
    status: ExchangeOrderStatus.PARTIALLY_FILLED,
  });
  await render(order);

  expect(container.textContent).toContain('Buy 1,500 EYE at up to 12 TNB each');
  expect(container.textContent).toContain('500 of 1,500 filled');
  expect(container.textContent).toContain('12,000 TNB set aside');
  expect(container.textContent).toContain('Partly filled');

  act(() => button('Trades')!.click());
  expect(onTradesClick).toHaveBeenCalledWith(order);
  expect(button('Cancel')!.getAttribute('aria-label')).toBe('Cancel the order to buy 1,500 EYE');
});

it('offers nothing to cancel once an order is filled or cancelled', async () => {
  await render(makeOrder({filled_quantity: 1500, status: ExchangeOrderStatus.FILLED}));

  expect(container.textContent).toContain('All filled');
  expect(container.textContent).toContain('Filled');
  expect(container.textContent).not.toContain('set aside');
  expect(button('Cancel')).toBeUndefined();
  expect(button('Trades')).toBeDefined();

  await render(makeOrder({filled_quantity: 200, status: ExchangeOrderStatus.CANCELLED}));

  expect(container.textContent).toContain('200 of 1,500 filled');
  expect(container.textContent).toContain('Cancelled');
  expect(container.textContent).not.toContain('set aside');
  expect(button('Cancel')).toBeUndefined();
});

it('leaves out the way to the currency on the page of the currency', async () => {
  await render(makeOrder(), {hideCurrency: true});

  expect(container.querySelector('a')).toBeNull();
  expect(container.querySelector('img')).toBeNull();
  expect(container.textContent).toContain('Sell 1,500 EYE at 12 TNB each');
});
