import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';

import {createChessMatch, getChessMatches} from 'api/chess';
import {getAllUserWallets} from 'dispatchers/wallets';
import {useIsAuthenticated} from 'hooks';
import {hasGuestGameSession} from 'utils/guestGames';

import Home from '.';

jest.mock('axios', () => ({isAxiosError: () => false}));
jest.mock('api/chess', () => ({createChessMatch: jest.fn(), getChessMatches: jest.fn()}));
jest.mock('components/AuthButtons', () => () => <button type="button">Sign In</button>);
jest.mock(
  'components/UserSearchInput',
  () =>
    ({onChange}: {onChange: (user: {id: number; username: string}) => void}) => (
      <>
        <input defaultValue="Bob" name="opponent" />
        <button id="choose" onClick={() => onChange({id: 12, username: 'Bob'})} type="button">
          Bob
        </button>
      </>
    ),
);
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: jest.fn()}));
jest.mock('hooks', () => ({useIsAuthenticated: jest.fn()}));
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));
jest.mock('react-router-dom', () => ({...jest.requireActual('react-router-dom'), useNavigate: () => mockNavigate}));
jest.mock('utils/gameHelpAnalytics', () => ({captureGameRulesToggle: jest.fn()}));
jest.mock('utils/guestGames', () => ({hasGuestGameSession: jest.fn()}));
jest.mock('../Leaderboard', () => () => <div>chess rewards</div>);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const emptyPage = {count: 0, next: null, previous: null, results: []};
const firstId = '11111111-1111-4111-8111-111111111111';
const secondId = '22222222-2222-4222-8222-222222222222';
const mockNavigate = jest.fn();
const match = {
  active_side: 'white',
  black: {id: 12, username: 'Bob'},
  host_side: 'white',
  id: 42,
  last_move: {san: 'Nf6'},
  stake_amount: 0,
  status: 'active',
  time_limit_seconds: 900,
  white: {id: 11, username: 'Alice'},
  your_side: 'white',
};

const click = async (selector: string) => {
  await act(async () => container.querySelector<HTMLElement>(selector)!.click());
};

const renderHome = async () => {
  await act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Home />
      </MemoryRouter>,
    );
  });
};

const submit = async () => {
  await act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
};

