import axios from 'axios';

import {CurrencyListing, GetCurrenciesParams, PaginatedResponse} from 'types';
import {authorizationFormHeaders, authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/currencies`;

export const createCurrency = async (data: FormData): Promise<CurrencyListing> => {
  try {
    const response = await axios.post<CurrencyListing>(BASE_URL, data, authorizationFormHeaders());
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const deleteCurrency = async (id: number): Promise<void> => {
  try {
    await axios.delete(`${BASE_URL}/${id}`, authorizationHeaders());
  } catch (error) {
    throw error;
  }
};

export const getCurrencies = async (params?: GetCurrenciesParams): Promise<PaginatedResponse<CurrencyListing>> => {
  try {
    const response = await axios.get<PaginatedResponse<CurrencyListing>>(BASE_URL, {
      ...authorizationHeaders(),
      params,
    });
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const getCurrency = async (id: number): Promise<CurrencyListing> => {
  try {
    const response = await axios.get<CurrencyListing>(`${BASE_URL}/${id}`, authorizationHeaders());
    return response.data;
  } catch (error) {
    throw error;
  }
};

export const updateCurrency = async (id: number, data: FormData): Promise<CurrencyListing> => {
  try {
    const response = await axios.patch<CurrencyListing>(`${BASE_URL}/${id}`, data, authorizationFormHeaders());
    return response.data;
  } catch (error) {
    throw error;
  }
};
