import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, useLocation} from 'react-router-dom';

import {getTribesPlot} from 'api/tribes';
import {TribesBuilding, TribesJob, TribesPlotDetail, TribesSite, TribesState} from 'types/tribes';

import {forgetWorld} from './World/memory';
import {date} from './common';
import Tribes from './index';
import {testState} from './testState';
import {useTribes} from './useTribes';

jest.mock('react-redux', () => ({useSelector: () => ({id: 1})}));
jest.mock('selectors/state', () => ({getSelf: jest.fn()}));
jest.mock('store', () => ({store: {getState: () => ({authentication: {accessToken: null}})}}));
jest.mock('api/tribes', () => ({getTribesActivity: jest.fn(), getTribesMessages: jest.fn(), getTribesPlot: jest.fn()}));
jest.mock('./useTribes', () => ({useTribes: jest.fn(), errorMessage: () => 'Could not load plot.'}));
jest.mock('./art/HeroScene', () => () => null);
jest.mock('components/GameShare/ResultDialog', () => (props: unknown) => (
  <div data-share={JSON.stringify(props)} role="dialog" />
));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
// What the server said the last action did, when it said anything
const takeNotice = jest.fn<string | null, []>(() => null);
const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text)!;
const render = async (section = 'home') =>
  act(async () =>
    root.render(
      <MemoryRouter
        future={{v7_relativeSplatPath: true, v7_startTransition: true}}
        initialEntries={[`/tribes/tournaments/1/${section}`]}
      >
        <Tribes />
      </MemoryRouter>,
    ),
  );
const submit = async (text: string) =>
  act(async () =>
    button(text)
      .closest('form')!
      .dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})),
  );
const candidate = (value: string) =>
  container.querySelector(`[name="candidate_id"][value="${value}"]`) as HTMLInputElement;
const choose = async (value: string) => act(async () => candidate(value).click());
// Each published ballot as [voter, candidate]
const ballots = () =>
  Array.from(container.querySelectorAll('li'))
    .filter((entry) => entry.textContent?.includes('voted for'))
    .map((entry) => Array.from(entry.querySelectorAll('strong')).map((name) => name.textContent));
// A map frame, found by the start of its label. Maps are driven by the keyboard as well as the pointer.
const map = (name: string) => container.querySelector(`[role="application"][aria-label^="${name}"]`) as HTMLElement;
const press = async (element: HTMLElement, keys: string[]) =>
  keys.reduce(
    (previous, key) =>
      previous.then(() =>
        act(async () => {
          element.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key}));
        }),
      ),
    Promise.resolve(),
  );
// Focuses a map and opens what its keyboard cursor reaches after the given arrow keys
const pick = async (name: string, arrows: string[] = []) => {
  await act(async () => map(name).focus());
  await press(map(name), [...arrows, 'Enter']);
};
const repeat = (key: string, times: number) => Array.from({length: times}, () => key);
// The next element Tab reaches after the given one
const nextStop = (from: Element) => {
  const all = Array.from(container.querySelectorAll<HTMLElement>('*'));
  return all
    .slice(all.indexOf(from as HTMLElement) + 1)
    .find(
      (element) =>
        element.matches('a[href], button, input, select, textarea, [tabindex]') &&
        element.tabIndex >= 0 &&
        !(element as HTMLButtonElement).disabled &&
        !element.closest('[inert]'),
    );
};
const change = async (element: HTMLInputElement | HTMLSelectElement, value: string) =>
  act(async () => {
    const prototype = element instanceof HTMLInputElement ? HTMLInputElement.prototype : HTMLSelectElement.prototype;
    Object.getOwnPropertyDescriptor(prototype, 'value')!.set!.call(element, value);
    element.dispatchEvent(new Event('change', {bubbles: true}));
    element.dispatchEvent(new Event('input', {bubbles: true}));
  });
const field = (name: string) => container.querySelector(`[name="${name}"]`) as HTMLInputElement;
// An entry in the list of what stands on the open plot, found by the item's name
const entity = (name: string) =>
  Array.from(container.querySelectorAll('button[data-building-id]')).find((entry) =>
    entry.textContent?.startsWith(name),
  ) as HTMLButtonElement;
// The build menu's cards, each named for what it builds, its size, its time and its cost. A stone wall covers "1 tile".
const menuCards = () =>
  Array.from(
    container.querySelectorAll<HTMLButtonElement>('button[aria-label*=" tiles, "], button[aria-label*=" tile, "]'),
  );
// A card in the build menu, found by the name of what it builds
const menuCard = (name: string) =>
  menuCards().find((entry) => entry.getAttribute('aria-label')!.startsWith(`${name}:`))!;
// The line above the build cards that says once what holds them back
const menuNote = () =>
  menuCards()[0].closest('[role="group"]')!.parentElement!.querySelector<HTMLElement>('[role="status"]')!;
// What the build menu offers, in its order
const menu = () => menuCards().map((entry) => entry.getAttribute('aria-label')!.split(':')[0]);
// Enter with Shift held on the plot map, which builds and keeps the building in hand
const shiftEnter = async () =>
  act(async () => {
    map('Plot map').dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'Enter', shiftKey: true}));
  });
// The heading of that list, where the focus goes when a demolition takes away what had it
const onThisPlot = () =>
  Array.from(container.querySelectorAll('h3')).find((entry) => entry.textContent === 'On this plot');
// The building that is open under the plot map, in place of the build menu and that list
const openBuilding = (name: string) => container.querySelector<HTMLElement>(`[role="group"][aria-label="${name}"]`);
// The offer of a building's next level on its card, and the price in it
const upgradeOffer = () =>
  Array.from(container.querySelectorAll<HTMLElement>('section[aria-labelledby]')).find(
    (entry) => entry.querySelector('h4') && /^(Upgrade|Upgrading|Top level)/i.test(entry.textContent ?? ''),
  ) ?? null;
const upgradeCosts = () => container.querySelector<HTMLElement>('[aria-label="What the upgrade costs"]');
// A plot's detail as the server sends it: every tile of the plot's own ground, and what stands there
const plotDetail = (plotId: number, buildings: TribesBuilding[] = []): TribesPlotDetail => {
  const plot = state.plots.find((entry) => entry.id === plotId)!;
  return {
    plot,
    tile_size: 16,
    tiles: Array.from({length: 256}, (_, index) => ({
      x: index % 16,
      y: Math.floor(index / 16),
      terrain: plot.terrain === 'sea' ? 'water' : 'grass',
    })),
    buildings,
  };
};
// Answers each plot request with that plot's detail
const servePlots = (buildings: Record<number, TribesBuilding[]> = {}) =>
  jest.mocked(getTribesPlot).mockImplementation(async (_tournament, plotId) => plotDetail(plotId, buildings[plotId]));
// Keeps the next action on its way, as a slow server would, until the returned function settles it
const holdNextAction = () => {
  let settle: (done: boolean) => void = () => undefined;
  action.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        settle = resolve;
      }),
  );
  return async (done: boolean) => act(async () => settle(done));
};
const farm: TribesBuilding = {
  id: 11,
  item: 'farm',
  x: 4,
  y: 4,
  size: 2,
  level: 2,
  stored: 0,
  capacity: 100,
  rate: 10,
  status: 'ready',
};
// A house to stand beside the farm. Houses cannot be demolished.
const house: TribesBuilding = {...farm, capacity: 0, id: 12, item: 'house', level: 1, rate: 0, x: 8, y: 8};
// A country with none of its own buildings standing, and one of them as the snapshot lists it
const NO_SITES = {
  food_store: null,
  furnace: null,
  shipping_depot: null,
  treasury: null,
  warehouse: null,
  workshop: null,
};
const site = (id: number, placed: Partial<TribesSite> = {}): TribesSite => ({
  id,
  level: 1,
  plot_id: 1,
  status: 'ready',
  x: 0,
  y: 0,
  ...placed,
});
// The viewer's own work, running for 23½ more hours, so a 24-hour queue has no room for another hour
const fullQueue: TribesJob = {
  id: 9,
  user_id: 1,
  tribe_id: 1,
  kind: 'craft',
  item: 'bread',
  quantity: 1,
  completed: 0,
  plot_id: null,
  start_at: '2026-12-10T12:00:00Z',
  end_at: '2026-12-11T11:30:00Z',
  status: 'working',
  source: 'tribe',
  destination: 'tribe',
};

