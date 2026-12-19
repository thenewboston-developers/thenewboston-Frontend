import {act, ReactElement} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, useLocation} from 'react-router-dom';

import {getTribesCareer, getTribesLeaderboard} from 'api/tribes';
import {
  TribesCareer,
  TribesCareerEntry,
  TribesLeaderboard,
  TribesLeaderboardRow,
  TribesStateCareer,
} from 'types/tribes';

import {testState} from '../testState';

import CareerNow from './CareerNow';
import CareerResult from './CareerResult';
import Career from './index';
import Leaderboard from './Leaderboard';

jest.mock('api/tribes', () => ({getTribesCareer: jest.fn(), getTribesLeaderboard: jest.fn()}));
let mockUserId: number | null = 7;
jest.mock('react-redux', () => ({useSelector: () => ({id: mockUserId})}));
jest.mock('selectors/state', () => ({getSelf: jest.fn()}));
jest.mock('../art/EmptyScene', () => () => null);
jest.mock('../art/ItemIcon', () => () => null);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const figures = {built: 0, crafted: 0, defense: 0, firepower: 0, gathered: 0, settled: 0, traded: 0};
const level = {
  ceiling: 3000,
  floor: 1500,
  level: 3,
  next_title: {level: 4, title: 'Pioneer', xp: 3000},
  title: 'Homesteader',
  xp: 2100,
};
const entry: TribesCareerEntry = {
  awards: ['gatherer', 'diplomat'],
  country: {country_code: 'US', id: 1, is_leader: true, name: 'United States'},
  figures: {...figures, built: 2, gathered: 150, settled: 1},
  level: 3,
  level_before: 1,
  new_title: true,
  standing: {countries: 4, rank: 1, score: 120, tied: false},
  title: 'Homesteader',
  tournament: {
    cover_image: null,
    ends_at: '2026-12-10T12:00:00Z',
    id: 4,
    starts_at: '2026-12-03T12:00:00Z',
    title: 'Worlds Collide',
  },
  won: true,
  xp: {
    awards: 250,
    building: 180,
    crafting: 0,
    finished: 250,
    gathering: 900,
    military: 0,
    placement: 400,
    settling: 120,
    total: 2100,
  },
};
const career: TribesCareer = {
  countries: {available: 12, played: [{country_code: 'US', name: 'United States', tournaments: 2}]},
  entries: [entry],
  level,
  place: {players: 41, rank: 3},
  playing: [
    {ends_at: '2026-12-24T12:00:00Z', id: 6, starts_at: '2026-12-17T12:00:00Z', status: 'active', title: 'Winter War'},
  ],
  rules: {
    award_percent: 5,
    finished: 250,
    gather_minutes: 6,
    places: [{percent: 15, rank: 1}],
    settle_minutes: 120,
    titles: [
      {level: 1, title: 'Newcomer', xp: 0},
      {level: 2, title: 'Homesteader', xp: 500},
      {level: 4, title: 'Pioneer', xp: 3000},
      {level: 6, title: 'Artisan', xp: 7500},
    ],
    work_minutes_per_xp: 1,
  },
  totals: {...figures, awards: 1, built: 2, gathered: 150, settled: 1, tournaments: 1, wins: 1, xp: 2100},
  user: {avatar: 'https://cdn.example/bucky.png', id: 7, username: 'bucky'},
};
const ranked = (rank: number, id: number, username: string, total: number): TribesLeaderboardRow => ({
  ...figures,
  awards: 1,
  gathered: total / 6,
  level: {level: 3, title: 'Homesteader'},
  rank,
  tournaments: 2,
  user: {avatar: null, id, username},
  wins: rank === 1 ? 1 : 0,
  xp: total,
});
const board: TribesLeaderboard = {
  period: 'all',
  players: 41,
  results: [ranked(1, 5, 'dmitry', 2600), ranked(1, 8, 'maria', 2600), ranked(3, 9, 'chen', 2400)],
  sort: 'xp',
  you: ranked(12, 7, 'bucky', 900),
};

let container: HTMLDivElement;
let root: Root;
let address = '';
const Address = () => {
  const location = useLocation();
  address = `${location.pathname}${location.search}`;
  return null;
};
const render = async (page: ReactElement, path = '/tribes/career') =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]} key={path}>
        {page}
        <Address />
      </MemoryRouter>,
    ),
  );
const section = (title: string) =>
  Array.from(container.querySelectorAll('section')).find((card) => card.querySelector('h2')?.textContent === title)!;

