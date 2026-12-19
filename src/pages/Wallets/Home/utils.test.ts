import axios from 'axios';

import {getAssetPairMarkets} from 'api/assetPairs';
import {ReservedAmount, Wallet, WalletActivity} from 'types';

import {
  filterWallets,
  getAllPages,
  getDayLabel,
  getMarkets,
  getReservedAmount,
  getReservedList,
  getTotalValue,
  getWalletTotal,
  getWalletValue,
  groupActivityByDay,
  isEmptyWallet,
  mergeActivity,
  sortWallets,
  WalletSort,
} from './utils';

jest.mock('axios', () => ({get: jest.fn()}));
jest.mock('utils/authentication', () => ({authorizationHeaders: () => ({headers: {Authorization: 'Bearer test'}})}));

const makeActivity = (id: string, timestamp: string): WalletActivity =>
  ({amount: 10, id, kind: 'transfer', timestamp}) as WalletActivity;

const makeWallet = (id: number, ticker: string, balance: number, domain: string | null = null): Wallet =>
  ({balance, currency: {domain, id, ticker}, id}) as Wallet;

const TNB = makeWallet(1, 'TNB', 500);
const ACID = makeWallet(2, 'ACID', 9000);
const BATTL = makeWallet(3, 'BATTL', 40, 'battlecore.app');
const EYE = makeWallet(4, 'EYE', 300);
const ZERO = makeWallet(5, 'ZERO', 0);

// EYE trades at 3 TNB and ZERO at 2 TNB, while ACID and BATTL have never been traded
const PRICES = {4: 3, 5: 2};

// Nothing waits in an open order
const NONE = {};

// 100 EYE wait in two offers to sell, and 50 TNB in an offer to buy
const RESERVED = getReservedList([
  {amount: 100, currency: 4, order_count: 2},
  {amount: 50, currency: 1, order_count: 1},
] as ReservedAmount[]);

describe('filterWallets', () => {
  it('keeps every wallet while the search is blank', () => {
    expect(filterWallets([TNB, ACID], '   ')).toEqual([TNB, ACID]);
  });

  it('matches the ticker and the domain, whatever the case', () => {
    expect(filterWallets([TNB, ACID, BATTL], 'ac')).toEqual([ACID]);
    expect(filterWallets([TNB, ACID, BATTL], 'BattleCore')).toEqual([BATTL]);
  });
});

describe('getAllPages', () => {
  it('follows the pages until there is no next one', async () => {
    const getPage = jest.fn(async (page: number) => ({next: page < 3 ? 'next' : null, results: [page]}));

    await expect(getAllPages(getPage)).resolves.toEqual([1, 2, 3]);
    expect(getPage).toHaveBeenCalledTimes(3);
  });
});

describe('getDayLabel', () => {
  const now = new Date(2026, 10, 28, 9, 30);

  it('names today and yesterday', () => {
    expect(getDayLabel(new Date(2026, 10, 28, 0, 5), now)).toBe('Today');
    expect(getDayLabel(new Date(2026, 10, 27, 23, 55), now)).toBe('Yesterday');
  });

  it('leaves the year out for the current year only', () => {
    expect(getDayLabel(new Date(2026, 8, 5), now)).toBe(
      new Date(2026, 8, 5).toLocaleDateString(undefined, {day: 'numeric', month: 'long'}),
    );
    expect(getDayLabel(new Date(2025, 8, 5), now)).toBe(
      new Date(2025, 8, 5).toLocaleDateString(undefined, {day: 'numeric', month: 'long', year: 'numeric'}),
    );
  });
});

describe('getMarkets', () => {
  it('keeps trading links for untraded pairs and distinguishes missing prices from zero', () => {
    const markets = getMarkets([
      {id: 10, primary_currency_id: 4, price: 3},
      {id: 11, primary_currency_id: 5, price: 0},
      {id: 12, primary_currency_id: 6, price: null},
    ]);

    expect(markets).toEqual({pairIds: {4: 10, 5: 11, 6: 12}, prices: {4: 3, 5: 0}});
  });

  it('requests each market page once with authentication and refreshes on the next load', async () => {
    const market = {id: 10, primary_currency_id: 4, price: 3};
    const untraded = {id: 11, primary_currency_id: 5, price: null};
    jest
      .mocked(axios.get)
      .mockResolvedValueOnce({data: {next: 'next', results: [market]}})
      .mockResolvedValueOnce({data: {next: null, results: [untraded]}})
      .mockResolvedValueOnce({data: {next: null, results: [{...market, price: 7}]}});

    await expect(getAllPages(getAssetPairMarkets)).resolves.toEqual([market, untraded]);
    await expect(getAllPages(getAssetPairMarkets)).resolves.toEqual([{...market, price: 7}]);
    expect(jest.mocked(axios.get).mock.calls).toEqual(
      [1, 2, 1].map((page) => [
        expect.stringMatching(/\/api\/asset-pairs\/markets$/),
        {headers: {Authorization: 'Bearer test'}, params: {page, page_size: 100}},
      ]),
    );
  });
});

