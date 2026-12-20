import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {Provider} from 'react-redux';
import {MemoryRouter} from 'react-router-dom';
import {configureStore} from '@reduxjs/toolkit';

import {readConversation, sendDirectMessage} from 'dispatchers/directMessages';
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
jest.mock('api/postImages', () => ({createPostImage: jest.fn()}));
jest.mock('api/rooms', () => ({createRoomImage: jest.fn()}));
jest.mock('components/EmojiPicker', () => () => null);
jest.mock('components/SaveButton');
jest.mock('dispatchers/directMessages', () => ({readConversation: jest.fn(), sendDirectMessage: jest.fn()}));
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: () => () => Promise.resolve([mockWallet])}));
jest.mock('hooks', () => ({useIsMobile: () => false}));
jest.mock('modals/ConfirmationModal', () => ({message}: {message: string}) => <div role="dialog">{message}</div>);
jest.mock('../useDirectMessageSync', () => () => undefined);
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const mockWallet = {balance: 40, currency: {id: 7, logo: '', ticker: 'TNB'}, id: 3};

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
    const store = configureStore({
      reducer: {
        directMessages,
        manager: () => ({activeWallet: mockWallet}),
        self: () => ({avatar: '/me.png', id: 1, username: 'alex'}),
        wallets: () => ({wallets: {[mockWallet.id]: mockWallet}}),
      },
    });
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
            user: {
              avatar: null,
              avatar_thumbnail: null,
              id: userId,
              is_online: true,
              username: userId === 1 ? 'alex' : 'ada',
            },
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
    expect(container.querySelector('header')).toHaveTextContent('alex (you)');
    expect(container.querySelector('header img')).toHaveAttribute('src', '/me.png');
    expect(container.querySelector('[role="log"]')).toHaveAttribute('aria-label', 'Conversation with alex (you)');
    expect(container).toHaveTextContent('Only you can read this conversation.');
    expect(container.querySelector('[aria-label="Send coins"]')).toBeNull();
    expect(container).not.toHaveTextContent('Saved messages');
    expect(container).not.toHaveTextContent(/Block|Typing|Online|View profile/);
    expect(container.querySelector('[href="/profile/1"]')).toBeNull();
  });

  it('offers editing and deleting own notes without read receipts', async () => {
    await render(1, [message]);
    expect(container).toHaveTextContent(message.content);
    expect(container.querySelector('[data-save="direct_message:100"]')).not.toBeNull();
    expect(container).not.toHaveTextContent(/Seen|Sent/);
    expect(readConversation).not.toHaveBeenCalled();
    await click('Edit');
    expect(container.querySelector('[aria-label="Edit message"]')).toHaveValue(message.content);
    await click('Cancel');
    await click('Delete');
    expect(container.querySelector('[role="dialog"]')).toHaveTextContent('This permanently deletes your message.');
  });

  it('dispatches a private transfer to the member of the open thread', async () => {
    const modal = document.createElement('div');
    modal.id = 'modal-root';
    document.body.appendChild(modal);
    try {
      jest.mocked(sendDirectMessage).mockImplementation(() => () => Promise.resolve());
      await render(2);
      await act(async () => container.querySelector<HTMLButtonElement>('button[aria-label="Send coins"]')!.click());
      const input = modal.querySelector('input')!;
      await act(async () => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '15');
        input.dispatchEvent(new Event('input', {bubbles: true}));
      });
      expect(modal).toHaveTextContent('Send 15 TNB to @ada?');
      const confirm = Array.from(modal.querySelectorAll('button')).find(
        (button) => button.textContent === 'Send coins',
      )!;
      await act(async () => confirm.click());
      expect(sendDirectMessage).toHaveBeenCalledTimes(1);
      expect(sendDirectMessage).toHaveBeenCalledWith(2, '', {amount: 15, currency: mockWallet.currency});
    } finally {
      modal.remove();
    }
  });

  it('heads the messages of both members alike, with their avatar and name', async () => {
    jest.mocked(readConversation).mockImplementation(() => () => Promise.resolve());
    await render(2, [
      {...message, id: 99, sender: 2},
      {...message, created_date: '2026-12-18T10:30:00Z'},
    ]);
    const incoming = container.querySelector('[data-message="99"]')!;
    const own = container.querySelector('[data-message="100"]')!;
    expect(incoming.querySelectorAll('a[href="/profile/2"]')).toHaveLength(2);
    expect(incoming).toHaveTextContent('ada');
    expect(own.querySelector('a[href="/profile/1"] img')).toHaveAttribute('src', '/me.png');
    expect(own).toHaveTextContent('alex');
  });

  it('retains typing, blocking and read receipts in a conversation with someone else', async () => {
    await render(2, [message]);
    expect(container).toHaveTextContent('Block ada');
    expect(container).toHaveTextContent('Typing…');
    expect(container).toHaveTextContent('Seen');
    expect(container).not.toHaveTextContent('Saved messages');
  });
});
