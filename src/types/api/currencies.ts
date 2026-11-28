export interface GetCurrenciesParams {
  // Only the currencies the member has coins of
  held?: boolean;
  no_wallet?: boolean;
  ordering?: string;
  // Only the currencies of this owner (a user id)
  owner?: number;
  page?: number;
  page_size?: number;
  search?: string;
}
