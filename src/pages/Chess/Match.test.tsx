import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';

import {getChessMatch, performChessAction} from 'api/chess';
import {getAllUserWallets} from 'dispatchers/wallets';
import {useIsAuthenticated} from 'hooks';
import {ChessMatch} from 'types/chess';
import {hasGuestGameSession, isCurrentGuestGame} from 'utils/guestGames';

import Match from './Match';

const INITIAL_BOARD = ['rnbqkbnr', 'pppppppp', '........', '........', '........', '........', 'PPPPPPPP', 'RNBQKBNR'];

jest.mock('axios', () => ({isAxiosError: jest.fn(() => false)}));
jest.mock('api/chess', () => ({getChessMatch: jest.fn(), performChessAction: jest.fn()}));
jest.mock('components/AuthButtons', () => () => <div>Sign in to play</div>);
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: jest.fn()}));
jest.mock('hooks', () => ({useIsAuthenticated: jest.fn()}));
jest.mock('hooks/useArcadeSounds', () => () => ({
  playSound: mockPlaySound,
  soundEnabled: false,
  toggleSound: jest.fn(),
  unlockSound: jest.fn(),
}));
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));
jest.mock('react-router-dom', () => ({...jest.requireActual('react-router-dom'), useParams: () => ({matchId: '1'})}));
jest.mock('utils/guestGames', () => ({hasGuestGameSession: jest.fn(), isCurrentGuestGame: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let match: ChessMatch;
let root: Root;
let selfId: number;
const dispatch = jest.fn(() => Promise.resolve());
const mockPlaySound = jest.fn();

const button = (text: string): HTMLButtonElement => {
  const found = Array.from(container.querySelectorAll('button')).find((element) => element.textContent === text);
  if (!found) throw new Error(`Button not found: ${text}`);
  return found;
};

const renderMatch = async () => {
  await act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Match />
      </MemoryRouter>,
    );
  });
};

