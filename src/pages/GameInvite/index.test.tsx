import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';
import axios from 'axios';

import GameInvite from 'components/GameInvite';

import GameInvitePage from './index';

let mockAuthenticated = true;
jest.mock('axios', () => ({get: jest.fn(), isAxiosError: () => true, post: jest.fn()}));
jest.mock('hooks', () => ({useIsAuthenticated: () => mockAuthenticated}));
jest.mock('react-redux', () => ({useSelector: () => ({id: 1})}));
jest.mock('selectors/state', () => ({getSelf: jest.fn()}));
jest.mock('store', () => ({
  store: {getState: () => ({authentication: {accessToken: mockAuthenticated ? 'member' : null}})},
}));
jest.mock('utils/gameAnalytics', () => ({captureGameSignupClick: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let modal: HTMLDivElement;
let root: Root;

const token = 'faa6deb9-0f7b-4aa7-9f14-979a64ef23c4';
const path = `/games/invite/${token}`;
const api = `${process.env.REACT_APP_API_URL}/api/games/invites`;
const invite = {
  expires_at: new Date(Date.now() + 900000).toISOString(),
  game: 'chess',
  host: {avatar: null, id: 9, username: 'ada'},
  is_host: false,
  match_id: null,
  rated: true,
  status: 'pending',
  time_limit_seconds: 900,
  token,
};
const hostInvite = {...invite, is_host: true};

const Destination = () => {
  const location = useLocation();
  return <span>{location.pathname + location.search}</span>;
};

const render = async (start = path) => {
  await act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[start]}>
        <Routes>
          <Route element={<GameInvite game="hex" />} path="/games" />
          <Route element={<GameInvitePage />} path="/games/invite/:token" />
          <Route element={<Destination />} path="*" />
        </Routes>
      </MemoryRouter>,
    );
  });
};

const click = async (text: string) => {
  await act(async () => {
    Array.from(document.querySelectorAll('button'))
      .find((button) => button.textContent === text)!
      .click();
  });
};

beforeEach(() => {
  container = document.createElement('div');
  modal = document.createElement('div');
  modal.id = 'modal-root';
  document.body.append(container, modal);
  root = createRoot(container);
  mockAuthenticated = true;
  jest.mocked(axios.get).mockResolvedValue({data: invite});
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  modal.remove();
  jest.restoreAllMocks();
  jest.clearAllMocks();
  jest.useRealTimers();
});

it('offers all board games and opens the private invite page only after explicit creation', async () => {
  const {location} = window;
  const assign = jest.fn();
  jest.spyOn(window, 'location', 'get').mockReturnValue({...location, assign});
  jest.mocked(axios.post).mockResolvedValueOnce({data: hostInvite});
  await render('/games');
  await click('Invite a friend');
  expect(modal.querySelectorAll('input[type="radio"]')).toHaveLength(9);
  expect(modal.querySelector('input[value="hex"]')).toBeChecked();
  act(() => modal.querySelector<HTMLInputElement>('input[value="chess"]')!.click());
  expect(modal).toHaveTextContent('Chess · Free · 15 min each · Rated');
  expect(axios.post).not.toHaveBeenCalled();
  await click('Create invite link');
  expect(axios.post).toHaveBeenCalledWith(
    api,
    {game: 'chess'},
    expect.objectContaining({headers: {Authorization: 'Bearer member'}}),
  );
  expect(assign).toHaveBeenCalledWith(path);
});

it('does not create a link for a signed-out visitor', async () => {
  mockAuthenticated = false;
  await render('/games');
  await click('Invite a friend');
  expect(modal).toHaveTextContent('Sign In');
  expect(modal).not.toHaveTextContent('Create invite link');
  expect(axios.post).not.toHaveBeenCalled();
});

it('shows a server error and lets the host retry without changing their game choice', async () => {
  jest.mocked(axios.post).mockRejectedValueOnce({response: {data: {detail: {message: 'Too many open links.'}}}});
  await render('/games');
  await click('Invite a friend');
  await click('Create invite link');
  expect(modal).toHaveTextContent('Too many open links.');
  expect(modal.querySelector('input[value="hex"]')).toBeChecked();
  expect(modal.querySelector('button[data-ph-capture-attribute-click_target="create_game_invite"]')).toBeEnabled();
});

