import {UserWallet} from 'types';

import {
  buildCoinSearchParams,
  clearRememberedWallets,
  CoinFilter,
  CoinSort,
  DEFAULT_COIN_QUERY,
  filterWallets,
  formatShare,
  getRememberedWallets,
  getShare,
  parseCoinSearchParams,
  rememberWallets,
  sortWallets,
} from './utils';

interface WalletOverrides {
  balance?: number;
  domain?: string | null;
  is_owner?: boolean;
  rank?: number;
  total_minted?: number;
  total_users?: number;
}

const makeWallet = (ticker: string, overrides: WalletOverrides = {}): UserWallet => {
  const {domain = null, total_minted = 1000, ...wallet} = overrides;

  return {
    balance: 100,
    currency: {domain, ticker, total_minted},
    id: ticker.charCodeAt(0),
    is_owner: false,
    rank: 1,
    total_users: 10,
    ...wallet,
  } as unknown as UserWallet;
};
const tickers = (userWallets: UserWallet[]) => userWallets.map(({currency}) => currency.ticker);

beforeEach(() => {
  clearRememberedWallets();
});

describe('the address of the tab', () => {
  it('leaves the defaults out', () => {
    expect(buildCoinSearchParams(DEFAULT_COIN_QUERY).toString()).toBe('');
  });

  it('holds everything that differs from the defaults and reads it back', () => {
    const query = {filter: CoinFilter.CREATED, sort: CoinSort.RANK};
    const params = buildCoinSearchParams(query);

    expect(params.toString()).toBe('show=created&sort=rank');
    expect(parseCoinSearchParams(params)).toEqual(query);
  });

  it('falls back to the defaults for anything it does not understand', () => {
    expect(parseCoinSearchParams(new URLSearchParams('show=mine&sort=luck'))).toEqual(DEFAULT_COIN_QUERY);
  });
});

describe('getShare', () => {
  it('is the part of the minted coins that the wallet holds', () => {
    expect(getShare(makeWallet('MOON', {balance: 250, total_minted: 1000}))).toBe(0.25);
  });

  it('never exceeds everything', () => {
    expect(getShare(makeWallet('MOON', {balance: 2000, total_minted: 1000}))).toBe(1);
  });

  it('is unknown for an external currency and for a currency without minted coins', () => {
    expect(getShare(makeWallet('VTX', {domain: 'vataxia-core.com', total_minted: 0}))).toBeNull();
    expect(getShare(makeWallet('NEW', {total_minted: 0}))).toBeNull();
  });
});

describe('formatShare', () => {
  it('rounds a large share and keeps the digits of a small one', () => {
    expect(formatShare(1)).toBe('100%');
    expect(formatShare(0.7342)).toBe('73.4%');
    expect(formatShare(0.2001)).toBe('20%');
    expect(formatShare(0.0265)).toBe('2.65%');
    expect(formatShare(0.0007)).toBe('0.07%');
  });

  it('says that a tiny share is more than nothing', () => {
    expect(formatShare(0.00002)).toBe('<0.01%');
    expect(formatShare(0)).toBe('0%');
  });
});

describe('filterWallets', () => {
  it('keeps the coins the member created', () => {
    const userWallets = [makeWallet('AAA', {is_owner: true}), makeWallet('BBB'), makeWallet('CCC', {is_owner: true})];

    expect(tickers(filterWallets(userWallets, CoinFilter.CREATED))).toEqual(['AAA', 'CCC']);
    expect(tickers(filterWallets(userWallets, CoinFilter.ALL))).toEqual(['AAA', 'BBB', 'CCC']);
  });
});

describe('sortWallets', () => {
  const userWallets = [
    makeWallet('BBB', {balance: 500, rank: 2, total_minted: 1000, total_users: 5}),
    makeWallet('DDD', {balance: 9000, rank: 4, total_minted: 1_000_000, total_users: 50}),
    makeWallet('AAA', {balance: 500, rank: 1, total_minted: 600, total_users: 3}),
    makeWallet('CCC', {balance: 70, domain: 'battlecore.app', rank: 1, total_minted: 0, total_users: 40}),
  ];

  it('puts the largest balance first, and equal balances by ticker', () => {
    expect(tickers(sortWallets(userWallets, CoinSort.BALANCE))).toEqual(['DDD', 'AAA', 'BBB', 'CCC']);
  });

  it('puts the highest rank first, the one among more holders ahead', () => {
    expect(tickers(sortWallets(userWallets, CoinSort.RANK))).toEqual(['CCC', 'AAA', 'BBB', 'DDD']);
  });

  it('puts the largest share first and the coins without a known share last', () => {
    expect(tickers(sortWallets(userWallets, CoinSort.SHARE))).toEqual(['AAA', 'BBB', 'DDD', 'CCC']);
  });

  it('orders by ticker', () => {
    expect(tickers(sortWallets(userWallets, CoinSort.TICKER))).toEqual(['AAA', 'BBB', 'CCC', 'DDD']);
  });

  it('leaves the coins it was given as they were', () => {
    sortWallets(userWallets, CoinSort.TICKER);

    expect(tickers(userWallets)).toEqual(['BBB', 'DDD', 'AAA', 'CCC']);
  });
});

describe('remembered coins', () => {
  it('returns the coins that were shown before', () => {
    expect(getRememberedWallets('0:1')).toBeNull();

    rememberWallets('0:1', [makeWallet('AAA')]);

    expect(tickers(getRememberedWallets('0:1')!)).toEqual(['AAA']);
  });

  it('forgets the members that were opened longest ago', () => {
    for (let index = 0; index < 20; index += 1) rememberWallets(`0:${index}`, []);
    // Opening a member again keeps them
    rememberWallets('0:0', []);
    rememberWallets('0:20', []);

    expect(getRememberedWallets('0:0')).not.toBeNull();
    expect(getRememberedWallets('0:1')).toBeNull();
    expect(getRememberedWallets('0:20')).not.toBeNull();
  });
});
