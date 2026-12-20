import axios from 'axios';

import {ChessAction, ChessMatch, ChessPage, CreateChessMatch} from 'types/chess';
import {gameHeaders} from 'utils/guestGames';

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/chess/matches`;

export const createChessMatch = async (data: CreateChessMatch): Promise<ChessMatch> => {
  const response = await axios.post<ChessMatch>(BASE_URL, data, await gameHeaders(data.mode === 'computer'));
  return response.data;
};

export const getChessMatch = async (id: number, signal?: AbortSignal): Promise<ChessMatch> => {
  const response = await axios.get<ChessMatch>(`${BASE_URL}/${id}`, {...(await gameHeaders()), signal});
  return response.data;
};

export const getChessMatches = async (
  params: {mine?: string; page?: number; page_size?: number; status?: string},
  signal?: AbortSignal,
): Promise<ChessPage> => {
  const response = await axios.get<ChessPage>(BASE_URL, {...(await gameHeaders()), params, signal});
  return response.data;
};

export const performChessAction = async (
  match: ChessMatch,
  action: ChessAction,
  data: {move?: string} = {},
): Promise<ChessMatch> => {
  const response = await axios.post<ChessMatch>(
    `${BASE_URL}/${match.id}/${action}`,
    {...data, expected_version: match.version},
    await gameHeaders(),
  );
  return response.data;
};
