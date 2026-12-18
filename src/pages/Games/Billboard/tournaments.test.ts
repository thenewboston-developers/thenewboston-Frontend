import {TribesTournament} from 'types/tribes';

import {describeTournament, pickTournaments, timeUntil} from './tournaments';

const NOW = Date.parse('2026-12-18T12:00:00Z');
const MINUTE = 60000;
const HOUR = 60 * MINUTE;
const at = (offset: number) => new Date(NOW + offset).toISOString();

const tournament = (fields: Partial<TribesTournament>): TribesTournament => ({
  ends_at: at(240 * HOUR),
  id: 1,
  is_participant: false,
  max_players: null,
  player_count: 0,
  starts_at: at(-24 * HOUR),
  status: 'active',
  title: 'World Open',
  ...fields,
});

it('names the time left in the largest unit that still says something', () => {
  expect(timeUntil(NOW - HOUR, NOW)).toBe('under a minute');
  expect(timeUntil(NOW + 20000, NOW)).toBe('under a minute');
  expect(timeUntil(NOW + MINUTE, NOW)).toBe('1 minute');
  expect(timeUntil(NOW + 59 * MINUTE, NOW)).toBe('59 minutes');
  expect(timeUntil(NOW + HOUR, NOW)).toBe('1 hour');
  expect(timeUntil(NOW + 47 * HOUR, NOW)).toBe('47 hours');
  expect(timeUntil(NOW + 48 * HOUR, NOW)).toBe('2 days');
  expect(timeUntil(NOW + 130 * HOUR, NOW)).toBe('5 days');
});

it('shows what is being played, then what starts soonest, then the latest result', () => {
  const all = [
    tournament({ends_at: at(-500 * HOUR), id: 1, status: 'finished'}),
    tournament({ends_at: at(-50 * HOUR), id: 2, status: 'finished'}),
    tournament({id: 3, starts_at: at(90 * HOUR), status: 'upcoming'}),
    tournament({id: 4, starts_at: at(30 * HOUR), status: 'upcoming'}),
    tournament({ends_at: at(200 * HOUR), id: 5}),
    tournament({ends_at: at(20 * HOUR), id: 6}),
  ];
  expect(pickTournaments(all, 6).map(({id}) => id)).toEqual([6, 5, 4, 3, 2, 1]);
  expect(pickTournaments(all, 2).map(({id}) => id)).toEqual([6, 5]);
  expect(pickTournaments(all.slice(0, 3), 2).map(({id}) => id)).toEqual([3, 2]);
  expect(pickTournaments([], 2)).toEqual([]);
});

it('sends a member to their tournament and a newcomer to the countries they can join', () => {
  const live = tournament({ends_at: at(5 * HOUR), id: 9, player_count: 40});
  expect(describeTournament(live, NOW)).toEqual({
    path: '/tribes/tournaments/9/rosters',
    summary: 'Live now · ends in 5 hours',
  });
  expect(describeTournament({...live, is_participant: true}, NOW).path).toBe('/tribes/tournaments/9/home');
  const next = tournament({id: 4, player_count: 1204, starts_at: at(72 * HOUR), status: 'upcoming'});
  expect(describeTournament(next, NOW).summary).toBe('Starts in 3 days · 1,204 players');
  // One member is not a crowd worth announcing
  expect(describeTournament({...next, player_count: 1}, NOW).summary).toBe('Starts in 3 days');
  expect(describeTournament(tournament({id: 2, status: 'finished'}), NOW)).toEqual({
    path: '/tribes/tournaments/2/home',
    summary: 'Finished · see the results',
  });
});
