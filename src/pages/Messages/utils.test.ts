import {DirectMessage, OutgoingDirectMessage} from 'types/directMessages';

import {getInboxTime, getMessageTime, getSelfAuthor, groupThread} from './utils';

const ADA = 8;
const SELF = 1;

const at = (day: number, hour: number, minute = 0) => new Date(2026, 11, day, hour, minute).toISOString();

const message = (
  id: number,
  sender: number,
  created_date: string,
  edited_date: string | null = null,
): DirectMessage => ({
  client_id: null,
  content: `Message ${id}`,
  conversation: 3,
  created_date,
  edited_date,
  id,
  sender,
});

const outgoing = (clientId: string, createdDate: string): OutgoingDirectMessage => ({
  clientId,
  content: 'On its way',
  createdDate,
  error: null,
});

describe('groupThread', () => {
  it('splits a conversation into days', () => {
    const days = groupThread([message(1, ADA, at(17, 23, 50)), message(2, ADA, at(18, 0, 5))], [], SELF);

    expect(days.map(({entries}) => entries.map(({key}) => key))).toEqual([['message:1'], ['message:2']]);
    // The first message of a day starts over, however soon it follows the last one of the day before
    expect(days[1].entries[0].isContinuation).toBe(false);
  });

  it('joins what one member writes shortly after each other into a run', () => {
    const [day] = groupThread(
      [
        message(1, ADA, at(18, 9, 0)),
        message(2, ADA, at(18, 9, 4)),
        message(3, SELF, at(18, 9, 5)),
        message(4, SELF, at(18, 9, 30)),
      ],
      [],
      SELF,
    );

    expect(day.entries.map(({isContinuation}) => isContinuation)).toEqual([false, true, false, false]);
  });

  it('starts over with a message that was edited, which says so in its heading', () => {
    const [day] = groupThread(
      [message(1, ADA, at(18, 9, 0)), message(2, ADA, at(18, 9, 1), at(18, 9, 3)), message(3, ADA, at(18, 9, 2))],
      [],
      SELF,
    );

    expect(day.entries.map(({isContinuation}) => isContinuation)).toEqual([false, false, true]);
  });

  it('puts the messages that are on their way at the end, as the own ones they are', () => {
    const [day] = groupThread([message(1, SELF, at(18, 9, 0))], [outgoing('abc', at(18, 9, 1))], SELF);

    expect(day.entries.map(({key}) => key)).toEqual(['message:1', 'outgoing:abc']);
    expect(day.entries[1]).toMatchObject({isContinuation: true, message: undefined});
  });

  it('has nothing to show for an empty conversation', () => {
    expect(groupThread([], [], SELF)).toEqual([]);
  });
});

describe('getSelfAuthor', () => {
  it('names the signed-in member as the author of their own messages', () => {
    expect(getSelfAuthor({avatar: '/me.png', id: SELF, username: 'alex'})).toEqual({
      avatar: '/me.png',
      avatar_thumbnail: null,
      id: SELF,
      username: 'alex',
    });
  });
});

describe('getInboxTime', () => {
  const now = new Date(2026, 11, 18, 15, 0);

  it('shows the time of a message from today', () => {
    expect(getInboxTime(at(18, 9, 5), now)).toBe(getMessageTime(at(18, 9, 5)));
  });

  it('names the day of a message from the last week', () => {
    expect(getInboxTime(at(17, 23, 0), now)).toBe('Yesterday');
    expect(getInboxTime(at(14, 9, 0), now)).toBe(
      new Date(2026, 11, 14).toLocaleDateString(undefined, {weekday: 'short'}),
    );
  });

  it('shows the date of an older message, with the year when it is another one', () => {
    expect(getInboxTime(at(2, 9, 0), now)).toBe(
      new Date(2026, 11, 2).toLocaleDateString(undefined, {day: 'numeric', month: 'short'}),
    );
    expect(getInboxTime(new Date(2025, 5, 2, 9).toISOString(), now)).toContain('2025');
  });
});
