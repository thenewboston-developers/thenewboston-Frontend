export interface StartrailScore {
  moves: number;
  stars: number;
}

export interface StartrailRewardOffer {
  amount: number;
  available: boolean;
  can_claim: boolean;
  claimed: boolean;
  currency: 'TNB';
}

export interface StartrailRewardReceipt {
  already_claimed: boolean;
  amount: number;
  currency: 'TNB';
  status: 'paid' | 'fund_empty' | 'not_eligible' | 'retry';
}

export interface StartrailRewardClaim {
  personal_best: StartrailScore | null;
  reward: StartrailRewardReceipt;
}

export interface StartrailBoard {
  date: string | null;
  finish: number;
  id: string;
  mode: 'daily' | 'practice';
  move_budget: number;
  next_daily_at: string | null;
  personal_best: StartrailScore | null;
  reward?: StartrailRewardOffer;
  rocks: number[];
  rules_version: number;
  seed: number;
  size: number;
  stars: number[];
  start: number;
  total_stars: number;
}

export interface StartrailLeaderboard {
  date: string;
  entries: (StartrailScore & {rank: number; user: {id: number; username: string}})[];
  personal_best: StartrailScore | null;
  rules_version: number;
}

export interface StartrailSubmission {
  improved: boolean;
  personal_best: StartrailScore;
  result: StartrailScore;
  reward?: StartrailRewardReceipt;
}
