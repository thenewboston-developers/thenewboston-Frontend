export interface TradePricePoint {
  date: string;
  price: number;
}

// The whole price history of a currency pair: the price after its trades and a few totals. A pair that was never
// traded has no points, no dates and no high or low
export interface TradePriceHistory {
  asset_pair: number;
  first_trade_date: string | null;
  high: number | null;
  last_trade_date: string | null;
  low: number | null;
  points: TradePricePoint[];
  trade_count: number;
  // Coins of the primary currency that changed hands
  volume: number;
}
