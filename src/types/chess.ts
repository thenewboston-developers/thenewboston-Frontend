import {ComputerReward} from 'types/gameFund';

export type ChessSide = 'black' | 'white';
export type ChessColorChoice = ChessSide | 'random';
export type ChessDifficulty = 'easy' | 'normal' | 'hard';
export type ChessMode = 'computer' | 'human';
export type ChessStatus = 'pending' | 'active' | 'finished' | 'cancelled' | 'declined' | 'expired';
export interface ChessPlayer {
  id: number;
  username: string;
  avatar: string | null;
}

export interface ChessLastMove {
  side: ChessSide;
  move: string;
  san: string;
}

export interface ChessMatch {
  ratings?: {pool: ChessGamePool; white: ChessPlayerRating; black: ChessPlayerRating} | null;
  computer_reward?: ComputerReward | null;
  // A guest game belongs to a signed-out visitor's session and is private to it
  guest_mode?: boolean;
  guest_session_id?: string | null;
  // The requester's color, or null for a spectator
  your_side?: ChessSide | null;
  id: number;
  mode: ChessMode;
  difficulty: ChessDifficulty;
  // A missing player is the computer
  black: ChessPlayer | null;
  white: ChessPlayer | null;
  computer_name: string | null;
  // The color of the member who created the match
  host_side: ChessSide;
  status: ChessStatus;
  stake_amount: number;
  prize_pool_total: number;
  // From a8 to h1, uppercase for White, lowercase for Black, '.' for empty.
  board: string[];
  in_check: boolean;
  // Match detail includes algebraic notation and legal UCI moves (e.g. e2e4 or a7a8n).
  history?: string[];
  legal_moves?: string[];
  // Every move played so far in UCI notation, in the same order as the history
  moves?: string[];
  active_side: ChessSide | null;
  last_move: ChessLastMove | null;
  move_count: number;
  version: number;
  time_limit_seconds: number;
  clock_black_ms: number;
  clock_white_ms: number;
  turn_started_at: string | null;
  expires_at: string | null;
  server_time: string;
  created_date: string;
  finished_at: string | null;
  winner: ChessSide | null;
  result_reason: string;
  rematch_of: number | null;
}

export interface CreateChessMatch {
  request_id: string;
  color: ChessColorChoice;
  difficulty: ChessDifficulty;
  mode: ChessMode;
  opponent_id?: number;
  stake_amount: number;
  time_limit_seconds: number;
}

export interface ChessPage {
  count: number;
  next: string | null;
  previous: string | null;
  results: ChessMatch[];
}

export type ChessAction = 'accept' | 'cancel' | 'decline' | 'move' | 'rematch' | 'resign';

export interface ChessState {
  matchesById: Record<number, ChessMatch>;
}

export type ChessGamePool = 'blitz' | 'rapid' | 'classical';
export type ChessPool = ChessGamePool | 'puzzles';

interface ChessPlayerRating {
  rating: number;
  delta: number | null;
}

export interface ChessRatingPoint {
  date: string;
  rating: number;
}

export interface ChessRatingResult extends ChessRatingPoint {
  delta: number;
  result: 'win' | 'loss' | 'draw';
  opponent: string;
  opponent_rating: number;
  match_id: number | null;
}

export interface ChessPoolStats {
  rating: number;
  peak: number;
  games: number;
  wins: number;
  draws: number;
  losses: number;
  history: ChessRatingPoint[];
  recent: ChessRatingResult[];
}

export interface ChessTrainingStats {
  streak: number;
  best_streak: number;
  solved_today: number;
  daily_goal: number;
}

export interface ChessProgress {
  pools: Record<ChessPool, ChessPoolStats>;
  training: ChessTrainingStats;
}

export interface ChessPuzzlePosition {
  board: string[];
  check: ChessSide | null;
  legal_moves: string[];
  move: string | null;
  san: string | null;
}

export interface ChessPuzzle {
  id: number;
  ply: number;
  rated: boolean;
  status: 'active' | 'solved' | 'missed';
  side: ChessSide;
  goal: string;
  theme: string;
  difficulty: number;
  position: ChessPuzzlePosition;
  solution: ChessPuzzlePosition[] | null;
  rating: number;
  delta: number | null;
  training: ChessTrainingStats;
}
