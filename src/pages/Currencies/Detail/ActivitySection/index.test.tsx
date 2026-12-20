import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getCurrencyActivity} from 'api/currencyActivity';
import {CurrencyActivity, CurrencyActivityResponse} from 'types';
import {displayErrorToast} from 'utils/toasts';

import ActivitySection from './index';

jest.mock('api/currencyActivity', () => ({getCurrencyActivity: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const TNB = {id: 1, logo: 'tnb.png', ticker: 'TNB'};
const makeUser = (id: number, username: string) => ({avatar: null, avatar_thumbnail: null, id, username});
const MAYA = makeUser(3, 'maya');
const PIP = makeUser(4, 'pip');
const makeItem = (overrides: Partial<CurrencyActivity>): CurrencyActivity =>
  ({
    amount: 10,
    comment_id: null,
    content: null,
    id: 'mint-1',
    kind: 'mint',
    post_id: null,
    price: null,
    price_currency: null,
    recipient: MAYA,
    sender: null,
    side: null,
    timestamp: '2026-12-20T15:00:00Z',
    ...overrides,
  }) as CurrencyActivity;

const BUY = makeItem({
  amount: 1000,
  id: 'trade-9',
  kind: 'trade',
  price: 2,
  price_currency: TNB,
  recipient: PIP,
  sender: MAYA,
  side: 'buy',
  timestamp: '2026-12-20T16:00:00Z',
});
const SELL = makeItem({
  amount: 40,
  id: 'trade-8',
  kind: 'trade',
  price: 3,
  price_currency: TNB,
  recipient: PIP,
  sender: MAYA,
  side: 'sell',
  timestamp: '2026-12-20T15:30:00Z',
});
const SEND = makeItem({
  amount: 20,
  content: 'Thanks for the review',
  id: 'post-7',
  kind: 'transfer',
  post_id: 70,
  recipient: PIP,
  sender: MAYA,
  timestamp: '2026-12-20T15:10:00Z',
});
const TIP = makeItem({
  amount: 5,
  comment_id: 61,
  content: 'Love this',
  id: 'comment-6',
  kind: 'transfer',
  post_id: 60,
  recipient: MAYA,
  sender: PIP,
  timestamp: '2026-12-19T15:00:00Z',
});
const MINT = makeItem({amount: 100000, id: 'mint-1', timestamp: '2026-12-01T15:00:00Z'});

const makeResponse = (results: CurrencyActivity[], count = results.length): CurrencyActivityResponse => ({
  count,
  kind_counts: {mint: 1, trade: 2, transfer: 2},
  next: null,
  previous: null,
  results,
});

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent!.startsWith(text))!;
const click = async (element: Element) => {
  await act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });
};
const days = () => Array.from(container.querySelectorAll('h3')).map((heading) => heading.textContent);
const render = async (refreshKey = 'a') => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <ActivitySection currencyId={7} refreshKey={refreshKey} ticker="BEEP" />
      </MemoryRouter>,
    ),
  );
};
const rows = () => Array.from(container.querySelectorAll('li'));

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date(2026, 11, 20, 18, 0));
  (displayErrorToast as jest.Mock).mockReset();
  (getCurrencyActivity as jest.Mock).mockReset();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('says who did what with the coins, newest first', async () => {
  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([BUY, SELL, SEND, TIP, MINT]));
  await render();

  expect(getCurrencyActivity).toHaveBeenCalledWith({currency: 7, kind: undefined});
  expect(rows()).toHaveLength(5);
  // The member who accepted the offer of the other is the one who made the trade
  expect(rows()[0].textContent).toContain('pip bought from maya');
  expect(rows()[0].textContent).toContain('2 TNB each');
  expect(rows()[0].textContent).toContain('2,000 TNB in all');
  expect(rows()[0].textContent).toContain('1,000BEEP');
  expect(rows()[1].textContent).toContain('maya sold to pip');
  expect(rows()[1].textContent).toContain('120 TNB in all');
  expect(rows()[2].textContent).toContain('maya sent coins to pip');
  expect(rows()[2].textContent).toContain('Thanks for the review');
  expect(rows()[3].textContent).toContain('pip tipped maya');
  expect(rows()[3].textContent).toContain('Love this');
  expect(rows()[4].textContent).toContain('maya minted new coins');
  expect(rows()[4].textContent).toContain('+100,000BEEP');
});

it('leads to the members, and to the post or the comment that carried the coins', async () => {
  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([BUY, SEND, TIP]));
  await render();

  const links = (row: Element) =>
    Array.from(row.querySelectorAll('a:not([aria-hidden])')).map((link) => [
      link.textContent,
      link.getAttribute('href'),
    ]);

  expect(links(rows()[0])).toEqual([
    ['pip', '/profile/4'],
    ['maya', '/profile/3'],
  ]);
  expect(links(rows()[1])).toContainEqual(['View the post', '/posts/70']);
  expect(links(rows()[2])).toContainEqual(['View the comment', '/posts/60?comment=61']);
});

it('puts what happened under the day it happened on', async () => {
  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([BUY, SELL, SEND, TIP, MINT]));
  await render();

  expect(days()).toEqual(['Today', 'Yesterday', 'December 1']);
});

