import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import {claimStartrailReward, getStartrailBoard, getStartrailLeaderboard, submitStartrailResult} from 'api/startrail';
import {captureAnalyticsEvent} from 'utils/analytics';

import Startrail from './index';
import {DAILY_BOARD, FULL_ROUTE} from './testFixtures';

let mockUserId: number | null = null;
const mockRequireAuthentication = jest.fn();

jest.mock('axios', () => ({isAxiosError: (error: {isAxiosError?: boolean} | null) => error?.isAxiosError === true}));
jest.mock('api/startrail', () => ({
  claimStartrailReward: jest.fn(),
  getStartrailBoard: jest.fn(),
  getStartrailLeaderboard: jest.fn(),
  submitStartrailResult: jest.fn(),
}));
jest.mock('react-redux', () => ({useSelector: () => ({id: mockUserId})}));
jest.mock('hooks', () => ({
  useIsAuthenticated: () => mockUserId !== null,
  useRequireAuthentication: () => mockRequireAuthentication,
}));
jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));
jest.mock('components/GameShare/ShareResult', () => ({detail, matchPath}: {detail: string; matchPath: string}) => (
  <a href={matchPath}>Share result: {detail}</a>
));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const render = async (url = '/startrail/home') => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[url]}>
        <Routes>
          <Route element={<Startrail />} path="/startrail/*" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};

const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent?.trim() === label)!;
const click = async (element: HTMLElement) => {
  await act(async () => element.click());
};
const cell = (index: number) => container.querySelector<HTMLButtonElement>(`[data-cell="${index}"]`)!;
const current = () => Number(container.querySelector('[aria-current="location"]')?.getAttribute('data-cell'));
const fly = (route = FULL_ROUTE) =>
  route.slice(1).reduce((previous, index) => previous.then(() => click(cell(index))), Promise.resolve());

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  localStorage.clear();
  mockUserId = null;
  mockRequireAuthentication.mockImplementation(() => mockUserId !== null);
  (getStartrailBoard as jest.Mock).mockResolvedValue(DAILY_BOARD);
  (getStartrailLeaderboard as jest.Mock).mockResolvedValue({
    date: DAILY_BOARD.date,
    entries: [],
    personal_best: null,
    rules_version: 1,
  });
  (submitStartrailResult as jest.Mock).mockResolvedValue({
    improved: true,
    personal_best: {moves: 18, stars: 8},
    result: {moves: 18, stars: 8},
  });
  (claimStartrailReward as jest.Mock).mockResolvedValue({
    personal_best: {moves: 18, stars: 8},
    reward: {already_claimed: false, amount: 37, currency: 'TNB', status: 'paid'},
  });
  jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-24T18:00:00Z'));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

test('guests can play immediately and inspect named stars, rocks, and portal without a tutorial gate', async () => {
  await render();
  expect(container.querySelectorAll('[data-cell]')).toHaveLength(36);
  expect(current()).toBe(0);
  expect(cell(6)).toHaveAccessibleName('Row 2, column 1: star, available move');
  expect(cell(2)).toHaveAccessibleName('Row 1, column 3: asteroid, blocked');
  expect(cell(35)).toHaveAccessibleName('Row 6, column 6: portal');
  expect(cell(0)).toHaveAttribute('tabindex', '0');
  expect(cell(2)).not.toHaveAttribute('disabled');
  expect(submitStartrailResult).not.toHaveBeenCalled();
  expect(mockRequireAuthentication).not.toHaveBeenCalled();
  await click(cell(6));
  expect(current()).toBe(6);
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('startrail_started', {
    auth_state: 'guest',
    game: 'startrail',
    mode: 'daily',
  });
});

test('rejects jumps and blocked spaces, and supports undo before finishing', async () => {
  await render();
  await click(cell(7));
  expect(current()).toBe(0);
  expect(container).toHaveTextContent('Move one space at a time');
  await click(cell(2));
  expect(current()).toBe(0);
  expect(container).toHaveTextContent('That asteroid blocks the way');
  await click(cell(6));
  await click(cell(7));
  await click(button('Undo'));
  expect(current()).toBe(6);
  expect(cell(7)).toHaveAccessibleName('Row 2, column 2: star, available move');
});

