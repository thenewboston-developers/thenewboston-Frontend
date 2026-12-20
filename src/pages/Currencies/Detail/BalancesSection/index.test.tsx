import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getCurrencyBalances} from 'api/currencyBalances';
import {Currency, CurrencyBalance} from 'types';

import BalancesSection from './index';

jest.mock('api/currencyBalances', () => ({getCurrencyBalances: jest.fn()}));
jest.mock('hooks', () => ({useIsMobile: () => false}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const makeBalance = (id: number, username: string, balance: number, percentage: number): CurrencyBalance =>
  ({balance, owner: {avatar: null, id, username}, percentage, rank: id}) as CurrencyBalance;
const BALANCES = [
  makeBalance(1, 'bucky', 22025, 73.4167),
  makeBalance(2, 'ia', 1030, 3.4333),
  makeBalance(3, 'bob', 95, 0.3167),
];
const makeCurrency = (domain: string | null = null) => ({domain, id: 7, ticker: 'BNSI'}) as Currency;
const mockBalances = (results: CurrencyBalance[], count = results.length) => {
  (getCurrencyBalances as jest.Mock).mockResolvedValue({count, next: null, previous: null, results});
};

const headers = () => Array.from(container.querySelectorAll('th')).map((header) => header.textContent);
const render = async (currency = makeCurrency(), selfId: number | null = null, refreshTrigger = 0) => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <BalancesSection currency={currency} refreshTrigger={refreshTrigger} selfId={selfId} />
      </MemoryRouter>,
    ),
  );
};
const rows = () => Array.from(container.querySelectorAll('tbody tr'));

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('lists the holders largest first, with their balance and their share of the supply', async () => {
  mockBalances(BALANCES);
  await render();

  expect(getCurrencyBalances).toHaveBeenCalledWith({currency: 7, page: 1, page_size: 20});
  expect(headers()).toEqual(['Rank', 'Holder', 'Balance', 'Share']);
  expect(rows()).toHaveLength(3);
  expect(rows()[0].textContent).toContain('bucky');
  expect(rows()[0].textContent).toContain('22,025');
  expect(rows()[0].textContent).toContain('73.42%');
});

it('sums up how concentrated the currency is', async () => {
  mockBalances(BALANCES);
  await render();

  expect(container.querySelector('p')!.textContent).toBe(
    'The largest holder has 73.42% of the supply, the 3 holders hold 77.17% between them.',
  );
});

it('speaks of the top five when there are more holders than that', async () => {
  const balances = [40, 20, 10, 5, 4, 3, 2].map((percentage, index) =>
    makeBalance(index + 1, `holder${index}`, percentage * 10, percentage),
  );
  mockBalances(balances, 7);
  await render();

  expect(container.querySelector('p')!.textContent).toBe(
    'The largest holder has 40.00% of the supply, the top 5 hold 79.00% between them.',
  );
});

it('draws who holds the supply as one bar, with a part for each of the largest holders and one for the rest', async () => {
  const balances = [40, 20, 10, 5, 4, 3, 2].map((percentage, index) =>
    makeBalance(index + 1, `holder${index}`, percentage * 10, percentage),
  );
  mockBalances(balances, 7);
  await render();

  const bar = container.querySelector('[role="img"]')!;
  const parts = Array.from(bar.children) as HTMLElement[];

  // The bar says in words what it shows, for whoever cannot see it
  expect(bar.getAttribute('aria-label')).toBe(
    'Who holds the supply of BNSI: holder0 40.00%, holder1 20.00%, holder2 10.00%, holder3 5.00%, holder4 4.00%, ' +
      'everyone else 21.00%',
  );
  expect(parts).toHaveLength(6);
  expect(parts.map((part) => part.style.flexGrow)).toEqual(['40', '20', '10', '5', '4', '21']);
  expect(parts[0].title).toBe('holder0: 400 BNSI (40.00%)');
  expect(parts[5].title).toBe('Everyone else: 21.00% of the supply');
});

it('has no part for the rest when every holder is on the bar', async () => {
  mockBalances(BALANCES);
  await render();

  expect(container.querySelector('[role="img"]')!.children).toHaveLength(3);
});

it('has nothing to sum up for a single holder', async () => {
  mockBalances([BALANCES[0]]);
  await render();

  expect(container.querySelector('p')).toBeNull();
  expect(container.querySelector('[role="img"]')).toBeNull();
  expect(rows()).toHaveLength(1);
});

it('points out the row of the member who is looking', async () => {
  mockBalances(BALANCES);
  await render(makeCurrency(), 2);

  expect(rows()[1].textContent).toContain('You');
  expect(rows()[0].textContent).not.toContain('You');
});

it('leaves the shares out for an external currency, whose supply is not known here', async () => {
  mockBalances(BALANCES.map((balance) => ({...balance, percentage: 0})));
  await render(makeCurrency('battlecore.app'));

  expect(headers()).toEqual(['Rank', 'Holder', 'Balance']);
  expect(container.textContent).not.toContain('%');
  expect(container.querySelector('p')).toBeNull();
  expect(container.querySelector('[role="img"]')).toBeNull();
});

it('says that nobody holds the currency yet', async () => {
  mockBalances([]);
  await render();

  expect(container.textContent).toContain('Nobody holds BNSI yet');
});

it('keeps the list on display while it is read again after a trade', async () => {
  mockBalances(BALANCES);
  await render();
  expect(rows()).toHaveLength(3);

  // The second request stays unanswered, so what is on display now is what the member sees while it runs
  let resolveRefresh: (value: unknown) => void = () => undefined;
  (getCurrencyBalances as jest.Mock).mockReturnValue(
    new Promise((resolve) => {
      resolveRefresh = resolve;
    }),
  );
  await render(makeCurrency(), null, 1);

  expect(getCurrencyBalances).toHaveBeenCalledTimes(2);
  expect(rows()).toHaveLength(3);

  await act(async () => resolveRefresh({count: 2, next: null, previous: null, results: BALANCES.slice(0, 2)}));
  expect(rows()).toHaveLength(2);
});
