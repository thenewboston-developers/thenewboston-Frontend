import {remaining} from './Masthead';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

test('writes the time left in one short line, with seconds only during the last day', () => {
  expect(remaining(6 * DAY + HOUR + 30 * MINUTE + 12 * SECOND)).toBe('6d 01h 30m');
  expect(remaining(DAY)).toBe('1d 00h 00m');
  expect(remaining(DAY - SECOND)).toBe('23h 59m 59s');
  expect(remaining(HOUR + 5 * SECOND)).toBe('1h 00m 05s');
  expect(remaining(59 * MINUTE + 59 * SECOND)).toBe('59m 59s');
  expect(remaining(900)).toBe('0m 01s');
  expect(remaining(0)).toBe('0m 00s');
  expect(remaining(-5 * SECOND)).toBe('0m 00s');
});
