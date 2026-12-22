import {act, useState} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {useDispatch, useSelector} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';

import {getPostLikes} from 'api/postLikes';
import {
  createRoomComment,
  deleteRoomComment,
  getRoomMessageLikes,
  setRoomMessageLike,
  setRoomMessageReaction,
  updateRoomComment,
} from 'api/rooms';
import {createComment, deleteComment, updateComment} from 'dispatchers/comments';
import {CreateCommentRequest, UserReadSerializer} from 'types';
import {Room, RoomComment, RoomMessage} from 'types/rooms';
import {displayErrorToast} from 'utils/toasts';

import ChannelMessage from './ChannelMessage';

const mockRequireAuthentication = jest.fn();

jest.mock('axios', () => ({}));
jest.mock('api/rooms');
jest.mock('api/postLikes', () => ({getPostLikes: jest.fn()}));
jest.mock('components/SaveButton');
jest.mock('components/EmojiPicker', () => () => null);
jest.mock('components/DropdownMenu', () => ({options}: {options: {label: string; onClick(): void}[]}) => (
  <>
    {options.map(({label, onClick}) => (
      <button key={label} onClick={onClick} type="button">
        {label}
      </button>
    ))}
  </>
));
jest.mock('dispatchers/comments', () => ({
  createComment: jest.fn(),
  deleteComment: jest.fn(),
  updateComment: jest.fn(),
}));
jest.mock('hooks', () => ({...jest.requireActual('hooks'), useRequireAuthentication: () => mockRequireAuthentication}));
jest.mock('react-redux', () => ({useDispatch: jest.fn(), useSelector: jest.fn()}));
jest.mock('utils/toasts', () => ({displayErrorToast: jest.fn(), displayToast: jest.fn()}));
jest.mock(
  'modals/CommentEditModal',
  () =>
    ({close, onUpdate}: {close(): void; onUpdate(data: Partial<CreateCommentRequest>): Promise<void>}) => (
      <button
        onClick={async () => {
          await onUpdate({content: 'Corrected reply', mentioned_user_ids: [3]});
          close();
        }}
        type="button"
      >
        Save edited comment
      </button>
    ),
);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const viewer = {avatar: null, avatar_thumbnail: null, id: 1, is_staff: false, username: 'Bucky'} as UserReadSerializer;
const author = {...viewer, id: 2, username: 'Maya'};
const room: Room = {
  has_unread: false,
  id: 7,
  is_member: true,
  kind: 'channel',
  member_count: 2,
  name: 'bonsai',
  owner: 2,
};
const reply: RoomComment = {
  content: 'First reply',
  created_date: '2026-12-21T12:00:00Z',
  edited_date: null,
  id: 6,
  mentioned_users: [],
  price_amount: null,
  price_currency: null,
  sender: author,
};
const message: RoomMessage = {
  client_id: null,
  comments: [reply],
  content: 'Pruning advice',
  created_date: '2026-12-21T10:00:00Z',
  edited_date: null,
  id: 12,
  is_liked: false,
  like_count: 0,
  reactions: [],
  sender: {...author, avatar_thumbnail: null},
};

