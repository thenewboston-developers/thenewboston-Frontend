import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, useNavigate} from 'react-router-dom';

import {
  getTribesCareer,
  getTribesCatalog,
  getTribesLeaderboard,
  getTribesState,
  getTribesTournaments,
} from 'api/tribes';
import {TribesCareer, TribesLeaderboard, TribesLeaderboardRow, TribesState, TribesTournament} from 'types/tribes';

import Tribes from './index';
import {testState} from './testState';

jest.mock('api/tribes', () => ({
  getTribesCareer: jest.fn(),
  getTribesCatalog: jest.fn(),
  getTribesLeaderboard: jest.fn(),
  getTribesState: jest.fn(),
  getTribesTournaments: jest.fn(),
}));
jest.mock('axios', () => ({isAxiosError: (error: {isAxiosError?: boolean}) => !!error?.isAxiosError}));
let mockUserId: number | null = 7;
jest.mock('react-redux', () => ({useSelector: () => ({id: mockUserId})}));
jest.mock('selectors/state', () => ({getSelf: jest.fn()}));
jest.mock('store', () => ({store: {getState: () => ({authentication: {accessToken: null}})}}));
jest.mock('./art/HeroScene', () => () => null);

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
const listing = (id: number, status: TribesTournament['status'] = 'upcoming'): TribesTournament => ({
  id,
  title: `Cup ${id}`,
  status,
  starts_at: '2026-12-01T12:00:00Z',
  ends_at: '2026-12-04T12:00:00Z',
  max_players: 16,
  player_count: 12,
  is_participant: false,
});
const catalog: TribesState['catalog'] = {
  buildings: {},
  currency: 'TNB',
  tile_size: 16,
  max_building_level: 5,
  food_items: ['wheat', 'fish', 'bread', 'smoked_fish'],
  immigration_per_member: 20,
  food_per_member_day: 3,
  defenses: {},
  gather_rate: 10,
  items: ['timber', 'lumber'],
  land: {forest: {price: 40, resource: 'timber'}},
  queue_seconds: 86400,
  recipes: {lumber: {inputs: {timber: 2}, seconds: 120, facility: null}},
  trade_items: ['timber', 'lumber'],
  units: {},
};
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return {promise, resolve};
};
let container: HTMLDivElement;
let navigate: ReturnType<typeof useNavigate>;
let root: Root;
const Navigation = () => {
  navigate = useNavigate();
  return null;
};
const render = async (path = '/tribes') =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
        <Tribes />
        <Navigation />
      </MemoryRouter>,
    ),
  );

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  mockUserId = 7;
  jest.mocked(getTribesCatalog).mockResolvedValue(catalog);
  jest.mocked(getTribesTournaments).mockResolvedValue([]);
  jest.mocked(getTribesState).mockReturnValue(
    new Promise(() => {
      /* Keep the game read pending. */
    }),
  );
  jest.mocked(getTribesCareer).mockReturnValue(
    new Promise(() => {
      /* Keep the career read pending. */
    }),
  );
  jest.mocked(getTribesLeaderboard).mockReturnValue(
    new Promise(() => {
      /* Keep the ranking read pending. */
    }),
  );
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  jest.useRealTimers();
});

