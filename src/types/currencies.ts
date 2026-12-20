import {UserReadSerializer} from 'types/api/users';
import {CreatedModified} from 'types/createdModified';
import {Dict} from 'types/generic';

export interface Currency extends CreatedModified {
  description: string | null;
  discord_username: string | null;
  domain: string | null;
  facebook_username: string | null;
  github_username: string | null;
  id: number;
  instagram_username: string | null;
  linkedin_username: string | null;
  logo: string;
  owner: UserReadSerializer;
  pinterest_username: string | null;
  reddit_username: string | null;
  ticker: string;
  tiktok_username: string | null;
  twitch_username: string | null;
  x_username: string | null;
  youtube_username: string | null;
}

// A currency as the currencies API returns it, together with its figures. The wallets of a member carry them as well,
// currencies that arrive inside other objects (the own wallets, asset pairs) come without them
export interface CurrencyListing extends Currency {
  // Trading desk where the currency is traded against the default currency, which itself has none
  asset_pair_id: number | null;
  // The lowest price somebody sells a coin for and the highest price somebody offers for one, in the default
  // currency. Null when nobody sells or nobody offers
  best_ask: number | null;
  best_bid: number | null;
  // Members who have coins, in their wallet or waiting in an open order
  holder_count: number;
  last_trade_date: string | null;
  // The last trade price of one coin in the default currency, null until the first trade
  price: number | null;
  total_minted: number;
  // The coins members sent each other in public, with a post or as a tip on one: how often, and how many coins. Only
  // the page of one currency asks for these, a list of currencies comes without them
  transfer_count?: number;
  transfer_volume?: number;
  // What the member has in the wallet, null without a wallet (and for visitors)
  user_balance: number | null;
  // The coins of the member that wait in open orders: they have left the wallet, but still belong to the member
  user_reserved: number | null;
}

export type Currencies = Dict<Currency>;
