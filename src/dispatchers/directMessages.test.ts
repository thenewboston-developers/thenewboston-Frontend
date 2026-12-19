import {getConversations, getMessages, markRead, sendMessage} from 'api/directMessages';
import {hideChatBubble} from 'store/chatBubbles';
import {
  addOutgoingDirectMessage,
  failOutgoingDirectMessage,
  markConversationRead,
  receiveDirectMessage,
  retryOutgoingDirectMessage,
  setDirectMessageConversation,
  setInbox,
  setThreadPage,
  setTotalUnreadDirectMessageCount,
} from 'store/directMessages';

import {
  getConversations as loadConversations,
  getThread,
  readConversation,
  retryDirectMessage,
  sendDirectMessage,
} from './directMessages';

let mockState: {directMessages: any; self?: {id: number}} = {directMessages: {}};
jest.mock('api/directMessages', () => ({
  getConversations: jest.fn(),
  getMessages: jest.fn(),
  markRead: jest.fn(),
  sendMessage: jest.fn(),
}));
jest.mock('store', () => ({store: {getState: () => mockState}}));
jest.mock('utils/directMessages', () => ({
  ...jest.requireActual('utils/directMessages'),
  createClientId: jest.fn(),
}));

const {createClientId} = jest.requireMock('utils/directMessages');

const ADA = 8;
const NOW = new Date('2026-12-18T12:00:00Z');

const conversation = (lastId: number) => ({last_message: {id: lastId}, user: {id: ADA}});
const outgoing = (clientId: string, content: string, error: string | null = null) => ({
  clientId,
  content,
  createdDate: NOW.toISOString(),
  error,
});

const run = async (thunk: (dispatch: any) => unknown) => {
  const dispatch: jest.Mock = jest.fn((action: unknown) => (typeof action === 'function' ? action(dispatch) : action));
  await thunk(dispatch);
  return dispatch.mock.calls.map(([action]) => action).filter((action) => typeof action !== 'function');
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.setSystemTime(NOW);
  mockState = {
    directMessages: {conversations: {}, inbox: {hasMore: false, isLoaded: false, next: null}, threads: {}},
  };
});
afterEach(() => jest.useRealTimers());

describe('sending a message', () => {
  it('shows the message at once and puts the sent one in its place', async () => {
    createClientId.mockReturnValue('abc');
    const sent = {conversation: conversation(41), message: {client_id: 'abc', id: 41}};
    (sendMessage as jest.Mock).mockResolvedValue(sent);

    expect(await run(sendDirectMessage(ADA, 'Hello'))).toEqual([
      addOutgoingDirectMessage({message: outgoing('abc', 'Hello'), userId: ADA}),
      receiveDirectMessage(sent as never),
    ]);
    expect(sendMessage).toHaveBeenCalledWith(ADA, {client_id: 'abc', content: 'Hello'});
  });

  it('keeps a message that was refused, with what the API said about it', async () => {
    createClientId.mockReturnValue('abc');
    const refusal = {response: {data: {message: 'You cannot send messages to this member.'}}};
    (sendMessage as jest.Mock).mockRejectedValue(refusal);

    expect(await run(sendDirectMessage(ADA, 'Hello'))).toEqual([
      addOutgoingDirectMessage({message: outgoing('abc', 'Hello'), userId: ADA}),
      failOutgoingDirectMessage({clientId: 'abc', error: 'You cannot send messages to this member.', userId: ADA}),
    ]);
  });

  it('sends the messages of a conversation one after the other, in the order they were written', async () => {
    const order: string[] = [];
    let finishFirst: (value: object) => void = () => undefined;
    (sendMessage as jest.Mock).mockImplementation((_userId, {content}) => {
      order.push(content);
      if (content !== 'First') return Promise.resolve({conversation: conversation(42), message: {id: 42}});
      return new Promise((resolve) => {
        finishFirst = resolve;
      });
    });
    const dispatch = jest.fn();
    createClientId.mockReturnValueOnce('one').mockReturnValueOnce('two');

    const first = sendDirectMessage(ADA, 'First')(dispatch);
    const second = sendDirectMessage(ADA, 'Second')(dispatch);
    await Promise.resolve();
    expect(order).toEqual(['First']);

    finishFirst({conversation: conversation(41), message: {id: 41}});
    await Promise.all([first, second]);
    expect(order).toEqual(['First', 'Second']);
  });

  it('retries an unconfirmed transfer with the exact same currency, amount and id', async () => {
    const transfer = {amount: 25, currency: {id: 3, logo: '', ticker: 'TNB'}};
    const pending = {...outgoing('abc', ''), transfer};
    createClientId.mockReturnValue('abc');
    (sendMessage as jest.Mock).mockRejectedValueOnce(new Error('offline'));

    const actions = await run(sendDirectMessage(ADA, '', transfer));
    expect(actions[0]).toEqual(addOutgoingDirectMessage({message: pending, userId: ADA}));
    expect(actions[1].payload.error).toContain('Transfer unconfirmed');
    mockState.directMessages.threads[ADA] = {outgoing: [{...pending, error: actions[1].payload.error}]};
    (sendMessage as jest.Mock).mockResolvedValueOnce({conversation: conversation(41), message: {id: 41}});
    await run(retryDirectMessage(ADA, 'abc'));

    const payload = {client_id: 'abc', content: '', price_amount: 25, price_currency: 3};
    expect((sendMessage as jest.Mock).mock.calls).toEqual([
      [ADA, payload],
      [ADA, payload],
    ]);
  });

  it('never charges a different account when a transfer is queued', async () => {
    mockState.self = {id: 1};
    const transfer = {amount: 25, currency: {id: 3, logo: '', ticker: 'TNB'}};
    const result = run(sendDirectMessage(ADA, 'Thanks', transfer));
    mockState.self = {id: 2};
    await result;
    expect(sendMessage).not.toHaveBeenCalled();
  });

  it('tries a message again under the same id, so it cannot arrive twice', async () => {
    mockState.directMessages.threads[ADA] = {outgoing: [outgoing('abc', 'Hello', 'No connection')]};
    const sent = {conversation: conversation(41), message: {client_id: 'abc', id: 41}};
    (sendMessage as jest.Mock).mockResolvedValue(sent);

    expect(await run(retryDirectMessage(ADA, 'abc'))).toEqual([
      retryOutgoingDirectMessage({clientId: 'abc', userId: ADA}),
      receiveDirectMessage(sent as never),
    ]);
    expect(sendMessage).toHaveBeenCalledWith(ADA, {client_id: 'abc', content: 'Hello'});
  });
});

