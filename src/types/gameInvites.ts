import {BoardRewardGame} from 'types/gameEarnings';
import {GamesHubPlayer} from 'types/gamesHub';

export interface GameInvite {
  expires_at: string;
  game: BoardRewardGame;
  host: GamesHubPlayer;
  is_host: boolean;
  match_id: number | null;
  rated: boolean;
  status: 'pending' | 'accepted' | 'cancelled' | 'expired';
  time_limit_seconds: number;
  token: string;
}
