import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTribesPlot} from 'api/tribes';
import {TribesBuilding, TribesJob, TribesPlotDetail, TribesState, TribesUnit} from 'types/tribes';

import Tribes from './index';
import {testState} from './testState';
import {useTribes} from './useTribes';

jest.mock('react-redux', () => ({useSelector: () => ({id: 1})}));
jest.mock('selectors/state', () => ({getSelf: jest.fn()}));
jest.mock('store', () => ({store: {getState: () => ({authentication: {accessToken: null}})}}));
jest.mock('api/tribes', () => ({getTribesActivity: jest.fn(), getTribesMessages: jest.fn(), getTribesPlot: jest.fn()}));
jest.mock('./useTribes', () => ({useTribes: jest.fn(), errorMessage: () => 'Could not load plot.'}));
jest.mock('./art/HeroScene', () => () => null);
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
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
// The section that lists the countries other than the viewer's
const countries = () =>
  Array.from(container.querySelectorAll('h2'))
    .find((heading) => ['Countries', 'Other countries'].includes(heading.textContent ?? ''))!
    .closest('section')!;
// A country card in that section, found by the country's name
const card = (country: string) =>
  Array.from(countries().querySelectorAll('section')).find(
    (entry) => entry.querySelector('h2')?.textContent === country,
  )!;
// A country card's apply button, which opens the fee choice
const apply = (country: string) => card(country).querySelector('button[aria-expanded]') as HTMLButtonElement;
// The facts a country card lists, by label
const terms = (country: string) => Array.from(card(country).querySelectorAll('dt'), (term) => term.textContent);
const occurrences = (text: string) => container.textContent!.split(text).length - 1;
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
// A card in the armory, found by the name of what waits there
const armoryCard = (name: string) =>
  Array.from(container.querySelectorAll<HTMLButtonElement>('button[aria-label*=" in the armory."]')).find((entry) =>
    entry.getAttribute('aria-label')!.startsWith(`${name}:`),
  )!;
// An entry in the list of what the country has deployed
const deployedUnit = (id: number) => container.querySelector(`button[data-unit-id="${id}"]`) as HTMLButtonElement;
// A catapult as the snapshot lists it: in the armory unless told where it stands
const catapultUnit = (id: number, placed: Partial<TribesUnit> = {}): TribesUnit => ({
  controller_id: 1,
  id,
  item: 'catapult',
  plot_id: null,
  quantity: 1,
  size: 3,
  target_id: null,
  tribe_id: 1,
  valid_target_ids: [],
  x: null,
  y: null,
  ...placed,
});
// Makes the server keep what the leader deploys: each accepted order moves the weapon in the snapshot, and each plot
// is read with the weapons that stand on it
const keepDeployments = () => {
  action.mockImplementation(async (name: string, data: Record<string, number | null>) => {
    if (name !== 'deploy') return true;
    state.units = state.units.map((unit) =>
      unit.id === data.unit_id
        ? {
            ...unit,
            plot_id: data.plot_id ?? unit.plot_id,
            target_id: data.target_id,
            x: data.tile_x ?? unit.x,
            y: data.tile_y ?? unit.y,
          }
        : unit,
    );
    return true;
  });
  jest.mocked(getTribesPlot).mockImplementation(async (_tournament, plotId) =>
    plotDetail(
      plotId,
      state.units
        .filter((unit) => unit.plot_id === plotId)
        .map((unit) => ({
          ...farm,
          capacity: 0,
          id: unit.id,
          item: unit.item,
          rate: 0,
          size: unit.size,
          x: unit.x!,
          y: unit.y!,
        })),
    ),
  );
};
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
  expect(container).toHaveTextContent('Houses2of 4 taken');
  expect(container).toHaveTextContent('Lasts 10 days at 6 a day, past the final battle.');
  expect(container).toHaveTextContent('Warehouse');
  expect(container).toHaveTextContent('20 of 100 used');
  expect(button('Countries')).toBeDefined();
  // The map has a section of its own, which the overview links to
  expect(container.querySelector('[aria-label="World map"]')).toBeNull();
  expect(container.querySelector('[aria-label="Open World"]')).not.toBeNull();
});

test('links the work queue on the overview to Production, where work is queued', async () => {
  await render();
  expect(container).toHaveTextContent('Nothing in your queueGather or craft in Production');
  expect(button('Queue work')).toBeDefined();
  await act(async () => root.unmount());
  root = createRoot(container);
  await render('production');
  expect(container).toHaveTextContent('Nothing in your queueGather or craft below');
  expect(button('Queue work')).toBeUndefined();
});

test('titles the overview with the country over the landscape, and opens every other section with one line', async () => {
  await render();
  // The country names the page. The game and the tournament are the small line above it.
  expect(container.querySelectorAll('h1')).toHaveLength(1);
  expect(container.querySelector('h1')).toHaveTextContent(/^United States$/);
  expect(container.querySelector('header')).toHaveTextContent('Tribes·Country Cup·Day 1 of 7United States');
  expect(container.querySelector('[aria-label="Tournament timeline"]')).not.toBeNull();
  expect(container.querySelector('[role="timer"]')).toHaveAccessibleName(/^6 days, 12 hours/);
  await act(async () => root.unmount());
  root = createRoot(container);
  await render('production');
  expect(container.querySelectorAll('h1')).toHaveLength(1);
  expect(container.querySelector('h1')).toHaveTextContent(/^United States$/);
  expect(container.querySelector('header')).toHaveTextContent(
    'United StatesCountry Cup · Day 1 of 7Final battle in6d 12h 00mWallet1,000 TNBTreasury200 TNB',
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
    'Country CupTribes · Day 1 of 7Final battle in6d 12h 00mCountries2Wallet1,000 TNB',
  );
  expect(container.querySelector('header')).not.toHaveTextContent('Treasury');
});

test('keeps the lobby and the battle report under the landscape, and says when the battle was fought', async () => {
  state.tournament.status = 'upcoming';
  state.server_time = '2026-12-09T22:30:00Z';
  await render('rosters');
  expect(container.querySelector('[aria-label="Tournament timeline"]')).not.toBeNull();
  await act(async () => root.unmount());
  root = createRoot(container);
  await render('inventory');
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
  expect(container.querySelector('header')).toHaveTextContent('Country Cup · Tournament completeFinal battle fought');
  expect(container.querySelector('header')).not.toHaveTextContent('Final battle in');
});

