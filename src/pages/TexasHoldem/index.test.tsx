import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useSelector} from 'react-redux';
import {MemoryRouter, Route, Routes} from 'react-router-dom';
import axios from 'axios';

import {searchProfiles} from 'api/userSearch';
import {useIsAuthenticated} from 'hooks';
import {gameHeaders} from 'utils/guestGames';

import TexasHoldem from './index';
import {Room} from './types';

jest.mock('axios', () => ({get: jest.fn(), isAxiosError: () => true, post: jest.fn()}));
jest.mock('api/userSearch', () => ({searchProfiles: jest.fn()}));
jest.mock('components/AuthButtons', () => () => <div>Sign In</div>);
jest.mock('hooks', () => ({useIsAuthenticated: jest.fn()}));
jest.mock('react-redux', () => ({useSelector: jest.fn()}));
jest.mock('utils/gameplayAnalytics', () => ({captureGameplayEvent: jest.fn(), getGameplayFailureReason: jest.fn()}));
jest.mock('utils/guestGames', () => ({gameHeaders: jest.fn(), hasGuestGameSession: () => false}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const host = {id: 3, username: 'Hunter'};
const friend = {id: 5, username: 'Riley'};
const room: Room = {
  available: 5,
  can_deal: false,
  count: 1,
  deadline: null,
  hand: null,
  hand_number: 0,
  host,
  id: '735629d0-1770-4595-9359-4fee2261f14c',
  invitations: [],
  invited: false,
  is_host: true,
  mode: 'private',
  players: [{...host, left: false}],
  restart: false,
  status: 'waiting',
  version: 1,
  viewer: 0,
  your_turn: false,
};
const tablePath = `/texas-holdem/table/${room.id}`;
const actions = expect.stringContaining(`/texas-holdem/tables/${room.id}/actions`);
const lobby = {mine: [], open: []};
const requestId = 'd234e72f-8854-409d-8b08-d22222222222';
let container: HTMLDivElement;
let root: Root;
const get = axios.get as jest.Mock;
const post = axios.post as jest.Mock;

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((item) => item.textContent === text)!;
const named = (label: string) => container.querySelector<HTMLElement>(`[aria-label="${label}"]`)!;
const click = async (text: string) =>
  act(async () => {
    (button(text) ?? named(text)).click();
  });
const render = async (path = '/texas-holdem/home') => {
  await act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
        <Routes>
          <Route element={<TexasHoldem />} path="/texas-holdem/home" />
          <Route element={<TexasHoldem />} path="/texas-holdem/table/:id" />
        </Routes>
      </MemoryRouter>,
    );
  });
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  window.localStorage.clear();
  Object.defineProperty(globalThis, 'crypto', {configurable: true, value: {randomUUID: jest.fn(() => requestId)}});
  (useIsAuthenticated as jest.Mock).mockReturnValue(true);
  (useSelector as unknown as jest.Mock).mockReturnValue(host);
  (gameHeaders as jest.Mock).mockResolvedValue({headers: {}});
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('lets guests pick a computer table and reuse the creation ID after a network failure', async () => {
  (useIsAuthenticated as jest.Mock).mockReturnValue(false);
  post.mockRejectedValueOnce(new Error()).mockResolvedValue({data: room});
  get.mockResolvedValue({data: {...room, mode: 'computer'}});
  await render();
  expect(get).not.toHaveBeenCalled();
  expect(button('Create private table')).toBeUndefined();
  expect(container.querySelector<HTMLInputElement>('input[type="radio"][value="1"]')).toBeChecked();
  act(() => container.querySelector<HTMLInputElement>('input[type="radio"][value="5"]')!.click());
  await click('Play now');
  expect(container.querySelector('[role="alert"]')).toBeInTheDocument();
  // The message goes away by itself, so nothing has to be dismissed before trying again
  await act(async () => {
    jest.advanceTimersByTime(7000);
  });
  expect(container.querySelector('[role="alert"]')).toBeNull();
  await click('Play now');
  expect(gameHeaders).toHaveBeenCalledWith(true);
  expect(post.mock.calls[0][1]).toEqual({mode: 'computer', opponents: 5, request_id: requestId});
  expect(post.mock.calls[1][1]).toEqual(post.mock.calls[0][1]);
  expect(container).toHaveTextContent('Computer game');
  await act(async () => {
    jest.advanceTimersByTime(15000);
  });
  expect(get).toHaveBeenCalledTimes(1);
});

it('creates a private table, searches for a member and reserves their seat without inviting the host', async () => {
  get.mockResolvedValueOnce({data: lobby}).mockResolvedValue({data: room});
  post.mockResolvedValueOnce({data: room}).mockResolvedValue({data: {...room, invitations: [friend], version: 2}});
  (searchProfiles as jest.Mock).mockResolvedValue([host, friend]);
  await render();
  await click('Create private table');
  expect(post.mock.calls[0][1].mode).toBe('private');
  expect(button('Deal first hand')).toBeDisabled();
  const input = container.querySelector('input[type="search"]')!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'Riley');
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
  await act(async () => {
    jest.advanceTimersByTime(310);
  });
  expect(container.querySelector('[aria-label="Invite Hunter"]')).toBeNull();
  await click('Invite Riley');
  expect(post).toHaveBeenLastCalledWith(
    actions,
    {action: 'invite', expected_version: 1, user_id: 5},
    expect.anything(),
  );
  expect(container.querySelector('[aria-label="Cancel invitation to Riley"]')).toBeInTheDocument();
});

