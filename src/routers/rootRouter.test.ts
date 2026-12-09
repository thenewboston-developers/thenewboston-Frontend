import {NotificationType, SocketDataType} from 'enums';
import {hideChatBubble, hideChatBubblesOf, showChatBubble, updateChatBubble} from 'store/chatBubbles';
import {setNotification, setTotalUnreadCount, unsetNotification} from 'store/notifications';
import {onTribesMessage, setReadingConversation} from 'utils/tribesChat';

import rootRouter from './rootRouter';

let mockState: object = {};
jest.mock('store', () => ({store: {getState: () => mockState}}));

const NOW = new Date('2026-12-08T12:00:00Z').getTime();
const minutesAgo = (minutes: number) => new Date(NOW - minutes * 60 * 1000).toISOString();

const receive = (data: object) => {
  const dispatch = jest.fn();
  rootRouter(dispatch, {data: JSON.stringify(data)} as MessageEvent);
  return dispatch.mock.calls.map(([action]) => action);
};
const created = (notification: object, total_unread_count = 4) =>
  receive({notification, total_unread_count, type: SocketDataType.CREATE_NOTIFICATION});
const seen = (...notifications: {id: number}[]) => {
  mockState = {
    notifications: {
      notifications: Object.fromEntries(notifications.map((notification) => [notification.id, notification])),
    },
    self: {id: 1},
  };
};

const chat = (changes: object = {}) => ({
  created_date: minutesAgo(0),
  id: 7,
  is_read: false,
  payload: {
    author: {avatar: null, id: 8, username: 'ada'},
    author_count: 1,
    authors: [{avatar: null, id: 8, username: 'ada'}],
    first_unread_id: 40,
    from_tribe: {country_code: 'US', id: 2, name: 'United States'},
    image_count: 0,
    message_id: 41,
    message_preview: 'Meet at the quarry',
    notification_type: NotificationType.TRIBES_NEW_MESSAGES,
    tournament_id: 3,
    tournament_title: 'Winter Cup',
    tribe: {country_code: 'US', id: 2, name: 'United States'},
    unread_count: 2,
  },
  ...changes,
});
const mention = (changes: object = {}) => ({
  created_date: minutesAgo(0),
  id: 9,
  is_read: false,
  payload: {
    from_tribe: {country_code: 'FR', id: 4, name: 'France'},
    message_id: 50,
    notification_type: NotificationType.TRIBES_MENTION,
    to_tribe: {country_code: 'US', id: 2, name: 'United States'},
    tournament_id: 3,
  },
  ...changes,
});

let announced: number[];
let stopListening: () => void;

beforeEach(() => {
  mockState = {self: {id: 1}};
  jest.spyOn(Date, 'now').mockReturnValue(NOW);
  announced = [];
  stopListening = onTribesMessage((tournamentId) => announced.push(tournamentId));
});
afterEach(() => {
  stopListening();
  setReadingConversation(null);
});

describe('notifications over the socket', () => {
  it('adds a new notification and takes the count of unread ones from the server', () => {
    const notification = {id: 7, is_read: false, payload: {notification_type: 'TRIBES_QUEUE_EMPTY'}};

    expect(created(notification)).toEqual([setNotification(notification as never), setTotalUnreadCount(4)]);
  });

  it('drops a notification the server withdrew, and any bubble it showed', () => {
    expect(receive({notification_id: 7, total_unread_count: 3, type: SocketDataType.DELETE_NOTIFICATION})).toEqual([
      unsetNotification(7),
      hideChatBubblesOf(7),
      setTotalUnreadCount(3),
    ]);
  });
});

describe('Tribes chat bubbles', () => {
  it('pops up a new message and tells the open game', () => {
    const notification = chat();

    expect(created(notification)).toEqual([
      setNotification(notification as never),
      showChatBubble({key: '3:2:2', notificationId: 7, payload: notification.payload as never, shownAt: NOW}),
      setTotalUnreadCount(4),
    ]);
    expect(announced).toEqual([3]);
  });

  it('pops up a conversation again when a newer message bumps its notification', () => {
    seen(chat({created_date: minutesAgo(30), is_read: true}));
    const notification = chat({payload: {...chat().payload, unread_count: 1}});

    expect(created(notification)).toContainEqual(
      showChatBubble({key: '3:2:2', notificationId: 7, payload: notification.payload as never, shownAt: NOW}),
    );
  });

  it('rewrites a bubble in place when the message is edited', () => {
    const before = chat({created_date: minutesAgo(1)});
    seen(before);
    const notification = chat({
      created_date: before.created_date,
      payload: {...before.payload, message_preview: 'Edited'},
    });

    expect(created(notification)).toEqual([
      setNotification(notification as never),
      updateChatBubble({key: '3:2:2', payload: notification.payload as never}),
      setTotalUnreadCount(4),
    ]);
    expect(announced).toEqual([]);
  });

  it('keeps quiet about an old notification the page had not loaded yet', () => {
    const notification = chat({created_date: minutesAgo(11)});

    expect(created(notification)).not.toContainEqual(expect.objectContaining({type: showChatBubble.type}));
    expect(announced).toEqual([]);
  });

  it('takes the bubble down once the conversation is read', () => {
    const notification = chat({is_read: true});

    expect(created(notification, 0)).toEqual([
      setNotification(notification as never),
      hideChatBubble('3:2:2'),
      setTotalUnreadCount(0),
    ]);
  });

  it('shows nothing for the conversation the player is reading, and leaves the count alone', () => {
    setReadingConversation('3:2:2');
    const notification = chat();

    expect(created(notification)).toEqual([setNotification(notification as never)]);
    expect(announced).toEqual([3]);
  });

  it('still pops up a message from another conversation while the player reads one', () => {
    setReadingConversation('3:2:4');

    expect(created(chat())).toContainEqual(expect.objectContaining({type: showChatBubble.type}));
  });

  it('pops up a mention on its own bubble', () => {
    const notification = mention();

    expect(created(notification)).toEqual([
      setNotification(notification as never),
      showChatBubble({key: 'mention:9', notificationId: 9, payload: notification.payload as never, shownAt: NOW}),
      setTotalUnreadCount(4),
    ]);
    expect(announced).toEqual([3]);
  });

  it.each([
    ['the letters the player receives', '3:2:4'],
    ['the letters the player sends', '3:4:2'],
  ])('shows no mention in a letter while the player reads %s', (_, key) => {
    setReadingConversation(key);

    expect(created(mention())).not.toContainEqual(expect.objectContaining({type: showChatBubble.type}));
  });

  it('shows no mention that was read already', () => {
    expect(created(mention({is_read: true}))).not.toContainEqual(expect.objectContaining({type: showChatBubble.type}));
    expect(announced).toEqual([]);
  });
});
