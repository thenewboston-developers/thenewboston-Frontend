import {Post} from 'types';

import {getDayLabel, groupMessages, isEdited} from './messages';

const post = (id: number, owner: number, time: string, modified = time) =>
  ({created_date: `2026-12-${time}`, id, modified_date: `2026-12-${modified}`, owner: {id: owner}}) as unknown as Post;

beforeEach(() => {
  jest.useFakeTimers().setSystemTime(new Date('2026-12-17T09:00:00'));
});

afterEach(() => {
  jest.useRealTimers();
});

it('names days the way people do, with the year only for another year', () => {
  const label = (date: string) => getDayLabel(new Date(`${date}T23:59:00`));
  expect(label('2026-12-17')).toBe('Today');
  expect(label('2026-12-16')).toBe('Yesterday');
  expect(label('2026-12-12')).toBe('Saturday');
  expect(label('2026-12-04')).toMatch(/Friday.*December.*4|4.*December/);
  expect(label('2025-12-17')).toContain('2025');
});

it('starts a section for each day and lets messages continue each other', () => {
  const days = groupMessages(
    [
      post(1, 1, '15T23:55:00'),
      post(2, 1, '16T00:01:00'),
      post(3, 1, '16T00:05:00'),
      post(4, 2, '16T00:06:00'),
      post(5, 2, '16T00:20:00'),
      post(6, 2, '16T00:21:00'),
      post(7, 2, '16T00:22:00', '16T00:40:00'),
    ],
    6,
  );
  expect(days.map(({messages}) => messages.map((message) => [message.post.id, message.isContinuation]))).toEqual([
    [[1, false]],
    [
      // Another day
      [2, false],
      [3, true],
      // Another author, a pause, the first unread message and an edited one each start over
      [4, false],
      [5, false],
      [6, false],
      [7, false],
    ],
  ]);
});

it('does not take saving the images of a new post for an edit', () => {
  expect(isEdited(post(1, 1, '16T00:01:00', '16T00:01:02'))).toBe(false);
  expect(isEdited(post(1, 1, '16T00:01:00', '16T00:05:00'))).toBe(true);
});
