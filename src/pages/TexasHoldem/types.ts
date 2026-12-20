export type Move = 'fold' | 'check' | 'call' | 'raise';
export type Mode = 'private' | 'public' | 'computer';

export interface Player {
  id: number | null;
  username: string;
}

export interface Hand {
  street: 'preflop' | 'flop' | 'turn' | 'river' | 'complete';
  dealer: number;
  small_blind: number;
  big_blind: number;
  turn: number | null;
  board: string[];
  pot: number;
  current_bet: number;
  seats: {
    stack: number;
    bet: number;
    committed: number;
    folded: boolean;
    cards: string[];
    last_action: string | null;
  }[];
  legal: {
    fold: boolean;
    check: boolean;
    call: number;
    min_raise_to: number | null;
    max_raise_to: number | null;
  } | null;
  winners: {seat: number; amount: number; hand: string | null}[];
}

export interface Summary {
  id: string;
  mode: Mode;
  host: Player;
  status: 'waiting' | 'playing' | 'complete' | 'closed';
  count: number;
  invited: boolean;
  your_turn: boolean;
}

export interface Room extends Summary {
  available: number;
  version: number;
  hand_number: number;
  hand: Hand | null;
  players: (Player & {left: boolean})[];
  invitations: Player[];
  viewer: number | null;
  is_host: boolean;
  deadline: string | null;
  can_deal: boolean;
  restart: boolean;
}

export interface Lobby {
  mine: Summary[];
  open: Summary[];
}
