import axios from 'axios';

import {CurrencyActivityKind, CurrencyActivityResponse} from 'types';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/currency-activity`;

// What happens with a currency, for everybody to see and newest first: its trades, the coins members send each other
// with a post or as a tip, and the mints that made its coins
export const getCurrencyActivity = async (params: {
  currency: number;
  kind?: CurrencyActivityKind;
  page?: number;
  page_size?: number;
}): Promise<CurrencyActivityResponse> => {
  try {
    const response = await axios.get<CurrencyActivityResponse>(BASE_URL, {...authorizationHeaders(), params});
    return response.data;
  } catch (error) {
    throw error;
  }
};
