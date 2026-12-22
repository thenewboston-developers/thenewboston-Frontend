import axios from 'axios';

import {GameInvite} from 'types/gameInvites';
import {authorizationHeaders} from 'utils/authentication';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/games/invites`;
const TOKEN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;

export const isInviteToken = (token: string) => TOKEN.test(token);

const readInvite = (data: GameInvite, token?: string) => {
  if (
    !data?.host?.username ||
    !isInviteToken(data.token) ||
    (token && data.token !== token) ||
    !Number.isFinite(Date.parse(data.expires_at))
  ) {
    throw new Error('Invalid game invitation');
  }
  return data;
};

export const createGameInvite = async (game: string, signal: AbortSignal) => {
  const {data} = await axios.post<GameInvite>(BASE_URL, {game}, {...authorizationHeaders(), signal});
  return readInvite(data);
};

export const getGameInvite = async (token: string, signal: AbortSignal) => {
  const {data} = await axios.get<GameInvite>(`${BASE_URL}/${token}`, {...authorizationHeaders(), signal});
  return readInvite(data, token);
};

export const respondToGameInvite = async (token: string, action: 'accept' | 'cancel', signal: AbortSignal) => {
  const {data} = await axios.post<GameInvite>(
    `${BASE_URL}/${token}/${action}`,
    {},
    {...authorizationHeaders(), signal},
  );
  return readInvite(data, token);
};

export const getInviteError = (error: unknown) => {
  const detail = axios.isAxiosError(error) && error.response?.data?.detail;
  const message = typeof detail === 'string' ? detail : detail?.message;
  return typeof message === 'string' ? message : 'Could not reach the game. Please try again.';
};
