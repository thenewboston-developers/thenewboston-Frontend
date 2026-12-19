import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getWalletActivity} from 'api/walletActivity';
import {Wallet, WalletActivity as TWalletActivity} from 'types';
import {displayErrorToast} from 'utils/toasts';

import WalletActivity from './index';

jest.mock('api/walletActivity', () => ({getWalletActivity: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
const getWalletActivityMock = getWalletActivity as jest.Mock;

const makeTransfer = (
  postId: number,
  amount: number,
  username: string,
  commentId: number | null = null,
): TWalletActivity =>
  ({
    amount,
    comment_id: commentId,
    content: `Message ${postId}`,
    counterparty: {avatar: null, id: postId, username},
    currency: 9,
    id: commentId === null ? `post-${postId}` : `comment-${commentId}`,
    kind: 'transfer',
    post_id: postId,
    timestamp: new Date(2026, 10, 20, 12, postId).toISOString(),
    trade: null,
  }) as TWalletActivity;

const makeWallet = (balance: number, domain: string | null = null): Wallet =>
  ({balance, currency: {domain, id: 9, ticker: 'EYE'}, id: 4}) as Wallet;

const RECEIVED = makeTransfer(3, 40, 'alice');
const SENT = makeTransfer(2, -15, 'bob', 8);
const OLDER = makeTransfer(1, -5, 'carol');

const BOUGHT = {
  amount: 20,
  comment_id: null,
  content: null,
  counterparty: {avatar: null, id: 5, username: 'dave'},
  currency: 9,
  id: 'trade-11',
  kind: 'trade',
  post_id: null,
  timestamp: new Date(2026, 10, 19, 9).toISOString(),
  trade: {
    price: 4,
    primary_currency: {id: 9, logo: 'eye.png', ticker: 'EYE'},
    quantity: 20,
    secondary_currency: {id: 1, logo: 'tnb.png', ticker: 'TNB'},
    side: 'buy',
  },
} as TWalletActivity;

const makeEvent = (kind: string, amount: number): TWalletActivity =>
  ({
    amount,
    comment_id: null,
    content: null,
    counterparty: null,
    currency: 9,
    id: `${kind}-1`,
    kind,
    post_id: null,
    timestamp: new Date(2026, 10, 18, 9).toISOString(),
    trade: null,
  }) as TWalletActivity;

const button = (text: string) =>
  Array.from(container.querySelectorAll('button, [role="tab"]')).find(
    (element) => element.textContent === text,
  ) as HTMLElement;
const items = () => Array.from(container.querySelectorAll('ul li'));
const links = () => Array.from(container.querySelectorAll('li a'));
const page = (results: TWalletActivity[], count = results.length, next: string | null = null) => ({
  count,
  next,
  previous: null,
  results,
});
const render = async (wallet = makeWallet(100), refreshKey = 0) => {
  await act(async () =>
    root.render(
      <MemoryRouter>
        <WalletActivity refreshKey={refreshKey} wallet={wallet} />
      </MemoryRouter>,
    ),
  );
};

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  getWalletActivityMock.mockResolvedValue(page([RECEIVED, SENT]));
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('shows who sent or received the coins, how many, and links to the post or the comment', async () => {
  await render();

  expect(getWalletActivityMock).toHaveBeenCalledWith({currency: 9, direction: undefined});
  expect(links().map((link) => link.getAttribute('href'))).toEqual(['/posts/3', '/posts/2?comment=8']);
  expect(links()[0].textContent).toContain('Received from alice');
  expect(links()[0].textContent).toContain('+40EYE');
  expect(links()[0].textContent).toContain('In a post');
  expect(links()[1].textContent).toContain('Sent to bob');
  expect(links()[1].textContent).toContain('−15EYE');
  expect(links()[1].textContent).toContain('In a comment');
  expect(container.textContent).toContain('Showing 2 of 2');
  expect(button('Show more')).toBeUndefined();
});

it('links DM receipts to the conversation without displaying the private note', async () => {
  const received = {...RECEIVED, direct_message_id: 8, id: 'direct-message-8', post_id: null};
  const sent = {...SENT, comment_id: null, direct_message_id: 9, id: 'direct-message-9', post_id: null};
  getWalletActivityMock.mockResolvedValue(page([received, sent]));

  await render();

  expect(links().map((link) => link.getAttribute('href'))).toEqual(['/messages/3', '/messages/2']);
  expect(links()[0].textContent).toContain('Received from alice');
  expect(links()[1].textContent).toContain('Sent to bob');
  expect(links()[1].textContent).toContain('In a direct message');
  expect(links()[1].closest('[data-private]')).not.toBeNull();
  expect(container.textContent).not.toContain(received.content);
  expect(container.textContent).not.toContain(sent.content);
});

it('says what a trade was and leads to the currency that was traded', async () => {
  getWalletActivityMock.mockResolvedValue(page([BOUGHT]));

  await render();

  expect(links().map((link) => link.getAttribute('href'))).toEqual(['/currencies/9']);
  expect(links()[0].textContent).toContain('Bought 20 EYE for 80 TNB');
  expect(links()[0].textContent).toContain('4 TNB each');
  expect(links()[0].textContent).toContain('From dave');
  expect(links()[0].textContent).toContain('+20EYE');
});

it('lists minting, deposits and withdrawals, which have no other member', async () => {
  getWalletActivityMock.mockResolvedValue(
    page([makeEvent('mint', 1000), makeEvent('deposit', 50), makeEvent('withdrawal', -30)]),
  );

  await render(makeWallet(100, 'eyecore.app'));

  expect(items().map((item) => item.textContent)).toEqual([
    expect.stringContaining('Minted'),
    expect.stringContaining('Deposit'),
    expect.stringContaining('Withdrawal'),
  ]);
  expect(items()[0].textContent).toContain('+1,000EYE');
  expect(items()[1].textContent).toContain('From eyecore.app');
  expect(items()[2].textContent).toContain('−30EYE');
  // Only the minting has a page to go to
  expect(links().map((link) => link.getAttribute('href'))).toEqual(['/currencies/9?tab=supply']);
});

it('asks for one direction only when a filter is picked', async () => {
  await render();
  getWalletActivityMock.mockResolvedValue(page([]));

  await act(async () => button('In').click());

  expect(getWalletActivityMock).toHaveBeenLastCalledWith({currency: 9, direction: 'in'});
  expect(container.textContent).toContain('Nothing came in yet');
});

it('adds the next page below the activity already shown', async () => {
  getWalletActivityMock.mockResolvedValueOnce(page([RECEIVED, SENT], 3, 'next'));
  await render();
  // The second page repeats a row of the first one, as happens when something new arrived in between
  getWalletActivityMock.mockResolvedValueOnce(page([SENT, OLDER], 3));

  await act(async () => button('Show more').click());

  expect(getWalletActivityMock).toHaveBeenLastCalledWith({currency: 9, direction: undefined, page: 2});
  expect(links().map((link) => link.getAttribute('href'))).toEqual(['/posts/3', '/posts/2?comment=8', '/posts/1']);
  expect(container.textContent).toContain('Showing 3 of 3');
  expect(button('Show more')).toBeUndefined();
});

it('picks up new activity when the balance changes or coins were just sent, keeping the list in place', async () => {
  getWalletActivityMock.mockResolvedValueOnce(page([SENT, OLDER]));
  await render(makeWallet(100));
  getWalletActivityMock.mockResolvedValue(page([RECEIVED, SENT], 3));

  await render(makeWallet(140));

  expect(getWalletActivityMock).toHaveBeenCalledTimes(2);
  expect(links().map((link) => link.getAttribute('href'))).toEqual(['/posts/3', '/posts/2?comment=8', '/posts/1']);

  await render(makeWallet(140), 1);

  expect(getWalletActivityMock).toHaveBeenCalledTimes(3);
  expect(links()).toHaveLength(3);
});

it('says when the activity could not be loaded and loads it again on request', async () => {
  getWalletActivityMock.mockRejectedValueOnce(new Error('offline'));

  await render();

  expect(container.textContent).toContain('Activity could not be loaded');
  expect(container.textContent).not.toContain('No activity yet');

  await act(async () => button('Try again').click());

  expect(links()).toHaveLength(2);
  expect(container.textContent).not.toContain('Activity could not be loaded');
});

it('reports a failed request for more activity without losing what is shown', async () => {
  getWalletActivityMock.mockResolvedValueOnce(page([RECEIVED, SENT], 3, 'next'));
  await render();
  getWalletActivityMock.mockRejectedValueOnce(new Error('offline'));

  await act(async () => button('Show more').click());

  expect(displayErrorToast).toHaveBeenCalledWith('Error fetching activity');
  expect(links()).toHaveLength(2);
  expect(button('Show more')).toBeDefined();
});
