import {createSelector} from '@reduxjs/toolkit';

import {Comment, RootState} from 'types';
import {RoomShortcut} from 'types/rooms';

const NO_ROOMS: RoomShortcut[] = [];

export const getAssetPairs = (state: RootState) => state.assetPairs;
export const getAuthPrompt = (state: RootState) => state.authPrompt;
export const getAuthentication = (state: RootState) => state.authentication;
export const getChatBubbles = (state: RootState) => state.chatBubbles.bubbles;
export const getComments = (state: RootState) => state.comments;
export const getConnectFiveActiveMatches = (state: RootState) => state.connectFive.activeMatches;
export const getConnectFiveChallengesById = (state: RootState) => state.connectFive.challengesById;
export const getConnectFiveCompletedMatches = (state: RootState) => state.connectFive.completedMatches;
export const getConnectFiveIncomingChallenges = (state: RootState) => state.connectFive.incomingChallenges;
export const getConnectFiveMatchesById = (state: RootState) => state.connectFive.matchesById;
export const getConnectFiveOutgoingChallenges = (state: RootState) => state.connectFive.outgoingChallenges;
export const getCurrencies = (state: RootState) => state.currencies.byId;
export const getDirectMessageConversations = (state: RootState) => state.directMessages.conversations;
export const getDirectMessageInbox = (state: RootState) => state.directMessages.inbox;
export const getDirectMessageSyncCount = (state: RootState) => state.directMessages.syncCount;
export const getDirectMessageThreads = (state: RootState) => state.directMessages.threads;
export const getDirectMessageTyping = (state: RootState) => state.directMessages.typing;
export const getExchangeOrders = (state: RootState) => state.exchangeOrders.exchangeOrders;
export const getFrontendDeployments = (state: RootState) => state.frontendDeployments;
export const getInvitationLimits = (state: RootState) => state.invitationLimits;
export const getInvitations = (state: RootState) => state.invitations;
export const getManager = (state: RootState) => state.manager;
export const getMemberRooms = (state: RootState) =>
  state.roomLists.ownerId === state.self.id ? state.roomLists.rooms : NO_ROOMS;
export const getMints = (state: RootState) => state.mints;
export const getNotifications = (state: RootState) => state.notifications.notifications || {};
export const getOrderBookBuyOrders = (state: RootState) => state.orderBook.buyOrders;
export const getOrderBookSellOrders = (state: RootState) => state.orderBook.sellOrders;
export const getOutgoingPosts = (state: RootState) => state.outgoingPosts;
export const getPosts = (state: RootState) => state.posts.posts;
export const getPublicChannels = (state: RootState) => state.roomLists.publicChannels;
export const getRememberedFeed = (state: RootState) => state.posts.feed;
export const getSelf = (state: RootState) => state.self;
export const getTotalUnreadDirectMessageCount = (state: RootState) => state.directMessages.totalUnreadCount;
export const getTotalUnreadNotificationCount = (state: RootState) => state.notifications.totalUnreadCount;
export const getTradePriceChartData = (state: RootState) => state.tradePriceChartData;
export const getTrades = (state: RootState) => state.trades;
export const getUserStats = (state: RootState) => state.userStats;
export const getUsers = (state: RootState) => state.users;
export const getWallets = (state: RootState) => state.wallets.wallets;
export const getWires = (state: RootState) => state.wires;
export const hasMoreExchangeOrders = (state: RootState) => state.exchangeOrders.hasMore;
export const hasMoreNotifications = (state: RootState) => state.notifications.hasMore;
export const hasMorePosts = (state: RootState) => state.posts.hasMore;
export const isLoadingExchangeOrders = (state: RootState) => state.exchangeOrders.isLoading;
export const isLoadingNotifications = (state: RootState) => state.notifications.isLoading;
export const isLoadingOrderBook = (state: RootState) => state.orderBook.isLoading;
export const isLoadingPosts = (state: RootState) => state.posts.isLoading;
export const isLoadingWallets = (state: RootState) => state.wallets.pagination.isLoading;

// Grouped once per change, so a page full of posts does not go through every loaded comment for each of them
const getCommentsByPost = createSelector([getComments], (comments) => {
  const commentsByPost = new Map<number, Comment[]>();
  Object.values(comments).forEach((comment) => {
    const commentsOfPost = commentsByPost.get(comment.post);
    if (commentsOfPost) commentsOfPost.push(comment);
    else commentsByPost.set(comment.post, [comment]);
  });
  commentsByPost.forEach((commentsOfPost) => {
    commentsOfPost.sort((a, b) => +new Date(a.created_date) - +new Date(b.created_date) || a.id - b.id);
  });
  return commentsByPost;
});

const NO_COMMENTS: Comment[] = [];

// Oldest first. The list is new after a change to any comment, so compare its items (with shallowEqual).
export const getCommentsOfPost = (state: RootState, postId: number): Comment[] =>
  getCommentsByPost(state).get(postId) ?? NO_COMMENTS;