test('keeps the page header quiet until the tournament is known, without a name that is about to change', async () => {
  const game = jest.mocked(useTribes).getMockImplementation()!;
  jest.mocked(useTribes).mockImplementation((...args) => ({...game(...args), loading: true, state: null}));
  await render();
  expect(container.querySelector('h1')).toHaveTextContent(/^Tribes$/);
  expect(container.querySelector('h1 .sr-only')).not.toBeNull();
  await act(async () => root.unmount());
  root = createRoot(container);
  await render('production');
  expect(container.querySelector('h1 .sr-only')).not.toBeNull();
  expect(container.querySelector('[role="timer"]')).toBeNull();
  await act(async () => root.unmount());
  root = createRoot(container);
  // A tournament that could not be read still gets a title
  jest.mocked(useTribes).mockImplementation((...args) => ({...game(...args), loading: false, state: null}));
  await render('production');
  expect(container.querySelector('h1')).toHaveTextContent(/^Tribes$/);
  expect(container.querySelector('h1 .sr-only')).toBeNull();
  expect(container.querySelector('header')).toHaveTextContent('TribesMultiplayer strategy tournaments');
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
    await render('production');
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
    await act(async () => button('Production').click());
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

test('shows the shared election schedule once and the setup rule once above the country cards', async () => {
  state.tournament.status = 'upcoming';
  state.tournament.starts_at = '2026-12-11T00:00:00Z';
  state.tribes.forEach((country) => {
    country.leader_id = null;
    country.elections = [{id: 1, closed: false, opens_at: '2026-12-09T00:00:00Z', closes_at: '2026-12-11T00:00:00Z'}];
  });
  await render('rosters');
  // A citizen follows the schedule on their own ballot, so the other countries' cards do not repeat it
  expect(terms('India')).toEqual(['Houses', 'Fee to join']);
  expect(countries()).not.toHaveTextContent(/Voting open|Not elected yet|Only the organizer can add/);
  expect(occurrences('Applications open at kickoff, ')).toBe(1);
  expect(occurrences('once each country has elected its leader. Until then, the organizer places players.')).toBe(1);
  expect(button('Apply to move here')).toBeUndefined();
  state.viewer!.id = 99;
  state.viewer!.tribe_id = null;
  await render('rosters');
  // Someone without a country is told how players get one at each stage, and that this stage has no sign-up form
  expect(container.querySelector('[aria-label="How to become a citizen"]')).toHaveTextContent(
    'Before kickoff: the organizer places players',
  );
  expect(occurrences('The organizer places you before kickoff.')).toBe(1);
  expect(container).toHaveTextContent('From kickoff: apply yourself, or be invited');
  // Without a ballot of their own, the viewer sees the schedule once, above the cards
  expect(occurrences('Voting open')).toBe(1);
  expect(occurrences('Voting closes at kickoff')).toBe(1);
  expect(container).toHaveTextContent('Every country votes on this schedule.');
  expect(countries()).not.toHaveTextContent(/Voting open|Not elected yet/);
});

test('opens the fee choice for one country at a time and closes it once the application is sent', async () => {
  state.viewer!.id = 99;
  state.viewer!.tribe_id = null;
  await render('rosters');
  expect(terms('United States')).toEqual(['Leader', 'Houses', 'Fee to join']);
  expect(apply('United States')).toHaveTextContent('Apply to join');
  expect(container.querySelector('[name="payer"]')).toBeNull();
  await act(async () => apply('United States').click());
  expect(apply('United States')).toHaveAttribute('aria-expanded', 'true');
  await act(async () => apply('India').click());
  expect(apply('United States')).toHaveAttribute('aria-expanded', 'false');
  expect(apply('India')).toHaveAttribute('aria-expanded', 'true');
  const payers = container.querySelectorAll<HTMLSelectElement>('[name="payer"]');
  expect(payers).toHaveLength(1);
  expect(document.getElementById(apply('India').getAttribute('aria-controls')!)).toContainElement(payers[0]);
  expect(Array.from(payers[0].options).map((option) => option.textContent)).toEqual([
    'My wallet · 1,000 TNB',
    'India’s treasury',
  ]);
  expect(container).toHaveTextContent('Who pays the 20 TNB fee?');
  await change(payers[0], 'tribe');
  await submit('Send application');
  // The fee on screen travels with the application, so the applicant is never charged more without agreeing again
  expect(action).toHaveBeenCalledWith('apply_join', {max_fee: 20, tribe_id: 2, payer: 'tribe'});
  expect(container.querySelector('[name="payer"]')).toBeNull();
  expect(apply('India')).toHaveAttribute('aria-expanded', 'false');
});

test('says once why the viewer cannot apply, and on a card only when that country is full', async () => {
  state.viewer!.id = 2;
  await render('rosters');
  expect(button('Apply to move here')).not.toBeDisabled();
  state.tribes[1].shelter = 1;
  await render('rosters');
  expect(button('Apply to move here')).toBeDisabled();
  expect(countries()).toHaveTextContent('No free houses right now.');
  state.applications = [
    {id: 9, user_id: 2, username: 'alex', tribe_id: 2, payer: 'personal', status: 'pending', kind: 'application'},
  ];
  await render('rosters');
  expect(button('Apply to move here')).toBeUndefined();
  expect(occurrences('You have an open application to India. Cancel it to apply somewhere else.')).toBe(1);
  state.viewer!.id = 1;
  state.applications = [];
  await render('rosters');
  expect(button('Apply to move here')).toBeUndefined();
  expect(occurrences('until another citizen is elected')).toBe(1);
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

test('only the leader can remove members and manage weapon targets', async () => {
  state.viewer!.id = 2;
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
      target_id: null,
      valid_target_ids: [2],
    },
  ];
  await render('military');
  expect(container).toHaveTextContent('Build together. The leader aims.');
  expect(button('Move')).toBeUndefined();
  expect(button('Set target')).toBeUndefined();
  expect(map('Plot map')).toBeNull();
  expect(getTribesPlot).not.toHaveBeenCalled();
  // A member sees what is missing and who can settle it, and can still select the weapon to see its range
  expect(container).toHaveTextContent('Catapult has no target. Its 80 damage will not count until maya aims it.');
  expect(deployedUnit(5)).toHaveTextContent('CatapultCapital · tile 5, 5No target');
  expect(button('Aim')).toBeUndefined();
  expect(button('Aim at India')).toBeUndefined();
});

test('lets a member manufacture weapons without choosing a deployed footprint', async () => {
  state.viewer!.id = 2;
  state.units = [
    {
      id: 5,
      tribe_id: 1,
      controller_id: 1,
      item: 'catapult',
      quantity: 1,
      plot_id: null,
      x: null,
      y: null,
      size: 3,
      target_id: null,
      valid_target_ids: [],
    },
  ];
  // The country has the workshop and the lumber a catapult takes
  state.plots[0].buildings = ['workshop'];
  state.tribes[0].inventory = {lumber: 20};
  await render('military');
  expect(container).toHaveTextContent('1 catapult waits for maya to place it. It does not fight until then.');
  expect(armoryCard('Catapult')).toBeUndefined();
  expect(map('Plot map')).toBeNull();
  expect(container).toHaveTextContent('Waits in the country armory until the leader places it.');
  await submit('Queue weapon');
  expect(action).toHaveBeenCalledWith('queue_job', {kind: 'craft', item: 'catapult', quantity: 1, source: 'tribe'});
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
    await act(async () => button('Production').click());
    expect(notices()).not.toHaveTextContent('Not enough lumber');
    // The same refusal is shown again when it happens again, and goes away by itself
    jest.mocked(useTribes).mockImplementation(game);
    await render('production');
    jest.mocked(useTribes).mockImplementation((...args) => ({
      ...game(...args),
      error: 'Not enough lumber in your pack.',
    }));
    await render('production');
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
    await act(async () => button('Production').click());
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

test('hands the leader a weapon picked from the armory and places it where the keyboard cursor stands', async () => {
  state.units = [catapultUnit(5)];
  keepDeployments();
  await render('military');
  // The capital is open from the start, and nothing is asked about tiles or plots
  expect(getTribesPlot).toHaveBeenCalledWith(1, 1, expect.any(AbortSignal));
  expect(container.querySelector('[name="plot_id"], [name="tile_x"], [name="tile_y"]')).toBeNull();
  expect(container).toHaveTextContent('Nothing is deployed yet.');
  expect(armoryCard('Catapult')).toHaveAttribute(
    'aria-label',
    'Catapult: 3 × 3 tiles, 80 damage, range 2 plots. 1 in the armory.',
  );
  // A card picked with the keyboard hands the catapult to the plot map, whose cursor starts in the middle of the plot
  await act(async () => armoryCard('Catapult').click());
  expect(armoryCard('Catapult')).toHaveAttribute('aria-pressed', 'true');
  expect(map('Plot map: choose where the catapult stands')).toHaveFocus();
  expect(container).toHaveTextContent('Tile 9, 9: Grass. Catapult from tile 8, 8: fits here');
  expect(container).toHaveTextContent('Enter places it here.');
  expect(container).not.toHaveTextContent('Hold Shift');
  expect(container).toHaveTextContent('Placing the catapult');
  expect(container).toHaveTextContent('No other country is within 2 plots of this plot.');
  await press(map('Plot map'), ['ArrowLeft', 'Enter']);
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('deploy', {plot_id: 1, target_id: null, tile_x: 6, tile_y: 7, unit_id: 5});
  // Nothing is left in hand or in the armory, and the catapult is open where it stands
  expect(map('Plot map: choose')).toBeNull();
  expect(armoryCard('Catapult')).toBeUndefined();
  expect(container).toHaveTextContent('The armory is empty.');
  expect(deployedUnit(5)).toHaveAttribute('aria-pressed', 'true');
  expect(deployedUnit(5)).toHaveTextContent('CatapultCapital · tile 7, 8');
  expect(button('Move')).toBeDefined();
});

test('shows one card for the armory’s weapons of a kind, and takes the next one while Shift is held', async () => {
  state.units = [catapultUnit(5), catapultUnit(6)];
  keepDeployments();
  await render('military');
  expect(armoryCard('Catapult')).toHaveTextContent('Catapult × 2');
  await act(async () => armoryCard('Catapult').click());
  expect(container).toHaveTextContent('Enter places it here. Hold Shift to place the next one.');
  await act(async () => {
    map('Plot map').dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'Enter', shiftKey: true}));
  });
  expect(action).toHaveBeenLastCalledWith('deploy', {plot_id: 1, target_id: null, tile_x: 7, tile_y: 7, unit_id: 5});
  // The second catapult is in hand, and it is the last
  expect(map('Plot map: choose where the catapult stands')).not.toBeNull();
  expect(armoryCard('Catapult')).toHaveAttribute('aria-pressed', 'true');
  expect(armoryCard('Catapult')).toHaveAttribute('aria-label', expect.stringContaining('1 in the armory.'));
  expect(container).not.toHaveTextContent('Hold Shift');
  // It cannot stand on the first one
  await press(map('Plot map'), ['Enter']);
  expect(action).toHaveBeenCalledTimes(1);
  expect(container).toHaveTextContent('Part of this footprint is already built on.');
  await press(map('Plot map'), [...repeat('ArrowRight', 3), 'Enter']);
  expect(action).toHaveBeenLastCalledWith('deploy', {plot_id: 1, target_id: null, tile_x: 10, tile_y: 7, unit_id: 6});
  expect(map('Plot map: choose')).toBeNull();
  // Escape puts a weapon back from anywhere on the page
  state.units = [...state.units, catapultUnit(7)];
  await render('military');
  await act(async () => armoryCard('Catapult').click());
  expect(map('Plot map: choose')).not.toBeNull();
  await act(async () => {
    document.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'Escape'}));
  });
  expect(map('Plot map: choose')).toBeNull();
  expect(armoryCard('Catapult')).toHaveAttribute('aria-pressed', 'false');
});

