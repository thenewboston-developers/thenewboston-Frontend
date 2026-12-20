import {ActionEntry, Hand, LogEntry, MadeHand, Street} from './types';

export type Deed = 'small_blind' | 'big_blind' | 'fold' | 'check' | 'call' | 'bet' | 'raise' | 'all_in';

// What a player did last. A call counts the chips added, a bet or raise the total put in on the street.
export interface Last {
  amount: number;
  deed: Deed;
}

export interface SeatView {
  bet: number;
  cards: string[];
  committed: number;
  folded: boolean;
  hand: MadeHand | null;
  last: Last | null;
  // Had no chips at the deal, so sits this hand out
  out: boolean;
  stack: number;
  won: number;
}

// The table as it is drawn at one moment of a hand
export interface View {
  // Whose decision the table is waiting on, or about to show
  acting: number | null;
  board: string[];
  // Nothing is left to play back: this is the table as the server has it
  caughtUp: boolean;
  // The step shown most recently, for sounds and announcements
  entry: LogEntry | null;
  // Chips already swept into the middle from earlier streets
  gathered: number;
  highBet: number;
  pot: number;
  seats: SeatView[];
  // The result of a finished hand is on the table
  settled: boolean;
  showdown: boolean;
  street: Street;
  winners: Hand['winners'];
}

export interface Pace {
  computer: boolean;
  fast: boolean;
  // The viewer is out of the hand and only watching
  watching: boolean;
  seed: number;
  viewer: number;
}

const DECISIONS = ['fold', 'check', 'call', 'bet', 'raise'];
const SUITS: Record<string, string> = {c: '♣', d: '♦', h: '♥', s: '♠'};

export const isAction = (entry: LogEntry): entry is ActionEntry => 'seat' in entry;

/** A hand can be played back step by step only when the server sent its record and every starting stack. */
export const canReplay = (hand: Hand): boolean =>
  Array.isArray(hand.log) && hand.seats.every(({start}) => typeof start === 'number');

/** One step for each recorded event, and a last one that shows the result of a finished hand. */
export const stepCount = (hand: Hand): number =>
  canReplay(hand) ? hand.log!.length + (hand.street === 'complete' ? 1 : 0) : 0;

/** Where to start showing a hand that is opened for the first time. */
export const openingStep = (hand: Hand): number =>
  // A hand still in its first betting round is dealt in front of the player. Anything later is shown as it stands.
  hand.street === 'preflop' && hand.turn !== null ? 0 : stepCount(hand);

const parseLast = (text: string | null): Last | null => {
  if (!text) return null;
  const amount = Number(text.match(/\d+/)?.[0] ?? 0);
  const deed = (
    [
      ['Small blind', 'small_blind'],
      ['Big blind', 'big_blind'],
      ['Fold', 'fold'],
      ['Check', 'check'],
      ['Call', 'call'],
      ['Bet', 'bet'],
      ['Raise', 'raise'],
    ] as [string, Deed][]
  ).find(([prefix]) => text.startsWith(prefix))?.[1];
  return deed ? {amount, deed} : null;
};

/**
 * The table after the first `cursor` steps of the hand. Chips, folds and the board are rebuilt from the public record,
 * so a player sees each action in turn even when the server answered with several at once. Once every step is shown,
 * the server's own figures are used.
 */
export const buildView = (hand: Hand, cursor: number, viewer: number): View => {
  const replayable = canReplay(hand);
  const log = replayable ? hand.log! : [];
  const complete = hand.street === 'complete';
  const caughtUp = cursor >= stepCount(hand);
  const applied = Math.min(Math.max(cursor, 0), log.length);
  const board: string[] = [];
  let street: Street = 'preflop';

  const seats: SeatView[] = hand.seats.map((seat, index) => ({
    bet: 0,
    cards: index === viewer ? seat.cards : [],
    committed: 0,
    folded: replayable ? !seat.start : seat.folded,
    hand: null,
    last: replayable ? null : parseLast(seat.last_action),
    out: replayable ? !seat.start : !seat.stack && !seat.committed,
    stack: seat.start ?? seat.stack,
    won: 0,
  }));

  log.slice(0, applied).forEach((entry) => {
    if (!isAction(entry)) {
      street = entry.street;
      board.push(...entry.cards);
      seats.forEach((seat) => {
        seat.bet = 0;
        if (!seat.folded && seat.stack > 0) seat.last = null;
      });
      return;
    }
    const seat = seats[entry.seat];
    if (!seat) return;
    if (entry.action === 'fold') {
      seat.folded = true;
      seat.last = {amount: 0, deed: 'fold'};
    } else if (entry.action === 'check') {
      seat.last = {amount: 0, deed: 'check'};
    } else if (entry.action === 'refund') {
      seat.stack += entry.amount;
      seat.committed -= entry.amount;
      seat.bet = Math.max(0, seat.bet - entry.amount);
    } else {
      seat.stack -= entry.amount;
      seat.bet += entry.amount;
      seat.committed += entry.amount;
      const chips = entry.action === 'bet' || entry.action === 'raise' ? seat.bet : entry.amount;
      seat.last = {amount: chips, deed: seat.stack > 0 ? entry.action : 'all_in'};
    }
  });

  const settled = complete && caughtUp;
  if (caughtUp) {
    // The server has the last word on every figure
    hand.seats.forEach((seat, index) => {
      const shown = seats[index];
      shown.bet = seat.bet;
      shown.committed = seat.committed;
      shown.folded = seat.folded;
      shown.stack = seat.stack;
      if (settled) {
        shown.cards = seat.cards;
        shown.won = hand.winners.filter((win) => win.seat === index).reduce((sum, win) => sum + win.amount, 0);
      }
    });
    street = hand.street;
    board.splice(0, board.length, ...hand.board);
  }
  // A made hand is named only for the cards on the table, never for cards still to be played back
  if (board.length === hand.board.length)
    seats.forEach((seat, index) => {
      if (seat.cards.length) seat.hand = hand.seats[index].hand ?? null;
    });

  const next = !caughtUp && applied < log.length ? log[applied] : null;
  let acting: number | null = null;
  if (next && isAction(next) && DECISIONS.includes(next.action)) acting = next.seat;
  else if (caughtUp && !complete) acting = hand.turn;

  const pot = seats.reduce((sum, seat) => sum + seat.committed, 0);
  const bets = seats.reduce((sum, seat) => sum + seat.bet, 0);
  return {
    acting,
    board,
    caughtUp,
    entry: applied > 0 ? log[applied - 1] : null,
    gathered: pot - bets,
    highBet: Math.max(0, ...seats.map((seat) => seat.bet)),
    pot,
    seats,
    settled,
    showdown: settled && hand.seats.filter((seat) => !seat.folded).length > 1,
    street: settled ? 'complete' : street,
    winners: settled ? hand.winners : [],
  };
};

