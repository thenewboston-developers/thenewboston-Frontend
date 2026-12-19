import {act, ReactNode} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Provider} from 'react-redux';
import {MemoryRouter, NavigateFunction, useNavigate} from 'react-router-dom';
import {configureStore} from '@reduxjs/toolkit';

import {getRoom, getRooms, joinRoom} from 'api/rooms';
import {useIsAuthenticated, useWindowSize} from 'hooks';
import directMessages from 'store/directMessages';
import {Room} from 'types/rooms';
import {announceRoomChange} from 'utils/rooms';

import Messages from './index';

jest.mock('api/rooms', () => ({getRoom: jest.fn(), getRooms: jest.fn(), joinRoom: jest.fn()}));
jest.mock('api/userSearch', () => ({}));
jest.mock(
  'components/RequireAuthentication',
  () =>
    ({children}: {children: ReactNode}) =>
      children,
);
jest.mock('dispatchers/directMessages', () => ({getConversations: () => () => Promise.resolve()}));
jest.mock('hooks', () => ({useIsAuthenticated: jest.fn(), useWindowSize: jest.fn()}));
jest.mock('pages/Feed', () => () => <main>#general</main>);
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
jest.mock('./Saved', () => () => <main>My bookmarks</main>);
jest.mock('./Thread', () => ({userId}: {userId: number}) => <main>Personal thread {userId}</main>);
jest.mock('./RoomThread', () => ({room, onJoin, revision}: {room: Room; onJoin(): void; revision: number}) => (
  <main>
    {room.kind} {room.name} revision {revision}
    {!room.is_member && (
      <button onClick={onJoin} type="button">
        Join
      </button>
    )}
  </main>
));
jest.mock('./RoomDialog', () => ({mode, onSelect}: {mode: string; onSelect(room: Room): void}) => (
  <button onClick={() => onSelect(mockChannel)} type="button">
    {mode}
  </button>
));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const group: Room = {has_unread: true, id: 2, is_member: true, kind: 'group', member_count: 3, name: 'Team', owner: 1};
const mockChannel: Room = {...group, has_unread: false, id: 3, is_member: false, kind: 'channel', name: 'help'};

let container: HTMLDivElement;
let navigate: NavigateFunction;
let root: Root;

const Page = () => {
  navigate = useNavigate();
  return <Messages />;
};

const mount = async (path = '/') => {
  const store = configureStore({reducer: {directMessages, self: () => ({id: 1})}});
  await act(async () =>
    root.render(
      <Provider store={store}>
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
          <Page />
        </MemoryRouter>
      </Provider>,
    ),
  );
};

const click = async (selector: string) => act(async () => container.querySelector<HTMLElement>(selector)!.click());
const main = () => container.querySelector('main');
const tick = async () =>
  act(async () => {
    jest.advanceTimersByTime(400);
  });

beforeEach(() => {
  jest.useFakeTimers();
  jest.resetAllMocks();
  jest.mocked(useIsAuthenticated).mockReturnValue(true);
  jest.mocked(useWindowSize).mockReturnValue({height: 800, width: 1280});
  jest.mocked(getRooms).mockResolvedValue([group]);
  jest.mocked(getRoom).mockImplementation(async (id) => (id === group.id ? group : mockChannel));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.useRealTimers();
});

it('shows guests #general without loading member conversations', async () => {
  jest.mocked(useIsAuthenticated).mockReturnValue(false);
  await mount();
  expect(main()).toHaveTextContent('#general');
  expect(getRooms).not.toHaveBeenCalled();
  expect(container.querySelector('a[href="/messages/1"]')).toBeNull();
});

it('moves between #general, private notes, another DM and a group without confusing their ids', async () => {
  await mount();
  expect(main()).toHaveTextContent('#general');
  expect(container.querySelector('[aria-current="page"]')).toHaveTextContent('general');
  expect(container.querySelector('a[href="/messages/rooms/2"] [aria-label="Unread"]')).not.toBeNull();
  await click('a[href="/messages/saved"]');
  expect(main()).toHaveTextContent('My bookmarks');
  expect(main()!.closest('[data-private]')).not.toBeNull();
  expect(container.querySelector('[aria-current="page"]')).toHaveTextContent('Saved');
  await click('a[href="/messages/1"]');
  expect(main()).toHaveTextContent('Personal thread 1');
  expect(main()!.closest('[data-private]')).not.toBeNull();
  await act(async () => navigate('/messages/2'));
  expect(main()).toHaveTextContent('Personal thread 2');
  await click('a[href="/messages/rooms/2"]');
  expect(main()).toHaveTextContent('group Team');
  expect(main()!.closest('[data-private]')).not.toBeNull();
  await click('a[href="/"]');
  expect(main()).toHaveTextContent('#general');
  expect(main()!.closest('[data-private]')).toBeNull();
});

it('opens the list on phones and lets members preview and join a channel from the directory', async () => {
  jest.mocked(useWindowSize).mockReturnValue({height: 800, width: 375});
  await mount('/messages');
  expect(main()).toBeNull();
  await click('header button');
  expect(container).toHaveTextContent('browse');
  const directory = Array.from(container.querySelectorAll('button')).find((button) => button.textContent === 'browse');
  await act(async () => directory!.click());
  expect(main()).toHaveTextContent('channel help');
  const joined = {...mockChannel, is_member: true};
  jest.mocked(joinRoom).mockResolvedValue(joined);
  jest.mocked(getRooms).mockResolvedValue([joined, group]);
  await click('main button');
  expect(joinRoom).toHaveBeenCalledWith(3);
  expect(main()).not.toHaveTextContent('Join');
  expect(container.querySelector('[aria-current="page"]')).toHaveTextContent('help');
});

it('coalesces updates, ignores other channels and removes a revoked group even when left open', async () => {
  await mount('/messages/rooms/2');
  announceRoomChange({change: 'message', kind: 'channel', room_id: 99});
  await tick();
  expect(getRooms).toHaveBeenCalledTimes(1);
  announceRoomChange({change: 'message', kind: 'group', room_id: 2});
  announceRoomChange({change: 'message', kind: 'group', room_id: 2});
  await tick();
  expect(main()).toHaveTextContent('revision 1');
  expect(getRooms).toHaveBeenCalledTimes(2);
  jest.mocked(getRoom).mockRejectedValue({response: {status: 404}});
  jest.mocked(getRooms).mockResolvedValue([]);
  announceRoomChange({change: 'membership', kind: 'group', room_id: 2});
  await tick();
  expect(container).not.toHaveTextContent('Team');
  expect(container).toHaveTextContent('no longer available');
});

it('finishes a slow list request then fetches missed changes even across navigation', async () => {
  let resolveList!: (rooms: Room[]) => void;
  jest.mocked(getRooms).mockReturnValueOnce(
    new Promise((resolve) => {
      resolveList = resolve;
    }),
  );
  await mount();
  announceRoomChange({change: 'membership', kind: 'group', room_id: 2});
  await act(async () => navigate('/messages/1'));
  await tick();
  expect(getRooms).toHaveBeenCalledTimes(1);
  await act(async () => resolveList([]));
  expect(getRooms).toHaveBeenCalledTimes(2);
  expect(container).toHaveTextContent('Team');
});
