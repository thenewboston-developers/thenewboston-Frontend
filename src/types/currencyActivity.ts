import {CurrencyTinySerializer} from 'types/api/tradeHistory';
import {PaginatedResponse} from 'types/pagination';

export type CurrencyActivityKind = 'mint' | 'trade' | 'transfer';

// As much of a member as a line of the activity shows
export interface CurrencyActivityUser {
  avatar: string | null;
  avatar_thumbnail: string | null;
  id: number;
  username: string;
}

// One thing that happened with the coins of a currency, in public
export interface CurrencyActivity {
  // Coins of the currency that moved, or that were minted
  amount: number;
  // The comment that carried a tip
  comment_id: number | null;
  // The start of what the post or the comment says
  content: string | null;
  id: string;
  kind: CurrencyActivityKind;
  // The post that sent the coins, or the post that was tipped
  post_id: number | null;
  // A trade: what one coin went for, and the currency it was paid in
  price: number | null;
  price_currency: CurrencyTinySerializer | null;
  // Who the coins went to: the buyer of a trade, the member who received them, or the owner who minted them
  recipient: CurrencyActivityUser;
  // Who the coins came from: the seller of a trade or the member who sent them. Minted coins come from nobody
  sender: CurrencyActivityUser | null;
  // A trade: who accepted the offer of the other
  side: 'buy' | 'sell' | null;
  timestamp: string;
}

export interface CurrencyActivityResponse extends PaginatedResponse<CurrencyActivity> {
  // How many records of each kind there are, whatever kind was asked for
  kind_counts: Record<CurrencyActivityKind, number>;
}