beforeEach(() => {
  localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  const randomUUID = jest.fn().mockReturnValueOnce(firstId).mockReturnValue(secondId);
  Object.defineProperty(window, 'crypto', {configurable: true, value: {randomUUID}});
  (useIsAuthenticated as jest.Mock).mockReturnValue(true);
  (useSelector as unknown as jest.Mock).mockReturnValue({id: 11});
  (useDispatch as unknown as jest.Mock).mockReturnValue(jest.fn(() => Promise.resolve()));
  (getChessMatches as jest.Mock).mockResolvedValue(emptyPage);
  (createChessMatch as jest.Mock).mockResolvedValue(match);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('offers a free game to guests, keeps challenges private and lists only public matches', async () => {
  (useIsAuthenticated as jest.Mock).mockReturnValue(false);
  (getChessMatches as jest.Mock).mockResolvedValue({...emptyPage, results: [{...match, your_side: null}]});
  await renderHome();
  expect(getChessMatches).toHaveBeenCalledTimes(1);
  expect(getChessMatches).toHaveBeenCalledWith(
    {mine: 'exclude', page_size: 10, status: 'active'},
    expect.any(AbortSignal),
  );
  expect(container.querySelector('a[href="/chess/matches/42"]')).toHaveTextContent('Watch live');
  expect(container).toHaveTextContent('How to play Chess');
  expect(container.querySelector('a[href="/chess/puzzles"]')).toHaveTextContent('Puzzles');
  expect(container.querySelector('a[href="/chess/progress"]')).toHaveTextContent('Progress');
  expect(container).toHaveTextContent('chess rewards');
  await click('[value="human"]');
  expect(container).toHaveTextContent('Sign In');
  expect(container.querySelector('[name="opponent"]')).toBeNull();
  await submit();
  expect(createChessMatch).not.toHaveBeenCalled();
  await click('[value="computer"]');
  await submit();
  expect(createChessMatch).toHaveBeenCalledWith({
    color: 'random',
    difficulty: 'normal',
    mode: 'computer',
    request_id: firstId,
    stake_amount: 0,
    time_limit_seconds: 900,
  });
  expect(mockNavigate).toHaveBeenCalledWith('/chess/matches/42');
});

it('lets a returning guest resume an active game', async () => {
  (useIsAuthenticated as jest.Mock).mockReturnValue(false);
  (hasGuestGameSession as jest.Mock).mockReturnValue(true);
  (getChessMatches as jest.Mock).mockImplementation(({status}) =>
    Promise.resolve({
      ...emptyPage,
      results: status === 'pending,active' ? [{...match, black: null, white: {id: 0, username: 'Guest'}}] : [],
    }),
  );
  await renderHome();
  expect(container.querySelector('a[href="/chess/matches/42"]')).toHaveTextContent('Guest vs. Computer');
  expect(container).toHaveTextContent('Your move');
});

it('submits the chosen color, level and clock only once while waiting for creation', async () => {
  (createChessMatch as jest.Mock).mockReturnValue(
    new Promise(() => {
      // Leave the match request pending while the player tries to submit twice.
    }),
  );
  await renderHome();
  await click('[value="black"]');
  await click('[value="hard"]');
  await click('[value="300"]');
  await submit();
  await submit();
  expect(createChessMatch).toHaveBeenCalledTimes(1);
  expect(createChessMatch).toHaveBeenCalledWith({
    color: 'black',
    difficulty: 'hard',
    mode: 'computer',
    request_id: firstId,
    stake_amount: 0,
    time_limit_seconds: 300,
  });
});

it('offers the choices from the last game again, and the usual ones when what was saved is not on offer', async () => {
  await renderHome();
  await click('[value="black"]');
  await click('[value="hard"]');
  await click('[value="300"]');
  expect(container).toHaveTextContent('Looks several moves ahead');
  await submit();
  act(() => root.unmount());
  root = createRoot(container);
  await renderHome();
  expect(container.querySelector('[value="black"]')).toBeChecked();
  expect(container.querySelector('[value="hard"]')).toBeChecked();
  expect(container.querySelector('[value="300"]')).toBeChecked();
  localStorage.setItem('thenewboston.chess.setup', JSON.stringify({color: 'green', difficulty: 9, time: 1}));
  act(() => root.unmount());
  root = createRoot(container);
  await renderHome();
  expect(container.querySelector('[value="random"]')).toBeChecked();
  expect(container.querySelector('[value="normal"]')).toBeChecked();
  expect(container.querySelector('[value="900"]')).toBeChecked();
});

it('sends a free challenge when the stake is left empty', async () => {
  await renderHome();
  await click('[value="human"]');
  expect(container.querySelector('[name="stake_amount"]')).toHaveValue(null);
  expect(container).toHaveTextContent('Leave the stake empty to play for free');
  await click('#choose');
  await submit();
  expect(createChessMatch).toHaveBeenCalledWith(expect.objectContaining({opponent_id: 12, stake_amount: 0}));
  expect(getAllUserWallets).not.toHaveBeenCalled();
});

it('requires an unambiguous opponent before sending a challenge', async () => {
  await renderHome();
  await click('[value="human"]');
  await submit();
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('Choose another member');
  await click('#choose');
  container.querySelector<HTMLInputElement>('[name="opponent"]')!.value = 'Someone else';
  await submit();
  expect(createChessMatch).not.toHaveBeenCalled();
});

it('reuses the request ID for a lost challenge response and refreshes the wallet after staking', async () => {
  (createChessMatch as jest.Mock)
    .mockRejectedValueOnce(new Error('Lost response'))
    .mockRejectedValueOnce(new Error('Lost response'));
  await renderHome();
  await click('[value="human"]');
  await click('#choose');
  await click('[value="white"]');
  const stake = container.querySelector<HTMLInputElement>('[name="stake_amount"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(stake, '50');
    stake.dispatchEvent(new Event('input', {bubbles: true}));
  });
  await submit();
  await submit();
  await click('[value="600"]');
  await submit();
  expect((createChessMatch as jest.Mock).mock.calls.map(([data]) => data.request_id)).toEqual([
    firstId,
    firstId,
    secondId,
  ]);
  expect(createChessMatch).toHaveBeenLastCalledWith({
    color: 'white',
    difficulty: 'normal',
    mode: 'human',
    opponent_id: 12,
    request_id: secondId,
    stake_amount: 50,
    time_limit_seconds: 600,
  });
  expect(getAllUserWallets).toHaveBeenCalledTimes(1);
});

it('loads paginated invitations, turn details and past results', async () => {
  (getChessMatches as jest.Mock).mockImplementation(({page, status}) => {
    if (status === 'pending,active') {
      const incoming = {...match, host_side: 'black', id: 1, stake_amount: 25, status: 'pending'};
      const outgoing = {...match, id: 2, status: 'pending'};
      return Promise.resolve({
        ...emptyPage,
        next: page === 1 ? '/api/chess/matches?page=2' : null,
        results: page === 1 ? [incoming] : [outgoing, match],
      });
    }
    if (status === 'finished') {
      return Promise.resolve({
        ...emptyPage,
        results: [
          {
            ...match,
            id: 3,
            status: 'finished',
            winner: 'white',
            ratings: {pool: 'rapid', white: {rating: 1224, delta: 24}, black: {rating: 1176, delta: -24}},
          },
          {...match, id: 4, status: 'finished', winner: null},
        ],
      });
    }
    return Promise.resolve(emptyPage);
  });
  await renderHome();
  const row = (id: number) => container.querySelector(`a[href="/chess/matches/${id}"]`);
  expect(row(1)).toHaveTextContent('25 TNB each');
  expect(row(1)).toHaveTextContent('Review challenge');
  expect(row(2)).toHaveTextContent('Awaiting reply');
  expect(row(42)).toHaveTextContent('White to move · Last move Nf6');
  expect(row(3)).toHaveTextContent('Alice won');
  expect(row(3)).toHaveTextContent('Rapid 1224 +24');
  expect(row(4)).toHaveTextContent('Draw');
  expect(container).toHaveTextContent('Your games (3)');
});

it('marks the games that wait on the player and how each finished game ended for them', async () => {
  const board = ['rnbqkbnr', 'pppp.ppp', '........', '....p...', '....P...', '........', 'PPPP.PPP', 'RNBQKBNR'];
  (getChessMatches as jest.Mock).mockImplementation(({status}) => {
    if (status === 'pending,active') {
      return Promise.resolve({
        ...emptyPage,
        results: [
          {...match, board, last_move: {move: 'e7e5', san: 'e5'}},
          {...match, active_side: 'black', id: 2},
          {...match, host_side: 'black', id: 5, status: 'pending'},
          {...match, id: 6, status: 'pending'},
        ],
      });
    }
    if (status === 'finished') {
      return Promise.resolve({
        ...emptyPage,
        results: [
          {...match, id: 3, result_reason: 'checkmate', status: 'finished', winner: 'white'},
          {...match, id: 4, result_reason: 'timeout', status: 'finished', winner: 'black'},
          {...match, id: 7, result_reason: 'stalemate', status: 'finished', winner: null},
        ],
      });
    }
    return Promise.resolve(emptyPage);
  });
  await renderHome();
  const row = (id: number) => container.querySelector(`a[href="/chess/matches/${id}"]`)!;
  const waitsOnPlayer = (id: number) => row(id).getAttribute('data-waiting');
  expect(row(42)).toHaveTextContent('Your move');
  expect(row(2)).toHaveTextContent('Resume');
  expect([42, 5, 2, 6].map(waitsOnPlayer)).toEqual(['true', 'true', 'false', 'false']);
  // The position is drawn from the player's own side, with the last move marked
  expect(row(42).querySelectorAll('svg svg')).toHaveLength(32);
  expect(row(42).querySelectorAll('rect')).toHaveLength(66);
  expect(row(3).querySelector('[data-outcome]')).toHaveAttribute('data-outcome', 'won');
  expect(row(3)).toHaveTextContent('Alice won · Checkmate');
  expect(row(4).querySelector('[data-outcome]')).toHaveAttribute('data-outcome', 'lost');
  expect(row(4)).toHaveTextContent('Bob won · Time expired');
  expect(row(7).querySelector('[data-outcome]')).toHaveAttribute('data-outcome', 'draw');
});

it('reports a failed load and loads again on request', async () => {
  (getChessMatches as jest.Mock).mockRejectedValueOnce(new Error('Offline'));
  await renderHome();
  const alert = container.querySelector('[role="alert"]')!;
  expect(alert).toHaveTextContent('We could not reach the game');
  expect(container).not.toHaveTextContent('No public games are in progress.');
  await act(async () => alert.querySelector('button')!.click());
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(container).toHaveTextContent('No public games are in progress.');
});
