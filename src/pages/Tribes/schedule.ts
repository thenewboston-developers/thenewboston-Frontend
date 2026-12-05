import {TribesTournament} from 'types/tribes';

import {duration, plural} from './common';

const HOUR = 3600000;

// "Sat, Dec 5". The year is said only when it is not the one the reader is in.
export const calendarDay = (value: string, now = Date.now()) => {
  const moment = new Date(value);
  return moment.toLocaleDateString([], {
    day: 'numeric',
    month: 'short',
    weekday: 'short',
    ...(moment.getFullYear() === new Date(now).getFullYear() ? {} : {year: 'numeric'}),
  });
};

// How long a tournament runs, in whole days once it lasts two days or more
export const runLength = (startsAt: string, endsAt: string) => {
  const hours = Math.max(1, Math.round((Date.parse(endsAt) - Date.parse(startsAt)) / HOUR));
  return hours < 48 && hours % 24 ? plural(hours, 'hour') : plural(Math.round(hours / 24), 'day');
};

// The one line that says where a tournament stands in time
export const timing = (tournament: Pick<TribesTournament, 'ends_at' | 'starts_at' | 'status'>, now: number) => {
  if (tournament.status === 'finished') return `Ended ${calendarDay(tournament.ends_at, now)}`;
  if (tournament.status === 'active') {
    const left = Date.parse(tournament.ends_at) - now;
    return left > 0 ? `Final battle in ${duration(left / 1000)}` : 'Final battle under way';
  }
  const left = Date.parse(tournament.starts_at) - now;
  return left > 0 ? `Starts in ${duration(left / 1000)}` : 'Starting now';
};
