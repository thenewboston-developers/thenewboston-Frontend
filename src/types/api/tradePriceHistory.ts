export interface TradePricePoint {
  date: string;
  price: number;
}

// The stretch of time a price history covers, each of which ends now. A month is thirty days
export type TradePriceRange = 'all' | 'day' | 'month' | 'week';

// The price history of a currency pair: the price after its trades and a few totals, for the whole history or for the
// last day, week or month of it. A pair that was not traded in that time has no points and no high or low
export interface TradePriceHistory {
  asset_pair: number;
  // The dates of the first and the last trade are those of the whole history, whatever stretch was asked for
  first_trade_date: string | null;
  high: number | null;
  last_trade_date: string | null;
  low: number | null;
  // The price the pair had when the stretch began, null for the whole history and when it was not traded before
  open: number | null;
  points: TradePricePoint[];
  range: TradePriceRange;
  // Where the stretch begins, null for the whole history
  start_date: string | null;
  trade_count: number;
  // Coins of the primary currency that changed hands
  volume: number;
}
