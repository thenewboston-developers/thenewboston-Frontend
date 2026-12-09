import {TribesTrade} from 'types/tribes';

import {mergeNewest} from './useTradeLog';

jest.mock('api/tribes', () => ({getTribesTrades: jest.fn()}));

const trade = (id: number): TribesTrade => ({
  buyer: null,
  created_at: '2026-12-08T12:00:00Z',
  id,
  item: 'wheat',
  price: 1,
  quantity: 1,
  seller: null,
  total: 1,
});
const ids = (rows: TribesTrade[]) => rows.map((row) => row.id);

test('lays the newest page over the trades shown, keeping the way to older ones', () => {
  const current = {before: 4, count: 6, rows: [trade(9), trade(7), trade(5)], tournamentId: 1, volume: 6};
  const merged = mergeNewest(current, {count: 7, next_before: 7, results: [trade(11), trade(9)], volume: 7}, 1);
  expect(ids(merged.rows)).toEqual([11, 9, 7, 5]);
  expect(merged.before).toBe(4);
  expect([merged.count, merged.volume]).toEqual([7, 7]);
});

test('starts again from the newest page when it does not reach the trades shown', () => {
  const current = {before: null, count: 2, rows: [trade(3), trade(2)], tournamentId: 1, volume: 2};
  const merged = mergeNewest(current, {count: 60, next_before: 10, results: [trade(12), trade(10)], volume: 60}, 1);
  expect(ids(merged.rows)).toEqual([12, 10]);
  expect(merged.before).toBe(10);
});

test('takes the newest page alone for another tournament', () => {
  const current = {before: null, count: 1, rows: [trade(3)], tournamentId: 1, volume: 1};
  const merged = mergeNewest(current, {count: 1, next_before: null, results: [trade(4)], volume: 1}, 2);
  expect(ids(merged.rows)).toEqual([4]);
  expect(merged.tournamentId).toBe(2);
});
