import {CurrencyTinySerializer} from 'types/api/tradeHistory';
import {UserReadSerializer} from 'types/api/users';
import {PaginatedResponse} from 'types/pagination';

export type WalletActivityDirection = 'in' | 'out';

export type WalletActivityKind = 'deposit' | 'mint' | 'trade' | 'transfer' | 'withdrawal';

export interface WalletActivityTrade {
  // The price of one coin of the primary currency, in the secondary currency
  price: number;
  primary_currency: CurrencyTinySerializer;
  // Coins of the primary currency that changed hands
  quantity: number;
  secondary_currency: CurrencyTinySerializer;
  // What the member did
  side: 'buy' | 'sell';
}

// One thing that changed what the member has of a currency
export interface WalletActivity {
  // In coins of the currency: positive when they came in, negative when they went out
  amount: number;
  comment_id: number | null;
  content: string | null;
  counterparty: UserReadSerializer | null;
  currency: number;
  direct_message_id?: number;
  id: string;
  kind: WalletActivityKind;
  post_id: number | null;
  timestamp: string;
  trade: WalletActivityTrade | null;
}

export type WalletActivityResponse = PaginatedResponse<WalletActivity>;
