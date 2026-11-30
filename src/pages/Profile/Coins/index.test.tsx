import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';

import {getUserWallets} from 'api/userWallets';
import {UserWallet} from 'types';
import {displayErrorToast} from 'utils/toasts';

import Coins from './index';
import {clearRememberedWallets} from './utils';

jest.mock('api/userWallets', () => ({getUserWallets: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
let mockSelfId: number | null = null;
jest.mock('hooks', () => ({
  useScrollRestoration: () => ({current: null}),
  useUser: (id: string) => ({id: Number(id), username: 'bucky'}),
}));
jest.mock('react-redux', () => ({
  useSelector: (selector: (state: unknown) => unknown) => selector({self: {id: mockSelfId}}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let currentAddress = '';
let root: Root;

const makeWallet = (id: number, ticker: string, wallet: Partial<UserWallet> = {}): UserWallet =>
  ({
    balance: 1000 - id,
    currency: {
      asset_pair_id: id + 100,
      created_date: '2025-06-14T00:06:32Z',
      description: `${ticker} description`,
      domain: null,
      holder_count: 10,
      id,
      logo: `${ticker}.png`,
      owner: {avatar: null, id: 3, username: 'bucky'},
      price: 2,
      ticker,
      total_minted: 10000,
      user_balance: null,
    },
    id,
    is_owner: false,
    rank: id,
    total_users: 10,
    ...wallet,
  }) as unknown as UserWallet;
const WALLETS = [makeWallet(1, 'MOON'), makeWallet(2, 'BNSI', {is_owner: true}), makeWallet(3, 'ACID')];

const AddressProbe = () => {
  const location = useLocation();
  currentAddress = `${location.pathname}${location.search}`;
  return null;
};
const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent!.startsWith(text))!;
const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });
};
const render = async (address = '/profile/5/coins') => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={[address]}>
        <AddressProbe />
        <Routes>
          <Route element={<Coins />} path="/profile/:id/coins" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};
const select = () => container.querySelector<HTMLSelectElement>('select[aria-label="Sort coins"]');
const summary = () => container.querySelector('[aria-live="polite"]')!.textContent;
const tickers = () =>
  Array.from(container.querySelectorAll('article')).map((card) => card.querySelector('a')!.textContent);

beforeEach(() => {
  clearRememberedWallets();
  mockSelfId = null;
  (getUserWallets as jest.Mock).mockResolvedValue(WALLETS);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('lists the coins of the member, the largest balance first', async () => {
  await render();

  expect(getUserWallets).toHaveBeenCalledWith(5);
  expect(tickers()).toEqual(['MOON', 'BNSI', 'ACID']);
  expect(summary()).toBe('3 coins');
  expect(select()!.value).toBe('balance');
});

it('holds the place of the coins until they arrive', async () => {
  (getUserWallets as jest.Mock).mockReturnValue(new Promise(() => {}));
  await render();

  expect(container.querySelector('[aria-label="Loading coins"]')).not.toBeNull();
  expect(tickers()).toEqual([]);
  expect(select()).toBeNull();
});

it('orders the coins as asked and keeps the order in the address', async () => {
  await render();

  await act(async () => {
    select()!.value = 'ticker';
    select()!.dispatchEvent(new Event('change', {bubbles: true}));
  });

  expect(tickers()).toEqual(['ACID', 'BNSI', 'MOON']);
  expect(currentAddress).toBe('/profile/5/coins?sort=ticker');
  // The coins were ordered where they are, not asked for again
  expect(getUserWallets).toHaveBeenCalledTimes(1);
});

it('starts from the order and the filter in the address', async () => {
  await render('/profile/5/coins?show=created&sort=ticker');

  expect(tickers()).toEqual(['BNSI']);
  expect(summary()).toBe('1 coin created by bucky');
  expect(button('Created').getAttribute('aria-pressed')).toBe('true');
});

it('narrows the coins to the ones the member created', async () => {
  await render();

  expect(button('All').textContent).toBe('All3');
  expect(button('Created').textContent).toBe('Created1');

  await click(button('Created'));

  expect(tickers()).toEqual(['BNSI']);
  expect(summary()).toBe('1 coin created by bucky');
  expect(currentAddress).toBe('/profile/5/coins?show=created');

  await click(button('All'));

  expect(tickers()).toEqual(['MOON', 'BNSI', 'ACID']);
  expect(currentAddress).toBe('/profile/5/coins');
});

it('offers no filter where it would not tell any coins apart', async () => {
  (getUserWallets as jest.Mock).mockResolvedValue([makeWallet(1, 'MOON'), makeWallet(2, 'ACID')]);
  await render('/profile/5/coins?show=created');

  expect(container.querySelector('[role="group"]')).toBeNull();
  expect(tickers()).toEqual(['MOON', 'ACID']);
  expect(summary()).toBe('2 coins');
});

it('offers no order for a single coin', async () => {
  (getUserWallets as jest.Mock).mockResolvedValue([makeWallet(1, 'MOON')]);
  await render();

  expect(tickers()).toEqual(['MOON']);
  expect(summary()).toBe('1 coin');
  expect(select()).toBeNull();
});

it('says that a member has no coins yet', async () => {
  (getUserWallets as jest.Mock).mockResolvedValue([]);
  await render();

  expect(container.textContent).toContain('bucky has no coins yet');
  expect(container.querySelector('a[href="/currencies/home"]')).toBeNull();
});

it('shows a member without coins the way to the currencies', async () => {
  mockSelfId = 5;
  (getUserWallets as jest.Mock).mockResolvedValue([]);
  await render();

  expect(container.textContent).toContain('You have no coins yet');
  expect(container.querySelector('a[href="/currencies/home"]')!.textContent).toBe('Explore currencies');
});

it('offers another try when the coins do not arrive', async () => {
  (getUserWallets as jest.Mock).mockRejectedValueOnce(new Error('offline'));
  await render();

  expect(displayErrorToast).toHaveBeenCalledWith('Error fetching coins');
  expect(container.querySelector('[role="alert"]')!.textContent).toContain('The coins could not be loaded');

  await click(button('Try again'));

  expect(tickers()).toEqual(['MOON', 'BNSI', 'ACID']);
});
