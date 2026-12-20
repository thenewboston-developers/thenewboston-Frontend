import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getChessProgress} from 'api/chess';
import {ChessPoolStats, ChessProgress, ChessRatingResult} from 'types/chess';

import Progress from '.';

jest.mock('axios', () => ({isAxiosError: jest.fn(() => false)}));
jest.mock('api/chess', () => ({getChessProgress: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
const getProgress = jest.mocked(getChessProgress);
const empty: ChessPoolStats = {
  draws: 0,
  games: 0,
  history: [],
  losses: 0,
  peak: 1200,
  rating: 1200,
  recent: [],
  wins: 0,
};
const daysAgo = (days: number) => new Date(Date.now() - days * 86400000).toISOString();
const lastGame: ChessRatingResult = {
  date: daysAgo(1),
  delta: -8,
  match_id: 57,
  opponent: 'Anna',
  opponent_rating: 1450,
  rating: 1212,
  result: 'loss',
};

let container: HTMLDivElement;
let root: Root;
const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim().startsWith(label))!;
const click = async (label: string) => act(async () => button(label).click());
const renderProgress = async (pools: Partial<ChessProgress['pools']> = {}, pool = '') => {
  getProgress.mockResolvedValue({
    pools: {blitz: empty, rapid: empty, classical: empty, puzzles: empty, ...pools},
    training: {best_streak: 8, daily_goal: 5, solved_today: 3, streak: 2},
  });
  await act(async () => {
    root.render(
      <MemoryRouter
        future={{v7_relativeSplatPath: true, v7_startTransition: true}}
        initialEntries={[`/chess/progress?pool=${pool}`]}
      >
        <Progress />
      </MemoryRouter>,
    );
  });
};

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  getProgress.mockReset();
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('offers the first game in the selected time control without fabricating results', async () => {
  await renderProgress({}, 'classical');
  expect(container).toHaveTextContent('Play your first Classical game');
  expect(container.querySelector('a')).toHaveAttribute('href', '/chess/home?pool=classical');
  expect(container.querySelector('input[type="range"]')).toBeNull();
  expect(button('Blitz')).toHaveTextContent('1200');
  await click('Blitz');
  expect(button('Blitz')).toHaveAttribute('aria-pressed', 'true');
  expect(container.querySelector('a')).toHaveAttribute('href', '/chess/home?pool=blitz');
  expect(getProgress).toHaveBeenCalledTimes(1);
});

it('counts the first result in a date window and lets players inspect earlier points', async () => {
  const first = {...lastGame, date: daysAgo(14), delta: 20, match_id: 43, rating: 1220, result: 'win' as const};
  await renderProgress({
    rapid: {
      ...empty,
      games: 2,
      history: [first, lastGame],
      losses: 1,
      peak: 1220,
      rating: 1212,
      recent: [lastGame, first],
      wins: 1,
    },
  });
  const slider = () => container.querySelector<HTMLInputElement>('input[type="range"]')!;
  expect(slider()).toHaveAttribute('aria-valuetext', expect.stringContaining('rating 1212, change +12'));
  expect(container.querySelector('a[href="/chess/matches/57"]')).toHaveTextContent('Anna (1450)');
  expect(container).toHaveTextContent('50%');
  await click('7D');
  expect(slider()).toHaveAttribute('aria-valuetext', expect.stringContaining('rating 1212, change -8'));
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(slider(), '0');
    slider().dispatchEvent(new Event('input', {bubbles: true}));
  });
  expect(slider()).toHaveAttribute('aria-valuetext', 'Starting rating, rating 1220, change ±0');
  await click('30D');
  expect(slider()).toHaveAttribute('max', '2');
});

it('keeps puzzle progress separate and charts each result on the first day', async () => {
  const solved = {...lastGame, delta: 12, match_id: null, opponent: 'Back rank mate', result: 'win' as const};
  await renderProgress(
    {puzzles: {...empty, games: 1, wins: 1, peak: 1212, rating: 1212, history: [solved], recent: [solved]}},
    'puzzles',
  );
  expect(container).toHaveTextContent('By result');
  expect(container).toHaveTextContent('Back rank mate');
  expect(container).toHaveTextContent('2 in a row');
  expect(container).toHaveTextContent('Best streak 8');
  expect(container.querySelector('progress')).toHaveAttribute('value', '3');
  expect(container.querySelector('a')).toHaveAttribute('href', '/chess/puzzles');
  await click('Rapid');
  expect(container.querySelector('progress')).toBeNull();
  expect(container).not.toHaveTextContent('Back rank mate');
});

it('opens a long first session at the rating before the oldest visible result', async () => {
  const solved = {...lastGame, delta: 12, match_id: null, opponent: 'Back rank mate', result: 'win' as const};
  const recent = Array.from({length: 12}, (_, index) => ({...solved, rating: 1356 - index * 12}));
  await renderProgress({
    puzzles: {...empty, games: 13, wins: 13, peak: 1356, rating: 1356, history: [recent[0]], recent},
  });
  const slider = () => container.querySelector('input[type="range"]');
  expect(button('Recent')).toHaveAttribute('aria-pressed', 'true');
  expect(slider()).toHaveAttribute('max', '12');
  expect(slider()).toHaveAttribute('aria-valuetext', expect.stringContaining('change +144'));
  await click('All');
  expect(slider()).toHaveAttribute('max', '1');
  expect(slider()).toHaveAttribute('aria-valuetext', expect.stringContaining('change +156'));
});

it('restores all history after an inactive period', async () => {
  const game = {...lastGame, date: daysAgo(91), rating: 1192};
  await renderProgress({blitz: {...empty, games: 1, losses: 1, rating: 1192, history: [game], recent: [game]}});
  await click('90D');
  expect(container).toHaveTextContent('No rated results in the last 90 days');
  await click('See all time');
  expect(button('All')).toHaveAttribute('aria-pressed', 'true');
  expect(container.querySelector('input[type="range"]')).toHaveAttribute(
    'aria-valuetext',
    expect.stringContaining('rating 1192'),
  );
});

it('lets the player retry a failed request', async () => {
  getProgress.mockRejectedValueOnce(new Error('Offline'));
  await renderProgress();
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('We couldn’t load your ratings');
  await click('Try again');
  expect(getProgress).toHaveBeenCalledTimes(2);
  expect(container).toHaveTextContent('Play your first Rapid game');
});
