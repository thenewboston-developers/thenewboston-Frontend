import {DEPLOYMENT_TIMESTAMP} from 'constants/localStorage';
import {updateTipAmounts} from 'dispatchers/posts';
import {NotificationType, SocketDataType} from 'enums';
import {getTradePriceChartData} from 'selectors/state';
import {store} from 'store';
import {hideChatBubble, hideChatBubblesOf, showChatBubble, updateChatBubble} from 'store/chatBubbles';
import {setComment, unsetComment} from 'store/comments';
import {upsertChallenge, upsertMatch} from 'store/connectFive';
import {
  clearDirectMessageTyping,
  receiveDirectMessage,
  removeDirectMessage,
  setDirectMessageConversation,
  setDirectMessageTyping,
  setTotalUnreadDirectMessageCount,
  updateDirectMessage,
} from 'store/directMessages';
import {setExchangeOrder} from 'store/exchangeOrders';
import {setCurrentDeployment, setUpdateAvailable} from 'store/frontendDeployments';
import {setNotification, setTotalUnreadCount, unsetNotification} from 'store/notifications';
import {updateOrderBookOrder} from 'store/orderBook';
import {unsetOutgoingPost} from 'store/outgoingPosts';
import {receivePost, unsetPost, updatePostLikeStatus, updatePostReactions} from 'store/posts';
import {processTrade} from 'store/tradePriceChartData';
import {setTrade} from 'store/trades';
import {setWallet} from 'store/wallets';
import {AppDispatch, Comment, Notification, Post, RootState} from 'types';
import {Conversation, DirectMessage} from 'types/directMessages';
import {FrontendDeployment} from 'types/frontendDeployment';
import {
  getDirectMessageBubbleKey,
  getDirectMessagePreview,
  isReadingConversation as isReadingDirectMessages,
  TYPING_LIFETIME,
} from 'utils/directMessages';
import {announceFeedTyping} from 'utils/feedTyping';
import {announceRoomChange} from 'utils/rooms';
import {announceTribesMessage, getConversationKey, isReadingConversation} from 'utils/tribesChat';

// A notification the page has not seen before is news only if it is this recent. One that is older was rewritten,
// such as by an edit to the message it shows.
const NEWS_AGE = 10 * 60 * 1000;

/**
 * Pops up a message from a Tribes conversation over the page, and tells an open game to read it. Nothing pops up for
 * a conversation the player is reading already. Returns whether they are, in which case the count of unread
 * notifications is left alone: reading the message marks its notification read again a moment later, and the badge
 * would only flicker.
 */
const handleTribesMessage = (dispatch: AppDispatch, notification: Notification, previous?: Notification) => {
  const {id, is_read, payload} = notification;
  const isNews = previous
    ? previous.created_date !== notification.created_date
    : !is_read && Date.now() - new Date(notification.created_date).getTime() < NEWS_AGE;

  if (payload.notification_type === NotificationType.TRIBES_NEW_MESSAGES) {
    const key = getConversationKey(payload.tournament_id, payload.tribe.id, payload.from_tribe.id);
    if (is_read) {
      dispatch(hideChatBubble(key));
      return false;
    }
    if (!isNews) {
      dispatch(updateChatBubble({key, payload}));
      return false;
    }
    announceTribesMessage(payload.tournament_id);
    if (isReadingConversation(key)) return true;
    dispatch(showChatBubble({key, notificationId: id, payload, shownAt: Date.now()}));
    return false;
  }

  if (payload.notification_type === NotificationType.TRIBES_MENTION && !is_read && isNews) {
    announceTribesMessage(payload.tournament_id);
    const {from_tribe, to_tribe, tournament_id} = payload;
    // The player may be a citizen of either country of a letter
    const isReading =
      from_tribe.id !== null &&
      to_tribe.id !== null &&
      (isReadingConversation(getConversationKey(tournament_id, to_tribe.id, from_tribe.id)) ||
        isReadingConversation(getConversationKey(tournament_id, from_tribe.id, to_tribe.id)));
    if (!isReading) {
      dispatch(showChatBubble({key: `mention:${id}`, notificationId: id, payload, shownAt: Date.now()}));
    }
  }

  return false;
};

// A comment matters only where its post is loaded, and the author of a tip has updated the total already
const handleComment = (dispatch: AppDispatch, comment: Comment) => {
  const {posts, self} = store.getState() as RootState;
  if (!posts.posts.some(({id}) => id === comment.post)) return;
  dispatch(setComment(comment));
  if (comment.price_amount && comment.owner.id !== self.id) updateTips(dispatch, comment.post);
};

