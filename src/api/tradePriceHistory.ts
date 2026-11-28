import axios from 'axios';

import {TradePriceHistory} from 'types';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/trade-price-history`;

export const getTradePriceHistory = async (assetPairId: number): Promise<TradePriceHistory> => {
  try {
    const response = await axios.get<TradePriceHistory>(BASE_URL, {
      ...authorizationHeaders(),
      params: {asset_pair: assetPairId},
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};
