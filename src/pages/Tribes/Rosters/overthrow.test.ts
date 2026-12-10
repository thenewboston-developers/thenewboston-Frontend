import {Tribe, TribesClosedOverthrow, TribesOpenOverthrow, TribesState} from 'types/tribes';

import {testState} from '../testState';

import {
  overthrowBlocker,
  overthrowCounting,
  overthrowName,
  overthrowProgress,
  overthrowStops,
  overthrowVoteNeeded,
  overthrowVotes,
  overthrowWindow,
} from './overthrow';

const NOON = Date.parse('2026-12-10T12:00:00Z');

const open = (overrides: Partial<TribesOpenOverthrow> = {}): TribesOpenOverthrow => ({
  against: 0,
  candidate_id: 2,
  closed_at: null,
  closes_at: '2026-12-11T10:00:00Z',
  id: 9,
  in_favor: 1,
  leader_id: 1,
  members: 5,
  needed: 3,
  opened_at: '2026-12-10T10:00:00Z',
  proposer_id: 4,
  status: 'open',
  usernames: {'1': 'maya', '2': 'alex', '4': 'nia'},
  ...overrides,
});

const closed = (overrides: Partial<TribesClosedOverthrow> = {}): TribesClosedOverthrow => ({
  ...open(),
  closed_at: '2026-12-10T11:00:00Z',
  status: 'rejected',
  votes: {'4': 'for'},
  ...overrides,
});

let country: Tribe;
let state: TribesState;

beforeEach(() => {
  state = testState();
  [country] = state.tribes;
});

test('finds the vote that is open and the latest that ended', () => {
  expect(overthrowVotes(undefined)).toEqual({latest: undefined, open: undefined});
  expect(overthrowVotes({...country, overthrows: null})).toEqual({latest: undefined, open: undefined});
  const first = closed({id: 3});
  const second = closed({id: 5, status: 'expired'});
  const live = open();
  expect(overthrowVotes({...country, overthrows: [first, second, live]})).toEqual({latest: second, open: live});
});

test('asks for the viewer’s vote only while one is open and they have not answered', () => {
  expect(overthrowVoteNeeded({...country, overthrows: [open()]}, NOON)).toBe(true);
  expect(overthrowVoteNeeded({...country, overthrows: [open({my_vote: 'against'})]}, NOON)).toBe(false);
  expect(overthrowVoteNeeded({...country, overthrows: [closed()]}, NOON)).toBe(false);
  expect(overthrowVoteNeeded(undefined, NOON)).toBe(false);
  // The time ran out and the server has not ended the vote yet
  const late = Date.parse('2026-12-11T10:00:00Z');
  expect(overthrowCounting(open(), late)).toBe(true);
  expect(overthrowCounting(open(), late - 1)).toBe(false);
  expect(overthrowVoteNeeded({...country, overthrows: [open()]}, late)).toBe(false);
});

test('counts what a vote still needs to pass and to end', () => {
  // Half of the citizens against it is enough to end a vote, since it can no longer pass
  expect([1, 2, 3, 4, 5, 6].map(overthrowStops)).toEqual([1, 1, 2, 2, 3, 3]);
  expect(overthrowProgress(open({against: 1, in_favor: 2}))).toEqual({toFail: 2, toPass: 1, waiting: 2});
  expect(overthrowProgress(closed({against: 0, in_favor: 4, status: 'passed'}))).toEqual({
    toFail: 3,
    toPass: 0,
    waiting: 1,
  });
});

test('names a player as the vote recorded them, and falls back to the roster', () => {
  expect(overthrowName(state, open({usernames: {'2': 'alex_then'}}), 2)).toBe('alex_then');
  expect(overthrowName(state, open({usernames: {}}), 2)).toBe('alex');
});

test('says how long a vote stays open', () => {
  expect(overthrowWindow(state)).toBe('24 hours');
  state.catalog.balance = {overthrow_seconds: 3600};
  expect(overthrowWindow(state)).toBe('1 hour');
  state.catalog.balance = {overthrow_seconds: 5400};
  expect(overthrowWindow(state)).toBe('90 minutes');
  state.catalog.balance = {overthrow_seconds: 45};
  expect(overthrowWindow(state)).toBe('45 seconds');
});

test('says why a citizen cannot call a vote', () => {
  expect(overthrowBlocker(state, country, NOON)).toBeNull();

  state.viewer!.overthrow_wait_until = '2026-12-10T12:30:00Z';
  expect(overthrowBlocker(state, country, NOON)).toBe('A vote you called did not pass. You can call another in 30m.');
  expect(overthrowBlocker(state, country, Date.parse('2026-12-10T12:30:00Z'))).toBeNull();

  const election = {closed: false as const, closes_at: '2026-12-10T18:00:00Z', id: 2, opens_at: '2026-12-10T10:00:00Z'};
  expect(overthrowBlocker(state, {...country, elections: [election]}, NOON)).toBe(
    'An election is open, so the next leader is chosen there.',
  );
  // An election that has not opened leaves the leader replaceable until it does
  state.viewer!.overthrow_wait_until = null;
  expect(
    overthrowBlocker(state, {...country, elections: [{...election, opens_at: '2026-12-10T13:00:00Z'}]}, NOON),
  ).toBeNull();
});
