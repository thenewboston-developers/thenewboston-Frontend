export type CometId = 'aurora' | 'ember' | 'first_light' | 'petal' | 'prism' | 'tidewater';

export interface CometlinePlayer {
  avatar: string | null;
  id: number;
  username: string;
}

/** A flight on today's leaderboard, with the taps that fly it again. */
export interface CometlineEntry {
  coins: number;
  comet: CometId;
  end: [number, number];
  rank: number;
  score: number;
  stars: number;
  taps: number[];
  user: CometlinePlayer;
}

export interface CometlineHangar {
  comets: {id: CometId; name: string; owned: boolean; price: number}[];
  flying: CometId;
}

export interface CometlineToday {
  board: CometlineEntry[];
  coins: {
    daily_limit: number;
    paid_today: number;
    // Whether the reward fund has TNB to pay for coins right now
    pool_open: boolean;
  };
  hangar: CometlineHangar;
  players: number;
  // The flight right above the visitor's own
  rival: CometlineEntry | null;
  sky: {date: string; ends_at: string; name: string; number: number; seed: number};
  winner_yesterday: {score: number; sky: string; user: CometlinePlayer} | null;
  you: (CometlineEntry & {flights: number}) | null;
  your_best_ever: number | null;
  your_streak: number;
}

export interface CometlineRecord {
  date: string;
  rank: number;
  score: number;
  sky: string;
  stars: number;
  user: CometlinePlayer;
}

export interface CometlineLanding {
  coins: number;
  coins_paid: number;
  score: number;
  stars: number;
  today: CometlineToday;
}

export interface CometlineFlight {
  request_id: string;
  // The date of the sky it was flown in
  sky: string;
  taps: number[];
}
