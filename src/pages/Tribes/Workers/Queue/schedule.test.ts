import {TribesJob} from 'types/tribes';

import {idleSeconds, moved, timetable} from './schedule';

const at = (minutes: number) => new Date(Date.UTC(2026, 10, 26, 12, minutes)).toISOString();
const job = (id: number, start: number, end: number, status: TribesJob['status'] = 'queued'): TribesJob => ({
  completed: 0,
  destination: 'tribe',
  end_at: at(end),
  id,
  item: 'lumber',
  kind: 'craft',
  plot_id: 1,
  quantity: 1,
  source: 'tribe',
  start_at: at(start),
  status,
  tribe_id: 1,
  user_id: 7,
});
const now = new Date(at(10)).getTime();
const minutes = (value: number) => (value - new Date(at(0)).getTime()) / 60000;

it('lifts one entry out and puts it back at another position', () => {
  expect(moved(['a', 'b', 'c', 'd'], 0, 2)).toEqual(['b', 'c', 'a', 'd']);
  expect(moved(['a', 'b', 'c', 'd'], 3, 0)).toEqual(['d', 'a', 'b', 'c']);
  expect(moved(['a', 'b'], 1, 1)).toEqual(['a', 'b']);
});

it('runs unstarted work back to back after the work under way, each job keeping its length', () => {
  const working = [job(1, 0, 60, 'working')];
  const slots = timetable(working, [job(3, 80, 200), job(2, 60, 80)], now);
  expect([minutes(slots[3].start), minutes(slots[3].end)]).toEqual([60, 180]);
  expect([minutes(slots[2].start), minutes(slots[2].end)]).toEqual([180, 200]);
});

it('starts at once when the worker has nothing under way', () => {
  const slots = timetable([], [job(2, 60, 80)], now);
  expect([minutes(slots[2].start), minutes(slots[2].end)]).toEqual([10, 30]);
});

it('adds up the time a worker stands idle before and between queued jobs', () => {
  expect(idleSeconds([job(1, 0, 60, 'working')], [job(2, 60, 80), job(3, 80, 200)], now)).toBe(0);
  expect(idleSeconds([job(1, 0, 60, 'working')], [job(2, 90, 110), job(3, 120, 240)], now)).toBe(40 * 60);
  expect(idleSeconds([], [job(2, 40, 60)], now)).toBe(30 * 60);
});