it('takes the host from an empty seat to the member search', async () => {
  get.mockResolvedValue({data: room});
  await render(tablePath);
  const input = container.querySelector<HTMLInputElement>('input[type="search"]')!;
  input.scrollIntoView = jest.fn();
  expect(container.querySelectorAll('[aria-label="Invite a player to this seat"]')).toHaveLength(5);
  await click('Invite a player to this seat');
  expect(input).toHaveFocus();
  expect(post).not.toHaveBeenCalled();
});

it('allows an invited player to join and refreshes the other players without exposing host controls', async () => {
  const invited = {...room, invited: true, is_host: false, players: [], viewer: null};
  const seated = {
    ...invited,
    invited: false,
    viewer: 1,
    count: 2,
    players: [...room.players, {...friend, left: false}],
    version: 2,
  };
  get.mockResolvedValueOnce({data: invited}).mockResolvedValue({
    data: {...seated, players: [...seated.players, {id: 7, username: 'Pat', left: false}], count: 3, version: 3},
  });
  post.mockResolvedValue({data: seated});
  await render(tablePath);
  expect(container).toHaveTextContent('Hunter invited you');
  await click('Join table');
  expect(post).toHaveBeenCalledWith(actions, {action: 'join', expected_version: 1}, expect.anything());
  expect(container).toHaveTextContent('Waiting for Hunter');
  expect(button('Deal first hand')).toBeUndefined();
  expect(container.querySelector('input[type="search"]')).toBeNull();
  await act(async () => {
    jest.advanceTimersByTime(2001);
  });
  expect(container).toHaveTextContent('Pat');
});

it('refreshes an outdated table without replaying the action, and confirms leaving', async () => {
  const ready = {...room, can_deal: true, count: 2, version: 2};
  get.mockResolvedValueOnce({data: ready}).mockResolvedValueOnce({data: room}).mockResolvedValue({data: lobby});
  post.mockRejectedValueOnce({response: {status: 409}}).mockResolvedValueOnce({status: 204});
  await render(tablePath);
  await click('Deal first hand');
  expect(container).toHaveTextContent('Check the updated table');
  expect(button('Deal first hand')).toBeDisabled();
  await click('Leave table');
  expect(post).toHaveBeenCalledTimes(1);
  await click('Confirm leave');
  expect(post).toHaveBeenLastCalledWith(actions, {action: 'leave', expected_version: 1}, expect.anything());
  expect(button('Play now')).toBeInTheDocument();
});

it('separates invitations and open tables and prevents joining during a live hand', async () => {
  get
    .mockResolvedValueOnce({data: {mine: [{...room, invited: true}], open: [{...room, id: 'other', mode: 'public'}]}})
    .mockResolvedValue({data: {...room, viewer: null, is_host: false, invited: true, status: 'playing'}});
  await render();
  expect(container.querySelector(`a[href="${tablePath}"]`)).toHaveTextContent('Respond');
  expect(container.querySelector('a[href="/texas-holdem/table/other"]')).toHaveTextContent('View');
  await act(async () => {
    container.querySelector<HTMLAnchorElement>(`a[href="${tablePath}"]`)!.click();
  });
  expect(button('Join table')).toBeDisabled();
  expect(button('Decline')).toBeEnabled();
});

it('remembers how many computer players the member last chose', async () => {
  get.mockResolvedValue({data: lobby});
  await render();
  act(() => container.querySelector<HTMLInputElement>('input[type="radio"][value="3"]')!.click());
  act(() => root.unmount());
  root = createRoot(container);
  await render();
  expect(container.querySelector<HTMLInputElement>('input[type="radio"][value="3"]')).toBeChecked();
});

it('shows whose turn it is, the hand and the member’s chips on each of their tables', async () => {
  const mine = {...room, count: 3, hand_number: 4, stack: 1250, status: 'playing', your_turn: true};
  get.mockResolvedValue({data: {mine: [mine], open: []}});
  await render();
  const listing = container.querySelector(`a[href="${tablePath}"]`);
  expect(listing).toHaveTextContent('Hunter’s private table');
  expect(listing).toHaveTextContent('3 players · Hand in play');
  expect(listing).toHaveTextContent('Your turn');
  expect(listing).toHaveTextContent('Hand 4');
  expect(listing).toHaveTextContent(/1.250 chips/);
  expect(listing!.querySelectorAll('[data-taken]')).toHaveLength(3);
  expect(container).toHaveTextContent('There are no open seats right now.');
});

it('keeps the pace and sound choices and lists the poker hands on request', async () => {
  const modals = document.createElement('div');
  modals.id = 'modal-root';
  document.body.appendChild(modals);
  get.mockResolvedValue({data: room});
  await render(tablePath);
  expect(named('Fast play')).toHaveAttribute('aria-pressed', 'false');
  await click('Fast play');
  expect(named('Fast play')).toHaveAttribute('aria-pressed', 'true');
  expect(window.localStorage.getItem('thenewboston.texasHoldem.fastPlay')).toBe('true');
  await click('Game sound');
  expect(named('Game sound')).toHaveAttribute('aria-pressed', 'true');
  await act(async () => {
    container.querySelector<HTMLElement>('[title="Poker hands, strongest first"]')!.click();
  });
  expect(modals.querySelector('[role="dialog"]')).toHaveTextContent('Royal flush');
  expect(modals.querySelectorAll('li')).toHaveLength(10);
  act(() => root.unmount());
  root = createRoot(container);
  modals.remove();
});

it('backs out of leaving without touching the table', async () => {
  get.mockResolvedValue({data: room});
  await render(tablePath);
  await click('Leave table');
  expect(container).toHaveTextContent('Leave and give up your seat and chips?');
  await click('Stay');
  expect(button('Confirm leave')).toBeUndefined();
  expect(post).not.toHaveBeenCalled();
});
