import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {createExchangeOrder} from 'api/exchangeOrders';
import {ExchangeOrderSide, ToastType} from 'enums';
import {ExchangeOrder} from 'types';
import {displayToast} from 'utils/toasts';

import TradePanel, {TradePanelProps} from './index';

jest.mock('api/exchangeOrders', () => ({createExchangeOrder: jest.fn()}));
jest.mock('components/AuthButtons', () => () => <div data-testid="auth-buttons" />);
let mockAuthenticated = true;
jest.mock('hooks', () => ({useIsAuthenticated: () => mockAuthenticated}));
jest.mock('react-redux', () => ({
  useSelector: (selector: (state: unknown) => unknown) => selector({self: {id: 2}}),
}));
jest.mock('utils/toasts', () => ({displayToast: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
const onOrderPlaced = jest.fn();

const makeOrder = (id: number, price: number, quantity: number, owner = 5): ExchangeOrder =>
  ({filled_quantity: 0, id, owner, price, quantity}) as ExchangeOrder;

// Sellers ask 10 TNB for 20 coins and 12 TNB for 10 more, buyers offer 8 TNB for 15 coins
const SELL_ORDERS = [makeOrder(1, 10, 20), makeOrder(2, 12, 10)];
const BUY_ORDERS = [makeOrder(3, 8, 15)];

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent === text) as HTMLButtonElement;
const inputs = () => Array.from(container.querySelectorAll('input'));
const render = async (props: Partial<TradePanelProps> = {}) => {
  await act(async () =>
    root.render(
      <TradePanel
        assetPairId={3}
        buyOrders={BUY_ORDERS}
        coinBalance={50}
        isLoading={false}
        onOrderPlaced={onOrderPlaced}
        sellOrders={SELL_ORDERS}
        ticker="EYE"
        tnbBalance={1000}
        {...props}
      />,
    ),
  );
};
const status = () => container.querySelector('[role="status"]')!.textContent;
const type = (input: HTMLInputElement, value: string) => {
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
};

beforeEach(() => {
  jest.clearAllMocks();
  mockAuthenticated = true;
  (createExchangeOrder as jest.Mock).mockResolvedValue({id: 99});
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('starts with an empty amount and says what the market offers', async () => {
  await render();

  expect(container.textContent).toContain('Lowest for sale10 TNB');
  expect(container.textContent).toContain('Highest offer8 TNB');
  // The price is the one the sellers ask, so the only field to fill in is the amount
  expect(inputs()).toHaveLength(1);
  expect(inputs()[0].value).toBe('');
  expect(status()).toBe('30 EYE for sale, from 10 TNB each.');
  expect(button('Buy EYE').disabled).toBe(true);
});

it('buys from the sellers at the price that reaches all the coins asked for', async () => {
  await render();

  type(inputs()[0], '25');

  // The cheapest offer has 20 coins, the other 5 cost more
  expect(container.textContent).toContain('10 to 12Cheapest firstTNB');
  expect(container.textContent).toContain('You pay260 TNB');
  expect(status()).toBe('Bought right away at 10 to 12 TNB per coin, cheapest first.');

  await act(async () => button('Buy EYE').click());

  expect(createExchangeOrder).toHaveBeenCalledWith({
    asset_pair: 3,
    price: 12,
    quantity: 25,
    side: ExchangeOrderSide.BUY,
  });
  expect(displayToast).toHaveBeenCalledWith('Buy order for 25 EYE placed', ToastType.SUCCESS);
  expect(onOrderPlaced).toHaveBeenCalledWith({id: 99});
  expect(inputs()[0].value).toBe('');
});

it('sells to the highest offer', async () => {
  await render();

  act(() => button('Sell').click());
  type(inputs()[0], '10');

  expect(container.textContent).toContain('You receive80 TNB');
  expect(container.textContent).toContain('You have50 EYE');

  await act(async () => button('Sell EYE').click());

  expect(createExchangeOrder).toHaveBeenCalledWith({
    asset_pair: 3,
    price: 8,
    quantity: 10,
    side: ExchangeOrderSide.SELL,
  });
});

it('fills in the most the member can buy or sell, and only when they ask for it', async () => {
  await render({tnbBalance: 300});

  expect(inputs()[0].value).toBe('');
  act(() => button('Max').click());

  // The order reaches the seller who asks 12 TNB, so 12 TNB are set aside for each coin: 25 coins take the 300 TNB
  expect(inputs()[0].value).toBe('25');
  expect(container.textContent).toContain('You pay260 TNB');
  expect(button('Buy EYE').disabled).toBe(false);

  act(() => button('Sell').click());
  act(() => button('Max').click());

  // Everything the member has, of which the buyers take 15 right away
  expect(inputs()[0].value).toBe('50');
});

it('has nothing to fill in for a member with nothing to spend', async () => {
  await render({tnbBalance: 0});

  expect(button('Max').disabled).toBe(true);
});

it('leaves an order that waits when the member names a price', async () => {
  await render();

  act(() => button('Set your own price').click());
  expect(inputs()).toHaveLength(2);
  type(inputs()[0], '40');
  type(inputs()[1], '9');

  expect(container.textContent).toContain('You pay360 TNB');
  expect(status()).toContain('Waits as an open order until a seller accepts 9 TNB');

  await act(async () => button('Buy EYE').click());

  expect(createExchangeOrder).toHaveBeenCalledWith({
    asset_pair: 3,
    price: 9,
    quantity: 40,
    side: ExchangeOrderSide.BUY,
  });

  act(() => button('Use the lowest price').click());
  expect(inputs()).toHaveLength(1);
});

it('asks for a price when nobody is on the other side', async () => {
  await render({sellOrders: []});

  expect(container.textContent).toContain('Lowest for saleNone');
  expect(inputs()).toHaveLength(2);
  expect(status()).toContain('Your TNB is set aside until a seller accepts your price');
});

it('does not place what the member cannot pay for', async () => {
  await render({tnbBalance: 100});

  type(inputs()[0], '25');

  expect(status()).toBe('You need 300 TNB for this and have 100.');
  expect(button('Buy EYE').disabled).toBe(true);
});

it('does not trade with an order of the member', async () => {
  await render({sellOrders: [makeOrder(1, 10, 20, 2), makeOrder(2, 12, 10)]});

  type(inputs()[0], '5');

  expect(status()).toBe('This would buy the EYE you offer yourself at 10 TNB. Cancel that order first.');
  expect(button('Buy EYE').disabled).toBe(true);
});

it('says why an order was turned down', async () => {
  (createExchangeOrder as jest.Mock).mockRejectedValue({
    response: {data: {non_field_errors: ['Total exceeds balance']}},
  });
  await render();

  type(inputs()[0], '5');
  await act(async () => button('Buy EYE').click());

  expect(displayToast).toHaveBeenCalledWith('Total exceeds balance', ToastType.ERROR);
  expect(onOrderPlaced).not.toHaveBeenCalled();
  // What was typed stays, so it can be corrected
  expect(inputs()[0].value).toBe('5');
});

it('shows a visitor the market and the way in, without a form', async () => {
  mockAuthenticated = false;
  await render();

  expect(container.textContent).toContain('Lowest for sale10 TNB');
  expect(container.querySelector('[data-testid="auth-buttons"]')).not.toBeNull();
  expect(container.querySelector('form')).toBeNull();
});
