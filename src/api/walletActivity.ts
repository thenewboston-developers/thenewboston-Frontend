import axios from 'axios';

import {WalletActivityDirection, WalletActivityResponse} from 'types';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/wallet-activity`;

// Everything that changed what the member has of a currency, newest first
export const getWalletActivity = async (params: {
  currency: number;
  direction?: WalletActivityDirection;
  page?: number;
}): Promise<WalletActivityResponse> => {
  try {
    const response = await axios.get<WalletActivityResponse>(BASE_URL, {...authorizationHeaders(), params});
    return response.data;
  } catch (error) {
    throw error;
  }
};
