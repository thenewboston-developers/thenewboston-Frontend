import {NotificationType, SocketDataType} from 'enums';
import {hideChatBubble, hideChatBubblesOf, showChatBubble, updateChatBubble} from 'store/chatBubbles';
import {setComment, unsetComment} from 'store/comments';
import {
  clearDirectMessageTyping,
  receiveDirectMessage,
  removeDirectMessage,
  setDirectMessageConversation,
  setDirectMessageTyping,
  setTotalUnreadDirectMessageCount,
  updateDirectMessage,
} from 'store/directMessages';
import {setNotification, setTotalUnreadCount, unsetNotification} from 'store/notifications';
import {unsetOutgoingPost} from 'store/outgoingPosts';
import {receivePost, unsetPost, updatePostLikeStatus, updatePostReactions} from 'store/posts';
import {setReadingConversation as setReadingDirectMessages, TYPING_LIFETIME} from 'utils/directMessages';
import {listenForFeedTyping} from 'utils/feedTyping';
import {onTribesMessage, setReadingConversation} from 'utils/tribesChat';

import rootRouter from './rootRouter';

let mockState: object = {};
jest.mock('dispatchers/posts', () => ({updateTipAmounts: (postId: number) => ({tipsOf: postId})}));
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
  setReadingDirectMessages(null);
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

describe('the home feed', () => {
  const post = {content: 'Hello there', id: 5, like_count: 0, owner: {id: 8}};
  const comment = {content: 'Nice', id: 3, owner: {id: 8}, post: 5, price_amount: null};

  beforeEach(() => {
    mockState = {
      comments: {},
      outgoingPosts: [{content: ' Hello there', key: 'a'}],
      posts: {posts: [post]},
      self: {id: 1},
    };
  });

  it('adds new posts, changes loaded ones and removes deleted ones', () => {
    const payload = {...post, comments: [comment]};
    expect(receive({post: payload, type: SocketDataType.CREATE_POST})).toEqual([
      receivePost({isNew: true, post} as any),
    ]);
    expect(receive({post: payload, type: SocketDataType.UPDATE_POST})).toEqual([
      receivePost({isNew: false, post} as any),
    ]);
    expect(receive({post_id: 5, type: SocketDataType.DELETE_POST})).toEqual([unsetPost(5)]);
  });

  it('replaces the stand-in of a post that its author is still sending', () => {
    const own = {...post, owner: {id: 1}};
    expect(receive({post: own, type: SocketDataType.CREATE_POST})).toEqual([
      receivePost({isNew: true, post: own} as any),
      unsetOutgoingPost('a'),
    ]);
  });

  it('keeps the comments of loaded posts current, along with the tips that come with them', () => {
    const tip = {...comment, price_amount: 20};
    expect(receive({comment, type: SocketDataType.CREATE_COMMENT})).toEqual([setComment(comment as any)]);
    expect(receive({comment: tip, type: SocketDataType.CREATE_COMMENT})).toEqual([setComment(tip as any), {tipsOf: 5}]);
    expect(receive({comment: {...comment, post: 6}, type: SocketDataType.CREATE_COMMENT})).toEqual([]);
    expect(receive({comment_id: 3, post_id: 5, type: SocketDataType.DELETE_COMMENT})).toEqual([unsetComment(3)]);
  });

  it('changes whether the viewer likes a post only when the viewer did', () => {
    const likes = {is_liked: true, like_count: 4, post_id: 5, type: SocketDataType.UPDATE_POST_LIKES};
    expect(receive({...likes, user_id: 8})).toEqual([
      updatePostLikeStatus({isLiked: undefined, likeCount: 4, postId: 5}),
    ]);
    expect(receive({...likes, user_id: 1})).toEqual([updatePostLikeStatus({isLiked: true, likeCount: 4, postId: 5})]);
  });

  it('takes the reactions of a post the way the server sends them to everyone', () => {
    const reactions = [{count: 2, emoji: '🔥', user_ids: [1, 8], usernames: ['me', 'ada']}];
    expect(receive({post_id: 5, reactions, type: SocketDataType.UPDATE_POST_REACTIONS})).toEqual([
      updatePostReactions({postId: 5, reactions}),
    ]);
  });

  it('tells the open channel who is typing, without keeping it anywhere', () => {
    const heard = jest.fn();
    const stop = listenForFeedTyping(heard);
    const user = {id: 8, username: 'ada'};
    expect(receive({type: SocketDataType.UPDATE_FEED_TYPING, user})).toEqual([]);
    expect(heard).toHaveBeenCalledWith(user);

    stop();
    receive({type: SocketDataType.UPDATE_FEED_TYPING, user});
    expect(heard).toHaveBeenCalledTimes(1);
  });
});

