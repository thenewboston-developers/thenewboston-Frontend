import {DEFAULT_CURRENCY_TICKER} from 'constants/general';
import {ExchangeOrder} from 'types';

export enum TradeSide {
  BUY = 'buy',
  SELL = 'sell',
}

// Everything that is offered at one price
export interface PriceLevel {
  price: number;
  quantity: number;
}

// What buying a number of coins from the sellers comes to
export interface BuyQuote {
  // Coins that are for sale in all
  available: number;
  // What the coins that can be bought cost, at the price each seller asks
  cost: number;
  // The highest price among the sellers that are needed. The order is placed at this price, which is what makes it
  // reach all of them
  limitPrice: number | null;
  // The lowest price among them
  lowestPrice: number | null;
  // Coins of the request that the sellers can cover
  quantity: number;
}

// What the panel says under the figures, and whether the order can be placed
export interface TradeStatus {
  canSubmit: boolean;
  isError: boolean;
  text: string;
}

export interface TradeStatusParams {
  // Coins of the currency the member can sell
  coinBalance: number;
  // The price the member typed, null while the offers of the others set the price
  ownPrice: number | null;
  // The best offers of the other side come first: the lowest price for a buyer, the highest for a seller
  levels: PriceLevel[];
  // The price of an order of the member's own that this order would trade with, null when there is none. Nothing
  // stops an order from being matched with another one of the same member
  ownOrderPrice?: number | null;
  quantity: number | null;
  side: TradeSide;
  ticker: string;
  // What the member can pay with
  tnbBalance: number;
}

const TNB = DEFAULT_CURRENCY_TICKER;

const format = (value: number): string => value.toLocaleString();

// The amounts are whole coins. Anything else that is typed or pasted is dropped
export const cleanAmount = (value: string): string =>
  value
    .replace(/\D/g, '')
    .replace(/^0+(?=\d)/, '')
    .slice(0, 15);

export const getBuyQuote = (levels: PriceLevel[], quantity: number): BuyQuote => {
  const available = levels.reduce((total, level) => total + level.quantity, 0);
  const quote: BuyQuote = {available, cost: 0, limitPrice: null, lowestPrice: null, quantity: 0};
  let missing = quantity;

  for (const level of levels) {
    if (missing <= 0) break;

    const taken = Math.min(level.quantity, missing);
    quote.cost += taken * level.price;
    quote.limitPrice = level.price;
    if (quote.lowestPrice === null) quote.lowestPrice = level.price;
    quote.quantity += taken;
    missing -= taken;
  }

  return quote;
};

// The most coins the member can ask for: everything they have when selling, and as many as their balance covers when
// buying, at their own price or from the cheapest sellers on
export const getMaxQuantity = ({
  coinBalance,
  levels,
  ownPrice,
  side,
  tnbBalance,
}: Pick<TradeStatusParams, 'coinBalance' | 'levels' | 'ownPrice' | 'side' | 'tnbBalance'>): number => {
  if (side === TradeSide.SELL) return Math.max(coinBalance, 0);
  if (ownPrice !== null) return ownPrice > 0 ? Math.floor(tnbBalance / ownPrice) : 0;

  let quantity = 0;

  for (const level of levels) {
    if (level.price <= 0) break;

    // An order is placed at the price of the last seller it reaches, and that price is set aside for every coin of it.
    // So a dearer seller is only worth reaching when the balance covers all the coins at their price
    const covered = Math.floor(tnbBalance / level.price);
    if (covered <= quantity) break;

    const reachable = quantity + level.quantity;
    quantity = Math.min(reachable, covered);
    if (quantity < reachable) break;
  }

  return quantity;
};

// The orders arrive best price first. Orders at the same price are one offer to the member
export const getPriceLevels = (orders: ExchangeOrder[]): PriceLevel[] => {
  const levels: PriceLevel[] = [];

  for (const order of orders) {
    const quantity = order.quantity - order.filled_quantity;
    const last = levels[levels.length - 1];

    if (quantity > 0 && last && last.price === order.price) {
      last.quantity += quantity;
    } else if (quantity > 0) {
      levels.push({price: order.price, quantity});
    }
  }

  return levels;
};

// The price the order is placed at, null while it cannot be placed
export const getOrderPrice = ({levels, ownPrice, quantity, side}: TradeStatusParams): number | null => {
  if (ownPrice !== null) return ownPrice;
  if (!levels.length) return null;
  if (side === TradeSide.SELL) return levels[0].price;
  return getBuyQuote(levels, quantity || 0).limitPrice ?? levels[0].price;
};

// What the member pays (buying) or receives (selling), null until there is something to work out
export const getTotal = ({levels, ownPrice, quantity, side}: TradeStatusParams): number | null => {
  if (!quantity) return null;
  if (ownPrice !== null) return quantity * ownPrice;
  if (!levels.length) return null;
  if (side === TradeSide.SELL) return quantity * levels[0].price;
  return getBuyQuote(levels, quantity).cost;
};