const square = (name: string): HTMLButtonElement => {
  const found = container.querySelector<HTMLButtonElement>(`button[aria-label^="${name}:"]`);
  if (!found) throw new Error(`Square not found: ${name}`);
  return found;
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  selfId = 11;
  dispatch.mockImplementation(() => Promise.resolve());
  match = {
    active_side: 'white',
    black: {avatar: null, id: 12, username: 'Bob'},
    board: INITIAL_BOARD,
    clock_black_ms: 900000,
    clock_white_ms: 900000,
    computer_name: null,
    created_date: new Date().toISOString(),
    difficulty: 'normal',
    expires_at: null,
    finished_at: null,
    host_side: 'white',
    id: 1,
    last_move: null,
    legal_moves: ['e2e3', 'e2e4', 'd2d4', 'b1a3', 'b1c3'],
    mode: 'human',
    move_count: 0,
    prize_pool_total: 20,
    rematch_of: null,
    result_reason: '',
    in_check: false,
    server_time: new Date().toISOString(),
    stake_amount: 10,
    status: 'active',
    time_limit_seconds: 900,
    turn_started_at: new Date().toISOString(),
    version: 4,
    white: {avatar: null, id: 11, username: 'Alice'},
    winner: null,
  };
  (hasGuestGameSession as jest.Mock).mockReturnValue(false);
  (isCurrentGuestGame as jest.Mock).mockReturnValue(false);
  (useIsAuthenticated as jest.Mock).mockReturnValue(true);
  (useSelector as unknown as jest.Mock).mockImplementation((selector) =>
    selector({chess: {matchesById: {1: match}}, self: {id: selfId}}),
  );
  (useDispatch as unknown as jest.Mock).mockReturnValue(dispatch);
  (getAllUserWallets as jest.Mock).mockReturnValue(() => Promise.resolve());
  (getChessMatch as jest.Mock).mockImplementation(() => Promise.resolve(match));
  (performChessAction as jest.Mock).mockImplementation(() => Promise.resolve({...match, version: 5}));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it.each(['human', 'computer', 'guest'])('sounds live Chess captures and a win once for %s play', async (mode) => {
  jest.useFakeTimers();
  if (mode !== 'human') {
    match.mode = 'computer';
    match.black = null;
  }
  if (mode === 'guest') {
    match.guest_mode = true;
    match.your_side = 'white';
    (useIsAuthenticated as jest.Mock).mockReturnValue(false);
    (hasGuestGameSession as jest.Mock).mockReturnValue(true);
    (isCurrentGuestGame as jest.Mock).mockReturnValue(true);
  }
  await renderMatch();
  expect(container.querySelector('[aria-label="Game sound"]')).toHaveAttribute('aria-pressed', 'false');
  expect(mockPlaySound).not.toHaveBeenCalled();
  match = {
    ...match,
    version: 5,
    move_count: 1,
    last_move: {side: 'white', move: 'c4d5', san: 'cxd5'},
  };
  await act(async () => jest.advanceTimersByTime(2000));
  expect(mockPlaySound.mock.calls).toEqual([['capture', 0]]);
  await act(async () => jest.advanceTimersByTime(2000));
  expect(mockPlaySound).toHaveBeenCalledTimes(1);
  match = {...match, version: 6, status: 'finished', winner: 'white'};
  await act(async () => jest.advanceTimersByTime(2000));
  expect(mockPlaySound).toHaveBeenLastCalledWith('win', 0);
  expect(mockPlaySound).toHaveBeenCalledTimes(2);
});

it('keeps Chess history silent after a failed poll reconnects', async () => {
  jest.useFakeTimers();
  await renderMatch();
  (getChessMatch as jest.Mock).mockRejectedValueOnce(new Error('Offline'));
  await act(async () => jest.advanceTimersByTime(2000));
  match = {
    ...match,
    version: 5,
    move_count: 1,
    last_move: {side: 'white', move: 'c4d5', san: 'cxd5'},
  };
  await act(async () => jest.advanceTimersByTime(2000));
  expect(mockPlaySound).not.toHaveBeenCalled();
});

describe('chess match interaction', () => {
  it('sends a move when the player on turn chooses a legal square', async () => {
    await renderMatch();
    expect(container.textContent).toContain('Your turn · White');
    expect(square('a1')).toHaveAttribute('aria-disabled', 'true');
    await act(async () => square('e2').click());
    expect(square('e4')).toHaveAttribute('aria-label', 'e4: empty, legal move');
    await act(async () => square('e5').click());
    expect(performChessAction).not.toHaveBeenCalled();
    await act(async () => square('e2').click());
    await act(async () => square('e4').click());
    expect(performChessAction).toHaveBeenCalledTimes(1);
    expect(performChessAction).toHaveBeenCalledWith(match, 'move', {move: 'e2e4'});
  });

  it('submits one legal drag and drop move', async () => {
    await renderMatch();
    const dataTransfer = {getData: () => 'e2', setData: jest.fn()};
    const drag = (name: string, type: string) =>
      square(name).dispatchEvent(Object.assign(new Event(type, {bubbles: true, cancelable: true}), {dataTransfer}));
    act(() => {
      drag('e2', 'dragstart');
    });
    expect(dataTransfer.setData).toHaveBeenCalledWith('text/plain', 'e2');
    await act(async () => {
      drag('e4', 'dragover');
      drag('e4', 'drop');
    });
    expect(performChessAction).toHaveBeenCalledTimes(1);
    expect(performChessAction).toHaveBeenCalledWith(match, 'move', {move: 'e2e4'});
  });

  it('runs just the active clock and accounts for client clock skew', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-20T13:00:00Z'));
    match.turn_started_at = '2026-12-20T12:00:00Z';
    match.server_time = '2026-12-20T12:00:10Z';
    await renderMatch();
    const black = container.querySelector('[aria-label="Black time remaining"]');
    const white = container.querySelector('[aria-label="White time remaining"]');
    expect(white).toHaveTextContent('14:50');
    await act(async () => jest.advanceTimersByTime(1000));
    expect(white).toHaveTextContent('14:49');
    expect(black).toHaveTextContent('15:00');
  });

  it('hides a cached private invitation from a different viewer', async () => {
    selfId = 99;
    match.status = 'pending';
    (getChessMatch as jest.Mock).mockRejectedValueOnce(new Error('Not found'));
    await renderMatch();
    expect(container.textContent).not.toContain('Alice');
    expect(container.querySelector('[role="alert"]')).toBeInTheDocument();
  });

  it('looks for the computer’s reply shortly after a move instead of waiting for the regular poll', async () => {
    jest.useFakeTimers();
    match.mode = 'computer';
    match.black = null;
    match.computer_name = 'Computer';
    (performChessAction as jest.Mock).mockImplementation(() =>
      Promise.resolve({...match, active_side: 'black', legal_moves: [], version: 5}),
    );
    await renderMatch();
    expect(getChessMatch).toHaveBeenCalledTimes(1);
    await act(async () => square('e2').click());
    await act(async () => square('e4').click());
    await act(async () => {
      jest.advanceTimersByTime(600);
    });
    expect(getChessMatch).toHaveBeenCalledTimes(2);
  });

  it('keeps the board locked while the opponent is on turn', async () => {
    selfId = 12;
    await renderMatch();
    expect(container.textContent).toContain('Alice’s turn · White');
    expect(container.textContent).toContain('Waiting for Alice to move.');
    expect(container.querySelectorAll('button[aria-label*="legal move"]')).toHaveLength(0);
    expect(square('d3')).toBeDisabled();
    expect(button('Resign match')).toBeEnabled();
  });

  it('never offers game actions to a spectator', async () => {
    selfId = 99;
    await renderMatch();
    expect(container.textContent).toContain('Spectating');
    expect(container.querySelectorAll('button:not([disabled]):not([aria-label="Game sound"])')).toHaveLength(0);
    expect(container.textContent).not.toContain('Resign match');
  });

  it('rotates the board for Black and highlights the checked king and the last move', async () => {
    selfId = 12;
    match.board = ['rnbqkbnr', 'ppp.pppp', '........', '.B.p....', '....P...', '........', 'PPPP.PPP', 'RNBQK.NR'];
    match.legal_moves = ['c7c6', 'b8c6', 'b8d7', 'c8d7', 'd8d7'];
    match.last_move = {move: 'f1b5', san: 'Bb5+', side: 'white'};
    match.history = ['e4', 'd5', 'Bb5+'];
    match.active_side = 'black';
    match.in_check = true;
    await renderMatch();
    expect(container.querySelector('[aria-label="Chess board"] button')).toEqual(square('h1'));
    expect(square('e8')).toHaveAttribute('aria-label', expect.stringContaining('in check'));
    expect(square('b5')).toHaveAttribute('aria-label', expect.stringContaining('last move'));
    expect(container.querySelector('[aria-label="Move history"]')).toHaveTextContent('1.e4d52.Bb5+');
  });

  it('lets a pawn underpromote only after the player chooses the piece', async () => {
    match.board = ['.......k', 'P.......', ...Array(5).fill('........'), '.......K'];
    match.legal_moves = ['q', 'r', 'b', 'n'].map((piece) => 'a7a8' + piece);
    await renderMatch();
    await act(async () => square('a7').click());
    await act(async () => square('a8').click());
    expect(performChessAction).not.toHaveBeenCalled();
    expect(button('queen')).toHaveFocus();
    await act(async () => button('knight').click());
    expect(performChessAction).toHaveBeenCalledWith(match, 'move', {move: 'a7a8n'});
  });

  it('supports keyboard navigation, clearing selection and castling', async () => {
    match.board = [...INITIAL_BOARD.slice(0, 7), 'R...K..R'];
    match.legal_moves = ['e1g1', 'e1c1'];
    await renderMatch();
    act(() => square('e1').focus());
    act(() => square('e1').click());
    act(() => square('e1').dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape', bubbles: true})));
    expect(square('c1')).toHaveAttribute('aria-disabled', 'true');
    act(() => square('e1').click());
    act(() => square('e1').dispatchEvent(new KeyboardEvent('keydown', {key: 'ArrowRight', bubbles: true})));
    expect(square('f1')).toHaveFocus();
    await act(async () => square('g1').click());
    expect(performChessAction).toHaveBeenCalledWith(match, 'move', {move: 'e1g1'});
  });

  it('shows the colors and the fixed stake before accepting a challenge', async () => {
    selfId = 12;
    match.status = 'pending';
    match.active_side = null;
    match.legal_moves = [];
    await renderMatch();
    expect(container.textContent).toContain('A challenge from Alice');
    expect(container.textContent).toContain('You play black. White moves first.');
    expect(container.textContent).toContain('Accepting locks your stake');
    expect(container.querySelector('[aria-label="Chess board"]')).toBeNull();
    await act(async () => button('Accept · 10 TNB').click());
    expect(performChessAction).toHaveBeenCalledWith(match, 'accept', {});
  });

  it('lets only the challenger cancel a pending challenge', async () => {
    match.status = 'pending';
    match.active_side = null;
    await renderMatch();
    expect(container.textContent).toContain('Waiting for your opponent');
    expect(
      Array.from(container.querySelectorAll('button:not([aria-label="Game sound"])')).map(
        (element) => element.textContent,
      ),
    ).toEqual(['Cancel challenge']);
  });

  it('asks before resigning a staked match', async () => {
    await renderMatch();
    act(() => button('Resign match').click());
    expect(container.textContent).toContain('Your opponent wins the match and the 20 TNB prize.');
    expect(performChessAction).not.toHaveBeenCalled();
    await act(async () => button('Concede match').click());
    expect(performChessAction).toHaveBeenCalledWith(match, 'resign', {});
  });

  it('reports a draw with both stakes returned and stops polling', async () => {
    jest.useFakeTimers();
    match.status = 'finished';
    match.active_side = null;
    match.legal_moves = [];
    match.result_reason = 'stalemate';
    await renderMatch();
    expect(container.textContent).toContain('The game is a draw');
    expect(container.textContent).toContain('Stalemate');
    expect(container.textContent).toContain('Each player’s 10 TNB stake was returned.');
    await act(async () => {
      jest.advanceTimersByTime(10000);
    });
    expect(getChessMatch).toHaveBeenCalledTimes(1);
  });

  describe('as a guest', () => {
    beforeEach(() => {
      (useIsAuthenticated as jest.Mock).mockReturnValue(false);
      (useSelector as unknown as jest.Mock).mockImplementation((selector) =>
        selector({chess: {matchesById: {1: match}}, self: {}}),
      );
      match.mode = 'computer';
      match.guest_mode = true;
      match.guest_session_id = 'session-1';
      match.white = {avatar: null, id: 0, username: 'Guest'};
      match.black = null;
      match.computer_name = 'Computer';
      match.stake_amount = 0;
      match.prize_pool_total = 0;
      match.your_side = 'white';
    });

    it('plays its own computer game without an account', async () => {
      (hasGuestGameSession as jest.Mock).mockReturnValue(true);
      (isCurrentGuestGame as jest.Mock).mockReturnValue(true);
      await renderMatch();
      expect(container.textContent).toContain('Guest (you)');
      expect(container.textContent).toContain('Your turn · White');
      expect(container.textContent).not.toContain('You’re watching this match');
      await act(async () => square('e2').click());
      await act(async () => square('e4').click());
      expect(performChessAction).toHaveBeenCalledWith(match, 'move', {move: 'e2e4'});
      expect(getAllUserWallets).not.toHaveBeenCalled();
    });

    it('previews the reward an account would have earned', async () => {
      (hasGuestGameSession as jest.Mock).mockReturnValue(true);
      (isCurrentGuestGame as jest.Mock).mockReturnValue(true);
      match.status = 'finished';
      match.active_side = null;
      match.winner = 'white';
      match.result_reason = 'checkmate';
      match.computer_reward = {amount: 10, currency: 'TNB', status: 'guest'};
      await renderMatch();
      expect(container.textContent).toContain('Guest wins');
      expect(container.textContent).toContain('Create a free account');
    });

    it('never shows a cached guest game to a different visitor', async () => {
      (hasGuestGameSession as jest.Mock).mockReturnValue(true);
      (isCurrentGuestGame as jest.Mock).mockReturnValue(false);
      (getChessMatch as jest.Mock).mockRejectedValue(new Error('Not found'));
      await renderMatch();
      expect(container.querySelector('[aria-label="Chess board"]')).toBeNull();
      expect(container.textContent).not.toContain('Guest (you)');
      expect(container.querySelector('[role="alert"]')).not.toBeNull();
    });
  });

  it('shows the winner, the prize and the game fund reward for a computer win', async () => {
    match.status = 'finished';
    match.active_side = null;
    match.mode = 'computer';
    match.black = null;
    match.computer_name = 'Computer';
    match.stake_amount = 0;
    match.prize_pool_total = 0;
    match.winner = 'white';
    match.result_reason = 'checkmate';
    match.computer_reward = {amount: 10, currency: 'TNB', status: 'paid'};
    await renderMatch();
    expect(container.textContent).toContain('Checkmate');
    expect(container.textContent).toContain('Alice wins');
    expect(container.textContent).toContain('+10 TNB game reward');
    expect(container.textContent).not.toContain('prize paid');
    expect(button('Play again')).toBeEnabled();
  });
});

it.each([
  [11, 'win'],
  [12, 'loss'],
  [99, 'complete'],
] as const)('presents a finished result for viewer %s as %s', async (viewerId, outcome) => {
  selfId = viewerId;
  match.status = 'finished';
  match.winner = 'white';
  await renderMatch();
  const result = container.querySelector('[data-outcome]');
  expect(result).toHaveAttribute('data-outcome', outcome);
  expect(result).toHaveTextContent('20 TNB prize paid to Alice');
  expect(result?.textContent?.includes('Offer rematch')).toBe(outcome !== 'complete');
});

it('presents a draw with the existing stake refund information', async () => {
  match.status = 'finished';
  match.winner = null;
  await renderMatch();
  const result = container.querySelector('[data-outcome]');
  expect(result).toHaveAttribute('data-outcome', 'draw');
  expect(result).toHaveTextContent(/refund|returned/);
});
