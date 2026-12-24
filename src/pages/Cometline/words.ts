import {CometlineToday} from 'types/cometline';

import {Landing, Mark} from './game/Game';

const MARKS: Record<Mark, string> = {catch: '⭐', graze: '✨', skip: '💫', spark: '☄️'};
const PER_ROW = 10;
const ROWS = 4;

export const count = (value: number, one: string, many = `${one}s`) =>
  `${value.toLocaleString()} ${value === 1 ? one : many}`;

export const getOrdinal = (value: number) => {
  const teens = value % 100 >= 11 && value % 100 <= 13;
  return `${value.toLocaleString()}${teens ? 'th' : (['th', 'st', 'nd', 'rd'][value % 10] ?? 'th')}`;
};

/** How long until the next sky, such as "5h 12m". */
export const getTimeLeft = (until: string, now: number) => {
  const minutes = Math.max(0, Math.ceil((new Date(until).getTime() - now) / 60000));
  if (minutes < 60) return `${minutes}m`;
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
};

/** The flight as rows of small symbols, one for each star, which say how it went without giving the sky away. */
export const getMarkRows = (marks: Mark[]) => {
  const rows: string[] = [];
  for (let start = 0; start < Math.min(marks.length, PER_ROW * ROWS); start += PER_ROW) {
    rows.push(
      marks
        .slice(start, start + PER_ROW)
        .map((mark) => MARKS[mark])
        .join(''),
    );
  }
  const left = marks.length - PER_ROW * ROWS;
  if (left > 0) rows.push(`+${left} more`);
  return rows;
};

export const getShareText = (landing: Landing, sky: CometlineToday['sky']) =>
  [
    `Cometline #${sky.number}: ${sky.name}`,
    `${count(landing.stars, 'star')} · ${count(landing.score, 'point')}`,
    ...getMarkRows(landing.marks),
  ].join('\n');

/** What became of the coins of a flight. */
export const getCoinNote = (
  {coins}: Landing,
  outcome: {paid?: number; state: 'failed' | 'guest' | 'refused' | 'saved' | 'saving'},
  {daily_limit: limit, paid_today: paidToday, pool_open: open}: CometlineToday['coins'],
): {text: string; tone: 'good' | 'plain'} => {
  if (outcome.state === 'saving') return {text: 'Saving your flight', tone: 'plain'};
  if (outcome.state === 'guest') {
    if (!open || !coins) return {text: 'Sign in to join the leaderboard', tone: 'plain'};
    return {text: `Sign in to keep your ${count(Math.min(coins, limit), 'coin')} as TNB`, tone: 'good'};
  }
  const paid = outcome.paid ?? 0;
  if (paid && paidToday >= limit) return {text: `+${paid} TNB. That is all ${limit} for today`, tone: 'good'};
  if (paid) return {text: `+${paid} TNB in your wallet`, tone: 'good'};
  if (paidToday >= limit) return {text: `You have today’s ${limit} TNB. Coins still score`, tone: 'plain'};
  if (!coins) return {text: 'No coins this time', tone: 'plain'};
  return {text: 'The reward fund is empty. Coins still score', tone: 'plain'};
};
