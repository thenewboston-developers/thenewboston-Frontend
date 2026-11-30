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
  // Wallets with coins in them
  holder_count: number;
  // Last trade price of one coin in the default currency, null until the first trade
  price: number | null;
  total_minted: number;
  // What the signed-in member has of the currency, null without a wallet
  user_balance: number | null;
}

export type Currencies = Dict<Currency>;