const handleCreateNotification = (dispatch: AppDispatch, socketData: any) => {
  const {notification, total_unread_count} = socketData;
  const {notifications} = store.getState() as RootState;
  const previous: Notification | undefined = notifications?.notifications?.[notification?.id];
  dispatch(setNotification(notification));
  const isReading = notification?.payload ? handleTribesMessage(dispatch, notification, previous) : false;

  if (
    notification?.payload?.comment &&
    [NotificationType.COMMENT_MENTION, NotificationType.POST_COMMENT].includes(notification.payload.notification_type)
  ) {
    dispatch(setComment(notification.payload.comment));
  }

  if (
    notification?.payload?.notification_type === NotificationType.CONNECT_FIVE_CHALLENGE &&
    notification.payload.challenge
  ) {
    const state = store.getState() as RootState;
    const selfId = state.self.id;
    if (selfId) {
      dispatch(upsertChallenge({challenge: notification.payload.challenge, selfId}));
    }
  }

  if (total_unread_count !== undefined && !isReading) {
    dispatch(setTotalUnreadCount(total_unread_count));
  }
};

const handleCreateTrade = (dispatch: AppDispatch, socketData: any) => {
  const {trade} = socketData;
  dispatch(setTrade(trade));

  const state = store.getState() as RootState;
  const {assetPairId} = getTradePriceChartData(state);
  if (!assetPairId) return;

  if (trade.asset_pair === assetPairId) {
    dispatch(processTrade(trade));
  }
};

const handleDeleteComment = (dispatch: AppDispatch, {comment_id, post_id}: {comment_id: number; post_id: number}) => {
  const comment = (store.getState() as RootState).comments[comment_id];
  dispatch(unsetComment(comment_id));
  if (comment?.price_amount) updateTips(dispatch, post_id);
};

const handleDeleteNotification = (dispatch: AppDispatch, socketData: any) => {
  const {notification_id, total_unread_count} = socketData;
  dispatch(unsetNotification(notification_id));
  dispatch(hideChatBubblesOf(notification_id));

  if (total_unread_count !== undefined) {
    dispatch(setTotalUnreadCount(total_unread_count));
  }
};

/**
 * Something happened in one of the member's private conversations. Every event carries the conversation the way this
 * member sees it, and how many messages they have not read in all.
 */
const handleDirectMessageEvent = (
  dispatch: AppDispatch,
  socketData: {
    conversation: Conversation;
    message?: DirectMessage;
    message_id?: number;
    total_unread_count: number;
    type: SocketDataType;
  },
) => {
  const {message, message_id, total_unread_count, type} = socketData;
  const userId = socketData.conversation.user.id;
  const bubbleKey = getDirectMessageBubbleKey(userId);
  const {chatBubbles, self} = store.getState() as RootState;
  const isIncoming = type === SocketDataType.CREATE_DIRECT_MESSAGE && userId !== self.id && message?.sender === userId;
  // A message that arrives in front of the member is read as it appears. The page says so to the API a moment
  // later, and the counts would only flicker until then.
  const isReading = isIncoming && isReadingDirectMessages(userId);
  const conversation = isReading ? {...socketData.conversation, unread_count: 0} : socketData.conversation;

  if (type === SocketDataType.CREATE_DIRECT_MESSAGE && message) {
    dispatch(receiveDirectMessage({conversation, message}));
  } else if (type === SocketDataType.UPDATE_DIRECT_MESSAGE && message) {
    dispatch(updateDirectMessage({conversation, message}));
  } else if (type === SocketDataType.DELETE_DIRECT_MESSAGE && message_id) {
    dispatch(removeDirectMessage({conversation, messageId: message_id, userId}));
  } else {
    dispatch(setDirectMessageConversation(conversation));
  }

  if (!isReading) dispatch(setTotalUnreadDirectMessageCount(total_unread_count));

  // The pop-up follows what is unread: it appears with a new message from the other member, says what the latest
  // message says now, and goes once the conversation is read, here or on another device
  const lastMessage = conversation.last_message;
  if (!conversation.unread_count || !lastMessage || lastMessage.sender === self.id) {
    dispatch(hideChatBubble(bubbleKey));
    return;
  }
  const payload = {
    message_preview: getDirectMessagePreview(lastMessage),
    notification_type: 'DIRECT_MESSAGE' as const,
    unread_count: conversation.unread_count,
    user: conversation.user,
  };
  if (isIncoming) dispatch(showChatBubble({key: bubbleKey, payload, shownAt: Date.now()}));
  else if (chatBubbles.bubbles.some(({key}) => key === bubbleKey))
    dispatch(updateChatBubble({key: bubbleKey, payload}));
};

const handleDeploymentUpdate = (dispatch: AppDispatch, deployment: FrontendDeployment) => {
  const storedTimestamp = localStorage.getItem(DEPLOYMENT_TIMESTAMP);

  if (!storedTimestamp || deployment.created_date > storedTimestamp) {
    dispatch(setCurrentDeployment(deployment));
    dispatch(setUpdateAvailable(true));
  } else {
    dispatch(setCurrentDeployment(deployment));
    dispatch(setUpdateAvailable(false));
  }
};

