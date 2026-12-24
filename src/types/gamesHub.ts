import {BoardRewardGame, RewardGame} from 'types/gameEarnings';

export interface GamesHubPlayer {
  avatar: string | null;
  id: number;
  username: string;
}

export interface GamesHubEarner {
  rank: number;
  rewarded_wins: number;
  total_earned: number;
  user: GamesHubPlayer;
}

export interface GamesHubWin {
  amount: number;
  created_date: string;
  game: RewardGame;
  user: GamesHubPlayer;
}

// A match of the visitor's own that is still open. A pending Connect Five entry is an invitation, not yet a match.
export interface GamesHubMatch {
  game: BoardRewardGame | 'hearthfront' | 'texas_holdem';
  id: number | string;
  mode: 'computer' | 'human';
  needs_response: boolean;
  opponent: GamesHubPlayer | null;
  started_at: string;
  status: 'active' | 'pending';
  your_turn: boolean;
}

export interface GamesHub {
  latest_wins: GamesHubWin[];
  open_casino_game: string | null;
  plays: Record<string, {total: number; week: number}>;
  top_earners: GamesHubEarner[];
  your_matches: GamesHubMatch[];
}
