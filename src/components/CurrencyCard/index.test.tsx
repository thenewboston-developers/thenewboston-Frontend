import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {CurrencyListing} from 'types';

import CurrencyCard, {CurrencyCardProps} from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const makeCurrency = (overrides: Partial<CurrencyListing> = {}): CurrencyListing =>
  ({
    asset_pair_id: 12,
    best_ask: null,
    best_bid: null,
    created_date: '2025-06-14T00:06:32Z',
    description: 'The token of bonsai lovers.',
    domain: null,
    holder_count: 1234,
    id: 7,
    logo: 'bnsi.png',
    owner: {avatar: null, id: 3, username: 'bucky'},
    price: 50,
    ticker: 'BNSI',
    total_minted: 30000,
    user_balance: null,
    user_reserved: null,
    ...overrides,
  }) as unknown as CurrencyListing;

const render = async (currency: CurrencyListing, props: Partial<CurrencyCardProps> = {}) => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <CurrencyCard currency={currency} {...props} />
      </MemoryRouter>,
    ),
  );
};
// The figures by their labels, for example {Holders: '1,234'}
const stats = () =>
  Object.fromEntries(
    Array.from(container.querySelectorAll('dt')).map((label) => [
      label.textContent,
      label.nextElementSibling!.textContent,
    ]),
  );
const tradeLink = () => container.querySelector('a[aria-label^="Buy or sell"]');

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('shows the currency, its owner, its figures and the way to its page, where it is bought and sold', async () => {
  await render(makeCurrency());

  const link = container.querySelector('a[aria-label="BNSI currency details"]')!;
  expect(link.getAttribute('href')).toBe('/currencies/7');
  expect(link.textContent).toBe('BNSI');
  expect(container.querySelector('a[href="/profile/3"]')).not.toBeNull();
  expect(container.textContent).toContain('The token of bonsai lovers.');
  expect(stats()).toEqual({Holders: '1,234', Price: '50 TNB', Supply: '30,000'});
  expect(tradeLink()!.getAttribute('href')).toBe('/currencies/7');
  expect(tradeLink()!.getAttribute('aria-label')).toBe('Buy or sell BNSI');
});

it('rounds a large supply', async () => {
  await render(makeCurrency({total_minted: 1_000_000_000}));

  expect(stats().Supply).toBe('1B');
  expect(container.querySelector('[title="1,000,000,000 BNSI minted"]')).not.toBeNull();
});

it('leaves the price of a currency that was never traded empty', async () => {
  await render(makeCurrency({price: null}));

  expect(stats().Price).toBe('—');
  expect(container.querySelector('[title="Not traded yet"]')).not.toBeNull();
});

it('says that a currency has no description yet', async () => {
  await render(makeCurrency({description: null}));

  expect(container.textContent).toContain('No description yet.');
});

it('marks the default currency, which has no trading desk of its own', async () => {
  await render(makeCurrency({asset_pair_id: null, price: 1, ticker: 'TNB'}));

  expect(container.textContent).toContain('Base currency');
  expect(stats().Price).toBe('1 TNB');
  expect(tradeLink()).toBeNull();
});

it('names the network of an external currency instead of a supply it does not know', async () => {
  await render(makeCurrency({domain: 'battlecore.app', total_minted: 0}));

  expect(container.textContent).toContain('battlecore.app');
  expect(stats().Supply).toBe('—');
  expect(container.querySelector('[title="Minted on battlecore.app"]')).not.toBeNull();
});

it('marks a currency of the last thirty days as new', async () => {
  await render(makeCurrency({created_date: new Date() as unknown as CurrencyListing['created_date']}));
  expect(container.textContent).toContain('New');

  await render(makeCurrency());
  expect(container.textContent).not.toContain('New');
});

it('shows what the member holds, and nothing for an empty or missing wallet', async () => {
  await render(makeCurrency({user_balance: 22025}));
  expect(container.querySelector('[aria-label="You hold 22,025 BNSI"]')!.textContent).toBe('22,025');

  await render(makeCurrency({user_balance: 0}));
  expect(container.querySelector('[aria-label^="You hold"]')).toBeNull();

  await render(makeCurrency({user_balance: null}));
  expect(container.querySelector('[aria-label^="You hold"]')).toBeNull();
});

it('counts the coins that wait in open orders as held', async () => {
  await render(makeCurrency({user_balance: 25, user_reserved: 75}));
  expect(container.querySelector('[aria-label="You hold 100 BNSI"]')!.textContent).toBe('100');

  await render(makeCurrency({user_balance: 0, user_reserved: 75}));
  expect(container.querySelector('[aria-label="You hold 75 BNSI"]')).not.toBeNull();
});

it('says what the market offers right now, and the day of creation when it offers nothing', async () => {
  await render(makeCurrency({best_ask: 1200, best_bid: 900}));
  expect(container.textContent).toContain('For sale from 1,200 TNB');
  expect(container.textContent).not.toContain('Created');

  await render(makeCurrency({best_bid: 900}));
  expect(container.textContent).toContain('Buyers offer 900 TNB');

  await render(makeCurrency());
  expect(container.textContent).toContain('Created');
});

it('shows other figures, another badge and another line at the bottom where a page asks for them', async () => {
  await render(makeCurrency({user_balance: 22025}), {
    badge: {label: 'Creator', tone: 'blue'},
    footnote: 'Last price 50 TNB',
    hideHolding: true,
    stats: [
      {label: 'Balance', title: '2,000,000 BNSI', value: '2M'},
      {label: 'Rank', unit: 'of 18', value: '#2'},
      {isEmpty: true, label: 'Share', value: '—'},
    ],
  });

  expect(stats()).toEqual({Balance: '2M', Rank: '#2 of 18', Share: '—'});
  expect(container.querySelector('[title="2,000,000 BNSI"]')).not.toBeNull();
  expect(container.textContent).toContain('Creator');
  expect(container.textContent).toContain('Last price 50 TNB');
  expect(container.textContent).not.toContain('Created');
  expect(container.querySelector('[aria-label^="You hold"]')).toBeNull();
  // The rest of the card stays what it is everywhere
  expect(container.querySelector('a[aria-label="BNSI currency details"]')!.getAttribute('href')).toBe('/currencies/7');
  expect(tradeLink()!.getAttribute('href')).toBe('/currencies/7');
});
