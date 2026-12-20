import {ExchangeOrder} from 'types';

import {
  cleanAmount,
  getBuyQuote,
  getMaxQuantity,
  getOrderPrice,
  getPriceLevels,
  getTotal,
  getTradeStatus,
  TradeSide,
  TradeStatusParams,
} from './utils';

const makeOrder = (price: number, quantity: number, filled_quantity = 0): ExchangeOrder =>
  ({filled_quantity, price, quantity}) as ExchangeOrder;

// Sellers ask 10 TNB for 20 coins and 12 TNB for 10 more
const ASKS = [
  {price: 10, quantity: 20},
  {price: 12, quantity: 10},
];
// Buyers offer 8 TNB for 15 coins and 7 TNB for 40 more
const BIDS = [
  {price: 8, quantity: 15},
  {price: 7, quantity: 40},
];

const buy = (overrides: Partial<TradeStatusParams> = {}): TradeStatusParams => ({
  coinBalance: 0,
  levels: ASKS,
  ownPrice: null,
  quantity: null,
  side: TradeSide.BUY,
  ticker: 'EYE',
  tnbBalance: 1000,
  ...overrides,
});

const sell = (overrides: Partial<TradeStatusParams> = {}): TradeStatusParams => ({
  coinBalance: 100,
  levels: BIDS,
  ownPrice: null,
  quantity: null,
  side: TradeSide.SELL,
  ticker: 'EYE',
  tnbBalance: 0,
  ...overrides,
});

describe('cleanAmount', () => {
  it('keeps whole numbers only', () => {
    expect(cleanAmount('12')).toBe('12');
    expect(cleanAmount('1,250.75')).toBe('125075');
    expect(cleanAmount('-5')).toBe('5');
    expect(cleanAmount('abc')).toBe('');
    expect(cleanAmount('007')).toBe('7');
    expect(cleanAmount('0')).toBe('0');
  });
});

describe('getPriceLevels', () => {
  it('adds up what is left of the orders at each price', () => {
    const orders = [makeOrder(10, 15), makeOrder(10, 10, 5), makeOrder(12, 10), makeOrder(13, 4, 4)];

    expect(getPriceLevels(orders)).toEqual(ASKS);
  });
});

describe('getBuyQuote', () => {
  it('takes the cheapest coins first', () => {
    expect(getBuyQuote(ASKS, 5)).toEqual({available: 30, cost: 50, limitPrice: 10, lowestPrice: 10, quantity: 5});
    expect(getBuyQuote(ASKS, 25)).toEqual({available: 30, cost: 260, limitPrice: 12, lowestPrice: 10, quantity: 25});
  });

  it('stops at what is for sale', () => {
    expect(getBuyQuote(ASKS, 50)).toEqual({available: 30, cost: 320, limitPrice: 12, lowestPrice: 10, quantity: 30});
    expect(getBuyQuote([], 5)).toEqual({available: 0, cost: 0, limitPrice: null, lowestPrice: null, quantity: 0});
  });
});

