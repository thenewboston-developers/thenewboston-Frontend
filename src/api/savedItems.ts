import axios from 'axios';

import {PaginatedResponse} from 'types';
import {SavedItem, SavedKind, SavedTarget} from 'types/savedItems';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/saved-items`;
const options = () => ({...authorizationHeaders(), timeout: 20000});

export const getSavedItems = async (offset: number, limit: number, signal: AbortSignal) =>
  (await axios.get<PaginatedResponse<SavedItem>>(BASE_URL, {...options(), params: {limit, offset}, signal})).data;

export const getSavedTargets = async (signal: AbortSignal) =>
  (await axios.get<SavedTarget[]>(`${BASE_URL}/keys`, {...options(), signal})).data;

export const setSaved = async (kind: SavedKind, targetId: number, saved: boolean) => {
  const url = `${BASE_URL}/${kind}/${targetId}`;
  if (saved) await axios.put(url, {}, options());
  else await axios.delete(url, options());
};
