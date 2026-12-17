import {Post} from 'types';

export interface MessageDay {
  // The first message of the day
  date: Date;
  key: string;
  messages: {isContinuation: boolean; post: Post}[];
}

const CONTINUATION_GAP_MS = 10 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Saving the images of a new post can touch it once more, so only a later change counts as an edit
const EDIT_DELAY_MS = 60 * 1000;

export const getDayLabel = (date: Date): string => {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);

  // Rounded, because a day on which the clocks change is not 24 hours long
  const daysAgo = Math.round((startOfToday.getTime() - startOfDay.getTime()) / DAY_MS);
  if (daysAgo <= 0) return 'Today';
  if (daysAgo === 1) return 'Yesterday';
  if (daysAgo < 7) return date.toLocaleDateString(undefined, {weekday: 'long'});

  const isThisYear = date.getFullYear() === startOfToday.getFullYear();
  return date.toLocaleDateString(
    undefined,
    isThisYear ? {day: 'numeric', month: 'long', weekday: 'long'} : {dateStyle: 'long'},
  );
};

export const isEdited = ({created_date, modified_date}: Pick<Post, 'created_date' | 'modified_date'>): boolean =>
  new Date(modified_date).getTime() - new Date(created_date).getTime() > EDIT_DELAY_MS;

/**
 * Splits a conversation, oldest message first, into days. A message that soon follows another one of the same author
 * continues it. The first unread message starts over, since the line above it separates the two.
 */
export const groupMessages = (posts: Post[], firstUnreadId: number | null): MessageDay[] => {
  const days: MessageDay[] = [];

  posts.forEach((post, index) => {
    const date = new Date(post.created_date);
    const key = date.toDateString();
    const previous = posts[index - 1];
    let day = days[days.length - 1];

    if (day?.key !== key) {
      day = {date, key, messages: []};
      days.push(day);
    }

    day.messages.push({
      isContinuation:
        day.messages.length > 0 &&
        previous.owner.id === post.owner.id &&
        date.getTime() - new Date(previous.created_date).getTime() < CONTINUATION_GAP_MS &&
        post.id !== firstUnreadId &&
        !isEdited(post),
      post,
    });
  });

  return days;
};
