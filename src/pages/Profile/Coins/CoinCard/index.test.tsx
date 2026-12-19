import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {UserWallet} from 'types';

import CoinCard from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const makeWallet = (wallet: Partial<UserWallet> = {}, currency: Partial<UserWallet['currency']> = {}): UserWallet =>
  ({
    balance: 22025,
    currency: {
      asset_pair_id: 12,
      created_date: '2025-06-14T00:06:32Z',
      description: 'The token of bonsai lovers.',
      domain: null,
      holder_count: 11,
      id: 7,
      logo: 'bnsi.png',
      owner: {avatar: null, id: 3, username: 'bucky'},
      price: 50,
      ticker: 'BNSI',
      total_minted: 30000,
      user_balance: 120,
      ...currency,
    },
    id: 1,
    is_owner: false,
    rank: 4,
    total_users: 11,
    ...wallet,
  }) as unknown as UserWallet;

const render = async (userWallet: UserWallet, isOwnProfile = false) => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <CoinCard isOwnProfile={isOwnProfile} userWallet={userWallet} username="bucky" />
      </MemoryRouter>,
    ),
  );
};
// The figures by their labels, for example {Balance: '22,025'}
const stats = () =>
  Object.fromEntries(
    Array.from(container.querySelectorAll('dt')).map((label) => [
      label.textContent,
      label.nextElementSibling!.textContent,
    ]),
  );

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('shows what the member holds of the currency, where that ranks and the share of the supply', async () => {
  await render(makeWallet());

  expect(stats()).toEqual({Balance: '22,025', Rank: '#4 of 11', Share: '73.4%'});
  expect(container.querySelector('[title="22,025 BNSI"]')).not.toBeNull();
  expect(container.querySelector('[title="Number 4 of 11 holders, by balance"]')).not.toBeNull();
  expect(container.querySelector('[title="73.4% of the 30,000 BNSI minted"]')).not.toBeNull();
  expect(container.textContent).toContain('Last price 50 TNB');
  expect(container.textContent).not.toContain('Created');
  // The rest is the card of the currencies page
  expect(container.querySelector('a[aria-label="BNSI currency details"]')!.getAttribute('href')).toBe('/currencies/7');
  expect(container.querySelector('a[aria-label="Buy or sell BNSI"]')!.getAttribute('href')).toBe('/currencies/7');
  expect(container.textContent).toContain('The token of bonsai lovers.');
});

it('rounds a large balance', async () => {
  await render(makeWallet({balance: 100_049_001}, {total_minted: 500_000_000}));

  expect(stats().Balance).toBe('100M');
  expect(container.querySelector('[title="100,049,001 BNSI"]')).not.toBeNull();
});

it('gives the three largest holders a trophy', async () => {
  await render(makeWallet({rank: 1}));
  expect(stats().Rank).toBe('#1 of 11');
  expect(container.querySelector('[title="The largest of 11 holders"] svg')).not.toBeNull();

  await render(makeWallet({rank: 3}));
  expect(container.querySelector('[title="Number 3 of 11 holders, by balance"] svg')).not.toBeNull();

  await render(makeWallet({rank: 4}));
  expect(container.querySelector('[title="Number 4 of 11 holders, by balance"] svg')).toBeNull();
});

it('names the member as the creator of their own currency', async () => {
  await render(makeWallet({is_owner: true}));
  expect(container.querySelector('[title="Created by bucky"]')!.textContent).toBe('Creator');

  await render(makeWallet());
  expect(container.textContent).not.toContain('Creator');
});

it('leaves the share of an external currency empty, which is minted on its own network', async () => {
  await render(makeWallet({}, {domain: 'battlecore.app', total_minted: 0}));

  expect(stats().Share).toBe('—');
  expect(container.querySelector('[title="Minted on battlecore.app"]')).not.toBeNull();
});

it('says that a currency was never traded', async () => {
  await render(makeWallet({}, {price: null}));

  expect(container.textContent).toContain('Not traded yet');
});

it('keeps the badge and the day of creation of the default currency, whose price says nothing', async () => {
  await render(makeWallet({is_owner: true}, {asset_pair_id: null, price: 1, ticker: 'TNB'}));

  expect(container.textContent).toContain('Base currency');
  expect(container.textContent).not.toContain('Creator');
  expect(container.textContent).toContain('Created');
  expect(container.textContent).not.toContain('Last price');
});

it('shows a visitor what they hold of the currency themselves, but not on their own profile', async () => {
  await render(makeWallet());
  expect(container.querySelector('[aria-label="You hold 120 BNSI"]')).not.toBeNull();

  await render(makeWallet(), true);
  expect(container.querySelector('[aria-label^="You hold"]')).toBeNull();
});
