import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {CurrencyListing} from 'types';

import HoldingPanel from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
const onSendClick = jest.fn();
const onWalletClick = jest.fn();

const makeCurrency = (overrides: Partial<CurrencyListing> = {}): CurrencyListing =>
  ({
    domain: null,
    price: 50,
    ticker: 'BNSI',
    total_minted: 30000,
    user_balance: 22025,
    ...overrides,
  }) as CurrencyListing;

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent === text)!;
const render = async (currency: CurrencyListing) => {
  await act(async () =>
    root.render(<HoldingPanel currency={currency} onSendClick={onSendClick} onWalletClick={onWalletClick} />),
  );
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('shows the balance, what it is worth at the last trade price and how much of the supply it is', async () => {
  await render(makeCurrency());

  expect(container.textContent).toContain('You hold');
  expect(container.textContent).toContain('22,025 BNSI');
  expect(container.textContent).toContain('About 1,101,250 TNB at the last trade price · 73.4% of the supply');
});

it('leaves the worth out for a currency that was never traded', async () => {
  await render(makeCurrency({price: null}));

  expect(container.textContent).toContain('73.4% of the supply');
  expect(container.textContent).not.toContain('at the last trade price');
});

it('does not price the default currency in itself', async () => {
  await render(makeCurrency({price: 1, ticker: 'TNB', total_minted: 31_000_000, user_balance: 906777}));

  expect(container.textContent).toContain('906,777 TNB');
  expect(container.textContent).toContain('2.9% of the supply');
  expect(container.textContent).not.toContain('at the last trade price');
});

it('leaves the share out for an external currency, whose supply is not known here', async () => {
  await render(makeCurrency({domain: 'battlecore.app', price: 1, total_minted: 0, user_balance: 40}));

  expect(container.textContent).toContain('About 40 TNB at the last trade price');
  expect(container.textContent).not.toContain('of the supply');
});

it('counts the coins in open orders and tells them apart from what can be spent', async () => {
  await render(makeCurrency({user_balance: 2025, user_reserved: 20000}));

  expect(container.textContent).toContain('22,025 BNSI');
  expect(container.textContent).toContain('2,025 available');
  expect(container.textContent).toContain('20,000 in your open orders');
  expect(container.textContent).toContain('About 1,101,250 TNB at the last trade price · 73.4% of the supply');
});

it('has nothing to send while every coin waits in an open order', async () => {
  await render(makeCurrency({user_balance: 0, user_reserved: 500}));

  expect(container.textContent).toContain('500 BNSI');
  expect(container.textContent).toContain('0 available');
  expect(button('Send')).toBeUndefined();
  expect(button('Open wallet')).toBeDefined();
});

it('says nothing about orders when there are none', async () => {
  await render(makeCurrency());

  expect(container.textContent).not.toContain('available');
  expect(container.textContent).not.toContain('open orders');
});

it('offers to send the coins and to open the wallet', async () => {
  await render(makeCurrency());

  act(() => button('Send').click());
  expect(onSendClick).toHaveBeenCalledTimes(1);

  act(() => button('Open wallet').click());
  expect(onWalletClick).toHaveBeenCalledTimes(1);
});
