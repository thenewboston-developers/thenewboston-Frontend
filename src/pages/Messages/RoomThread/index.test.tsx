import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {deleteRoomMessage, getRoomMessages, markRoomRead, sendRoomMessage, updateRoomMessage} from 'api/rooms';
import {Room, RoomMessage} from 'types/rooms';
import {announceRoomChange} from 'utils/rooms';

import RoomThread from './index';

jest.mock('api/rooms', () => ({
  deleteRoomMessage: jest.fn(),
  getRoomMessages: jest.fn(),
  markRoomRead: jest.fn(),
  sendRoomMessage: jest.fn(),
  updateRoomMessage: jest.fn(),
}));
jest.mock('components/DropdownMenu', () => ({options}: {options: {label: string; onClick(): void}[]}) => (
  <>
    {options.map(({label, onClick}) => (
      <button key={label} onClick={onClick} type="button">
        {label}
      </button>
    ))}
  </>
));
jest.mock('components/EmojiPicker', () => () => null);
jest.mock('components/SaveButton');
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: jest.fn()}));
jest.mock('hooks', () => ({useIsMobile: () => false}));
jest.mock('modals/ConfirmationModal', () => ({onConfirm}: {onConfirm(): void}) => (
  <button onClick={onConfirm} type="button">
    Confirm delete
  </button>
));
jest.mock('react-redux', () => ({useSelector: (selector: (state: object) => unknown) => selector({self: {id: 1}})}));
jest.mock('store', () => ({store: {getState: () => ({self: {id: 1}})}}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn()}));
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
  const onRead = jest.fn();
  const onUnavailable = jest.fn();

  const button = (name: string) =>
    Array.from(container.querySelectorAll('button')).find(
      (element) => element.textContent === name || element.getAttribute('aria-label') === name,
    )!;
  const ids = () =>
    Array.from(container.querySelectorAll<HTMLElement>('[data-message]'), (node) => Number(node.dataset.message));
  const render = (room: Room = group, revision = 0, guest = false) =>
    act(async () =>
      root.render(
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
          <RoomThread
            isJoining={false}
            key={room.id}
            onDetails={onDetails}
            onJoin={guest ? undefined : onJoin}
            onRead={onRead}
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
    jest.mocked(getRoomMessages).mockResolvedValue(page(message(1), message(2, 3)));
    jest.mocked(markRoomRead).mockResolvedValue(undefined);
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

  it('shows guests channel history and a sign-in link that returns to the same channel', async () => {
    await render({...group, is_member: false, kind: 'channel', name: 'games'}, 0, true);
    expect(ids()).toEqual([1, 2]);
    expect(container.querySelector('a[href^="/sign-in"]')).toHaveAttribute(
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
});
