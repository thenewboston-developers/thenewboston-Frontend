import {Tribe, TribesClosedElection, TribesOpenElection} from 'types/tribes';

import {electionPhase, electionSchedule, electionTally, sharedSchedule} from './elections';

const open = (overrides: Partial<TribesOpenElection> = {}): TribesOpenElection => ({
  closed: false,
  closes_at: '2026-12-10T00:00:00Z',
  id: 1,
  opens_at: '2026-12-09T00:00:00Z',
  ...overrides,
});

const closed = (overrides: Partial<TribesClosedElection> = {}): TribesClosedElection => ({
  closed: true,
  closes_at: '2026-12-10T00:00:00Z',
  id: 1,
  opens_at: '2026-12-09T00:00:00Z',
  outcome: 'most_votes',
  tied: [],
  usernames: {},
  votes: {},
  winner_id: null,
  ...overrides,
});

test('opens exactly at the opening time and stops taking votes exactly at the closing time', () => {
  const ballot = open();
  expect(electionPhase(ballot, Date.parse('2026-12-08T23:59:59Z'))).toBe('upcoming');
  expect(electionPhase(ballot, Date.parse('2026-12-09T00:00:00Z'))).toBe('open');
  expect(electionPhase(ballot, Date.parse('2026-12-09T23:59:59Z'))).toBe('open');
  expect(electionPhase(ballot, Date.parse('2026-12-10T00:00:00Z'))).toBe('counting');
  expect(electionPhase(closed(), Date.parse('2026-12-09T12:00:00Z'))).toBe('closed');
});

test('follows the schedule in closing order, whatever order the elections arrive in', () => {
  const secondTimes = {closes_at: '2026-12-12T00:00:00Z', id: 2, opens_at: '2026-12-11T00:00:00Z'};
  const thirdTimes = {closes_at: '2026-12-14T00:00:00Z', id: 3, opens_at: '2026-12-13T00:00:00Z'};
  const first = closed({tied: [4], winner_id: 4});
  const second = open(secondTimes);
  const third = open(thirdTimes);
  expect(electionSchedule([third, first, second])).toEqual({
    current: second,
    latest: first,
    ordered: [first, second, third],
  });
  expect(electionSchedule([closed(thirdTimes), first, closed(secondTimes)]).current).toBeUndefined();
  expect(electionSchedule(undefined)).toEqual({current: undefined, latest: undefined, ordered: []});
});

test('counts the published ballots, most votes first and ties in a steady order', () => {
  expect(electionTally(closed({tied: [2], votes: {'1': 2, '2': 2, '3': 1}, winner_id: 2}))).toEqual({
    ballots: 3,
    results: [
      {candidate: 2, votes: 2},
      {candidate: 1, votes: 1},
    ],
    winnerVotes: 2,
  });
  expect(electionTally(closed({outcome: 'tie', tied: [1, 2], votes: {'1': 2, '2': 1}, winner_id: 1})).results).toEqual([
    {candidate: 1, votes: 1},
    {candidate: 2, votes: 1},
  ]);
  expect(electionTally(closed({outcome: 'no_votes', tied: [3, 4], winner_id: 3}))).toEqual({
    ballots: 0,
    results: [],
    winnerVotes: 0,
  });
});

test('reads the schedule every country shares from the first country that has elections', () => {
  const first = open({opens_at: '2026-12-08T00:00:00Z'});
  expect(sharedSchedule([{elections: []}, {elections: [first]}, {elections: [open()]}] as Tribe[]).current).toBe(first);
  expect(sharedSchedule([])).toEqual({current: undefined, latest: undefined, ordered: []});
});
