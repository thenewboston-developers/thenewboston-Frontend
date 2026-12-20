import axios from 'axios';

import {gameHeaders, hasGuestGameSession} from 'utils/guestGames';

import {Lobby, Mode, Move, Room} from './types';

const BASE = `${process.env.REACT_APP_API_URL}/api/texas-holdem/tables`;
export const tablePath = (id: string) => `/texas-holdem/table/${id}`;

export type Action =
  | {action: 'join' | 'leave' | 'decline' | 'deal'}
  | {action: 'invite' | 'revoke'; user_id: number}
  | {action: Move; amount?: number};

export const createTable = async (mode: Mode, opponents: number, requestId: string) => {
  const response = await axios.post<Room>(
    BASE,
    {mode, opponents: mode === 'computer' ? opponents : undefined, request_id: requestId},
    await gameHeaders(mode === 'computer'),
  );
  return response.data;
};

export const getLobby = async (authenticated: boolean, signal: AbortSignal): Promise<Lobby> => {
  if (!authenticated && !hasGuestGameSession()) return {mine: [], open: []};
  return (await axios.get<Lobby>(BASE, {...(await gameHeaders()), signal})).data;
};

export const getRoom = async (id: string, signal: AbortSignal) =>
  (await axios.get<Room>(`${BASE}/${encodeURIComponent(id)}`, {...(await gameHeaders()), signal})).data;

export const performAction = async (room: Room, action: Action): Promise<Room | null> => {
  const response = await axios.post<Room>(
    `${BASE}/${room.id}/actions`,
    {...action, expected_version: room.version},
    await gameHeaders(),
  );
  return response.status === 204 ? null : response.data;
};

export const errorMessage = (error: unknown) => {
  if (axios.isAxiosError(error)) {
    switch (error.response?.status) {
      case 401:
        return 'Sign in to join a table, or start a new computer game as a guest.';
      case 403:
        return 'You need permission to do that at this table.';
      case 404:
        return 'This table has closed or you no longer have an invitation.';
      case 409:
        return 'Another player acted first or the turn expired. Check the updated table before trying again.';
      case 429:
        return 'Too many invitations. Try again later.';
      case 400:
        return error.response.data?.[0]?.message || 'That action is unavailable. Check the table and try again.';
      default:
        break;
    }
  }
  return 'Could not reach the poker table. Check your connection and try again.';
};
