import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTribesPlot} from 'api/tribes';
import {TribesBuilding, TribesJob, TribesPlotDetail, TribesState} from 'types/tribes';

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
  Array.from(container.querySelectorAll('button[aria-pressed]')).find((entry) =>
    entry.textContent?.startsWith(name),
  ) as HTMLButtonElement;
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
    refresh: jest.fn(),
    retry: jest.fn(),
    retrying: false,
    state,
    unconfirmed: false,
    uploadEmblem: jest.fn(),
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

test('keeps tournament navigation and shows country food, shelter and storage', async () => {
  state.tribes[0].food = 100;
  state.jobs = [fullQueue];
  await render();
  expect(container).toHaveTextContent('Feed your citizens. Build your country.');
  expect(container).toHaveTextContent('Shelter2of 4 beds taken');
  expect(container).toHaveTextContent('Lasts 10 days at 10 a day, past the final battle.');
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
  expect(terms('India')).toEqual(['Shelter', 'Fee to join']);
  expect(countries()).not.toHaveTextContent(/Voting open|Not elected yet|Only the organizer can add/);
  expect(
    occurrences('Leaders are elected when voting closes at kickoff. Until then, only the organizer adds citizens.'),
  ).toBe(1);
  expect(button('Apply to move here')).toBeUndefined();
  state.viewer!.id = 99;
  state.viewer!.tribe_id = null;
  await render('rosters');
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
  expect(terms('United States')).toEqual(['Leader', 'Shelter', 'Fee to join']);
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
  expect(Array.from(payers[0].options).map((option) => option.textContent)).toEqual(['My wallet', 'India’s treasury']);
  expect(container).toHaveTextContent('Who pays the 20 TNB fee?');
  await change(payers[0], 'tribe');
  await submit('Send application');
  expect(action).toHaveBeenCalledWith('apply_join', {tribe_id: 2, payer: 'tribe'});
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
  expect(countries()).toHaveTextContent('No free beds right now.');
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
  expect(button('Save position and target')).toBeUndefined();
  expect(button('Show range')).toBeDefined();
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
  await render('military');
  expect(container).toHaveTextContent('In the country armory · awaiting leader placement');
  expect(button('Deploy from armory')).toBeUndefined();
  expect(container.querySelector('[name="plot_id"]')).toBeNull();
  expect(container.querySelector('[name="tile_x"]')).toBeNull();
  await submit('Queue weapon');
  expect(action).toHaveBeenCalledWith('queue_job', {kind: 'craft', item: 'catapult', quantity: 1, source: 'tribe'});
});

test('lets the leader deploy an armory weapon onto a concrete footprint', async () => {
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
  await render('military');
  await change(container.querySelector('[name="plot_id"]')!, '1');
  await change(container.querySelector('[name="tile_x"]')!, '4');
  await change(container.querySelector('[name="tile_y"]')!, '6');
  await submit('Deploy from armory');
  expect(action).toHaveBeenCalledWith('deploy', {unit_id: 5, plot_id: 1, tile_x: 3, tile_y: 5, target_id: null});
});