beforeEach(() => {
  jest.clearAllMocks();
  // Each test opens the maps for the first time
  forgetWorld();
  state = testState();
  action.mockResolvedValue(true);
  jest.mocked(useTribes).mockImplementation(() => ({
    act: action,
    busy: false,
    error: '',
    loading: false,
    now: Date.parse(state.server_time),
    pending: null,
    readFailed: false,
    refresh: jest.fn(),
    retry: jest.fn(),
    retrying: false,
    state,
    takeNotice,
    unconfirmed: false,
    uploadEmblem: jest.fn(),
    uploadMessageImage: jest.fn(),
    markMessagesRead: jest.fn(),
  }));
  jest.mocked(getTribesPlot).mockResolvedValue({
    plot: state.plots[0],
    tile_size: 16,
    tiles: Array.from({length: 256}, (_, index) => ({x: index % 16, y: Math.floor(index / 16), terrain: 'grass'})),
    buildings: [],
  });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('keeps tournament navigation and shows country food, houses and storage', async () => {
  state.tribes[0].food = 60;
  state.jobs = [fullQueue];
  await render();
  expect(container).toHaveTextContent('United States · All caught up');
  expect(container).toHaveTextContent('Every citizen can vote in an open election.');
  expect(container).toHaveTextContent('Lasts 10 days at 6 a day, past the end of the tournament.');
  expect(container).toHaveTextContent('Warehouse');
  expect(container).toHaveTextContent('20 of 100 used');
  expect(button('Countries')).toBeDefined();
  // The map has a section of its own, which the overview links to
  expect(container.querySelector('[aria-label="World map"]')).toBeNull();
  expect(button('Add a building')).toBeDefined();
});

test('links the work queue on the overview to the Work tab, where work is queued', async () => {
  await render();
  expect(container).toHaveTextContent('Nothing in your queueGather or craft on the Work tab');
  expect(button('Queue work')).toBeDefined();
  await act(async () => root.unmount());
  root = createRoot(container);
  await render('work');
  expect(container).toHaveTextContent('Nothing in your queueGather or craft below');
  expect(button('Queue work')).toBeUndefined();
});

test('opens Work and Inventory for legacy addresses, preserving query parameters', async () => {
  // The address the page ends up at, as the address bar shows it
  let address = '';
  const Address = () => {
    const location = useLocation();
    address = `${location.pathname}${location.search}`;
    return null;
  };
  const open = async (path: string) => {
    await act(async () => root.unmount());
    root = createRoot(container);
    await act(async () =>
      root.render(
        <MemoryRouter
          future={{v7_relativeSplatPath: true, v7_startTransition: true}}
          initialEntries={[`/tribes/tournaments/1/${path}`]}
        >
          <Tribes />
          <Address />
        </MemoryRouter>,
      ),
    );
  };
  const tab = () => container.querySelector('nav [aria-current="page"]')?.textContent;

  // A link to a form keeps the form it asked for
  await open('production?craft=bread');
  expect(address).toBe('/tribes/tournaments/1/work?craft=bread');
  expect(tab()).toBe('Work');
  expect(container.querySelector<HTMLInputElement>('input[name="item"][value="bread"]')).toBeChecked();

  await open('pack?item=timber');
  expect(address).toBe('/tribes/tournaments/1/inventory?item=timber');
  expect(tab()).toBe('Inventory');
  expect(container.querySelector('[data-side="pack"]')).not.toBeNull();

  await open('inventory');
  expect(address).toBe('/tribes/tournaments/1/inventory');
  expect(tab()).toBe('Inventory');
});

test('titles the overview with the country over the landscape, and opens every other section with one line', async () => {
  await render();
  // The country names the page. The game and the tournament are the small line above it.
  expect(container.querySelectorAll('h1')).toHaveLength(1);
  expect(container.querySelector('h1')).toHaveTextContent(/^United States$/);
  expect(container.querySelector('header')).toHaveTextContent('Tribes·Country Cup·Day 1 of 7United States');
  const timeline = container.querySelector('[aria-label="Tournament timeline"]');
  expect(timeline).toHaveTextContent(`Tournament ends${date(state.tournament.ends_at)}`);
  expect(timeline).toHaveTextContent('Final standings');
  expect(timeline).not.toHaveTextContent('The Great War');
  expect(container.querySelector('[role="timer"]')).toHaveAccessibleName(/^6 days, 12 hours/);
  await act(async () => root.unmount());
  root = createRoot(container);
  await render('work');
  expect(container.querySelectorAll('h1')).toHaveLength(1);
  expect(container.querySelector('h1')).toHaveTextContent(/^United States$/);
  expect(container.querySelector('header')).toHaveTextContent(
    'United StatesCountry Cup · Day 1 of 7Tournament ends in6d 12h 00mWallet1,000 TNBTreasury200 TNB',
  );
  expect(container.querySelector('header a[aria-label="All tournaments"]')).toHaveAttribute('href', '/tribes');
  expect(container.querySelector('[aria-label="Tournament timeline"]')).toBeNull();
  expect(button('How it works')).toBeUndefined();
});

test('titles the page with the tournament for a player without a country', async () => {
  state.viewer!.tribe_id = null;
  await render();
  expect(container.querySelector('h1')).toHaveTextContent(/^Country Cup$/);
  expect(container.querySelector('header')).toHaveTextContent('Tribes·Day 1 of 7Country Cup');
  await act(async () => root.unmount());
  root = createRoot(container);
  await render('market');
  expect(container.querySelector('header')).toHaveTextContent(
    'Country CupTribes · Day 1 of 7Tournament ends in6d 12h 00mCountries2Wallet1,000 TNB',
  );
  expect(container.querySelector('header')).not.toHaveTextContent('Treasury');
});

test('shows the tournament deadline in the lobby and the final standings under the landscape', async () => {
  state.tournament.status = 'upcoming';
  state.server_time = '2026-12-09T22:30:00Z';
  await render('rosters');
  expect(container.querySelector('[aria-label="Tournament timeline"]')).toHaveTextContent('Tournament ends');
  await act(async () => root.unmount());
  root = createRoot(container);
  await render('pack');
  expect(container.querySelector('header')).toHaveTextContent('Country Cup · Upcoming tournamentStarts in1h 30m 00s');
  await act(async () => root.unmount());
  root = createRoot(container);
  state.tournament.status = 'finished';
  state.server_time = '2026-12-17T00:00:01Z';
  await render();
  expect(container.querySelector('[aria-label="Tournament timeline"]')).not.toBeNull();
  await act(async () => root.unmount());
  root = createRoot(container);
  await render('market');
  expect(container.querySelector('header')).toHaveTextContent('Country Cup · Tournament completeTournament finished');
  expect(container.querySelector('header')).not.toHaveTextContent('Tournament ends in');
});

test('keeps the page header quiet until the tournament is known, without a name that is about to change', async () => {
  const game = jest.mocked(useTribes).getMockImplementation()!;
  jest.mocked(useTribes).mockImplementation((...args) => ({...game(...args), loading: true, state: null}));
  await render();
  expect(container.querySelector('h1')).toHaveTextContent(/^Tribes$/);
  expect(container.querySelector('h1 .sr-only')).not.toBeNull();
  await act(async () => root.unmount());
  root = createRoot(container);
  await render('work');
  expect(container.querySelector('h1 .sr-only')).not.toBeNull();
  expect(container.querySelector('[role="timer"]')).toBeNull();
  await act(async () => root.unmount());
  root = createRoot(container);
  // A tournament that could not be read still gets a title
  jest.mocked(useTribes).mockImplementation((...args) => ({...game(...args), loading: false, state: null}));
  await render('work');
  expect(container.querySelector('h1')).toHaveTextContent(/^Tribes$/);
  expect(container.querySelector('h1 .sr-only')).toBeNull();
  expect(container.querySelector('header')).toHaveTextContent('TribesMultiplayer strategy tournaments');
});

test('scrolling or resizing the section bar leaves the mounted game alone', async () => {
  await render('inventory');
  const tab = button('Inventory');
  const bar = tab.parentElement!;
  const indicator = bar.firstElementChild as HTMLElement;
  Object.defineProperties(bar, {clientWidth: {value: 350}, scrollWidth: {value: 900}});
  Object.defineProperties(tab, {offsetLeft: {value: 280}, offsetWidth: {value: 110}});
  const reads = jest.mocked(useTribes);
  reads.mockClear();
  await act(async () => {
    window.dispatchEvent(new Event('resize'));
  });
  expect(indicator.style.transform).toBe('translateX(280px)');
  expect(indicator.style.width).toBe('110px');
  await act(async () => {
    bar.scrollLeft = 100;
    bar.dispatchEvent(new Event('scroll'));
  });
  expect(reads).not.toHaveBeenCalled();
  await act(async () => button('Work').click());
  expect(button('Work')).toHaveAttribute('aria-current', 'page');
  expect(tab).not.toHaveAttribute('aria-current');
  expect(bar.querySelector('[aria-busy="true"]')).toBeNull();
  expect(container.querySelector('[aria-label="Resource to gather"]')).not.toBeNull();
});

test('holds the pinned navigation still when the section changes, and starts at the top when the header changes height', async () => {
  const scrolled: Element[] = [];
  const {scrollIntoView} = HTMLElement.prototype;
  HTMLElement.prototype.scrollIntoView = function scroll(this: HTMLElement) {
    scrolled.push(this);
  };
  // Where the navigation sits against the header above it: 0 is its place in the page, more is pinned to the top
  let lift = 0;
  const rectangle = jest.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function measure(
    this: Element,
  ) {
    const top = this.tagName === 'NAV' ? lift : 0;
    return {bottom: top, height: 0, left: 0, right: 0, toJSON: () => ({}), top, width: 0, x: 0, y: top};
  });
  try {
    await render('work');
    const page = container.firstElementChild!;
    const section = () => container.querySelector('nav')!.parentElement!.lastElementChild!.previousElementSibling!;
    expect(scrolled).toEqual([]);

    // With the header in view and the same kind of header on both sections, nothing moves
    await act(async () => button('Inventory').click());
    expect(scrolled).toEqual([]);

    // Pinned: the next section starts right below the navigation, on the overview too
    lift = 300;
    await act(async () => button('Marketplace').click());
    expect(scrolled).toEqual([section()]);
    await act(async () => button('Overview').click());
    expect(scrolled).toEqual([section(), section()]);

    // In view, from the tall header to the short one and back: the page starts at its top
    lift = 0;
    await act(async () => button('Work').click());
    expect(scrolled.slice(2)).toEqual([page]);
    await act(async () => button('Overview').click());
    expect(scrolled.slice(2)).toEqual([page, page]);
  } finally {
    rectangle.mockRestore();
    HTMLElement.prototype.scrollIntoView = scrollIntoView;
  }
});

test('allows voting before kickoff, keeps ballots secret and blocks removals while voting is open', async () => {
  state.tournament.status = 'upcoming';
  state.tournament.starts_at = '2026-12-11T00:00:00Z';
  state.tribes[0].elections = [
    {id: 1, closed: false, opens_at: '2026-12-09T00:00:00Z', closes_at: '2026-12-11T00:00:00Z', my_vote: 1},
  ];
  await render();
  expect(container).toHaveTextContent('Who should lead United States?');
  expect(container).toHaveTextContent('Voting closes at kickoff');
  expect(container).toHaveTextContent('Secret until voting closes.');
  expect(container).toHaveTextContent('Your vote for maya is recorded.');
  expect(container).not.toHaveTextContent('Who voted for whom');
  expect(candidate('1').checked).toBe(true);
  expect(button('Remove')).toBeDisabled();
  expect(container).toHaveTextContent('Removals are paused while voting is open.');
  await choose('2');
  expect(container).toHaveTextContent('Change your vote from maya to alex?');
  await act(async () => button('Keep maya').click());
  expect(candidate('1').checked).toBe(true);
  expect(container).toHaveTextContent('Your vote for maya is recorded.');
  await choose('2');
  await submit('Change vote to alex');
  expect(action).toHaveBeenCalledWith('vote', {candidate_id: 2});
});

test('casts a first vote, then shows it as recorded', async () => {
  state.tribes[0].elections = [
    {id: 1, closed: false, opens_at: '2026-12-10T00:00:00Z', closes_at: '2026-12-11T00:00:00Z', my_vote: null},
  ];
  action.mockImplementation(async (_name: string, data: {candidate_id: number}) => {
    state.tribes[0].elections[0].my_vote = data.candidate_id;
    return true;
  });
  await render('rosters');
  expect(container).toHaveTextContent('You have not voted yet.');
  expect(button('Cast vote')).toBeDisabled();
  await choose('2');
  expect(container).toHaveTextContent('Ready to vote for alex.');
  await submit('Cast vote for alex');
  expect(action).toHaveBeenCalledWith('vote', {candidate_id: 2});
  expect(container).toHaveTextContent('Your vote for alex is recorded.');
  expect(candidate('2').checked).toBe(true);
});

test('keeps an unsaved choice and says the vote did not go through', async () => {
  state.tribes[0].elections = [
    {id: 1, closed: false, opens_at: '2026-12-10T00:00:00Z', closes_at: '2026-12-11T00:00:00Z', my_vote: 1},
  ];
  action.mockResolvedValue(false);
  await render('rosters');
  await choose('2');
  await submit('Change vote to alex');
  expect(container).toHaveTextContent('Your vote for alex was not saved.');
  expect(container).toHaveTextContent('Your recorded vote is still for maya. Try again.');
  expect(candidate('2').checked).toBe(true);
  expect(button('Change vote to alex')).not.toBeDisabled();
});

test('warns about a vote for a citizen who left and stops voting while the ballots are counted', async () => {
  state.tribes[0].elections = [
    {id: 1, closed: false, opens_at: '2026-12-10T00:00:00Z', closes_at: '2026-12-11T00:00:00Z', my_vote: 99},
  ];
  await render('rosters');
  expect(container).toHaveTextContent('You voted for Player 99, who is not currently a citizen of United States.');
  expect(container).toHaveTextContent('They must be a citizen when voting closes for your vote to count.');
  expect(container.querySelector('[name="candidate_id"]:checked')).toBeNull();
  state.tribes[0].elections[0].closes_at = state.server_time;
  await render('rosters');
  expect(container).toHaveTextContent('Counting the votes');
  expect(container).toHaveTextContent('Voting has closed.');
  expect(container).toHaveTextContent('Your vote for Player 99 will not count, because they left United States.');
  expect(container).not.toHaveTextContent('was recorded');
  expect(container.querySelector('[name="candidate_id"]')).toBeNull();
  expect(button('Remove')).not.toBeDisabled();
});

test('publishes the result and every counted ballot, naming citizens who have since left', async () => {
  state.viewer!.id = 2;
  state.tribes[0].elections = [
    {
      id: 1,
      closed: true,
      opens_at: '2026-12-09T00:00:00Z',
      closes_at: '2026-12-10T00:00:00Z',
      outcome: 'most_votes',
      tied: [1],
      usernames: {'1': 'maya', '2': 'alex', '7': 'jo'},
      votes: {'2': 1, '7': 1},
      winner_id: 1,
    },
  ];
  await render('rosters');
  expect(container).toHaveTextContent('Election results');
  expect(container).toHaveTextContent('maya won with 2 of 2 votes.');
  expect(ballots()).toEqual([
    ['alex', 'maya'],
    ['jo', 'maya'],
  ]);
  expect(container).not.toHaveTextContent('Player 7');
});

test.each(['upcoming', 'active'] as const)(
  'a new player can join any country and vote for free during an %s tournament',
  async (status) => {
    state.tournament.status = status;
    if (status === 'upcoming') state.tournament.starts_at = '2026-12-11T00:00:00Z';
    state.tournament.player_count = 200;
    state.viewer = {...state.viewer!, id: 99, is_participant: false, tribe_id: null, wallet_balance: 0};
    state.tribes.forEach((country) => {
      country.leader_id = null;
      country.shelter = 0;
      country.elections = [{id: 1, closed: false, opens_at: '2026-12-09T00:00:00Z', closes_at: '2026-12-11T00:00:00Z'}];
    });
    await render('rosters');
    expect(button('Join United States')).toBeEnabled();
    expect(button('Join India')).toBeEnabled();
    expect(container).not.toHaveTextContent('Fee to join');
    expect(container).toHaveTextContent(
      status === 'upcoming' ? 'Every country votes on this schedule.' : 'Voting open',
    );
    await act(async () => button('Join India').click());
    expect(action).toHaveBeenCalledWith('join_country', {tribe_id: 2});
    state.viewer = {...state.viewer, is_participant: true, tribe_id: 2, has_asset_access: status === 'upcoming'};
    state.tribes[1].members.push({id: 99, username: 'newcomer'});
    await render('rosters');
    await choose('3');
    await submit('Cast vote for sam');
    expect(action).toHaveBeenCalledWith('vote', {candidate_id: 3});
  },
);
test('a citizen confirms the consequences of switching and a leader cannot switch', async () => {
  await render('rosters');
  expect(button('Move to India')).toBeUndefined();
  state.tribes[0].leader_id = 2;
  await render('rosters');
  await act(async () => button('Move to India').click());
  expect(container).toHaveTextContent('stops your unfinished work and withdraws your vote');
  expect(action).not.toHaveBeenCalled();
  await act(async () => button('Confirm move to India').click());
  expect(action).toHaveBeenCalledWith('join_country', {tribe_id: 2});
});
test('guests can sign in to join, and finished tournaments are closed to everyone', async () => {
  const viewer = state.viewer!;
  state.viewer = null;
  await render('rosters');
  expect(button('Join India')).toBeUndefined();
  expect(container).toHaveTextContent('Sign in to join');
  state.viewer = {...viewer, is_participant: false, tribe_id: null};
  state.tournament.status = 'finished';
  await render('rosters');
  expect(button('Join India')).toBeUndefined();
  expect(container).not.toHaveTextContent('Sign in to join');
});

test('an extra election with no votes keeps the sitting leader', async () => {
  const country = state.tribes[0];
  const election = {id: 3, open_citizenship: true, opens_at: '2026-12-09T00:00:00Z'};
  country.elections = [{...election, closed: false, closes_at: '2026-12-11T00:00:00Z'}];
  await render('rosters');
  expect(container).toHaveTextContent('If nobody votes, the current leader stays in office.');
  country.elections = [
    {
      ...election,
      closed: true,
      closes_at: '2026-12-10T00:00:00Z',
      outcome: 'incumbent',
      tied: [],
      usernames: {1: 'maya'},
      votes: {},
      winner_id: 1,
    },
  ];
  await render('rosters');
  expect(container).toHaveTextContent('No ballots counted, so maya stayed on as leader.');
});

test('explains a tie in another country’s published results', async () => {
  state.tribes[1].members.push({id: 4, username: 'riya'});
  state.tribes[1].leader_id = 4;
  state.tribes[1].elections = [
    {
      id: 1,
      closed: true,
      opens_at: '2026-12-09T00:00:00Z',
      closes_at: '2026-12-10T00:00:00Z',
      outcome: 'tie',
      tied: [3, 4],
      usernames: {'3': 'sam', '4': 'riya'},
      votes: {'3': 4, '4': 3},
      winner_id: 4,
    },
  ];
  await render('rosters');
  expect(container).toHaveTextContent('riya and sam tied with 1 vote each. riya won the random draw.');
  expect(container.querySelector('[aria-label="Flag of India"]')).not.toBeNull();
});

test('reminds citizens on the overview while their country votes, without naming their choice', async () => {
  state.tribes[0].elections = [
    {
      id: 1,
      closed: true,
      opens_at: '2026-12-08T00:00:00Z',
      closes_at: '2026-12-09T00:00:00Z',
      outcome: 'no_votes',
      tied: [1, 2],
      usernames: {'1': 'maya', '2': 'alex'},
      votes: {},
      winner_id: 1,
    },
    {id: 2, closed: false, opens_at: '2026-12-10T00:00:00Z', closes_at: '2026-12-11T00:00:00Z', my_vote: 2},
  ];
  await render();
  // The banner around the reminder's headline
  const callout = Array.from(container.querySelectorAll('strong')).find(
    (entry) => entry.textContent === 'Your vote is in.',
  )!.parentElement!.parentElement!;
  expect(callout).toHaveTextContent('You can change it until voting closes');
  expect(callout).not.toHaveTextContent('alex');
  await act(async () => button('Review ballot').click());
  expect(container).toHaveTextContent('Election 2 of 2');
  expect(container).toHaveTextContent('Your vote for alex is recorded.');
  expect(container).toHaveTextContent('Last result · Election 1');
});

describe('a citizen whose vote is needed', () => {
  const open = {
    id: 1,
    closed: false as const,
    opens_at: '2026-12-10T00:00:00Z',
    closes_at: '2026-12-11T00:00:00Z',
    my_vote: null as number | null,
  };
  const ballot = () => container.querySelector('#election')!;
  // The viewer's own country card, found by the line above its name
  const profile = () =>
    Array.from(container.querySelectorAll('section')).find(
      (entry) => entry.querySelector('h2')?.previousElementSibling?.textContent === 'Your country',
    )!;
  // The ballot and the country card, in the order the page shows them
  const order = () =>
    Array.from(container.querySelectorAll('section'))
      .filter((entry) => entry === ballot() || entry === profile())
      .map((entry) => (entry === ballot() ? 'ballot' : 'country'));
  const tab = (text: string) =>
    Array.from(container.querySelectorAll('nav button')).find((entry) => entry.textContent?.startsWith(text))!;

  it('is asked from the masthead, the Countries tab and the overview, and is taken to the ballot', async () => {
    state.tribes[0].elections = [open];
    await render();
    const count = tab('Countries').querySelector('[role="status"]')!;
    expect(count).toHaveTextContent('1');
    expect(count).toHaveAttribute('aria-label', 'your vote in the election is needed');
    expect(tab('Overview').querySelector('[role="status"]')).toBeNull();
    expect(container).toHaveTextContent('United States is electing its leader.');
    expect(container).toHaveTextContent('12h 0m left');
    expect(button('Vote now')).toBeEnabled();
    expect(container.querySelector('#election')).toBeNull();
    await act(async () => button('Vote for your leader').click());
    expect(ballot().querySelector('h2')).toHaveTextContent('Who should lead United States?');
    expect(ballot()).toHaveTextContent('Your vote is needed');
  });

  it('finds the ballot above the country card while voting is open, and beside the citizens once it closes', async () => {
    state.tribes[0].elections = [open];
    await render('rosters');
    expect(order()).toEqual(['ballot', 'country']);
    state.tribes[0].elections = [
      {
        ...open,
        closed: true,
        outcome: 'most_votes',
        tied: [1],
        usernames: {'1': 'maya', '2': 'alex'},
        votes: {'2': 1},
        winner_id: 1,
      },
    ];
    await render('rosters');
    expect(ballot().querySelector('h2')).toHaveTextContent('Election results');
    expect(order()).toEqual(['country', 'ballot']);
  });

  it('is brought to the ballot on the same page while countries form', async () => {
    const {scrollIntoView} = HTMLElement.prototype;
    const scrolled: Element[] = [];
    HTMLElement.prototype.scrollIntoView = function scroll(this: Element) {
      scrolled.push(this);
    };
    try {
      state.tournament.status = 'upcoming';
      state.tournament.starts_at = '2026-12-11T00:00:00Z';
      state.tribes[0].elections = [open];
      await render();
      const count = tab('Overview').querySelector('[role="status"]')!;
      expect(count).toHaveAttribute('aria-label', 'your vote in the election is needed');
      scrolled.length = 0;
      await act(async () => button('Vote for your leader').click());
      expect(scrolled).toEqual([ballot()]);
    } finally {
      HTMLElement.prototype.scrollIntoView = scrollIntoView;
    }
  });

  it('is counted with the requests that wait on the same tab', async () => {
    state.tribes[0].elections = [open];
    state.applications = [{id: 5, kind: 'invitation', status: 'pending', tribe_id: 2, user_id: 1, username: 'maya'}];
    await render('work');
    const count = tab('Countries').querySelector('[role="status"]')!;
    expect(count).toHaveTextContent('2');
    expect(count).toHaveAttribute(
      'aria-label',
      '1 invitation waiting for your answer, your vote in the election is needed',
    );
  });

  it('is asked again when the citizen they voted for has left', async () => {
    state.tribes[0].elections = [{...open, my_vote: 99}];
    await render();
    expect(button('Vote for your leader')).toBeEnabled();
    expect(container).toHaveTextContent('United States is electing its leader.');
  });

  it.each([
    ['their vote is in', {my_vote: 2}, 1],
    ['the votes are being counted', {closes_at: '2026-12-10T12:00:00Z'}, 1],
    ['voting has not opened', {opens_at: '2026-12-10T18:00:00Z'}, 1],
    ['they have no country', {}, 99],
  ])('is not asked when %s', async (_reason, election, viewer) => {
    state.tribes[0].elections = [{...open, ...election}];
    if (viewer !== 1) state.viewer = {...state.viewer!, id: viewer, tribe_id: null};
    await render();
    expect(button('Vote for your leader')).toBeUndefined();
    expect(tab('Countries').querySelector('[role="status"]')).toBeNull();
    expect(container).not.toHaveTextContent('is electing its leader.');
  });
});

describe('a country voting on its leader', () => {
  const vote = {
    against: 0,
    candidate_id: 2,
    closed_at: null,
    closes_at: '2026-12-11T00:00:00Z',
    id: 9,
    in_favor: 1,
    leader_id: 1,
    members: 2,
    my_vote: null as 'against' | 'for' | null,
    needed: 2,
    opened_at: '2026-12-10T00:00:00Z',
    proposer_id: 2,
    status: 'open' as const,
    usernames: {'1': 'maya', '2': 'alex'},
  };
  const leaderVote = () => container.querySelector('#replace-leader')!;
  const tab = (text: string) =>
    Array.from(container.querySelectorAll('nav button')).find((entry) => entry.textContent?.startsWith(text))!;

  it('asks the citizen from the masthead, the Countries tab and the overview, and takes them to the vote', async () => {
    state.tribes[0].overthrows = [vote];
    await render();
    const count = tab('Countries').querySelector('[role="status"]')!;
    expect(count).toHaveTextContent('1');
    expect(count).toHaveAttribute('aria-label', 'your vote on replacing the leader is needed');
    expect(container).toHaveTextContent('United States is voting on its leader.');
    expect(container.querySelector('#replace-leader')).toBeNull();
    await act(async () => button('Vote on your leader').click());
    expect(leaderVote().querySelector('h2')).toHaveTextContent('Should alex replace you as leader?');
    await act(async () => button('Vote against').click());
    expect(action).toHaveBeenCalledWith('vote_overthrow', {choice: 'against', overthrow_id: 9});
  });

  it('leads the country page with the vote and pauses removals while it is open', async () => {
    state.tribes[0].overthrows = [vote];
    await render('rosters');
    const sections = Array.from(container.querySelectorAll('section'));
    const profile = sections.find(
      (entry) => entry.querySelector('h2')?.previousElementSibling?.textContent === 'Your country',
    )!;
    expect(sections.indexOf(leaderVote() as HTMLElement)).toBeLessThan(sections.indexOf(profile));
    expect(button('Remove')).toBeDisabled();
    expect(container).toHaveTextContent('Removals are paused while the citizens vote on the leader.');
  });

  it('stops asking once the citizen has voted', async () => {
    state.tribes[0].overthrows = [{...vote, my_vote: 'against'}];
    await render();
    expect(button('Vote on your leader')).toBeUndefined();
    expect(tab('Countries').querySelector('[role="status"]')).toBeNull();
    expect(container).toHaveTextContent('You voted against.');
  });

  it('offers the vote on the country page between votes', async () => {
    state.tribes[0].overthrows = [];
    await render('rosters');
    expect(leaderVote().querySelector('h2')).toHaveTextContent('Hand over the leadership');
    expect(button('Remove')).toBeEnabled();
    await act(async () => button('Call a vote').click());
    await choose('2');
    await submit('Call the vote');
    expect(action).toHaveBeenCalledWith('start_overthrow', {candidate_id: 2});
  });
});

test('shows a citizen the Military page without the leader’s orders', async () => {
  // India holds land within a catapult's reach of the capital, and the country's catapult has no target yet
  state.viewer!.id = 2;
  state.plots.push({id: 5, x: 2, y: 0, terrain: 'land', tribe_id: 2, country_code: 'IN', price: 0, buildings: []});
  state.units = [
    {
      id: 5,
      tribe_id: 1,
      controller_id: 1,
      item: 'catapult',
      quantity: 1,
      plot_id: 1,
      x: 4,
      y: 4,
      size: 3,
    },
  ];
  await render('military');
  // A citizen sees what is missing and who can settle it, with nothing to aim, move or sell
  expect(container).toHaveTextContent('Only the leader, maya, launches attacks, moves and sells weapons.');
  expect(container).toHaveTextContent('Citizens with shared access can build, repair and re-arm.');
  expect(button('Aim at India')).toBeUndefined();
  expect(button('Move')).toBeUndefined();
  expect(action).not.toHaveBeenCalled();
});

test('shows a refused action for a moment and in its own section, without a Refresh that could not help', async () => {
  jest.useFakeTimers();
  try {
    const game = jest.mocked(useTribes).getMockImplementation()!;
    jest.mocked(useTribes).mockImplementation((...args) => ({
      ...game(...args),
      error: 'Not enough lumber in your pack.',
    }));
    await render('military');
    const notices = () => container.querySelector('[aria-label="Notifications"]')!;
    expect(notices()).toHaveTextContent('Not enough lumber in your pack.');
    expect(button('Refresh')).toBeUndefined();
    // It does not follow the player into another section
    await act(async () => button('Work').click());
    expect(notices()).not.toHaveTextContent('Not enough lumber');
    // The same refusal is shown again when it happens again, and goes away by itself
    jest.mocked(useTribes).mockImplementation(game);
    await render('work');
    jest.mocked(useTribes).mockImplementation((...args) => ({
      ...game(...args),
      error: 'Not enough lumber in your pack.',
    }));
    await render('work');
    expect(notices()).toHaveTextContent('Not enough lumber in your pack.');
    await act(async () => {
      jest.advanceTimersByTime(8000);
    });
    expect(notices()).not.toHaveTextContent('Not enough lumber');
  } finally {
    jest.useRealTimers();
  }
});

test('keeps a failed read on screen with a Refresh until the game can be read again', async () => {
  jest.useFakeTimers();
  try {
    const game = jest.mocked(useTribes).getMockImplementation()!;
    const refresh = jest.fn();
    jest.mocked(useTribes).mockImplementation((...args) => ({
      ...game(...args),
      error: 'The connection was interrupted. Check your connection and try again.',
      readFailed: true,
      refresh,
    }));
    await render('military');
    const notices = () => container.querySelector('[aria-label="Notifications"]')!;
    await act(async () => button('Work').click());
    await act(async () => {
      jest.advanceTimersByTime(8000);
    });
    expect(notices()).toHaveTextContent('The connection was interrupted.');
    await act(async () => button('Refresh').click());
    expect(refresh).toHaveBeenCalledTimes(1);
  } finally {
    jest.useRealTimers();
  }
});

test('opens a plot from the world map and builds what is picked from the menu where the keyboard cursor stands', async () => {
  state.plots.push({id: 3, x: 0, y: 1, terrain: 'land', tribe_id: 1, country_code: 'US', price: 0, buildings: []});
  state.tribes[0].inventory = {timber: 20, stone: 20, bread: 8};
  servePlots();
  await render('world');
  // The capital is open from the start
  expect(getTribesPlot).toHaveBeenCalledTimes(1);
  expect(getTribesPlot).toHaveBeenCalledWith(1, 1, expect.any(AbortSignal));
  await act(async () => map('World map').focus());
  // The keyboard cursor starts on the open plot, and the plot below it is opened from the world map
  expect(container).toHaveTextContent('Capital (1, 1): United States, your country');
  await press(map('World map'), ['ArrowDown', 'Enter']);
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 3, expect.any(AbortSignal));
  expect(container).toHaveTextContent('Plot 1, 2');
  // The menu holds everything that stands on a tile: buildings, defenses and weapons
  expect(menu()).toEqual(['House', 'Farm', 'Stone wall', 'Catapult']);
  // A card picked with the keyboard hands the house to the plot map, whose cursor starts in the middle of the plot
  await act(async () => menuCard('House').click());
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'true');
  expect(map('Plot map: choose where the house stands')).toHaveFocus();
  expect(container).toHaveTextContent('Tile 9, 9: Grass. House from tile 9, 9: fits here');
  expect(container).toHaveTextContent('Enter builds here. Hold Shift to place more.');
  // The arrow keys follow the plot's rows and columns, and Enter builds where the footprint stands
  servePlots({3: [{...house, id: 21, status: 'constructing', x: 2, y: 3}]});
  await press(map('Plot map'), [...repeat('ArrowLeft', 6), ...repeat('ArrowUp', 5), 'Enter']);
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('queue_job', {
    kind: 'build',
    item: 'house',
    plot_id: 3,
    tile_x: 2,
    tile_y: 3,
    source: 'tribe',
  });
  // Nothing is left in hand. The build menu stays for the next building, and the new site joins the list.
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'false');
  expect(map('Plot map: choose')).toBeNull();
  expect(openBuilding('House')).toBeNull();
  expect(entity('House')).toHaveTextContent('Tile 3, 4 · Under construction');
});

