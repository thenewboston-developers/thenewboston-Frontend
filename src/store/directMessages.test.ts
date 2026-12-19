import {Conversation, ConversationsResponse, DirectMessage, DirectMessagesState} from 'types/directMessages';

import reducer, {
  addOutgoingDirectMessage,
  clearDirectMessageTyping,
  directMessageStreamConnected,
  failOutgoingDirectMessage,
  markConversationRead,
  receiveDirectMessage,
  removeDirectMessage,
  removeOutgoingDirectMessage,
  retryOutgoingDirectMessage,
  setDirectMessageConversation,
  setDirectMessageTyping,
  setInbox,
  setThreadPage,
  setTotalUnreadDirectMessageCount,
  updateDirectMessage,
} from './directMessages';

const ADA = 8;
const SELF = 1;

const message = (id: number, changes: Partial<DirectMessage> = {}): DirectMessage => ({
  client_id: null,
  content: `Message ${id}`,
  conversation: 3,
  created_date: '2026-12-18T12:00:00Z',
  edited_date: null,
  id,
  sender: ADA,
  ...changes,
});

const conversation = (changes: Partial<Conversation> = {}): Conversation => ({
  created_date: '2026-12-01T12:00:00Z',
  id: 3,
  is_blocked_by_me: false,
  is_blocked_by_user: false,
  last_message: message(10),
  last_read_message_id: 0,
  unread_count: 1,
  user: {avatar: null, avatar_thumbnail: null, id: ADA, username: 'ada'},
  user_last_read_message_id: 0,
  ...changes,
});

const inboxPage = (results: Conversation[], changes: Partial<ConversationsResponse> = {}): ConversationsResponse => ({
  count: results.length,
  next: null,
  previous: null,
  results,
  unread_count: 0,
  ...changes,
});

const page = (ids: number[], has_more = false, changes: Partial<Conversation> = {}) => ({
  conversation: conversation(changes),
  has_more,
  results: ids.map((id) => message(id)),
});

const initial = (): DirectMessagesState => reducer(undefined, {type: 'init'});
const ids = (state: DirectMessagesState) => state.threads[ADA].messages.map(({id}) => id);

describe('a message that arrives', () => {
  it('is added to the conversation once, however often it arrives', () => {
    const arrival = receiveDirectMessage({conversation: conversation(), message: message(10)});

    const state = reducer(reducer(initial(), arrival), arrival);

    expect(ids(state)).toEqual([10]);
    expect(state.conversations[ADA].last_message?.id).toBe(10);
  });

  it('keeps the messages in the order they were written', () => {
    let state = reducer(initial(), receiveDirectMessage({conversation: conversation(), message: message(12)}));
    state = reducer(state, receiveDirectMessage({conversation: conversation(), message: message(11)}));

    expect(ids(state)).toEqual([11, 12]);
  });

  it('takes the place of the message that was on its way', () => {
    const outgoing = {clientId: 'abc', content: 'Hello', createdDate: '2026-12-18T12:00:00Z', error: null};
    let state = reducer(initial(), addOutgoingDirectMessage({message: outgoing, userId: ADA}));
    const sent = message(11, {client_id: 'abc', content: 'Hello', sender: SELF});

    state = reducer(state, receiveDirectMessage({conversation: conversation({last_message: sent}), message: sent}));

    expect(state.threads[ADA].outgoing).toEqual([]);
    expect(ids(state)).toEqual([11]);
  });

  it('shows that its writer is there and done typing', () => {
    let state = reducer(initial(), setDirectMessageConversation(conversation()));
    state = reducer(state, setDirectMessageTyping({until: 500, userId: ADA}));

    state = reducer(state, receiveDirectMessage({conversation: conversation(), message: message(11)}));

    expect(state.conversations[ADA].user.is_online).toBe(true);
    expect(state.typing).toEqual({});
  });

  it('says nothing about the other member when it is the own one', () => {
    const own = message(11, {sender: SELF});
    let state = reducer(initial(), setDirectMessageTyping({until: 500, userId: ADA}));

    state = reducer(state, receiveDirectMessage({conversation: conversation({last_message: own}), message: own}));

    expect(state.conversations[ADA].user.is_online).toBeUndefined();
    expect(state.typing).toEqual({[ADA]: 500});
  });
});

