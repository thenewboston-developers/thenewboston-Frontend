import {createSlice, PayloadAction} from '@reduxjs/toolkit';

import {DIRECT_MESSAGES} from 'constants/store';
import {
  Conversation,
  ConversationMessagesResponse,
  ConversationsResponse,
  DirectMessage,
  DirectMessagesState,
  DirectMessageThread,
  OutgoingDirectMessage,
} from 'types/directMessages';

const initialState: DirectMessagesState = {
  conversations: {},
  inbox: {hasMore: false, isLoaded: false, next: null},
  syncCount: 0,
  threads: {},
  totalUnreadCount: 0,
  typing: {},
};

const getThread = (state: DirectMessagesState, userId: number): DirectMessageThread => {
  if (!state.threads[userId]) state.threads[userId] = {hasMore: false, isLoaded: false, messages: [], outgoing: []};
  return state.threads[userId];
};

const mergeMessages = (...lists: DirectMessage[][]): DirectMessage[] => {
  const byId = new Map<number, DirectMessage>();
  lists.forEach((list) => list.forEach((message) => byId.set(message.id, message)));
  return Array.from(byId.values()).sort((a, b) => a.id - b.id);
};

/**
 * Takes over a conversation as the API describes it. Who is connected is kept when the description leaves it out.
 *
 * A description that was asked for can be older than what the live stream brought while it was on its way. Such a
 * request says with `knownLatestId` which message was the latest when it asked: when the page knows a later one by
 * now, only what the description says about the other member is taken.
 */
const setConversation = (state: DirectMessagesState, conversation: Conversation, knownLatestId?: number) => {
  const key = conversation.user.id;
  const known: Conversation | undefined = state.conversations[key];
  const isOnline = conversation.user.is_online ?? known?.user.is_online;
  const user = {...conversation.user, ...(isOnline === undefined ? {} : {is_online: isOnline})};
  const isOlder =
    knownLatestId !== undefined &&
    (known?.last_message?.id ?? 0) > Math.max(conversation.last_message?.id ?? 0, knownLatestId);
  state.conversations[key] = isOlder ? {...known, user} : {...conversation, user};
};