test('shows only the building that is open under the plot map, and brings the build menu and the list back when it is closed', async () => {
  servePlots({1: [farm, house]});
  await render('world');
  expect(menu()).toEqual(['House', 'Farm', 'Stone wall', 'Catapult']);
  expect(onThisPlot()).toBeDefined();
  expect(openBuilding('Farm')).toBeNull();
  // An entry in the list opens its building. The list goes away with the entry that was pressed, so the focus moves
  // to the building.
  await act(async () => {
    entity('Farm').focus();
    entity('Farm').click();
  });
  expect(openBuilding('Farm')).toHaveFocus();
  expect(openBuilding('Farm')).toHaveTextContent('Tile 5, 5 · 2 × 2');
  expect(menuCards()).toHaveLength(0);
  expect(onThisPlot()).toBeUndefined();
  expect(entity('House')).toBeUndefined();
  expect(container).not.toHaveTextContent('Build on this plot');
  // Close puts the player back on the plot, on the entry of the building they were in
  await act(async () => button('Close').click());
  expect(openBuilding('Farm')).toBeNull();
  expect(menu()).toEqual(['House', 'Farm', 'Stone wall', 'Catapult']);
  expect(entity('Farm')).toHaveFocus();
  // A building picked on the plot map opens the same way. The map's cursor is still on the farm, four tiles up and
  // left of the house.
  await pick('Plot map', [...repeat('ArrowRight', 4), ...repeat('ArrowDown', 4)]);
  expect(openBuilding('House')).not.toBeNull();
  expect(menuCards()).toHaveLength(0);
  expect(onThisPlot()).toBeUndefined();
});

