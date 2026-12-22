import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useSelector} from 'react-redux';
import {Link, MemoryRouter, Route, Routes} from 'react-router-dom';
import axios from 'axios';

import {getUser} from 'api/users';
import {useIsAuthenticated} from 'hooks';
import Backgammon from 'pages/Backgammon/Home';
import ShoalSurvey from 'pages/Battleship/Home';
import Checkers from 'pages/Checkers/Home';
import Chess from 'pages/Chess/Home';
import ConnectFive from 'pages/ConnectFive/Home';
import DotsAndBoxes from 'pages/DotsAndBoxes/Home';
import Hex from 'pages/Hex/Home';
import Mancala from 'pages/Mancala/Home';
import Reversi from 'pages/Reversi/Home';
import {UserReadSerializer} from 'types';

import BoardGames from './BoardGames';

jest.mock('axios', () => ({get: jest.fn(), isAxiosError: () => false, post: jest.fn()}));
jest.mock('api/users', () => ({getUser: jest.fn()}));
jest.mock('components/AuthButtons', () => () => <span>Sign in</span>);
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: jest.fn()}));
jest.mock('hooks', () => ({useIsAuthenticated: jest.fn()}));
jest.mock('react-redux', () => ({useDispatch: () => mockDispatch, useSelector: jest.fn()}));
jest.mock('utils/authentication', () => ({authorizationHeaders: () => ({})}));
jest.mock('utils/guestGames', () => ({gameHeaders: () => ({}), hasGuestGameSession: () => false}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
const member = {id: 7, username: 'Ada'} as UserReadSerializer;
const mockDispatch = jest.fn();
const page = {count: 0, next: null, previous: null, results: []};
const record = {drawn: 0, earned: 0, last_played_at: null, lost: 1, played: 1, rating: null, rating_rank: null, won: 0};
const routerFlags = {v7_relativeSplatPath: true, v7_startTransition: true};
let container: HTMLDivElement;
let root: Root;

beforeEach(() => {
  mockDispatch.mockResolvedValue(undefined);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  Object.defineProperty(window, 'crypto', {configurable: true, value: {randomUUID: () => 'test-request'}});
  jest.mocked(useIsAuthenticated).mockReturnValue(true);
  (useSelector as unknown as jest.Mock).mockImplementation((selector) =>
    selector({
      connectFive: {activeMatches: [], completedMatches: [], incomingChallenges: [], outgoingChallenges: []},
      self: {id: 11},
      users: {7: member},
    }),
  );
  (axios.get as jest.Mock).mockImplementation(async (url: string) => ({
    data: url.endsWith('elo-snapshots') ? [] : page,
  }));
  (axios.post as jest.Mock).mockResolvedValue({data: {id: 81}});
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

const click = async (element: HTMLElement) => act(async () => element.click());
const opponent = () => container.querySelector<HTMLInputElement>('input[name="opponent"]')!;

it.each([
  ['backgammon', Backgammon, 'backgammon/matches'],
  ['battleship', ShoalSurvey, 'battleship/matches'],
  ['checkers', Checkers, 'checkers/matches'],
  ['chess', Chess, 'chess/matches'],
  ['connect_five', ConnectFive, 'connect-five/challenges'],
  ['dots_and_boxes', DotsAndBoxes, 'dots-and-boxes/matches'],
  ['hex', Hex, 'hex/matches'],
  ['mancala', Mancala, 'mancala/matches'],
  ['reversi', Reversi, 'reversi/matches'],
] as const)('opens %s from the card and only sends the reviewed terms on submit', async (game, Lobby, endpoint) => {
  await act(async () =>
    root.render(
      <MemoryRouter future={routerFlags}>
        <Routes>
          <Route element={<BoardGames games={[{...record, game}]} opponent={member} />} path="/" />
          <Route element={<Lobby />} path="/:game/home" />
          <Route element={<span>Sent</span>} path="/:game/:kind/:id" />
        </Routes>
      </MemoryRouter>,
    ),
  );
  await click(container.querySelector('a[aria-label^="Challenge Ada"]')!);
  expect(getUser).not.toHaveBeenCalled();
  expect(opponent()).toHaveValue('Ada');
  expect(opponent()).toHaveAccessibleName('Opponent');
  expect(opponent().closest('section')).toHaveFocus();
  expect(document.activeElement).toHaveAccessibleName(/challenge/i);
  const form = opponent().form!;
  expect(form).not.toHaveTextContent('Invite a friend');
  const send = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  expect(send).toBeEnabled();
  expect(send).toHaveTextContent(/send challenge/i);
  const stake = form.querySelector<HTMLInputElement>('input[type="number"]')!;
  expect(Number(stake.value)).toBe(0);
  await click(form.querySelector('[type="radio"][value="300"]')!);
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(stake, '12');
    stake.dispatchEvent(new Event('input', {bubbles: true}));
  });
  expect(axios.post).not.toHaveBeenCalled();
  await click(send);
  expect(axios.post).toHaveBeenCalledTimes(1);
  expect(axios.post).toHaveBeenCalledWith(
    expect.stringContaining(`/api/${endpoint}`),
    expect.objectContaining({
      ...(game === 'connect_five' ? {max_spend_amount: 0} : {mode: 'human'}),
      opponent_id: 7,
      stake_amount: 12,
      time_limit_seconds: 300,
    }),
    expect.anything(),
  );
  expect(container).toHaveTextContent('Sent');
});

const openLink = async (search: string) =>
  act(async () =>
    root.render(
      <MemoryRouter future={routerFlags} initialEntries={[`/checkers/home?${search}`]}>
        <Checkers />
      </MemoryRouter>,
    ),
  );

it('resolves an uncached ID and never sends a cleared selection', async () => {
  jest.mocked(getUser).mockResolvedValue({...member, id: 42});
  await openLink('opponent=42');
  expect(getUser).toHaveBeenCalledWith(42);
  expect(opponent()).toHaveValue('Ada');
  await click(container.querySelector('button[aria-label="Clear selection"]')!);
  await click(opponent().form!.querySelector('button[type="submit"]')!);
  expect(opponent()).toHaveAccessibleName('Find a member');
  expect(opponent()).toHaveValue('');
  expect(axios.post).not.toHaveBeenCalled();
});

it('does not let a previous lookup overwrite the next challenge', async () => {
  let resolve!: (user: UserReadSerializer) => void;
  jest.mocked(getUser).mockReturnValueOnce(
    new Promise((done) => {
      resolve = done;
    }),
  );
  await act(async () =>
    root.render(
      <MemoryRouter future={routerFlags} initialEntries={['/checkers/home?opponent=42']}>
        <Link to="/checkers/home?opponent=7">Choose Ada</Link>
        <Checkers />
      </MemoryRouter>,
    ),
  );
  expect(container.querySelector('[role="status"]')).toHaveTextContent('Loading opponent');
  await click(container.querySelector('a')!);
  await act(async () => resolve({...member, id: 42, username: 'Bob'}));
  expect(opponent()).toHaveValue('Ada');
  expect(axios.post).not.toHaveBeenCalled();
});

it('leaves the picker available if a member cannot be loaded', async () => {
  jest.mocked(getUser).mockRejectedValue(new Error('Missing'));
  await openLink('opponent=42');
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('Could not load this member');
  expect(opponent()).toHaveValue('');
  expect(axios.post).not.toHaveBeenCalled();
});

it.each(['', 'opponent=11', 'opponent=7abc', 'opponent=7&opponent=8', 'opponent=9007199254740993'])(
  'ignores an empty, self or malformed target (%s)',
  async (search) => {
    await openLink(search);
    expect(getUser).not.toHaveBeenCalled();
    expect(opponent()).toHaveValue('');
    expect(axios.post).not.toHaveBeenCalled();
  },
);

it('keeps signed-out visitors on the normal guest path', async () => {
  jest.mocked(useIsAuthenticated).mockReturnValue(false);
  await openLink('opponent=7');
  expect(getUser).not.toHaveBeenCalled();
  expect(opponent()).toBeNull();
  expect(container).toHaveTextContent('Sign in');
  expect(axios.post).not.toHaveBeenCalled();
});