test('keyboard arrows move the ship and restore focus, while Z undoes the move', async () => {
  await render();
  cell(0).focus();
  act(() => cell(0).dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'ArrowDown'})));
  expect(current()).toBe(6);
  expect(cell(6)).toHaveFocus();
  act(() => cell(6).dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'z'})));
  expect(current()).toBe(0);
  expect(cell(0)).toHaveFocus();
  act(() => cell(0).dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'ArrowLeft'})));
  expect(current()).toBe(0);
});

test('requires an explicit finish and shares only score plus a link to the same daily board', async () => {
  await render('/startrail/home?date=2026-12-24');
  await fly();
  expect(button('Finish route')).toBeInTheDocument();
  expect(container.querySelector('#startrail-result')).toBeNull();
  expect(submitStartrailResult).not.toHaveBeenCalled();
  await click(button('Undo'));
  expect(current()).toBe(29);
  await click(cell(35));
  await click(button('Finish route'));
  expect(container.querySelector('#startrail-result')).toHaveTextContent('Every star. Safely home.');
  expect(container.querySelector('#startrail-result')).toHaveFocus();
  expect(container.querySelector('a[href="/startrail/home?date=2026-12-24"]')).toHaveTextContent(
    '8/8 stars in 18 moves',
  );
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('startrail_finished', {
    auth_state: 'guest',
    game: 'startrail',
    mode: 'daily',
    moves: 18,
    stars: 8,
  });
  await click(button('Sign in to save result'));
  expect(mockRequireAuthentication).toHaveBeenCalledTimes(1);
  expect(submitStartrailResult).not.toHaveBeenCalled();
  await click(button('Try another route'));
  expect(current()).toBe(0);
  expect(container.querySelector('[aria-label="Your best flight"]')).toHaveTextContent('8 stars · 18 moves');
});

test('saves only after the member chooses to, and permits retry after a failed request', async () => {
  mockUserId = 7;
  (submitStartrailResult as jest.Mock).mockRejectedValueOnce(new Error('Offline'));
  await render();
  await fly();
  await click(button('Finish route'));
  expect(submitStartrailResult).not.toHaveBeenCalled();
  await click(button('Save daily result'));
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('The save could not be confirmed');
  expect(button('Saved to leaderboard')).toBeUndefined();
  await click(button('Save daily result'));
  expect(submitStartrailResult).toHaveBeenCalledTimes(2);
  expect(submitStartrailResult).toHaveBeenLastCalledWith(DAILY_BOARD, FULL_ROUTE, expect.any(AbortSignal));
  expect(button('Saved to leaderboard')).toBeDisabled();
  expect(container.querySelector('[aria-label="Your best flight"]')).toHaveTextContent('Saved to your account');
});

test.each([
  [401, 'Your sign-in has expired'],
  [429, 'Too many save attempts'],
])('keeps a completed route and retry control after a %s response', async (status, message) => {
  mockUserId = 7;
  localStorage.setItem(
    'tnb-startrail-progress-v1',
    JSON.stringify([{bestPath: FULL_ROUTE, completed: true, id: DAILY_BOARD.id, path: FULL_ROUTE, rulesVersion: 1}]),
  );
  (submitStartrailResult as jest.Mock).mockRejectedValue({isAxiosError: true, response: {status}});
  await render();
  await click(button('Save daily result'));
  expect(container.querySelector('[role="alert"]')).toHaveTextContent(String(message));
  expect(current()).toBe(35);
  expect(button('Save daily result')).not.toBeDisabled();
});

test('restores a route on reload and does not submit a restored completed result automatically', async () => {
  await render();
  await fly();
  await click(button('Finish route'));
  act(() => root.unmount());
  root = createRoot(container);
  mockUserId = 7;
  await render();
  expect(current()).toBe(35);
  expect(container.querySelector('#startrail-result')).toBeInTheDocument();
  expect(button('Save daily result')).toBeInTheDocument();
  expect(submitStartrailResult).not.toHaveBeenCalled();
});

