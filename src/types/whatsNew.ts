import {GamesHubMatch} from 'types/gamesHub';

interface GameUpdate {
  game: GamesHubMatch['game'];
  id: number | string;
  kind: 'invite' | 'rematch' | 'turn';
  mode: GamesHubMatch['mode'];
  opponent: string | null;
  updated_at: string;
}

interface ReplyUpdate {
  comment_id: number;
  id: number;
  kind: 'reply';
  mentioned: boolean;
  post_id: number;
  preview: string;
  updated_at: string;
  username: string;
}

export type FeedUpdate = GameUpdate | ReplyUpdate;

export interface FeedUpdates {
  count: number;
  results: FeedUpdate[];
}