test('the public landing page lists scheduled, active and finished tournaments with uncapped player counts and participation', async () => {
  jest
    .mocked(getTribesTournaments)
    .mockResolvedValue([
      {...listing(1), is_participant: true},
      listing(2, 'active'),
      listing(3, 'finished'),
      {...listing(4), player_count: 16},
    ]);
  await render();
  expect(container).toHaveTextContent('Upcoming tournaments');
  expect(container).toHaveTextContent('Active tournaments');
  expect(container).toHaveTextContent('Finished tournaments');
  expect(container).toHaveTextContent('You are enrolled');
  expect(container).toHaveTextContent('12 players');
  expect(container).not.toHaveTextContent('places available');
  expect(container).not.toHaveTextContent('Full');
  expect(container).toHaveTextContent('Starts');
  expect(container).toHaveTextContent('Ends');
  expect(container.querySelectorAll('a[href="/tribes/tournaments/3/home"]')[1]).toHaveTextContent('View results');
  expect(container.querySelectorAll('a[href="/tribes/tournaments/1/home"]')[1]).toHaveTextContent('Enter tournament');
  expect(container.querySelector('a[href="/tribes/tournaments/4/rosters"]')).toHaveTextContent('Choose a country');
  expect(
    container.querySelector('section[aria-label="Upcoming tournaments"]')!.querySelectorAll('article'),
  ).toHaveLength(2);
  expect(container.querySelector('section[aria-label="Active tournaments"]')).toHaveTextContent('Open to new citizens');
  expect(getTribesState).not.toHaveBeenCalled();
  await act(async () => (container.querySelector('a[href="/tribes/tournaments/2/home"]') as HTMLAnchorElement).click());
  expect(getTribesState).toHaveBeenLastCalledWith(2, expect.any(AbortSignal));
});

test('each card says how long is left, lines its two dates up and keeps the time left current', async () => {
  jest.setSystemTime(new Date('2026-11-30T09:30:00Z'));
  jest
    .mocked(getTribesTournaments)
    .mockResolvedValue([
      listing(1),
      {...listing(2, 'active'), starts_at: '2026-11-28T12:00:00Z', ends_at: '2026-12-05T12:00:00Z'},
      {...listing(3, 'finished'), starts_at: '2026-11-20T12:00:00Z', ends_at: '2026-11-27T12:00:00Z'},
    ]);
  await render();
  const cards = container.querySelectorAll('article');
  expect(cards[0]).toHaveTextContent('Starts in 1d 2h');
  expect(cards[1]).toHaveTextContent('Tournament ends in 5d 2h');
  expect(cards[2]).toHaveTextContent(/Ended .*27/);
  // Both dates are read as a day above a time, with the length of the tournament between them
  const times = cards[0].querySelectorAll('time');
  expect(Array.from(times, (entry) => entry.getAttribute('datetime'))).toEqual([
    '2026-12-01T12:00:00Z',
    '2026-12-04T12:00:00Z',
  ]);
  times.forEach((entry) => {
    expect(entry.querySelector('strong')).not.toBeEmptyDOMElement();
    expect(entry.querySelector('small')).not.toBeEmptyDOMElement();
  });
  expect(cards[0]).toHaveTextContent('3 days');
  expect(cards[1]).toHaveTextContent('7 days');
  await act(async () => jest.advanceTimersByTime(3600000));
  expect(container.querySelectorAll('article')[0]).toHaveTextContent('Starts in 1d 1h');
});

test('the list holds its place with card outlines while tournaments load', async () => {
  const waiting = deferred<TribesTournament[]>();
  jest.mocked(getTribesTournaments).mockReturnValueOnce(waiting.promise);
  await render();
  const loading = container.querySelector('[role="status"]')!;
  expect(loading).toHaveTextContent('Loading tournaments…');
  expect(loading.querySelectorAll('[aria-hidden]')).toHaveLength(3);
  expect(container).not.toHaveTextContent('No tournaments yet');
  await act(async () => waiting.resolve([listing(1)]));
  expect(container.querySelector('[role="status"]')).toBeNull();
  expect(container).toHaveTextContent('Cup 1');
});

test('anonymous visitors can create an account or sign in and return to the tournament list', async () => {
  mockUserId = null;
  await render();
  expect(container.querySelector('a[href="/create-account?next=%2Ftribes"]')).not.toBeNull();
  expect(container.querySelector('a[href="/sign-in?next=%2Ftribes"]')).not.toBeNull();
  expect(container).toHaveTextContent('No tournaments yet');
  expect(getTribesState).not.toHaveBeenCalled();
});

