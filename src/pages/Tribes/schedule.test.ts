import {calendarDay, runLength, timing} from './schedule';

// Dates are built in the machine's own time zone, so the day that is read back is the day that was written
const local = (year: number, month: number, day: number, hour = 12) =>
  new Date(year, month - 1, day, hour).toISOString();
const NOW = Date.parse(local(2026, 12, 5));

test('a day in the reader’s own year is written without the year', () => {
  expect(calendarDay(local(2026, 12, 9), NOW)).toMatch(/\b9\b/);
  expect(calendarDay(local(2026, 12, 9), NOW)).not.toContain('2026');
});

test('a day in another year says which year', () => {
  expect(calendarDay(local(2027, 1, 2), NOW)).toContain('2027');
  expect(calendarDay(local(2025, 12, 30), NOW)).toContain('2025');
});

test.each([
  ['2026-12-01T12:00:00Z', '2026-12-08T12:00:00Z', '7 days'],
  ['2026-12-01T12:00:00Z', '2026-12-03T12:00:00Z', '2 days'],
  ['2026-12-01T12:00:00Z', '2026-12-02T12:00:00Z', '1 day'],
  ['2026-12-01T12:00:00Z', '2026-12-03T11:00:00Z', '47 hours'],
  ['2026-12-01T12:00:00Z', '2026-12-01T13:00:00Z', '1 hour'],
  ['2026-12-01T12:00:00Z', '2026-12-01T12:10:00Z', '1 hour'],
  // Past two days the length is rounded to whole days
  ['2026-12-01T12:00:00Z', '2026-12-08T10:00:00Z', '7 days'],
])('a tournament from %s to %s runs %s', (startsAt, endsAt, expected) => {
  expect(runLength(startsAt, endsAt)).toBe(expected);
});

describe('where a tournament stands in time', () => {
  const tournament = {ends_at: '2026-12-08T12:00:00Z', starts_at: '2026-12-01T12:00:00Z'};

  it('counts down to the start before kickoff', () => {
    const now = Date.parse('2026-11-30T09:30:00Z');
    expect(timing({...tournament, status: 'upcoming'}, now)).toBe('Starts in 1d 2h');
    expect(timing({...tournament, status: 'upcoming'}, Date.parse('2026-12-01T11:35:00Z'))).toBe('Starts in 25m');
  });

  it('says the start is due when the server has not yet opened the tournament', () => {
    expect(timing({...tournament, status: 'upcoming'}, Date.parse('2026-12-01T12:00:05Z'))).toBe('Starting now');
  });

  it('counts down to the final battle while the tournament runs', () => {
    expect(timing({...tournament, status: 'active'}, Date.parse('2026-12-08T06:00:00Z'))).toBe('Final battle in 6h 0m');
    expect(timing({...tournament, status: 'active'}, Date.parse('2026-12-08T12:00:01Z'))).toBe(
      'Final battle under way',
    );
  });

  it('says when a finished tournament ended', () => {
    const now = Date.parse(local(2026, 12, 20));
    const ended = timing({ends_at: local(2026, 12, 8), starts_at: local(2026, 12, 1), status: 'finished'}, now);
    expect(ended).toMatch(/^Ended .*\b8\b/);
    expect(ended).not.toContain('2026');
  });
});
