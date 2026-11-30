import {UserWallet} from 'types';

export enum CoinFilter {
  ALL = 'all',
  CREATED = 'created',
}

export enum CoinSort {
  BALANCE = 'balance',
  RANK = 'rank',
  SHARE = 'share',
  TICKER = 'ticker',
}

// What the tab is showing. It lives in the address of the page, so a reload, a shared link and the way back from a
// currency all land on the same coins
export interface CoinQuery {
  filter: CoinFilter;
  sort: CoinSort;
}

export const COIN_SORT_OPTIONS = [
  {label: 'Largest balance', value: CoinSort.BALANCE},
  {label: 'Highest rank', value: CoinSort.RANK},
  {label: 'Largest share', value: CoinSort.SHARE},
  {label: 'Ticker A to Z', value: CoinSort.TICKER},
];

export const DEFAULT_COIN_QUERY: CoinQuery = {filter: CoinFilter.ALL, sort: CoinSort.BALANCE};

const MAX_REMEMBERED_MEMBERS = 20;

const PARAMS = {filter: 'show', sort: 'sort'};

// The coins that were shown before, by member. Coins that are opened again (most often on the way back from a
// currency) appear at once and are then brought up to date
const rememberedWallets = new Map<string, UserWallet[]>();

export const buildCoinSearchParams = (query: CoinQuery): URLSearchParams => {
  const params = new URLSearchParams();

  if (query.filter !== DEFAULT_COIN_QUERY.filter) params.set(PARAMS.filter, query.filter);
  if (query.sort !== DEFAULT_COIN_QUERY.sort) params.set(PARAMS.sort, query.sort);

  return params;
};

export const clearRememberedWallets = () => {
  rememberedWallets.clear();
};

export const filterWallets = (userWallets: UserWallet[], filter: CoinFilter): UserWallet[] => {
  if (filter === CoinFilter.CREATED) return userWallets.filter(({is_owner}) => is_owner);
  return userWallets;
};

// "20%", "2.65%", "0.07%": the smaller the share, the more digits it takes to say anything
export const formatShare = (share: number): string => {
  const percent = share * 100;

  if (percent === 0) return '0%';
  if (percent < 0.01) return '<0.01%';

  return `${new Intl.NumberFormat(undefined, {maximumFractionDigits: percent < 10 ? 2 : 1}).format(percent)}%`;
};

export const getRememberedWallets = (key: string): UserWallet[] | null => rememberedWallets.get(key) || null;

// The part of all minted coins that the wallet holds, from 0 to 1. Unknown for an external currency, which is minted
// on its own network, and for a currency without a record of what was minted
export const getShare = ({balance, currency}: UserWallet): number | null => {
  if (currency.domain || !currency.total_minted) return null;
  return Math.min(balance / currency.total_minted, 1);
};

export const getSummaryNoun = (count: number): string => (count === 1 ? 'coin' : 'coins');

// Anything the address does not say, or says wrong, falls back to the default
export const parseCoinSearchParams = (params: URLSearchParams): CoinQuery => {
  const filter = params.get(PARAMS.filter) as CoinFilter;
  const sort = params.get(PARAMS.sort) as CoinSort;

  return {
    filter: Object.values(CoinFilter).includes(filter) ? filter : DEFAULT_COIN_QUERY.filter,
    sort: Object.values(CoinSort).includes(sort) ? sort : DEFAULT_COIN_QUERY.sort,
  };
};

export const rememberWallets = (key: string, userWallets: UserWallet[]) => {
  // Setting a key again moves it to the end, which leaves the member that was opened longest ago in front
  rememberedWallets.delete(key);
  rememberedWallets.set(key, userWallets);

  if (rememberedWallets.size > MAX_REMEMBERED_MEMBERS) {
    rememberedWallets.delete(rememberedWallets.keys().next().value as string);
  }
};

// Every order ends on the ticker, so coins that are equal in what was asked for always come in the same order
export const sortWallets = (userWallets: UserWallet[], sort: CoinSort): UserWallet[] => {
  const byTicker = (a: UserWallet, b: UserWallet) => a.currency.ticker.localeCompare(b.currency.ticker);

  const comparators: Record<CoinSort, (a: UserWallet, b: UserWallet) => number> = {
    [CoinSort.BALANCE]: (a, b) => b.balance - a.balance,
    // The same rank says more among many holders than among a few
    [CoinSort.RANK]: (a, b) => a.rank - b.rank || b.total_users - a.total_users,
    // Coins without a known share come last
    [CoinSort.SHARE]: (a, b) => (getShare(b) ?? -1) - (getShare(a) ?? -1),
    [CoinSort.TICKER]: byTicker,
  };

  return [...userWallets].sort((a, b) => comparators[sort](a, b) || byTicker(a, b));
};