beforeEach(() => {
  jest.clearAllMocks();
  mockUserId = 7;
  jest.mocked(getTribesCareer).mockResolvedValue(career);
  jest.mocked(getTribesLeaderboard).mockResolvedValue(board);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('a career shows the level, the totals of a lifetime and what each tournament added', async () => {
  await render(<Career />);
  expect(container.querySelector('h1')).toHaveTextContent('Your career');
  expect(container).toHaveTextContent('Ranked 3rd of 41 players by XP');
  expect(container.querySelector('[role="img"][aria-label="Level 3"]')).not.toBeNull();
  expect(container).toHaveTextContent('900 XP to level 4');
  // The player's own picture, never only a letter
  expect(container.querySelector('img[src="https://cdn.example/bucky.png"]')).not.toBeNull();

  expect(section('Still in play')).toHaveTextContent('Winter War');
  expect(section('Still in play').querySelector('a')).toHaveAttribute('href', '/tribes/tournaments/6/home');
  expect(section('Lifetime totals')).toHaveTextContent('Resources gathered150');
  expect(section('Lifetime totals')).toHaveTextContent('Countries played: 1 of 12');
  expect(section('Lifetime totals')).toHaveTextContent('United States×2');

  const played = section('Tournaments').querySelector('article')!;
  expect(played.querySelector('h3 a')).toHaveAttribute('href', '/tribes/tournaments/4/history');
  expect(played).toHaveTextContent('Played for United States as its leader');
  expect(played).toHaveTextContent('Won the tournament');
  // An award this page has no name for is left out
  expect(played).toHaveTextContent('Top gatherer');
  expect(played).not.toHaveTextContent('diplomat');
  expect(played).toHaveTextContent('150 gathered · 2 built · 1 plot settled');
  expect(played).toHaveTextContent('Gathering900 XP');
  expect(played).not.toHaveTextContent('Crafting');
  expect(played).toHaveTextContent('Earned2,100 XP');
  expect(played.querySelector('[aria-label="Rose from level 1 to level 3"]')).toHaveTextContent('Became Homesteader');

  const rules = section('How XP works');
  expect(rules).toHaveTextContent('Each resource gathered by hand6 XP');
  expect(rules).toHaveTextContent('Finishing a tournament as a citizen250 XP');
  expect(rules).toHaveTextContent('Your country places 1st15% of your work XP');
  expect(rules).toHaveTextContent('Each award you win or share5% of your work XP');
  expect(rules).toHaveTextContent('PioneerNext · 3,000 XP');
});

test('another player’s career is theirs, and a guest is asked to sign in for their own', async () => {
  jest.mocked(getTribesCareer).mockResolvedValue({
    ...career,
    entries: [],
    playing: [],
    user: {avatar: null, id: 5, username: 'dmitry'},
  });
  await render(<Career userId={5} />, '/tribes/career/5');
  expect(getTribesCareer).toHaveBeenCalledWith(5, expect.any(AbortSignal));
  expect(container.querySelector('h1')).toHaveTextContent('dmitry’s career');
  expect(section('Tournaments')).toHaveTextContent('dmitry has not finished a tournament yet.');
  expect(container).not.toHaveTextContent('Still in play');

  jest.clearAllMocks();
  mockUserId = null;
  await render(<Career key="own" />);
  expect(container).toHaveTextContent('Sign in to see your career');
  expect(getTribesCareer).not.toHaveBeenCalled();
});

test('a career that does not exist or cannot be read says so', async () => {
  jest.mocked(getTribesCareer).mockRejectedValue({response: {status: 404}});
  await render(<Career userId={999} />, '/tribes/career/999');
  expect(container).toHaveTextContent('No such player');

  jest.mocked(getTribesCareer).mockRejectedValueOnce(new Error('offline')).mockResolvedValue(career);
  await render(<Career key="again" userId={7} />, '/tribes/career/7');
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('The career could not be loaded');
  await act(async () => container.querySelector<HTMLButtonElement>('[role="alert"] button')!.click());
  expect(container.querySelector('h1')).toHaveTextContent('Your career');
});

test('the leaderboard ranks every player, marks the reader and keeps their place in view', async () => {
  await render(<Leaderboard />, '/tribes/leaderboard');
  expect(getTribesLeaderboard).toHaveBeenCalledWith({limit: 100, period: 'all', sort: 'xp'}, expect.any(AbortSignal));
  expect(container).toHaveTextContent('Ranked by XP earned · 41 players');
  const rows = container.querySelectorAll('tbody tr');
  // Three listed, a divider, then the reader's own row
  expect(rows).toHaveLength(5);
  expect(rows[0]).toHaveTextContent('dmitry');
  expect(rows[0].querySelector('[aria-label="1st place"]')).not.toBeNull();
  // Equal figures share a place
  expect(rows[1].querySelector('[aria-label="1st place"]')).not.toBeNull();
  expect(rows[2].querySelector('[aria-label="3rd place"]')).not.toBeNull();
  expect(rows[0].querySelector('a')).toHaveAttribute('href', '/tribes/career/5');
  expect(rows[0]).not.toHaveTextContent('You');
  expect(rows[3]).toHaveTextContent('Your place');
  expect(rows[4]).toHaveTextContent('You');
  expect(rows[4].querySelector('[aria-label="12th place"]')).not.toBeNull();
  expect(container.querySelector('th[aria-sort="descending"]')).toHaveTextContent('XP');
});

test('the ranking and the stretch of time are chosen on the page and kept in the address', async () => {
  await render(<Leaderboard />, '/tribes/leaderboard?sort=wins');
  expect(getTribesLeaderboard).toHaveBeenLastCalledWith(
    {limit: 100, period: 'all', sort: 'wins'},
    expect.any(AbortSignal),
  );
  expect(container.querySelector('th[aria-sort="descending"]')).toHaveTextContent('Wins');

  const gathered = Array.from(container.querySelectorAll('th button')).find(
    (button) => button.textContent === 'Gathered',
  ) as HTMLButtonElement;
  await act(async () => gathered.click());
  expect(address).toBe('/tribes/leaderboard?sort=gathered');
  expect(getTribesLeaderboard).toHaveBeenLastCalledWith(
    {limit: 100, period: 'all', sort: 'gathered'},
    expect.any(AbortSignal),
  );

  jest.mocked(getTribesLeaderboard).mockResolvedValue({...board, period: 'recent', players: 0, results: [], you: null});
  await act(async () => container.querySelectorAll<HTMLInputElement>('input[type="radio"]')[1].click());
  expect(address).toBe('/tribes/leaderboard?period=recent&sort=gathered');
  expect(container).toHaveTextContent('Nothing in the last 30 days');

  // An address with a ranking nobody knows falls back to XP
  jest.mocked(getTribesLeaderboard).mockResolvedValue(board);
  await render(<Leaderboard key="other" />, '/tribes/leaderboard?sort=podiums&period=week');
  expect(getTribesLeaderboard).toHaveBeenLastCalledWith(
    {limit: 100, period: 'all', sort: 'xp'},
    expect.any(AbortSignal),
  );
});

test('the results of a finished tournament show what it added to the reader’s career', async () => {
  const stateCareer: TribesStateCareer = {earned: null, entry, level};
  await render(<CareerResult career={stateCareer} />);
  const card = container.querySelector('section[aria-label="Your career"]')!;
  expect(card).toHaveTextContent('+2,100XP earned in this tournament');
  expect(card.querySelector('[aria-label="You rose from level 1 to level 3"]')).toHaveTextContent(
    'You are now Homesteader',
  );
  expect(card).toHaveTextContent('Final placing400 XP');
  expect(card.querySelector('a[href="/tribes"]')).toHaveTextContent('Find your next tournament');
  expect(card.querySelector('a[href="/tribes/career"]')).toHaveTextContent('Your career');

  // A citizen who did no work is told why nothing was added
  await render(
    <CareerResult
      career={{
        ...stateCareer,
        entry: {...entry, level: 1, level_before: 1, new_title: false, xp: {...entry.xp, total: 0}},
      }}
    />,
  );
  expect(container).toHaveTextContent('This tournament added no XP.');
  expect(container.querySelector('[aria-label^="You rose"]')).toBeNull();

  // Nothing for a reader who was no citizen there, or for a guest
  await render(<CareerResult career={{earned: null, entry: null, level}} />);
  expect(container.querySelector('section')).toBeNull();
  await render(<CareerResult career={null} />);
  expect(container.querySelector('section')).toBeNull();
});

test('a running tournament shows what the reader’s work there is worth so far', async () => {
  const state = testState();
  const earned = {building: 0, crafting: 40, gathering: 300, military: 0, settling: 0, total: 340};
  await render(<CareerNow state={{...state, career: {earned, entry: null, level}}} />);
  const card = container.querySelector('section[aria-label="Your career"]')!;
  expect(card).toHaveTextContent('Homesteader');
  expect(card).toHaveTextContent('This tournament so far+340 XP');
  expect(card).toHaveTextContent('Added when the tournament ends');

  await render(<CareerNow state={{...state, career: {earned: null, entry: null, level}}} />);
  expect(container).toHaveTextContent('What you gather, craft, build and settle here earns XP for your career.');

  // A server that keeps no careers, and a guest
  await render(<CareerNow state={state} />);
  expect(container.querySelector('section')).toBeNull();
  await render(<CareerNow state={{...state, career: null}} />);
  expect(container.querySelector('section')).toBeNull();
});
