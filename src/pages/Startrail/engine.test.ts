import {
  areAdjacent,
  canMoveTo,
  canSaveDate,
  getScore,
  isBetterScore,
  isValidBoard,
  isValidPath,
  nextCell,
  TUTORIAL_BOARD,
} from './engine';
import {DAILY_BOARD, FULL_ROUTE} from './testFixtures';

test('replays the shared backend fixture and counts exactly eight stars in eighteen moves', () => {
  expect(isValidBoard(DAILY_BOARD)).toBe(true);
  expect(isValidPath(DAILY_BOARD, FULL_ROUTE)).toBe(true);
  expect(getScore(DAILY_BOARD, FULL_ROUTE)).toEqual({moves: 18, stars: 8});
  expect(canMoveTo(DAILY_BOARD, FULL_ROUTE, 34)).toBe(false);
});

test.each([
  [0, 1, true],
  [0, 6, true],
  [0, 7, false],
  [5, 6, false],
  [0, 0, false],
])('checks the board geometry between %s and %s', (first, second, expected) => {
  expect(areAdjacent(Number(first), Number(second), 6)).toBe(expected);
});

test.each([
  [],
  [1],
  [0, 7],
  [0, 1, 2],
  [0, 6, 0],
  [0, -1],
  [0, 36],
  [0, true],
  [0, 0.5],
  [0, '6'],
  [...FULL_ROUTE, 34],
])('rejects an illegal route %j', (...path) => {
  expect(isValidPath(DAILY_BOARD, path)).toBe(false);
});

test('allows a partial route and never consumes a move for the starting space', () => {
  expect(isValidPath(DAILY_BOARD, [0, 6, 7])).toBe(true);
  expect(getScore(DAILY_BOARD, [0])).toEqual({moves: 0, stars: 0});
  expect(canMoveTo({...DAILY_BOARD, move_budget: 1}, [0, 6], 7)).toBe(false);
});

test('the tiny lesson can collect all stars and land with moves to spare', () => {
  const route = [6, 3, 4, 1, 2];
  expect(isValidPath(TUTORIAL_BOARD, route)).toBe(true);
  expect(getScore(TUTORIAL_BOARD, route)).toEqual({moves: 4, stars: 3});
});

test.each([
  {rules_version: 2},
  {size: 100},
  {start: 36},
  {rocks: [0]},
  {stars: [6, 6]},
  {date: '2026-02-30'},
  {date: '2026-13-01'},
  {date: 123},
  {personal_best: {moves: -1, stars: 9}},
  {personal_best: 'corrupt'},
  {next_daily_at: 'not a date'},
  {seed: 4294967296},
  {id: ''},
  {rocks: 'invalid'},
  {reward: {amount: -1, available: true, can_claim: false, claimed: false, currency: 'TNB'}},
  {reward: {amount: 100, available: true, can_claim: true, claimed: true, currency: 'TNB'}},
  {reward: {amount: 100, available: true, can_claim: false, claimed: false, currency: 'USD'}},
])('rejects an unsupported or malformed board %j', (change) => {
  expect(isValidBoard({...DAILY_BOARD, ...change})).toBe(false);
});

test('ranks stars before moves, and never treats an equal result as an improvement', () => {
  expect(isBetterScore({moves: 18, stars: 8}, {moves: 10, stars: 7})).toBe(true);
  expect(isBetterScore({moves: 16, stars: 8}, {moves: 18, stars: 8})).toBe(true);
  expect(isBetterScore({moves: 18, stars: 8}, {moves: 18, stars: 8})).toBe(false);
  expect(isBetterScore({moves: 10, stars: 0}, null)).toBe(true);
});

test.each([
  [0, 'ArrowUp', null],
  [0, 'ArrowLeft', null],
  [5, 'ArrowRight', null],
  [35, 'ArrowDown', null],
  [0, 'ArrowDown', 6],
  [0, 'ArrowRight', 1],
  [7, 'ArrowUp', 1],
  [7, 'ArrowLeft', 6],
  [7, 'Enter', null],
])('maps keyboard %s %s without wrapping', (cell, key, expected) => {
  expect(nextCell(Number(cell), String(key), 6)).toBe(expected);
});

test('accepts today and yesterday by UTC even immediately across midnight', () => {
  const midnight = Date.parse('2026-12-25T00:00:00Z');
  expect(canSaveDate('2026-12-24', midnight)).toBe(true);
  expect(canSaveDate('2026-12-25', midnight)).toBe(true);
  expect(canSaveDate('2026-12-23', midnight)).toBe(false);
  expect(canSaveDate('2026-12-26', midnight)).toBe(false);
  expect(canSaveDate(null, midnight)).toBe(false);
});