const handlePost = (
  dispatch: AppDispatch,
  {post, type}: {post: Post & {comments?: Comment[]}; type: SocketDataType},
) => {
  const {comments, ...postDetails} = post;
  const {outgoingPosts, self} = store.getState() as RootState;
  dispatch(receivePost({isNew: type === SocketDataType.CREATE_POST, post: postDetails}));

  // This can arrive before the response to the request that created the post
  if (type === SocketDataType.CREATE_POST && post.owner.id === self.id) {
    const outgoingPost = outgoingPosts.find(({content}) => content.trim() === post.content.trim());
    if (outgoingPost) dispatch(unsetOutgoingPost(outgoingPost.key));
  }
};

const handlePostLikes = (
  dispatch: AppDispatch,
  socketData: {is_liked: boolean; like_count: number; post_id: number; user_id: number},
) => {
  const {self} = store.getState() as RootState;
  dispatch(
    updatePostLikeStatus({
      isLiked: socketData.user_id === self.id ? socketData.is_liked : undefined,
      likeCount: socketData.like_count,
      postId: socketData.post_id,
    }),
  );
};

const updateTips = async (dispatch: AppDispatch, postId: number) => {
  try {
    await dispatch(updateTipAmounts(postId));
  } catch {
    // The total corrects itself the next time the posts are loaded
  }
};

const rootRouter = (dispatch: AppDispatch, event: MessageEvent) => {
  const socketData = JSON.parse(event.data);
  const {type} = socketData;

  if (type === SocketDataType.CHAT_ROOM_CHANGED) {
    announceRoomChange(socketData);
  } else if ([SocketDataType.CREATE_EXCHANGE_ORDER, SocketDataType.UPDATE_EXCHANGE_ORDER].includes(type)) {
    dispatch(setExchangeOrder(socketData.exchange_order));
    dispatch(updateOrderBookOrder(socketData.exchange_order));
  } else if (type === SocketDataType.UPDATE_CONNECT_FIVE_CHALLENGE) {
    const state = store.getState() as RootState;
    const selfId = state.self.id;
    if (selfId) {
      dispatch(upsertChallenge({challenge: socketData.challenge, selfId}));
    }
  } else if (type === SocketDataType.UPDATE_CONNECT_FIVE_MATCH) {
    if (socketData.match) {
      const state = store.getState() as RootState;
      const selfId = state.self.id;
      dispatch(upsertMatch({match: socketData.match, selfId}));
    }
  } else if ([SocketDataType.CREATE_COMMENT, SocketDataType.UPDATE_COMMENT].includes(type)) {
    handleComment(dispatch, socketData.comment);
  } else if ([SocketDataType.CREATE_POST, SocketDataType.UPDATE_POST].includes(type)) {
    handlePost(dispatch, socketData);
  } else if (type === SocketDataType.DELETE_COMMENT) {
    handleDeleteComment(dispatch, socketData);
  } else if (type === SocketDataType.DELETE_POST) {
    dispatch(unsetPost(socketData.post_id));
  } else if (type === SocketDataType.UPDATE_POST_LIKES) {
    handlePostLikes(dispatch, socketData);
  } else if (type === SocketDataType.UPDATE_POST_REACTIONS) {
    dispatch(updatePostReactions({postId: socketData.post_id, reactions: socketData.reactions}));
  } else if (type === SocketDataType.UPDATE_FEED_TYPING) {
    announceFeedTyping(socketData.user);
  } else if (type === SocketDataType.CREATE_NOTIFICATION) {
    handleCreateNotification(dispatch, socketData);
  } else if (type === SocketDataType.CREATE_TRADE) {
    handleCreateTrade(dispatch, socketData);
  } else if (
    [
      SocketDataType.CREATE_DIRECT_MESSAGE,
      SocketDataType.DELETE_DIRECT_MESSAGE,
      SocketDataType.UPDATE_CONVERSATION,
      SocketDataType.UPDATE_DIRECT_MESSAGE,
    ].includes(type)
  ) {
    handleDirectMessageEvent(dispatch, socketData);
  } else if (type === SocketDataType.UPDATE_DIRECT_MESSAGE_TYPING) {
    const typing = {until: Date.now() + TYPING_LIFETIME, userId: socketData.user_id};
    dispatch(setDirectMessageTyping(typing));
    window.setTimeout(() => dispatch(clearDirectMessageTyping(typing)), TYPING_LIFETIME);
  } else if (type === SocketDataType.DELETE_NOTIFICATION) {
    handleDeleteNotification(dispatch, socketData);
  } else if (type === SocketDataType.UPDATE_FRONTEND_DEPLOYMENT) {
    handleDeploymentUpdate(dispatch, socketData.frontend_deployment);
  } else if (type === SocketDataType.UPDATE_WALLET) {
    dispatch(setWallet(socketData.wallet));
  }
};

export default rootRouter;
