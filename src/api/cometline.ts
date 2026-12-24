import axios from 'axios';

import {
  CometId,
  CometlineFlight,
  CometlineHangar,
  CometlineLanding,
  CometlineRecord,
  CometlineToday,
} from 'types/cometline';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/cometline`;
const options = () => ({...authorizationHeaders(), timeout: 20000});

export const buyComet = async (comet: CometId, price: number) =>
  (await axios.post<CometlineHangar>(`${BASE_URL}/comets`, {comet, price}, options())).data;

export const flyComet = async (comet: CometId) =>
  (await axios.put<CometlineHangar>(`${BASE_URL}/comets`, {comet}, options())).data;

export const getCometlineRecords = async (signal?: AbortSignal) =>
  (await axios.get<CometlineRecord[]>(`${BASE_URL}/records`, {...options(), signal})).data;

export const getCometlineToday = async (signal?: AbortSignal) =>
  (await axios.get<CometlineToday>(`${BASE_URL}/today`, {...options(), signal})).data;

export const recordFlight = async (flight: CometlineFlight) =>
  (await axios.post<CometlineLanding>(`${BASE_URL}/flights`, flight, options())).data;