test.each([
  [null, '/tribes/home'],
  [7, '/tribes'],
] as const)('visitor %s can learn the rules from %s without any tournaments', async (userId, path) => {
  mockUserId = userId;
  await render(path);
  expect(container).toHaveTextContent('No tournaments yet');
  const link = container.querySelector<HTMLAnchorElement>('a[href="/tribes/guide"]')!;
  expect(link).toHaveTextContent('How to play');
  expect(container).not.toHaveTextContent(/one decisive battle|final battle/i);
  await act(async () => link.click());
  expect(container.querySelector('h1')).toHaveTextContent('How to play');
  expect(container.querySelector('#guide-intro')).toHaveTextContent(/Build a country\s*together\./);
  expect(container).toHaveTextContent('Choose when to strike.');
  expect(container).toHaveTextContent('Give everything a place.');
  expect(container).toHaveTextContent('Recipes');
  expect(container).toHaveTextContent('Lumber');
  expect(getTribesCatalog).toHaveBeenCalledTimes(1);
  expect(getTribesState).not.toHaveBeenCalled();
  expect(container.querySelector('a[href*="sign-in"]')).toBeNull();
  await act(async () => container.querySelector<HTMLAnchorElement>('a[href="/tribes"]')!.click());
  expect(container).toHaveTextContent('No tournaments yet');
});

test('a direct public guide link renders its rules immediately and aborts catalog loading when leaving', async () => {
  mockUserId = null;
  const waiting = deferred<TribesState['catalog']>();
  jest.mocked(getTribesCatalog).mockReturnValueOnce(waiting.promise);
  await render('/tribes/guide');
  expect(container.querySelector('#guide-intro')).toHaveTextContent(/Build a country\s*together\./);
  expect(container).toHaveTextContent('Loading the resource and recipe catalog');
  expect(getTribesTournaments).not.toHaveBeenCalled();
  expect(getTribesState).not.toHaveBeenCalled();
  const signal = jest.mocked(getTribesCatalog).mock.calls[0][0]!;
  await act(async () => navigate('/tribes'));
  expect(signal.aborted).toBe(true);
  await act(async () => waiting.resolve(catalog));
  expect(container).toHaveTextContent('No tournaments yet');
  expect(container.querySelector('table')).toBeNull();
});

test('signed-out visitors can read country rules even when the catalog is unavailable', async () => {
  mockUserId = null;
  jest.mocked(getTribesCatalog).mockRejectedValueOnce(new Error('offline'));
  await render('/tribes/guide');
  for (const rule of [
    'Nobody sees the running totals',
    'no limit on citizens',
    'Houses, the school or university and all six town buildings are permanent',
    'Reserved ingredients and sell listings still occupy their original storage',
    'unused personal reservations are lost',
    'shared computer-game win rewards',
  ]) {
    expect(container).toHaveTextContent(rule);
  }
  expect(container.querySelector('a[href*="sign-in"]')).toBeNull();
  expect(getTribesState).not.toHaveBeenCalled();
  expect(getTribesTournaments).not.toHaveBeenCalled();
});

test('catalog errors keep all rules available and can be retried independently of a game', async () => {
  jest.mocked(getTribesCatalog).mockRejectedValueOnce(new Error('offline'));
  await render('/tribes/guide');
  expect(container).toHaveTextContent('Make things. Keep everyone fed.');
  expect(container).toHaveTextContent('The resource and recipe catalog could not be loaded');
  const retry = Array.from(container.querySelectorAll('button')).find(
    (button) => button.textContent?.trim() === 'Retry catalog',
  )!;
  await act(async () => retry.click());
  expect(container).toHaveTextContent('Recipes');
  expect(container).not.toHaveTextContent('could not be loaded');
  expect(getTribesState).not.toHaveBeenCalled();
  expect(getTribesTournaments).not.toHaveBeenCalled();
});