const directMessages = createSlice({
  initialState,
  name: DIRECT_MESSAGES,
  reducers: {
    addOutgoingDirectMessage: (state, {payload}: PayloadAction<{message: OutgoingDirectMessage; userId: number}>) => {
      getThread(state, payload.userId).outgoing.push(payload.message);
    },
    // The time a member counts as typing is up, unless they were heard from again in the meantime
    clearDirectMessageTyping: (state, {payload}: PayloadAction<{until: number; userId: number}>) => {
      if (state.typing[payload.userId] === payload.until) delete state.typing[payload.userId];
    },
    directMessageStreamConnected: (state) => {
      state.syncCount += 1;
    },
    // The request did not get through, or was refused. The message waits for the member to try again or discard it.
    failOutgoingDirectMessage: (state, {payload}: PayloadAction<{clientId: string; error: string; userId: number}>) => {
      const message = getThread(state, payload.userId).outgoing.find(({clientId}) => clientId === payload.clientId);
      if (message) message.error = payload.error;
    },
    // Shown as read at once. The API confirms it a moment later, with the count for the badge.
    markConversationRead: (state, {payload}: PayloadAction<number>) => {
      const conversation = state.conversations[payload];
      if (!conversation?.unread_count) return;
      state.totalUnreadCount = Math.max(0, state.totalUnreadCount - conversation.unread_count);
      conversation.unread_count = 0;
    },
    // A message arrived, written by either member. It can arrive twice: as the answer to the request that sent it,
    // and over the live stream.
    receiveDirectMessage: (state, {payload}: PayloadAction<{conversation: Conversation; message: DirectMessage}>) => {
      const {conversation, message} = payload;
      const userId = conversation.user.id;
      const thread = getThread(state, userId);
      setConversation(state, conversation);
      thread.messages = mergeMessages(thread.messages, [message]);
      // Plain messages can be notes to oneself. Only our own receipt can confirm a pending transfer.
      thread.outgoing = thread.outgoing.filter(
        ({clientId, transfer}) => clientId !== message.client_id || (!!transfer && message.sender === userId),
      );

      // Whoever writes is there, and done typing
      if (message.sender === userId) {
        state.conversations[userId].user.is_online = true;
        delete state.typing[userId];
      }
    },
    // Told by the live stream, with the conversation as it is now, or by the page that deleted the message itself
    removeDirectMessage: (
      state,
      {payload}: PayloadAction<{conversation?: Conversation; messageId: number; userId: number}>,
    ) => {
      const {conversation, messageId, userId} = payload;
      const thread = getThread(state, userId);
      thread.messages = thread.messages.filter(({id}) => id !== messageId);

      if (conversation) {
        setConversation(state, conversation);
      } else if (state.conversations[userId]?.last_message?.id === messageId) {
        state.conversations[userId].last_message = thread.messages[thread.messages.length - 1] ?? null;
      }
    },
    removeOutgoingDirectMessage: (state, {payload}: PayloadAction<{clientId: string; userId: number}>) => {
      const thread = getThread(state, payload.userId);
      thread.outgoing = thread.outgoing.filter(({clientId}) => clientId !== payload.clientId);
    },
    retryOutgoingDirectMessage: (state, {payload}: PayloadAction<{clientId: string; userId: number}>) => {
      const message = getThread(state, payload.userId).outgoing.find(({clientId}) => clientId === payload.clientId);
      if (message) message.error = null;
    },
    setConversation: (state, {payload}: PayloadAction<Conversation>) => {
      setConversation(state, payload);
    },
    setDirectMessageTyping: (state, {payload}: PayloadAction<{until: number; userId: number}>) => {
      state.typing[payload.userId] = payload.until;
      const conversation = state.conversations[payload.userId];
      if (conversation) conversation.user.is_online = true;
    },
    // A page of the inbox. Reading the first page again also drops the conversations that should be on it and are
    // not, which are the ones that are gone. `knownLatestId` is the latest message the inbox had when it asked.
    setInbox: (
      state,
      {payload}: PayloadAction<{isFirstPage: boolean; knownLatestId?: number; response: ConversationsResponse}>,
    ) => {
      const {isFirstPage, knownLatestId = 0, response} = payload;

      if (isFirstPage) {
        const lastIds = response.results.map(({last_message}) => last_message?.id ?? 0);
        const listed = new Set(response.results.map(({user}) => String(user.id)));
        const newestId = Math.max(0, ...lastIds);
        // Without a next page the list is complete, and every conversation is in its range
        const oldestId = response.next ? Math.min(...lastIds) : 0;

        Object.keys(state.conversations).forEach((key) => {
          const lastId = state.conversations[key].last_message?.id ?? 0;
          // What an open conversation shows stays, whether it has begun or not. So does what the live stream brought
          // while the page was on its way, and what belongs to the pages after this one.
          const isNewer = lastId > newestId && lastId > knownLatestId;
          if (listed.has(key) || state.threads[key]?.isLoaded || isNewer || lastId < oldestId) return;
          delete state.conversations[key];
        });
      }

      response.results.forEach((conversation) => setConversation(state, conversation, knownLatestId));
      state.inbox = {hasMore: !!response.next, isLoaded: true, next: response.next};
      state.totalUnreadCount = response.unread_count;
    },
    // A page of a conversation: the latest messages, or the ones before those that are loaded. `knownLatestId` is
    // the latest message the page had when it asked for the latest ones.
    setThreadPage: (
      state,
      {
        payload,
      }: PayloadAction<{
        isLatest: boolean;
        knownLatestId?: number;
        response: ConversationMessagesResponse;
        userId: number;
      }>,
    ) => {
      const {isLatest, knownLatestId = 0, response, userId} = payload;
      const thread = getThread(state, userId);
      setConversation(state, response.conversation, knownLatestId);

      if (isLatest) {
        // Read again from the latest message. What the page covers is replaced, so a message deleted meanwhile goes.
        // What the live stream brought while the page was on its way stays. Older messages that were loaded stay as
        // well, unless so much was written meanwhile that the page no longer reaches them.
        const firstId = response.results[0]?.id;
        const lastId = response.results[response.results.length - 1]?.id ?? 0;
        const reachesLoaded =
          !response.has_more || thread.messages.some(({id}) => firstId !== undefined && id >= firstId);
        const older = thread.messages.filter(({id}) => reachesLoaded && firstId !== undefined && id < firstId);
        const newer = thread.messages.filter(({id}) => id > lastId && id > knownLatestId);
        thread.hasMore = older.length ? thread.hasMore : response.has_more;
        thread.messages = mergeMessages(older, response.results, newer);
      } else {
        thread.hasMore = response.has_more;
        thread.messages = mergeMessages(response.results, thread.messages);
      }

      // A reconnect can be the first confirmation of a transfer if both the response and socket event were lost.
      if (thread.outgoing.length) {
        const confirmed = new Set(
          response.results.filter(({sender}) => sender !== userId).map(({client_id}) => client_id),
        );
        thread.outgoing = thread.outgoing.filter(({clientId}) => !confirmed.has(clientId));
      }
      thread.isLoaded = true;
    },
    setTotalUnreadDirectMessageCount: (state, {payload}: PayloadAction<number>) => {
      state.totalUnreadCount = payload;
    },
    updateDirectMessage: (state, {payload}: PayloadAction<{conversation?: Conversation; message: DirectMessage}>) => {
      const {conversation, message} = payload;
      if (conversation) setConversation(state, conversation);

      Object.values(state.threads).forEach((thread) => {
        const index = thread.messages.findIndex(({id}) => id === message.id);
        if (index !== -1) thread.messages[index] = message;
      });
      Object.values(state.conversations).forEach((entry) => {
        if (entry.last_message?.id === message.id) entry.last_message = message;
      });
    },
  },
});

export const {
  addOutgoingDirectMessage,
  clearDirectMessageTyping,
  directMessageStreamConnected,
  failOutgoingDirectMessage,
  markConversationRead,
  receiveDirectMessage,
  removeDirectMessage,
  removeOutgoingDirectMessage,
  retryOutgoingDirectMessage,
  setConversation: setDirectMessageConversation,
  setDirectMessageTyping,
  setInbox,
  setThreadPage,
  setTotalUnreadDirectMessageCount,
  updateDirectMessage,
} = directMessages.actions;
export default directMessages.reducer;