test('offers a short optional lesson with a complete keyboard path and a return to the daily game', async () => {
  await render();
  await click(button('Learn'));
  expect(container.querySelectorAll('[data-cell]')).toHaveLength(9);
  expect(current()).toBe(6);
  await fly([6, 3, 4, 1, 2]);
  await click(button('Finish route'));
  expect(container).toHaveTextContent('Test flight complete');
  expect(submitStartrailResult).not.toHaveBeenCalled();
  await click(button('Play the daily challenge'));
  expect(container.querySelectorAll('[data-cell]')).toHaveLength(36);
});

test('recovers a failed board load and keeps play independent of leaderboard failures', async () => {
  (getStartrailBoard as jest.Mock).mockRejectedValueOnce(new Error('Offline'));
  (getStartrailLeaderboard as jest.Mock).mockRejectedValue(new Error('Unavailable'));
  await render();
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('The star map could not be loaded');
  await click(button('Retry'));
  expect(container.querySelectorAll('[data-cell]')).toHaveLength(36);
  expect(container).toHaveTextContent('The leaderboard is unavailable');
  await click(cell(6));
  expect(current()).toBe(6);
});

test('rejects an unsupported board version instead of restoring incompatible progress', async () => {
  (getStartrailBoard as jest.Mock).mockResolvedValue({...DAILY_BOARD, rules_version: 2});
  await render();
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('The star map could not be loaded');
  expect(container.querySelectorAll('[data-cell]')).toHaveLength(0);
});

test('plays an archived challenge without offering to save an expired result', async () => {
  (getStartrailBoard as jest.Mock).mockResolvedValue({
    ...DAILY_BOARD,
    date: '2026-12-20',
    id: 'daily-v1-2026-12-20',
    next_daily_at: '2026-12-21T00:00:00Z',
  });
  await render('/startrail/home?date=2026-12-20');
  await fly();
  await click(button('Finish route'));
  expect(container).toHaveTextContent('This archived board is for practice');
  expect(button('Sign in to save result')).toBeUndefined();
  expect(container.querySelector('a[href="/startrail/home?date=2026-12-20"]')).toBeInTheDocument();
});

test('practice links preserve the seed for a friend without requiring an account', async () => {
  (getStartrailBoard as jest.Mock).mockResolvedValue({
    ...DAILY_BOARD,
    date: null,
    id: 'practice-v1-20261224',
    mode: 'practice',
    next_daily_at: null,
  });
  await render('/startrail/home?seed=20261224');
  expect(getStartrailBoard).toHaveBeenCalledWith({seed: 20261224}, expect.any(AbortSignal));
  await fly();
  await click(button('Finish route'));
  expect(container.querySelector('a[href="/startrail/home?seed=20261224"]')).toBeInTheDocument();
  expect(getStartrailLeaderboard).not.toHaveBeenCalled();
  expect(button('Sign in to save result')).toBeUndefined();
});

test('storage errors do not block an otherwise valid move', async () => {
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new DOMException('Blocked');
  });
  await render();
  expect(container).toHaveTextContent('Browser storage is unavailable');
  await click(cell(6));
  expect(current()).toBe(6);
});

test('pins a guest daily flight before sign-in, preserving it when authentication completes after midnight', async () => {
  await render();
  expect(getStartrailBoard).toHaveBeenCalledTimes(1);
  await fly();
  await click(button('Finish route'));
  (Date.now as jest.Mock).mockReturnValue(Date.parse('2026-12-25T00:01:00Z'));
  mockUserId = 7;
  await render();
  expect(getStartrailBoard).toHaveBeenLastCalledWith({date: '2026-12-24'}, expect.any(AbortSignal));
  expect(current()).toBe(35);
  expect(button('Save daily result')).toBeInTheDocument();
  expect(submitStartrailResult).not.toHaveBeenCalled();
});

test.each(['?date=2026-12-24&date=2026-12-25', '?seed=0&seed=1', '?seed=4294967296', '?date=2026-12-24&seed=0'])(
  'rejects ambiguous or invalid challenge links %s',
  async (query) => {
    await render(`/startrail/home${query}`);
    expect(container.querySelector('[role="alert"]')).toHaveTextContent('This challenge link is not valid');
    expect(getStartrailBoard).not.toHaveBeenCalled();
  },
);