describe('getReservedAmount and getWalletTotal', () => {
  it('reads what the open orders hold of the currency of a wallet', () => {
    expect(getReservedAmount(EYE, RESERVED)).toBe(100);
    expect(getReservedAmount(ACID, RESERVED)).toBe(0);
  });

  it('adds the coins in open orders to the coins in the wallet', () => {
    expect(getWalletTotal(EYE, RESERVED)).toBe(400);
    expect(getWalletTotal(EYE, NONE)).toBe(300);
  });
});

describe('getWalletValue and getTotalValue', () => {
  it('counts the default currency at face value', () => {
    expect(getWalletValue(TNB, PRICES, NONE)).toBe(500);
  });

  it('multiplies the balance by the last trade price', () => {
    expect(getWalletValue(EYE, PRICES, NONE)).toBe(900);
  });

  it('counts the coins that wait in open orders', () => {
    expect(getWalletValue(EYE, PRICES, RESERVED)).toBe(1200);
    expect(getWalletValue(TNB, PRICES, RESERVED)).toBe(550);
  });

  it('has no value for a currency that was never traded', () => {
    expect(getWalletValue(ACID, PRICES, NONE)).toBeNull();
  });

  it('adds up the wallets that have a value', () => {
    expect(getTotalValue([TNB, ACID, BATTL, EYE, ZERO], PRICES, NONE)).toBe(1400);
    expect(getTotalValue([TNB, ACID, BATTL, EYE, ZERO], PRICES, RESERVED)).toBe(1750);
  });
});

describe('groupActivityByDay', () => {
  it('groups consecutive activity of the same day under one label', () => {
    const now = new Date(2026, 10, 28, 12);
    const first = makeActivity('transfer-1', new Date(2026, 10, 28, 11).toISOString());
    const second = makeActivity('trade-2', new Date(2026, 10, 28, 8).toISOString());
    const third = makeActivity('mint-3', new Date(2026, 10, 27, 20).toISOString());

    expect(groupActivityByDay([first, second, third], now)).toEqual([
      {activity: [first, second], label: 'Today'},
      {activity: [third], label: 'Yesterday'},
    ]);
  });
});

describe('isEmptyWallet', () => {
  it('is empty with nothing in the wallet and nothing in orders', () => {
    expect(isEmptyWallet(ZERO, NONE)).toBe(true);
    expect(isEmptyWallet(EYE, NONE)).toBe(false);
  });

  it('is not empty while its coins wait in an open order', () => {
    const reserved = getReservedList([{amount: 25, currency: 5, order_count: 1}] as ReservedAmount[]);
    expect(isEmptyWallet(ZERO, reserved)).toBe(false);
  });
});

describe('mergeActivity', () => {
  it('puts the latest activity first and keeps the older activity once', () => {
    const older = makeActivity('transfer-1', '2026-11-01T10:00:00Z');
    const shown = makeActivity('trade-2', '2026-11-02T10:00:00Z');
    const latest = makeActivity('transfer-3', '2026-11-03T10:00:00Z');

    expect(mergeActivity([shown, older], [latest, shown])).toEqual([latest, shown, older]);
  });
});

describe('sortWallets', () => {
  const wallets = [ZERO, BATTL, TNB, ACID, EYE];

  it('sorts by value, then by balance for wallets without a price', () => {
    expect(sortWallets(wallets, WalletSort.VALUE, PRICES, NONE)).toEqual([EYE, TNB, ACID, BATTL, ZERO]);
  });

  it('sorts by balance', () => {
    expect(sortWallets(wallets, WalletSort.BALANCE, PRICES, NONE)).toEqual([ACID, TNB, EYE, BATTL, ZERO]);
  });

  it('sorts by ticker', () => {
    expect(sortWallets(wallets, WalletSort.TICKER, PRICES, NONE)).toEqual([ACID, BATTL, EYE, TNB, ZERO]);
  });

  it('ranks a wallet by what it holds together with its open orders', () => {
    expect(sortWallets([TNB, EYE], WalletSort.VALUE, PRICES, RESERVED)).toEqual([EYE, TNB]);
    expect(sortWallets([ACID, EYE, TNB], WalletSort.BALANCE, PRICES, RESERVED)).toEqual([ACID, TNB, EYE]);
  });

  it('leaves the given list untouched', () => {
    sortWallets(wallets, WalletSort.TICKER, PRICES, NONE);
    expect(wallets).toEqual([ZERO, BATTL, TNB, ACID, EYE]);
  });
});