it('lets the host copy the single-use link and cancel it', async () => {
  const writeText = jest.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {configurable: true, value: {writeText}});
  jest.mocked(axios.get).mockResolvedValueOnce({data: hostInvite});
  await render();
  expect(container).toHaveTextContent('Waiting for a friend');
  expect(container).not.toHaveTextContent('Accept and play');
  expect(container).not.toHaveTextContent('Share to thenewboston feed');
  await click('Copy link');
  expect(writeText).toHaveBeenCalledWith(window.location.origin + path);
  jest.mocked(axios.post).mockResolvedValueOnce({data: {...hostInvite, status: 'cancelled'}});
  await click('Cancel invitation');
  expect(axios.post).toHaveBeenLastCalledWith(`${api}/${token}/cancel`, {}, expect.anything());
  expect(container).toHaveTextContent('This invitation was cancelled');
  expect(container).not.toHaveTextContent('Copy link');
});

it('follows an accepting friend to the board without creating or accepting anything from the host page', async () => {
  jest.useFakeTimers();
  jest
    .mocked(axios.get)
    .mockResolvedValueOnce({data: hostInvite})
    .mockResolvedValueOnce({data: {...hostInvite, match_id: 88, status: 'accepted'}});
  await render();
  expect(axios.get).toHaveBeenCalledTimes(1);
  await act(async () => {
    jest.advanceTimersByTime(5000);
  });
  expect(container).toHaveTextContent('/chess/matches/88');
  expect(axios.post).not.toHaveBeenCalled();
});

it.each([
  ['Sign In', 'sign-in'],
  ['Create Account', 'create-account'],
])('shows a public preview and returns from %s to the invitation', async (button, destination) => {
  mockAuthenticated = false;
  await render();
  expect(axios.get).toHaveBeenCalledWith(`${api}/${token}`, expect.objectContaining({headers: {}}));
  expect(container).toHaveTextContent('ada invited you to play');
  expect(container).not.toHaveTextContent('Accept and play');
  await click(button);
  expect(container).toHaveTextContent(`/${destination}?next=${encodeURIComponent(path)}`);
  expect(axios.post).not.toHaveBeenCalled();
});

it('waits for explicit acceptance and opens the correct public game slug', async () => {
  const shoal = {...invite, game: 'battleship', rated: false};
  jest.mocked(axios.get).mockResolvedValueOnce({data: shoal});
  jest.mocked(axios.post).mockResolvedValueOnce({data: {...shoal, match_id: 4, status: 'accepted'}});
  await render();
  expect(container).toHaveTextContent('Shoal Survey');
  expect(axios.post).not.toHaveBeenCalled();
  await click('Accept and play');
  expect(axios.post).toHaveBeenCalledWith(`${api}/${token}/accept`, {}, expect.anything());
  expect(container).toHaveTextContent('/shoal-survey/matches/4');
});

it('refreshes a link claimed in another tab without revealing the match to a third party', async () => {
  await render();
  jest.mocked(axios.post).mockRejectedValueOnce({response: {status: 409}});
  jest.mocked(axios.get).mockResolvedValueOnce({data: {...invite, status: 'accepted'}});
  await click('Accept and play');
  expect(container).toHaveTextContent('Someone already accepted this invitation');
  expect(container).not.toHaveTextContent('Accept and play');
  expect(container).not.toHaveTextContent('/matches/');
});

it('shows an expired link without an action', async () => {
  jest.mocked(axios.get).mockResolvedValueOnce({data: {...invite, status: 'expired'}});
  await render();
  expect(container).toHaveTextContent('This invitation has expired');
  expect(container).not.toHaveTextContent('Accept and play');
});

it('ignores a malformed path before making any requests', async () => {
  await render('/games/invite/not-an-invitation');
  expect(container).toHaveTextContent('Ask your friend for a new link');
  expect(axios.get).not.toHaveBeenCalled();
});
