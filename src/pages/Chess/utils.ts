import axios from 'axios';

import {ChessGamePool, ChessMatch, ChessPool, ChessSide} from 'types/chess';

export const RESULT_LABELS: Record<string, string> = {
  checkmate: 'Checkmate',
  fifty_move_rule: 'Fifty-move rule',
  insufficient_material: 'Insufficient mating material',
  resignation: 'Resignation',
  stalemate: 'Stalemate',
  threefold_repetition: 'Threefold repetition',
  timeout: 'Time expired',
};

export const SIDE_LABELS: Record<ChessSide, string> = {black: 'Black', white: 'White'};

// Under ten seconds every tenth counts
export const formatClock = (milliseconds: number): string => {
  const left = Math.max(0, milliseconds);
  if (left > 0 && left < 10000) {
    const tenths = Math.floor(left / 100);
    return `0:0${Math.floor(tenths / 10)}.${tenths % 10}`;
  }
  const seconds = Math.ceil(left / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export const formatMinutes = (seconds: number): string => `${Math.round(seconds / 60)} min`;

export const formatRatingDelta = (delta: number): string => {
  if (delta === 0) return '±0';
  return delta > 0 ? `+${delta}` : String(delta);
};

export const getErrorMessage = (error: unknown): string => {
  if (axios.isAxiosError(error)) {
    if (error.response?.status === 409) return 'The match changed. Please check the board and try again.';
    if (error.response?.status === 404) return 'This match could not be found.';
    const data = error.response?.data;
    if (data && typeof data === 'object') {
      const messages = Object.values(data)
        .flat()
        .filter((value) => typeof value === 'string');
      if (messages.length) return messages.join(' ');
    }
  }
  return 'We could not reach the game. Please try again.';
};

export const getOpponent = (side: ChessSide): ChessSide => (side === 'black' ? 'white' : 'black');

export const getPlayerName = (match: ChessMatch, side: ChessSide): string => {
  return match[side]?.username ?? match.computer_name ?? 'Computer';
};

export const getPlayerSide = (match: ChessMatch, selfId?: number | null): ChessSide | null => {
  if (selfId === undefined || selfId === null) return null;
  if (selfId === match.black?.id) return 'black';
  if (selfId === match.white?.id) return 'white';
  return null;
};

export const POOL_LABELS: Record<ChessPool, string> = {
  blitz: 'Blitz',
  classical: 'Classical',
  puzzles: 'Puzzles',
  rapid: 'Rapid',
};

export const getChessPool = (seconds: number): ChessGamePool => {
  if (seconds < 480) return 'blitz';
  return seconds < 1500 ? 'rapid' : 'classical';
};
