import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getPopularPosts} from 'api/posts';
import {
  createRoomImage,
  deleteRoomMessage,
  getRoomMessage,
  getRoomMessages,
  getRoomPopularPosts,
  markRoomRead,
  sendRoomMessage,
  setRoomMessageLike,
  setRoomMessageReaction,
  setRoomModerator,
  updateRoomMessage,
} from 'api/rooms';
import {Room, RoomMessage} from 'types/rooms';
import {announceRoomChange} from 'utils/rooms';

import RoomThread from './index';

jest.mock('axios', () => ({}));
jest.mock('api/posts', () => ({getPopularPosts: jest.fn()}));
jest.mock('pages/Feed/useOnlineMembers', () => () => ({count: 0, failed: false, members: [], retry: jest.fn()}));
jest.mock('pages/Feed/WhatsNew', () => () => <div>What’s new for you</div>);
jest.mock('api/postImages', () => ({createPostImage: jest.fn()}));
jest.mock('api/rooms', () => ({
  createRoomImage: jest.fn(),
  deleteRoomMessage: jest.fn(),
  getRoomMessage: jest.fn(),
  getRoomMessages: jest.fn(),
  getRoomPopularPosts: jest.fn(),
  markRoomRead: jest.fn(),
  sendRoomMessage: jest.fn(),
  setRoomMessageLike: jest.fn(),
  setRoomModerator: jest.fn(),
  setRoomMessageReaction: jest.fn(),
  updateRoomMessage: jest.fn(),
}));
jest.mock('components/DropdownMenu', () => ({options}: {options: {label: string; onClick(): void}[]}) => (
  <>
    {options.map(({label, onClick}) => (
      <button data-menu-item key={label} onClick={onClick} type="button">
        {label}
      </button>
    ))}
  </>
));
jest.mock('components/EmojiPicker', () => () => null);
jest.mock('components/SaveButton');
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: jest.fn()}));
jest.mock('hooks', () => ({
  ...jest.requireActual('hooks'),
  useIsMobile: () => false,
  useRequireAuthentication: () => () => true,
}));
jest.mock('modals/ConfirmationModal', () => ({onConfirm}: {onConfirm(): void}) => (
  <button onClick={onConfirm} type="button">
    Confirm delete
  </button>
));
jest.mock('react-redux', () => ({
  useDispatch: () => jest.fn(),
  useSelector: (selector: (state: object) => unknown) =>
    selector({
      authentication: {accessToken: 'token'},
      comments: {},
      manager: {activeCommentCurrency: null},
      self: {id: 1, username: 'person1'},
    }),
}));
jest.mock('store', () => ({store: {getState: () => ({self: {id: 1}})}}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn(), displayToast: jest.fn()}));
jest.mock('../RoomModeration/ReportDialog', () => ({messageId, username}: {messageId: number; username: string}) => (
  <div data-dialog={`report:${messageId}:${username}`} />
));
jest.mock(
  '../RoomModeration/RestrictDialog',
  () =>
    ({kind, onDone, user}: {kind: string; onDone(): void; user: {username: string}}) => (
      <button data-dialog={`${kind}:${user.username}`} onClick={onDone} type="button">
        Confirm restriction
      </button>
    ),
);
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const group: Room = {
  has_unread: false,
  id: 7,
  is_member: true,
  kind: 'group',
  member_count: 3,
  name: 'Project group',
  owner: 1,
};
const message = (id: number, sender = 2): RoomMessage => ({
  client_id: null,
  content: `Message ${id}`,
  created_date: '2026-12-18T10:00:00Z',
  edited_date: null,
  id,
  sender: {avatar: null, avatar_thumbnail: null, id: sender, username: `person${sender}`},
});
const page = (...results: RoomMessage[]) => ({has_more: false, results});

