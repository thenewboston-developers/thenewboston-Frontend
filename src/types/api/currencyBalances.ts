import {UserReadSerializer} from 'types/api/users';

export interface CurrencyBalance {
  owner: UserReadSerializer;
  // Everything the member has: what is in the wallet and what waits in open orders
  balance: number;
  rank: number;
  percentage: number;
  // The part of the balance that waits in open orders
  reserved: number;
}
