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

// The buttons that act on the match, without the board's squares and the icon buttons around it
const actionLabels = (): (string | null)[] =>
  Array.from(container.querySelectorAll('button'))
    .filter((element) => !element.closest('[aria-label="Chess board"]') && !element.hasAttribute('aria-label'))
    .map((element) => element.textContent);

const button = (text: string): HTMLButtonElement => {
  const found = Array.from(container.querySelectorAll('button')).find((element) => element.textContent === text);
  if (!found) throw new Error(`Button not found: ${text}`);
  return found;
};

// An action that is still on its way to the server
const neverSettles = () => new Promise(() => {});

const pointer = (type: string, target: Element, clientX: number, clientY: number, pointerType: string) => {
  const event = new MouseEvent(type, {bubbles: true, button: 0, cancelable: true, clientX, clientY});
  Object.defineProperties(event, {pointerId: {value: 1}, pointerType: {value: pointerType}});
  target.dispatchEvent(event);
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
  jest.restoreAllMocks();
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

  describe('dragging a piece', () => {
    // The board measures 400 by 400 px, so every square is 50 px and e2 is centred on (225, 325)
    const E2: [number, number] = [225, 325];
    const E4: [number, number] = [225, 225];

    const drag = async (to: [number, number], pointerType = 'mouse') => {
      const board = container.querySelector('[aria-label="Chess board"]')!;
      act(() => pointer('pointerdown', square('e2'), ...E2, pointerType));
      act(() => pointer('pointermove', board, E2[0] + 10, E2[1] - 10, pointerType));
      act(() => pointer('pointermove', board, ...to, pointerType));
      await act(async () => pointer('pointerup', board, ...to, pointerType));
    };

    beforeEach(() => {
      jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
        bottom: 400,
        height: 400,
        left: 0,
        right: 400,
        top: 0,
        width: 400,
        x: 0,
        y: 0,
        toJSON: () => undefined,
      });
    });

    it('plays a piece dropped on a legal square once', async () => {
      await renderMatch();
      await drag(E4);
      expect(performChessAction).toHaveBeenCalledTimes(1);
      expect(performChessAction).toHaveBeenCalledWith(match, 'move', {move: 'e2e4'});
    });

    it('puts a piece back when it is dropped where it cannot go', async () => {
      await renderMatch();
      await drag([225, 125]);
      expect(performChessAction).not.toHaveBeenCalled();
      expect(square('e2')).toHaveAttribute('aria-label', expect.stringContaining('White pawn'));
    });

    it('leaves a touch to tapping, so the page can still be scrolled over the board', async () => {
      await renderMatch();
      await drag(E4, 'touch');
      expect(performChessAction).not.toHaveBeenCalled();
    });
  });

  describe('a move on its way to the server', () => {
    it('is shown and heard at once, with the turn passed to the opponent', async () => {
      (performChessAction as jest.Mock).mockImplementation(neverSettles);
      await renderMatch();
      await act(async () => square('e2').click());
      await act(async () => square('e4').click());
      expect(square('e4')).toHaveAttribute('aria-label', 'e4: White pawn, last move');
      expect(square('e2')).toHaveAttribute('aria-label', 'e2: empty, last move');
      expect(container.textContent).toContain('Bob’s turn · Black');
      expect(container.querySelectorAll('button[aria-label*="movable"]')).toHaveLength(0);
      expect(mockPlaySound.mock.calls).toEqual([['move']]);
    });

    it('is not heard a second time when the server confirms it', async () => {
      jest.useFakeTimers();
      const confirmed: ChessMatch = {
        ...match,
        active_side: 'black',
        last_move: {move: 'e2e4', san: 'e4', side: 'white'},
        move_count: 1,
        version: 5,
      };
      (performChessAction as jest.Mock).mockResolvedValue(confirmed);
      await renderMatch();
      await act(async () => square('e2').click());
      await act(async () => square('e4').click());
      expect(mockPlaySound.mock.calls).toEqual([['move']]);
      // The opponent's answer is new, so it is heard
      match = {
        ...confirmed,
        active_side: 'white',
        last_move: {move: 'd7d5', san: 'd5', side: 'black'},
        move_count: 2,
        version: 6,
      };
      await act(async () => jest.advanceTimersByTime(2000));
      expect(mockPlaySound.mock.calls).toEqual([['move'], ['move', 0]]);
    });

    it('is taken back with an explanation when the server refuses it', async () => {
      (performChessAction as jest.Mock).mockRejectedValue(new Error('Refused'));
      await renderMatch();
      await act(async () => square('e2').click());
      await act(async () => square('e4').click());
      expect(square('e2')).toHaveAttribute('aria-label', expect.stringContaining('White pawn'));
      expect(square('e4')).toHaveAttribute('aria-label', expect.stringContaining('empty'));
      expect(container.querySelector('[role="alert"]')).toHaveTextContent('We could not reach the game');
      expect(container.textContent).toContain('Your turn · White');
    });
  });

  describe('looking back through the moves', () => {
    beforeEach(() => {
      match.board = ['rnbqkbnr', 'ppp.pppp', '........', '...P....', '........', '........', 'PPPP.PPP', 'RNBQKBNR'];
      match.history = ['e4', 'd5', 'exd5'];
      match.moves = ['e2e4', 'd7d5', 'e4d5'];
      match.last_move = {move: 'e4d5', san: 'exd5', side: 'white'};
      match.active_side = 'black';
      match.legal_moves = [];
      match.move_count = 3;
    });

    it('shows what each player has taken and who is ahead', async () => {
      await renderMatch();
      expect(container.querySelector('[aria-label="Has taken 1 pawn, ahead by 1"]')).toBeInTheDocument();
      expect(container.querySelector('[aria-label="Has taken nothing yet"]')).toBeInTheDocument();
    });

    it('shows an earlier position without touching the game, and returns to it', async () => {
      await renderMatch();
      expect(container.textContent).not.toContain('Back to the game');
      await act(async () => button('e4').click());
      expect(square('e4')).toHaveAttribute('aria-label', 'e4: White pawn, last move');
      expect(square('d7')).toHaveAttribute('aria-label', 'd7: Black pawn');
      expect(container.textContent).toContain('Move 1 of 3');
      expect(container.querySelector('[aria-label="Has taken 1 pawn, ahead by 1"]')).toBeNull();
      expect(button('e4')).toHaveAttribute('aria-current', 'step');
      await act(async () => button('Back to the game').click());
      expect(square('d5')).toHaveAttribute('aria-label', 'd5: White pawn, last move');
      expect(container.textContent).not.toContain('Move 1 of 3');
      expect(performChessAction).not.toHaveBeenCalled();
    });

    it('steps through the moves with the buttons and the arrow keys', async () => {
      await renderMatch();
      const press = (key: string) =>
        act(() => {
          window.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key}));
        });
      press('ArrowLeft');
      expect(container.textContent).toContain('Move 2 of 3');
      expect(square('d5')).toHaveAttribute('aria-label', 'd5: Black pawn, last move');
      await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="First move"]')!.click());
      expect(container.textContent).toContain('Move 0 of 3');
      expect(square('e2')).toHaveAttribute('aria-label', 'e2: White pawn');
      expect(container.querySelector('[aria-label="Previous move"]')).toBeDisabled();
      press('ArrowRight');
      expect(container.textContent).toContain('Move 1 of 3');
      await act(async () => container.querySelector<HTMLButtonElement>('[aria-label="Latest move"]')!.click());
      expect(container.textContent).not.toContain('Back to the game');
      expect(container.querySelector('[aria-label="Next move"]')).toBeDisabled();
    });

    it('keeps the moves readable but locked when the positions before them are not known', async () => {
      match.moves = undefined;
      await renderMatch();
      expect(container.querySelector('[aria-label="Move history"]')).toHaveTextContent('1.e4d52.exd5');
      expect(button('e4')).toBeDisabled();
      expect(container.querySelector('[aria-label="Previous move"]')).toBeDisabled();
      expect(container.querySelector('[aria-label="Has taken 1 pawn, ahead by 1"]')).toBeInTheDocument();
    });
  });

  it('turns the board around on request', async () => {
    await renderMatch();
    const flip = container.querySelector<HTMLButtonElement>('[aria-label="Flip board"]')!;
    expect(container.querySelector('[aria-label="Chess board"] button')).toEqual(square('a8'));
    await act(async () => flip.click());
    expect(flip).toHaveAttribute('aria-pressed', 'true');
    expect(container.querySelector('[aria-label="Chess board"] button')).toEqual(square('h1'));
    const timers = Array.from(container.querySelectorAll('[role="timer"]')).map((timer) =>
      timer.getAttribute('aria-label'),
    );
    expect(timers).toEqual(['White time remaining', 'Black time remaining']);
  });

  it('counts tenths of a second and warns when a clock is nearly out', async () => {
    jest.useFakeTimers();
    jest.setSystemTime(new Date('2026-12-20T12:00:00Z'));
    match.turn_started_at = '2026-12-20T12:00:00Z';
    match.server_time = '2026-12-20T12:00:00Z';
    match.clock_white_ms = 8500;
    await renderMatch();
    const white = container.querySelector('[aria-label="White time remaining"]');
    expect(white).toHaveTextContent('0:08.5');
    expect(white).toHaveAttribute('data-flagging', 'true');
    await act(async () => jest.advanceTimersByTime(300));
    expect(white).toHaveTextContent('0:08.2');
    expect(container.querySelector('[aria-label="Black time remaining"]')).toHaveAttribute('data-flagging', 'false');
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
    expect(actionLabels()).toEqual([]);
    expect(container.querySelectorAll('[aria-label="Chess board"] button:not([disabled])')).toHaveLength(0);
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
    match.ratings = {black: {delta: null, rating: 1200}, pool: 'rapid', white: {delta: null, rating: 1345}};
    await renderMatch();
    expect(container).toHaveTextContent('Rated Rapid challenge');
    expect(Array.from(container.querySelectorAll('[title="Rapid Elo"]'), (node) => node.textContent)).toEqual([
      '1345',
      '1200',
    ]);
    expect(container.textContent).toContain('A challenge from Alice');
    expect(container.textContent).toContain('You play black. White moves first.');
    expect(container.textContent).toContain('Accepting locks your stake');
    // The board waits behind the challenge, set up and locked
    expect(container.querySelectorAll('[aria-label="Chess board"] button:not([disabled])')).toHaveLength(0);
    expect(container.querySelector('[aria-label="Move history"]')).toBeNull();
    await act(async () => button('Accept · 10 TNB').click());
    expect(performChessAction).toHaveBeenCalledWith(match, 'accept', {});
  });

  it('lets only the challenger cancel a pending challenge', async () => {
    match.status = 'pending';
    match.active_side = null;
    await renderMatch();
    expect(container.textContent).toContain('Waiting for your opponent');
    expect(actionLabels()).toEqual(['Cancel challenge']);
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
    match.ratings = {black: {delta: 0, rating: 1200}, pool: 'rapid', white: {delta: 0, rating: 1200}};
    await renderMatch();
    expect(container.querySelector('a[href="/chess/progress?pool=rapid"]')).toHaveTextContent('1200 ±0');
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
    expect(container).toHaveTextContent('Normal computer · Unrated');
    expect(container.querySelector('a[href^="/chess/progress"]')).toBeNull();
    expect(container.textContent).toContain('+10 TNB game reward');
    expect(container.textContent).not.toContain('prize paid');
    expect(button('Play again')).toBeEnabled();
  });
});

it.each([
  [11, '1224 +24'],
  [12, '1176 -24'],
  [99, null],
] as const)(
  'shows the Elo change and a progress link only for the playing side of viewer %s',
  async (viewer, change) => {
    selfId = viewer;
    match.status = 'finished';
    match.time_limit_seconds = 300;
    match.winner = 'white';
    match.ratings = {black: {delta: -24, rating: 1176}, pool: 'blitz', white: {delta: 24, rating: 1224}};
    await renderMatch();
    const progress = container.querySelector('a[href="/chess/progress?pool=blitz"]');
    expect(progress?.querySelector('strong')?.textContent ?? null).toBe(change);
    expect(container).toHaveTextContent('1176 -24');
    expect(container).toHaveTextContent('1224 +24');
  },
);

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
  expect(result?.querySelector('a[href^="/chess/progress"]')).toBeNull();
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