describe('what the live stream leaves out', () => {
  it('keeps who is connected when a description of the conversation does not say', () => {
    const online = conversation({user: {...conversation().user, is_online: true}});
    let state = reducer(initial(), setInbox({isFirstPage: true, response: inboxPage([online])}));

    state = reducer(state, setDirectMessageConversation(conversation({unread_count: 4})));

    expect(state.conversations[ADA].user.is_online).toBe(true);
    expect(state.conversations[ADA].unread_count).toBe(4);
  });

  it('takes who is connected from the API when it says so', () => {
    const online = conversation({user: {...conversation().user, is_online: true}});
    const offline = conversation({user: {...conversation().user, is_online: false}});
    let state = reducer(initial(), setInbox({isFirstPage: true, response: inboxPage([online])}));

    state = reducer(state, setInbox({isFirstPage: true, response: inboxPage([offline])}));

    expect(state.conversations[ADA].user.is_online).toBe(false);
  });
});

describe('the inbox', () => {
  it('keeps what the live stream brought while a page was read', () => {
    const newer = conversation({last_message: message(12), unread_count: 2});
    let state = reducer(initial(), receiveDirectMessage({conversation: newer, message: message(12)}));

    state = reducer(state, setInbox({isFirstPage: true, response: inboxPage([conversation()], {unread_count: 1})}));

    expect(state.conversations[ADA].last_message?.id).toBe(12);
    expect(state.conversations[ADA].unread_count).toBe(2);
    expect(state.inbox).toEqual({hasMore: false, isLoaded: true, next: null});
  });

  it('shows the message before the latest one once that was deleted while the page was away', () => {
    let state = reducer(initial(), setInbox({isFirstPage: true, response: inboxPage([conversation()])}));
    const before = conversation({last_message: message(9), unread_count: 0});

    state = reducer(state, setInbox({isFirstPage: true, knownLatestId: 10, response: inboxPage([before])}));

    expect(state.conversations[ADA].last_message?.id).toBe(9);
  });

  it('drops a conversation that is gone, but not the one that is open', () => {
    const grace = conversation({id: 4, user: {avatar: null, avatar_thumbnail: null, id: 9, username: 'grace'}});
    let state = reducer(initial(), setInbox({isFirstPage: true, response: inboxPage([conversation(), grace])}));
    state = reducer(state, setThreadPage({isLatest: true, response: page([10]), userId: ADA}));

    state = reducer(state, setInbox({isFirstPage: true, knownLatestId: 10, response: inboxPage([])}));

    expect(Object.keys(state.conversations)).toEqual([String(ADA)]);
  });

  it('keeps the conversations of the pages after the one that is read again', () => {
    const user = (id: number) => ({avatar: null, avatar_thumbnail: null, id, username: `member${id}`});
    const older = conversation({id: 4, last_message: message(5), user: user(9)});
    const gone = conversation({id: 5, last_message: message(11), user: user(10)});
    const next = 'http://api/conversations?page=2';
    let state = reducer(initial(), setInbox({isFirstPage: true, response: inboxPage([conversation(), gone], {next})}));
    state = reducer(state, setInbox({isFirstPage: false, response: inboxPage([older])}));

    const first = inboxPage([conversation({last_message: message(12)}), conversation({id: 6, user: user(11)})], {next});
    state = reducer(state, setInbox({isFirstPage: true, knownLatestId: 11, response: first}));

    expect(Object.keys(state.conversations).sort()).toEqual(['11', '8', '9']);
  });

  it('adds the next page to the ones that are loaded', () => {
    const grace = conversation({id: 4, user: {avatar: null, avatar_thumbnail: null, id: 9, username: 'grace'}});
    const next = 'http://api/conversations?page=2';
    let state = reducer(
      initial(),
      setInbox({isFirstPage: true, response: inboxPage([conversation()], {next, unread_count: 3})}),
    );
    expect(state.inbox).toEqual({hasMore: true, isLoaded: true, next});
    expect(state.totalUnreadCount).toBe(3);

    state = reducer(state, setInbox({isFirstPage: false, response: inboxPage([grace])}));

    expect(Object.keys(state.conversations)).toEqual([String(ADA), '9']);
    expect(state.inbox.hasMore).toBe(false);
  });
});

