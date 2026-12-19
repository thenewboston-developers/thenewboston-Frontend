import {ExchangeOrder} from '../exchangeOrders';

export interface CreateExchangeOrderRequest {
  asset_pair: number;
  price: number;
  quantity: number;
  side: number;
}

export interface OrderBookResponse {
  buy_orders: ExchangeOrder[];
  sell_orders: ExchangeOrder[];
}

export interface GetExchangeOrdersParams {
  asset_pair?: number;
  // true: the orders that still wait to be filled, false: the orders that were filled or cancelled
  is_open?: boolean;
  page?: number;
  page_size?: number;
  primary_currency?: number;
}

// What the open orders of the member hold of one currency: the coins have left the wallet, but still belong to the member
export interface ReservedAmount {
  amount: number;
  currency: number;
  order_count: number;
}