describe('direct messages over the socket', () => {
  const ada = {avatar: null, avatar_thumbnail: null, id: 8, username: 'ada'};
  const directMessage = (changes: object = {}) => ({
    client_id: null,
    content: 'Are you there?',
    conversation: 3,
    created_date: minutesAgo(0),
    edited_date: null,
    id: 41,
    sender: 8,
    ...changes,
  });
  const conversation = (changes: object = {}) => ({
    created_date: minutesAgo(60),
    id: 3,
    is_blocked_by_me: false,
    is_blocked_by_user: false,
    last_message: directMessage(),
    last_read_message_id: 40,
    unread_count: 1,
    user: ada,
    user_last_read_message_id: 40,
    ...changes,
  });
  const bubble = (changes: object = {}) => ({
    message_preview: 'Are you there?',
    notification_type: 'DIRECT_MESSAGE' as const,
    unread_count: 1,
    user: ada,
    ...changes,
  });
  const shown = (...keys: string[]) => {
    mockState = {chatBubbles: {bubbles: keys.map((key) => ({key}))}, self: {id: 1}};
  };

  beforeEach(() => shown());

  it('adds a message from the other member, counts it and pops it up', () => {
    const event = {conversation: conversation(), message: directMessage(), total_unread_count: 3};

    expect(receive({...event, type: SocketDataType.CREATE_DIRECT_MESSAGE})).toEqual([
      receiveDirectMessage({conversation: conversation() as never, message: directMessage() as never}),
      setTotalUnreadDirectMessageCount(3),
      showChatBubble({key: 'directMessage:8', payload: bubble(), shownAt: NOW}),
    ]);
  });

  it('previews incoming coins without revealing the attached note', () => {
    const message = directMessage({content: 'Private note', price_amount: 50, price_currency: {id: 3, ticker: 'TNB'}});
    const event = {conversation: conversation({last_message: message}), message, total_unread_count: 1};
    expect(receive({...event, type: SocketDataType.CREATE_DIRECT_MESSAGE})).toContainEqual(
      showChatBubble({key: 'directMessage:8', payload: bubble({message_preview: 'Received 50 TNB'}), shownAt: NOW}),
    );
  });

  it('shows a message that arrives in front of the member as read, without a pop-up', () => {
    setReadingDirectMessages(8);
    const event = {conversation: conversation(), message: directMessage(), total_unread_count: 3};

    expect(receive({...event, type: SocketDataType.CREATE_DIRECT_MESSAGE})).toEqual([
      receiveDirectMessage({
        conversation: conversation({unread_count: 0}) as never,
        message: directMessage() as never,
      }),
      hideChatBubble('directMessage:8'),
    ]);
  });

  it('pops up a message for another conversation than the one being read', () => {
    setReadingDirectMessages(9);
    const event = {conversation: conversation(), message: directMessage(), total_unread_count: 3};

    expect(receive({...event, type: SocketDataType.CREATE_DIRECT_MESSAGE})).toContainEqual(
      showChatBubble({key: 'directMessage:8', payload: bubble(), shownAt: NOW}),
    );
  });

  it('adds a message the member sent from another device without a pop-up', () => {
    const own = directMessage({sender: 1});
    const event = {conversation: conversation({last_message: own, unread_count: 0}), message: own};

    expect(receive({...event, total_unread_count: 0, type: SocketDataType.CREATE_DIRECT_MESSAGE})).toEqual([
      receiveDirectMessage({conversation: event.conversation as never, message: own as never}),
      setTotalUnreadDirectMessageCount(0),
      hideChatBubble('directMessage:8'),
    ]);
  });

  it('takes the pop-up down once the conversation is read on another device', () => {
    shown('directMessage:8');
    const read = conversation({last_read_message_id: 41, unread_count: 0});

    expect(receive({conversation: read, total_unread_count: 0, type: SocketDataType.UPDATE_CONVERSATION})).toEqual([
      setDirectMessageConversation(read as never),
      setTotalUnreadDirectMessageCount(0),
      hideChatBubble('directMessage:8'),
    ]);
  });

  it('rewrites the pop-up when the message it shows is edited', () => {
    shown('directMessage:8');
    const edited = directMessage({content: 'Are you around?', edited_date: minutesAgo(0)});
    const event = {conversation: conversation({last_message: edited}), message: edited, total_unread_count: 3};

    expect(receive({...event, type: SocketDataType.UPDATE_DIRECT_MESSAGE})).toEqual([
      updateDirectMessage({conversation: event.conversation as never, message: edited as never}),
      setTotalUnreadDirectMessageCount(3),
      updateChatBubble({key: 'directMessage:8', payload: bubble({message_preview: 'Are you around?'})}),
    ]);
  });

  it('does not pop up an edit of a message whose pop-up is gone', () => {
    const edited = directMessage({content: 'Are you around?', edited_date: minutesAgo(0)});
    const event = {conversation: conversation({last_message: edited}), message: edited, total_unread_count: 3};

    expect(receive({...event, type: SocketDataType.UPDATE_DIRECT_MESSAGE})).toEqual([
      updateDirectMessage({conversation: event.conversation as never, message: edited as never}),
      setTotalUnreadDirectMessageCount(3),
    ]);
  });

  it('removes a deleted message and the pop-up that showed it', () => {
    shown('directMessage:8');
    const after = conversation({last_message: null, unread_count: 0});
    const event = {conversation: after, message_id: 41, total_unread_count: 2};

    expect(receive({...event, type: SocketDataType.DELETE_DIRECT_MESSAGE})).toEqual([
      removeDirectMessage({conversation: after as never, messageId: 41, userId: 8}),
      setTotalUnreadDirectMessageCount(2),
      hideChatBubble('directMessage:8'),
    ]);
  });

  it('shows for a while that the other member is typing', () => {
    jest.useFakeTimers();
    jest.setSystemTime(NOW);
    const dispatch = jest.fn();
    const event = {type: SocketDataType.UPDATE_DIRECT_MESSAGE_TYPING, user_id: 8};

    rootRouter(dispatch, {data: JSON.stringify(event)} as MessageEvent);
    expect(dispatch.mock.calls).toEqual([[setDirectMessageTyping({until: NOW + TYPING_LIFETIME, userId: 8})]]);

    jest.advanceTimersByTime(TYPING_LIFETIME);
    expect(dispatch).toHaveBeenLastCalledWith(clearDirectMessageTyping({until: NOW + TYPING_LIFETIME, userId: 8}));
    jest.useRealTimers();
  });
});