describe('the pages of a conversation', () => {
  it('clears an unconfirmed transfer on reconnect only when the sender also matches', () => {
    const transfer = {amount: 25, currency: {id: 3, logo: '', ticker: 'TNB'}};
    const pending = {clientId: 'abc', content: '', createdDate: '2026-12-18T12:00:00Z', error: 'Offline', transfer};
    let state = reducer(initial(), addOutgoingDirectMessage({message: pending, userId: ADA}));
    const incoming = message(10, {client_id: 'abc'});
    state = reducer(state, receiveDirectMessage({conversation: conversation(), message: incoming}));
    expect(state.threads[ADA].outgoing).toEqual([pending]);

    const own = message(11, {client_id: 'abc', price_amount: 25, price_currency: transfer.currency, sender: SELF});
    const response = {...page([]), results: [incoming, own]};
    state = reducer(state, setThreadPage({isLatest: true, response, userId: ADA}));
    expect(state.threads[ADA].outgoing).toEqual([]);
    expect(ids(state)).toEqual([10, 11]);
  });

  it('puts older messages before the ones that are loaded', () => {
    let state = reducer(initial(), setThreadPage({isLatest: true, response: page([10, 11], true), userId: ADA}));

    state = reducer(state, setThreadPage({isLatest: false, response: page([8, 9]), userId: ADA}));

    expect(ids(state)).toEqual([8, 9, 10, 11]);
    expect(state.threads[ADA].hasMore).toBe(false);
  });

  it('reads the latest page again without losing what is around it', () => {
    let state = reducer(initial(), setThreadPage({isLatest: true, response: page([10, 11, 12], true), userId: ADA}));
    state = reducer(state, setThreadPage({isLatest: false, response: page([8, 9]), userId: ADA}));
    state = reducer(state, receiveDirectMessage({conversation: conversation(), message: message(15)}));

    // The page was asked for when 12 was the latest message. 11 was deleted meanwhile, 13 and 14 were written, and
    // 15 arrived while the page was on its way.
    const response = page([10, 12, 13, 14], true);
    state = reducer(state, setThreadPage({isLatest: true, knownLatestId: 12, response, userId: ADA}));

    expect(ids(state)).toEqual([8, 9, 10, 12, 13, 14, 15]);
    expect(state.threads[ADA].hasMore).toBe(false);
  });

  it('starts over when the latest page no longer reaches what was loaded', () => {
    let state = reducer(initial(), setThreadPage({isLatest: true, response: page([10, 11]), userId: ADA}));

    state = reducer(state, setThreadPage({isLatest: true, response: page([60, 61], true), userId: ADA}));

    expect(ids(state)).toEqual([60, 61]);
    expect(state.threads[ADA].hasMore).toBe(true);
  });

  it('empties a conversation whose messages were all deleted', () => {
    let state = reducer(initial(), setThreadPage({isLatest: true, response: page([10, 11]), userId: ADA}));

    const response = page([], false, {last_message: null});
    state = reducer(state, setThreadPage({isLatest: true, knownLatestId: 11, response, userId: ADA}));

    expect(ids(state)).toEqual([]);
  });

  it('drops the latest message when it was deleted while the page was away', () => {
    let state = reducer(initial(), setThreadPage({isLatest: true, response: page([10, 11]), userId: ADA}));

    state = reducer(state, setThreadPage({isLatest: true, knownLatestId: 11, response: page([10]), userId: ADA}));

    expect(ids(state)).toEqual([10]);
  });
});

