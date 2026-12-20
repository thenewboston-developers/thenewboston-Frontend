export type Move = 'fold' | 'check' | 'call' | 'raise';
export type Mode = 'private' | 'public' | 'computer';
export type Street = 'preflop' | 'flop' | 'turn' | 'river' | 'complete';

export interface Player {
  avatar?: string | null;
  id: number | null;
  username: string;
}

// The best hand in the cards a viewer can see, and the cards that make it
export interface MadeHand {
  cards: string[];
  category: number;
  name: string;
}

export type LogAction = 'small_blind' | 'big_blind' | 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'refund';

export interface ActionEntry {
  action: LogAction;
  amount: number;
  seat: number;
  // The player's total bet on this street once the action is made
  to?: number;
}

export interface StreetEntry {
  cards: string[];
  street: 'flop' | 'turn' | 'river';
}

// Everything that has happened in the hand, in order. It never holds a private card.
export type LogEntry = ActionEntry | StreetEntry;

export interface HandSeat {
  bet: number;
  cards: string[];
  committed: number;
  folded: boolean;
  hand?: MadeHand | null;
  last_action: string | null;
  stack: number;
  // Chips at the deal. Hands dealt before the record existed have none.
  start?: number | null;
}

export interface Hand {
  street: Street;
  dealer: number;
  small_blind: number;
  big_blind: number;
  turn: number | null;
  board: string[];
  pot: number;
  current_bet: number;
  seats: HandSeat[];
  legal: {
    fold: boolean;
    check: boolean;
    call: number;
    min_raise_to: number | null;
    max_raise_to: number | null;
  } | null;
  log?: LogEntry[] | null;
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
  hand_number: number;
  // The viewer's chips, at a table they sit at
  stack?: number | null;
}

export interface Room extends Summary {
  available: number;
  version: number;
  hand: Hand | null;
  players: (Player & {left: boolean})[];
  invitations: Player[];
  viewer: number | null;
  is_host: boolean;
  deadline: string | null;
  can_deal: boolean;
  restart: boolean;
  turn_seconds?: number;
}

export interface Lobby {
  mine: Summary[];
  open: Summary[];
}