test('builds nothing over what stands there, and offers no demolition for a completed house', async () => {
  state.tribes[0].inventory = {timber: 20, stone: 20};
  const detail: TribesPlotDetail = {
    plot: state.plots[0],
    tile_size: 16,
    tiles: [{x: 0, y: 0, terrain: 'grass'}],
    buildings: [
      {id: 10, item: 'house', x: 0, y: 0, size: 2, level: 1, stored: 0, capacity: 0, rate: 0, status: 'ready'},
    ],
  };
  jest.mocked(getTribesPlot).mockResolvedValue(detail);
  // The capital, which holds the house, is open from the start
  await render('world');
  await pick('Plot map', [...repeat('ArrowLeft', 8), ...repeat('ArrowUp', 8)]);
  expect(container).toHaveTextContent('Tile 1, 1: Grass, House');
  expect(button('Demolish · no refund')).toBeUndefined();
  expect(container).toHaveTextContent('A permanent home. This house cannot be demolished.');
  // The open house has taken the build menu's place, and closing it brings the menu back
  expect(menuCards()).toHaveLength(0);
  await act(async () => button('Close').click());
  // A new house held over the old one is not built: the map says why, and Enter sends nothing
  await act(async () => menuCard('House').click());
  expect(container).toHaveTextContent('House from tile 1, 1: Part of this footprint is already built on.');
  await press(map('Plot map'), ['Enter']);
  expect(action).not.toHaveBeenCalled();
  // The house stays in hand for a spot where it fits
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'true');
  await press(map('Plot map'), ['ArrowRight', 'ArrowRight', 'Enter']);
  expect(action).toHaveBeenCalledWith('queue_job', expect.objectContaining({item: 'house', tile_x: 2, tile_y: 0}));
});

test('says when the open plot cannot be read, without moving the page, and Retry keeps the focus', async () => {
  const heading = () => Array.from(container.querySelectorAll('h2')).find((entry) => entry.textContent === 'Capital');
  const retry = async () =>
    act(async () => {
      button('Retry').focus();
      button('Retry').click();
    });
  // The first read fails, so there is no plot map yet
  jest.mocked(getTribesPlot).mockRejectedValueOnce(new Error('offline'));
  await render('world');
  expect(container.querySelector('[role="alert"]')).toHaveTextContent('Could not load plot.');
  expect(map('Plot map')).toBeNull();
  // Retry takes the error and its button away, and the focus moves to the plot's heading rather than to the page
  await retry();
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(heading()).toHaveFocus();
  expect(map('Plot map')).not.toBeNull();
  // A minute later the plot cannot be read again. The error stands over the plot map, which stays where it was, and Tab
  // reaches its Retry before the map.
  jest.mocked(getTribesPlot).mockRejectedValueOnce(new Error('offline'));
  state = {...state, server_time: '2026-12-10T12:01:00Z'};
  await render('world');
  const alert = container.querySelector('[role="alert"]')!;
  expect(alert).toHaveTextContent('Could not load plot.');
  expect(alert.parentElement).toBe(map('Plot map').closest('[aria-busy]')!.parentElement);
  expect(nextStop(heading()!)).toBe(button('Retry'));
  await retry();
  expect(container.querySelector('[role="alert"]')).toBeNull();
  expect(heading()).toHaveFocus();
});

test('opens no plot for a player without a country until one is chosen', async () => {
  state.viewer!.tribe_id = null;
  await render('world');
  expect(getTribesPlot).not.toHaveBeenCalled();
  expect(map('Plot map')).toBeNull();
});

test('keeps the open plot on the map, faded, until the next one arrives', async () => {
  state.plots.push({id: 3, x: 0, y: 1, terrain: 'land', tribe_id: 1, country_code: 'US', price: 0, buildings: []});
  servePlots();
  await render('world');
  const frame = map('Plot map');
  let arrive: (detail: TribesPlotDetail) => void = () => undefined;
  jest.mocked(getTribesPlot).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        arrive = resolve;
      }),
  );
  await pick('World map', ['ArrowDown']);
  // The plot map is not drawn again from nothing, and no panel beside it mixes the two plots
  expect(map('Plot map')).toBe(frame);
  expect(frame.closest('[aria-busy="true"]')).not.toBeNull();
  expect(container).toHaveTextContent('Opening South land…');
  expect(container).not.toHaveTextContent('Pick something, then choose its spot');
  await act(async () => arrive(plotDetail(3)));
  expect(map('Plot map')).toBe(frame);
  expect(frame.closest('[aria-busy="true"]')).toBeNull();
  expect(container).not.toHaveTextContent('Opening South land…');
  expect(container).toHaveTextContent('Pick something, then choose its spot');
});

test('reads the open plot again only when the snapshot shows a change there or a minute has passed', async () => {
  await render('world');
  expect(getTribesPlot).toHaveBeenCalledTimes(1);
  // The next snapshot, with nothing new on this plot
  state = {...state, server_time: '2026-12-10T12:00:15Z'};
  await render('world');
  expect(getTribesPlot).toHaveBeenCalledTimes(1);
  // Work started on this plot
  state = {
    ...state,
    jobs: [
      {
        id: 9,
        user_id: 1,
        tribe_id: 1,
        kind: 'build',
        item: 'farm',
        quantity: 1,
        completed: 0,
        plot_id: 1,
        start_at: '2026-12-10T12:00:00Z',
        end_at: '2026-12-10T13:00:00Z',
        status: 'working',
        source: 'tribe',
        destination: null,
      },
    ],
  };
  await render('world');
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
  // A minute on, goods have piled up in the plot's buildings
  state = {...state, server_time: '2026-12-10T12:01:00Z'};
  await render('world');
  expect(getTribesPlot).toHaveBeenCalledTimes(3);
});

test('says a linked plot is not on the map and never asks the server for it', async () => {
  await render('world?plot=99');
  expect(container).toHaveTextContent('The linked plot is not on this world’s map.');
  state = {...state, server_time: '2026-12-10T12:05:00Z'};
  await render('world?plot=99');
  expect(getTribesPlot).not.toHaveBeenCalled();
});

test('offers only what can stand on the plot’s ground, and puts what is in hand back on Escape or on another plot', async () => {
  state.catalog.buildings.dock = {resource: 'fish', size: 3};
  state.plots[1] = {...state.plots[1], tribe_id: 1, country_code: 'US'};
  state.tribes[0].inventory = {timber: 20, stone: 20};
  servePlots();
  await render('world');
  expect(menu()).toEqual(['House', 'Farm', 'Stone wall', 'Catapult']);
  await act(async () => menuCard('House').click());
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'true');
  // Escape puts the house back wherever the focus is
  await press(document.body, ['Escape']);
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'false');
  expect(map('Plot map: choose')).toBeNull();
  // So does picking its card again, and the button on the bar over the map
  await act(async () => menuCard('House').click());
  await act(async () => menuCard('House').click());
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'false');
  await act(async () => menuCard('House').click());
  await act(async () => (container.querySelector('[aria-label="Stop placing"]') as HTMLButtonElement).click());
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'false');
  // The sea plot beside the capital holds only a dock, and the house does not follow the player there or back
  await act(async () => menuCard('House').click());
  await pick('World map', ['ArrowRight']);
  expect(container).toHaveTextContent('Plot 2, 1');
  expect(menu()).toEqual(['Dock']);
  await pick('World map', ['ArrowLeft']);
  expect(menu()).toEqual(['House', 'Farm', 'Stone wall', 'Catapult']);
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'false');
});

test('keeps the building in hand while Shift is held, until the materials for another run out', async () => {
  state.tribes[0].inventory = {timber: 40, stone: 40};
  await render('world');
  await act(async () => menuCard('House').click());
  // Shift with Enter builds in the middle of the plot, where the keyboard cursor starts, and keeps the house in hand
  servePlots({1: [{...house, id: 21, status: 'constructing'}]});
  await shiftEnter();
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenLastCalledWith('queue_job', expect.objectContaining({item: 'house', tile_x: 8, tile_y: 8}));
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'true');
  // The new site stands under the footprint now, so Enter builds nothing there and the map says why
  expect(container).toHaveTextContent('Part of this footprint is already under construction.');
  await shiftEnter();
  expect(action).toHaveBeenCalledTimes(1);
  // Two tiles on, the footprint is clear of it
  await press(map('Plot map'), ['ArrowRight', 'ArrowRight']);
  await shiftEnter();
  expect(action).toHaveBeenCalledTimes(2);
  expect(action).toHaveBeenLastCalledWith('queue_job', expect.objectContaining({item: 'house', tile_x: 10, tile_y: 8}));
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'true');
  // That took the last of the timber and the stone, so the house is put back and its card says why
  state = {...state, tribes: [{...state.tribes[0], inventory: {}}, ...state.tribes.slice(1)]};
  await render('world');
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'false');
  expect(menuCard('House')).toHaveAttribute('aria-disabled', 'true');
  expect(menuNote()).toHaveTextContent(
    'The warehouse is short of timber, stone and lumber for 2 of the 4 here. 1 option requires a finished workshop.',
  );
  expect(map('Plot map: choose')).toBeNull();
});

test('pins a building picked by a finger to a free spot, where Build orders it and a refused order leaves it', async () => {
  state.tribes[0].inventory = {timber: 20, stone: 20};
  // jsdom lays nothing out, and the pin's buttons are placed against the map's frame
  const measured = jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    bottom: 450,
    height: 450,
    left: 0,
    right: 600,
    toJSON: () => ({}),
    top: 0,
    width: 600,
    x: 0,
    y: 0,
  });
  // A press by a finger on a card, then the click that follows it
  const tap = async (name: string) =>
    act(async () => {
      const down = new MouseEvent('pointerdown', {bubbles: true});
      Object.defineProperty(down, 'pointerType', {value: 'touch'});
      menuCard(name).dispatchEvent(down);
      menuCard(name).dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}));
    });
  const pin = () => container.querySelector('[role="group"][aria-label="Place the house"]');
  try {
    await render('world');
    await tap('House');
    // The house stands in the middle of the plot, with its buttons beside it. The focus stays on the page.
    expect(pin()).not.toBeNull();
    expect(container).toHaveTextContent('Drag it into place, then tap Build.');
    expect(map('Plot map: choose where the house stands')).not.toHaveFocus();
    // The server refuses the order, and the house stays pinned where it was
    action.mockResolvedValueOnce(false);
    await act(async () => button('Build').click());
    expect(action).toHaveBeenCalledWith(
      'queue_job',
      expect.objectContaining({item: 'house', plot_id: 1, tile_x: 7, tile_y: 7}),
    );
    expect(pin()).not.toBeNull();
    expect(menuCard('House')).toHaveAttribute('aria-pressed', 'true');
    // The button beside it puts the house back
    await act(async () => (pin()!.querySelector('[aria-label="Cancel"]') as HTMLButtonElement).click());
    expect(pin()).toBeNull();
    expect(menuCard('House')).toHaveAttribute('aria-pressed', 'false');
    // Picked again and built, nothing is left in hand
    await tap('House');
    await act(async () => button('Build').click());
    expect(action).toHaveBeenCalledTimes(2);
    expect(pin()).toBeNull();
    expect(menuCard('House')).toHaveAttribute('aria-pressed', 'false');
  } finally {
    measured.mockRestore();
  }
});

test('cancels a construction the viewer ordered, and leaves another citizen’s alone', async () => {
  const job: TribesJob = {
    ...fullQueue,
    building_id: 21,
    destination: null,
    end_at: '2026-12-10T12:30:00Z',
    id: 31,
    item: 'house',
    kind: 'build',
    plot_id: 1,
    start_at: '2026-12-10T11:30:00Z',
    user_id: 2,
  };
  state.jobs = [job];
  servePlots({1: [{...house, id: 21, status: 'constructing'}]});
  await render('world');
  await act(async () => entity('House').click());
  expect(container).toHaveTextContent('50% · 30m left');
  // Only the citizen who queued the work cancels it
  expect(button('Cancel construction')).toBeUndefined();
  state = {...state, jobs: [{...job, refund: {items: {stone: 20, timber: 20}, tnb: 0}, user_id: 1}]};
  await render('world');
  // Cancelling says what comes back before anything happens, and keeping the work puts the focus back
  await act(async () => button('Cancel construction').click());
  expect(action).not.toHaveBeenCalled();
  expect(container).toHaveTextContent('Comes back20 stone20 timberto the warehouse');
  expect(container).toHaveTextContent('You loseThe 50% of the work done so far');
  expect(container).toHaveTextContent('Its site is cleared from the plot.');
  expect(button('Keep it')).toHaveFocus();
  await act(async () => button('Keep it').click());
  expect(button('Cancel construction')).toHaveFocus();
  // The site goes away with its card, and the focus moves to the list of what stands on the plot
  servePlots({1: []});
  await act(async () => button('Cancel construction').click());
  await act(async () => button('Cancel work').click());
  expect(action).toHaveBeenCalledWith('cancel_job', {job_id: 31});
  expect(button('Cancel construction')).toBeUndefined();
  expect(onThisPlot()).toHaveFocus();
  expect(container).toHaveTextContent('Nothing built yet.');
});