const rewardOffer = {amount: 37, available: true, can_claim: false, claimed: false, currency: 'TNB'};
const savedPerfectFlight = () =>
  localStorage.setItem(
    'tnb-startrail-progress-v1',
    JSON.stringify([{bestPath: FULL_ROUTE, completed: true, id: DAILY_BOARD.id, path: FULL_ROUTE, rulesVersion: 1}]),
  );
const rewardPanel = () => container.querySelector('[aria-labelledby="startrail-reward-heading"]')!;

test('shows the actual available coin amount and requires an explicit guest sign-in/save action', async () => {
  (getStartrailBoard as jest.Mock).mockResolvedValue({...DAILY_BOARD, reward: rewardOffer});
  savedPerfectFlight();
  await render();
  expect(rewardPanel()).toHaveTextContent('37 TNB');
  expect(rewardPanel()).toHaveTextContent('One TNB reward per account for each daily board');
  expect(button('Sign in to save & claim')).toBeInTheDocument();
  expect(submitStartrailResult).not.toHaveBeenCalled();
  expect(claimStartrailReward).not.toHaveBeenCalled();
  await click(button('Sign in to save & claim'));
  expect(mockRequireAuthentication).toHaveBeenCalledTimes(1);
  expect(submitStartrailResult).not.toHaveBeenCalled();
  mockUserId = 7;
  await render();
  expect(button('Save result & claim 37 TNB')).toBeInTheDocument();
  expect(submitStartrailResult).not.toHaveBeenCalled();
  expect(claimStartrailReward).not.toHaveBeenCalled();
});

test('shows a coin payment only after the save response confirms a new paid receipt', async () => {
  mockUserId = 7;
  savedPerfectFlight();
  (getStartrailBoard as jest.Mock).mockResolvedValue({...DAILY_BOARD, reward: rewardOffer});
  (submitStartrailResult as jest.Mock).mockResolvedValue({
    improved: true,
    personal_best: {moves: 18, stars: 8},
    result: {moves: 18, stars: 8},
    reward: {already_claimed: false, amount: 37, currency: 'TNB', status: 'paid'},
  });
  await render();
  expect(rewardPanel()).not.toHaveTextContent('Payment confirmed');
  await click(button('Save result & claim 37 TNB'));
  expect(rewardPanel()).toHaveTextContent('Payment confirmed');
  expect(rewardPanel()).toHaveTextContent('+37 TNB');
  expect(rewardPanel().querySelector('a[href="/wallets/home"]')).toHaveTextContent('View your wallet');
  expect(button('Saved to leaderboard')).toBeDisabled();
  expect(claimStartrailReward).not.toHaveBeenCalled();
});

test('preserves a saved perfect result when the fund is empty, then retries its claim without replaying', async () => {
  mockUserId = 7;
  savedPerfectFlight();
  (getStartrailBoard as jest.Mock).mockResolvedValue({...DAILY_BOARD, reward: rewardOffer});
  (submitStartrailResult as jest.Mock).mockResolvedValue({
    improved: true,
    personal_best: {moves: 18, stars: 8},
    result: {moves: 18, stars: 8},
    reward: {already_claimed: false, amount: 0, currency: 'TNB', status: 'fund_empty'},
  });
  await render();
  await click(button('Save result & claim 37 TNB'));
  expect(button('Saved to leaderboard')).toBeDisabled();
  expect(rewardPanel()).toHaveTextContent('Your perfect result is saved');
  expect(rewardPanel()).not.toHaveTextContent('Payment confirmed');
  await click(button('Retry reward claim'));
  expect(claimStartrailReward).toHaveBeenCalledWith('2026-12-24', expect.any(AbortSignal));
  expect(submitStartrailResult).toHaveBeenCalledTimes(1);
  expect(rewardPanel()).toHaveTextContent('Payment confirmed');
  expect(rewardPanel()).toHaveTextContent('+37 TNB');
  expect(current()).toBe(35);
});

