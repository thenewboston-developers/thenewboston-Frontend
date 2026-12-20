import axios from 'axios';

import {FeaturedCurrency} from 'types';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/featured-currencies`;

export const getFeaturedCurrencies = async (): Promise<FeaturedCurrency[]> => {
  try {
    const response = await axios.get<FeaturedCurrency[]>(BASE_URL, authorizationHeaders());
    return response.data;
  } catch (error) {
    throw error;
  }
};