test('cancels an upgrade the viewer ordered and keeps the building open', async () => {
  state.jobs = [
    {
      ...fullQueue,
      building_id: 11,
      destination: null,
      end_at: '2026-12-10T13:00:00Z',
      id: 32,
      item: 'farm',
      kind: 'upgrade',
      plot_id: 1,
      start_at: '2026-12-10T11:00:00Z',
    },
  ];
  servePlots({1: [{...farm, status: 'upgrading'}]});
  await render('world');
  await act(async () => entity('Farm').click());
  expect(container).toHaveTextContent('Upgrading to level 3');
  expect(button('Cancel construction')).toBeUndefined();
  servePlots({1: [farm]});
  await act(async () => button('Cancel upgrade').click());
  expect(container).toHaveTextContent('The farm stays at the level it has.');
  await act(async () => button('Cancel work').click());
  expect(action).toHaveBeenCalledWith('cancel_job', {job_id: 32});
  // The farm still stands, so it stays open and the plot is read again
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
  expect(openBuilding('Farm')).not.toBeNull();
  expect(button('Cancel upgrade')).toBeUndefined();
});

test('says on a card why it cannot be built yet, and why an upgrade cannot be queued, in the order the server checks', async () => {
  state.catalog.recipes.farm = {inputs: {timber: 15}, seconds: 1800, facility: null};
  servePlots({1: [farm]});
  await render('world');
  // The warehouse holds the timber for a house but no stone, and the card says so
  expect(container.querySelector('[aria-label="In the warehouse"]')).toHaveTextContent('Timber20');
  expect(menuCard('House')).toHaveAttribute(
    'aria-label',
    'House: 2 by 2 tiles, 1h 0m, costs 20 timber and 20 stone. Short of 20 stone.',
  );
  expect(menuCard('House')).toHaveAttribute('aria-disabled', 'true');
  // The shortfall is said once, above the cards, with the way to end it. The card keeps to what a house is for.
  expect(menuNote()).toHaveTextContent(
    'The warehouse is short of stone and lumber for 2 of the 4 here. 1 option requires a finished workshop.',
  );
  expect(menuCard('House')).toHaveTextContent('A permanent home. Citizenship does not require a house.');
  expect(menuCard('House')).not.toHaveTextContent('Short of');
  // Such a card puts nothing in hand
  await act(async () => menuCard('House').click());
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'false');
  expect(map('Plot map: choose')).toBeNull();
  // A farm costs only timber, which storage has
  expect(menuCard('Farm')).toHaveAttribute('aria-label', 'Farm: 2 by 2 tiles, 30m, costs 15 timber.');
  expect(menuCard('Farm')).toHaveAttribute('aria-disabled', 'false');
  // An upgrade leads with what the next level brings: a level 2 farm makes half as much again at level 3
  await act(async () => entity('Farm').click());
  expect(upgradeOffer()).toHaveTextContent('Upgrade to level 3');
  expect(upgradeOffer()).toHaveTextContent('Makes 50% more wheat');
  expect(upgradeOffer()).toHaveTextContent('About 120 more wheat every day.');
  expect(upgradeOffer()).toHaveTextContent('Wheat an hour10 to 15+50%');
  expect(upgradeOffer()).toHaveTextContent('Holds until collected100 to 150+50');
  // It costs the farm's recipe once for each level it has, and says what the chosen store holds of each good
  expect(upgradeCosts()).toHaveTextContent('Costs30 timber20 in the warehouse2h 0m of work');
  expect(container).toHaveTextContent('The warehouse is short of 10 timber.');
  expect(button('Upgrade to level 3')).toBeDisabled();
  // The viewer's queue is now too full for more work. The server refuses that before it looks at the materials, so
  // that is the reason given, although the stone and the timber are still short.
  state = {...state, jobs: [fullQueue]};
  await render('world');
  expect(container).toHaveTextContent('Your queue is too full: the upgrade would end over 24 hours from now.');
  expect(container).not.toHaveTextContent('short of');
  expect(button('Upgrade to level 3')).toBeDisabled();
  // The build menu, back once the farm is closed, gives the same reason
  await act(async () => button('Close').click());
  expect(menuNote()).toHaveTextContent('Your work queue is too full for the house.');
  expect(menuNote()).not.toHaveTextContent('short of');
  expect(menuCard('House')).toHaveAttribute('aria-label', expect.stringContaining('Your work queue is too full.'));
  expect(menuCard('House')).not.toHaveTextContent('Short of');
  expect(button('View your queue')).toBeDefined();
  // An hour of work no longer fits before the tournament ends, though half an hour does
  state = {...state, jobs: [], tournament: {...state.tournament, ends_at: '2026-12-10T12:30:00Z'}};
  await render('world');
  expect(menuNote()).toHaveTextContent('The tournament ends before the house could be finished.');
  expect(menuCard('House')).toHaveAttribute(
    'aria-label',
    expect.stringContaining('Would finish after the tournament.'),
  );
  expect(menuCard('Farm')).toHaveAttribute('aria-disabled', 'false');
  expect(action).not.toHaveBeenCalled();
});

test('names the material a cost on a build card stands for, and what the store holds of it, under the mouse', async () => {
  // The warehouse holds the timber for a house but no stone, so the card is dimmed and its pictures are grey
  await render('world');
  const cost = (good: string) => menuCard('House').querySelector(`[data-part="house ${good}"]`)!;
  // Moves the mouse onto an element, or off it. React tells a leave from the mouse going out to somewhere else.
  const point = async (element: Element, kind: 'mousemove' | 'mouseout' = 'mousemove') =>
    act(async () => {
      element.dispatchEvent(new MouseEvent(kind, {bubbles: true, relatedTarget: document.body}));
    });
  // The tip floats over the page, outside the card, so the card cannot dim it or cut it off
  const tip = () => document.body.querySelector(':scope > [aria-hidden]');
  expect(menuCard('House')).toHaveAttribute('aria-disabled', 'true');
  expect(tip()).toBeNull();
  await point(cost('stone'));
  expect(tip()).toHaveTextContent('StoneCosts 20 · The warehouse has 0');
  await point(cost('timber'));
  expect(tip()).toHaveTextContent('TimberCosts 20 · The warehouse has 20');
  // The rest of the card has no tip, and neither has the page once the mouse leaves the cards
  await point(menuCard('House').querySelector('strong')!);
  expect(tip()).toBeNull();
  await point(cost('stone'));
  await point(menuCard('House').parentElement!.parentElement!, 'mouseout');
  expect(tip()).toBeNull();
  // The tip counts what the chosen store holds
  state.viewer!.inventory = {stone: 7};
  await render('world');
  await act(async () => container.querySelector<HTMLInputElement>('input[name="source"][value="personal"]')!.click());
  await point(cost('stone'));
  expect(tip()).toHaveTextContent('StoneCosts 20 · Your pack has 7');
  // It only repeats what the card's name already says in words
  expect(menuCard('House')).toHaveAttribute('aria-label', expect.stringContaining('costs 20 timber and 20 stone'));
});

test('sends a player from the build menu to gather what it is short of, with the form already on that material', async () => {
  // Stone can be gathered in this country, and its storage holds none. The player builds from their own pack.
  state.catalog.land.hills = {price: 30, resource: 'stone'};
  state.viewer!.inventory = {timber: 20};
  await render('world');
  await act(async () => container.querySelector<HTMLInputElement>('input[name="source"][value="personal"]')!.click());
  expect(menuNote()).toHaveTextContent(
    'Your pack is short of stone and lumber for 2 of the 4 here. 1 option requires a finished workshop.',
  );
  await act(async () => button('Gather stone').click());
  // The work panel opens over the map with the gather form on stone, and the plot stays open behind it. What is
  // gathered always goes to the gatherer's pack, so the form asks for no place to deliver it.
  const panel = document.querySelector<HTMLElement>('[role="dialog"]')!;
  expect(map('World map')).not.toBeNull();
  const gather = Array.from(panel.querySelectorAll('h2'))
    .find((heading) => heading.textContent === 'Gather resources')!
    .closest('section')!;
  expect(gather.querySelector<HTMLInputElement>('input[name="item"][value="stone"]')).toBeChecked();
  expect(gather.querySelector('[name="destination"]')).toBeNull();
});

test('counts stone blocks and iron ingots in the plural in what building costs and what storage lacks', async () => {
  // The server's fortress, raised in a country workshop, and its stone wall, which covers a single tile. No weapons
  // here, so the menu's note stays short enough to name every good.
  state.catalog.units = {};
  state.catalog.defenses.fortress = 400;
  state.catalog.defense_sizes = {fortress: 2, stone_wall: 1};
  state.catalog.recipes.fortress = {inputs: {stone_block: 40, iron_ingot: 10}, seconds: 14400, facility: 'workshop'};
  state.catalog.recipes.stone_wall = {inputs: {stone_block: 10}, seconds: 1800, facility: null};
  state.tribes[0].inventory = {};
  await render('world');
  const named = (name: string) => menuCard(name).getAttribute('aria-label');
  // Bulk goods read as they always have
  expect(named('House')).toBe(
    'House: 2 by 2 tiles, 1h 0m, costs 20 timber and 20 stone. Short of 20 timber and 20 stone.',
  );
  expect(named('Stone wall')).toBe('Stone wall: 1 tile, 30m, costs 10 stone blocks. Short of 10 stone blocks.');
  expect(menuCard('Stone wall')).toHaveTextContent('1 tile · 30m');
  expect(menuCard('Fortress')).toHaveTextContent('2 × 2 · 4h 0m');
  // The workshop a fortress needs comes before what it costs, as the server checks it first
  expect(named('Fortress')).toBe(
    'Fortress: 2 by 2 tiles, 4h 0m, costs 40 stone blocks and 10 iron ingots. Needs a finished workshop.',
  );
  expect(menuCard('Fortress')).toHaveTextContent('Needs a finished workshop.');
  // A workshop still being built is not one yet
  const workshop = site(30, {status: 'constructing'});
  state = {...state, tribes: [{...state.tribes[0], sites: {...NO_SITES, workshop}}, ...state.tribes.slice(1)]};
  await render('world');
  expect(menuCard('Fortress')).toHaveTextContent('Needs a finished workshop.');
  // Once it stands, the fortress is short of its materials. A single stone block short reads in the singular.
  const sites = {...NO_SITES, workshop: {...workshop, status: 'ready' as const}};
  state = {...state, tribes: [{...state.tribes[0], inventory: {stone_block: 9}, sites}, ...state.tribes.slice(1)]};
  await render('world');
  expect(named('Fortress')).toBe(
    'Fortress: 2 by 2 tiles, 4h 0m, costs 40 stone blocks and 10 iron ingots. Short of 31 stone blocks and 10 iron ingots.',
  );
  expect(named('Stone wall')).toBe('Stone wall: 1 tile, 30m, costs 10 stone blocks. Short of 1 stone block.');
  expect(menuNote()).toHaveTextContent(
    'The warehouse is short of timber, stone, stone blocks and iron ingots for 3 of the 4 here.',
  );
});

test('counts stone blocks and iron ingots in the plural in what an upgrade or a claim costs', async () => {
  // A level 1 farm, whose upgrade costs its recipe once, and a neighbouring plot. Both take counted goods as well as
  // bulk ones.
  state.catalog.recipes.farm = {inputs: {timber: 20, iron_ingot: 10, stone_block: 1}, seconds: 1800, facility: null};
  state.plots[1] = {...state.plots[1], claim_costs: {stone: 20, stone_block: 2, iron_ingot: 1}};
  servePlots({1: [{...farm, level: 1}]});
  await render('world?plot=2');
  // Bulk goods read as they always have, and a single counted good reads in the singular
  expect(container).toHaveTextContent(
    'Costs 30 TNB from the treasury plus 20 stone, 2 stone blocks and 1 iron ingot from the warehouse, set aside ' +
      'until the claim completes.',
  );
  await pick('World map', ['ArrowLeft']);
  await act(async () => entity('Farm').click());
  expect(upgradeCosts()).toHaveTextContent(
    'Costs20 timber20 in the warehouse10 iron ingots0 in the warehouse1 stone block0 in the warehouse1h 0m of work',
  );
});

test('shows what claiming a neighbouring plot costs, why it cannot be claimed and who is claiming it', async () => {
  state.plots[1] = {...state.plots[1], claim_costs: {lumber: 20, stone: 20, bread: 10}, settlement_seconds: 7200};
  servePlots();
  await render('world?plot=2');
  expect(container).toHaveTextContent(
    'Costs 30 TNB from the treasury plus 20 lumber, 20 stone and 10 bread from the warehouse and food store, set aside until ' +
      'the claim completes. Settling takes 2h 0m of your work queue.',
  );
  expect(container).toHaveTextContent('Treasury: 200 TNB · Lumber: 0 of 20 · Stone: 0 of 20 · Bread: 8 of 10');
  expect(container).toHaveTextContent('The warehouse and food store are short of 20 lumber, 20 stone and 2 bread.');
  expect(button('Claim this plot')).toBeDisabled();
  // Settling that does not fit the viewer's work queue is named first, as the server checks it before the materials
  state = {...state, jobs: [fullQueue]};
  await render('world?plot=2');
  expect(container).toHaveTextContent('Your queue is too full: the claim would end over 24 hours from now.');
  expect(container).not.toHaveTextContent('short of');
  expect(button('Claim this plot')).toBeDisabled();
  state = {...state, jobs: [], plots: [state.plots[0], {...state.plots[1], claim_costs: {}, price: 300}]};
  await render('world?plot=2');
  expect(container).toHaveTextContent('The treasury holds 200 TNB, and claiming costs 300 TNB.');
  expect(button('Claim this plot')).toBeDisabled();
  state = {...state, plots: [state.plots[0], {...state.plots[1], price: 30}]};
  await render('world?plot=2');
  expect(container).toHaveTextContent('if claimed now.');
  await act(async () => button('Claim this plot').click());
  expect(action).toHaveBeenCalledWith('purchase_land', {plot_id: 2});
  const claim = {id: 4, tribe_id: 2, user_id: 3, start_at: '2026-12-10T11:00:00Z', end_at: '2026-12-10T14:00:00Z'};
  state = {...state, plots: [state.plots[0], {...state.plots[1], claim}]};
  await render('world?plot=2');
  expect(container).toHaveTextContent('India is claiming this plot. Settling takes 2h 0m. sam’s claim ends around');
  expect(container).toHaveTextContent('2h 0m from now.');
  expect(button('Settlement in progress')).toBeDisabled();
});