// The same step always waits the same time, so a redraw never changes the pace
const jitter = (seed: number, step: number) => ((seed * 9301 + (step + 1) * 49297) % 233280) / 233280;

/** How long to wait before showing step `cursor` of the hand. */
export const stepDelay = (hand: Hand, cursor: number, {computer, fast, seed, viewer, watching}: Pace): number => {
  const log = hand.log ?? [];
  const entry = log[cursor];
  const previous = log[cursor - 1];
  const runout = !!previous && !isAction(previous);
  let delay: number;
  // The pause before the result, longer when the last card has only just landed
  if (!entry) delay = runout ? 1500 : 900;
  else if (!isAction(entry)) delay = runout ? 1300 : 700;
  else if (entry.action === 'small_blind') delay = 650;
  else if (entry.action === 'big_blind') delay = 280;
  else if (entry.action === 'refund') delay = 450;
  else if (entry.seat === viewer) return 0;
  else if (!computer) delay = 420;
  else {
    // A computer player takes a moment to decide, and a little longer over chips than over a fold
    const thinking = entry.action === 'fold' ? 520 : 760;
    delay = thinking + jitter(seed, cursor) * 620;
  }
  if (watching) delay *= 0.55;
  return Math.round(fast ? delay * 0.45 : delay);
};

export const deedLabel = ({amount, deed}: Last): string => {
  switch (deed) {
    case 'small_blind':
      return `Small blind ${amount}`;
    case 'big_blind':
      return `Big blind ${amount}`;
    case 'fold':
      return 'Fold';
    case 'check':
      return 'Check';
    case 'call':
      return `Call ${amount.toLocaleString()}`;
    case 'bet':
      return `Bet ${amount.toLocaleString()}`;
    case 'raise':
      return `Raise to ${amount.toLocaleString()}`;
    default:
      return 'All in';
  }
};

export const cardText = (card: string): string => {
  const rank = card.slice(0, -1).toUpperCase();
  return `${rank === 'T' ? '10' : rank}${SUITS[card.slice(-1).toLowerCase()] ?? ''}`;
};

/** One line of the hand's history, written from the viewer's side of the table. */
export const describeEntry = (entry: LogEntry, name: (seat: number) => string, viewer: number): string => {
  if (!isAction(entry)) {
    const label = {flop: 'Flop', river: 'River', turn: 'Turn'}[entry.street];
    return `${label}: ${entry.cards.map(cardText).join(' ')}`;
  }
  const you = entry.seat === viewer;
  const who = you ? 'You' : name(entry.seat);
  const amount = entry.amount.toLocaleString();
  const total = (entry.to ?? entry.amount).toLocaleString();
  switch (entry.action) {
    case 'small_blind':
      return `${who} ${you ? 'post' : 'posts'} the small blind, ${amount}`;
    case 'big_blind':
      return `${who} ${you ? 'post' : 'posts'} the big blind, ${amount}`;
    case 'fold':
      return `${who} ${you ? 'fold' : 'folds'}`;
    case 'check':
      return `${who} ${you ? 'check' : 'checks'}`;
    case 'call':
      return `${who} ${you ? 'call' : 'calls'} ${amount}`;
    case 'bet':
      return `${who} ${you ? 'bet' : 'bets'} ${total}`;
    case 'raise':
      return `${who} ${you ? 'raise' : 'raises'} to ${total}`;
    default:
      return `${amount} that nobody called goes back to ${you ? 'you' : who}`;
  }
};
