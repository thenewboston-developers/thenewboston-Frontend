import {
  blockMember as _blockMember,
  deleteMessage as _deleteMessage,
  getConversations as _getConversations,
  getMessages as _getMessages,
  getUnreadCount as _getUnreadCount,
  markRead as _markRead,
  sendMessage as _sendMessage,
  unblockMember as _unblockMember,
  updateMessage as _updateMessage,
} from 'api/directMessages';
import {store} from 'store';
import {hideChatBubble} from 'store/chatBubbles';
import {
  addOutgoingDirectMessage,
  directMessageStreamConnected,
  failOutgoingDirectMessage,
  markConversationRead,
  receiveDirectMessage,
  removeDirectMessage,
  retryOutgoingDirectMessage,
  setDirectMessageConversation,
  setInbox,
  setThreadPage,
  setTotalUnreadDirectMessageCount,
  updateDirectMessage,
} from 'store/directMessages';
import {AppDispatch} from 'types';
import {DirectMessageTransfer, OutgoingDirectMessage} from 'types/directMessages';
import {createClientId, getDirectMessageBubbleKey, getDirectMessageError} from 'utils/directMessages';

const SEND_ERROR = 'This message could not be sent.';

// One line of requests per conversation, so messages arrive in the order they were written
const queues: Record<number, Promise<void>> = {};

// Responses may still arrive after logout. Keep private history and queued notes in their original account.
const currentMember = () => store.getState().self?.id;

const queueMessage = (dispatch: AppDispatch, userId: number, message: OutgoingDirectMessage): Promise<void> => {
  const {clientId, content, transfer} = message;
  const senderId = currentMember();
  const send = async () => {
    if (senderId !== currentMember()) return;
    try {
      const response = await _sendMessage(userId, {
        client_id: clientId,
        content,
        ...(transfer && {price_amount: transfer.amount, price_currency: transfer.currency.id}),
      });
      if (senderId === currentMember()) dispatch(receiveDirectMessage(response));
    } catch (error) {
      if (senderId !== currentMember()) return;
      const fallback = transfer ? 'Transfer unconfirmed. Retry here to avoid sending twice.' : SEND_ERROR;
      dispatch(failOutgoingDirectMessage({clientId, error: getDirectMessageError(error, fallback), userId}));
    }
  };
  queues[userId] = (queues[userId] ?? Promise.resolve()).then(send);
  return queues[userId];
};

export const blockMember = (userId: number) => async (dispatch: AppDispatch) => {
  const viewer = currentMember();
  const conversation = await _blockMember(userId);
  if (viewer === currentMember()) dispatch(setDirectMessageConversation(conversation));
};

export const deleteDirectMessage = (userId: number, messageId: number) => async (dispatch: AppDispatch) => {
  const viewer = currentMember();
  await _deleteMessage(userId, messageId);
  if (viewer !== currentMember()) return;
  // The live stream says the same to every page of both members. This page does not wait for it.
  dispatch(removeDirectMessage({messageId, userId}));
};

export const editDirectMessage =
  (userId: number, messageId: number, content: string) => async (dispatch: AppDispatch) => {
    const viewer = currentMember();
    const message = await _updateMessage(userId, messageId, content);
    if (viewer === currentMember()) dispatch(updateDirectMessage({message}));
  };

/** Reads the inbox: from its start, or the page after the ones that are loaded. */
export const getConversations =
  (isFirstPage = true) =>
  async (dispatch: AppDispatch) => {
    const viewer = currentMember();
    const {conversations, inbox} = store.getState().directMessages;
    if (!isFirstPage && !inbox.next) return;
    const knownLatestId = Math.max(0, ...Object.values(conversations).map(({last_message}) => last_message?.id ?? 0));
    const response = await _getConversations(isFirstPage ? undefined : inbox.next!);
    if (viewer === currentMember()) dispatch(setInbox({isFirstPage, knownLatestId, response}));
  };

/** Reads a conversation: its latest messages, or the ones before a message. */
export const getThread = (userId: number, before?: number) => async (dispatch: AppDispatch) => {
  const viewer = currentMember();
  const {conversations, threads} = store.getState().directMessages;
  const known = threads[userId]?.messages ?? [];
  const knownLatestId = Math.max(known[known.length - 1]?.id ?? 0, conversations[userId]?.last_message?.id ?? 0);
  const response = await _getMessages(userId, before ? {before} : {});
  if (viewer === currentMember()) dispatch(setThreadPage({isLatest: !before, knownLatestId, response, userId}));
};

export const getUnreadDirectMessageCount = () => async (dispatch: AppDispatch) => {
  const viewer = currentMember();
  const count = await _getUnreadCount();
  if (viewer === currentMember()) dispatch(setTotalUnreadDirectMessageCount(count));
};

/** Records that the member has seen everything in a conversation. The page shows it at once. */
export const readConversation = (userId: number) => async (dispatch: AppDispatch) => {
  dispatch(hideChatBubble(getDirectMessageBubbleKey(userId)));
  dispatch(markConversationRead(userId));
  const viewer = currentMember();
  const {conversation, unread_count} = await _markRead(userId);
  if (viewer !== currentMember()) return;
  dispatch(setDirectMessageConversation(conversation));
  dispatch(setTotalUnreadDirectMessageCount(unread_count));
};

export const retryDirectMessage = (userId: number, clientId: string) => (dispatch: AppDispatch) => {
  const message = store
    .getState()
    .directMessages.threads[userId]?.outgoing.find((entry) => entry.clientId === clientId);
  if (!message) return Promise.resolve();
  dispatch(retryOutgoingDirectMessage({clientId, userId}));
  // The same id again: if the first try did arrive after all, the API answers with that message
  return queueMessage(dispatch, userId, message);
};

/** Shows the message in the conversation at once and sends it in the background. */
export const sendDirectMessage =
  (userId: number, content: string, transfer?: DirectMessageTransfer) => (dispatch: AppDispatch) => {
    const clientId = createClientId();
    const message = {clientId, content, createdDate: new Date().toISOString(), error: null, transfer};
    dispatch(addOutgoingDirectMessage({message, userId}));
    return queueMessage(dispatch, userId, message);
  };

/** The live stream is connected, for the first time or again: catch up with what it did not bring. */
export const syncDirectMessages = () => async (dispatch: AppDispatch) => {
  dispatch(directMessageStreamConnected());
  try {
    await dispatch(getUnreadDirectMessageCount());
  } catch {
    // The count is right again with the next message, or when the inbox is opened
  }
};

export const unblockMember = (userId: number) => async (dispatch: AppDispatch) => {
  const viewer = currentMember();
  const conversation = await _unblockMember(userId);
  if (viewer === currentMember()) dispatch(setDirectMessageConversation(conversation));
};
