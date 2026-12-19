import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Provider} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';
import {configureStore} from '@reduxjs/toolkit';

import {getConversations} from 'dispatchers/directMessages';
import directMessages, {
  directMessageStreamConnected,
  removeDirectMessage,
  setDirectMessageTyping,
  setInbox,
} from 'store/directMessages';
import {Conversation} from 'types/directMessages';

import {getInboxTime} from '../utils';

import Inbox from './index';

jest.mock('dispatchers/directMessages', () => ({getConversations: jest.fn()}));
jest.mock('../NewMessage', () => () => <aside>Pick a member</aside>);
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const conversation = (userId: number, username: string, changes: Partial<Conversation> = {}): Conversation => ({
  created_date: '2026-12-18T10:00:00Z',
  id: userId,
  is_blocked_by_me: false,
  is_blocked_by_user: false,
  last_message: {
    client_id: `client-${userId}`,
    content: `Hello from ${username}`,
    conversation: userId,
    created_date: '2026-12-18T10:00:00Z',
    edited_date: null,
    id: userId * 10,
    sender: userId,
  },
  last_read_message_id: 0,
  unread_count: 0,
  user: {avatar: null, avatar_thumbnail: null, id: userId, is_online: false, username},
  user_last_read_message_id: 0,
  ...changes,
});

const makeStore = () =>
  configureStore({reducer: {directMessages, self: () => ({avatar: '/me.png', id: 1, username: 'alex'})}});

