import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';

import {getOwnExchangeOrders} from 'api/exchangeOrders';
import {getWhitepaper} from 'api/whitepapers';
import {Currency, CurrencyListing, ExchangeOrder, Wallet} from 'types';
import {displayErrorToast, displayToast} from 'utils/toasts';

import Detail from './index';

interface MockAction {
  id?: number;
  payload?: unknown;
  type: string;
}

jest.mock('api/exchangeOrders', () => ({getOwnExchangeOrders: jest.fn()}));
jest.mock('api/whitepapers', () => ({deleteWhitepaper: jest.fn(), getWhitepaper: jest.fn()}));
jest.mock('containers/OrderBookWebSocket', () => ({assetPairId}: {assetPairId: number | null}) => (
  <div data-testid="book-socket">{String(assetPairId)}</div>
));
jest.mock('components/DropdownMenu', () => ({options}: {options: {label: string}[]}) => (
  <div data-testid="menu">{options.map(({label}) => label).join(', ')}</div>
));
jest.mock('dispatchers/currencies', () => ({
  deleteCurrency: (id: number) => ({id, type: 'delete-currency'}),
  getCurrency: (id: number) => ({id, type: 'get-currency'}),
}));
jest.mock('dispatchers/orderBook', () => ({getOrderBook: (id: number) => ({id, type: 'get-order-book'})}));
jest.mock('dispatchers/wallets', () => ({
  createWallet: (payload: unknown) => ({payload, type: 'create-wallet'}),
  getAllUserWallets: () => ({type: 'get-wallets'}),
}));
let mockAuthenticated = false;
jest.mock('hooks', () => ({
  useIsAuthenticated: () => mockAuthenticated,
  useToggle: jest.requireActual('hooks/useToggle').default,
}));
jest.mock('modals/CancelOrderModal', () => ({onCancelled, order}: any) => (
  <button onClick={() => onCancelled(order)} type="button">
    Confirm cancelling order {order.id}
  </button>
));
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
jest.mock('./ActivitySection', () => ({currencyId, refreshKey, ticker}: any) => (
  <div data-testid="activity">
    Activity of {ticker} ({currencyId}) {refreshKey}
  </div>
));
jest.mock('./BalancesSection', () => ({refreshTrigger}: {refreshTrigger: string}) => (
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
jest.mock('./HoldingPanel', () => ({currency, onSendClick, onWalletClick}: any) => (
  <div data-testid="holding">
    <span>
      {currency.user_balance} available, {currency.user_reserved || 0} in orders
    </span>
    <button onClick={onSendClick} type="button">
      Send
    </button>
    <button onClick={onWalletClick} type="button">
      Open wallet
    </button>
  </div>
));
jest.mock('./OpenOrders', () => ({onCancelClick, orders}: any) => (
  <div data-testid="open-orders">
    {orders.map((order: {id: number}) => (
      <button key={order.id} onClick={() => onCancelClick(order)} type="button">
        Cancel order {order.id}
      </button>
    ))}
  </div>
));
jest.mock('./OrderBook', () => ({buyOrders, isLoading, sellOrders}: any) => (
  <div data-testid="order-book">
    {isLoading ? 'Loading the book' : `${buyOrders.length} to buy, ${sellOrders.length} to sell`}
  </div>
));
jest.mock('./PriceHistory', () => ({assetPairId}: {assetPairId: number}) => (
  <div data-testid="price-history">Price history of pair {assetPairId}</div>
));
jest.mock('./SupplySection', () => ({refreshTrigger}: {refreshTrigger: number}) => (
  <div data-testid="supply">Supply section {refreshTrigger}</div>
));
jest.mock('./TradePanel', () => ({buyOrders, coinBalance, isLoading, onOrderPlaced, sellOrders, tnbBalance}: any) => (
  <div data-testid="trade">
    <span>
      {isLoading ? 'Loading the offers' : `${buyOrders.length} to buy, ${sellOrders.length} to sell`}, {coinBalance}{' '}
      coins, {tnbBalance} TNB
    </span>
    <button onClick={onOrderPlaced} type="button">
      Place order
    </button>
  </div>
));
jest.mock('./WhitepaperSection', () => () => <div data-testid="whitepaper">Whitepaper section</div>);
const mockActions: MockAction[] = [];
const mockGetCurrency = jest.fn();
const mockGetOrderBook = jest.fn();
const mockGetWallets = jest.fn();
let mockState: {
  currencies: {byId: Record<number, Currency>};
  orderBook: {buyOrders: ExchangeOrder[]; sellOrders: ExchangeOrder[]};
  self: {id: number | null};
  wallets: {wallets: Record<number, Wallet>};
};
// One function for every render, as the real dispatch is
const mockDispatch = (action: MockAction) => {
  mockActions.push(action);
  if (action.type === 'get-currency') return mockGetCurrency(action.id);
  if (action.type === 'get-order-book') return mockGetOrderBook(action.id);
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
const TNB_WALLET = {balance: 900, currency: {id: 1, ticker: 'TNB'}, id: 10} as Wallet;
const OPEN_ORDER = {filled_quantity: 0, id: 55, owner: 9, price: 60, quantity: 100} as ExchangeOrder;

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
  mockAuthenticated = false;
  mockState = {
    currencies: {byId: {7: makeCurrency()}},
    orderBook: {buyOrders: [], sellOrders: [OPEN_ORDER]},
    self: {id: 9},
    wallets: {wallets: {}},
  };
  mockGetCurrency.mockReset().mockResolvedValue(makeCurrency());
  mockGetOrderBook.mockReset().mockResolvedValue(undefined);
  mockGetWallets.mockReset().mockResolvedValue([WALLET]);
  (getOwnExchangeOrders as jest.Mock).mockReset().mockResolvedValue({count: 0, next: null, results: []});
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
  // What has been happening with the currency comes first, the holders are one tab away
  expect(find('activity')!.textContent).toContain('Activity of BNSI (7)');
  expect(tab('Activity').getAttribute('aria-selected')).toBe('true');
  expect(tab('Holders').textContent).toBe('Holders11');
  expect(find('holders')).toBeNull();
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

it('has no price history and no trading for the default currency, which every price is quoted in', async () => {
  mockState.currencies.byId = {7: makeCurrency({asset_pair_id: null, price: 1, ticker: 'TNB'})};
  await render();

  expect(find('price-history')).toBeNull();
  expect(find('trade')).toBeNull();
  expect(tab('Order book')).toBeUndefined();
  expect(mockGetOrderBook).not.toHaveBeenCalled();
  expect(find('book-socket')!.textContent).toBe('null');
});

it('puts buying and selling on the page, with the offers of the currency and nothing of a member for a visitor', async () => {
  await render();

  expect(mockGetOrderBook).toHaveBeenCalledWith(12);
  expect(find('book-socket')!.textContent).toBe('12');
  expect(find('trade')!.textContent).toContain('0 to buy, 1 to sell, 0 coins, 0 TNB');
  // The wallets and the orders belong to a member
  expect(mockGetWallets).not.toHaveBeenCalled();
  expect(getOwnExchangeOrders).not.toHaveBeenCalled();
  expect(find('open-orders')).toBeNull();
});

it('does not show the offers of another currency while those of this one are on their way', async () => {
  mockGetOrderBook.mockReturnValue(new Promise(() => {}));
  await render();

  expect(find('trade')!.textContent).toContain('Loading the offers');
});

it('gives a member what they can trade with and their open orders, and reads both again after an order', async () => {
  mockAuthenticated = true;
  mockState.currencies.byId = {7: makeCurrency({user_balance: 0, user_reserved: 100})};
  mockState.wallets.wallets = {10: TNB_WALLET, 70: {...WALLET, balance: 40}};
  (getOwnExchangeOrders as jest.Mock).mockResolvedValue({count: 1, next: null, results: [OPEN_ORDER]});
  await render();

  expect(mockGetWallets).toHaveBeenCalledTimes(1);
  expect(getOwnExchangeOrders).toHaveBeenCalledWith({is_open: true, page_size: 100, primary_currency: 7});
  // The wallet says what can be spent right now, the currency what waits in orders
  expect(find('trade')!.textContent).toContain('40 coins, 900 TNB');
  expect(find('holding')!.textContent).toContain('40 available, 100 in orders');
  expect(find('open-orders')).not.toBeNull();

  await click(button('Place order'));

  expect(mockGetCurrency).toHaveBeenCalledTimes(2);
  expect(getOwnExchangeOrders).toHaveBeenCalledTimes(2);
});

it('reads the orders again after one was cancelled', async () => {
  mockAuthenticated = true;
  (getOwnExchangeOrders as jest.Mock).mockResolvedValue({count: 1, next: null, results: [OPEN_ORDER]});
  await render();

  await click(button('Cancel order 55'));
  (getOwnExchangeOrders as jest.Mock).mockResolvedValue({count: 0, next: null, results: []});
  await click(button('Confirm cancelling order 55'));

  expect(getOwnExchangeOrders).toHaveBeenCalledTimes(2);
  expect(find('open-orders')).toBeNull();
});

it('shows every offer on the order book tab', async () => {
  await render('/currencies/7?tab=order-book');

  expect(find('order-book')!.textContent).toBe('0 to buy, 1 to sell');
  expect(find('activity')).toBeNull();
});

it('opens the tab the address names and keeps the address in step with the tabs', async () => {
  await render('/currencies/7?tab=supply');

  expect(find('supply')).not.toBeNull();
  expect(find('activity')).toBeNull();

  await click(tab('Whitepaper'));
  expect(currentAddress).toBe('/currencies/7?tab=whitepaper');
  expect(find('whitepaper')).not.toBeNull();

  await click(tab('Holders'));
  expect(currentAddress).toBe('/currencies/7?tab=holders');
  expect(find('holders')).not.toBeNull();

  // The tab a visitor lands on needs no name in the address
  await click(tab('Activity'));
  expect(currentAddress).toBe('/currencies/7');
  expect(find('activity')).not.toBeNull();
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
  await render('/currencies/7?tab=holders');
  expect(mockGetCurrency).toHaveBeenCalledTimes(1);
  expect(find('holders')!.textContent).toMatch(/^Holders section 0:/);

  await click(button('Mint'));
  await click(button('Finish minting'));

  expect(mockGetCurrency).toHaveBeenCalledTimes(2);
  expect(find('holders')!.textContent).toMatch(/^Holders section 1:/);
});

it('reads the holders and the feed again when the coins of the member change, whatever changed them', async () => {
  mockAuthenticated = true;
  mockState.currencies.byId = {7: makeCurrency({user_balance: 40})};
  mockState.wallets.wallets = {70: {...WALLET, balance: 40}};
  await render('/currencies/7?tab=holders');
  const before = find('holders')!.textContent;

  // A tip that arrived, say: no trade, and nothing this page did
  mockState.wallets.wallets = {70: {...WALLET, balance: 65}};
  await render('/currencies/7?tab=holders');

  expect(find('holders')!.textContent).not.toBe(before);
  expect(find('holders')!.textContent).toMatch(/:65$/);

  await click(tab('Activity'));
  expect(find('activity')!.textContent).toContain(':65:');
});

it('copies the address of the currency, without the tab that happens to be open', async () => {
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.assign(navigator, {clipboard: {writeText}});
  await render('/currencies/7?tab=supply');

  await click(button('Copy link'));

  expect(writeText).toHaveBeenCalledWith(`${window.location.origin}/currencies/7`);
  expect(displayToast).toHaveBeenCalledWith('Link copied.', expect.anything());

  writeText.mockRejectedValue(new Error('Not allowed'));
  await click(button('Copy link'));

  expect(displayErrorToast).toHaveBeenCalledWith('Error copying the link');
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