describe('Channel post interactions', () => {
  let container: HTMLDivElement;
  let modalRoot: HTMLDivElement;
  let root: Root;
  let state: {[key: string]: any};
  const onJoin = jest.fn();
  const onRefreshMessage = jest.fn();

  const Harness = ({
    channel = room,
    initial = message,
    guest = false,
  }: {
    channel?: Room;
    initial?: RoomMessage;
    guest?: boolean;
  }) => {
    const [current, setCurrent] = useState(initial);
    return (
      <ChannelMessage
        author={current.sender}
        canEdit={!channel.restriction}
        isContinuation={false}
        isEditing={false}
        isJoining={false}
        isOwn={current.sender.id === state.self.id}
        kind="room_message"
        message={{...current, conversation: channel.id, sender: current.sender.id}}
        onBeginInteraction={() => () => undefined}
        onDelete={jest.fn()}
        onEdit={jest.fn()}
        onEditClose={jest.fn()}
        onEditSave={jest.fn()}
        onJoin={guest ? undefined : onJoin}
        onRefreshMessage={onRefreshMessage}
        onUpdate={setCurrent}
        room={channel}
        roomMessage={current}
      />
    );
  };

  const render = (channel = room, initial = message, guest = false) =>
    act(async () =>
      root.render(
        <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
          <Harness channel={channel} guest={guest} initial={initial} key={`${channel.id}:${guest}`} />
        </MemoryRouter>,
      ),
    );
  const button = (label: string, area: ParentNode = container) =>
    Array.from(area.querySelectorAll<HTMLButtonElement>('button')).find(
      (element) => element.getAttribute('aria-label') === label || element.textContent?.trim() === label,
    )!;
  const click = (element: HTMLElement) => act(async () => element.click());
  const edit = (name: string, value: string) =>
    act(async () => {
      const field = container.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${name}"]`)!;
      const prototype =
        field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
      Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(field, value);
      field.dispatchEvent(new Event('input', {bubbles: true}));
    });

  beforeEach(() => {
    jest.clearAllMocks();
    container = document.createElement('div');
    modalRoot = document.createElement('div');
    modalRoot.id = 'modal-root';
    document.body.append(container, modalRoot);
    root = createRoot(container);
    state = {
      authentication: {accessToken: 'token'},
      comments: {6: {content: 'Unrelated #general reply with the same id', id: 6, owner: author, post: 12}},
      manager: {activeCommentCurrency: null},
      self: viewer,
    };
    jest.mocked(useDispatch).mockReturnValue(jest.fn() as any);
    jest.mocked(useSelector).mockImplementation((selector) => selector(state));
    onRefreshMessage.mockResolvedValue(undefined);
    mockRequireAuthentication.mockReturnValue(true);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {writeText: jest.fn().mockResolvedValue(undefined)},
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    modalRoot.remove();
  });

  it.each([
    {...room, id: 7, name: 'bonsai'},
    {...room, id: 8, name: 'photography'},
  ])('offers the same post actions and scoped replies in #$name', async (channel) => {
    await render(channel);
    expect(button('Like')).toHaveAttribute('aria-pressed', 'false');
    expect(button('React with 👍')).toBeDefined();
    expect(button('Comment')).toBeDefined();
    expect(button('Tip')).toBeDefined();
    expect(container.querySelector('[data-save="room_message:12"]')).toBeInTheDocument();
    expect(container.querySelector(`a[href="/messages/rooms/${channel.id}?message=12"]`)).toBeInTheDocument();
    expect(container).toHaveTextContent('1 comment');
    await click(button('Comment'));
    expect(container.querySelector('textarea')).toHaveFocus();
    expect(container).toHaveTextContent('First reply');
    expect(container).not.toHaveTextContent('Unrelated #general reply');
    expect(container.querySelector('[data-save="room_comment:6"]')).toBeInTheDocument();
    await click(button('Copy link'));
    expect(navigator.clipboard.writeText).toHaveBeenCalledWith(
      `${window.location.origin}/messages/rooms/${channel.id}?message=12`,
    );
    await click(button('Copy text'));
    expect(navigator.clipboard.writeText).toHaveBeenLastCalledWith('Pruning advice');
  });

  it('updates reactions immediately, prevents duplicate requests, removes an own reaction, and restores a failed change', async () => {
    let resolve!: (reactions: any[]) => void;
    jest.mocked(setRoomMessageReaction).mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    await render();
    await click(button('React with 👍'));
    expect(button('You reacted with 👍')).toHaveAttribute('aria-pressed', 'true');
    await click(button('React with 👍'));
    expect(setRoomMessageReaction).toHaveBeenCalledTimes(1);
    expect(setRoomMessageReaction).toHaveBeenCalledWith(7, 12, '👍', true);
    await act(async () => resolve([{count: 1, emoji: '👍', user_ids: [1], usernames: ['Bucky']}]));
    jest.mocked(setRoomMessageReaction).mockResolvedValueOnce([]);
    await click(button('You reacted with 👍'));
    expect(setRoomMessageReaction).toHaveBeenLastCalledWith(7, 12, '👍', false);
    expect(button('You reacted with 👍')).toBeUndefined();
    jest.mocked(setRoomMessageReaction).mockRejectedValueOnce(new Error('offline'));
    await click(button('React with 👍'));
    expect(button('You reacted with 👍')).toBeUndefined();
    expect(displayErrorToast).toHaveBeenCalledWith('Error reacting');
  });

  it('updates likes immediately, rolls back failures, and opens the scoped likes list', async () => {
    let resolve!: (result: {is_liked: boolean; like_count: number}) => void;
    jest.mocked(setRoomMessageLike).mockImplementationOnce(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    await render();
    await click(button('Like'));
    expect(button('Like')).toHaveAttribute('aria-pressed', 'true');
    expect(button('1 like')).toHaveTextContent('1');
    await act(async () => resolve({is_liked: true, like_count: 1}));
    jest.mocked(setRoomMessageLike).mockRejectedValueOnce(new Error('offline'));
    await click(button('Unlike'));
    expect(button('Like')).toHaveAttribute('aria-pressed', 'true');
    expect(button('1 like')).toHaveTextContent('1');
    jest.mocked(getRoomMessageLikes).mockResolvedValueOnce({
      count: 1,
      next: null,
      previous: null,
      results: [{created_date: new Date(), id: 1, modified_date: new Date(), self_following: false, user: viewer}],
    });
    await click(button('1 like'));
    expect(getRoomMessageLikes).toHaveBeenCalledWith(7, 12, 1);
    expect(getPostLikes).not.toHaveBeenCalled();
    expect(modalRoot).toHaveTextContent('Bucky');
  });

  it('retries a comment and tip with the same idempotency key, then updates the thread without touching #general', async () => {
    state.manager.activeCommentCurrency = {id: 9, logo: '/coin.png', ticker: 'TNB'};
    const posted: RoomComment = {
      ...reply,
      content: 'Thanks for the advice',
      id: 8,
      price_amount: 5,
      price_currency: state.manager.activeCommentCurrency,
      sender: viewer,
    };
    jest.mocked(createRoomComment).mockRejectedValueOnce(new Error('timeout')).mockResolvedValueOnce(posted);
    onRefreshMessage.mockRejectedValueOnce(new Error('totals unavailable'));
    await render();
    await click(button('Comment'));
    await edit('content', posted.content);
    await edit('price_amount', '5');
    await click(button('Post comment'));
    const first = jest.mocked(createRoomComment).mock.calls[0][2];
    expect(first).toEqual({
      client_id: expect.any(String),
      content: posted.content,
      mentioned_user_ids: [],
      price_amount: 5,
      price_currency: 9,
    });
    expect(container.querySelector('textarea')).toHaveValue(posted.content);
    await click(button('Post comment'));
    expect(createRoomComment).toHaveBeenLastCalledWith(7, 12, first);
    expect(container.querySelector('textarea')).toHaveValue('');
    expect(container.querySelector('[data-comment="8"]')).toHaveTextContent(posted.content);
    expect(container.querySelector('[data-comment="8"]')).toHaveTextContent('5');
    expect(createComment).not.toHaveBeenCalled();
  });

  it('edits and deletes own comments through the channel source and keeps other replies', async () => {
    const own = {...reply, id: 8, sender: viewer};
    jest.mocked(updateRoomComment).mockResolvedValueOnce({...own, content: 'Corrected reply'});
    jest.mocked(deleteRoomComment).mockResolvedValueOnce(undefined);
    await render(room, {...message, comments: [reply, own]});
    await click(button('Comment'));
    await click(button('Edit', container.querySelector('[data-comment="8"]')!));
    await click(button('Save edited comment'));
    expect(updateRoomComment).toHaveBeenCalledWith(7, 12, 8, {content: 'Corrected reply', mentioned_user_ids: [3]});
    expect(container.querySelector('[data-comment="8"]')).toHaveTextContent('Corrected reply');
    await click(button('Delete', container.querySelector('[data-comment="8"]')!));
    expect(deleteRoomComment).toHaveBeenCalledWith(7, 12, 8);
    expect(container.querySelector('[data-comment="8"]')).toBeNull();
    expect(container.querySelector('[data-comment="6"]')).toBeInTheDocument();
    expect(updateComment).not.toHaveBeenCalled();
    expect(deleteComment).not.toHaveBeenCalled();
  });

  it('keeps comments readable for guests and non-members but requires sign-in and joining to interact', async () => {
    state.authentication = {};
    state.self = {id: null};
    mockRequireAuthentication.mockReturnValue(false);
    await render({...room, is_member: false}, message, true);
    await click(button('Comment'));
    expect(container).toHaveTextContent('First reply');
    expect(container.querySelector('textarea')).toBeNull();
    await click(button('Add a comment...'));
    expect(mockRequireAuthentication).toHaveBeenCalledWith('comment on this post');
    await click(button('Like'));
    await click(button('React with 👍'));
    expect(setRoomMessageLike).not.toHaveBeenCalled();
    expect(setRoomMessageReaction).not.toHaveBeenCalled();

    state.authentication = {accessToken: 'token'};
    state.self = viewer;
    mockRequireAuthentication.mockReturnValue(true);
    await render({...room, is_member: false});
    await click(button('Comment'));
    await click(button('Join #bonsai to comment'));
    expect(onJoin).toHaveBeenCalledTimes(1);
    await click(button('React with 👍'));
    expect(setRoomMessageReaction).not.toHaveBeenCalled();
    expect(displayErrorToast).toHaveBeenCalledWith('Join #bonsai to react to this post.');
  });

  it('disables writing while muted, permits deleting own old replies, and hides editing after leaving', async () => {
    const initial = {...message, comments: [{...reply, sender: viewer}]};
    await render({...room, restriction: {expires_date: null, kind: 'mute', reason: 'Off topic'}}, initial);
    await click(button('Comment'));
    expect(container.querySelector('textarea')).toBeNull();
    expect(container).toHaveTextContent('You are muted');
    expect(button('Edit')).toBeUndefined();
    expect(button('Delete')).toBeDefined();
    await click(button('React with 👍'));
    expect(setRoomMessageReaction).not.toHaveBeenCalled();
    await render({...room, is_member: false}, initial);
    expect(button('Edit')).toBeUndefined();
    expect(button('Delete')).toBeUndefined();
  });

  it('clears channel comment drafts and reaction state when navigating to a different channel', async () => {
    await render(room);
    await click(button('Comment'));
    await edit('content', 'Unsent bonsai reply');
    await render({...room, id: 8, name: 'photography'}, {...message, comments: []});
    expect(container).not.toHaveTextContent('First reply');
    await click(button('Comment'));
    expect(container.querySelector('textarea')).toHaveValue('');
    expect(container).not.toHaveTextContent('Unrelated #general reply');
  });
});