test('opens a plot from the world map and queues a footprint chosen on the plot map', async () => {
  state.plots.push({id: 3, x: 0, y: 1, terrain: 'land', tribe_id: 1, country_code: 'US', price: 0, buildings: []});
  state.tribes[0].inventory = {timber: 20, stone: 20, bread: 8};
  servePlots();
  await render('world');
  // The capital is open from the start
  expect(getTribesPlot).toHaveBeenCalledTimes(1);
  await act(async () => map('World map').focus());
  // The keyboard cursor starts on the open plot, and the plot below it is opened from the world map
  expect(container).toHaveTextContent('Land (1, 1): United States, your country');
  await press(map('World map'), ['ArrowDown', 'Enter']);
  expect(getTribesPlot).toHaveBeenCalledTimes(2);
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 3, expect.any(AbortSignal));
  expect(container).toHaveTextContent('Plot 1, 2');
  expect(Array.from(container.querySelectorAll('option')).map((entry) => entry.value)).not.toContain('catapult');
  // The plot map's cursor starts in the middle of the plot, and the arrow keys follow its rows and columns
  await pick('Plot map', [...repeat('ArrowLeft', 6), ...repeat('ArrowUp', 5)]);
  expect(container).toHaveTextContent('Tile 3, 4: Grass');
  await act(async () => button('Build here').click());
  expect(container).toHaveTextContent('Top-left tile: 3, 4. The footprint is free.');
  // The tile fields follow the spot chosen on the map
  expect(field('column')).toHaveValue(3);
  expect(field('row')).toHaveValue(4);
  // "Build here" is gone with the tile card, so the focus moves on to the order it prepared
  expect(button('Queue construction')).toHaveFocus();
  expect(button('Queue construction')).not.toBeDisabled();
  await act(async () => button('Queue construction').click());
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
});

test('prevents overlapping footprints and offers no demolition for a completed house', async () => {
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
  expect(container).toHaveTextContent('Permanent shelter. This house cannot be demolished.');
  // Placing a new house over the old one is refused before anything is sent
  await act(async () => button('Choose a spot').click());
  await pick('Plot map');
  expect(container).toHaveTextContent('Top-left tile: 1, 1. Part of this footprint is already built on.');
  expect(button('Queue construction')).toBeDisabled();
  expect(action).not.toHaveBeenCalled();
});

test('opens the viewer’s capital without a link and lists their plots to open', async () => {
  state.plots.push({id: 3, x: 0, y: 1, terrain: 'land', tribe_id: 1, country_code: 'US', price: 0, buildings: []});
  servePlots();
  await render('world');
  expect(getTribesPlot).toHaveBeenCalledTimes(1);
  expect(getTribesPlot).toHaveBeenCalledWith(1, 1, expect.any(AbortSignal));
  expect(button('Land (1, 1) Capital')).toHaveAttribute('aria-pressed', 'true');
  expect(button('Land (1, 2)')).toHaveAttribute('aria-pressed', 'false');
  await act(async () => button('Land (1, 2)').click());
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 3, expect.any(AbortSignal));
  expect(container).toHaveTextContent('Plot 1, 2');
  expect(button('Land (1, 1) Capital')).toHaveAttribute('aria-pressed', 'false');
  expect(button('Land (1, 2)')).toHaveAttribute('aria-pressed', 'true');
});

test('lists the capital first, and a large country’s other plots on request', async () => {
  // Eight plots in a row, with the capital in the middle
  state.plots = [
    ...state.plots.filter((entry) => entry.tribe_id !== 1),
    ...Array.from({length: 8}, (_, index) => ({
      id: 10 + index,
      x: index,
      y: 3,
      terrain: 'land',
      tribe_id: 1,
      country_code: 'US',
      price: 0,
      buildings: [],
    })),
  ];
  servePlots();
  await render('world');
  const listed = () =>
    Array.from(
      Array.from(container.querySelectorAll('h3'))
        .find((entry) => entry.textContent === 'Your country’s plots')!
        .nextElementSibling!.querySelectorAll('button'),
      (entry) => entry.textContent,
    );
  const first = ['Land (4, 4) Capital', 'Land (1, 4)', 'Land (2, 4)', 'Land (3, 4)', 'Land (5, 4)', 'Land (6, 4)'];
  expect(listed()).toEqual([...first, 'Show all 8 plots']);
  expect(button('Show all 8 plots')).toHaveAttribute('aria-expanded', 'false');
  await act(async () => button('Show all 8 plots').click());
  expect(listed()).toEqual([...first, 'Land (7, 4)', 'Land (8, 4)', 'Show fewer plots']);
  expect(button('Show fewer plots')).toHaveAttribute('aria-expanded', 'true');
  // Opening a plot leaves the list in its order
  await act(async () => button('Land (8, 4)').click());
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 17, expect.any(AbortSignal));
  expect(button('Land (8, 4)')).toHaveAttribute('aria-pressed', 'true');
  expect(listed()).toEqual([...first, 'Land (7, 4)', 'Land (8, 4)', 'Show fewer plots']);
});

