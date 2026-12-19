import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {AssetPairMarket, ReservedAmount, Wallet, WalletActivity} from 'types';

export enum WalletSort {
  BALANCE = 'balance',
  TICKER = 'ticker',
  VALUE = 'value',
}

export const WALLET_SORT_OPTIONS = [
  {label: 'Highest value', value: WalletSort.VALUE},
  {label: 'Highest balance', value: WalletSort.BALANCE},
  {label: 'Ticker A to Z', value: WalletSort.TICKER},
];

// What the markets say about each currency, keyed by currency id
export interface Markets {
  // Trading desk (asset pair) where the currency is traded against the default currency
  pairIds: Record<number, number>;
  // Last trade price of one coin, in the default currency
  prices: Record<number, number>;
}

// What the open orders of the member hold, keyed by currency id. These coins have left the wallets, but still belong
// to the member
export type Reserved = Record<number, ReservedAmount>;

export interface ActivityGroup {
  activity: WalletActivity[];
  label: string;
}

export const EMPTY_MARKETS: Markets = {pairIds: {}, prices: {}};

export const EMPTY_RESERVED: Reserved = {};

export const filterWallets = (wallets: Wallet[], searchTerm: string): Wallet[] => {
  const term = searchTerm.trim().toLowerCase();
  if (!term) return wallets;

  return wallets.filter(
    ({currency}) => currency.ticker.toLowerCase().includes(term) || !!currency.domain?.toLowerCase().includes(term),
  );
};

export const getAllPages = async <T>(
  getPage: (page: number) => Promise<{next: string | null; results: T[]}>,
): Promise<T[]> => {
  const results: T[] = [];
  let hasMore = true;
  let page = 1;

  while (hasMore) {
    // eslint-disable-next-line no-await-in-loop
    const response = await getPage(page);
    results.push(...response.results);
    hasMore = !!response.next;
    page += 1;
  }

  return results;
};

const isSameDay = (a: Date, b: Date): boolean =>
  a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();

export const getDayLabel = (date: Date, now: Date = new Date()): string => {
  if (isSameDay(date, now)) return 'Today';

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (isSameDay(date, yesterday)) return 'Yesterday';

  return date.toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'long',
    ...(date.getFullYear() === now.getFullYear() ? {} : {year: 'numeric'}),
  });
};

export const getMarkets = (marketItems: AssetPairMarket[]): Markets => {
  const markets: Markets = {pairIds: {}, prices: {}};

  for (const {id, primary_currency_id, price} of marketItems) {
    markets.pairIds[primary_currency_id] = id;
    if (price !== null) markets.prices[primary_currency_id] = price;
  }

  return markets;
};

// What the open orders of the member hold of the currency of a wallet
export const getReservedAmount = (wallet: Wallet, reserved: Reserved): number =>
  reserved[wallet.currency.id]?.amount || 0;

export const getReservedList = (items: ReservedAmount[]): Reserved => {
  const reserved: Reserved = {};

  for (const item of items) {
    reserved[item.currency] = item;
  }

  return reserved;
};

// Everything the member has of the currency of a wallet: what is in the wallet and what waits in open orders
export const getWalletTotal = (wallet: Wallet, reserved: Reserved): number =>
  wallet.balance + getReservedAmount(wallet, reserved);

// What a wallet is worth in the default currency, or null while its currency has never been traded
export const getWalletValue = (wallet: Wallet, prices: Markets['prices'], reserved: Reserved): number | null => {
  const total = getWalletTotal(wallet, reserved);
  if (wallet.currency.ticker === DEFAULT_CURRENCY_TICKER) return total;

  const price = prices[wallet.currency.id];
  return price === undefined ? null : total * price;
};

export const getTotalValue = (wallets: Wallet[], prices: Markets['prices'], reserved: Reserved): number =>
  wallets.reduce((total, wallet) => total + (getWalletValue(wallet, prices, reserved) || 0), 0);

// The activity arrives newest first, so each day is one unbroken run
export const groupActivityByDay = (activity: WalletActivity[], now: Date = new Date()): ActivityGroup[] => {
  const groups: ActivityGroup[] = [];

  for (const item of activity) {
    const label = getDayLabel(new Date(item.timestamp), now);
    const lastGroup = groups[groups.length - 1];

    if (lastGroup?.label === label) {
      lastGroup.activity.push(item);
    } else {
      groups.push({activity: [item], label});
    }
  }

  return groups;
};

// A wallet with nothing in it and nothing in orders. Trying a currency once leaves one behind
export const isEmptyWallet = (wallet: Wallet, reserved: Reserved): boolean => getWalletTotal(wallet, reserved) === 0;

// Newly fetched activity goes in front of what is already shown, without repeating any of it
export const mergeActivity = (current: WalletActivity[], latest: WalletActivity[]): WalletActivity[] => {
  const latestIds = new Set(latest.map(({id}) => id));
  return [...latest, ...current.filter(({id}) => !latestIds.has(id))];
};

export const sortWallets = (
  wallets: Wallet[],
  sort: WalletSort,
  prices: Markets['prices'],
  reserved: Reserved,
): Wallet[] => {
  const byTicker = (a: Wallet, b: Wallet) => a.currency.ticker.localeCompare(b.currency.ticker);
  const byTotal = (a: Wallet, b: Wallet) => getWalletTotal(b, reserved) - getWalletTotal(a, reserved);

  if (sort === WalletSort.TICKER) return [...wallets].sort(byTicker);

  if (sort === WalletSort.BALANCE) return [...wallets].sort((a, b) => byTotal(a, b) || byTicker(a, b));

  // A wallet without a market price is worth nothing here, so among those the fuller wallet comes first
  return [...wallets].sort(
    (a, b) =>
      (getWalletValue(b, prices, reserved) || 0) - (getWalletValue(a, prices, reserved) || 0) ||
      byTotal(a, b) ||
      byTicker(a, b),
  );
};
