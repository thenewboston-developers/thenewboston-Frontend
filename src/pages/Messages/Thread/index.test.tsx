import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Provider} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';
import {configureStore} from '@reduxjs/toolkit';

import {readConversation} from 'dispatchers/directMessages';
import directMessages, {setDirectMessageTyping, setThreadPage} from 'store/directMessages';
import {DirectMessage} from 'types/directMessages';

import Thread from './index';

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
jest.mock('dispatchers/directMessages', () => ({readConversation: jest.fn()}));
jest.mock('hooks', () => ({useIsMobile: () => false}));
jest.mock('modals/ConfirmationModal', () => ({message}: {message: string}) => <div role="dialog">{message}</div>);
jest.mock('../useDirectMessageSync', () => () => undefined);
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const message: DirectMessage = {
  client_id: null,
  content: 'A new idea',
  conversation: 10,
  created_date: '2026-12-18T10:00:00Z',
  edited_date: null,
  id: 100,
  sender: 1,
};

describe('Thread', () => {
  let container: HTMLDivElement;
  let root: Root;

  const click = async (name: string) =>
    act(async () =>
      Array.from(container.querySelectorAll('button'))
        .find((button) => button.textContent === name)!
        .click(),
    );

  const render = async (userId: number, messages: DirectMessage[] = []) => {
    const store = configureStore({reducer: {directMessages, self: () => ({id: 1})}});
    store.dispatch(
      setThreadPage({
        isLatest: true,
        response: {
          conversation: {
            created_date: message.created_date,
            id: message.conversation,
            is_blocked_by_me: false,
            is_blocked_by_user: false,
            last_message: messages[0] ?? null,
            last_read_message_id: 0,
            unread_count: 0,
            user: {avatar: null, avatar_thumbnail: null, id: userId, is_online: true, username: 'ada'},
            user_last_read_message_id: message.id,
          },
          has_more: false,
          results: messages,
        },
        userId,
      }),
    );
    store.dispatch(setDirectMessageTyping({until: Date.now() + 6000, userId}));
    await act(async () =>
      root.render(
        <Provider store={store}>
          <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
            <Thread userId={userId} />
          </MemoryRouter>
        </Provider>,
      ),
    );
  };

  beforeEach(() => {
    container = document.createElement('div');
    root = createRoot(container);
  });

  afterEach(() => act(() => root.unmount()));

  it('identifies a private space without profile, block or typing controls before the first note', async () => {
    await render(1);
    expect(container.querySelector('header')).toHaveTextContent('Saved messages');
    expect(container).toHaveTextContent('Only you');
    expect(container).toHaveTextContent('Message yourself');
    expect(container).not.toHaveTextContent(/Block|Typing|Online|View profile/);
    expect(container.querySelector('[href="/profile/1"]')).toBeNull();
  });

  it('offers editing and deleting own notes without read receipts', async () => {
    await render(1, [message]);
    expect(container).toHaveTextContent(message.content);
    expect(container).not.toHaveTextContent(/Seen|Sent/);
    expect(readConversation).not.toHaveBeenCalled();
    await click('Edit');
    expect(container.querySelector('[aria-label="Edit message"]')).toHaveValue(message.content);
    await click('Cancel');
    await click('Delete');
    expect(container.querySelector('[role="dialog"]')).toHaveTextContent('saved message');
  });

  it('retains typing, blocking and read receipts in a conversation with someone else', async () => {
    await render(2, [message]);
    expect(container).toHaveTextContent('Block ada');
    expect(container).toHaveTextContent('Typing…');
    expect(container).toHaveTextContent('Seen');
    expect(container).not.toHaveTextContent('Saved messages');
  });
});
