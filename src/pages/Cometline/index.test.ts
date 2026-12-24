import {CometlineEntry, CometlineToday} from 'types/cometline';

import {Landing} from './game/Game';
import {getFlags, getGhosts, getRival} from './rivals';
import {dropFlight, getGuestBest, getPendingFlights, keepFlight, PendingFlight} from './storage';
import {getCoinNote, getMarkRows, getOrdinal, getShareText, getTimeLeft} from './words';

const entry = (id: number, rank: number, score: number): CometlineEntry => ({
  coins: 3,
  comet: 'ember',
  end: [id, score],
  rank,
  score,
  stars: 5,
  taps: [id],
  user: {avatar: null, id, username: `member-${id}`},
});
const today: CometlineToday = {
  board: [entry(1, 1, 900), entry(2, 2, 500), entry(3, 3, 100)],
  coins: {daily_limit: 100, paid_today: 12, pool_open: true},
  hangar: {comets: [], flying: 'first_light'},
  players: 3,
  rival: null,
  sky: {date: '2026-12-24', ends_at: '2026-12-25T00:00:00Z', name: 'The Paper Fox', number: 4, seed: 9},
  winner_yesterday: null,
  you: null,
  your_best_ever: null,
  your_streak: 0,
};
const flight = (fields: Partial<PendingFlight>): PendingFlight => ({
  coins: 2,
  request_id: 'a',
  score: 200,
  sky: '2026-12-24',
  stars: 4,
  taps: [40],
  user: null,
  ...fields,
});
const landing: Landing = {
  bestChain: 3,
  coins: 5,
  grazes: 1,
  marks: ['catch', 'graze', 'skip', 'spark'],
  path: [],
  reason: 'lost',
  score: 1250,
  skipped: 1,
  stars: 5,
  taps: [40],
};

beforeEach(() => localStorage.clear());

describe('rivals', () => {
  it('sends a newcomer after the last flight on the board, and a guest after the one right above them', () => {
    expect(getRival(today, null)?.user.id).toBe(3);
    expect(getRival(today, flight({}))?.user.id).toBe(2);
    expect(getRival(today, flight({score: 5000}))).toBeNull();
  });

  it('flies the visitor’s best, the next flight to beat and the leader, each once', () => {
    expect(getGhosts(today, flight({})).map(({name}) => name)).toEqual(['Your best', 'member-2', 'member-1']);
    const leader = {...today, you: {...entry(1, 1, 900), flights: 2}};
    expect(getGhosts(leader, null).map(({name}) => name)).toEqual(['Your best']);
  });

  it('marks where the best flights ended, with the visitor’s own among them', () => {
    const member = {...today, rival: entry(3, 3, 100), you: {...entry(9, 4, 50), flights: 1}};
    expect(getFlags(member).map(({mine, name}) => [mine, name])).toEqual([
      [false, 'member-1'],
      [false, 'member-2'],
      [false, 'member-3'],
      [true, 'Your best'],
    ]);
  });
});

describe('storage', () => {
  it('keeps only a guest’s best flight of the day', () => {
    keepFlight(flight({}));
    keepFlight(flight({request_id: 'b', score: 150}));
    expect(getGuestBest('2026-12-24')?.request_id).toBe('a');
    keepFlight(flight({request_id: 'c', score: 300}));
    expect(getPendingFlights().map(({request_id: id}) => id)).toEqual(['c']);
    expect(getGuestBest('2026-12-25')).toBeNull();
  });

  it('keeps every flight of a member until the server has it', () => {
    keepFlight(flight({user: 7}));
    keepFlight(flight({request_id: 'b', score: 10, user: 7}));
    dropFlight('a');
    expect(getPendingFlights().map(({request_id: id}) => id)).toEqual(['b']);
  });

  it('ignores storage it cannot read', () => {
    localStorage.setItem('thenewboston.cometline.pending', '{"not": "a list"}');
    expect(getPendingFlights()).toEqual([]);
    localStorage.setItem('thenewboston.cometline.pending', 'nonsense');
    expect(getPendingFlights()).toEqual([]);
  });
});

describe('words', () => {
  it('counts places and the time left', () => {
    expect([1, 2, 3, 4, 11, 12, 13, 21, 102].map(getOrdinal).join(' ')).toBe(
      '1st 2nd 3rd 4th 11th 12th 13th 21st 102nd',
    );
    const now = Date.parse('2026-12-24T18:50:00Z');
    expect(getTimeLeft('2026-12-25T00:00:00Z', now)).toBe('5h 10m');
    expect(getTimeLeft('2026-12-24T19:00:00Z', now)).toBe('10m');
    expect(getTimeLeft('2026-12-24T18:00:00Z', now)).toBe('0m');
  });

  it('shares a flight without giving the sky away', () => {
    expect(getShareText(landing, today.sky)).toBe('Cometline #4: The Paper Fox\n5 stars · 1,250 points\n⭐✨💫☄️');
    expect(getMarkRows(Array(43).fill('catch'))).toHaveLength(5);
    expect(getMarkRows(Array(43).fill('catch'))[4]).toBe('+3 more');
  });

  it('says what became of the coins', () => {
    const note = (outcome: Parameters<typeof getCoinNote>[1], coins = {}, collected = 5) =>
      getCoinNote({...landing, coins: collected}, outcome, {...today.coins, ...coins}).text;
    expect(note({state: 'saving'})).toBe('Saving your flight');
    expect(note({state: 'guest'})).toBe('Sign in to keep your 5 coins as TNB');
    expect(note({state: 'guest'}, {pool_open: false})).toBe('Sign in to join the leaderboard');
    expect(note({paid: 5, state: 'saved'})).toBe('+5 TNB in your wallet');
    expect(note({paid: 5, state: 'saved'}, {paid_today: 100})).toBe('+5 TNB. That is all 100 for today');
    expect(note({paid: 0, state: 'saved'}, {paid_today: 100})).toBe('You have today’s 100 TNB. Coins still score');
    expect(note({paid: 0, state: 'saved'}, {}, 0)).toBe('No coins this time');
    expect(note({paid: 0, state: 'saved'})).toBe('The reward fund is empty. Coins still score');
  });
});
