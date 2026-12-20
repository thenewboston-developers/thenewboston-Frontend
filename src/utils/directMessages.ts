import {PATH_MESSAGES} from 'constants/paths';
import {DirectMessage} from 'types/directMessages';
import {extractErrorMessage} from 'utils/forms';

// The longest text of one message, as the API enforces it
export const MESSAGE_MAX_LENGTH = 4000;
// The other member is told that someone is typing this often at most
const TYPING_INTERVAL = 2500;
// How long "is typing" stays on screen without hearing from the member again
export const TYPING_LIFETIME = 6000;

interface Stream {
  readyState: number;
  send(data: string): void;
}

let feedTypingSentAt = 0;
let readingUserId: number | null = null;
let stream: Stream | null = null;
const typingSentAt: Record<number, number> = {};

/** Makes up the id a new message is recognized by when it comes back, and which makes sending it again safe. */
export const createClientId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (character) => {
    const random = Math.floor(Math.random() * 16);
    return (character === 'x' ? random : (random % 4) + 8).toString(16);
  });
};

/** The name of the pop-up for the unread messages of one member. A conversation has one, which newer messages rewrite. */
export const getDirectMessageBubbleKey = (userId: number): string => `directMessage:${userId}`;

/** What to tell a member whose request the API refused, in the API's own words where it gave any. */
export const getDirectMessageError = (error: any, fallback: string): string => {
  const data = error?.response?.data;
  if (!data || typeof data !== 'object') return fallback;
  if (typeof data.message === 'string') return data.message;
  const [first] = Object.values(data);
  return extractErrorMessage(first) || fallback;
};

export const getDirectMessagePreview = (message: DirectMessage, isOwn = false): string => {
  if (message.price_amount == null) return isOwn ? `You: ${message.content}` : message.content;
  const amount = message.price_amount.toLocaleString();
  return `${isOwn ? 'Sent' : 'Received'} ${amount} ${message.price_currency?.ticker ?? 'coins (deleted currency)'}`;
};

export const getDraftKey = (selfId: number | null, userId: number): string => `directMessageDraft:${selfId}:${userId}`;

export const getMessagesPath = (userId?: number): string => (userId ? `${PATH_MESSAGES}/${userId}` : PATH_MESSAGES);

/** Whether the member has the conversation with this member in front of them, at its latest message. */
export const isReadingConversation = (userId: number): boolean => readingUserId === userId;

/**
 * Tells everyone who has the home channel open, now and then, that this member is writing a post. It travels over the
 * member's own connection, because the one the channel is read on is open to anyone and takes nothing in.
 */
export const sendFeedTyping = () => {
  const now = Date.now();
  if (!stream || stream.readyState !== WebSocket.OPEN || now - feedTypingSentAt < TYPING_INTERVAL) return;
  feedTypingSentAt = now;
  stream.send(JSON.stringify({channel: 'general', type: 'typing'}));
};

/** Tells the other member, now and then, that this one is writing to them. */
export const sendTyping = (userId: number) => {
  const now = Date.now();
  if (!stream || stream.readyState !== WebSocket.OPEN || now - (typingSentAt[userId] ?? 0) < TYPING_INTERVAL) return;
  typingSentAt[userId] = now;
  stream.send(JSON.stringify({type: 'typing', user: userId}));
};

/** The connection of the live stream, while there is one. It is also how this page reports that its member types. */
export const setDirectMessageStream = (value: Stream | null) => {
  stream = value;
};

export const setReadingConversation = (userId: number | null) => {
  readingUserId = userId;
};