test('visitors can follow a recipe down to a resource and collapse branches without changing totals', async () => {
  mockUserId = null;
  jest.mocked(getTribesCatalog).mockResolvedValueOnce({
    ...catalog,
    land: {coal_deposit: {resource: 'coal', price: 100}},
    recipes: {
      steel: {inputs: {iron_ingot: 2, coal: 1}, seconds: 1200, facility: 'smelter'},
      iron_ingot: {inputs: {iron_ore: 2, coal: 1}, seconds: 180, facility: 'furnace'},
    },
  });
  await render('/tribes/guide');
  await act(async () => container.querySelector<HTMLElement>('#guide-reference summary')!.click());
  const link = (section: string, item: string) =>
    container.querySelector<HTMLAnchorElement>(`[aria-label="${section}"] a[href="/tribes/guide?item=${item}"]`)!;
  const steel = link('Recipe reference', 'steel');
  expect(steel).toHaveAccessibleName('Steel');
  await act(async () => steel.click());

  const tree = container.querySelector('[aria-label="Crafting tree"]')!;
  const toggle = tree.querySelector<HTMLButtonElement>('button[aria-label="Ingredients for Iron ingot"]')!;
  const nested = tree.querySelector('ul ul a[href="/tribes/guide?item=iron_ore"]');
  const coal = link('Raw resource totals', 'coal');
  expect(nested).toHaveAccessibleName('Iron ore × 4');
  expect(coal).toHaveAccessibleName('Coal × 3');
  await act(async () => toggle.click());
  expect(toggle).toHaveAttribute('aria-expanded', 'false');
  expect(nested).not.toBeVisible();
  expect(coal).toHaveAccessibleName('Coal × 3');

  await act(async () => coal.click());
  expect(container).toHaveTextContent('Coal deposit');
  expect(link('Used in', 'steel')).toHaveAccessibleName('Steel');
  await act(async () => container.querySelector<HTMLAnchorElement>('a[href="/tribes/guide#guide-items"]')!.click());
  expect(container.querySelector('#guide-items')).toHaveFocus();
  expect(getTribesCatalog).toHaveBeenCalledTimes(1);
  expect(getTribesState).not.toHaveBeenCalled();
});

test('a direct item link uses the tournament’s school costs and keeps ingredient links in that tournament', async () => {
  const state = testState();
  state.catalog.recipes.school = state.catalog.recipes.house;
  state.catalog.balance = {school_costs: {'1': {timber: 37}}};
  jest.mocked(getTribesState).mockResolvedValueOnce(state);
  await render('/tribes/tournaments/1/guide?item=school');
  const tree = container.querySelector('[aria-label="Crafting tree"]')!;
  expect(tree.querySelector('a[href="/tribes/tournaments/1/guide?item=timber"]')).toHaveAccessibleName('Timber × 37');
  expect(tree).not.toHaveTextContent('Stone');
  expect(getTribesCatalog).not.toHaveBeenCalled();
});

test('the in-game guide retains its explicit tournament scope', async () => {
  await render('/tribes/tournaments/25/guide');
  expect(container).toHaveTextContent('Make things. Keep everyone fed.');
  expect(getTribesState).toHaveBeenLastCalledWith(25, expect.any(AbortSignal));
  expect(getTribesCatalog).not.toHaveBeenCalled();
});

test('covers load lazily and missing or failed artwork leaves readable tournament cards', async () => {
  jest
    .mocked(getTribesTournaments)
    .mockResolvedValue([
      {...listing(1), cover_image: 'https://media.example/cup.png'},
      {...listing(2), cover_image: null},
      listing(3),
    ]);
  await render();
  const cards = container.querySelectorAll('article');
  const cover = cards[0].querySelector('img')!;
  expect(cover).toHaveAttribute('src', 'https://media.example/cup.png');
  expect(cover).toHaveAttribute('loading', 'lazy');
  expect(cover).toHaveAttribute('alt', '');
  expect(cover).toHaveStyle({opacity: '0'});
  await act(async () => cover.dispatchEvent(new Event('load')));
  expect(cover).toHaveStyle({opacity: '1'});
  await act(async () => cover.dispatchEvent(new Event('error')));
  expect(cards[0].querySelector('img')).toBeNull();
  expect(cards[0]).toHaveTextContent('Cup 1');
  expect(cards[0]).toHaveTextContent('12 players');
  expect(cards[0].querySelector('a')).toHaveAttribute('href', '/tribes/tournaments/1/home');
  expect(cards[1].querySelector('img')).toBeNull();
  expect(cards[2].querySelector('img')).toBeNull();
  expect(cards[1]).toHaveTextContent('Tribes');
  expect(cards[2]).toHaveTextContent('Cup 3');
});

