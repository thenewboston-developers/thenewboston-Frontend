import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';

import {createBattleshipMatch, getBattleshipMatches} from 'api/battleship';
import {useIsAuthenticated} from 'hooks';

import Home from '.';

jest.mock('axios', () => ({isAxiosError: jest.fn(() => false)}));
jest.mock('api/battleship', () => ({createBattleshipMatch: jest.fn(), getBattleshipMatches: jest.fn()}));
jest.mock('../Leaderboard', () => () => <div>Top surveyors</div>);
jest.mock('components/AuthButtons', () => () => <div>Sign in to play</div>);
jest.mock('components/UserSearchInput', () => () => <div>Find a member</div>);
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: jest.fn()}));
jest.mock('hooks', () => ({useIsAuthenticated: jest.fn()}));
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));
jest.mock('react-router-dom', () => ({...jest.requireActual('react-router-dom'), useNavigate: () => mockNavigate}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const firstId = '11111111-1111-4111-8111-111111111111';
const secondId = '22222222-2222-4222-8222-222222222222';
const randomUUID = jest.fn();
const mockNavigate = jest.fn();

const renderHome = async () => {
  await act(async () => {
    root.render(
      <MemoryRouter future={{v7_startTransition: true, v7_relativeSplatPath: true}}>
        <Home />
      </MemoryRouter>,
    );
  });
};

const choose = async (selector: string) => {
  await act(async () => {
    (container.querySelector(selector) as HTMLInputElement).click();
  });
};

const submit = async () => {
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  (useIsAuthenticated as jest.Mock).mockReturnValue(true);
  Object.defineProperty(window, 'crypto', {configurable: true, value: {randomUUID}});
  randomUUID.mockReturnValueOnce(firstId).mockReturnValue(secondId);
  (useSelector as unknown as jest.Mock).mockImplementation((selector) => selector({self: {id: 11}}));
  (useDispatch as unknown as jest.Mock).mockReturnValue(jest.fn(() => Promise.resolve()));
  (getBattleshipMatches as jest.Mock).mockResolvedValue({results: [], count: 0, next: null, previous: null});
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe('creating Shoal Survey matches', () => {
  it('does not request private match lists when signed out', async () => {
    (useIsAuthenticated as jest.Mock).mockReturnValue(false);
    await renderHome();
    expect(getBattleshipMatches).not.toHaveBeenCalled();
    expect(container.textContent).toContain('Sign in to play');
  });

  it('does not store a delayed created match after signing out', async () => {
    let resolveCreate: (match: unknown) => void = () => undefined;
    (createBattleshipMatch as jest.Mock).mockReturnValue(
      new Promise((resolve) => {
        resolveCreate = resolve;
      }),
    );
    const dispatch = jest.fn(() => Promise.resolve());
    (useDispatch as unknown as jest.Mock).mockReturnValue(dispatch);
    await renderHome();
    await submit();
    (useIsAuthenticated as jest.Mock).mockReturnValue(false);
    await renderHome();
    await act(async () => resolveCreate({id: 42, version: 1}));
    expect(dispatch).not.toHaveBeenCalled();
  });

  it('loads unfinished matches beyond the first page while keeping finished history separate', async () => {
    const pending = Array.from({length: 50}, (_, index) => ({
      id: index + 1,
      host: {id: 12, username: `Challenger ${index + 1}`},
      guest: {id: 11, username: 'Alice'},
      status: 'pending',
      stake_amount: 0,
      phase: 'placing',

      winner: null,
    }));
    const active = {...pending[0], id: 51, status: 'active', host: {id: 13, username: 'Older active opponent'}};
    (getBattleshipMatches as jest.Mock).mockImplementation((params) => {
      if (params.status === 'pending,active') {
        return Promise.resolve({
          results: params.page === 1 ? pending : [active],
          count: 51,
          next: params.page === 1 ? '/api/battleship/matches?page=2' : null,
          previous: null,
        });
      }
      return Promise.resolve({results: [], count: 0, next: null, previous: null});
    });
    await renderHome();
    expect(container.querySelector('a[href="/shoal-survey/matches/51"]')).toHaveTextContent('Older active opponent');
    expect(getBattleshipMatches).toHaveBeenCalledWith(
      {page: 2, page_size: 50, status: 'pending,active'},
      expect.any(AbortSignal),
    );
    expect(getBattleshipMatches).toHaveBeenCalledWith(
      {page_size: 10, status: 'finished,cancelled,declined,expired'},
      expect.any(AbortSignal),
    );
    expect(getBattleshipMatches).toHaveBeenCalledTimes(3);
  });

  it('reuses the same request ID after an ambiguous network failure', async () => {
    (createBattleshipMatch as jest.Mock).mockRejectedValue(new Error('Connection lost'));
    await renderHome();
    await submit();
    await submit();
    expect(createBattleshipMatch).toHaveBeenCalledTimes(2);
    expect((createBattleshipMatch as jest.Mock).mock.calls.map(([data]) => data.request_id)).toEqual([
      firstId,
      firstId,
    ]);
    expect((createBattleshipMatch as jest.Mock).mock.calls[0][0]).toEqual({
      request_id: firstId,
      mode: 'computer',
      difficulty: 'normal',
      opponent_id: undefined,
      stake_amount: 0,
      time_limit_seconds: 900,
    });
  });

  it('uses a fresh request ID if the player changes the match terms', async () => {
    (createBattleshipMatch as jest.Mock).mockRejectedValue(new Error('Connection lost'));
    await renderHome();
    await submit();
    await choose('#computer-time-600');
    await submit();
    expect((createBattleshipMatch as jest.Mock).mock.calls.map(([data]) => data.request_id)).toEqual([
      firstId,
      secondId,
    ]);
    expect((createBattleshipMatch as jest.Mock).mock.calls[1][0].time_limit_seconds).toBe(600);
  });

  it('sends the difficulty and clock picked on the themed controls', async () => {
    (createBattleshipMatch as jest.Mock).mockResolvedValue({id: 42, version: 1});
    await renderHome();
    expect(container.querySelector<HTMLInputElement>('#computer-difficulty-normal')!.checked).toBe(true);
    expect(container.querySelector<HTMLInputElement>('#computer-time-900')!.checked).toBe(true);
    await choose('#computer-difficulty-hard');
    await choose('#computer-time-300');
    await submit();
    expect(createBattleshipMatch).toHaveBeenCalledWith(
      expect.objectContaining({difficulty: 'hard', mode: 'computer', time_limit_seconds: 300}),
    );
  });

  it('prevents a double submission while creation is pending', async () => {
    (createBattleshipMatch as jest.Mock).mockReturnValue(
      new Promise(() => {
        // Keep creation pending to exercise the submission lock.
      }),
    );
    await renderHome();
    await submit();
    await submit();
    expect(createBattleshipMatch).toHaveBeenCalledTimes(1);
  });
});

it('logs matches with readable states and the action each one needs', async () => {
  const base = {guest: {id: 11, username: 'Alice'}, phase: 'battle', stake_amount: 0, winner: null};
  (getBattleshipMatches as jest.Mock).mockImplementation((params) =>
    Promise.resolve({
      count: 2,
      next: null,
      previous: null,
      results:
        params.status === 'pending,active'
          ? [
              {...base, host: {id: 12, username: 'Bob'}, id: 1, status: 'pending'},
              {...base, host: {id: 13, username: 'Cy'}, id: 2, stake_amount: 2500, status: 'active'},
            ]
          : [{...base, host: {id: 14, username: 'Di'}, id: 3, phase: 'finished', status: 'finished', winner: 'guest'}],
    }),
  );
  await renderHome();
  expect(container.querySelector('a[href="/shoal-survey/matches/1"]')).toHaveTextContent('Review challenge');
  expect(container.querySelector('a[href="/shoal-survey/matches/2"]')).toHaveTextContent(
    `Surveying · ${(2500).toLocaleString()} TNB each`,
  );
  expect(container.querySelector('a[href="/shoal-survey/matches/3"]')).toHaveTextContent(
    'Finished · Free play · Alice won',
  );
  expect(container).toHaveTextContent('Your recent matches');
  expect(container).not.toHaveTextContent('All quiet on the water');
});

it('lets signed-out visitors start a free Shoal Survey computer match', async () => {
  (useIsAuthenticated as jest.Mock).mockReturnValue(false);
  (useSelector as unknown as jest.Mock).mockImplementation((selector) => selector({self: {id: null}}));
  (createBattleshipMatch as jest.Mock).mockResolvedValue({id: 42, version: 1, guest_mode: true});
  await renderHome();
  expect(container.querySelectorAll('form')).toHaveLength(1);
  expect(container).toHaveTextContent('No account needed');
  await submit();
  expect(createBattleshipMatch).toHaveBeenCalledWith(expect.objectContaining({mode: 'computer', stake_amount: 0}));
});

it.each([false, true])('starts the default game directly from the hero (authenticated: %s)', async (authenticated) => {
  (useIsAuthenticated as jest.Mock).mockReturnValue(authenticated);
  (useSelector as unknown as jest.Mock).mockImplementation((selector) =>
    selector({self: {id: authenticated ? 11 : null}}),
  );
  (createBattleshipMatch as jest.Mock).mockResolvedValue({id: 42, version: 1, guest_mode: !authenticated});
  await renderHome();
  await choose('#computer-time-300');
  await choose('#computer-difficulty-hard');
  const heroButton = container.querySelector('[aria-label="Shoal Survey overview"] button') as HTMLButtonElement;
  await act(async () => heroButton.click());
  expect(createBattleshipMatch).toHaveBeenCalledWith({
    difficulty: 'normal',
    mode: 'computer',
    opponent_id: undefined,
    request_id: firstId,
    stake_amount: 0,

    time_limit_seconds: 900,
  });
  expect(mockNavigate).toHaveBeenCalledWith('/shoal-survey/matches/42');
});

it('shares the pending creation lock between the hero and custom setup', async () => {
  (createBattleshipMatch as jest.Mock).mockReturnValue(
    new Promise(() => {
      // Keep creation pending while checking the shared submission lock.
    }),
  );
  await renderHome();
  const heroButton = container.querySelector('[aria-label="Shoal Survey overview"] button') as HTMLButtonElement;
  await act(async () => {
    heroButton.click();
    heroButton.click();
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
  expect(createBattleshipMatch).toHaveBeenCalledTimes(1);
  expect(heroButton).toBeDisabled();
  expect(heroButton).toHaveTextContent('Preparing your game');
});
