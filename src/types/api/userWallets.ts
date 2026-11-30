import {CreatedModified} from 'types/createdModified';
import {CurrencyListing} from 'types/currencies';

export interface UserWallet extends CreatedModified {
  balance: number;
  currency: CurrencyListing;
  id: number;
  is_owner: boolean;
  rank: number;
  total_users: number;
}
