import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes} from 'react-router-dom';

import {displayErrorToast} from 'utils/toasts';

import Profile from './index';

jest.mock('dispatchers/invitationLimits', () => ({getInvitationLimit: (id: number) => `invitationLimit ${id}`}));
jest.mock('dispatchers/invitations', () => ({getInvitations: () => 'invitations'}));
jest.mock('dispatchers/users', () => ({getUser: (id: number) => `user ${id}`}));
jest.mock('dispatchers/userStats', () => ({getUserStats: (id: number) => `stats ${id}`}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
jest.mock('./Coins', () => () => null);
jest.mock('./Follower', () => () => null);
jest.mock('./Games', () => () => null);
jest.mock('./Invitations', () => () => null);
jest.mock('./Photos', () => () => null);
jest.mock('./Posts', () => () => null);
jest.mock('./Layout', () => ({onRetry, status}: {onRetry(): void; status: string}) => (
  <button onClick={onRetry} type="button">
    {status}
  </button>
));
// What each request of the page comes back with. A request that is not listed succeeds
let mockOutcomes: Record<string, () => Promise<unknown>> = {};
const mockDispatch = jest.fn();
let mockSelfId: number | null = null;
jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) => selector({self: {id: mockSelfId}}),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const fail = (status?: number) => () => Promise.reject(status ? {response: {status}} : new Error('offline'));
const render = async (address = '/profile/5') => {
  await act(async () =>
    root.render(
      <MemoryRouter initialEntries={[address]}>
        <Routes>
          <Route element={<Profile />} path="/profile/:id/*" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};
const requests = () => mockDispatch.mock.calls.map(([request]) => request);
const status = () => container.querySelector('button')!.textContent;

beforeEach(() => {
  mockDispatch.mockImplementation((request: string) => (mockOutcomes[request] ?? (() => Promise.resolve()))());
  mockOutcomes = {};
  mockSelfId = null;
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('reads the member and their figures', async () => {
  await render();

  expect(requests()).toEqual(['user 5', 'stats 5']);
  expect(status()).toBe('ready');
  expect(displayErrorToast).not.toHaveBeenCalled();
});

it('reads the invitations of the member on their own profile', async () => {
  mockSelfId = 5;
  await render();

  expect(requests()).toEqual(['user 5', 'stats 5', 'invitationLimit 5', 'invitations']);
});

it('is loading until the member has arrived', async () => {
  let finishRequest = () => {};
  mockOutcomes = {
    'user 5': () =>
      new Promise<void>((resolve) => {
        finishRequest = resolve;
      }),
  };
  await render();

  expect(status()).toBe('loading');

  await act(async () => finishRequest());

  expect(status()).toBe('ready');
});

it('says that a member who does not exist is not found, without an error message', async () => {
  mockOutcomes = {'stats 5': fail(404), 'user 5': fail(404)};
  await render();

  expect(status()).toBe('notFound');
  expect(displayErrorToast).not.toHaveBeenCalled();
});

it.each(['/profile/abc', '/profile/0', '/profile/5x', '/profile/-5'])(
  'finds no member at %s and asks for none',
  async (address) => {
    await render(address);

    expect(status()).toBe('notFound');
    expect(requests()).toEqual([]);
  },
);

it('says that the member could not be read when the request fails', async () => {
  mockOutcomes = {'user 5': fail(500)};
  await render();

  expect(status()).toBe('failed');
  expect(displayErrorToast).toHaveBeenCalledWith('Error fetching profile data');
});

it('reads the member again on request', async () => {
  mockOutcomes = {'user 5': fail()};
  await render();

  expect(status()).toBe('failed');

  mockOutcomes = {};
  await act(async () => {
    container.querySelector('button')!.dispatchEvent(new MouseEvent('click', {bubbles: true}));
  });

  expect(requests()).toEqual(['user 5', 'stats 5', 'user 5', 'stats 5']);
  expect(status()).toBe('ready');
});

it('shows the member and reports it when only their figures fail', async () => {
  mockOutcomes = {'stats 5': fail(500)};
  await render();

  expect(status()).toBe('ready');
  expect(displayErrorToast).toHaveBeenCalledWith('Error fetching profile data');
});

it('leaves an expired session to the session handler', async () => {
  mockOutcomes = {'stats 5': fail(401), 'user 5': fail(401)};
  await render();

  expect(status()).toBe('failed');
  expect(displayErrorToast).not.toHaveBeenCalled();
});