describe('reading what is there', () => {
  it('tells the inbox which message was the latest when it asked', async () => {
    mockState.directMessages.conversations = {[ADA]: conversation(41), 9: {last_message: null}};
    const response = {count: 0, next: null, previous: null, results: [], unread_count: 0};
    (getConversations as jest.Mock).mockResolvedValue(response);

    expect(await run(loadConversations())).toEqual([setInbox({isFirstPage: true, knownLatestId: 41, response})]);
    expect(getConversations).toHaveBeenCalledWith(undefined);
  });

  it('reads the next page of the inbox only when there is one', async () => {
    expect(await run(loadConversations(false))).toEqual([]);
    expect(getConversations).not.toHaveBeenCalled();

    mockState.directMessages.inbox.next = 'http://api/conversations?page=2';
    const response = {count: 0, next: null, previous: null, results: [], unread_count: 0};
    (getConversations as jest.Mock).mockResolvedValue(response);

    expect(await run(loadConversations(false))).toEqual([setInbox({isFirstPage: false, knownLatestId: 0, response})]);
    expect(getConversations).toHaveBeenCalledWith('http://api/conversations?page=2');
  });

  it('reads the latest messages of a conversation, or the ones before a message', async () => {
    mockState.directMessages.conversations = {[ADA]: conversation(41)};
    mockState.directMessages.threads = {[ADA]: {messages: [{id: 30}, {id: 40}]}};
    const response = {conversation: conversation(41), has_more: false, results: []};
    (getMessages as jest.Mock).mockResolvedValue(response);

    expect(await run(getThread(ADA))).toEqual([
      setThreadPage({isLatest: true, knownLatestId: 41, response: response as never, userId: ADA}),
    ]);
    expect(getMessages).toHaveBeenLastCalledWith(ADA, {});

    expect(await run(getThread(ADA, 30))).toEqual([
      setThreadPage({isLatest: false, knownLatestId: 41, response: response as never, userId: ADA}),
    ]);
    expect(getMessages).toHaveBeenLastCalledWith(ADA, {before: 30});
  });

  it('shows a conversation as read at once and takes the counts from the API', async () => {
    const read = {conversation: conversation(41), unread_count: 2};
    (markRead as jest.Mock).mockResolvedValue(read);

    expect(await run(readConversation(ADA))).toEqual([
      hideChatBubble('directMessage:8'),
      markConversationRead(ADA),
      setDirectMessageConversation(read.conversation as never),
      setTotalUnreadDirectMessageCount(2),
    ]);
  });
});

it('does not expose private notes to another signed-in member when the session changes mid-request', async () => {
  mockState.self = {id: 1};
  (getMessages as jest.Mock).mockResolvedValue({conversation: conversation(1), results: [{content: 'Private'}]});
  (getConversations as jest.Mock).mockResolvedValue({results: [conversation(1)]});
  const inbox = run(loadConversations());
  const notes = run(getThread(1));
  const send = run(sendDirectMessage(1, 'Personal note'));
  mockState.self = {id: 2};
  expect(await inbox).toEqual([]);
  expect(await notes).toEqual([]);
  await send;
  expect(sendMessage).not.toHaveBeenCalled();
});