// The country's own buildings as a plot's detail lists them
const standing = (item: string, id: number, placed: Partial<TribesBuilding> = {}): TribesBuilding => ({
  ...farm,
  capacity: 0,
  id,
  item,
  level: 1,
  rate: 0,
  ...placed,
});
// The catalog of a game with a town on every capital and a workshop to build
const withTown = () => {
  state.catalog.buildings = {
    ...state.catalog.buildings,
    food_store: {resource: null, size: 3},
    shipping_depot: {resource: null, size: 2},
    treasury: {resource: null, size: 2},
    warehouse: {resource: null, size: 3},
    workshop: {resource: null, size: 2},
  };
  state.catalog.facilities = ['furnace', 'workshop'];
  state.catalog.town = ['warehouse', 'food_store', 'treasury', 'shipping_depot'];
  state.catalog.unlevelled = ['treasury', 'shipping_depot'];
  state.tribes[0].capital_id = 1;
};
// What opens under the plot map for one of the country's places
const place = (name: string) => container.querySelector<HTMLElement>(`section[aria-label="${name}"]`);

test('builds a weapon where it will stand, and says which countries it reaches from there', async () => {
  // India holds land two plots east of the capital, within a catapult's reach. The country has its workshop.
  state.plots.push({id: 5, x: 2, y: 0, terrain: 'land', tribe_id: 2, country_code: 'IN', price: 0, buildings: []});
  state.tribes[0].inventory = {lumber: 20};
  state.tribes[0].sites = {...NO_SITES, workshop: site(30)};
  servePlots();
  await render('world');
  expect(menuCard('Catapult')).toHaveAttribute('aria-label', 'Catapult: 3 by 3 tiles, 2h 0m, costs 20 lumber.');
  expect(menuCard('Catapult')).toHaveTextContent('80 damage, reaching 2 plots.');
  await act(async () => menuCard('Catapult').click());
  expect(map('Plot map: choose where the catapult stands')).toHaveFocus();
  expect(container).toHaveTextContent('From this plot it reaches India.');
  // It is built on the tiles it will stand on, as a house is, and nothing asks where it should be delivered
  await press(map('Plot map'), ['Enter']);
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('queue_job', {
    item: 'catapult',
    kind: 'build',
    plot_id: 1,
    source: 'tribe',
    tile_x: 7,
    tile_y: 7,
  });
  // With no other country that near, the map says the weapon would have nothing to aim at
  state = {...state, plots: state.plots.filter((entry) => entry.id !== 5)};
  await render('world');
  await act(async () => menuCard('Catapult').click());
  expect(container).toHaveTextContent('From this plot it reaches no other country, so it would have no target.');
});

test('opens the weapons of the build menu for a link from Military', async () => {
  state.tribes[0].inventory = {lumber: 20};
  state.tribes[0].sites = {...NO_SITES, workshop: site(30)};
  servePlots();
  await render('world?build=weapons');
  expect(menuCard('Catapult')).toHaveFocus();
});

test('opens the build menu on its first card for a link from the overview', async () => {
  servePlots();
  await render('world?build=any');
  expect(menuCard('House')).toHaveFocus();
});

test('leaves the country’s own buildings out of the build menu, and allows one workshop', async () => {
  withTown();
  state.catalog.recipes.workshop = {inputs: {timber: 10}, seconds: 3600, facility: null};
  servePlots();
  await render('world');
  // A warehouse, a food store and a treasury stand on every capital from kickoff: none can be built
  expect(menu()).toEqual(['House', 'Farm', 'Workshop', 'Stone wall', 'Catapult']);
  expect(menuCard('Workshop')).toHaveAttribute('aria-disabled', 'false');
  // A country that has its workshop cannot build another
  state = {
    ...state,
    tribes: [{...state.tribes[0], sites: {...NO_SITES, workshop: site(30)}}, ...state.tribes.slice(1)],
  };
  await render('world');
  expect(menuCard('Workshop')).toHaveAttribute('aria-disabled', 'true');
  expect(menuCard('Workshop')).toHaveAttribute(
    'aria-label',
    expect.stringContaining('Your country has one, and can have only one.'),
  );
});

// A town on the capital: the warehouse, the food store, the treasury and the shipping depot, side by side
const serveTown = () => {
  withTown();
  state.tribes[0].inventory = {stone: 20, timber: 20};
  state.tribes[0].sites = {
    ...NO_SITES,
    food_store: site(42, {x: 4}),
    shipping_depot: site(44, {x: 12}),
    treasury: site(43, {x: 8}),
    warehouse: site(41),
  };
  servePlots({
    1: [
      standing('warehouse', 41, {size: 3, x: 0, y: 0}),
      standing('food_store', 42, {size: 3, x: 4, y: 0}),
      standing('treasury', 43, {x: 8, y: 0}),
      standing('shipping_depot', 44, {x: 12, y: 0}),
    ],
  });
};

test('opens the treasury, the warehouse and the food store from the plot map, and never offers to demolish them', async () => {
  serveTown();
  await render('world');
  expect(place('Treasury')).toBeNull();
  // The treasury opens the form that deposits and withdraws TNB, under the map it was clicked on
  await act(async () => entity('Treasury').click());
  expect(place('Treasury')).toHaveTextContent('Citizens with access can deposit, spend or withdraw the country’s TNB.');
  expect(place('Treasury')!.querySelector('input[type="radio"][value="deposit"]')).not.toBeNull();
  expect(container).toHaveTextContent('It cannot be upgraded or demolished.');
  // The treasury holds TNB, not goods, so its card counts no spaces
  expect(container).not.toHaveTextContent('spaces used');
  expect(upgradeOffer()).toBeNull();
  expect(button('Demolish · no refund')).toBeUndefined();
  // Nothing else shows under the map while it is open: the player is in the treasury
  expect(menuCards()).toHaveLength(0);
  expect(onThisPlot()).toBeUndefined();
  expect(entity('Warehouse')).toBeUndefined();
  // Close puts it away, and brings back the build menu and the list of what stands on the plot
  await act(async () => button('Close').click());
  expect(place('Treasury')).toBeNull();
  expect(menu()).toContain('House');
  expect(entity('Treasury')).toHaveFocus();
  // The warehouse and the food store open their shelves. Each grows only by upgrading.
  await act(async () => entity('Warehouse').click());
  expect(place('Warehouse')).toHaveTextContent('The country’s materials and tools.');
  expect(place('Warehouse')!.querySelector('[data-store="warehouse"]')).not.toBeNull();
  expect(place('Warehouse')!.querySelector('[data-store="food_store"]')).toBeNull();
  expect(button('Collect from all buildings')).toBeDefined();
  expect(container).toHaveTextContent('It cannot be demolished, and it grows only by upgrading.');
  expect(button('Demolish · no refund')).toBeUndefined();
  expect(menuCards()).toHaveLength(0);
  await act(async () => button('Close').click());
  await act(async () => entity('Food store').click());
  expect(place('Warehouse')).toBeNull();
  expect(place('Food store')).toHaveTextContent('Citizens eat only the meals kept here.');
  expect(place('Food store')!.querySelector('[data-store="food_store"]')).not.toBeNull();
});

test('opens the shipping depot on the form that sends goods to another country', async () => {
  serveTown();
  state.viewer!.inventory = {timber: 5};
  await render('world');
  // It stands in every town from kickoff, so it is not in the build menu
  expect(menu()).not.toContain('Shipping depot');
  await act(async () => entity('Shipping depot').click());
  const depot = place('Shipping depot')!;
  expect(depot).toHaveTextContent('Send goods to another country from here.');
  expect(depot).toHaveTextContent('Send goods to another country');
  expect(depot.querySelector('select')).toHaveValue('timber');
  // Nothing is filled in for the player
  expect(depot.querySelector<HTMLInputElement>('input[inputmode="numeric"]')).toHaveValue('');
  // It has one level and stands for good, like the treasury
  expect(openBuilding('Shipping depot')).toHaveTextContent('Ready');
  expect(openBuilding('Shipping depot')).not.toHaveTextContent('Level 1');
  expect(container).toHaveTextContent(
    'Every country has one shipping depot, on its capital since kickoff. It cannot be upgraded or demolished.',
  );
  expect(upgradeOffer()).toBeNull();
  expect(button('Demolish · no refund')).toBeUndefined();
  expect(menuCards()).toHaveLength(0);
});

test('opens one of the country’s buildings for a link from another page, with the goods it was handed', async () => {
  serveTown();
  state.tribes[0].inventory = {bread: 8, stone: 20, timber: 20};
  state.viewer!.inventory = {timber: 5};
  // The Inventory page's way to the warehouse
  await render('world?plot=1&place=warehouse');
  expect(place('Warehouse')!.querySelector('[data-store="warehouse"]')).not.toBeNull();
  expect(menuCards()).toHaveLength(0);
  // A link opens its building once: closed, it stays closed
  await act(async () => button('Close').click());
  expect(place('Warehouse')).toBeNull();
  expect(menu()).toContain('House');
});

test('opens the shipping depot on the stack a link handed it', async () => {
  serveTown();
  state.tribes[0].inventory = {bread: 8, stone: 20, timber: 20};
  state.viewer!.inventory = {timber: 5};
  await render('world?plot=1&place=shipping_depot&item=bread&from=country');
  const depot = place('Shipping depot')!;
  expect(depot.querySelector('select')).toHaveValue('bread');
  expect(depot.querySelector<HTMLInputElement>('input[name$="-from"][value="country"]')).toBeChecked();
  expect(depot.querySelector<HTMLInputElement>('input[inputmode="numeric"]')).toHaveValue('');
});

test('keeps personal crafting available without allowing country builds or standing orders before approval', async () => {
  withTown();
  state.viewer!.has_asset_access = false;
  state.catalog.recipes.pickaxe = {inputs: {timber: 2}, seconds: 600, facility: 'workshop'};
  state.catalog.items = [...state.catalog.items, 'pickaxe'];
  state.catalog.standing_orders = {workshop: ['pickaxe']};
  state.tribes[0].sites = {...NO_SITES, workshop: site(30)};
  servePlots({1: [standing('workshop', 30)]});
  await render('world');
  await act(async () => entity('Workshop').click());
  const workshop = place('Workshop')!;
  expect(workshop.querySelector('input[name="item"][value="pickaxe"]')).not.toBeNull();
  expect(workshop).not.toHaveTextContent('Standing work');
  expect(workshop).not.toHaveTextContent('Built with the workshop');
});

test('opens the workshop on what is made there and what it lets the country build, and hands over a weapon to place', async () => {
  withTown();
  state.catalog.recipes.pickaxe = {inputs: {timber: 2}, seconds: 600, facility: 'workshop'};
  state.catalog.items = [...state.catalog.items, 'pickaxe'];
  state.tribes[0].inventory = {lumber: 20, timber: 20};
  state.tribes[0].sites = {...NO_SITES, workshop: site(30)};
  state.jobs = [{...fullQueue, destination: 'tribe', facility_id: 30, id: 51, item: 'pickaxe', plot_id: 1, user_id: 2}];
  servePlots({1: [standing('workshop', 30)]});
  await render('world');
  await act(async () => entity('Workshop').click());
  // The work under way at the workshop is listed on its card, and it stands until that work is done
  expect(container.querySelector('[aria-label="Work at the workshop"]')).toHaveTextContent('alex · 1 pickaxe');
  expect(button('Demolish · no refund')).toBeDisabled();
  expect(container).toHaveTextContent(
    'Work is queued or running here. It can be demolished once that work is finished or cancelled.',
  );
  // Under the map are the workshop's recipes, and the weapons and defenses that need a workshop
  const workshop = place('Workshop')!;
  expect(workshop.querySelector('input[name="item"][value="pickaxe"]')).not.toBeNull();
  expect(workshop.querySelector('input[name="item"][value="bread"]')).toBeNull();
  expect(workshop).toHaveTextContent('Built with the workshop');
  const unlock = workshop.querySelector<HTMLButtonElement>('button[aria-label^="Catapult:"]')!;
  expect(unlock).toHaveAttribute('aria-label', 'Catapult: 80 damage, reaching 2 plots.');
  // Picking the catapult there puts it in hand over this plot, as its card in the build menu does
  await act(async () => unlock.click());
  expect(place('Workshop')).toBeNull();
  expect(map('Plot map: choose where the catapult stands')).not.toBeNull();
  expect(menuCard('Catapult')).toHaveAttribute('aria-pressed', 'true');
});

test('says when a production building is full, and what a collection left behind', async () => {
  servePlots({
    1: [
      {...farm, stored: 40},
      {...farm, id: 13, stored: 100, x: 8},
    ],
  });
  await render('world');
  await act(async () => container.querySelector<HTMLButtonElement>('button[data-building-id="11"]')!.click());
  // What it holds is a bar, with how fast it fills and when it will be full beside the amount
  const stock = () => container.querySelector('[role="meter"][aria-label="Wheat stored"]');
  expect(stock()).toHaveAttribute('aria-valuetext', '40 of 100 wheat');
  expect(stock()).toHaveAttribute('aria-valuenow', '40');
  expect(container).toHaveTextContent('40 / 100 wheat10 an hour · full in about 6h');
  expect(container).toHaveTextContent(
    'It keeps what it makes until a citizen collects it into the food store, and stops when it is full.',
  );
  expect(button('Collect what fits')).toBeEnabled();
  await act(async () => button('Close').click());
  await act(async () => container.querySelector<HTMLButtonElement>('button[data-building-id="13"]')!.click());
  expect(stock()).toHaveAttribute('aria-valuetext', '100 of 100 wheat');
  expect(container).toHaveTextContent('100 / 100 wheatStopped · 10 an hour again once collected');
  expect(container).toHaveTextContent(
    'Full, so it has stopped. It starts again once its wheat is collected into the food store.',
  );
  // The server says what a collection moved and what stayed behind, and that is what the player is told
  takeNotice.mockReturnValueOnce(
    'Collected 30 wheat into the food store. 70 wheat stayed in the farm: the food store is full.',
  );
  await act(async () => button('Collect what fits').click());
  expect(action).toHaveBeenCalledWith('collect_building', {building_id: 13, plot_id: 1});
  expect(container).toHaveTextContent(
    'Collected 30 wheat into the food store. 70 wheat stayed in the farm: the food store is full.',
  );
});

