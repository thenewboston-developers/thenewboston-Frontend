import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';

import {getWhitepaper} from 'api/whitepapers';
import {Currency, CurrencyListing, Wallet} from 'types';

import Detail from './index';

interface MockAction {
  id?: number;
  payload?: unknown;
  type: string;
}

jest.mock('api/whitepapers', () => ({deleteWhitepaper: jest.fn(), getWhitepaper: jest.fn()}));
jest.mock('components/DropdownMenu', () => ({options}: {options: {label: string}[]}) => (
  <div data-testid="menu">{options.map(({label}) => label).join(', ')}</div>
));
jest.mock('dispatchers/currencies', () => ({
  deleteCurrency: (id: number) => ({id, type: 'delete-currency'}),
  getCurrency: (id: number) => ({id, type: 'get-currency'}),
}));
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: () => ({type: 'get-wallets'})}));
jest.mock('hooks', () => ({useToggle: jest.requireActual('hooks/useToggle').default}));
jest.mock('modals/ConfirmationModal', () => () => <div>Confirmation modal</div>);
jest.mock('modals/CurrencyModal', () => () => <div>Currency modal</div>);
jest.mock('modals/MintModal', () => ({onSuccess}: {onSuccess(): void}) => (
  <button onClick={onSuccess} type="button">
    Finish minting
  </button>
));
jest.mock('modals/SendModal', () => () => <div>Send modal</div>);
jest.mock('modals/WhitepaperModal', () => () => <div>Whitepaper modal</div>);
jest.mock('store/manager', () => ({updateManager: (payload: unknown) => ({payload, type: 'update-manager'})}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn(), displayToast: jest.fn()}));
jest.mock('./BalancesSection', () => ({refreshTrigger}: {refreshTrigger: number}) => (
  <div data-testid="holders">Holders section {refreshTrigger}</div>
));
jest.mock('./CurrencyInfoSection', () => ({currency, isOwner, onMintClick}: any) => (
  <div data-testid="summary">
    {currency.ticker} {isOwner ? 'owner' : 'visitor'}
    <button onClick={onMintClick} type="button">
      Mint
    </button>
  </div>
));
jest.mock('./HoldingPanel', () => ({onSendClick, onWalletClick}: any) => (
  <div data-testid="holding">
    <button onClick={onSendClick} type="button">
      Send
    </button>
    <button onClick={onWalletClick} type="button">
      Open wallet
    </button>
  </div>
));
jest.mock('./PriceHistory', () => ({assetPairId}: {assetPairId: number}) => (
  <div data-testid="price-history">Price history of pair {assetPairId}</div>
));
jest.mock('./SupplySection', () => ({refreshTrigger}: {refreshTrigger: number}) => (
  <div data-testid="supply">Supply section {refreshTrigger}</div>
));
jest.mock('./WhitepaperSection', () => () => <div data-testid="whitepaper">Whitepaper section</div>);
const mockActions: MockAction[] = [];
const mockGetCurrency = jest.fn();
const mockGetWallets = jest.fn();
let mockState: {
  currencies: {byId: Record<number, Currency>};
  self: {id: number | null};
  wallets: {wallets: Record<number, Wallet>};
};
// One function for every render, as the real dispatch is
const mockDispatch = (action: MockAction) => {
  mockActions.push(action);
  if (action.type === 'get-currency') return mockGetCurrency(action.id);
  if (action.type === 'get-wallets') return mockGetWallets();
  return action;
};
jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) => selector(mockState),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let currentAddress = '';
let root: Root;

const makeCurrency = (overrides: Partial<CurrencyListing> = {}): CurrencyListing =>
  ({
    asset_pair_id: 12,
    domain: null,
    holder_count: 11,
    id: 7,
    owner: {id: 3, username: 'bucky'},
    price: 50,
    ticker: 'BNSI',
    total_minted: 30000,
    user_balance: null,
    ...overrides,
  }) as unknown as CurrencyListing;
const WALLET = {balance: 22025, currency: {id: 7, ticker: 'BNSI'}, id: 70} as Wallet;

const AddressProbe = () => {
  const location = useLocation();
  currentAddress = `${location.pathname}${location.search}`;
  return null;
};
const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent!.trim().startsWith(text))!;
const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });
};
const find = (testId: string) => container.querySelector(`[data-testid="${testId}"]`);
// Opens the page the way a card of the list does when there is a list to come from, and directly otherwise
const render = async (address = '/currencies/7', fromList = false) => {
  const entries = fromList
    ? [
        '/currencies/home?page=2',
        {pathname: address.split('?')[0], search: address.split('?')[1] || '', state: {fromCurrencyList: true}},
      ]
    : [address];

  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
        <AddressProbe />
        <Routes>
          <Route element={<div>The list of currencies</div>} path="/currencies/home" />
          <Route element={<Detail />} path="/currencies/:id" />
          <Route element={<div>The wallet page</div>} path="/wallets/home" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};
