import axios from 'axios';

import {ChessMatch, ChessSide} from 'types/chess';

export const SIDE_LABELS: Record<ChessSide, string> = {black: 'Black', white: 'White'};

export const formatClock = (milliseconds: number): string => {
  const seconds = Math.max(0, Math.ceil(milliseconds / 1000));
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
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