test('asks before demolishing a building and keeps it when the player says so', async () => {
  servePlots({1: [farm]});
  await render('world');
  await act(async () => entity('Farm').click());
  await act(async () => button('Demolish · no refund').click());
  const question = () => container.querySelector('[aria-label="Confirm demolition"]');
  expect(question()).toHaveTextContent('Demolish this farm (level 2)? This cannot be undone, and nothing is refunded.');
  expect(button('Keep it')).toHaveFocus();
  await act(async () => button('Keep it').click());
  expect(question()).toBeNull();
  expect(button('Demolish · no refund')).toHaveFocus();
  // Escape keeps it as well
  await act(async () => button('Demolish · no refund').click());
  await press(button('Keep it'), ['Escape']);
  expect(question()).toBeNull();
  expect(action).not.toHaveBeenCalled();
  await act(async () => button('Demolish · no refund').click());
  await act(async () => button('Demolish farm').click());
  expect(action).toHaveBeenCalledWith('demolish_building', {building_id: 11, plot_id: 1});
  // The farm's card goes away, and the focus moves to the list of what stands on the plot rather than to the page
  expect(container).not.toHaveTextContent('Demolish farm');
  expect(onThisPlot()).toHaveFocus();
});

test('leaves the player where they are when a slow demolition comes back after they moved on', async () => {
  servePlots({1: [farm, house]});
  await render('world');
  await act(async () => entity('Farm').click());
  await act(async () => button('Demolish · no refund').click());
  // The demolition takes a while, and meanwhile the player closes the farm and opens the house
  const finish = holdNextAction();
  await act(async () => button('Demolish farm').click());
  await act(async () => button('Close').click());
  await act(async () => {
    entity('House').focus();
    entity('House').click();
  });
  expect(openBuilding('House')).toHaveFocus();
  servePlots({1: [house]});
  await finish(true);
  // The house stays open with the focus where the player put it, and the plot is read again
  expect(openBuilding('House')).toHaveFocus();
  expect(container).toHaveTextContent('A permanent home. This house cannot be demolished.');
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
});

test('moves the focus to the list when a slow demolition takes away the entry the player went back to', async () => {
  servePlots({1: [farm, house]});
  await render('world');
  await act(async () => entity('Farm').click());
  await act(async () => button('Demolish · no refund').click());
  const finish = holdNextAction();
  await act(async () => button('Demolish farm').click());
  // The demolition takes a while. Meanwhile the player closes the farm, which puts them on the farm's own entry in the
  // list.
  await act(async () => button('Close').click());
  expect(entity('Farm')).toHaveFocus();
  // The demolition goes through, and the plot read again holds only the house
  servePlots({1: [house]});
  await finish(true);
  // The farm's entry is gone, and the focus is on the list rather than on the page
  expect(button('Demolish · no refund')).toBeUndefined();
  expect(entity('Farm')).toBeUndefined();
  expect(onThisPlot()).toHaveFocus();
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
});

test('closes the card and moves the focus to the list when a demolition goes through with the focus left on the page', async () => {
  servePlots({1: [farm, house]});
  await render('world');
  await act(async () => entity('Farm').click());
  await act(async () => button('Demolish · no refund').click());
  const finish = holdNextAction();
  await act(async () => button('Demolish farm').click());
  // The demolition takes a while. Meanwhile the player clicks a plain part of the page, which takes the focus from the
  // question and leaves it on the page itself, while the farm's card still shows.
  await act(async () => button('Keep it').blur());
  expect(document.body).toHaveFocus();
  expect(button('Demolish · no refund')).toBeDefined();
  // The demolition goes through, and the plot takes a while to be read again
  let arrive: (detail: TribesPlotDetail) => void = () => undefined;
  jest.mocked(getTribesPlot).mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        arrive = resolve;
      }),
  );
  await finish(true);
  // The farm is no longer open, so its card goes away at once, although its entry is in the list until the plot is
  // read again. The focus moves to the list rather than staying on the page.
  expect(button('Demolish · no refund')).toBeUndefined();
  expect(entity('Farm')).toBeDefined();
  expect(onThisPlot()).toHaveFocus();
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
  await act(async () => arrive(plotDetail(1, [house])));
  expect(entity('Farm')).toBeUndefined();
  expect(onThisPlot()).toHaveFocus();
});

test('leaves the focus where the player put it when a slow demolition comes back after they went on to the plot map', async () => {
  servePlots({1: [farm, house]});
  await render('world');
  await act(async () => entity('Farm').click());
  await act(async () => button('Demolish · no refund').click());
  const finish = holdNextAction();
  await act(async () => button('Demolish farm').click());
  // The demolition takes a while. Meanwhile the player goes back to the plot map, while the farm's card still shows.
  await act(async () => map('Plot map').focus());
  expect(button('Demolish · no refund')).toBeDefined();
  // The demolition goes through, and the plot read again holds only the house
  servePlots({1: [house]});
  await finish(true);
  // The farm's card is gone and the plot's list is back, and the focus stays where the player put it
  expect(button('Demolish · no refund')).toBeUndefined();
  expect(entity('Farm')).toBeUndefined();
  expect(entity('House')).toBeDefined();
  expect(map('Plot map')).toHaveFocus();
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
});

test('keeps another country’s target secret during the tournament', async () => {
  state.plots.push({id: 3, x: 2, y: 0, terrain: 'land', tribe_id: 2, country_code: 'IN', price: 0, buildings: []});
  const catapult = {item: 'catapult', quantity: 1, x: 4, y: 4, size: 3};
  // The server leaves another country's target out; the viewer's own weapon has none yet
  state.units = [
    {...catapult, id: 5, tribe_id: 1, controller_id: 1, plot_id: 1},
    {...catapult, id: 7, tribe_id: 2, controller_id: 3, plot_id: 3},
  ];
  const built = {item: 'catapult', x: 4, y: 4, size: 3, level: 1, capacity: 0, rate: 0, status: 'ready'};
  servePlots({1: [{...built, id: 5}], 3: [{...built, id: 7}]});
  await render('world?plot=3');
  await act(async () => entity('Catapult').click());
  expect(container).toHaveTextContent('80 damage · range 2 plots · Armed');
  await pick('World map', ['ArrowLeft', 'ArrowLeft']);
  await act(async () => entity('Catapult').click());
  expect(container).toHaveTextContent('80 damage · range 2 plots · Armed');
});

test('crafts from the player’s pack and sends what is made back there, with no place to choose', async () => {
  state.viewer!.inventory = {timber: 5, wheat: 8};
  await render('work');
  // The amount is the player's to type: nothing is filled in ahead of them
  expect(field('quantity').value).toBe('');
  await act(async () => (container.querySelector('[name="source"][value="personal"]') as HTMLInputElement).click());
  await change(field('quantity'), '2');
  // What is made goes back to where its materials came from, so the form asks for no place to deliver it
  expect(container.querySelector('[name="destination"]')).toBeNull();
  await submit('Queue crafting');
  expect(action).toHaveBeenCalledWith('queue_job', {item: 'bread', kind: 'craft', quantity: 2, source: 'personal'});
});

test('lets a current member cancel another citizen’s country goods listing', async () => {
  state.viewer!.id = 2;
  state.listings = [
    {id: 7, kind: 'sell', item: 'timber', quantity: 5, price: 2, user_id: 1, tribe_id: 1, account: 'tribe'},
  ];
  await render('market');
  await act(async () => (container.querySelector('[name="market-view"][value="mine"]') as HTMLInputElement).click());
  await act(async () => button('Cancel').click());
  expect(action).not.toHaveBeenCalled();
  await act(async () => button('Cancel listing').click());
  expect(action).toHaveBeenCalledWith('cancel_listing', {listing_id: 7});
});

test('submits a multi-listing order in one atomic request using one account', async () => {
  state.listings = [
    {id: 7, kind: 'sell', item: 'timber', quantity: 5, price: 2, user_id: 3, tribe_id: 2, account: 'tribe'},
    {id: 8, kind: 'sell', item: 'wheat', quantity: 8, price: 1, user_id: null, tribe_id: null, account: 'tribe'},
  ];
  await render('market');
  await change(container.querySelector('[name="quantity-7"]')!, '2');
  await change(container.querySelector('[name="quantity-8"]')!, '3');
  expect(container).toHaveTextContent('2 lines · 5 items');
  expect(container).toHaveTextContent('Total7 TNB');
  await submit('Buy');
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'personal',
    orders: [
      {listing_id: 7, quantity: 2},
      {listing_id: 8, quantity: 3},
    ],
  });
  expect(action).toHaveBeenCalledTimes(1);
});

test('checks the combined order against pack capacity', async () => {
  state.viewer!.storage = {used: 97, capacity: 100};
  state.listings = [
    {id: 7, kind: 'sell', item: 'timber', quantity: 5, price: 2, user_id: 3, tribe_id: 2, account: 'tribe'},
    {id: 8, kind: 'sell', item: 'wheat', quantity: 8, price: 1, user_id: null, tribe_id: null, account: 'tribe'},
  ];
  await render('market');
  await change(container.querySelector('[name="quantity-7"]')!, '2');
  await change(container.querySelector('[name="quantity-8"]')!, '2');
  expect(button('Buy')).toBeDisabled();
  expect(container).toHaveTextContent('Your pack has room for 3 more goods; this order brings 4.');
  expect(action).not.toHaveBeenCalled();
});

test('buys a weapon for the country on the spot the leader chose on the plot map', async () => {
  state.listings = [
    {id: 7, kind: 'sell', item: 'catapult', quantity: 1, price: 20, user_id: 3, tribe_id: 2, account: 'tribe'},
  ];
  servePlots();
  await render('market');
  expect(container.querySelector('[name="quantity-7"]')).toBeNull();
  await act(async () => button('Place and buy').click());
  // The purchase takes over the screen. It is drawn over the whole page, outside the game's own element.
  const dialog = document.querySelector<HTMLElement>('[role="dialog"]')!;
  expect(container.contains(dialog)).toBe(false);
  expect(dialog).toHaveAccessibleName('Buy and place the catapult');
  const plotMap = dialog.querySelector<HTMLElement>('[role="application"][aria-label^="Plot map"]')!;
  await press(plotMap, [...repeat('ArrowLeft', 3), ...repeat('ArrowUp', 2), 'Enter']);
  expect(action).not.toHaveBeenCalled();
  expect(dialog).toHaveTextContent('Catapult from India, standing on Capital, tile 5, 6');
  const buy = Array.from(dialog.querySelectorAll('button')).find((entry) => entry.textContent === 'Buy for 20 TNB')!;
  await act(async () => buy.click());
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'tribe',
    orders: [{listing_id: 7, plot_id: 1, quantity: 1, tile_x: 4, tile_y: 5}],
  });
  expect(dialog).toHaveTextContent('Bought for 20 TNB from the treasury');
});

test('only reorders the viewer’s unstarted jobs', async () => {
  const job = {
    kind: 'craft' as const,
    completed: 0,
    quantity: 1,
    plot_id: 1,
    tribe_id: 1,
    user_id: 1,
    source: 'tribe' as const,
    destination: 'tribe' as const,
    status: 'queued' as const,
  };
  state.jobs = [
    {
      ...job,
      id: 10,
      item: 'timber',
      start_at: '2026-12-10T11:30:00Z',
      end_at: '2026-12-10T13:00:00Z',
      status: 'working',
    },
    {...job, id: 11, item: 'bread', start_at: '2026-12-10T13:00:00Z', end_at: '2026-12-10T14:00:00Z'},
    {...job, id: 12, item: 'lumber', start_at: '2026-12-10T14:00:00Z', end_at: '2026-12-10T15:00:00Z'},
    {...job, id: 13, user_id: 2, item: 'coal', start_at: '2026-12-10T13:00:00Z', end_at: '2026-12-10T14:00:00Z'},
  ];
  await render('work');
  expect(container.querySelector('[aria-label="Move timber later"]')).toBeNull();
  expect(container.querySelector('[aria-label="Move coal later"]')).toBeNull();
  await act(async () => (container.querySelector('[aria-label="Move bread later"]') as HTMLButtonElement).click());
  expect(action).toHaveBeenCalledWith('move_job', {job_id: 11, before_job_id: null});
});

test('shows running country scores and a public war log throughout the tournament', async () => {
  state.standings = [
    {
      tribe_id: 1,
      name: 'United States',
      outgoing: 40,
      incoming: 20,
      raw_incoming: 20,
      blocked: 0,
      defense: 0,
      score: 20,
      rank: 1,
      attacks: [],
    },
  ];
  await render('history');
  expect(container).toHaveTextContent('Running standings');
  expect(button('Share result')).toBeUndefined();
  expect(container).toHaveTextContent('War log');
  expect(container).toHaveTextContent('United States+204020');
  expect(container).toHaveTextContent('No attacks have landed');
  expect(container).not.toHaveTextContent('The targeting reveal');
});

test('uses the saved standings to explain an archived tournament’s rules', async () => {
  state.tournament.status = 'finished';
  const result = {
    attacks: [],
    blocked: 0,
    defense: 0,
    incoming: 0,
    name: 'United States',
    outgoing: 0,
    rank: 1,
    raw_incoming: 0,
    score: 0,
    tribe_id: 1,
  };
  state.battle = {attacks: [], standings: [{...result, production: 0, territory: 43}]};
  await render('guide');
  expect(container).toHaveTextContent('This tournament counted starting plots.');
  expect(container).not.toHaveTextContent('Starting plots don’t count.');

  state.battle = {attacks: [], standings: [result]};
  await render('guide');
  expect(container).toHaveTextContent('Countries with equal scores share a rank.');
  expect(container).not.toHaveTextContent('This tournament counted starting plots.');
});

