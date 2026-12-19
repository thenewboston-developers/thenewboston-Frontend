import {ExchangeOrderSide, ExchangeOrderStatus} from 'enums';
import {ExchangeOrder} from 'types';

// What an open order still holds. It has left the wallet, and comes back when the order is cancelled
export const getSetAside = (order: ExchangeOrder): string => {
  const {asset_pair, filled_quantity, price, quantity} = order;
  const remaining = quantity - filled_quantity;

  return isBuyOrder(order)
    ? `${(remaining * price).toLocaleString()} ${asset_pair.secondary_currency.ticker}`
    : `${remaining.toLocaleString()} ${asset_pair.primary_currency.ticker}`;
};

export const isBuyOrder = ({side}: ExchangeOrder): boolean => side === ExchangeOrderSide.BUY;

// An order that still waits for somebody to trade with
export const isOpenOrder = ({status}: ExchangeOrder): boolean => {
  return status === ExchangeOrderStatus.OPEN || status === ExchangeOrderStatus.PARTIALLY_FILLED;
};