describe('RoomThread', () => {
  let container: HTMLDivElement;
  let root: Root;
  const onDetails = jest.fn();
  const onJoin = jest.fn();
  const onLeave = jest.fn();
  const onRead = jest.fn();
  const onRefresh = jest.fn();
  const onUnavailable = jest.fn();

  const button = (name: string) =>
    Array.from(container.querySelectorAll('button')).find(
      (element) => element.textContent === name || element.getAttribute('aria-label') === name,
    )!;
  const ids = () =>
    Array.from(container.querySelectorAll<HTMLElement>('[data-message]'), (node) => Number(node.dataset.message));
  const render = (
    room: Room = group,
    revision = 0,
    guest = false,
    compact = false,
    isJoining = false,
    path = '/messages/rooms/7',
  ) =>
    act(async () =>
      root.render(
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
          <RoomThread
            compact={compact}
            isJoining={isJoining}
            key={room.id}
            onDetails={onDetails}
            onJoin={guest ? undefined : onJoin}
            onLeave={onLeave}
            onRead={onRead}
            onRefresh={onRefresh}
            onUnavailable={onUnavailable}
            revision={revision}
            room={room}
          />
        </MemoryRouter>,
      ),
    );
  const write = (value: string, label = 'Message Project group') =>
    act(async () => {
      const field = container.querySelector<HTMLTextAreaElement>(`textarea[aria-label="${label}"]`)!;
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value')!.set!.call(field, value);
      field.dispatchEvent(new Event('input', {bubbles: true}));
    });

  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(getPopularPosts).mockResolvedValue([]);
    jest.mocked(getRoomPopularPosts).mockResolvedValue([
      {
        comment_count: 0,
        content: 'A popular post',
        cover_image: null,
        created_date: new Date('2026-12-18T10:00:00Z'),
        id: 1,
        is_liked: false,
        like_count: 10,
        owner: message(1).sender,
      },
    ]);
    jest.mocked(getRoomMessages).mockResolvedValue(page(message(1), message(2, 3)));
    jest.mocked(markRoomRead).mockResolvedValue(undefined);
    Element.prototype.scrollIntoView = jest.fn();
    sessionStorage.clear();
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.restoreAllMocks();
  });

  it('identifies the audience and authors, opens details, and marks only visible messages read', async () => {
    const visibility = jest.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    await render({...group, has_unread: true});
    expect(container).toHaveTextContent('Private group · 3 members');
    expect(container.querySelector('aside, dialog')).toBeNull();
    expect(getPopularPosts).not.toHaveBeenCalled();
    expect(getRoomPopularPosts).not.toHaveBeenCalled();
    expect(container.querySelector('[data-message="1"]')).toHaveTextContent('person2');
    expect(container.querySelectorAll('[data-message="1"] a[href="/profile/2"]')).toHaveLength(2);
    expect(container.querySelector('[data-message="2"]')).toHaveTextContent('person3');
    expect(container.querySelectorAll('[data-message="2"] a[href="/profile/3"]')).toHaveLength(2);
    await act(async () => container.querySelector<HTMLButtonElement>('[title="Group details"]')!.click());
    expect(onDetails).toHaveBeenCalled();
    expect(markRoomRead).not.toHaveBeenCalled();
    visibility.mockReturnValue('visible');
    await act(async () => document.dispatchEvent(new Event('visibilitychange')));
    expect(markRoomRead).toHaveBeenCalledWith(7, 2);
    expect(onRead).toHaveBeenCalledWith(7);
  });

  it('waits for the new history before marking each successive incoming message read', async () => {
    await render();
    const unread = {...group, has_unread: true};
    let complete!: (response: ReturnType<typeof page>) => void;
    jest.mocked(getRoomMessages).mockImplementationOnce(
      () =>
        new Promise((done) => {
          complete = done;
        }),
    );
    await render(unread, 1);
    expect(markRoomRead).not.toHaveBeenCalled();
    await act(async () => complete(page(message(1), message(2, 3), message(3))));
    expect(markRoomRead).toHaveBeenCalledWith(7, 3);
    await render(group, 1);
    jest.mocked(getRoomMessages).mockResolvedValueOnce(page(message(1), message(2, 3), message(3), message(4)));
    await render(unread, 2);
    expect(jest.mocked(markRoomRead).mock.calls).toEqual([
      [7, 3],
      [7, 4],
    ]);
    expect(onRead).toHaveBeenCalledTimes(2);
  });

  it('coalesces updates arriving while a page is in flight, then reads through the latest revision', async () => {
    let complete!: (response: ReturnType<typeof page>) => void;
    jest
      .mocked(getRoomMessages)
      .mockImplementationOnce(
        () =>
          new Promise((done) => {
            complete = done;
          }),
      )
      .mockResolvedValueOnce(page(message(1), message(2), message(3)));
    await render();
    await render(group, 1);
    await render(group, 2);
    expect(getRoomMessages).toHaveBeenCalledTimes(1);
    await act(async () => complete(page(message(1))));
    expect(getRoomMessages).toHaveBeenCalledTimes(2);
    expect(ids()).toEqual([1, 2, 3]);
  });

  it('keeps the description in one header line and falls back to the hash until a working avatar is available', async () => {
    const description = 'A long description '.repeat(25);
    const channel: Room = {...group, avatar: '/first.jpg', description, is_member: false, kind: 'channel'};
    await render(channel, 0, true);
    const header = container.querySelector<HTMLButtonElement>('[title="Channel details"]')!;
    const image = () => header.querySelector('img');
    expect(image()).toHaveAttribute('src', '/first.jpg');
    expect(image()).toHaveAttribute('width', '40');
    expect(image()).toHaveAttribute('alt', '');
    expect(header.querySelector('.lucide-hash')).toBeNull();
    const subtitle = Array.from(header.querySelectorAll('span')).find((span) => span.textContent === description);
    expect(subtitle).toHaveStyle({overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap'});
    await act(async () => header.click());
    expect(onDetails).toHaveBeenCalled();
    await act(async () => image()!.dispatchEvent(new Event('error')));
    expect(header.querySelector('.lucide-hash')).not.toBeNull();
    await render({...channel, avatar: '/replacement.jpg'}, 0, true);
    expect(image()).toHaveAttribute('src', '/replacement.jpg');
    await render({...channel, avatar: null, description: ''}, 0, true);
    expect(header.querySelector('.lucide-hash')).not.toBeNull();
    expect(header).toHaveTextContent('Public channel');
    expect(container.querySelector('aside')).toHaveTextContent('3 members');
    expect(getRoomMessages).toHaveBeenCalledTimes(1);
  });

  it('shows the public profile and membership alongside the thread, independently of site-wide activity', async () => {
    const channel: Room = {
      ...group,
      avatar: '/games.jpg',
      description: 'Daily <b>games</b>\nAll levels welcome!',
      is_member: false,
      kind: 'channel',
      member_count: 0,
      name: 'games',
      owner: null,
    };
    await render(channel);
    const rail = container.querySelector('aside')!;
    const about = rail.querySelector('[aria-label="About #games"]')!;
    expect(about.querySelector('img')).toHaveAttribute('src', '/games.jpg');
    expect(about.querySelector('p')?.textContent).toBe(channel.description);
    expect(about.querySelector('b')).toBeNull();
    expect(about).toHaveTextContent('0 members');
    expect(rail).toHaveTextContent('What’s new for you');
    expect(rail).toHaveTextContent('Online');
    expect(rail.querySelector('a[href="/messages/rooms/7?message=1"]')).toHaveTextContent('A popular post');
    expect(getRoomPopularPosts).toHaveBeenCalledWith(7, expect.any(AbortSignal));
    expect(getPopularPosts).not.toHaveBeenCalled();
    expect(rail.querySelector('[aria-label="Across thenewboston"]')).not.toHaveTextContent('Popular this week');
    expect(about).toContainElement(button('Join channel'));
    await render(channel, 0, false, false, true);
    expect(button('Joining…')).toBeDisabled();
    await render({...channel, description: 'Updated topic', is_member: true, member_count: 1});
    expect(about).toHaveTextContent('Updated topic');
    expect(about).toHaveTextContent('1 member');
    expect(about).not.toHaveTextContent('1 members');
    expect(button('Join channel')).toBeUndefined();
    await act(async () => button('Leave channel').click());
    expect(onLeave).toHaveBeenCalledTimes(1);
    expect(getRoomMessages).toHaveBeenCalledTimes(1);
  });

  it('keeps the action visible on phones and loads site activity only when the member count is opened', async () => {
    const channel: Room = {...group, description: 'Weekly challenges', kind: 'channel', name: 'games'};
    await render(channel, 0, false, true);
    const drawer = container.querySelector('dialog')!;
    drawer.showModal = jest.fn();
    drawer.close = jest.fn();
    expect(container.querySelector('aside')).toBeNull();
    expect(getPopularPosts).not.toHaveBeenCalled();
    expect(getRoomPopularPosts).not.toHaveBeenCalled();
    expect(button('Leave channel')).toBeDefined();
    expect(drawer).not.toHaveTextContent('Leave channel');
    await act(async () => button('3 members').click());
    expect(drawer.showModal).toHaveBeenCalledTimes(1);
    expect(drawer).toHaveTextContent('Weekly challenges');
    expect(drawer).toHaveTextContent('What’s new for you');
    expect(drawer).toHaveTextContent('Online');
    expect(drawer).toHaveTextContent('Popular this week');
    expect(getRoomPopularPosts).toHaveBeenCalledWith(7, expect.any(AbortSignal));
    await act(async () => drawer.querySelector<HTMLButtonElement>('[aria-haspopup="dialog"]')!.click());
    expect(drawer.close).toHaveBeenCalledTimes(1);
    expect(onLeave).toHaveBeenCalledTimes(1);
    await act(async () => drawer.dispatchEvent(new Event('close')));
    expect(drawer).not.toHaveTextContent('Online');
    await render({...channel, is_member: false}, 0, false, true);
    await act(async () => button('3 members').click());
    await act(async () => drawer.querySelector<HTMLButtonElement>('section button')!.click());
    expect(drawer.close).toHaveBeenCalledTimes(2);
    expect(onJoin).toHaveBeenCalledTimes(1);
  });

  it('closes the mobile drawer when opening a popular post in its channel', async () => {
    jest.mocked(getRoomMessage).mockResolvedValue(message(1));
    await render({...group, kind: 'channel', name: 'games'}, 0, false, true);
    const drawer = container.querySelector('dialog')!;
    drawer.showModal = jest.fn();
    drawer.close = jest.fn();
    await act(async () => button('3 members').click());
    const link = drawer.querySelector<HTMLAnchorElement>('a[href="/messages/rooms/7?message=1"]')!;
    await act(async () => link.click());
    expect(drawer.close).toHaveBeenCalledTimes(1);
    expect(getRoomMessage).toHaveBeenCalledWith(7, 1);
    expect(button('Back to channel')).toBeDefined();
    expect(ids()).toEqual([1]);
  });

  it.each([false, true])('synchronizes popular likes with channel posts (focused view: %s)', async (focused) => {
    const postId = focused ? 99 : 1;
    const initial = {...message(postId), is_liked: false, like_count: 10};
    jest.mocked(getRoomMessages).mockResolvedValue(focused ? page(message(1)) : page(initial));
    jest.mocked(getRoomMessage).mockResolvedValue(initial);
    jest.mocked(getRoomPopularPosts).mockResolvedValue([
      {
        comment_count: 0,
        content: 'Popular in this channel',
        cover_image: null,
        created_date: new Date(),
        id: postId,
        is_liked: false,
        like_count: 10,
        owner: initial.sender,
      },
    ]);
    let reject!: (error: Error) => void;
    jest.mocked(setRoomMessageLike).mockImplementationOnce(
      () =>
        new Promise((_resolve, onReject) => {
          reject = onReject;
        }),
    );
    await render(
      {...group, kind: 'channel', name: 'games'},
      0,
      false,
      false,
      false,
      `/messages/rooms/7${focused ? `?message=${postId}` : ''}`,
    );
    const popular = container.querySelector('aside section[aria-labelledby="popular-posts"]')!;
    expect(popular.querySelector('[aria-label="10 likes"] svg')).toHaveAttribute('fill', 'none');
    await act(async () => button('Like').click());
    expect(setRoomMessageLike).toHaveBeenCalledWith(7, postId, true);
    expect(popular.querySelector('[aria-label="11 likes, liked by you"] svg')).toHaveAttribute('fill', 'currentColor');
    await act(async () => reject(new Error('offline')));
    expect(popular.querySelector('[aria-label="10 likes"] svg')).toHaveAttribute('fill', 'none');
    jest.mocked(setRoomMessageLike).mockResolvedValueOnce({is_liked: true, like_count: 11});
    await act(async () => button('Like').click());
    expect(popular.querySelector('[aria-label="11 likes, liked by you"] svg')).toHaveAttribute('fill', 'currentColor');
    jest.mocked(setRoomMessageLike).mockResolvedValueOnce({is_liked: false, like_count: 10});
    await act(async () => button('Like').click());
    expect(popular.querySelector('[aria-label="10 likes"] svg')).toHaveAttribute('fill', 'none');
    expect(getRoomPopularPosts).toHaveBeenCalledTimes(1);
  });

  it('shows guests channel history and a sign-in link that returns to the same channel', async () => {
    await render({...group, is_member: false, kind: 'channel', name: 'games'}, 0, true);
    expect(ids()).toEqual([1, 2]);
    expect(container.querySelector('aside')).not.toHaveTextContent('What’s new for you');
    expect(container.querySelector('aside a[href^="/sign-in"]')).toHaveAttribute(
      'href',
      '/sign-in?next=%2Fmessages%2Frooms%2F7',
    );
    expect(container.querySelector('textarea')).toBeNull();
    expect(button('Join channel')).toBeUndefined();
    expect(markRoomRead).not.toHaveBeenCalled();
  });

  it('allows previewing a channel, but only offers a composer after joining', async () => {
    const channel: Room = {...group, is_member: false, kind: 'channel', name: 'games'};
    await render(channel);
    expect(container).toHaveTextContent('Public channel');
    expect(ids()).toEqual([1, 2]);
    expect(container.querySelector('[data-message="1"] [data-save]')).toHaveAttribute('data-save', 'room_message:1');
    expect(container.querySelector('textarea')).toBeNull();
    await act(async () => button('Join channel').click());
    expect(onJoin).toHaveBeenCalled();
    await render({...channel, is_member: true});
    expect(container.querySelector('textarea')).toHaveAttribute('aria-label', 'Message #games');
  });

  it('keeps channel links clickable and loads a single player only when the preview is clicked', async () => {
    const address = 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=10';
    jest
      .mocked(getRoomMessages)
      .mockResolvedValueOnce(
        page(
          {...message(1), content: `Watch ${address} or https://youtu.be/another`},
          {...message(2), content: 'https://example.com/watch?v=unrelated'},
        ),
      );
    await render({...group, kind: 'channel'});
    expect(container.querySelector(`a[href="${address}"]`)).toHaveAttribute('target', '_blank');
    expect(container.querySelectorAll('[aria-label="Play YouTube video"]')).toHaveLength(1);
    expect(button('Play YouTube video').querySelector('img')).toHaveAttribute(
      'src',
      'https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg',
    );
    expect(container.querySelector('iframe')).toBeNull();
    await act(async () => button('Play YouTube video').click());
    expect(container.querySelector('iframe')).toHaveAttribute(
      'src',
      'https://www.youtube.com/embed/dQw4w9WgXcQ?autoplay=1',
    );
  });

  it('resets playback when a group message changes videos and removes the preview when the link is gone', async () => {
    const original = {...message(1, 1), content: 'https://youtu.be/first?t=20'};
    const edited = {...original, content: 'https://www.youtube.com/shorts/second', edited_date: '2026-12-18T10:02:00Z'};
    jest
      .mocked(getRoomMessages)
      .mockResolvedValueOnce(page(original))
      .mockResolvedValueOnce(page(edited))
      .mockResolvedValueOnce(page({...edited, content: 'No video'}));
    await render();
    await act(async () => button('Play YouTube video').click());
    await render(group, 1);
    expect(container.querySelector('iframe')).toBeNull();
    expect(button('Play YouTube video').querySelector('img')).toHaveAttribute(
      'src',
      'https://i.ytimg.com/vi/second/hqdefault.jpg',
    );
    await render(group, 2);
    expect(container.querySelector('[aria-label="Play YouTube video"]')).toBeNull();
  });

  it('retains older messages, catches up across pages and removes missing messages after a refresh', async () => {
    jest
      .mocked(getRoomMessages)
      .mockResolvedValueOnce({...page(message(3), message(4)), has_more: true})
      .mockResolvedValueOnce(page(message(1), message(2)))
      .mockResolvedValueOnce({...page(message(6), message(7)), has_more: true})
      .mockResolvedValueOnce({...page(message(3), message(5)), has_more: true});
    await render();
    expect(getRoomMessages).toHaveBeenCalledWith(7, 3);
    expect(ids()).toEqual([1, 2, 3, 4]);
    await render(group, 1);
    expect(getRoomMessages).toHaveBeenCalledWith(7, 6);
    expect(ids()).toEqual([1, 2, 3, 5, 6, 7]);
  });

  it('refreshes only changed historical rows outside the latest page, including deletions', async () => {
    const latest = {...page(message(3), message(4)), has_more: true};
    const edited = {...message(2), content: 'Changed earlier'};
    jest
      .mocked(getRoomMessages)
      .mockResolvedValueOnce(latest)
      .mockResolvedValueOnce(page(message(1), message(2)))
      .mockResolvedValueOnce(latest)
      .mockResolvedValueOnce(page(edited))
      .mockResolvedValueOnce(latest)
      .mockResolvedValueOnce(page(message(1)));
    await render();
    const change = (id: number, roomId = group.id) =>
      announceRoomChange({change: 'message', changed_message_id: id, kind: group.kind, room_id: roomId});
    change(2);
    change(2);
    change(3);
    change(1, 8);
    await render(group, 1);
    expect(jest.mocked(getRoomMessages).mock.calls.slice(2)).toEqual([[7], [7, 3, 1]]);
    expect(container.querySelector('[data-message="2"]')).toHaveTextContent('Changed earlier');
    change(2);
    await render(group, 2);
    expect(ids()).toEqual([1, 3, 4]);
  });

  it('retries with the same id and reconciles a live refresh that arrives before the send response', async () => {
    let resolve!: (result: RoomMessage) => void;
    jest
      .mocked(sendRoomMessage)
      .mockRejectedValueOnce(new Error('offline'))
      .mockImplementationOnce(
        () =>
          new Promise((done) => {
            resolve = done;
          }),
      );
    await render();
    await write('Hello');
    await act(async () => button('Send message').click());
    expect(container).toHaveTextContent('Not sent.');
    const data = jest.mocked(sendRoomMessage).mock.calls[0][1];
    expect(data.content).toBe('Hello');
    await act(async () => button('Try again').click());
    expect(sendRoomMessage).toHaveBeenLastCalledWith(7, data);
    const received = {...message(3, 1), ...data};
    jest.mocked(getRoomMessages).mockResolvedValueOnce(page(message(1), message(2, 3), received));
    await render(group, 1);
    expect(container).not.toHaveTextContent('Sending…');
    await act(async () => resolve(received));
    expect(ids()).toEqual([1, 2, 3]);
  });

  it('allows changing and deleting only the sender’s own message', async () => {
    jest.mocked(getRoomMessages).mockResolvedValueOnce(page(message(1), message(2, 1)));
    jest
      .mocked(updateRoomMessage)
      .mockResolvedValue({...message(2, 1), content: 'Corrected', edited_date: '2026-12-18T10:02:00Z'});
    await render();
    const incoming = container.querySelector('[data-message="1"]')!;
    expect(incoming.querySelectorAll('button')).toHaveLength(1);
    expect(incoming.querySelector('button')).toHaveAttribute('data-save', 'room_message:1');
    expect(container.querySelector('[data-message="2"] [data-save]')).toHaveAttribute('data-save', 'room_message:2');
    await act(async () => button('Edit').click());
    expect(container.querySelector('[data-message="2"] [data-save]')).toBeNull();
    await write('Corrected', 'Edit message');
    await act(async () => button('Save').click());
    expect(updateRoomMessage).toHaveBeenCalledWith(7, 2, 'Corrected');
    expect(container.querySelector('[data-message="2"]')).toHaveTextContent('(edited)Corrected');
    await act(async () => button('Delete').click());
    expect(deleteRoomMessage).not.toHaveBeenCalled();
    await act(async () => button('Confirm delete').click());
    expect(deleteRoomMessage).toHaveBeenCalledWith(7, 2);
    expect(ids()).toEqual([1]);
  });

  it('drops inaccessible history as soon as group access is revoked', async () => {
    await render();
    jest.mocked(getRoomMessages).mockRejectedValueOnce({response: {status: 404}});
    await render(group, 1);
    expect(onUnavailable).toHaveBeenCalledTimes(1);
    expect(ids()).toEqual([]);
    expect(container.querySelector('textarea')).toBeNull();
  });

  describe('in a channel that is moderated', () => {
    const person = (id: number) => ({avatar: null, avatar_thumbnail: null, id, username: `person${id}`});
    const channel: Room = {
      ...group,
      kind: 'channel',
      moderators: [
        {...person(9), role: 'owner'},
        {...person(1), role: 'moderator'},
      ],
      name: 'games',
      open_report_count: 2,
      owner: 9,
      restriction: null,
      viewer_role: 'moderator',
    };
    const labels = (id: number) =>
      Array.from(container.querySelectorAll(`[data-message="${id}"] button[data-menu-item]`), (node) =>
        node.textContent?.trim(),
      ).filter((label) => !['Go to post', 'Copy text', 'Copy link', 'Copy as JSON'].includes(label ?? ''));

    beforeEach(() => {
      jest.mocked(getRoomMessages).mockResolvedValue(page(message(1, 2), message(2, 9)));
    });

    it('lets a moderator act on a message of a member and only report one of the owner', async () => {
      await render(channel);

      expect(labels(1)).toEqual(['Mute person2', 'Ban person2', 'Delete']);
      expect(labels(2)).toEqual(['Report message']);
      expect(container.querySelector('[data-message="2"]')).toHaveTextContent('person9Owner');
      expect(container.querySelector('button[title="Channel details"]')).toHaveTextContent('2 reports');

      await act(async () => button('Report message').click());
      expect(container.querySelector('[data-dialog]')).toHaveAttribute('data-dialog', 'report:2:person9');

      await act(async () => button('Mute person2').click());
      expect(container.querySelector('[data-dialog]')).toHaveAttribute('data-dialog', 'mute:person2');
      await act(async () => button('Confirm restriction').click());
      expect(container.querySelector('[data-dialog]')).toBeNull();
      expect(onRefresh).toHaveBeenCalledTimes(1);

      await act(async () => button('Delete').click());
      await act(async () => button('Confirm delete').click());
      expect(deleteRoomMessage).toHaveBeenCalledWith(7, 1);
      expect(ids()).toEqual([2]);
    });

    it('lets the owner appoint a moderator from one of their messages, and remove one', async () => {
      jest.mocked(setRoomModerator).mockResolvedValue(undefined);
      jest.mocked(getRoomMessages).mockResolvedValue(page(message(1, 2), message(2, 3)));
      const owned: Room = {
        ...channel,
        moderators: [
          {...person(1), role: 'owner'},
          {...person(3), role: 'moderator'},
        ],
        owner: 1,
        viewer_role: 'owner',
      };
      await render(owned);

      expect(labels(1)).toEqual(['Mute person2', 'Ban person2', 'Make moderator', 'Delete']);
      expect(labels(2)).toEqual(['Mute person3', 'Ban person3', 'Remove as moderator', 'Delete']);
      expect(container.querySelector('[data-message="2"]')).toHaveTextContent('person3Mod');

      await act(async () => button('Make moderator').click());
      expect(setRoomModerator).toHaveBeenCalledWith(7, 2, true);
      await act(async () => button('Remove as moderator').click());
      expect(setRoomModerator).toHaveBeenLastCalledWith(7, 3, false);
      expect(onRefresh).toHaveBeenCalledTimes(2);
    });

    it('offers members and other readers a report, and guests nothing', async () => {
      await render({...channel, open_report_count: 0, viewer_role: 'member'});
      expect(labels(1)).toEqual(['Report message']);
      expect(labels(2)).toEqual(['Report message']);
      expect(container.querySelector('button[title="Channel details"]')).not.toHaveTextContent('report');

      await render({...channel, is_member: false, viewer_role: null}, 0, true);
      expect(labels(1)).toEqual([]);
    });

    it('tells whoever is muted or banned why they cannot write, and gives the form back when it ends', async () => {
      jest.useFakeTimers();
      const end = new Date(Date.now() + 60000).toISOString();
      jest.mocked(getRoomMessages).mockResolvedValue(page(message(1, 1)));
      await render({
        ...channel,
        restriction: {expires_date: end, kind: 'mute', reason: 'Off topic'},
        viewer_role: 'moderator',
      });

      expect(container.querySelector('textarea')).toBeNull();
      expect(container).toHaveTextContent('You are muted in this channel until');
      expect(button('Leave channel')).toBeDefined();
      expect(container).toHaveTextContent('Reason: Off topic');
      // What was written before can be taken back, not rewritten
      expect(labels(1)).toEqual(['Delete']);
      expect(container.querySelector('button[title="Channel details"]')).not.toHaveTextContent('report');

      await act(async () => jest.advanceTimersByTime(61000));
      expect(onRefresh).toHaveBeenCalledTimes(1);
      jest.useRealTimers();

      await render({
        ...channel,
        is_member: false,
        restriction: {expires_date: null, kind: 'ban', reason: ''},
        viewer_role: null,
      });
      expect(container).toHaveTextContent('You are banned from this channel until a moderator lifts it.');
      expect(button('Join channel')).toBeUndefined();
    });
  });

  it('shows the images of messages and sends new ones by their ids', async () => {
    URL.createObjectURL = jest.fn(() => 'blob:1');
    URL.revokeObjectURL = jest.fn();
    const stored = {height: 4, id: 31, image: '/chat/31.jpg', width: 8};
    jest.mocked(getRoomMessages).mockResolvedValue(page({...message(1), images: [{id: 5, image: '/chat/5.jpg'}]}));
    jest.mocked(createRoomImage).mockResolvedValue(stored);
    jest.mocked(sendRoomMessage).mockResolvedValue({...message(2, 1), content: '', images: [stored]});
    await render();
    expect(container.querySelector('[data-message="1"] img[src="/chat/5.jpg"]')).not.toBeNull();

    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', {value: [new File(['content'], 'photo.png', {type: 'image/png'})]});
    await act(async () => input.dispatchEvent(new Event('change', {bubbles: true})));
    await act(async () => button('Send message').click());

    expect(sendRoomMessage).toHaveBeenCalledWith(7, {client_id: expect.any(String), content: '', image_ids: [31]});
    expect(container.querySelector('[data-message="2"] img[src="/chat/31.jpg"]')).not.toBeNull();
  });

  it('opens an older linked post directly with its replies without marking the latest channel messages read', async () => {
    const linked = {
      ...message(1),
      comments: [
        {
          content: 'Linked reply',
          created_date: '2026-12-21T12:00:00Z',
          edited_date: null,
          id: 9,
          sender: message(1).sender as any,
        },
      ],
    };
    jest.mocked(getRoomMessages).mockResolvedValue(page(message(100), message(101)));
    jest.mocked(getRoomMessage).mockResolvedValue(linked);
    await render(
      {...group, has_unread: true, kind: 'channel'},
      0,
      false,
      false,
      false,
      '/messages/rooms/7?message=1&comment=9',
    );
    expect(getRoomMessage).toHaveBeenCalledWith(7, 1);
    expect(ids()).toEqual([1]);
    expect(container.querySelector('[data-comment="9"]')).toHaveTextContent('Linked reply');
    expect(markRoomRead).not.toHaveBeenCalled();
    expect(container.querySelector('[aria-label="Message #Project group"]')).toBeNull();
    await act(async () => button('Back to channel').click());
    expect(ids()).toEqual([100, 101]);
    expect(container.querySelector('[aria-label="Message #Project group"]')).toBeInTheDocument();
  });

  it('retries a failed linked post and gives a clear state when it was deleted', async () => {
    jest
      .mocked(getRoomMessage)
      .mockRejectedValueOnce(new Error('offline'))
      .mockRejectedValueOnce({response: {status: 404}});
    await render({...group, kind: 'channel'}, 0, false, false, false, '/messages/rooms/7?message=99');
    expect(container).toHaveTextContent('Couldn’t load this post.');
    await act(async () => button('Try again').click());
    expect(container).toHaveTextContent('This post is no longer available.');
    expect(ids()).toEqual([]);
    expect(onUnavailable).not.toHaveBeenCalled();
    await act(async () => button('Back to channel').click());
    expect(ids()).toEqual([1, 2]);
  });

  it('preserves an optimistic reaction across a refresh started during the write, then reconciles after it settles', async () => {
    const channel: Room = {...group, kind: 'channel'};
    const reactions = [{count: 1, emoji: '👍', user_ids: [1], usernames: ['person1']}];
    let resolveWrite!: (value: typeof reactions) => void;
    let resolveRead!: (value: ReturnType<typeof page>) => void;
    jest.mocked(setRoomMessageReaction).mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolveWrite = done;
        }),
    );
    jest
      .mocked(getRoomMessages)
      .mockResolvedValueOnce(page(message(1)))
      .mockImplementationOnce(
        () =>
          new Promise((done) => {
            resolveRead = done;
          }),
      )
      .mockResolvedValueOnce(page({...message(1), reactions}));
    await render(channel);
    await act(async () => button('React with 👍').click());
    expect(button('You reacted with 👍')).toBeDefined();
    await render(channel, 1);
    await act(async () => resolveRead(page(message(1))));
    expect(button('You reacted with 👍')).toHaveAttribute('aria-pressed', 'true');
    expect(getRoomMessages).toHaveBeenCalledTimes(2);
    await act(async () => resolveWrite(reactions));
    expect(getRoomMessages).toHaveBeenCalledTimes(3);
    expect(button('You reacted with 👍')).toHaveAttribute('aria-pressed', 'true');
  });
});