test('keeps the plot button the player is on when a snapshot adds a plot to the list', async () => {
  // Eight plots in a row, with the capital in the middle
  const row = Array.from({length: 8}, (_, index) => ({
    id: 10 + index,
    x: index,
    y: 3,
    terrain: 'land',
    tribe_id: 1,
    country_code: 'US',
    price: 0,
    buildings: [],
  }));
  const others = state.plots.filter((entry) => entry.tribe_id !== 1);
  state.plots = [...others, ...row];
  servePlots();
  await render('world');
  const listed = () =>
    Array.from(
      Array.from(container.querySelectorAll('h3'))
        .find((entry) => entry.textContent === 'Your country’s plots')!
        .nextElementSibling!.querySelectorAll('button'),
      (entry) => entry.textContent,
    );
  await act(async () => button('Land (6, 4)').focus());
  // A claim finishes on a plot the world lists before the others, which would put it second
  const gained = {...row[3], id: 20, y: 2};
  state = {...state, plots: [...others, gained, ...row]};
  await render('world');
  const first = ['Land (4, 4) Capital', 'Land (1, 4)', 'Land (2, 4)', 'Land (3, 4)', 'Land (5, 4)', 'Land (6, 4)'];
  expect(listed()).toEqual([...first, 'Show all 9 plots']);
  expect(button('Land (6, 4)')).toHaveFocus();
  // Once the focus has left the list, the next snapshot puts it in its usual order
  await act(async () => button('Land (6, 4)').blur());
  state = {...state, plots: [...state.plots]};
  await render('world');
  expect(listed()).toEqual([
    'Land (4, 4) Capital',
    'Land (4, 3)',
    'Land (1, 4)',
    'Land (2, 4)',
    'Land (3, 4)',
    'Land (5, 4)',
    'Show all 9 plots',
  ]);
});