test('opens the plot a deployed weapon stands on, where the leader aims it and moves it over its own tiles', async () => {
  state.plots.push(
    {id: 3, x: 0, y: 1, terrain: 'land', tribe_id: 1, country_code: 'US', price: 0, buildings: []},
    {id: 4, x: 1, y: 1, terrain: 'land', tribe_id: 2, country_code: 'IN', price: 0, buildings: []},
  );
  state.units = [catapultUnit(5, {plot_id: 3, target_id: 2, valid_target_ids: [2], x: 4, y: 4})];
  keepDeployments();
  await render('military');
  expect(container).toHaveTextContent('Plot 1, 1');
  expect(deployedUnit(5)).toHaveTextContent('CatapultSouth land · tile 5, 5 · aimed at India');
  expect(button('Move')).toBeUndefined();
  await act(async () => deployedUnit(5).click());
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 3, expect.any(AbortSignal));
  expect(container).toHaveTextContent('Plot 1, 2');
  expect(container).toHaveTextContent('Aimed at India');
  // Only the countries in range are offered as targets
  expect(Array.from(field('target_id').querySelectorAll('option'), (option) => option.textContent)).toEqual([
    'No target',
    'India',
  ]);
  expect(field('target_id').value).toBe('2');
  await change(field('target_id'), '');
  await submit('Set target');
  expect(action).toHaveBeenLastCalledWith('deploy', {target_id: null, unit_id: 5});
  expect(container).toHaveTextContent('No target');
  expect(field('target_id').value).toBe('');
  await change(field('target_id'), '2');
  await submit('Set target');
  expect(action).toHaveBeenLastCalledWith('deploy', {target_id: 2, unit_id: 5});
  // Move picks it up. The keyboard cursor starts where it stands, and its own tiles are free for it.
  await act(async () => button('Move').click());
  expect(map('Plot map: choose where the catapult stands')).toHaveFocus();
  expect(container).toHaveTextContent('From this plot it reaches India.');
  expect(button('Leave it where it is')).toBeDefined();
  await press(map('Plot map'), [...repeat('ArrowRight', 2), 'Enter']);
  expect(action).toHaveBeenLastCalledWith('deploy', {plot_id: 3, target_id: 2, tile_x: 6, tile_y: 4, unit_id: 5});
  expect(map('Plot map: choose')).toBeNull();
  expect(deployedUnit(5)).toHaveTextContent('CatapultSouth land · tile 7, 5 · aimed at India');
  // Leaving it where it is sends nothing
  await act(async () => button('Move').click());
  await act(async () => button('Leave it where it is').click());
  expect(action).toHaveBeenCalledTimes(3);
  expect(map('Plot map: choose')).toBeNull();
});

