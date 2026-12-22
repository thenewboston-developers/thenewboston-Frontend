import {combineReducers, configureStore, UnknownAction} from '@reduxjs/toolkit';
import * as Sentry from '@sentry/react';
import {
  createMigrate,
  FLUSH,
  PAUSE,
  PERSIST,
  persistReducer,
  persistStore,
  PURGE,
  REGISTER,
  REHYDRATE,
} from 'redux-persist';
import storage from 'redux-persist/lib/storage';

import {LOGOUT_USER} from 'store/actions';
import assetPairsReducer from 'store/assetPairs';
import authenticationReducer from 'store/authentication';
import authPromptReducer from 'store/authPrompt';
import backgammonReducer from 'store/backgammon';
import battleshipReducer from 'store/battleship';
import chatBubblesReducer from 'store/chatBubbles';
import checkersReducer from 'store/checkers';
import chessReducer from 'store/chess';
import commentsReducer from 'store/comments';
import connectFiveReducer from 'store/connectFive';
import currenciesReducer from 'store/currencies';
import directMessagesReducer from 'store/directMessages';
import dotsAndBoxesReducer from 'store/dotsAndBoxes';
import exchangeOrdersReducer from 'store/exchangeOrders';
import frontendDeploymentsReducer from 'store/frontendDeployments';
import hexReducer from 'store/hex';
import invitationLimitsReducer from 'store/invitationLimits';
import invitationsReducer from 'store/invitations';
import managerReducer from 'store/manager';
import mancalaReducer from 'store/mancala';
import migrations from 'store/migrations';
import mintsReducer from 'store/mints';
import notificationsReducer from 'store/notifications';
import orderBookReducer from 'store/orderBook';
import outgoingPostsReducer from 'store/outgoingPosts';
import postsReducer from 'store/posts';
import reversiReducer from 'store/reversi';
import roomListsReducer from 'store/roomLists';
import selfReducer from 'store/self';
import tradePriceChartDataReducer from 'store/tradePriceChartData';
import tradesReducer from 'store/trades';
import usersReducer from 'store/users';
import userStatsReducer from 'store/userStats';
import walletsReducer from 'store/wallets';
import wiresReducer from 'store/wires';
import {hideTokens} from 'utils/sentry';

const rootReducer = combineReducers({
  assetPairs: assetPairsReducer,
  authPrompt: authPromptReducer,
  authentication: authenticationReducer,
  backgammon: backgammonReducer,
  battleship: battleshipReducer,
  chatBubbles: chatBubblesReducer,
  checkers: checkersReducer,
  chess: chessReducer,
  comments: commentsReducer,
  connectFive: connectFiveReducer,
  currencies: currenciesReducer,
  directMessages: directMessagesReducer,
  dotsAndBoxes: dotsAndBoxesReducer,
  exchangeOrders: exchangeOrdersReducer,
  frontendDeployments: frontendDeploymentsReducer,
  hex: hexReducer,
  invitationLimits: invitationLimitsReducer,
  invitations: invitationsReducer,
  manager: managerReducer,
  mancala: mancalaReducer,
  mints: mintsReducer,
  notifications: notificationsReducer,
  orderBook: orderBookReducer,
  outgoingPosts: outgoingPostsReducer,
  posts: postsReducer,
  reversi: reversiReducer,
  roomLists: roomListsReducer,
  self: selfReducer,
  tradePriceChartData: tradePriceChartDataReducer,
  trades: tradesReducer,
  userStats: userStatsReducer,
  users: usersReducer,
  wallets: walletsReducer,
  wires: wiresReducer,
});

const appReducer = (state: any, action: UnknownAction) => {
  if (action.type === LOGOUT_USER) state = undefined;
  return rootReducer(state, action);
};

const persistConfig = {
  key: 'thenewboston',
  migrate: createMigrate(migrations, {debug: false}),
  storage,
  version: 4,
  blacklist: [
    'authPrompt',
    'backgammon',
    'battleship',
    // A bubble is news of the moment, not worth showing again after a reload
    'chatBubbles',
    'checkers',
    'chess',
    // Every page fetches its posts again, so storing them (and all comments ever loaded) only slowed the browser down
    'comments',
    // Private conversations are read from the API each time and never written to the browser's storage
    'directMessages',
    'dotsAndBoxes',
    'frontendDeployments',
    'hex',
    'mancala',
    'outgoingPosts',
    'posts',
    'reversi',
    // Memberships and private group names live only for this session.
    'roomLists',
  ],
};

const persistedReducer = persistReducer(persistConfig, appReducer);

const sentryReduxEnhancer = Sentry.createReduxEnhancer({
  actionTransformer: hideTokens,
  stateTransformer: (state) => hideTokens(state),
});

export const store = configureStore({
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, PAUSE, PERSIST, PURGE, REGISTER, REHYDRATE],
      },
    }),
  reducer: persistedReducer,
  enhancers: (getDefaultEnhancers) => {
    return getDefaultEnhancers().concat(sentryReduxEnhancer);
  },
});

export const persistor = persistStore(store);