test('says when the open plot cannot be read, without moving the page, and Retry keeps the focus', async () => {
  const heading = () =>
    Array.from(container.querySelectorAll('h2')).find((entry) => entry.textContent === 'Land (1, 1)');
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
  expect(container).not.toHaveTextContent('Your country’s plots');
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
  await act(async () => button('Land (1, 2)').click());
  // The plot map is not drawn again from nothing, and no panel beside it mixes the two plots
  expect(map('Plot map')).toBe(frame);
  expect(frame.closest('[aria-busy="true"]')).not.toBeNull();
  expect(container).toHaveTextContent('Opening Land (1, 2)…');
  expect(container).not.toHaveTextContent('Build on this plot');
  await act(async () => arrive(plotDetail(3)));
  expect(map('Plot map')).toBe(frame);
  expect(frame.closest('[aria-busy="true"]')).toBeNull();
  expect(container).not.toHaveTextContent('Opening Land (1, 2)…');
  expect(container).toHaveTextContent('Build on this plot');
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

test('offers only what can stand on the plot’s ground and starts the list over on another plot', async () => {
  state.catalog.buildings.dock = {resource: 'fish', size: 3};
  state.plots[1] = {...state.plots[1], tribe_id: 1, country_code: 'US'};
  servePlots();
  await render('world');
  const select = () => container.querySelector('select') as HTMLSelectElement;
  const choices = () => Array.from(select().options, (entry) => entry.value);
  expect(choices()).toEqual(['house', 'farm', 'stone_wall']);
  await change(select(), 'farm');
  await act(async () => button('Sea (2, 1)').click());
  expect(choices()).toEqual(['dock']);
  expect(select()).toHaveValue('dock');
  await act(async () => button('Land (1, 1) Capital').click());
  expect(select()).toHaveValue('house');
});

test('places a footprint typed into the tile fields with the plot map’s fit check', async () => {
  state.tribes[0].inventory = {timber: 20, stone: 20, bread: 8};
  await render('world');
  await change(field('column'), '17');
  expect(container).toHaveTextContent('Tile columns and rows run from 1 to 16.');
  await change(field('column'), '16');
  await change(field('row'), '1');
  expect(container).toHaveTextContent('Top-left tile: 16, 1. The footprint must fit inside the plot.');
  expect(button('Queue construction')).toBeDisabled();
  await change(field('column'), '3');
  await change(field('row'), '4');
  expect(container).toHaveTextContent('Top-left tile: 3, 4. The footprint is free.');
  // The plot map shows the same footprint being placed
  expect(map('Plot map: choose where the house stands')).not.toBeNull();
  // A tile the plot does not have holds the order back, rather than sending the spot chosen before
  await change(field('row'), '0');
  expect(container).toHaveTextContent('Tile columns and rows run from 1 to 16.');
  expect(button('Queue construction')).toBeDisabled();
  await change(field('row'), '4');
  expect(button('Queue construction')).not.toBeDisabled();
  await act(async () => button('Queue construction').click());
  expect(action).toHaveBeenCalledWith(
    'queue_job',
    expect.objectContaining({item: 'house', plot_id: 1, tile_x: 2, tile_y: 3}),
  );
});

test('holds the order back while a tile field is cleared or mistyped, until a spot fills both again', async () => {
  state.tribes[0].inventory = {timber: 20, stone: 20, bread: 8};
  await render('world');
  await change(field('column'), '3');
  await change(field('row'), '4');
  expect(button('Queue construction')).not.toBeDisabled();
  // A cleared field no longer says where to build, although the plot map still shows the spot chosen before
  await change(field('column'), '');
  expect(container).toHaveTextContent('Enter both a tile column and a tile row.');
  expect(button('Queue construction')).toBeDisabled();
  await act(async () => button('Queue construction').click());
  expect(action).not.toHaveBeenCalled();
  // Choosing that same spot on the plot map writes it into both fields again
  await pick('Plot map');
  expect(field('column')).toHaveValue(3);
  expect(field('row')).toHaveValue(4);
  expect(container).toHaveTextContent('Top-left tile: 3, 4. The footprint is free.');
  expect(button('Queue construction')).not.toBeDisabled();
  // Choosing it again also replaces a tile the plot does not have
  await change(field('column'), '0');
  expect(container).toHaveTextContent('Tile columns and rows run from 1 to 16.');
  expect(button('Queue construction')).toBeDisabled();
  await press(map('Plot map'), ['Enter']);
  expect(field('column')).toHaveValue(3);
  expect(field('row')).toHaveValue(4);
  expect(container).toHaveTextContent('Top-left tile: 3, 4. The footprint is free.');
  expect(button('Queue construction')).not.toBeDisabled();
});

test('keeps a typed spot whose footprint would reach past the plot’s edge off the plot map', async () => {
  state.catalog.buildings.dock = {resource: 'fish', size: 3};
  state.plots[1] = {...state.plots[1], tribe_id: 1, country_code: 'US'};
  servePlots();
  await render('world?plot=2');
  await change(field('column'), '3');
  await change(field('row'), '4');
  expect(container).toHaveTextContent('Top-left tile: 3, 4. The footprint is free.');
  // A 3 × 3 dock from the last column and row would cover tiles the plot does not have
  await change(field('column'), '16');
  await change(field('row'), '16');
  expect(container).toHaveTextContent('Top-left tile: 16, 16. The footprint must fit inside the plot.');
  expect(button('Queue construction')).toBeDisabled();
  // The plot map keeps the spot chosen before, so its keyboard cursor stays on the plot
  await act(async () => map('Plot map').focus());
  expect(container).toHaveTextContent('Tile 4, 5: Water. Dock from tile 3, 4: fits here');
  expect(container).not.toHaveTextContent('Tile 17');
});

test('chooses a typed spot too near the edge for one building once a smaller one is picked', async () => {
  state.catalog.buildings.workshop = {resource: null, size: 3};
  state.tribes[0].inventory = {timber: 20, stone: 20, bread: 8};
  await render('world');
  const select = container.querySelector('select') as HTMLSelectElement;
  await change(select, 'workshop');
  await change(field('column'), '15');
  await change(field('row'), '15');
  expect(container).toHaveTextContent('Top-left tile: 15, 15. The footprint must fit inside the plot.');
  expect(button('Queue construction')).toBeDisabled();
  // A 2 × 2 house fits there
  await change(select, 'house');
  expect(field('column')).toHaveValue(15);
  expect(field('row')).toHaveValue(15);
  expect(container).toHaveTextContent('Top-left tile: 15, 15. The footprint is free.');
  expect(map('Plot map: choose where the house stands')).not.toBeNull();
  expect(button('Queue construction')).not.toBeDisabled();
});

test('keeps what was typed into the tile fields when another building is picked and the spot need not move', async () => {
  state.catalog.buildings.silo = {resource: null, size: 3};
  state.catalog.buildings.workshop = {resource: null, size: 3};
  await render('world');
  const select = container.querySelector('select') as HTMLSelectElement;
  await change(field('column'), '1');
  await change(field('row'), '4');
  // A tile the plot does not have stays in its field, and keeps holding the order back
  await change(field('column'), '17');
  await change(select, 'farm');
  expect(field('column')).toHaveValue(17);
  expect(container).toHaveTextContent('Tile columns and rows run from 1 to 16.');
  expect(button('Queue construction')).toBeDisabled();
  // So does a spot from which neither 3 × 3 building would fit
  await change(select, 'workshop');
  await change(field('column'), '15');
  expect(container).toHaveTextContent('Top-left tile: 15, 4. The footprint must fit inside the plot.');
  await change(select, 'silo');
  expect(field('column')).toHaveValue(15);
  expect(field('row')).toHaveValue(4);
  expect(container).toHaveTextContent('Top-left tile: 15, 4. The footprint must fit inside the plot.');
  expect(button('Queue construction')).toBeDisabled();
});

test('says why construction or an upgrade cannot be queued yet, in the order the server checks', async () => {
  state.catalog.recipes.farm = {inputs: {timber: 15}, seconds: 1800, facility: null};
  servePlots({1: [farm]});
  await render('world');
  await change(field('column'), '3');
  await change(field('row'), '4');
  // A free spot, but country storage holds no stone for a house
  expect(container).toHaveTextContent('Top-left tile: 3, 4. The footprint is free.');
  expect(container).toHaveTextContent('In country storage: Timber 20 · Stone 0');
  expect(container).toHaveTextContent('Country storage is short of 20 stone.');
  expect(button('Queue construction')).toBeDisabled();
  // An upgrade costs the farm's recipe once for each level it has
  await act(async () => entity('Farm').click());
  expect(container).toHaveTextContent('Upgrade: 2h 0m · 30 timber from country storage.');
  expect(container).toHaveTextContent('Country storage is short of 10 timber.');
  expect(button('Upgrade')).toBeDisabled();
  // The viewer's queue is now too full for more work. The server refuses that before it looks at the materials, so
  // that is the reason given, although the stone and the timber are still short.
  state = {...state, jobs: [fullQueue]};
  await render('world');
  expect(container).toHaveTextContent('Your queue is too full: the construction would end over 24 hours from now.');
  expect(container).toHaveTextContent('Your queue is too full: the upgrade would end over 24 hours from now.');
  expect(container).not.toHaveTextContent('Country storage is short of');
  expect(button('Queue construction')).toBeDisabled();
  expect(button('Upgrade')).toBeDisabled();
  expect(action).not.toHaveBeenCalled();
});

test('counts stone blocks and iron ingots in the plural in what building costs and what storage lacks', async () => {
  // The server's fortress, raised in a country workshop, and its stone wall
  state.catalog.defenses.fortress = 400;
  state.catalog.recipes.fortress = {inputs: {stone_block: 40, iron_ingot: 10}, seconds: 14400, facility: 'workshop'};
  state.catalog.recipes.stone_wall = {inputs: {stone_block: 10}, seconds: 1800, facility: null};
  state.tribes[0].inventory = {};
  await render('world');
  const select = container.querySelector('select') as HTMLSelectElement;
  // Bulk goods read as they always have
  expect(container).toHaveTextContent('2 × 2 tiles · 1h 0m · 20 timber, 20 stone');
  expect(container).toHaveTextContent('Country storage is short of 20 timber and 20 stone.');
  await change(select, 'fortress');
  expect(container).toHaveTextContent(
    '2 × 2 tiles · 4h 0m · 40 stone blocks, 10 iron ingots · Requires a country workshop',
  );
  expect(container).toHaveTextContent('Country storage is short of 40 stone blocks and 10 iron ingots.');
  await change(select, 'stone_wall');
  expect(container).toHaveTextContent('2 × 2 tiles · 30m · 10 stone blocks');
  expect(container).toHaveTextContent('Country storage is short of 10 stone blocks.');
  // A single stone block short reads in the singular
  state = {...state, tribes: [{...state.tribes[0], inventory: {stone_block: 9}}, ...state.tribes.slice(1)]};
  await render('world');
  expect(container).toHaveTextContent('Country storage is short of 1 stone block.');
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
  await act(async () => button('Land (1, 1) Capital').click());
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
  expect(container).toHaveTextContent('Permanent shelter. This house cannot be demolished.');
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
  expect(container).toHaveTextContent('Permanent shelter. This house cannot be demolished.');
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
  expect(container).toHaveTextContent('Permanent shelter. This house cannot be demolished.');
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
  await act(async () => button('Land (1, 1) Capital').click());
  await act(async () => entity('Catapult').click());
  expect(container).toHaveTextContent('80 damage · range 2 plots · No target');
});

test('warns before crafting more food than the silo can hold', async () => {
  state.tribes[0].storage!.food = {used: 100, capacity: 100};
  state.viewer!.inventory = {timber: 5, wheat: 8};
  await render('production');
  // The amount is the player's to type: nothing is filled in ahead of them
  expect(field('quantity').value).toBe('');
  await act(async () => (container.querySelector('[name="source"][value="personal"]') as HTMLInputElement).click());
  await change(field('quantity'), '2');
  expect(container).toHaveTextContent('No space left in the silo. What does not fit is lost.');
  await submit('Queue crafting');
  expect(action).toHaveBeenCalledWith('queue_job', {
    kind: 'craft',
    plot_id: 1,
    item: 'bread',
    quantity: 2,
    destination: 'tribe',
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

test('includes weapon footprint placement in a country order', async () => {
  state.listings = [
    {id: 7, kind: 'sell', item: 'catapult', quantity: 1, price: 20, user_id: 3, tribe_id: 2, account: 'tribe'},
  ];
  await render('market');
  expect(container.querySelector('[name="quantity-7"]')).toBeNull();
  await act(async () => button('Buy for United States').click());
  await act(async () => button('Add').click());
  await change(container.querySelector('[name="plot-7"]')!, '1');
  await change(container.querySelector('[name="column-7"]')!, '5');
  await change(container.querySelector('[name="row-7"]')!, '6');
  await submit('Buy');
  expect(action).toHaveBeenCalledWith('fill_listings', {
    account: 'tribe',
    orders: [{listing_id: 7, quantity: 1, plot_id: 1, tile_x: 4, tile_y: 5}],
  });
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
  expect(container).toHaveTextContent('new-player · Fee paid by the joining player');
});
