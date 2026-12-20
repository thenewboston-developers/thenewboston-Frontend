import {ConversationUser, DirectMessage, OutgoingDirectMessage} from 'types/directMessages';
import {Self} from 'types/self';

export interface ThreadEntry {
  // Follows a message of the same member closely enough to go without a heading of its own
  isContinuation: boolean;
  key: string;
  // One of the two: a message of the conversation, or one that is still on its way
  message?: DirectMessage;
  outgoing?: OutgoingDirectMessage;
}

export interface ThreadDay {
  // The first message of the day
  date: Date;
  entries: ThreadEntry[];
  key: string;
}

const CONTINUATION_GAP_MS = 10 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/** When a conversation was last written in, as short as the inbox needs it: a time today, a day or a date before. */
export const getInboxTime = (value: string, now = new Date()): string => {
  const date = new Date(value);
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  // Rounded, because a day on which the clocks change is not 24 hours long
  const daysAgo = Math.round((startOfToday.getTime() - startOfDay.getTime()) / DAY_MS);
  if (daysAgo <= 0) return getMessageTime(value);
  if (daysAgo === 1) return 'Yesterday';
  if (daysAgo < 7) return date.toLocaleDateString(undefined, {weekday: 'short'});

  const isThisYear = date.getFullYear() === now.getFullYear();
  return date.toLocaleDateString(
    undefined,
    isThisYear ? {day: 'numeric', month: 'short'} : {day: 'numeric', month: 'short', year: 'numeric'},
  );
};

export const getMessageTime = (value: string): string =>
  new Date(value).toLocaleTimeString(undefined, {hour: 'numeric', minute: '2-digit'});

/** The signed-in member as the author of their own messages. Their own account comes without a small avatar. */
export const getSelfAuthor = ({avatar, id, username}: Pick<Self, 'avatar' | 'id' | 'username'>): ConversationUser => ({
  avatar,
  avatar_thumbnail: null,
  id: id ?? 0,
  username: username ?? '',
});

/**
 * Splits a conversation, oldest message first, into days, with the messages that are still on their way at the end.
 * A message that soon follows another one of the same member continues it. One that was edited starts over, since
 * its heading says so.
 */
export const groupThread = (
  messages: DirectMessage[],
  outgoing: OutgoingDirectMessage[],
  selfId: number | null,
): ThreadDay[] => {
  const days: ThreadDay[] = [];
  const items: {date: Date; message?: DirectMessage; outgoing?: OutgoingDirectMessage; sender: number | null}[] = [
    ...messages.map((message) => ({date: new Date(message.created_date), message, sender: message.sender})),
    ...outgoing.map((entry) => ({date: new Date(entry.createdDate), outgoing: entry, sender: selfId})),
  ];

  items.forEach((item, index) => {
    const dayKey = item.date.toDateString();
    const previous = items[index - 1];
    let day = days[days.length - 1];

    if (day?.key !== dayKey) {
      day = {date: item.date, entries: [], key: dayKey};
      days.push(day);
    }

    day.entries.push({
      isContinuation:
        day.entries.length > 0 &&
        previous.sender === item.sender &&
        item.date.getTime() - previous.date.getTime() < CONTINUATION_GAP_MS &&
        !item.message?.edited_date,
      key: item.message ? `message:${item.message.id}` : `outgoing:${item.outgoing!.clientId}`,
      message: item.message,
      outgoing: item.outgoing,
    });
  });

  return days;
};

export const loadDraft = (storageKey: string): string => {
  try {
    return sessionStorage.getItem(storageKey) ?? '';
  } catch {
    return '';
  }
};

export const saveDraft = (storageKey: string, text: string) => {
  try {
    if (text) sessionStorage.setItem(storageKey, text);
    else sessionStorage.removeItem(storageKey);
  } catch {
    // The text is only kept while the page is open then
  }
};
