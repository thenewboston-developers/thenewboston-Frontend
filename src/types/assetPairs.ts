import {Currency} from 'types/currencies';
import {Dict} from 'types/generic';

export interface AssetPair {
  id: number;
  primary_currency: Currency;
  secondary_currency: Currency;
}

export interface AssetPairMarket {
  id: number;
  primary_currency_id: number;
  price: number | null;
}

export type AssetPairs = Dict<AssetPair>;
