import axios from 'axios';

import {ChessAction, ChessMatch, ChessPage, ChessProgress, ChessPuzzle, CreateChessMatch} from 'types/chess';
import {gameHeaders} from 'utils/guestGames';

const CHESS_URL = `${process.env.REACT_APP_API_URL}/api/chess`;
const BASE_URL = `${CHESS_URL}/matches`;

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

export const getChessProgress = async (signal?: AbortSignal): Promise<ChessProgress> => {
  const response = await axios.get<ChessProgress>(`${CHESS_URL}/progress`, {...(await gameHeaders()), signal});
  return response.data;
};

export const getChessPuzzle = async (next = false, signal?: AbortSignal): Promise<ChessPuzzle> => {
  const response = await axios.post<ChessPuzzle>(
    `${CHESS_URL}/puzzles`,
    {next},
    {...(await gameHeaders(true)), signal},
  );
  return response.data;
};

export const playChessPuzzle = async (puzzle: ChessPuzzle, move: string): Promise<ChessPuzzle> => {
  const response = await axios.post<ChessPuzzle>(
    `${CHESS_URL}/puzzles/${puzzle.id}/move`,
    {move, ply: puzzle.ply},
    await gameHeaders(),
  );
  return response.data;
};