test('carries a weapon in hand to another of the country’s plots, and clears a target that is out of range there', async () => {
  state.plots.push(
    {id: 3, x: 0, y: 1, terrain: 'land', tribe_id: 2, country_code: 'IN', price: 0, buildings: []},
    {id: 4, x: 2, y: 0, terrain: 'sea', tribe_id: null, price: 30, buildings: []},
    {id: 5, x: 3, y: 0, terrain: 'land', tribe_id: 1, country_code: 'US', price: 0, buildings: []},
  );
  state.units = [catapultUnit(5, {plot_id: 1, target_id: 2, valid_target_ids: [2], x: 4, y: 4})];
  keepDeployments();
  await render('military');
  await act(async () => deployedUnit(5).click());
  await act(async () => button('Move').click());
  expect(container).toHaveTextContent('From this plot it reaches India.');
  // Another country's plot is not a place for it, and it stays in hand
  await pick('World map', ['ArrowDown']);
  expect(container).toHaveTextContent('Weapons and defenses stand on your own country’s plots.');
  expect(container).toHaveTextContent('Plot 1, 1');
  // One of the country's own plots opens, three plots from India: too far for a catapult
  await pick('World map', ['ArrowUp', ...repeat('ArrowRight', 3)]);
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 5, expect.any(AbortSignal));
  expect(container).toHaveTextContent('Plot 4, 1');
  expect(container).toHaveTextContent('No other country is within 2 plots of this plot.');
  expect(container).toHaveTextContent(
    'It is aimed at India, which is out of range from this plot. Placing it here clears its target.',
  );
  await pick('Plot map');
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('deploy', {plot_id: 5, target_id: null, tile_x: 7, tile_y: 7, unit_id: 5});
  expect(deployedUnit(5)).toHaveTextContent('CatapultEast land · tile 8, 8');
  expect(deployedUnit(5)).not.toHaveTextContent('aimed at');
});

test('pins a weapon picked by a finger to a free spot, where Place deploys it and a refused order leaves it', async () => {
  state.units = [catapultUnit(5)];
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
  const pin = () => container.querySelector('[role="group"][aria-label="Place the catapult"]');
  try {
    servePlots();
    await render('military');
    // A press by a finger on the card, then the click that follows it
    await act(async () => {
      const down = new MouseEvent('pointerdown', {bubbles: true});
      Object.defineProperty(down, 'pointerType', {value: 'touch'});
      armoryCard('Catapult').dispatchEvent(down);
      armoryCard('Catapult').dispatchEvent(new MouseEvent('click', {bubbles: true, detail: 1}));
    });
    expect(pin()).not.toBeNull();
    expect(container).toHaveTextContent('Drag it into place, then tap Place.');
    action.mockResolvedValueOnce(false);
    await act(async () => (pin()!.querySelector('button') as HTMLButtonElement).click());
    expect(action).toHaveBeenLastCalledWith('deploy', {plot_id: 1, target_id: null, tile_x: 6, tile_y: 6, unit_id: 5});
    expect(pin()).not.toBeNull();
    keepDeployments();
    await act(async () => (pin()!.querySelector('button') as HTMLButtonElement).click());
    expect(action).toHaveBeenCalledTimes(2);
    expect(pin()).toBeNull();
    expect(deployedUnit(5)).toHaveTextContent('CatapultCapital · tile 7, 7');
  } finally {
    measured.mockRestore();
  }
});

test('opens the country’s sea for a war galley picked on land, and says so when the country holds none', async () => {
  state.catalog.units.war_galley = {damage: 60, range: 2, sea: true, size: 3};
  state.units = [{...catapultUnit(5), item: 'war_galley'}];
  servePlots();
  await render('military');
  expect(armoryCard('War galley')).toHaveAttribute('aria-disabled', 'true');
  expect(armoryCard('War galley')).toHaveTextContent('Needs a sea plot, and your country holds none.');
  await act(async () => armoryCard('War galley').click());
  expect(map('Plot map: choose')).toBeNull();
  // With a sea plot of its own, picking the galley opens that plot instead of the capital's land
  state.plots = state.plots.map((plot) => (plot.id === 2 ? {...plot, country_code: 'US', tribe_id: 1} : plot));
  await render('military');
  expect(armoryCard('War galley')).toHaveAttribute('aria-disabled', 'false');
  await act(async () => armoryCard('War galley').click());
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 2, expect.any(AbortSignal));
  expect(container).toHaveTextContent('Plot 2, 1');
  expect(map('Plot map: choose where the war galley stands')).not.toBeNull();
  expect(container).toHaveTextContent('War galley from tile 8, 8: fits here');
});

