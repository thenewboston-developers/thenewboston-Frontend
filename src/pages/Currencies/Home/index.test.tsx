import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, useLocation} from 'react-router-dom';

import {getCurrencies as getCurrencyCount} from 'api/currencies';
import {CurrencyListing, GetCurrenciesParams} from 'types';

import Home from './index';
import {clearRememberedPages, CurrencyPage} from './utils';

jest.mock('api/currencies', () => ({getCurrencies: jest.fn()}));
jest.mock('dispatchers/currencies', () => ({getCurrencies: (params: unknown) => params}));
jest.mock('modals/CurrencyModal', () => () => <div>Currency modal</div>);
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
jest.mock('./FeaturedCurrencies', () => () => <div>Featured currency</div>);
let mockAuthenticated = false;
const mockGetPage = jest.fn();
const mockRequireAuthentication = jest.fn();
jest.mock('hooks', () => ({
  useIsAuthenticated: () => mockAuthenticated,
  useRequireAuthentication: () => mockRequireAuthentication,
  useToggle: jest.requireActual('hooks/useToggle').default,
}));
jest.mock('react-redux', () => ({
  useDispatch: () => mockGetPage,
  useSelector: (selector: (state: unknown) => unknown) => selector({self: {id: mockAuthenticated ? 7 : null}}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let currentAddress = '';
let root: Root;

const makeCurrency = (id: number, ticker: string): CurrencyListing =>
  ({
    asset_pair_id: id + 100,
    created_date: '2025-06-14T00:06:32Z',
    description: `${ticker} description`,
    domain: null,
    holder_count: id,
    id,
    logo: `${ticker}.png`,
    owner: {avatar: null, id: 3, username: 'bucky'},
    price: null,
    ticker,
    total_minted: 1000,
    user_balance: null,
  }) as unknown as CurrencyListing;
const makePage = (tickers: string[], count = tickers.length): CurrencyPage => ({
  count,
  next: null,
  previous: null,
  results: tickers.map((ticker, index) => makeCurrency(index + 1, ticker)),
});

// A request that stays open until the test answers it
const makePendingPage = () => {
  let resolve: (page: CurrencyPage) => void = () => undefined;
  const promise = new Promise<CurrencyPage>((resolvePromise) => {
    resolve = resolvePromise;
  });
  return {promise, resolve: (page: CurrencyPage) => resolve(page)};
};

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
const lastRequest = (): GetCurrenciesParams => mockGetPage.mock.calls[mockGetPage.mock.calls.length - 1][0];
const render = async (address = '/currencies/home') => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={[address]}>
        <AddressProbe />
        <Home />
      </MemoryRouter>,
    ),
  );
};
const summary = () => container.querySelector('#explore-currencies-title')!.nextElementSibling!.textContent;
const tickers = () =>
  Array.from(container.querySelectorAll('article')).map((card) => card.querySelector('a')!.textContent);
const type = async (text: string) => {
  const input = container.querySelector<HTMLInputElement>('input[aria-label="Search currencies"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, text);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
};

beforeEach(() => {
  clearRememberedPages();
  mockAuthenticated = false;
  mockGetPage.mockResolvedValue(makePage(['TNB', 'BNSI', 'GOLD'], 82));
  (getCurrencyCount as jest.Mock).mockImplementation(async ({for_sale, held, owner}: GetCurrenciesParams) => {
    if (for_sale) return makePage([], 39);
    if (held) return makePage([], 12);
    if (owner) return makePage([], 3);
    return makePage([], 82);
  });
  Element.prototype.scrollIntoView = jest.fn();
  window.matchMedia = jest.fn().mockReturnValue({matches: false});
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('lists the most held currencies for a visitor, without the filters that are about a member', async () => {
  await render();

  expect(mockGetPage).toHaveBeenCalledTimes(1);
  expect(lastRequest()).toEqual({
    for_sale: undefined,
    held: undefined,
    ordering: '-holder_count',
    owner: undefined,
    page: 1,
    page_size: 24,
    search: undefined,
  });
  expect(tickers()).toEqual(['TNB', 'BNSI', 'GOLD']);
  expect(summary()).toBe('82 currencies created by the community');
  expect(button('All').textContent).toBe('All82');
  expect(button('For sale').textContent).toBe('For sale39');
  expect(button('Holding')).toBeUndefined();
  expect(button('Created by you')).toBeUndefined();
  expect(getCurrencyCount).toHaveBeenCalledTimes(2);
  expect(container.textContent).toContain('Featured currency');
});

it('narrows the list to the currencies somebody is selling, for a visitor too', async () => {
  await render();
  mockGetPage.mockResolvedValue(makePage(['BNSI'], 39));

  await click(button('For sale'));

  expect(lastRequest()).toMatchObject({for_sale: true, held: undefined, owner: undefined, page: 1});
  expect(currentAddress).toBe('/currencies/home?show=for-sale');
  expect(summary()).toBe('39 currencies with coins for sale right now');
});

it('lets a member narrow the list to what they hold or created', async () => {
  mockAuthenticated = true;
  await render();

  expect(button('All').textContent).toBe('All82');
  expect(button('Holding').textContent).toBe('Holding12');
  expect(button('Created by you').textContent).toBe('Created by you3');
  expect(button('All').getAttribute('aria-pressed')).toBe('true');

  mockGetPage.mockResolvedValue(makePage(['BNSI'], 12));
  await click(button('Holding'));

  expect(lastRequest()).toMatchObject({held: true, owner: undefined, page: 1});
  expect(currentAddress).toBe('/currencies/home?show=held');
  expect(button('Holding').getAttribute('aria-pressed')).toBe('true');
  expect(summary()).toBe('12 currencies in your wallet');

  await click(button('Created by you'));

  expect(lastRequest()).toMatchObject({held: undefined, owner: 7});
  expect(currentAddress).toBe('/currencies/home?show=created');
});

it('opens on what the address says', async () => {
  await render('/currencies/home?q=bon&sort=newest&page=2');

  expect(lastRequest()).toMatchObject({ordering: '-created_date', page: 2, search: 'bon'});
  expect(container.querySelector<HTMLInputElement>('input[aria-label="Search currencies"]')!.value).toBe('bon');
  expect(container.querySelector<HTMLSelectElement>('select')!.value).toBe('newest');
  expect(container.querySelector('[aria-current="page"]')!.textContent).toBe('2');
});

it('searches once the typing pauses, from the first page', async () => {
  await render('/currencies/home?page=3');
  jest.useFakeTimers();

  await type('bo');
  await type('bon');
  expect(mockGetPage).toHaveBeenCalledTimes(1);

  await act(async () => {
    jest.advanceTimersByTime(300);
  });

  expect(mockGetPage).toHaveBeenCalledTimes(2);
  expect(lastRequest()).toMatchObject({page: 1, search: 'bon'});
  expect(currentAddress).toBe('/currencies/home?q=bon');
});

it('changes the order and the page, and scrolls back to the top of the list for a new page', async () => {
  await render();

  const select = container.querySelector<HTMLSelectElement>('select')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, 'price');
    select.dispatchEvent(new Event('change', {bubbles: true}));
  });
  expect(lastRequest()).toMatchObject({ordering: '-price', page: 1});

  await click(container.querySelector('button[aria-label="Page 2 of 4"]')!);
  expect(lastRequest()).toMatchObject({ordering: '-price', page: 2});
  expect(currentAddress).toBe('/currencies/home?sort=price&page=2');
  expect(Element.prototype.scrollIntoView).toHaveBeenCalledTimes(1);
});

it('keeps the currencies in place while the next ones are on their way', async () => {
  await render();

  const pendingPage = makePendingPage();
  mockGetPage.mockReturnValue(pendingPage.promise);
  await click(container.querySelector('button[aria-label="Page 2 of 4"]')!);

  expect(tickers()).toEqual(['TNB', 'BNSI', 'GOLD']);
  expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();

  await act(async () => pendingPage.resolve(makePage(['ACID', 'BOBA'], 82)));

  expect(tickers()).toEqual(['ACID', 'BOBA']);
  expect(container.querySelector('[aria-busy="true"]')).toBeNull();
});

it('keeps describing the currencies on display until the ones that were asked for arrive', async () => {
  mockAuthenticated = true;
  await render();

  const pendingPage = makePendingPage();
  mockGetPage.mockReturnValue(pendingPage.promise);
  await click(button('Holding'));

  expect(button('Holding').getAttribute('aria-pressed')).toBe('true');
  expect(summary()).toBe('82 currencies created by the community');

  await act(async () => pendingPage.resolve(makePage(['BNSI'], 12)));

  expect(summary()).toBe('12 currencies in your wallet');
});

it('ignores an answer that a later request has overtaken', async () => {
  await render();

  const slowPage = makePendingPage();
  mockGetPage.mockReturnValueOnce(slowPage.promise);
  await click(container.querySelector('button[aria-label="Page 2 of 4"]')!);
  mockGetPage.mockResolvedValue(makePage(['ACID'], 82));
  await click(container.querySelector('button[aria-label="Page 3 of 4"]')!);
  await act(async () => slowPage.resolve(makePage(['LATE'], 82)));

  expect(tickers()).toEqual(['ACID']);
});

it('offers to clear a search that matched nothing', async () => {
  mockGetPage.mockResolvedValue(makePage([]));
  await render('/currencies/home?q=zzz');

  expect(container.textContent).toContain('No currencies match “zzz”');

  mockGetPage.mockResolvedValue(makePage(['TNB'], 82));
  await click(button('Clear search'));

  expect(lastRequest()).toMatchObject({search: undefined});
  expect(currentAddress).toBe('/currencies/home');
  expect(tickers()).toEqual(['TNB']);
});

it('offers a member without currencies of their own to create one', async () => {
  mockAuthenticated = true;
  mockRequireAuthentication.mockReturnValue(true);
  mockGetPage.mockResolvedValue(makePage([]));
  await render('/currencies/home?show=created');

  expect(container.textContent).toContain('You have not created a currency yet');
  await click(button('Create currency'));

  expect(mockRequireAuthentication).toHaveBeenCalledWith('create your own currency');
  expect(container.textContent).toContain('Currency modal');
});

it('asks a visitor to sign in before creating a currency', async () => {
  mockRequireAuthentication.mockReturnValue(false);
  await render();

  await click(container.querySelector('section[aria-labelledby="create-currency-title"] button')!);

  expect(mockRequireAuthentication).toHaveBeenCalledWith('create your own currency');
  expect(container.textContent).not.toContain('Currency modal');
});

it('lets a failed first load be tried again', async () => {
  mockGetPage.mockRejectedValueOnce(new Error('offline'));
  await render();

  expect(container.querySelector('[role="alert"]')!.textContent).toContain('The currencies could not be loaded');

  await click(button('Try again'));

  expect(tickers()).toEqual(['TNB', 'BNSI', 'GOLD']);
  expect(container.querySelector('[role="alert"]')).toBeNull();
});

it('goes back to the first page when the page of the address no longer exists', async () => {
  mockGetPage.mockRejectedValueOnce(new Error('Invalid page'));
  await render('/currencies/home?sort=newest&page=9');

  expect(currentAddress).toBe('/currencies/home?sort=newest');
  expect(lastRequest()).toMatchObject({ordering: '-created_date', page: 1});
  expect(tickers()).toEqual(['TNB', 'BNSI', 'GOLD']);
});

it('shows a page that was open before at once, and brings it up to date', async () => {
  await render();
  act(() => root.unmount());

  const pendingPage = makePendingPage();
  mockGetPage.mockReturnValue(pendingPage.promise);
  root = createRoot(container);
  await render();

  expect(tickers()).toEqual(['TNB', 'BNSI', 'GOLD']);
  expect(container.querySelector('[aria-busy="true"]')).toBeNull();

  await act(async () => pendingPage.resolve(makePage(['TNB', 'NEW'], 83)));

  expect(tickers()).toEqual(['TNB', 'NEW']);
  expect(summary()).toBe('83 currencies created by the community');
});