const getBuyStatus = (params: TradeStatusParams): TradeStatus => {
  const {levels, ownPrice, quantity, ticker, tnbBalance} = params;
  const bestPrice = levels.length ? levels[0].price : null;

  if (ownPrice === null) {
    const quote = getBuyQuote(levels, quantity || 0);

    if (bestPrice === null) {
      return {
        canSubmit: false,
        isError: false,
        text: `Nobody is selling ${ticker} right now. Set the price you would pay and your order waits for a seller.`,
      };
    }

    if (!quantity) {
      return {
        canSubmit: false,
        isError: false,
        text: `${format(quote.available)} ${ticker} for sale, from ${format(bestPrice)} ${TNB} each.`,
      };
    }

    if (quantity > quote.available) {
      return {
        canSubmit: false,
        isError: true,
        text: `Only ${format(quote.available)} ${ticker} are for sale right now. Lower the amount, or set your own price and wait for a seller.`,
      };
    }

    // The order is placed at the highest price it needs, and that price is set aside for every coin until the sellers
    // are paid what they ask. The difference comes straight back
    const setAside = quantity * (quote.limitPrice as number);

    if (setAside > tnbBalance) {
      return {
        canSubmit: false,
        isError: true,
        text: `You need ${format(setAside)} ${TNB} for this and have ${format(tnbBalance)}.`,
      };
    }

    return {
      canSubmit: true,
      isError: false,
      text:
        quote.lowestPrice === quote.limitPrice
          ? `Bought right away at ${format(quote.limitPrice as number)} ${TNB} per coin.`
          : `Bought right away at ${format(quote.lowestPrice as number)} to ${format(quote.limitPrice as number)} ${TNB} per coin, cheapest first.`,
    };
  }

  if (!quantity || !ownPrice) {
    return {
      canSubmit: false,
      isError: false,
      text: `Your ${TNB} is set aside until a seller accepts your price or you cancel the order.`,
    };
  }

  const total = quantity * ownPrice;

  if (total > tnbBalance) {
    return {
      canSubmit: false,
      isError: true,
      text: `You need ${format(total)} ${TNB} for this and have ${format(tnbBalance)}.`,
    };
  }

  if (bestPrice !== null && ownPrice >= bestPrice) {
    return {
      canSubmit: true,
      isError: false,
      text: `Sellers already ask ${format(bestPrice)} ${TNB}, so this buys from them right away and pays what they ask.`,
    };
  }

  return {
    canSubmit: true,
    isError: false,
    text: `Waits as an open order until a seller accepts ${format(ownPrice)} ${TNB}. Your ${TNB} is set aside until then.`,
  };
};

const getSellStatus = (params: TradeStatusParams): TradeStatus => {
  const {coinBalance, levels, ownPrice, quantity, ticker} = params;
  const best = levels.length ? levels[0] : null;

  if (!coinBalance) return {canSubmit: false, isError: false, text: `You have no ${ticker} to sell.`};

  if (quantity && quantity > coinBalance) {
    return {canSubmit: false, isError: true, text: `You have ${format(coinBalance)} ${ticker} to sell.`};
  }

  if (ownPrice === null) {
    if (!best) {
      return {
        canSubmit: false,
        isError: false,
        text: `Nobody is offering to buy ${ticker} right now. Set your price and your order waits for a buyer.`,
      };
    }

    if (!quantity) {
      return {
        canSubmit: false,
        isError: false,
        text: `Buyers want ${format(best.quantity)} ${ticker} at ${format(best.price)} ${TNB} each.`,
      };
    }

    // A sale is always paid at the price of the seller, so a lower price to reach more buyers would lower what every
    // coin sells for. The best offer is as far as selling right away goes
    if (quantity > best.quantity) {
      return {
        canSubmit: false,
        isError: true,
        text: `Buyers want only ${format(best.quantity)} ${ticker} at this price. Lower the amount, or set your own price.`,
      };
    }

    return {canSubmit: true, isError: false, text: `Sold right away at ${format(best.price)} ${TNB} per coin.`};
  }

  if (!quantity || !ownPrice) {
    return {
      canSubmit: false,
      isError: false,
      text: `Your ${ticker} are set aside until a buyer accepts your price or you cancel the order.`,
    };
  }

  if (best && ownPrice <= best.price) {
    return {
      canSubmit: true,
      isError: false,
      text:
        ownPrice < best.price
          ? `A buyer offers ${format(best.price)} ${TNB}. This sells right away, but at your lower price of ${format(ownPrice)} ${TNB}.`
          : `A buyer offers ${format(best.price)} ${TNB}, so this sells right away.`,
    };
  }

  return {
    canSubmit: true,
    isError: false,
    text: `Waits as an open order until a buyer pays ${format(ownPrice)} ${TNB}. Your ${ticker} are set aside until then.`,
  };
};

export const getTradeStatus = (params: TradeStatusParams): TradeStatus => {
  const {ownOrderPrice, side, ticker} = params;
  const status = side === TradeSide.BUY ? getBuyStatus(params) : getSellStatus(params);

  // Trading with yourself moves nothing and only uses up the order that was waiting
  if (status.canSubmit && ownOrderPrice !== null && ownOrderPrice !== undefined) {
    return {
      canSubmit: false,
      isError: true,
      text:
        side === TradeSide.BUY
          ? `This would buy the ${ticker} you offer yourself at ${format(ownOrderPrice)} ${TNB}. Cancel that order first.`
          : `This would sell to your own offer to buy at ${format(ownOrderPrice)} ${TNB}. Cancel that order first.`,
    };
  }

  return status;
};