test('puts countries with equal scores on the same podium step in score-only results', async () => {
  state.tournament.status = 'finished';
  const placing = (tribe_id: number, name: string, score: number, rank: number) => ({
    attacks: [],
    blocked: 0,
    defense: 0,
    incoming: 0,
    name,
    outgoing: score,
    rank,
    raw_incoming: 0,
    score,
    tribe_id,
  });
  const step = (rank: number) => container.querySelector(`[aria-label="Rank ${rank}"]`);
  state.tribes.push(
    {...state.tribes[1], country_code: 'BR', id: 3, members: [], name: 'Brazil'},
    {...state.tribes[1], country_code: 'CA', id: 4, members: [], name: 'Canada'},
  );
  state.battle = {
    attacks: [],
    standings: [
      placing(1, 'United States', 0, 1),
      placing(2, 'India', 0, 1),
      placing(3, 'Brazil', 0, 1),
      placing(4, 'Canada', 0, 1),
    ],
  };
  await render('history');
  // Nobody attacked: all four countries are first, the fourth included, on one step that carries the rank once
  expect(step(1)).toHaveTextContent('United StatesIndiaBrazilCanadaTied at 0 net1');
  expect(step(1)!.querySelectorAll('[role="img"]')).toHaveLength(4);
  expect(new Set([...step(1)!.querySelectorAll('[role="img"] svg')].map((flag) => flag.getAttribute('width')))).toEqual(
    new Set(['66']),
  );
  expect(step(2)).toBeNull();
  expect(step(3)).toBeNull();

  state.battle = {
    attacks: [],
    standings: [
      placing(1, 'United States', 40, 1),
      placing(2, 'India', 40, 1),
      placing(3, 'Brazil', -30, 3),
      placing(4, 'Canada', -50, 4),
    ],
  };
  await render('history');
  expect(step(1)).toHaveTextContent('United StatesIndiaTied at +40 net1');
  await act(async () => button('Share result').click());
  const dialog = container.querySelector<HTMLElement>('[data-share]')!;
  expect(JSON.parse(dialog.dataset.share!)).toEqual({
    detail: 'My country tied for #1 of 4 · +40 net damage',
    game: 'tribes',
    matchPath: '/tribes/tournaments/1/history',
    outcome: 'complete',
  });
  expect(step(2)).toBeNull();
  expect(step(3)).toHaveTextContent('Brazil-30 net3');
});

test('names the citizens a finished tournament recognizes and the awards the reader won', async () => {
  state.tournament.status = 'finished';
  state.battle = {
    attacks: [],
    standings: [
      {
        attacks: [],
        blocked: 0,
        defense: 0,
        incoming: 0,
        name: 'United States',
        outgoing: 0,
        rank: 1,
        raw_incoming: 0,
        score: 0,
        tribe_id: 1,
      },
    ],
  };
  const placed = (rank: number, user_id: number, tribe_id: number, value: number) => ({rank, tribe_id, user_id, value});
  state.awards = [
    {
      contenders: 3,
      key: 'gatherer',
      leaders: [placed(1, 1, 1, 1030), placed(2, 3, 2, 631)],
      winners: 1,
      you: {rank: 1, value: 1030},
    },
    {
      contenders: 14,
      key: 'crafter',
      leaders: [placed(1, 3, 2, 271), placed(2, 2, 1, 120)],
      winners: 1,
      you: {rank: 4, value: 94},
    },
    {
      contenders: 12,
      key: 'settler',
      leaders: [placed(1, 1, 1, 1), placed(1, 3, 2, 1)],
      winners: 12,
      you: {rank: 1, value: 1},
    },
    {contenders: 0, key: 'defender', leaders: [], winners: 0, you: {rank: null, value: 0}},
    // An award this page has no name for yet is left out
    {contenders: 1, key: 'diplomat', leaders: [placed(1, 3, 2, 5)], winners: 1, you: {rank: null, value: 0}},
  ];
  const award = (title: string) => container.querySelector(`article[aria-label="${title}"]`)!;
  await render('history');
  expect(container.querySelector('[aria-label="Awards you won"]')).toHaveTextContent(
    'You wonTop gathererTop settlershared',
  );
  expect(
    Array.from(container.querySelectorAll('article[aria-label^="Top "]'), (entry) => entry.getAttribute('aria-label')),
  ).toEqual(['Top gatherer', 'Top crafter', 'Top settler', 'Top defender']);
  // The reader's own row is marked, and every citizen stands with their country and their figure
  expect(award('Top gatherer')).toHaveTextContent('mayaYouUnited States1,030gathered');
  expect(award('Top gatherer')).toHaveTextContent('samIndia631gathered');
  expect(award('Top gatherer').querySelector('[aria-label="1st place"]')).toHaveTextContent('1');
  expect(award('Top gatherer').querySelector('a[href="/profile/3"]')).not.toBeNull();
  expect(award('Top gatherer')).not.toHaveTextContent('You placed');
  // Placed below the citizens listed: the reader gets a line of their own
  expect(award('Top crafter')).toHaveTextContent('You placed 4th of 14 with 94 crafted');
  // A tie wider than the list says how many more share it
  expect(award('Top settler')).toHaveTextContent('samIndia1plot');
  expect(award('Top settler')).toHaveTextContent('and 10 more share first place');
  expect(award('Top defender')).toHaveTextContent('Nobody earned this one.');

  // While the tournament is played the server sends no awards and the page shows no card for them
  state.awards = [];
  await render('history');
  expect(container).not.toHaveTextContent('The awards');
  expect(container.querySelector('[aria-label="Awards you won"]')).toBeNull();
});

test('shows the invited player to their inviting leader', async () => {
  state.applications = [
    {
      id: 9,
      user_id: 99,
      username: 'new-player',
      tribe_id: 1,
      payer: 'personal',
      status: 'pending',
      kind: 'invitation',
    },
  ];
  await render('rosters');
  expect(container).toHaveTextContent('new-player is invited to United States');
  expect(container).not.toHaveTextContent('Fee now');
  // A leader finds players by username. The numeric user ID field is gone.
  expect(container.querySelector('[role="combobox"]')).toHaveAttribute('placeholder', 'Search by username');
  expect(container.querySelector('[name="user_id"]')).toBeNull();
});

describe('membership notifications', () => {
  const application = {
    id: 5,
    kind: 'application' as const,
    payer: 'personal' as const,
    status: 'pending',
    tribe_id: 1,
    user_id: 9,
    username: 'newcomer',
  };
  const tab = (text: string) =>
    Array.from(container.querySelectorAll('nav button')).find((entry) => entry.textContent?.startsWith(text))!;

  it('ignore legacy applications even for leaders', async () => {
    state.applications = [application, {...application, id: 6, user_id: 8, username: 'second'}];
    await render('work');

    expect(tab('Countries').querySelector('[role="status"]')).toBeNull();
    expect(tab('Overview').querySelector('[role="status"]')).toBeNull();
  });

  it('are not counted for a citizen who cannot answer them', async () => {
    state.tribes[0].leader_id = 2;
    state.applications = [application];
    await render('work');

    expect(tab('Countries').querySelector('[role="status"]')).toBeNull();
  });

  it('are counted on the overview while countries form, since the rosters are there then', async () => {
    state.tournament.status = 'upcoming';
    state.applications = [{...application, inviter_id: 2, kind: 'invitation', tribe_id: 2, user_id: 1}];
    state.diplomacy_unread = [{latest_message_id: 4, tribe_id: 2, unread_count: 3}];
    await render('home');

    const count = tab('Overview').querySelector('[role="status"]')!;
    expect(count).toHaveTextContent('4');
    expect(count).toHaveAttribute('aria-label', '3 unread diplomacy messages, 1 invitation waiting for your answer');
  });
});

test('puts the key to the ground away while a building is open, and says what the plot has no ground for', async () => {
  state.catalog.buildings.oil_well = {resource: 'oil', size: 2};
  state.catalog.land.oil_field = {price: 30, resource: 'oil'};
  state.catalog.recipes.farm = {inputs: {timber: 15}, seconds: 1800, facility: null};
  state.catalog.recipes.oil_well = {inputs: {timber: 15}, seconds: 1800, facility: null};
  // The plot is all grass, and holds one amount of wheat
  const wheat = {
    buildings: 1,
    capacity: 4800,
    draw: 20,
    gatherers: [],
    regrowth: 96,
    remaining: 3100,
    renewable: true,
    resource: 'wheat',
  };
  jest
    .mocked(getTribesPlot)
    .mockImplementation(async (_tournament, plotId) => ({...plotDetail(plotId, [farm]), supplies: [wheat]}));
  await render('world');
  const ground = () => container.querySelector('[aria-label="What the ground holds"]');
  expect(ground()).toHaveTextContent('Wheat3,100 of 4,800Grows back 96 an hour256 tiles1 farm·20 an hour taken');
  // The plot has no oil field, so it has no place for an oil well, though storage has the timber for one
  expect(menuCard('Oil well')).toHaveAttribute(
    'aria-label',
    "Oil well: 2 by 2 tiles, 30m, costs 15 timber. No oil in this plot's ground.",
  );
  expect(menuCard('Oil well')).toHaveAttribute('aria-disabled', 'true');
  expect(menuCard('Oil well')).toHaveTextContent("No oil in this plot's ground.");
  await act(async () => menuCard('Oil well').click());
  expect(map('Plot map: choose')).toBeNull();
  expect(menuCard('Farm')).toHaveAttribute('aria-disabled', 'false');
  // The farm opens under the map in place of the build menu, and the key to the ground makes way for it
  await act(async () => entity('Farm').click());
  expect(openBuilding('Farm')).not.toBeNull();
  expect(ground()).toBeNull();
  // Closing it brings back the key and the build menu
  await act(async () => button('Close').click());
  expect(openBuilding('Farm')).toBeNull();
  expect(ground()).toHaveTextContent('Wheat3,100 of 4,800Grows back 96 an hour256 tiles');
  expect(menuCard('Farm')).toBeDefined();
});

// Sections are opened the way a player opens them, so the page underneath is not started afresh
const open = async (section: string) =>
  act(async () =>
    Array.from(container.querySelectorAll<HTMLElement>('nav button, nav a'))
      .find((entry) => entry.textContent?.trim() === section)!
      .click(),
  );
// Another visit to the page at an address of its own, as from a link
const visit = async (section: string) => {
  await act(async () => root.unmount());
  root = createRoot(container);
  await render(section);
};

test('opens the maps again where the player left them, and follows a link over that', async () => {
  servePlots();
  await render('world');
  expect(container).toHaveTextContent('Plot 1, 1');
  await pick('World map', ['ArrowRight']);
  expect(container).toHaveTextContent('Plot 2, 1');
  await act(async () => button('Production').click());
  await open('Inventory');
  expect(map('World map')).toBeNull();
  await open('World');
  expect(container).toHaveTextContent('Plot 2, 1');
  expect(button('Production')).toHaveAttribute('aria-pressed', 'true');
  await visit('world?plot=1');
  expect(container).toHaveTextContent('Plot 1, 1');
  // The build menu is for the country's own land, so a link to it leaves another plot for the capital
  await pick('World map', ['ArrowRight']);
  expect(container).toHaveTextContent('Plot 2, 1');
  await visit('world?build=any');
  expect(container).toHaveTextContent('Plot 1, 1');
});

test('lights up the plots with a resource or a kind of building, and says what it found', async () => {
  state.plots[0] = {...state.plots[0], buildings: ['farm'], resources: {wheat: 12}};
  state.plots[1] = {...state.plots[1], resources: {wheat: 3}};
  servePlots();
  await render('world');
  const found = () => container.querySelector('[aria-label="Light up the map"] [role="status"]');
  expect(found()).toHaveTextContent('Choose a resource or a kind of building');
  await act(async () => button('Wheat').click());
  expect(found()).toHaveTextContent('Wheat on 2 plots: 1 yours · 1 unclaimed, 1 next to you');
  await act(async () => button('Production').click());
  expect(button('Wheat')).toHaveAttribute('aria-pressed', 'false');
  expect(found()).toHaveTextContent('Production on 1 plot: 1 yours');
  await act(async () => button('Weapons').click());
  expect(found()).toHaveTextContent('Weapons: on none of the world’s plots yet.');
  // Pressing the one that is lit puts it out
  await act(async () => button('Weapons').click());
  expect(button('Weapons')).toHaveAttribute('aria-pressed', 'false');
  expect(found()).toHaveTextContent('Choose a resource or a kind of building');
});

test('shows who builds what over the map, and opens a teammate’s site from there', async () => {
  state.jobs = [
    {
      ...fullQueue,
      building_id: 21,
      destination: null,
      end_at: '2026-12-10T12:30:00Z',
      id: 31,
      item: 'house',
      kind: 'build',
      plot_id: 1,
      start_at: '2026-12-10T11:30:00Z',
      user_id: 2,
    },
  ];
  servePlots({1: [{...house, id: 21, status: 'constructing'}]});
  await render('world');
  expect(entity('House')).toHaveTextContent('Queued by alex · done around');
  const work = container.querySelector('[role="group"][aria-label="Work"]')!;
  expect(work).toHaveTextContent('Your queueNothing queued.');
  expect(work).toHaveTextContent('Under construction · 1House by alex, done');
  await act(async () => work.querySelectorAll('button')[1].click());
  const panel = () => document.querySelector<HTMLElement>('[role="dialog"]');
  expect(panel()).toHaveTextContent('Queued by alex · Capital');
  await act(async () => panel()!.querySelector<HTMLElement>('[aria-label="Show House on the map"]')!.click());
  expect(panel()).toBeNull();
  expect(openBuilding('House')).toHaveTextContent('Queued by alex');
  // Escape puts the panel away and leaves the map as it was
  await act(async () => work.querySelectorAll('button')[0].click());
  expect(panel()).not.toBeNull();
  await press(panel()!, ['Escape']);
  expect(panel()).toBeNull();
  expect(openBuilding('House')).not.toBeNull();
});
