export interface GetCurrenciesParams {
  // Only the currencies somebody offers to sell right now
  for_sale?: boolean;
  // Only the currencies the member has coins of, the coins in their open orders included
  held?: boolean;
  no_wallet?: boolean;
  ordering?: string;
  // Only the currencies of this owner (a user id)
  owner?: number;
  page?: number;
  page_size?: number;
  search?: string;
}
