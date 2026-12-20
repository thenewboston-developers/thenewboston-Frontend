import axios from 'axios';

import {TradePriceHistory, TradePriceRange} from 'types';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/trade-price-history`;

// The whole history unless a shorter stretch is asked for
export const getTradePriceHistory = async (
  assetPairId: number,
  range: TradePriceRange = 'all',
): Promise<TradePriceHistory> => {
  try {
    const response = await axios.get<TradePriceHistory>(BASE_URL, {
      ...authorizationHeaders(),
      params: {asset_pair: assetPairId, ...(range === 'all' ? {} : {range})},
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};