describe('getMaxQuantity', () => {
  it('is everything the member has when selling', () => {
    expect(getMaxQuantity(sell({coinBalance: 100}))).toBe(100);
    expect(getMaxQuantity(sell({coinBalance: 0}))).toBe(0);
  });

  it('is what the balance covers when buying from the sellers, cheapest first', () => {
    expect(getMaxQuantity(buy({tnbBalance: 95}))).toBe(9);
    expect(getMaxQuantity(buy({tnbBalance: 200}))).toBe(20);
    expect(getMaxQuantity(buy({tnbBalance: 9}))).toBe(0);
  });

  it('reaches a dearer seller only when the balance covers every coin at their price', () => {
    // The order is placed at 12 TNB as soon as it takes one coin of the second seller, and 21 coins at 12 TNB are
    // more than 230 TNB
    expect(getMaxQuantity(buy({tnbBalance: 230}))).toBe(20);
    expect(getMaxQuantity(buy({tnbBalance: 252}))).toBe(21);
    expect(getMaxQuantity(buy({tnbBalance: 300}))).toBe(25);
  });

  it.each([10, 95, 200, 230, 252, 300, 359, 360, 1000])(
    'is an amount that %i TNB can place, and no less',
    (tnbBalance) => {
      const quantity = getMaxQuantity(buy({tnbBalance}));

      expect(getTradeStatus(buy({quantity, tnbBalance})).canSubmit).toBe(true);
      // One coin more is one too many
      expect(getTradeStatus(buy({quantity: quantity + 1, tnbBalance})).canSubmit).toBe(false);
    },
  );

  it('is no more than the sellers have', () => {
    expect(getMaxQuantity(buy({tnbBalance: 1000}))).toBe(30);
    expect(getMaxQuantity(buy({levels: [], tnbBalance: 1000}))).toBe(0);
  });

  it('is what the balance pays for at a price of the member, whatever the sellers have', () => {
    expect(getMaxQuantity(buy({ownPrice: 7, tnbBalance: 1000}))).toBe(142);
    expect(getMaxQuantity(buy({ownPrice: 0, tnbBalance: 1000}))).toBe(0);
  });
});

describe('getOrderPrice and getTotal', () => {
  it('buys at the highest price that is needed and pays what each seller asks', () => {
    expect(getOrderPrice(buy({quantity: 5}))).toBe(10);
    expect(getTotal(buy({quantity: 5}))).toBe(50);
    expect(getOrderPrice(buy({quantity: 25}))).toBe(12);
    expect(getTotal(buy({quantity: 25}))).toBe(260);
  });

  it('sells at the highest offer', () => {
    expect(getOrderPrice(sell({quantity: 10}))).toBe(8);
    expect(getTotal(sell({quantity: 10}))).toBe(80);
  });

  it('uses the price the member names', () => {
    expect(getOrderPrice(buy({ownPrice: 9, quantity: 5}))).toBe(9);
    expect(getTotal(buy({ownPrice: 9, quantity: 5}))).toBe(45);
    expect(getTotal(sell({ownPrice: 11, quantity: 5}))).toBe(55);
  });

  it('has nothing to say without an amount or without offers', () => {
    expect(getTotal(buy())).toBeNull();
    expect(getOrderPrice(buy({levels: [], quantity: 5}))).toBeNull();
    expect(getTotal(buy({levels: [], quantity: 5}))).toBeNull();
    expect(getOrderPrice(buy())).toBe(10);
  });
});

