import {matchPath} from 'react-router-dom';

import {
  PATH_AUTHENTICATION,
  PATH_BACKGAMMON,
  PATH_BLACKJACK,
  PATH_CASINO,
  PATH_CHECKERS,
  PATH_CONNECT_FIVE,
  PATH_CURRENCIES,
  PATH_DOTS_AND_BOXES,
  PATH_EXCHANGE,
  PATH_GAMES,
  PATH_HEX,
  PATH_HOME,
  PATH_LANTERN_FIVE,
  PATH_LEGACY_FEED,
  PATH_LUMEN_SWITCHBACK,
  PATH_MANCALA,
  PATH_MESSAGES,
  PATH_NOTIFICATIONS,
  PATH_POST_DETAIL,
  PATH_PROFILE,
  PATH_REVERSI,
  PATH_ROULETTE,
  PATH_SHOAL_SURVEY,
  PATH_SLOTS,
  PATH_TRIBES,
  PATH_VIDEO_POKER,
  PATH_WALLETS,
} from 'constants/paths';
import {RootState} from 'types';
import {ROOM_PATH} from 'utils/rooms';

const BRAND = 'thenewboston';

const GAME_TITLES: [string, string][] = [
  [PATH_BACKGAMMON, 'Backgammon'],
  [PATH_SHOAL_SURVEY, 'Shoal Survey'],
  [PATH_BLACKJACK, 'Blackjack'],
  [PATH_CHECKERS, 'Checkers'],
  [PATH_CONNECT_FIVE, 'Connect Five'],
  [PATH_DOTS_AND_BOXES, 'Dots and Boxes'],
  [PATH_HEX, 'Hex'],
  [PATH_LANTERN_FIVE, 'Lantern Five'],
  [PATH_MANCALA, 'Mancala'],
  [PATH_LUMEN_SWITCHBACK, 'Lumen Switchback'],
  [PATH_REVERSI, 'Reversi'],
  [PATH_ROULETTE, 'Roulette'],
  [PATH_SLOTS, 'Slots'],
  [PATH_VIDEO_POKER, 'Video Poker'],
];

// Keep specific pages before their section fallbacks. Paths match the router, including trailing slashes.
const PAGE_TITLES: [string, string][] = [
  [PATH_HOME, '#general | Chats'],
  [PATH_LEGACY_FEED, '#general | Chats'],
  [PATH_AUTHENTICATION.CREATE_ACCOUNT, 'Create Account'],
  [PATH_AUTHENTICATION.SIGN_IN, 'Sign In'],
  [PATH_AUTHENTICATION.LOGOUT, 'Sign Out'],
  [PATH_GAMES, 'Games'],
  [PATH_MESSAGES, 'Chats'],
  [ROOM_PATH, 'Chats'],
  [PATH_NOTIFICATIONS, 'Notifications'],
  ['/connect-five/leaderboard', 'Leaderboard | Connect Five'],
  ['/currencies/home', 'Currencies'],
  ['/currencies/learn-more', 'Learn More | Currencies'],
  ['/exchange/learn-more', 'Learn More | Exchange'],
  ['/exchange/orders', 'Orders | Exchange'],
  ['/wallets/learn-more', 'Learn More | Wallets'],
  ['/tribes/guide', 'How to Play | Tribes'],
  ['/tribes/leaderboard', 'Leaderboard | Tribes'],
  ['/tribes/career', 'Career | Tribes'],
  ['/tribes/career/:id', 'Career | Tribes'],
];

const PROFILE_TITLES = new Map([
  ['coins', 'Coins'],
  ['followers', 'Followers'],
  ['following', 'Following'],
  ['invitations', 'Invitations'],
  ['photos', 'Photos'],
]);

const TRIBES_TITLES = new Map([
  ['guide', 'How to Play'],
  ['history', 'History'],
  ['home', 'Overview'],
  ['inventory', 'Inventory'],
  ['jobs', 'Job Board'],
  ['market', 'Marketplace'],
  ['military', 'Military'],
  ['pack', 'Inventory'],
  ['production', 'Work'],
  ['rosters', 'Countries'],
  ['tribe', 'Tribe'],
  ['work', 'Work'],
  ['world', 'World'],
]);

const SECTION_TITLES: [string, string][] = [
  [PATH_CASINO, 'Casino'],
  [PATH_CURRENCIES, 'Currencies'],
  [PATH_EXCHANGE, 'Exchange'],
  [PATH_TRIBES, 'Tournaments | Tribes'],
  [PATH_WALLETS, 'Wallets'],
];

const getTitle = (pathname: string, search: string, state: RootState): string | undefined => {
  const page = PAGE_TITLES.find(([path]) => matchPath(path, pathname));
  if (page) return page[1];

  const profile = matchPath(PATH_PROFILE, pathname);
  if (profile?.params.id) {
    const user = state.users[profile.params.id];
    const name = user?.username || `Profile #${profile.params.id}`;
    const section = PROFILE_TITLES.get((profile.params['*'] || '').replace(/\/$/, '').toLowerCase());
    return section ? `${section} | ${name}` : name;
  }

  const conversation = matchPath(`${PATH_MESSAGES}/:userId`, pathname);
  if (conversation?.params.userId) {
    if (state.self?.id === Number(conversation.params.userId)) return 'Saved messages | Chats';
    const name = state.directMessages.conversations[conversation.params.userId]?.user.username;
    return name ? `${name} | Chats` : 'Chats';
  }

  const currencyPage = matchPath('/currencies/:id', pathname);
  if (currencyPage?.params.id) {
    const currency = state.currencies.byId[Number(currencyPage.params.id)];
    const name = currency?.ticker || `Currency #${currencyPage.params.id}`;
    const tab = new URLSearchParams(search).get('tab');
    if (tab === 'supply') return `Supply | ${name}`;
    if (tab === 'whitepaper') return `Whitepaper | ${name}`;
    return `Holders | ${name}`;
  }

  const trade = matchPath('/exchange/trade/:assetPairId', pathname);
  if (trade?.params.assetPairId) {
    const pair = state.assetPairs[trade.params.assetPairId];
    return pair ? `${pair.primary_currency.ticker} / ${pair.secondary_currency.ticker} | Exchange` : 'Trade | Exchange';
  }

  const post = matchPath(PATH_POST_DETAIL, pathname);
  if (post) return `Post #${post.params.postId}`;

  const challenge = matchPath('/connect-five/challenges/:challengeId', pathname);
  if (challenge) return `Challenge #${challenge.params.challengeId} | Connect Five`;

  const game = GAME_TITLES.find(([path]) => matchPath(path, pathname));
  if (game) {
    const match = matchPath(game[0].replace('/*', '/matches/:matchId'), pathname);
    return match ? `Match #${match.params.matchId} | ${game[1]}` : game[1];
  }

  // Tribes selects tournament sections itself rather than mounting nested React Router routes.
  const tournament = /^\/tribes\/tournaments\/([1-9]\d*)(?:\/([^/]+))?\/?$/.exec(pathname);
  if (tournament && Number.isSafeInteger(Number(tournament[1]))) {
    const section = TRIBES_TITLES.get(tournament[2]) || 'Overview';
    return `${section} | Tribes Tournament #${tournament[1]}`;
  }

  return SECTION_TITLES.find(([path]) => matchPath(path, pathname))?.[1];
};

export const getPageTitle = (pathname: string, search: string, state: RootState): string => {
  const title = getTitle(pathname, search, state);
  return title ? `${title} | ${BRAND}` : BRAND;
};