test('lists what is deployed kind by kind, and its pieces plot by plot whatever order the server sends them in', async () => {
  state.plots.push({id: 5, x: 3, y: 0, terrain: 'land', tribe_id: 1, country_code: 'US', price: 0, buildings: []});
  state.units = [
    catapultUnit(9, {plot_id: 5, x: 1, y: 1}),
    catapultUnit(7, {plot_id: 1, x: 8, y: 8}),
    catapultUnit(6, {plot_id: 1, x: 1, y: 1}),
  ];
  servePlots();
  await render('military');
  const pieces = () =>
    Array.from(container.querySelectorAll('button[data-unit-id]')).map((entry) => entry.getAttribute('data-unit-id'));
  // Three of a kind are one row, which says what they add up to and where they stand
  const kind = container.querySelector<HTMLButtonElement>('button[aria-expanded]')!;
  expect(kind).toHaveTextContent('Catapult × 3240 damage · Capital and East landNo targetShow tiles');
  expect(kind).toHaveAttribute('aria-expanded', 'false');
  expect(pieces()).toEqual([]);
  // The row's own button aims the first of them
  expect(button('Aim')).toHaveAttribute('aria-label', 'Aim the catapult');
  // Opened, the kind lists its pieces by where each stands
  await act(async () => kind.click());
  expect(kind).toHaveAttribute('aria-expanded', 'true');
  expect(kind).toHaveTextContent('Hide tiles');
  expect(pieces()).toEqual(['6', '7', '9']);
  expect(deployedUnit(6)).toHaveTextContent('CapitalTile 2, 2No target');
  expect(deployedUnit(9)).toHaveTextContent('East landTile 2, 2No target');
});

test('says at the top of Military what counts in the battle, and aims a weapon without a target from there', async () => {
  const wall = (id: number, x: number): TribesUnit => ({
    ...catapultUnit(id, {plot_id: 1, x, y: 0}),
    item: 'stone_wall',
  });
  state.plots.push({id: 4, x: 1, y: 1, terrain: 'land', tribe_id: 2, country_code: 'IN', price: 0, buildings: []});
  state.units = [
    catapultUnit(5, {plot_id: 1, target_id: 2, valid_target_ids: [2], x: 1, y: 1}),
    catapultUnit(6, {plot_id: 1, valid_target_ids: [2], x: 8, y: 8}),
    wall(7, 12),
    wall(8, 13),
  ];
  keepDeployments();
  await render('military');
  const strip = () => container.querySelector('[aria-label="Battle readiness"]')!;
  expect(strip()).toHaveTextContent('Attack160damage80 aimed at India · 80 not aimed');
  expect(strip()).toHaveTextContent('Defense200blocked2 pieces take that much off the damage aimed at you');
  expect(strip().querySelector('[role="status"]')).toHaveTextContent(
    'Catapult has no target. Its 80 damage will not count.',
  );
  // The list marks the same weapon under its kind, with weapons before defenses
  const kinds = Array.from(container.querySelectorAll('button[aria-expanded]'), (entry) => entry.textContent);
  expect(kinds).toEqual([
    'Catapult × 2160 damage · Capital1 no targetShow tiles',
    'Stone wall × 2200 defense · CapitalShow tiles',
  ]);
  // Only the weapons can be aimed. The button on the row opens the weapon where its target is chosen.
  expect(Array.from(container.querySelectorAll('button')).filter((entry) => entry.textContent === 'Aim')).toHaveLength(
    1,
  );
  await act(async () => button('Aim').click());
  expect(deployedUnit(6)).toHaveAttribute('aria-pressed', 'true');
  expect(field('target_id')).toHaveFocus();
  expect(field('target_id').value).toBe('');
  // It reaches one country only, so the strip aims it there in one press
  await act(async () => button('Aim at India').click());
  expect(action).toHaveBeenLastCalledWith('deploy', {target_id: 2, unit_id: 6});
  await render('military');
  expect(strip()).toHaveTextContent('Attack160damageall aimed at India');
  expect(strip().querySelector('[role="status"]')).toHaveTextContent(
    'Every weapon is placed and aimed. All of the attack counts.',
  );
  expect(button('Aim at India')).toBeUndefined();
  expect(button('Aim')).toBeUndefined();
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
  // The menu holds what is built in place. Weapons are deployed from the armory.
  expect(menu()).toEqual(['House', 'Farm', 'Stone wall']);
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
    quantity: 1,
    plot_id: 3,
    tile_x: 2,
    tile_y: 3,
    source: 'tribe',
    destination: 'tribe',
  });
  // Nothing is left in hand, and the new site is open with its progress and the way to cancel it
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'false');
  expect(map('Plot map: choose')).toBeNull();
  expect(entity('House')).toHaveAttribute('aria-pressed', 'true');
  expect(container).toHaveTextContent('Tile 3, 4 · 2 × 2');
  expect(container).toHaveTextContent('Under construction');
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
  expect(container).toHaveTextContent('A permanent home for one citizen. This house cannot be demolished.');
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
  expect(container).not.toHaveTextContent('Pick a building');
  await act(async () => arrive(plotDetail(3)));
  expect(map('Plot map')).toBe(frame);
  expect(frame.closest('[aria-busy="true"]')).toBeNull();
  expect(container).not.toHaveTextContent('Opening South land…');
  expect(container).toHaveTextContent('Pick a building');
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
  expect(menu()).toEqual(['House', 'Farm', 'Stone wall']);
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
  expect(menu()).toEqual(['House', 'Farm', 'Stone wall']);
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
    'The house needs 20 timber and 20 stone. Country storage has no timber and no stone.',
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
  state = {...state, jobs: [{...job, user_id: 1}]};
  await render('world');
  expect(container).toHaveTextContent('Cancelling returns its materials to where they came from.');
  // The site goes away with its card, and the focus moves to the list of what stands on the plot
  servePlots({1: []});
  await act(async () => {
    button('Cancel construction').focus();
    button('Cancel construction').click();
  });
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
  expect(action).toHaveBeenCalledWith('cancel_job', {job_id: 32});
  // The farm still stands, so its card stays and the plot is read again
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
  expect(entity('Farm')).toHaveAttribute('aria-pressed', 'true');
});