test('a replacement cover resets a failed image when tournament metadata is refreshed', async () => {
  jest
    .mocked(getTribesTournaments)
    .mockResolvedValueOnce([{...listing(1), cover_image: 'https://media.example/old.png'}]);
  await render();
  await act(async () => container.querySelector('article img')!.dispatchEvent(new Event('error')));
  jest
    .mocked(getTribesTournaments)
    .mockResolvedValueOnce([{...listing(1), cover_image: 'https://media.example/new.png'}]);
  await act(async () => jest.advanceTimersByTime(15000));
  expect(container.querySelector('article img')).toHaveAttribute('src', 'https://media.example/new.png');
  expect(container.querySelector('article img')).toHaveStyle({opacity: '0'});
});

test('switching explicit tournament URLs cancels the old read and never requests an implicit game', async () => {
  await render('/tribes/tournaments/12/world');
  const firstSignal = jest.mocked(getTribesState).mock.calls[0][1]!;
  await act(async () => navigate('/tribes/tournaments/25/pack'));
  expect(firstSignal.aborted).toBe(true);
  expect(getTribesState).toHaveBeenLastCalledWith(25, expect.any(AbortSignal));
  await act(async () => navigate('/tribes/tournaments/0/home'));
  expect(container).toHaveTextContent('No tournaments yet');
  expect(getTribesState).toHaveBeenCalledTimes(2);
});

test('account switching clears participation markers and ignores a delayed previous account list', async () => {
  jest.mocked(getTribesTournaments).mockResolvedValueOnce([{...listing(1), is_participant: true}]);
  await render();
  const old = deferred<TribesTournament[]>();
  jest.mocked(getTribesTournaments).mockReturnValueOnce(old.promise);
  await act(async () => jest.advanceTimersByTime(15000));
  mockUserId = 8;
  jest.mocked(getTribesTournaments).mockResolvedValueOnce([listing(2)]);
  await render();
  expect(container).not.toHaveTextContent('You are enrolled');
  await act(async () => old.resolve([{...listing(99), is_participant: true}]));
  expect(container).toHaveTextContent('Cup 2');
  expect(container).not.toHaveTextContent('Cup 99');
});

test('pagination preserves all tournaments and resets safely after an account change', async () => {
  const head = Array.from({length: 100}, (_, index) => listing(200 - index));
  jest.mocked(getTribesTournaments).mockResolvedValueOnce(head).mockResolvedValueOnce(head);
  await render();
  const older = deferred<TribesTournament[]>();
  jest.mocked(getTribesTournaments).mockReturnValueOnce(older.promise);
  const more = Array.from(container.querySelectorAll('button')).find(
    (button) => button.textContent === 'Load more tournaments',
  )!;
  await act(async () => more.click());
  expect(getTribesTournaments).toHaveBeenLastCalledWith(expect.any(AbortSignal), 101);
  mockUserId = 9;
  jest.mocked(getTribesTournaments).mockResolvedValueOnce([]);
  await render();
  await act(async () => older.resolve([{...listing(100), is_participant: true}]));
  expect(container).toHaveTextContent('No tournaments yet');
  expect(container).not.toHaveTextContent('Cup 100');
});

test('polling removes deleted tournaments instead of keeping stale capacity or membership', async () => {
  jest
    .mocked(getTribesTournaments)
    .mockResolvedValueOnce([listing(1), listing(2)])
    .mockResolvedValueOnce([listing(2)]);
  await render();
  await act(async () => jest.advanceTimersByTime(15000));
  expect(container).toHaveTextContent('Cup 2');
  expect(container).not.toHaveTextContent('Cup 1');
});