const tab = (text: string) =>
  Array.from(container.querySelectorAll('[role="tab"]')).find((element) => element.textContent!.startsWith(text))!;

beforeEach(() => {
  mockActions.length = 0;
  mockState = {currencies: {byId: {7: makeCurrency()}}, self: {id: 9}, wallets: {wallets: {}}};
  mockGetCurrency.mockResolvedValue(makeCurrency());
  mockGetWallets.mockResolvedValue([WALLET]);
  (getWhitepaper as jest.Mock).mockResolvedValue(null);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('shows a currency the app already knows at once and reads it again', async () => {
  await render();

  expect(find('summary')!.textContent).toContain('BNSI visitor');
  expect(mockGetCurrency).toHaveBeenCalledWith(7);
  expect(find('price-history')!.textContent).toBe('Price history of pair 12');
  expect(find('holders')).not.toBeNull();
  expect(tab('Holders').textContent).toBe('Holders11');
  expect(tab('Holders').getAttribute('aria-selected')).toBe('true');
  // Nothing to say about coins the member does not have, and nothing to manage for someone else's currency
  expect(find('holding')).toBeNull();
  expect(find('menu')).toBeNull();
});

it('holds the place of a currency that is on its way, and says so when there is none', async () => {
  mockState.currencies.byId = {};
  let failLoading: (error: Error) => void = () => undefined;
  mockGetCurrency.mockReturnValue(
    new Promise((_, reject) => {
      failLoading = reject;
    }),
  );
  await render();

  expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  expect(container.textContent).not.toContain('Currency not found');

  await act(async () => failLoading(new Error('Not found')));

  expect(container.textContent).toContain('Currency not found');
});

it('shows what the member holds only when they hold something', async () => {
  mockState.currencies.byId = {7: makeCurrency({user_balance: 0})};
  await render();
  expect(find('holding')).toBeNull();

  mockState.currencies.byId = {7: makeCurrency({user_balance: 22025})};
  await render();
  expect(find('holding')).not.toBeNull();
});

it('has no price history for the default currency, which every price is quoted in', async () => {
  mockState.currencies.byId = {7: makeCurrency({asset_pair_id: null, price: 1, ticker: 'TNB'})};
  await render();

  expect(find('price-history')).toBeNull();
});

it('opens the tab the address names and keeps the address in step with the tabs', async () => {
  await render('/currencies/7?tab=supply');

  expect(find('supply')).not.toBeNull();
  expect(find('holders')).toBeNull();

  await click(tab('Whitepaper'));
  expect(currentAddress).toBe('/currencies/7?tab=whitepaper');
  expect(find('whitepaper')).not.toBeNull();

  await click(tab('Holders'));
  expect(currentAddress).toBe('/currencies/7');
  expect(find('holders')).not.toBeNull();
});

it('goes back to the list it was opened from, even after the tabs were used', async () => {
  await render('/currencies/7', true);

  await click(tab('Supply'));
  await click(button('All Currencies'));

  expect(currentAddress).toBe('/currencies/home?page=2');
});

it('opens a fresh list when it was not opened from one', async () => {
  await render();

  await click(button('All Currencies'));

  expect(currentAddress).toBe('/currencies/home');
});

it('lets the owner manage the currency', async () => {
  mockState.self = {id: 3};
  await render();

  expect(find('summary')!.textContent).toContain('BNSI owner');
  expect(find('menu')!.textContent).toBe('Edit Details, Write Whitepaper, Delete');
});

it('reads the figures again after coins were minted', async () => {
  mockState.self = {id: 3};
  await render();
  expect(mockGetCurrency).toHaveBeenCalledTimes(1);
  expect(find('holders')!.textContent).toBe('Holders section 0');

  await click(button('Mint'));
  await click(button('Finish minting'));

  expect(mockGetCurrency).toHaveBeenCalledTimes(2);
  expect(find('holders')!.textContent).toBe('Holders section 1');
});

it('makes the wallet of the currency the active one before the coins are sent', async () => {
  mockState.currencies.byId = {7: makeCurrency({user_balance: 22025})};
  await render();

  await click(button('Send'));

  // The wallets were not known yet, so they were read first
  expect(mockGetWallets).toHaveBeenCalledTimes(1);
  expect(mockActions).toContainEqual({
    payload: expect.objectContaining({activeWallet: WALLET}),
    type: 'update-manager',
  });
  expect(container.textContent).toContain('Send modal');
});

it('opens the wallet of the currency without reading the wallets again when they are known', async () => {
  mockState.currencies.byId = {7: makeCurrency({user_balance: 22025})};
  mockState.wallets.wallets = {70: WALLET};
  await render();

  await click(button('Open wallet'));

  expect(mockGetWallets).not.toHaveBeenCalled();
  expect(mockActions).toContainEqual({
    payload: expect.objectContaining({activeWallet: WALLET}),
    type: 'update-manager',
  });
  expect(currentAddress).toBe('/wallets/home');
});
