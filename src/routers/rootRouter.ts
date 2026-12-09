import {DEPLOYMENT_TIMESTAMP} from 'constants/localStorage';
import {NotificationType, SocketDataType} from 'enums';
import {getTradePriceChartData} from 'selectors/state';
import {store} from 'store';
import {hideChatBubble, hideChatBubblesOf, showChatBubble, updateChatBubble} from 'store/chatBubbles';
import {setComment} from 'store/comments';
import {upsertChallenge, upsertMatch} from 'store/connectFive';
import {setExchangeOrder} from 'store/exchangeOrders';
import {setCurrentDeployment, setUpdateAvailable} from 'store/frontendDeployments';
import {setNotification, setTotalUnreadCount, unsetNotification} from 'store/notifications';
import {updateOrderBookOrder} from 'store/orderBook';
import {processTrade} from 'store/tradePriceChartData';
import {setTrade} from 'store/trades';
import {setWallet} from 'store/wallets';
import {AppDispatch, Notification, RootState} from 'types';
import {FrontendDeployment} from 'types/frontendDeployment';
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

const handleDeleteNotification = (dispatch: AppDispatch, socketData: any) => {
  const {notification_id, total_unread_count} = socketData;
  dispatch(unsetNotification(notification_id));
  dispatch(hideChatBubblesOf(notification_id));

  if (total_unread_count !== undefined) {
    dispatch(setTotalUnreadCount(total_unread_count));
  }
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

const rootRouter = (dispatch: AppDispatch, event: MessageEvent) => {
  const socketData = JSON.parse(event.data);
  const {type} = socketData;

  if ([SocketDataType.CREATE_EXCHANGE_ORDER, SocketDataType.UPDATE_EXCHANGE_ORDER].includes(type)) {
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
  } else if (type === SocketDataType.CREATE_NOTIFICATION) {
    handleCreateNotification(dispatch, socketData);
  } else if (type === SocketDataType.CREATE_TRADE) {
    handleCreateTrade(dispatch, socketData);
  } else if (type === SocketDataType.DELETE_NOTIFICATION) {
    handleDeleteNotification(dispatch, socketData);
  } else if (type === SocketDataType.UPDATE_FRONTEND_DEPLOYMENT) {
    handleDeploymentUpdate(dispatch, socketData.frontend_deployment);
  } else if (type === SocketDataType.UPDATE_WALLET) {
    dispatch(setWallet(socketData.wallet));
  }
};

export default rootRouter;