it('counts each kind on its filter, and reads one kind when it is chosen', async () => {
  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([BUY, SELL, SEND, TIP, MINT]));
  await render();

  expect(button('All').textContent).toBe('All5');
  expect(button('Trades').textContent).toBe('Trades2');
  expect(button('Transfers').textContent).toBe('Transfers2');
  expect(button('Mints').textContent).toBe('Mints1');
  expect(button('All').getAttribute('aria-pressed')).toBe('true');

  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([BUY, SELL]));
  await click(button('Trades'));

  expect(getCurrencyActivity).toHaveBeenLastCalledWith({currency: 7, kind: 'trade'});
  expect(button('Trades').getAttribute('aria-pressed')).toBe('true');
  expect(rows()).toHaveLength(2);
  // The counts are those of the currency, whatever kind is on display
  expect(button('All').textContent).toBe('All5');
});

it('says what will show up where nothing has happened', async () => {
  (getCurrencyActivity as jest.Mock).mockResolvedValue({
    ...makeResponse([]),
    kind_counts: {mint: 0, trade: 0, transfer: 0},
  });
  await render();

  expect(container.textContent).toContain('Nothing has happened yet');
  expect(container.textContent).toContain('Trades, transfers and newly minted BEEP will show up here.');

  await click(button('Transfers'));

  expect(container.textContent).toContain('No transfers yet');
});

it('shows more of a long history on request, without showing anything twice', async () => {
  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([BUY, SELL, SEND], 5));
  await render();

  expect(container.textContent).toContain('Showing 3 of 5');

  // A trade that happened meanwhile pushed the last row of the first page onto the second
  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([SEND, TIP, MINT], 6));
  await click(button('Show more'));

  expect(getCurrencyActivity).toHaveBeenLastCalledWith({currency: 7, kind: undefined, page: 2});
  expect(rows()).toHaveLength(5);
  expect(container.textContent).toContain('Showing 5 of 6');
});

it('has nothing more to show at the end of the history', async () => {
  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([BUY, MINT]));
  await render();

  expect(container.textContent).toContain('Showing 2 of 2');
  expect(button('Show more')).toBeUndefined();
});

it('keeps what is shown when more of it could not be read', async () => {
  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([BUY, SELL], 5));
  await render();
  (getCurrencyActivity as jest.Mock).mockRejectedValue(new Error('offline'));

  await click(button('Show more'));

  expect(displayErrorToast).toHaveBeenCalledWith('Error loading more activity');
  expect(rows()).toHaveLength(2);
  expect(button('Show more').disabled).toBe(false);
});

it('holds the room of the rows while they are on their way', async () => {
  (getCurrencyActivity as jest.Mock).mockReturnValue(new Promise(() => {}));
  await render();

  expect(container.querySelector('[aria-busy="true"]')).not.toBeNull();
  expect(rows()).toHaveLength(0);
  // The filters have no counts yet, and do not make any up
  expect(button('All').textContent).toBe('All');
});

it('says when the activity could not be read, and reads it again on request', async () => {
  (getCurrencyActivity as jest.Mock).mockRejectedValue(new Error('offline'));
  await render();

  expect(container.querySelector('[role="alert"]')!.textContent).toContain('The activity could not be loaded');

  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([MINT]));
  await click(button('Try again'));

  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(rows()).toHaveLength(1);
});

it('puts what happened while the page is open in front of what is shown', async () => {
  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([SELL, SEND, TIP], 4));
  await render('a');
  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([MINT], 4));
  await click(button('Show more'));
  expect(rows()).toHaveLength(4);

  // The rows stay while the newest are read again
  let deliver: (response: CurrencyActivityResponse) => void = () => undefined;
  (getCurrencyActivity as jest.Mock).mockReturnValue(
    new Promise((resolve) => {
      deliver = resolve;
    }),
  );
  await render('b');

  expect(getCurrencyActivity).toHaveBeenLastCalledWith({currency: 7, kind: undefined});
  expect(rows()).toHaveLength(4);
  expect(container.querySelector('[aria-busy="true"]')).toBeNull();

  await act(async () =>
    deliver({...makeResponse([BUY, SELL, SEND], 5), kind_counts: {mint: 1, trade: 3, transfer: 2}}),
  );

  // The new trade leads, and the rows that were shown already are not shown again
  expect(rows()).toHaveLength(5);
  expect(rows()[0].textContent).toContain('pip bought from maya');
  expect(rows()[4].textContent).toContain('maya minted new coins');
  expect(button('Trades').textContent).toBe('Trades3');
  expect(container.textContent).toContain('Showing 5 of 5');
});

it('leaves the rows alone when reading them again fails', async () => {
  (getCurrencyActivity as jest.Mock).mockResolvedValue(makeResponse([BUY, MINT]));
  await render('a');
  (getCurrencyActivity as jest.Mock).mockRejectedValue(new Error('offline'));

  await render('b');

  expect(rows()).toHaveLength(2);
  expect(container.querySelector('[role="alert"]')).toBeNull();
});