test('can claim an already saved perfect daily result after reload without requiring another flight', async () => {
  mockUserId = 7;
  (getStartrailBoard as jest.Mock).mockResolvedValue({
    ...DAILY_BOARD,
    personal_best: {moves: 18, stars: 8},
    reward: {...rewardOffer, can_claim: true},
  });
  await render();
  expect(current()).toBe(0);
  expect(rewardPanel()).toHaveTextContent('Your saved flight qualifies');
  expect(claimStartrailReward).not.toHaveBeenCalled();
  await click(button('Claim 37 TNB'));
  expect(claimStartrailReward).toHaveBeenCalledTimes(1);
  expect(submitStartrailResult).not.toHaveBeenCalled();
  expect(rewardPanel()).toHaveTextContent('Payment confirmed');
});

test('does not present an already claimed coin receipt as another new payment', async () => {
  mockUserId = 7;
  savedPerfectFlight();
  (getStartrailBoard as jest.Mock).mockResolvedValue({...DAILY_BOARD, reward: rewardOffer});
  (submitStartrailResult as jest.Mock).mockResolvedValue({
    improved: false,
    personal_best: {moves: 18, stars: 8},
    result: {moves: 18, stars: 8},
    reward: {already_claimed: true, amount: 37, currency: 'TNB', status: 'paid'},
  });
  await render();
  await click(button('Save result & claim 37 TNB'));
  expect(rewardPanel()).toHaveTextContent('Daily reward already claimed');
  expect(rewardPanel()).not.toHaveTextContent('Payment confirmed');
  expect(rewardPanel()).not.toHaveTextContent('+37');
  expect(button('Retry reward claim')).toBeUndefined();
});

test('shows reward unavailability without promising coins and allows a saved perfect claim to be checked later', async () => {
  mockUserId = 7;
  (getStartrailBoard as jest.Mock).mockResolvedValue({
    ...DAILY_BOARD,
    personal_best: {moves: 18, stars: 8},
    reward: {...rewardOffer, available: false, can_claim: true},
  });
  (claimStartrailReward as jest.Mock).mockRejectedValue(new Error('Connection lost'));
  await render();
  expect(rewardPanel()).not.toHaveTextContent('Available daily reward');
  expect(rewardPanel()).toHaveTextContent('If the fund is replenished');
  await click(button('Retry reward claim'));
  expect(rewardPanel()).toHaveTextContent('The reward could not be confirmed');
  expect(button('Retry reward claim')).not.toBeDisabled();
  expect(rewardPanel()).not.toHaveTextContent('Payment confirmed');
});

test('preserves a reward retry for a server-qualified result from an earlier rules version', async () => {
  mockUserId = 7;
  (getStartrailBoard as jest.Mock).mockResolvedValue({
    ...DAILY_BOARD,
    personal_best: null,
    reward: {...rewardOffer, available: false, can_claim: true},
  });
  (claimStartrailReward as jest.Mock).mockResolvedValue({
    personal_best: null,
    reward: {already_claimed: false, amount: 0, currency: 'TNB', status: 'fund_empty'},
  });
  await render();
  await click(button('Retry reward claim'));
  expect(button('Retry reward claim')).not.toBeDisabled();
  expect(rewardPanel()).toHaveTextContent('Your perfect result is saved');
  expect(claimStartrailReward).toHaveBeenCalledTimes(1);
});

test('does not offer coins for partial daily finishes or for practice boards', async () => {
  (getStartrailBoard as jest.Mock).mockResolvedValue({...DAILY_BOARD, reward: rewardOffer});
  localStorage.setItem(
    'tnb-startrail-progress-v1',
    JSON.stringify([
      {
        bestPath: null,
        completed: true,
        id: DAILY_BOARD.id,
        path: [0, 6, 12, 18, 24, 30, 31, 32, 33, 34, 35],
        rulesVersion: 1,
      },
    ]),
  );
  await render();
  expect(button('Sign in to save result')).toBeInTheDocument();
  expect(button('Sign in to save & claim')).toBeUndefined();
  act(() => root.unmount());
  root = createRoot(container);
  (getStartrailBoard as jest.Mock).mockResolvedValue({
    ...DAILY_BOARD,
    date: null,
    id: 'practice-v1-20261224',
    mode: 'practice',
    next_daily_at: null,
    reward: {...rewardOffer, available: false},
  });
  await render('/startrail/home?seed=20261224');
  expect(rewardPanel()).toBeNull();
  expect(claimStartrailReward).not.toHaveBeenCalled();
});
