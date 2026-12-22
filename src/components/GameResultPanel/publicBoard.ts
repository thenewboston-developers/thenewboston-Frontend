import {getGameSlug} from 'constants/gameRoutes';

export interface BoardMatch {
  guest_mode?: boolean;
  guest_session_id?: string | null;
  id: number;
  mode: string;
  quick_play?: boolean;
}

// These games allow anonymous spectators to view members' boards, including games against the computer.
// Connect Five allows spectators only for human matches. Shoal Survey is always participant-only.
const OPEN_BOARDS = new Set(['backgammon', 'checkers', 'chess', 'dots_and_boxes', 'hex', 'mancala', 'reversi']);

export const getPublicBoardPath = (game: string, match: BoardMatch): string | undefined => {
  // Checkers practice remains private even after the player saves it to an account.
  if (match.quick_play) return undefined;
  if (match.guest_mode || match.guest_session_id || !Number.isSafeInteger(match.id) || match.id <= 0) return undefined;
  const publicConnectFive = game === 'connect_five' && (match.mode === 'human' || match.mode === 'pvp');
  if (!OPEN_BOARDS.has(game) && !publicConnectFive) return undefined;
  return `/${getGameSlug(game)}/matches/${match.id}`;
};