describe('Inbox', () => {
  let container: HTMLDivElement;
  let onCompose: jest.Mock;
  let onDialog: jest.Mock;
  let root: Root;
  let store: ReturnType<typeof makeStore>;

  const button = (name: string) =>
    Array.from(container.querySelectorAll('button')).find(
      (element) => element.textContent?.trim() === name || element.getAttribute('aria-label') === name,
    )!;
  const list = (...results: Conversation[]) =>
    act(async () => {
      store.dispatch(setInbox({isFirstPage: true, response: {count: results.length, next: null, results} as never}));
    });
  const render = (activeUserId: number | null = null, isComposing = false, isSaved = false) =>
    act(async () =>
      root.render(
        <Provider store={store}>
          <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
            <Inbox
              activeRoomId={null}
              activeUserId={activeUserId}
              isComposing={isComposing}
              isGeneral={!activeUserId && !isSaved}
              isSaved={isSaved}
              listFailed={false}
              onCompose={onCompose}
              onDialog={onDialog}
              onRetry={jest.fn()}
              rooms={[]}
            />
          </MemoryRouter>
        </Provider>,
      ),
    );
  const rows = () => Array.from(container.querySelectorAll('a[data-direct-message]'));
  const selfRow = () => container.querySelector('a[data-direct-message][href="/messages/1"]');

  beforeEach(() => {
    jest.useFakeTimers();
    jest.mocked(getConversations).mockImplementation(() => () => Promise.resolve() as never);
    onCompose = jest.fn();
    onDialog = jest.fn();
    store = makeStore();
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    jest.useRealTimers();
  });

  it('reads the conversations once the live stream is there, and again each time it reconnects', async () => {
    await render();
    expect(getConversations).not.toHaveBeenCalled();
    expect(container.querySelector('[role="status"]')).not.toBeNull();

    await act(async () => store.dispatch(directMessageStreamConnected()));
    expect(getConversations).toHaveBeenCalledTimes(1);

    await act(async () => store.dispatch(directMessageStreamConnected()));
    expect(getConversations).toHaveBeenCalledTimes(2);
  });

  it('does not wait long for a live stream that does not come', async () => {
    await render();

    await act(async () => jest.advanceTimersByTime(1500));

    expect(getConversations).toHaveBeenCalledTimes(1);
  });

  it('lists the conversation written in last first, with what was written and what is unread', async () => {
    await render(3);
    await list(
      conversation(2, 'ada', {unread_count: 120}),
      conversation(3, 'grace', {
        last_message: {...conversation(3, 'grace').last_message!, content: 'See you then', sender: 1},
      }),
    );

    expect(rows().map((row) => row.getAttribute('href'))).toEqual(['/messages/1', '/messages/3', '/messages/2']);
    expect(rows()[1]).toHaveTextContent('You: See you then');
    expect(rows()[1].getAttribute('aria-current')).toBe('page');
    expect(rows()[2]).toHaveTextContent('Hello from ada');
    expect(rows()[2].querySelector('[aria-label="120 unread"]')).toHaveTextContent('99+');
    expect(rows()[2].getAttribute('aria-current')).toBeNull();
  });

  it('separates Saved from the personal DM before any messages exist', async () => {
    await render(null, false, true);
    expect(container.querySelector('a[href="/"]')).toHaveTextContent('general');
    expect(container.querySelector('a')).toHaveAttribute('href', '/messages/saved');
    expect(container.querySelector('[aria-current="page"]')).toHaveTextContent(/^Saved$/);
    expect(selfRow()).toHaveTextContent(/^alex \(you\)$/);
    expect(selfRow()?.querySelector('img')).toHaveAttribute('src', '/me.png');
    expect(selfRow()).not.toHaveAttribute('aria-current');
    await render(1);
    expect(selfRow()).toHaveAttribute('aria-current', 'page');
    expect(container.querySelector('a[href="/messages/saved"]')).not.toHaveAttribute('aria-current');
  });

  it('shows just one personal DM in chronological order with its latest message and timestamp', async () => {
    await render(1);
    const mine = conversation(1, 'alex');
    await list(mine, conversation(2, 'ada'));
    expect(rows().map((row) => row.getAttribute('href'))).toEqual(['/messages/2', '/messages/1']);
    expect(selfRow()).toHaveTextContent('alex (you)');
    expect(selfRow()).toHaveTextContent('Hello from alex');
    expect(selfRow()).toHaveTextContent(getInboxTime(mine.last_message!.created_date));
    expect(selfRow()?.querySelector('img')).toHaveAttribute('src', '/me.png');
    expect(selfRow()).toHaveAttribute('aria-current', 'page');
    await act(async () => store.dispatch(setDirectMessageTyping({until: Date.now() + 6000, userId: 1})));
    expect(selfRow()).not.toHaveTextContent('Typing…');
    expect(selfRow()?.querySelector('[aria-label="Online"]')).toBeNull();
    await act(async () => store.dispatch(removeDirectMessage({messageId: mine.last_message!.id, userId: 1})));
    expect(selfRow()).toHaveTextContent(/^alex \(you\)$/);
  });

  it('offers separate controls to start a direct chat, invite a group or create and browse channels', async () => {
    await render();
    await act(async () => {
      button('Browse channels').click();
      button('Create channel').click();
      button('Create group chat').click();
      button('New direct message').click();
    });
    expect(onDialog.mock.calls).toEqual([['browse'], ['channel'], ['group']]);
    expect(onCompose).toHaveBeenCalledWith(true);
  });

  it('shows who is connected and who is typing', async () => {
    await render();
    await list(conversation(2, 'ada', {user: {...conversation(2, 'ada').user, is_online: true}}));
    expect(rows()[1].querySelector('[aria-label="Online"]')).not.toBeNull();

    await act(async () => store.dispatch(setDirectMessageTyping({until: Date.now() + 6000, userId: 2})));
    expect(rows()[1]).toHaveTextContent('Typing…');
    expect(rows()[1]).not.toHaveTextContent('Hello from ada');
  });

  it('invites a member without conversations to write the first message', async () => {
    await render();
    await list();

    expect(selfRow()).toHaveTextContent('alex (you)');
    expect(container).not.toHaveTextContent('No direct messages yet');
    await act(async () => button('Write a message').click());
    expect(onCompose).toHaveBeenCalledWith(true);
  });

  it('says so when the conversations could not be read, and tries again when asked', async () => {
    jest.mocked(getConversations).mockImplementation(() => () => Promise.reject(new Error('offline')) as never);
    await render();
    await act(async () => jest.advanceTimersByTime(1500));
    expect(container).toHaveTextContent('Your messages could not be loaded.');

    jest.mocked(getConversations).mockImplementation(() => () => Promise.resolve() as never);
    await act(async () => button('Try again').click());
    expect(getConversations).toHaveBeenCalledTimes(2);
    expect(container).not.toHaveTextContent('Your messages could not be loaded.');
  });

  it('makes way for picking a member to write to', async () => {
    await render(null, true);

    expect(container).toHaveTextContent('Pick a member');
    expect(container).not.toHaveTextContent('Messages');
  });
});