describe('messages that change', () => {
  it('rewrites an edited message where it is shown', () => {
    let state = reducer(initial(), setThreadPage({isLatest: true, response: page([9, 10]), userId: ADA}));
    const edited = message(10, {content: 'Rewritten', edited_date: '2026-12-18T12:05:00Z'});

    state = reducer(state, updateDirectMessage({message: edited}));

    expect(state.threads[ADA].messages[1]).toEqual(edited);
    expect(state.conversations[ADA].last_message).toEqual(edited);
  });

  it('removes a deleted message and shows the one before it in the inbox', () => {
    let state = reducer(initial(), setThreadPage({isLatest: true, response: page([9, 10]), userId: ADA}));

    state = reducer(state, removeDirectMessage({messageId: 10, userId: ADA}));

    expect(ids(state)).toEqual([9]);
    expect(state.conversations[ADA].last_message?.id).toBe(9);
  });

  it('takes the conversation as the live stream describes it after a deletion', () => {
    let state = reducer(initial(), setThreadPage({isLatest: true, response: page([9, 10]), userId: ADA}));
    const after = conversation({last_message: message(9), unread_count: 0});

    state = reducer(state, removeDirectMessage({conversation: after, messageId: 10, userId: ADA}));

    expect(ids(state)).toEqual([9]);
    expect(state.conversations[ADA]).toEqual(after);
  });
});

describe('messages on their way', () => {
  const outgoing = {clientId: 'abc', content: 'Hello', createdDate: '2026-12-18T12:00:00Z', error: null};

  it('keeps a message that was not sent, to try again or discard', () => {
    let state = reducer(initial(), addOutgoingDirectMessage({message: outgoing, userId: ADA}));

    state = reducer(state, failOutgoingDirectMessage({clientId: 'abc', error: 'No connection', userId: ADA}));
    expect(state.threads[ADA].outgoing).toEqual([{...outgoing, error: 'No connection'}]);

    state = reducer(state, retryOutgoingDirectMessage({clientId: 'abc', userId: ADA}));
    expect(state.threads[ADA].outgoing).toEqual([outgoing]);

    state = reducer(state, removeOutgoingDirectMessage({clientId: 'abc', userId: ADA}));
    expect(state.threads[ADA].outgoing).toEqual([]);
  });
});

describe('what is unread', () => {
  it('counts a conversation as read at once', () => {
    let state = reducer(initial(), setDirectMessageConversation(conversation({unread_count: 3})));
    state = reducer(state, setTotalUnreadDirectMessageCount(5));

    state = reducer(state, markConversationRead(ADA));

    expect(state.conversations[ADA].unread_count).toBe(0);
    expect(state.totalUnreadCount).toBe(2);
  });

  it('leaves the count alone for a conversation with nothing unread', () => {
    let state = reducer(initial(), setTotalUnreadDirectMessageCount(5));

    state = reducer(state, markConversationRead(ADA));

    expect(state.totalUnreadCount).toBe(5);
  });
});

describe('typing', () => {
  it('ends when its time is up, unless the member was heard from again', () => {
    let state = reducer(initial(), setDirectMessageTyping({until: 500, userId: ADA}));
    state = reducer(state, setDirectMessageTyping({until: 900, userId: ADA}));

    state = reducer(state, clearDirectMessageTyping({until: 500, userId: ADA}));
    expect(state.typing).toEqual({[ADA]: 900});

    state = reducer(state, clearDirectMessageTyping({until: 900, userId: ADA}));
    expect(state.typing).toEqual({});
  });
});

it('counts each time the live stream connects', () => {
  const state = reducer(reducer(initial(), directMessageStreamConnected()), directMessageStreamConnected());

  expect(state.syncCount).toBe(2);
});