test('says on a card why it cannot be built yet, and why an upgrade cannot be queued, in the order the server checks', async () => {
  state.catalog.recipes.farm = {inputs: {timber: 15}, seconds: 1800, facility: null};
  servePlots({1: [farm]});
  await render('world');
  // Country storage holds the timber for a house but no stone, and the card says so
  expect(container.querySelector('[aria-label="In country storage"]')).toHaveTextContent('Timber20');
  expect(menuCard('House')).toHaveAttribute(
    'aria-label',
    'House: 2 by 2 tiles, 1h 0m, costs 20 timber and 20 stone. Short of 20 stone.',
  );
  expect(menuCard('House')).toHaveAttribute('aria-disabled', 'true');
  // The shortfall is said once, above the cards, with the way to end it. The card keeps to what a house is for.
  expect(menuNote()).toHaveTextContent('The house needs 20 timber and 20 stone. Country storage has no stone.');
  expect(menuCard('House')).toHaveTextContent('A home for one more citizen.');
  expect(menuCard('House')).not.toHaveTextContent('Short of');
  // Such a card puts nothing in hand
  await act(async () => menuCard('House').click());
  expect(menuCard('House')).toHaveAttribute('aria-pressed', 'false');
  expect(map('Plot map: choose')).toBeNull();
  // A farm costs only timber, which storage has
  expect(menuCard('Farm')).toHaveAttribute('aria-label', 'Farm: 2 by 2 tiles, 30m, costs 15 timber.');
  expect(menuCard('Farm')).toHaveAttribute('aria-disabled', 'false');
  // An upgrade costs the farm's recipe once for each level it has
  await act(async () => entity('Farm').click());
  expect(container).toHaveTextContent('Upgrade: 2h 0m · 30 timber from country storage.');
  expect(container).toHaveTextContent('Country storage is short of 10 timber.');
  expect(button('Upgrade')).toBeDisabled();
  // The viewer's queue is now too full for more work. The server refuses that before it looks at the materials, so
  // that is the reason given, although the stone and the timber are still short.
  state = {...state, jobs: [fullQueue]};
  await render('world');
  expect(menuNote()).toHaveTextContent('Your work queue is too full for the house.');
  expect(menuNote()).not.toHaveTextContent('short of');
  expect(menuCard('House')).toHaveAttribute('aria-label', expect.stringContaining('Your work queue is too full.'));
  expect(menuCard('House')).not.toHaveTextContent('Short of');
  expect(button('View your queue')).toBeDefined();
  expect(container).toHaveTextContent('Your queue is too full: the upgrade would end over 24 hours from now.');
  expect(container).not.toHaveTextContent('Country storage is short of');
  expect(button('Upgrade')).toBeDisabled();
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

test('sends a player from the build menu to gather what it is short of, with the form already on that material', async () => {
  // Stone can be gathered in this country, and its storage holds none. The player builds from their own pack.
  state.catalog.land.hills = {price: 30, resource: 'stone'};
  state.viewer!.inventory = {timber: 20};
  await render('world');
  await act(async () => container.querySelector<HTMLInputElement>('input[name="source"][value="personal"]')!.click());
  expect(menuNote()).toHaveTextContent('The house needs 20 timber and 20 stone. Your pack has no stone.');
  await act(async () => button('Gather stone').click());
  // Production opens with the gather form on stone, set to deliver to the pack the house would be built from
  const gather = Array.from(container.querySelectorAll('h2'))
    .find((heading) => heading.textContent === 'Gather resources')!
    .closest('section')!;
  expect(gather.querySelector<HTMLInputElement>('input[name="item"][value="stone"]')).toBeChecked();
  expect(gather.querySelector<HTMLInputElement>('input[name="destination"][value="personal"]')).toBeChecked();
});

test('counts stone blocks and iron ingots in the plural in what building costs and what storage lacks', async () => {
  // The server's fortress, raised in a country workshop, and its stone wall, which covers a single tile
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
  const building: TribesJob = {...fullQueue, item: 'workshop', kind: 'build', plot_id: 1, user_id: 2};
  state = {...state, jobs: [building], plots: [{...state.plots[0], buildings: ['workshop']}, state.plots[1]]};
  await render('world');
  expect(menuCard('Fortress')).toHaveTextContent('Needs a finished workshop.');
  // Once it stands, the fortress is short of its materials. A single stone block short reads in the singular.
  state = {...state, jobs: [], tribes: [{...state.tribes[0], inventory: {stone_block: 9}}, ...state.tribes.slice(1)]};
  await render('world');
  expect(named('Fortress')).toBe(
    'Fortress: 2 by 2 tiles, 4h 0m, costs 40 stone blocks and 10 iron ingots. Short of 31 stone blocks and 10 iron ingots.',
  );
  expect(named('Stone wall')).toBe('Stone wall: 1 tile, 30m, costs 10 stone blocks. Short of 1 stone block.');
  expect(menuNote()).toHaveTextContent(
    'Country storage is short of timber, stone, stone blocks and iron ingots for 3 of the 4 here.',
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
    'Costs 30 TNB from the treasury plus 20 stone, 2 stone blocks and 1 iron ingot from country storage, set aside ' +
      'until the claim completes.',
  );
  await pick('World map', ['ArrowLeft']);
  await act(async () => entity('Farm').click());
  expect(container).toHaveTextContent(
    'Upgrade: 1h 0m · 20 timber, 10 iron ingots, 1 stone block from country storage.',
  );
});

test('shows what claiming a neighbouring plot costs, why it cannot be claimed and who is claiming it', async () => {
  state.plots[1] = {...state.plots[1], claim_costs: {lumber: 20, stone: 20, bread: 10}, settlement_seconds: 7200};
  servePlots();
  await render('world?plot=2');
  expect(container).toHaveTextContent(
    'Costs 30 TNB from the treasury plus 20 lumber, 20 stone and 10 bread from country storage, set aside until ' +
      'the claim completes. Settling takes 2h 0m of your work queue.',
  );
  expect(container).toHaveTextContent('Treasury: 200 TNB · Lumber: 0 of 20 · Stone: 0 of 20 · Bread: 8 of 10');
  expect(container).toHaveTextContent('Country storage is short of 20 lumber, 20 stone and 2 bread.');
  expect(button('Claim this plot')).toBeDisabled();
  // Settling that does not fit the viewer's work queue is named first, as the server checks it before the materials
  state = {...state, jobs: [fullQueue]};
  await render('world?plot=2');
  expect(container).toHaveTextContent('Your queue is too full: the claim would end over 24 hours from now.');
  expect(container).not.toHaveTextContent('Country storage is short of');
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
  expect(button('Claim in progress')).toBeDisabled();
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
  // The demolition takes a while, and meanwhile the player opens the house
  const finish = holdNextAction();
  await act(async () => button('Demolish farm').click());
  await act(async () => {
    entity('House').focus();
    entity('House').click();
  });
  await finish(true);
  // The house stays open with the focus where the player put it, and the plot is read again
  expect(entity('House')).toHaveAttribute('aria-pressed', 'true');
  expect(entity('House')).toHaveFocus();
  expect(container).toHaveTextContent('A permanent home for one citizen. This house cannot be demolished.');
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
});

test('moves the focus to the list when a slow demolition takes away the entry the player tabbed to', async () => {
  servePlots({1: [farm, house]});
  await render('world');
  await act(async () => entity('Farm').click());
  await act(async () => button('Demolish · no refund').click());
  const finish = holdNextAction();
  await act(async () => button('Demolish farm').click());
  // The demolition takes a while. Meanwhile the player tabs on from the question, out of the farm's card, to the farm's
  // own entry in the list.
  await act(async () => nextStop(button('Demolish farm'))!.focus());
  expect(entity('Farm')).toHaveFocus();
  // The demolition goes through, and the plot read again holds only the house
  servePlots({1: [house]});
  await finish(true);
  // The farm's card and its entry are gone, and the focus is on the list rather than on the page
  expect(button('Demolish · no refund')).toBeUndefined();
  expect(entity('Farm')).toBeUndefined();
  expect(onThisPlot()).toHaveFocus();
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
});

test('keeps the house open and moves the focus to the list when a slow demolition takes away the entry the player went back to', async () => {
  servePlots({1: [farm, house]});
  await render('world');
  await act(async () => entity('Farm').click());
  await act(async () => button('Demolish · no refund').click());
  const finish = holdNextAction();
  await act(async () => button('Demolish farm').click());
  // The demolition takes a while. Meanwhile the player opens the house, which takes the farm's card away, and then goes
  // back to the farm's entry.
  await act(async () => entity('House').click());
  await act(async () => entity('Farm').focus());
  expect(button('Demolish · no refund')).toBeUndefined();
  // The demolition goes through, and the plot read again holds only the house
  servePlots({1: [house]});
  await finish(true);
  // The farm's entry is gone, so the focus moves to the list rather than to the page, and the house stays open
  expect(entity('Farm')).toBeUndefined();
  expect(onThisPlot()).toHaveFocus();
  expect(entity('House')).toHaveAttribute('aria-pressed', 'true');
  expect(container).toHaveTextContent('A permanent home for one citizen. This house cannot be demolished.');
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
  // The farm is no longer selected, so its card goes away at once, although its entry stays in the list until the plot
  // is read again. The focus moves to the list rather than staying on the page.
  expect(button('Demolish · no refund')).toBeUndefined();
  expect(entity('Farm')).toHaveAttribute('aria-pressed', 'false');
  expect(onThisPlot()).toHaveFocus();
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
  await act(async () => arrive(plotDetail(1, [house])));
  expect(entity('Farm')).toBeUndefined();
  expect(onThisPlot()).toHaveFocus();
});

test('leaves the focus on the page when a slow demolition comes back after the player opened the house with a click', async () => {
  servePlots({1: [farm, house]});
  await render('world');
  await act(async () => entity('Farm').click());
  await act(async () => button('Demolish · no refund').click());
  const finish = holdNextAction();
  await act(async () => button('Demolish farm').click());
  // The demolition takes a while. Meanwhile the player opens the house with a click that does not take the focus, as a
  // click on a button does not in Safari. The farm's card goes away with the question that had the focus, which leaves
  // the focus on the page.
  await act(async () => entity('House').click());
  expect(button('Demolish · no refund')).toBeUndefined();
  expect(document.body).toHaveFocus();
  // The demolition goes through, and the plot read again holds only the house
  servePlots({1: [house]});
  await finish(true);
  // The house stays open, and the focus stays where the player left it rather than jumping to the list
  expect(entity('House')).toHaveAttribute('aria-pressed', 'true');
  expect(container).toHaveTextContent('A permanent home for one citizen. This house cannot be demolished.');
  expect(entity('Farm')).toBeUndefined();
  expect(document.body).toHaveFocus();
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
});

test('leaves the focus on the house’s entry when the player tabbed on to it while a slow demolition was on its way', async () => {
  servePlots({1: [farm, house]});
  await render('world');
  await act(async () => entity('Farm').click());
  await act(async () => button('Demolish · no refund').click());
  const finish = holdNextAction();
  await act(async () => button('Demolish farm').click());
  // The demolition takes a while. Meanwhile the player tabs on, out of the farm's card and past the farm's entry, to the
  // house's entry, while the farm's card still shows.
  await act(async () => nextStop(entity('Farm'))!.focus());
  expect(entity('House')).toHaveFocus();
  expect(button('Demolish · no refund')).toBeDefined();
  // The demolition goes through, and the plot read again holds only the house
  servePlots({1: [house]});
  await finish(true);
  // The farm's card and entry are gone, and the focus stays where the player put it rather than moving to the list's
  // heading
  expect(button('Demolish · no refund')).toBeUndefined();
  expect(entity('Farm')).toBeUndefined();
  expect(entity('House')).toHaveFocus();
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
});

test('keeps another country’s target secret during the tournament', async () => {
  state.plots.push({id: 3, x: 2, y: 0, terrain: 'land', tribe_id: 2, country_code: 'IN', price: 0, buildings: []});
  const catapult = {item: 'catapult', quantity: 1, x: 4, y: 4, size: 3, valid_target_ids: []};
  // The server leaves another country's target out; the viewer's own weapon has none yet
  state.units = [
    {...catapult, id: 5, tribe_id: 1, controller_id: 1, plot_id: 1, target_id: null},
    {...catapult, id: 7, tribe_id: 2, controller_id: 3, plot_id: 3},
  ];
  const site = {item: 'catapult', x: 4, y: 4, size: 3, level: 1, capacity: 0, rate: 0, status: 'ready'};
  servePlots({1: [{...site, id: 5}], 3: [{...site, id: 7}]});
  await render('world?plot=3');
  await act(async () => entity('Catapult').click());
  expect(container).toHaveTextContent('80 damage · range 2 plots · Target classified');
  await pick('World map', ['ArrowLeft', 'ArrowLeft']);
  await act(async () => entity('Catapult').click());
  expect(container).toHaveTextContent('80 damage · range 2 plots · No target');
});

test('delivers crafted food to the player’s pack when the silo is full', async () => {
  state.tribes[0].storage!.food = {used: 100, capacity: 100};
  state.viewer!.inventory = {timber: 5, wheat: 8};
  await render('production');
  // The amount is the player's to type: nothing is filled in ahead of them
  expect(field('quantity').value).toBe('');
  await act(async () => (container.querySelector('[name="source"][value="personal"]') as HTMLInputElement).click());
  await change(field('quantity'), '2');
  // A full silo is not chosen ahead of a pack with room, so there is nothing to warn about
  expect(container).not.toHaveTextContent('would be lost');
  await submit('Queue crafting');
  expect(action).toHaveBeenCalledWith('queue_job', {
    kind: 'craft',
    plot_id: 1,
    item: 'bread',
    quantity: 2,
    destination: 'personal',
    source: 'personal',
  });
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
  await render('production');
  expect(container.querySelector('[aria-label="Move timber later"]')).toBeNull();
  expect(container.querySelector('[aria-label="Move coal later"]')).toBeNull();
  await act(async () => (container.querySelector('[aria-label="Move bread later"]') as HTMLButtonElement).click());
  expect(action).toHaveBeenCalledWith('move_job', {job_id: 11, before_job_id: null});
});

test('shows country damage to members and safe leader attribution in battle history', async () => {
  state.viewer!.id = 2;
  state.tournament.status = 'finished';
  const attacks = [
    {unit_id: 1, tribe_id: 1, target_id: 2, controller_id: 1, raw_damage: 80, effective_damage: 40},
    {unit_id: 2, tribe_id: 2, target_id: 1, controller_id: null, raw_damage: 80, effective_damage: 20},
  ];
  state.battle = {
    attacks,
    standings: [
      {
        tribe_id: 1,
        name: 'United States',
        outgoing: 40,
        incoming: 20,
        raw_incoming: 80,
        blocked: 60,
        defense: 60,
        score: 20,
        rank: 1,
        attacks: [attacks[1]],
      },
    ],
  };
  await render('history');
  expect(container).toHaveTextContent('Country’s effective damage40');
  expect(container).toHaveTextContent('Leader: maya');
  expect(container).toHaveTextContent('India · no elected leader');
  expect(container.querySelector('a[href="/profile/null"]')).toBeNull();
});

test('puts countries with equal scores on the same podium step', async () => {
  state.tournament.status = 'finished';
  const standing = (tribe_id: number, name: string, score: number, rank: number) => ({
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
      standing(1, 'United States', 0, 1),
      standing(2, 'India', 0, 1),
      standing(3, 'Brazil', 0, 1),
      standing(4, 'Canada', 0, 1),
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
  expect(container).toHaveTextContent('Your country rank#1tied');

  state.battle = {
    attacks: [],
    standings: [
      standing(1, 'United States', 40, 1),
      standing(2, 'India', 40, 1),
      standing(3, 'Brazil', -30, 3),
      standing(4, 'Canada', -50, 4),
    ],
  };
  await render('history');
  expect(step(1)).toHaveTextContent('United StatesIndiaTied at +40 net1');
  expect(step(2)).toBeNull();
  expect(step(3)).toHaveTextContent('Brazil-30 net3');
  expect(container).toHaveTextContent('Your country rank#1tied');
});

test('shows a nonmember applicant’s supplied username to the receiving leader', async () => {
  state.applications = [
    {
      id: 9,
      user_id: 99,
      username: 'new-player',
      tribe_id: 1,
      payer: 'personal',
      status: 'pending',
      kind: 'application',
    },
  ];
  await render('rosters');
  expect(container).toHaveTextContent('new-player wants to join United States');
  expect(container).toHaveTextContent('Fee now 40 TNB, paid from new-player’s wallet');
  // A leader finds players by username. The numeric user ID field is gone.
  expect(container.querySelector('[role="combobox"]')).toHaveAttribute('placeholder', 'Search by username');
  expect(container.querySelector('[name="user_id"]')).toBeNull();
});

describe('requests to join that wait for the player', () => {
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

  it('are counted on the Countries tab of their leader', async () => {
    state.applications = [application, {...application, id: 6, user_id: 8, username: 'second'}];
    await render('production');

    const count = tab('Countries').querySelector('[role="status"]')!;
    expect(count).toHaveTextContent('2');
    expect(count).toHaveAttribute('aria-label', '2 requests to join waiting for your answer');
    expect(tab('Overview').querySelector('[role="status"]')).toBeNull();
  });

  it('are not counted for a citizen who cannot answer them', async () => {
    state.tribes[0].leader_id = 2;
    state.applications = [application];
    await render('production');

    expect(tab('Countries').querySelector('[role="status"]')).toBeNull();
  });

  it('are counted on the overview while countries form, since the rosters are there then', async () => {
    state.tournament.status = 'upcoming';
    state.applications = [{...application, inviter_id: 2, kind: 'invitation', tribe_id: 2, user_id: 1}];
    state.diplomacy_unread = [{latest_message_id: 4, tribe_id: 2, unread_count: 3}];
    await render('home');

    const count = tab('Overview').querySelector('[role="status"]')!;
    expect(count).toHaveTextContent('4');
    expect(count).toHaveAttribute(
      'aria-label',
      '3 unread diplomacy messages, 1 request to join waiting for your answer',
    );
  });
});