describe('getTradeStatus when buying', () => {
  it('says what is for sale before an amount is entered', () => {
    expect(getTradeStatus(buy())).toEqual({
      canSubmit: false,
      isError: false,
      text: '30 EYE for sale, from 10 TNB each.',
    });
  });

  it('buys right away from one or from several sellers', () => {
    expect(getTradeStatus(buy({quantity: 5}))).toEqual({
      canSubmit: true,
      isError: false,
      text: 'Bought right away at 10 TNB per coin.',
    });
    expect(getTradeStatus(buy({quantity: 25})).text).toBe(
      'Bought right away at 10 to 12 TNB per coin, cheapest first.',
    );
  });

  it('does not offer more than is for sale', () => {
    const status = getTradeStatus(buy({quantity: 31}));

    expect(status.canSubmit).toBe(false);
    expect(status.isError).toBe(true);
    expect(status.text).toContain('Only 30 EYE are for sale right now');
  });

  it('needs the highest price for every coin, which is what the order sets aside', () => {
    // 25 coins cost 260 TNB, but the order holds 25 × 12 until the sellers are paid
    expect(getTradeStatus(buy({quantity: 25, tnbBalance: 299}))).toEqual({
      canSubmit: false,
      isError: true,
      text: 'You need 300 TNB for this and have 299.',
    });
    expect(getTradeStatus(buy({quantity: 25, tnbBalance: 300})).canSubmit).toBe(true);
  });

  it('asks for a price when nobody is selling', () => {
    const status = getTradeStatus(buy({levels: []}));

    expect(status.canSubmit).toBe(false);
    expect(status.text).toContain('Nobody is selling EYE right now');
  });

  it('says whether an order at an own price waits or buys right away', () => {
    expect(getTradeStatus(buy({ownPrice: 9, quantity: 5})).text).toBe(
      'Waits as an open order until a seller accepts 9 TNB. Your TNB is set aside until then.',
    );
    expect(getTradeStatus(buy({ownPrice: 11, quantity: 5})).text).toBe(
      'Sellers already ask 10 TNB, so this buys from them right away and pays what they ask.',
    );
    expect(getTradeStatus(buy({ownPrice: 9, quantity: 5})).canSubmit).toBe(true);
  });

  it('holds back an order at an own price until both figures are there and affordable', () => {
    expect(getTradeStatus(buy({ownPrice: 0, quantity: 5})).canSubmit).toBe(false);
    expect(getTradeStatus(buy({ownPrice: 9, quantity: null})).canSubmit).toBe(false);
    expect(getTradeStatus(buy({ownPrice: 9, quantity: 200}))).toEqual({
      canSubmit: false,
      isError: true,
      text: 'You need 1,800 TNB for this and have 1,000.',
    });
  });

  it('does not buy from an order of the member', () => {
    expect(getTradeStatus(buy({ownOrderPrice: 10, quantity: 5}))).toEqual({
      canSubmit: false,
      isError: true,
      text: 'This would buy the EYE you offer yourself at 10 TNB. Cancel that order first.',
    });
    // What cannot be placed anyway keeps its own reason
    expect(getTradeStatus(buy({ownOrderPrice: 10, quantity: 31})).text).toContain('Only 30 EYE are for sale');
  });
});

describe('getTradeStatus when selling', () => {
  it('says what buyers want before an amount is entered', () => {
    expect(getTradeStatus(sell())).toEqual({
      canSubmit: false,
      isError: false,
      text: 'Buyers want 15 EYE at 8 TNB each.',
    });
  });

  it('sells right away, up to what the best offer takes', () => {
    expect(getTradeStatus(sell({quantity: 15}))).toEqual({
      canSubmit: true,
      isError: false,
      text: 'Sold right away at 8 TNB per coin.',
    });

    const status = getTradeStatus(sell({quantity: 16}));
    expect(status.canSubmit).toBe(false);
    expect(status.text).toContain('Buyers want only 15 EYE at this price');
  });

  it('cannot sell more than the member has, or anything without coins', () => {
    expect(getTradeStatus(sell({coinBalance: 10, quantity: 11}))).toEqual({
      canSubmit: false,
      isError: true,
      text: 'You have 10 EYE to sell.',
    });
    expect(getTradeStatus(sell({coinBalance: 0, quantity: 5}))).toEqual({
      canSubmit: false,
      isError: false,
      text: 'You have no EYE to sell.',
    });
  });

  it('asks for a price when nobody offers to buy', () => {
    const status = getTradeStatus(sell({levels: []}));

    expect(status.canSubmit).toBe(false);
    expect(status.text).toContain('Nobody is offering to buy EYE right now');
  });

  it('says whether an order at an own price waits or sells right away', () => {
    expect(getTradeStatus(sell({ownPrice: 11, quantity: 5})).text).toBe(
      'Waits as an open order until a buyer pays 11 TNB. Your EYE are set aside until then.',
    );
    expect(getTradeStatus(sell({ownPrice: 8, quantity: 5})).text).toBe(
      'A buyer offers 8 TNB, so this sells right away.',
    );
    // A sale is paid at the price of the seller, so a price below the best offer gives money away
    expect(getTradeStatus(sell({ownPrice: 6, quantity: 5})).text).toBe(
      'A buyer offers 8 TNB. This sells right away, but at your lower price of 6 TNB.',
    );
  });

  it('does not sell to an order of the member', () => {
    expect(getTradeStatus(sell({ownOrderPrice: 8, quantity: 5})).text).toBe(
      'This would sell to your own offer to buy at 8 TNB. Cancel that order first.',
    );
  });
});
