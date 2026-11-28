import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {Currency, CurrencyListing} from 'types';

import CurrencyInfoSection from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
const onMintClick = jest.fn();

const BASE = {
  created_date: '2025-06-14T00:06:32Z',
  description: 'The token of bonsai lovers.',
  domain: null,
  id: 7,
  logo: 'bnsi.png',
  owner: {avatar: null, id: 3, username: 'bucky'},
  ticker: 'BNSI',
};
const makeCurrency = (overrides: Partial<CurrencyListing> = {}): CurrencyListing =>
  ({
    ...BASE,
    asset_pair_id: 12,
    holder_count: 11,
    price: 50,
    total_minted: 30000,
    user_balance: null,
    ...overrides,
  }) as unknown as CurrencyListing;

const mintButton = () =>
  Array.from(container.querySelectorAll('button')).find((button) => button.textContent === 'Mint');
const render = async (currency: Currency, isOwner = false) => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <CurrencyInfoSection currency={currency} isOwner={isOwner} onMintClick={onMintClick} />
      </MemoryRouter>,
    ),
  );
};
// The figures by their labels, each with its note: {Holders: ['11', 'Wallets with coins']}
const stats = () =>
  Object.fromEntries(
    Array.from(container.querySelectorAll('dt')).map((label) => [
      label.textContent,
      Array.from(label.parentElement!.querySelectorAll('dd')).map((value) => value.textContent),
    ]),
  );
const tradeLink = () => container.querySelector('a[href^="/exchange/trade/"]');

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

it('introduces the currency with its owner, its figures and the way to trade it', async () => {
  await render(makeCurrency());

  expect(container.querySelector('h1')!.textContent).toBe('BNSI');
  expect(container.querySelector('a[href="/profile/3"]')).not.toBeNull();
  expect(container.textContent).toContain('The token of bonsai lovers.');
  expect(stats()).toMatchObject({
    Holders: ['11', 'Wallets with coins'],
    Price: ['50 TNB', 'At the last trade'],
    Supply: ['30,000', 'Coins minted'],
  });
  expect(stats().Created[1]).toBe('1 year ago');
  expect(tradeLink()!.getAttribute('href')).toBe('/exchange/trade/12');
  expect(mintButton()).toBeUndefined();
});

it('lets the owner mint coins', async () => {
  await render(makeCurrency(), true);

  act(() => mintButton()!.click());

  expect(onMintClick).toHaveBeenCalledTimes(1);
});

it('says that a currency was never traded', async () => {
  await render(makeCurrency({price: null}));

  expect(stats().Price).toEqual(['—', 'Not traded yet']);
});

it('counts a single holder in the singular', async () => {
  await render(makeCurrency({holder_count: 1}));

  expect(stats().Holders).toEqual(['1', 'Wallet with coins']);
});

it('marks the default currency, which is not traded against itself', async () => {
  await render(makeCurrency({asset_pair_id: null, price: 1, ticker: 'TNB'}));

  expect(container.textContent).toContain('Base currency');
  expect(stats().Price).toEqual(['1 TNB', 'Every price is in TNB']);
  expect(tradeLink()).toBeNull();
});

it('names the network of an external currency, which cannot be minted here', async () => {
  await render(makeCurrency({domain: 'battlecore.app', total_minted: 0}), true);

  expect(stats()['Issued by']).toEqual(['battlecore.app', 'Its own network']);
  expect(stats().Supply).toBeUndefined();
  expect(mintButton()).toBeUndefined();
});

it('marks a currency of the last thirty days as new', async () => {
  await render(makeCurrency({created_date: '2026-11-20T00:00:00Z' as unknown as CurrencyListing['created_date']}));

  expect(container.textContent).toContain('New');
});

it('shows a currency that arrived without its figures and holds their room until they are known', async () => {
  await render(BASE as unknown as Currency);

  expect(container.querySelector('h1')!.textContent).toBe('BNSI');
  expect(stats().Price).toEqual([]);
  expect(stats().Holders).toEqual([]);
  expect(stats().Supply).toEqual([]);
  expect(tradeLink()).toBeNull();
});
