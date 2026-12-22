import {act, Profiler} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Provider} from 'react-redux';
import {MemoryRouter, NavigateFunction, Route, Routes, useNavigate} from 'react-router-dom';
import {combineReducers, configureStore, UnknownAction} from '@reduxjs/toolkit';

import {getChannels, getRoom, getRooms, joinRoom} from 'api/rooms';
import {getConversations} from 'dispatchers/directMessages';
import {useWindowSize} from 'hooks';
import {LOGOUT_USER, logoutUser} from 'store/actions';
import authentication, {setAuthentication} from 'store/authentication';
import directMessages from 'store/directMessages';
import roomLists from 'store/roomLists';
import self, {setSelf} from 'store/self';
import {Room} from 'types/rooms';
import {announceRoomChange} from 'utils/rooms';

import Messages from './index';
import type {RoomDialogProps} from './RoomDialog';
import type {RoomThreadProps} from './RoomThread';

jest.mock('api/rooms', () => ({getChannels: jest.fn(), getRoom: jest.fn(), getRooms: jest.fn(), joinRoom: jest.fn()}));
jest.mock('api/userSearch', () => ({}));
jest.mock('dispatchers/directMessages', () => ({getConversations: jest.fn()}));
jest.mock('hooks', () => ({
  useIsAuthenticated: jest.requireActual('hooks/useIsAuthenticated').default,
  useWindowSize: jest.fn(),
}));
jest.mock('pages/Feed', () => () => <main>#general</main>);
jest.mock('store', () => ({}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
jest.mock('./Saved', () => () => <main>My bookmarks</main>);
jest.mock('./Thread', () => ({userId}: {userId: number}) => <main>Personal thread {userId}</main>);
jest.mock('./RoomThread', () => ({compact, isJoining, onDetails, onJoin, onLeave, revision, room}: RoomThreadProps) => (
  <main data-layout={compact ? 'compact' : 'wide'}>
    {room.kind} {room.name} revision {revision} {room.description}
    {room.is_member && (
      <button onClick={onDetails} type="button">
        Details
      </button>
    )}
    {room.is_member && room.kind === 'channel' && (
      <button aria-label="Leave channel" onClick={onLeave} type="button">
        Leave
      </button>
    )}
    {!room.is_member && onJoin && (
      <button disabled={isJoining} onClick={onJoin} type="button">
        {isJoining ? 'Joining…' : 'Join'}
      </button>
    )}
  </main>
));
jest.mock('./RoomDialog', () => ({mode, onChanged, onLeave, onSelect, room}: RoomDialogProps) => (
  <button
    data-dialog={mode}
    onClick={() => {
      if (mode === 'leave') onLeave();
      else if (room) onChanged({...room, avatar: '/saved.jpg', description: 'Updated topic'});
      else onSelect(mode === 'channel' ? {...mockChannel, is_member: true} : mockChannel);
    }}
    type="button"
  >
    {mode}
  </button>
));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const group: Room = {has_unread: true, id: 2, is_member: true, kind: 'group', member_count: 3, name: 'Team', owner: 1};
const mockChannel: Room = {...group, has_unread: false, id: 3, is_member: false, kind: 'channel', name: 'help'};

const joinedChannel = {...mockChannel, is_member: true};
const artChannel = {...joinedChannel, id: 4, name: 'art'};
const reducer = combineReducers({authentication, directMessages, roomLists, self});
const makeStore = () =>
  configureStore({
    reducer: (state: ReturnType<typeof reducer> | undefined, action: UnknownAction) =>
      reducer(action.type === LOGOUT_USER ? undefined : state, action),
  });

let container: HTMLDivElement;
let navigate: NavigateFunction;
let root: Root;
let store: ReturnType<typeof makeStore>;

const signIn = (id: number) => {
  store.dispatch(setAuthentication({accessToken: String(id), refreshToken: null}));
  store.dispatch(setSelf({...store.getState().self, id}));
};

const shortcuts = () =>
  Array.from(container.querySelectorAll('[role="navigation"] a[href^="/messages/rooms/"]'), (a) => a.textContent);
const visits: (string | null)[][] = [];
const recordList = () => {
  if (container.querySelector('[role="navigation"] a[href="/"]')) visits.push(shortcuts());
};

const defer = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return {promise, resolve};
};

const Page = () => {
  navigate = useNavigate();
  return (
    <Routes>
      <Route element={<main>Sign in</main>} path="/sign-in" />
      <Route element={<main>Games</main>} path="/games" />
      <Route
        element={
          <Profiler id="chats" onRender={recordList}>
            <Messages />
          </Profiler>
        }
        path="*"
      />
    </Routes>
  );
};

const mount = async (path = '/') => {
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
  visits.length = 0;
  store = makeStore();
  signIn(1);
  jest.mocked(useWindowSize).mockReturnValue({height: 800, width: 1280});
  jest.mocked(getChannels).mockResolvedValue({next: null, results: [mockChannel]});
  jest.mocked(getConversations).mockImplementation(() => () => Promise.resolve());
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

it('lets guests switch between #general and public channels without loading their inbox', async () => {
  store.dispatch(logoutUser());
  await mount();
  await tick();
  expect(main()).toHaveTextContent('#general');
  expect(getChannels).toHaveBeenCalledWith('', 1, expect.any(AbortSignal));
  expect(container.querySelector('[aria-current="page"]')).toHaveTextContent('general');
  expect(
    container.querySelector('a[href="/messages/1"], a[href="/messages/saved"], [aria-label="Create channel"]'),
  ).toBeNull();
  await click('a[href="/messages/rooms/3"]');
  expect(main()).toHaveTextContent('channel help');
  expect(main()).not.toHaveTextContent('Join');
  expect(container.querySelector('[aria-current="page"]')).toHaveTextContent('help');
  await act(async () => jest.advanceTimersByTime(60000));
  expect(getRoom).toHaveBeenCalledTimes(2);
  await click('a[href="/"]');
  expect(main()).toHaveTextContent('#general');
  expect(getRooms).not.toHaveBeenCalled();
  expect(getConversations).not.toHaveBeenCalled();
  expect(joinRoom).not.toHaveBeenCalled();
});

it('lets guests page and search the public channel list on phones', async () => {
  store.dispatch(logoutUser());
  jest.mocked(useWindowSize).mockReturnValue({height: 800, width: 375});
  const art = {...mockChannel, avatar: '/art.jpg', id: 6, name: 'art'};
  jest
    .mocked(getChannels)
    .mockResolvedValueOnce({next: 'page2', results: [art]})
    .mockResolvedValueOnce({next: null, results: [mockChannel]});
  await mount('/messages');
  await tick();
  expect(main()).toBeNull();
  expect(container.querySelector('a[href="/messages/rooms/6"]')).toHaveTextContent('art');
  expect(container.querySelector('a[href="/messages/rooms/6"] img')).toHaveAttribute('src', '/art.jpg');
  expect(container.querySelector('a[href="/messages/rooms/6"] img')).toHaveAttribute('width', '20');
  await click('[aria-label="Public channels"] button');
  await tick();
  expect(getChannels).toHaveBeenLastCalledWith('', 2, expect.any(AbortSignal));
  expect(container.querySelector('a[href="/messages/rooms/3"]')).toHaveTextContent('help');
  expect(container.querySelector('a[href="/messages/rooms/3"] .lucide-hash')).not.toBeNull();

  const input = container.querySelector<HTMLInputElement>('[aria-label="Search channels"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '#Help');
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
  await tick();
  expect(getChannels).toHaveBeenLastCalledWith('help', 1, expect.any(AbortSignal));
  expect(container.querySelector('a[href="/messages/rooms/6"]')).toBeNull();
  await click('a[href="/messages/rooms/3"]');
  expect(main()).toHaveTextContent('channel help');
});

it('opens a public channel link even if the guest directory fails and keeps private groups hidden', async () => {
  store.dispatch(logoutUser());
  jest.mocked(getChannels).mockRejectedValueOnce(new Error('offline'));
  await mount('/messages/rooms/3');
  await tick();
  expect(main()).toHaveTextContent('channel help');
  expect(container).toHaveTextContent('Couldn’t load channels');
  await click('[role="alert"] button');
  await tick();
  expect(container.querySelector('[aria-current="page"]')).toHaveTextContent('help');
  jest.mocked(getRoom).mockRejectedValueOnce({response: {status: 404}});
  await act(async () => navigate('/messages/rooms/2'));
  expect(container).toHaveTextContent('no longer available');
  expect(container).not.toHaveTextContent('Team');
  expect(getRooms).not.toHaveBeenCalled();
});

it.each(['/messages/1', '/messages/saved'])('requires sign-in for a private link to %s', async (path) => {
  store.dispatch(logoutUser());
  await mount(path);
  expect(main()).toHaveTextContent('Sign in');
  expect(getRoom).not.toHaveBeenCalled();
  expect(getRooms).not.toHaveBeenCalled();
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

it.each<[number, string]>([
  [375, 'compact'],
  [1279, 'compact'],
  [1280, 'wide'],
])('clears a pending leave after remote membership loss at width %s', async (width, layout) => {
  const joined = {...mockChannel, is_member: true};
  jest.mocked(useWindowSize).mockReturnValue({height: 800, width});
  jest.mocked(getRoom).mockResolvedValueOnce(joined);
  await mount('/messages/rooms/3');
  expect(main()).toHaveAttribute('data-layout', layout);
  await click('[aria-label="Leave channel"]');
  expect(container.querySelector('[data-dialog="leave"]')).not.toBeNull();
  announceRoomChange({change: 'membership', kind: 'channel', room_id: 3});
  await tick();
  expect(container.querySelector('[data-dialog]')).toBeNull();
  jest.mocked(joinRoom).mockResolvedValueOnce(joined);
  await click('main button');
  expect(main()).toHaveTextContent('Leave');
  expect(container.querySelector('[data-dialog]')).toBeNull();
});

it('keeps pending joins scoped to their channel and handles a return before the response arrives', async () => {
  const art = {...mockChannel, id: 4, name: 'art'};
  const joined = {...mockChannel, is_member: true};
  let finishJoin!: (room: Room) => void;
  jest.mocked(getRoom).mockImplementation(async (id) => (id === art.id ? art : mockChannel));
  jest
    .mocked(joinRoom)
    .mockReturnValueOnce(
      new Promise((resolve) => {
        finishJoin = resolve;
      }),
    )
    .mockResolvedValueOnce({...art, is_member: true});
  await mount('/messages/rooms/3');
  await click('main button');
  expect(main()!.querySelector('button')).toBeDisabled();
  await act(async () => navigate('/messages/rooms/4'));
  expect(main()!.querySelector('button')).toBeEnabled();
  await click('main button');
  expect(main()).toHaveTextContent('channel art');
  expect(main()).toHaveTextContent('Leave');
  await act(async () => navigate('/messages/rooms/3'));
  expect(main()).toHaveTextContent('Joining…');
  jest.mocked(getRoom).mockResolvedValueOnce(joined);
  await act(async () => finishJoin(joined));
  expect(main()).toHaveTextContent('channel help');
  expect(main()).toHaveTextContent('Leave');
  expect(jest.mocked(joinRoom).mock.calls).toEqual([[3], [4]]);
});

it('uses a saved channel immediately even if an older detail request finishes later', async () => {
  const channel = {...mockChannel, is_member: true};
  jest.mocked(getRooms).mockResolvedValue([channel]);
  jest.mocked(getRoom).mockResolvedValue(channel);
  await mount('/messages/rooms/3');
  await click('main button');
  let resolveDetail!: (room: Room) => void;
  jest.mocked(getRoom).mockReturnValueOnce(
    new Promise((resolve) => {
      resolveDetail = resolve;
    }),
  );
  announceRoomChange({change: 'moderation', kind: 'channel', room_id: 3});
  await tick();
  await click('[data-dialog="details"]');
  await act(async () => resolveDetail(channel));
  expect(main()).toHaveTextContent('Updated topic');
  expect(container.querySelector('[aria-current="page"] img')).toHaveAttribute('src', '/saved.jpg');
});

it.each([375, 1280])('refreshes channel thumbnails without losing the unread marker at width %s', async (width) => {
  const channel = {...mockChannel, avatar: '/old.jpg', has_unread: true, is_member: true};
  jest.mocked(useWindowSize).mockReturnValue({height: 800, width});
  jest.mocked(getRooms).mockResolvedValue([channel, group]);
  await mount('/messages');
  const row = container.querySelector('a[href="/messages/rooms/3"]')!;
  expect(row.querySelector('img')).toHaveAttribute('width', '20');
  expect(row.querySelector('img')).toHaveAttribute('src', '/old.jpg');
  expect(container.querySelector('a[href="/messages/rooms/2"] .lucide-lock-keyhole')).not.toBeNull();
  expect(container.querySelector('a[href="/"] .lucide-hash')).not.toBeNull();
  jest.mocked(getRooms).mockResolvedValue([{...channel, avatar: '/new.jpg'}, group]);
  announceRoomChange({change: 'membership', kind: 'channel', room_id: 3});
  await tick();
  expect(row.querySelector('img')).toHaveAttribute('src', '/new.jpg');
  expect(row.querySelector('[aria-label="Unread"]')).not.toBeNull();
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

it.each<[number, string]>([
  [1280, '/'],
  [375, '/messages'],
])(
  'shows the full list from the first commit on return at width %s and reconciles the refresh',
  async (width, path) => {
    jest.mocked(useWindowSize).mockReturnValue({height: 800, width});
    const refresh = defer<Room[]>();
    jest
      .mocked(getRooms)
      .mockResolvedValueOnce([artChannel, joinedChannel, group])
      .mockReturnValueOnce(refresh.promise);
    await mount(path);
    await act(async () => navigate('/games'));
    expect(main()).toHaveTextContent('Games');
    visits.length = 0;
    await act(async () => navigate(-1));
    expect(getRooms).toHaveBeenCalledTimes(2);
    expect(visits[0]).toEqual(['art', 'help', 'Team']);
    expect(visits.every((list) => list.length === 3)).toBe(true);
    expect(container).not.toHaveTextContent('Loading channels');
    const row = container.querySelector('a[href="/messages/rooms/3"]');
    expect(row).not.toBeNull();
    await act(async () =>
      refresh.resolve([
        {...joinedChannel, avatar: '/new.jpg', has_unread: true},
        {...artChannel, id: 5, name: 'music'},
      ]),
    );
    expect(shortcuts()).toEqual(['help', 'music']);
    expect(container.querySelector('a[href="/messages/rooms/3"]')).toBe(row);
    expect(row!.querySelector('img')).toHaveAttribute('src', '/new.jpg');
    expect(row!.querySelector('[aria-label="Unread"]')).not.toBeNull();
  },
);

it('keeps general usable on a cold failure and a successful list on refresh failure, including retry to empty', async () => {
  jest
    .mocked(getRooms)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce([joinedChannel])
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce([]);
  await mount();
  expect(main()).toHaveTextContent('#general');
  expect(shortcuts()).toEqual([]);
  await click('[role="alert"] button');
  expect(shortcuts()).toEqual(['help']);
  await act(async () => navigate('/games'));
  await act(async () => navigate('/'));
  expect(container).toHaveTextContent('Couldn’t refresh channels and groups');
  expect(shortcuts()).toEqual(['help']);
  await click('[role="alert"] button');
  expect(shortcuts()).toEqual([]);
  expect(container.querySelector('[role="alert"]')).toBeNull();
});

it('applies a join and a confirmed leave immediately, even across remounts and out-of-order list responses', async () => {
  const beforeJoin = defer<Room[]>();
  const beforeLeave = defer<Room[]>();
  jest
    .mocked(getRooms)
    .mockReturnValueOnce(beforeJoin.promise)
    .mockRejectedValueOnce(new Error('offline'))
    .mockReturnValueOnce(beforeLeave.promise)
    .mockRejectedValue(new Error('offline'));
  jest.mocked(joinRoom).mockResolvedValue(joinedChannel);
  await mount('/messages/rooms/3');
  await click('main button');
  await act(async () => beforeJoin.resolve([]));
  expect(shortcuts()).toEqual(['help']);
  await act(async () => navigate('/games'));
  jest.mocked(getRoom).mockResolvedValue(joinedChannel);
  await act(async () => navigate(-1));
  expect(shortcuts()).toEqual(['help']);
  await click('[aria-label="Leave channel"]');
  expect(shortcuts()).toEqual(['help']);
  await click('[data-dialog="leave"]');
  expect(main()).toHaveTextContent('#general');
  expect(shortcuts()).toEqual([]);
  await act(async () => beforeLeave.resolve([joinedChannel]));
  await act(async () => navigate('/games'));
  await act(async () => navigate('/'));
  expect(shortcuts()).toEqual([]);
});

it('updates a new visit when a join finishes away from its original page', async () => {
  const join = defer<Room>();
  const refresh = defer<Room[]>();
  jest.mocked(joinRoom).mockReturnValueOnce(join.promise);
  jest
    .mocked(getRooms)
    .mockResolvedValueOnce([artChannel])
    .mockReturnValueOnce(refresh.promise)
    .mockResolvedValue([artChannel, joinedChannel]);
  await mount('/messages/rooms/3');
  await click('main button');
  await act(async () => navigate('/games'));
  await act(async () => navigate('/'));
  await act(async () => join.resolve(joinedChannel));
  expect(shortcuts()).toEqual(['art', 'help']);
  await act(async () => refresh.resolve([artChannel]));
  expect(getRooms).toHaveBeenCalledTimes(3);
  expect(shortcuts()).toEqual(['art', 'help']);
});

it('clears memberships on account changes and sign-out, rejecting old lists and joins', async () => {
  const join = defer<Room>();
  const oldList = defer<Room[]>();
  const newList = defer<Room[]>();
  jest.mocked(joinRoom).mockReturnValueOnce(join.promise);
  jest
    .mocked(getRooms)
    .mockResolvedValueOnce([artChannel, group])
    .mockReturnValueOnce(oldList.promise)
    .mockReturnValueOnce(newList.promise);
  await mount('/messages/rooms/3');
  await click('main button');
  announceRoomChange({change: 'message', kind: 'channel', room_id: artChannel.id});
  await tick();
  await act(async () => store.dispatch(setSelf({...store.getState().self, id: 2})));
  expect(shortcuts()).toEqual([]);
  await act(async () => newList.resolve([{...joinedChannel, name: 'books'}]));
  await act(async () => oldList.resolve([artChannel, group]));
  await act(async () => join.resolve(joinedChannel));
  expect(shortcuts()).toEqual(['books']);
  await act(async () => navigate('/games'));
  await act(async () => store.dispatch(logoutUser()));
  await act(async () => navigate('/'));
  expect(shortcuts()).toEqual([]);
  await tick();
  expect(shortcuts()).toEqual(['help']);
  jest.mocked(getRooms).mockRejectedValue(new Error('offline'));
  await act(async () => signIn(2));
  expect(shortcuts()).toEqual([]);
  expect(store.getState().roomLists.publicChannels).toBeNull();
});

it('retains unfiltered public pages through search and failed background refreshes, then reconciles a shorter directory', async () => {
  store.dispatch(logoutUser());
  const second = defer<Awaited<ReturnType<typeof getChannels>>>();
  jest
    .mocked(getChannels)
    .mockResolvedValueOnce({next: 'p2', results: [artChannel]})
    .mockResolvedValueOnce({next: null, results: [mockChannel]})
    .mockResolvedValueOnce({next: null, results: [mockChannel]})
    .mockResolvedValueOnce({next: 'p2', results: [mockChannel]})
    .mockReturnValueOnce(second.promise)
    .mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({next: null, results: [artChannel]});
  await mount();
  expect(container).not.toHaveTextContent('Loading channels');
  await tick();
  await click('[aria-label="Public channels"] button');
  await tick();
  expect(shortcuts()).toEqual(['art', 'help']);
  const input = container.querySelector<HTMLInputElement>('[aria-label="Search channels"]')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, 'help');
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
  await tick();
  expect(shortcuts()).toEqual(['help']);
  await act(async () => navigate('/games'));
  visits.length = 0;
  await act(async () => navigate('/'));
  expect(visits[0]).toEqual(['art', 'help']);
  await tick();
  expect(getChannels).toHaveBeenLastCalledWith('', 2, expect.any(AbortSignal));
  expect(shortcuts()).toEqual(['art', 'help']);
  expect(container).not.toHaveTextContent('Loading channels');
  await act(async () => second.resolve({next: null, results: [mockChannel, {...artChannel, name: 'music'}]}));
  expect(shortcuts()).toEqual(['help', 'music']);
  await act(async () => navigate('/games'));
  await act(async () => navigate('/'));
  await tick();
  expect(shortcuts()).toEqual(['help', 'music']);
  await click('[role="alert"] button');
  await tick();
  expect(shortcuts()).toEqual(['art']);
});

it('keeps the existing list on a failed join and adds a created channel without waiting for a refresh', async () => {
  jest.mocked(getRooms).mockResolvedValueOnce([artChannel]).mockRejectedValue(new Error('offline'));
  jest.mocked(joinRoom).mockRejectedValue(new Error('offline'));
  await mount('/messages/rooms/3');
  await click('main button');
  expect(shortcuts()).toEqual(['art']);
  expect(main()).toHaveTextContent('Join');
  await click('[aria-label="Create channel"]');
  await click('[data-dialog="channel"]');
  expect(shortcuts()).toEqual(['art', 'help']);
  await act(async () => navigate('/games'));
  await act(async () => store.dispatch(setSelf({...store.getState().self, username: 'updated'})));
  await act(async () => navigate('/'));
  expect(shortcuts()).toEqual(['art', 'help']);
});
