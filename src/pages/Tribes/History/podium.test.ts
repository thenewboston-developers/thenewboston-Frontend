import {TribesStanding} from 'types/tribes';

import {isTied, podiumSteps} from './podium';

const standings = (...ranks: number[]): TribesStanding[] =>
  ranks.map((rank, index) => ({
    attacks: [],
    blocked: 0,
    defense: 0,
    incoming: 0,
    name: `Country ${index + 1}`,
    outgoing: 0,
    rank,
    raw_incoming: 0,
    score: 0,
    tribe_id: index + 1,
  }));

const shape = (...ranks: number[]) =>
  podiumSteps(standings(...ranks)).map((step) => [step.rank, step.rows.map((row) => row.tribe_id)]);

test('gives each rank its own step when nobody is tied', () => {
  expect(shape(1, 2, 3, 4)).toEqual([
    [1, [1]],
    [2, [2]],
    [3, [3]],
  ]);
});

test('puts every country of a tie on one step, however many there are', () => {
  expect(shape(1, 1, 1, 1, 1)).toEqual([[1, [1, 2, 3, 4, 5]]]);
});

test('leaves out the ranks a tie covers', () => {
  expect(shape(1, 1, 3, 4)).toEqual([
    [1, [1, 2]],
    [3, [3]],
  ]);
  expect(shape(1, 2, 2, 4)).toEqual([
    [1, [1]],
    [2, [2, 3]],
  ]);
});

test('keeps every country tied for third on the podium', () => {
  expect(shape(1, 2, 3, 3, 3, 6)).toEqual([
    [1, [1]],
    [2, [2]],
    [3, [3, 4, 5]],
  ]);
});

test('knows which countries share their rank', () => {
  const rows = standings(1, 1, 1, 4);
  expect(isTied(rows, rows[0])).toBe(true);
  expect(isTied(rows, rows[3])).toBe(false);
});