const figures = {built: 0, crafted: 0, defense: 0, firepower: 0, gathered: 0, settled: 0, traded: 0};
const ranked = (rank: number, id: number, username: string, xp: number): TribesLeaderboardRow => ({
  ...figures,
  awards: 0,
  level: {level: rank === 1 ? 3 : 1, title: rank === 1 ? 'Homesteader' : 'Newcomer'},
  rank,
  tournaments: 1,
  user: {avatar: null, id, username},
  wins: 0,
  xp,
});

test('a signed-in player sees their level on the lobby, and the top players under the tournaments', async () => {
  const career = {
    level: {
      ceiling: 3000,
      floor: 1500,
      level: 3,
      next_title: {level: 4, title: 'Pioneer', xp: 3000},
      title: 'Homesteader',
      xp: 2100,
    },
    totals: {...figures, awards: 2, tournaments: 3, wins: 1, xp: 2100},
  } as TribesCareer;
  const board: TribesLeaderboard = {
    period: 'all',
    players: 9,
    results: [ranked(1, 5, 'dmitry', 2600), ranked(2, 8, 'maria', 2400)],
    sort: 'xp',
    you: ranked(4, 7, 'bucky', 2100),
  };
  jest.mocked(getTribesCareer).mockResolvedValue(career);
  jest.mocked(getTribesLeaderboard).mockResolvedValue(board);
  jest.mocked(getTribesTournaments).mockResolvedValue([listing(1)]);
  await render();
  const bar = container.querySelector('section[aria-label="Your career"]')!;
  expect(bar).toHaveTextContent('Homesteader');
  expect(bar).toHaveTextContent('2,100 XP in all');
  expect(bar).toHaveTextContent('900 XP to level 4');
  expect(bar).toHaveTextContent('Level 4 brings the title Pioneer');
  expect(bar.querySelector('[role="progressbar"]')).toHaveAttribute('aria-valuenow', '600');
  expect(bar).toHaveTextContent('Tournaments3');
  expect(bar).toHaveTextContent('Win1');
  expect(bar.querySelector('a[href="/tribes/career"]')).toHaveTextContent('Your career');
  expect(getTribesCareer).toHaveBeenCalledWith(undefined, expect.any(AbortSignal));
  expect(getTribesLeaderboard).toHaveBeenCalledWith({limit: 5, period: 'all', sort: 'xp'}, expect.any(AbortSignal));
  const top = container.querySelector('section[aria-label="Top players"]')!;
  const rows = top.querySelectorAll('li');
  expect(rows).toHaveLength(3);
  expect(rows[0]).toHaveTextContent('dmitry');
  expect(rows[0]).toHaveTextContent('2,600 XP');
  expect(rows[0].querySelector('a')).toHaveAttribute('href', '/tribes/career/5');
  // The reader stands below the players listed, so their own place closes the list
  expect(rows[2]).toHaveTextContent('4');
  expect(rows[2]).toHaveTextContent('You');
  expect(top.querySelector('a[href="/tribes/leaderboard"]')).toHaveTextContent('Full leaderboard');
});

test('a guest is told that tournaments add up, and no career is read for them', async () => {
  mockUserId = null;
  jest.mocked(getTribesLeaderboard).mockResolvedValue({period: 'all', players: 0, results: [], sort: 'xp', you: null});
  await render();
  expect(container.querySelector('section[aria-label="Careers"]')).toHaveTextContent('Every tournament counts');
  expect(container.querySelector('section[aria-label="Your career"]')).toBeNull();
  expect(getTribesCareer).not.toHaveBeenCalled();
  // Nobody has a career yet, so there are no top players to show
  expect(container.querySelector('section[aria-label="Top players"]')).toBeNull();
});

test('the career and leaderboard pages have addresses of their own', async () => {
  await render('/tribes/leaderboard');
  expect(container.querySelector('h1')).toHaveTextContent('Leaderboard');
  expect(getTribesTournaments).not.toHaveBeenCalled();
  await act(async () => navigate('/tribes/career/5'));
  expect(getTribesCareer).toHaveBeenLastCalledWith(5, expect.any(AbortSignal));
  await act(async () => navigate('/tribes/career'));
  expect(getTribesCareer).toHaveBeenLastCalledWith(undefined, expect.any(AbortSignal));
});
