import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesPanelProps, TribesState} from 'types/tribes';

import {testState} from '../testState';

import Dashboard from './index';

// The overview is tested for what it adds. The panels it borrows have tests of their own.
jest.mock('../Activity', () => () => '[activity]');
jest.mock('../Messages', () => () => '[messages]');
jest.mock('../Workers', () => ({WorkerQueue: () => '[queue]'}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const go = jest.fn();

const buttonWith = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((button) => button.textContent?.includes(text))!;
const meter = (name: string) => container.querySelector(`[role="meter"][aria-label="${name}"]`)!;
const vital = (name: string) =>
  Array.from(container.querySelectorAll('article')).find((card) => card.querySelector('h3')?.textContent === name)!;
// What the button of each of the four cards says, and the address it opens
const moves = () =>
  ['Citizens', 'Meals', 'Land', 'Army'].map((name) => {
    const button = vital(name).querySelector('button')!;
    act(() => button.click());
    return [button.textContent, go.mock.calls[go.mock.calls.length - 1][0]];
  });

const render = async (state: TribesState = testState(), props: Partial<TribesPanelProps> = {}) =>
  act(async () => {
    root.render(
      <Dashboard
        act={jest.fn()}
        busy={false}
        canPlay
        go={go}
        now={Date.parse(state.server_time)}
        state={state}
        tribe={state.tribes[0]}
        {...props}
      />,
    );
  });

// A citizen who has already worked here, so the overview opens on the briefing and not on the welcome
const seasoned = () => {
  const state = testState();
  state.jobs = [
    {
      completed: 1,
      destination: 'tribe',
      end_at: '2026-12-10T11:00:00Z',
      id: 1,
      item: 'timber',
      kind: 'gather',
      plot_id: 1,
      quantity: 1,
      source: 'tribe',
      start_at: '2026-12-10T10:00:00Z',
      status: 'completed',
      tribe_id: 1,
      user_id: 1,
    },
  ];
  return state;
};

const lines = () => Array.from(container.querySelectorAll('ol > li')).map((item) => item.textContent);

// Gives the country its town: the buildings on the capital that goods and TNB move in and out at
const withTown = (state: TribesState) => {
  const site = {level: 1, plot_id: 1, status: 'ready', x: 0, y: 0};
  state.tribes[0].sites = {
    food_store: {...site, id: 12},
    furnace: null,
    shipping_depot: {...site, id: 14},
    treasury: {...site, id: 13},
    warehouse: {...site, id: 11},
    workshop: null,
  };
  return state;
};

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('shows citizens, meals, land and army, each with a button for the move that follows from it', async () => {
  const state = testState();
  state.plots[0].buildings = ['house', 'farm'];
  await render(state);

  expect(vital('Citizens')).toHaveTextContent('Every citizen can vote in an open election.');
  expect(vital('Citizens').querySelector('[aria-label="Citizens of your country"]')!.children).toHaveLength(2);
  expect(vital('Meals').textContent).toContain('8in the food store');
  expect(meter('Meals').getAttribute('aria-valuetext')).toBe(
    'Meals last about 1 day. The tournament ends in about 6 days.',
  );
  expect(vital('Land').textContent).toContain('1plot');
  expect(vital('Land').textContent).toContain('2 buildings on your land.');
  expect(vital('Land').querySelector('[aria-label="Buildings on your land"]')!.children).toHaveLength(2);
  expect(vital('Army').textContent).toContain('0weapons');
  expect(vital('Army').querySelector('[aria-label="No weapons or defenses yet"]')).not.toBeNull();

  expect(moves()).toEqual([
    ['Invite a player', 'rosters?invite=1'],
    ['Craft food', 'work?craft=bread'],
    ['Add a building', 'world?build=any'],
    ['Build a weapon', 'world?build=weapons'],
  ]);
});

test('names the move a figure calls for on its button, and opens the place it is made', async () => {
  const state = withTown(testState());
  state.tribes[0].shelter = 2;
  state.tribes[0].food = 0;
  state.tribes[0].hungry = true;
  state.viewer!.inventory = {bread: 5};
  state.units = [
    {
      controller_id: 1,
      id: 31,
      item: 'catapult',
      plot_id: 1,
      quantity: 1,
      size: 1,
      tribe_id: 1,
      x: 0,
      y: 0,
    },
  ];
  await render(state);

  expect(moves()).toEqual([
    ['Invite a player', 'rosters?invite=1'],
    // Meals are stored at the food store, which opens on the map
    ['Store your meals', 'world?plot=1&place=food_store'],
    ['Add a building', 'world?build=any'],
    ['Choose a target', 'world'],
  ]);
  // A card is not a link: pressing anywhere on it but its button goes nowhere
  go.mockClear();
  act(() => vital('Citizens').click());
  act(() => vital('Citizens').querySelector('h3')!.click());
  expect(go).not.toHaveBeenCalled();
  expect(vital('Citizens').querySelectorAll('button')).toHaveLength(1);
});

test('only offers a look around to someone who cannot play', async () => {
  const state = withTown(testState());
  state.tribes[0].shelter = 2;
  await render(state, {canPlay: false});

  expect(moves()).toEqual([
    ['See citizens', 'rosters'],
    ['See the food store', 'world?plot=1&place=food_store'],
    ['Open the map', 'world'],
    ['Open Military', 'military'],
  ]);
});

test('new citizens without shared access see personal work and voting without prompts to build or collect', async () => {
  const state = withTown(testState());
  state.viewer!.has_asset_access = false;
  state.tribes[0].leader_id = 2;
  state.tribes[0].members[0].has_asset_access = false;
  state.tribes[0].hungry = true;
  await render(state);
  expect(container).toHaveTextContent('Gather or craft using your own pack.');
  expect(container).not.toHaveTextContent('Gather, craft or build.');
  expect(container).toHaveTextContent('Every citizen can vote');
  expect(moves().map(([text]) => text)).toEqual([
    'See citizens',
    'See the food store',
    'Open the map',
    'Open Military',
  ]);
});

test('previews a large roster and sums up a long list of buildings', async () => {
  const state = testState();
  state.catalog.buildings = Object.fromEntries(
    ['house', 'farm', 'dock', 'food_store', 'quarry', 'furnace', 'workshop'].map((item) => [
      item,
      {resource: null, size: 2},
    ]),
  );
  state.plots[0].buildings = Object.keys(state.catalog.buildings);
  state.tribes[0].members.push(...Array.from({length: 5}, (_, id) => ({id: id + 10, username: 'citizen' + id})));
  await render(state);

  const citizens = vital('Citizens').querySelector('[aria-label="Citizens of your country"]')!;
  expect(citizens.children).toHaveLength(5);
  expect(citizens.lastElementChild).toHaveTextContent('+3');
  const buildings = vital('Land').querySelector('[aria-label="Buildings on your land"]')!;
  expect(buildings.children).toHaveLength(5);
  expect(buildings.lastElementChild!.textContent).toBe('+3and 3 more kinds');
});

test('shows the room left in the warehouse, the food store and the pack, with the way to each', async () => {
  const state = withTown(testState());
  state.tribes[0].storage = {food: {capacity: 100, used: 90}, materials: {capacity: 100, used: 120}};
  await render(state);

  const stores = Array.from(container.querySelectorAll('section[aria-labelledby]:has([role="meter"])')).map((store) => [
    store.querySelector('h3')!.textContent,
    store.querySelector('[role="meter"]')!.getAttribute('aria-valuetext'),
    store.querySelector('[role="meter"]')!.getAttribute('aria-valuenow'),
  ]);
  expect(stores).toEqual([
    ['Warehouse', '120 of 100 spaces used, 0 free', '100'],
    ['Food store', '90 of 100 spaces used, 10 free', '90'],
    ['My pack', '5 of 100 spaces used, 95 free', '5'],
  ]);
  expect(container.textContent).toContain('WarehouseFull');
  expect(container.textContent).toContain('Food storeNearly full');
  expect(container.textContent).toContain('United States · shared');
  expect(container.textContent).toContain('Yours alone');

  expect(container.textContent).toContain(
    'A full pack stops your gathering. A full warehouse or food store takes nothing more from buildings or packs.',
  );

  // A country store is opened where it stands on the map, and the pack on the Inventory page
  await act(async () => buttonWith('Open the warehouse').click());
  expect(go).toHaveBeenLastCalledWith('world?plot=1&place=warehouse');
  await act(async () => buttonWith('Open the food store').click());
  expect(go).toHaveBeenLastCalledWith('world?plot=1&place=food_store');
  await act(async () => buttonWith('Open your pack').click());
  expect(go).toHaveBeenLastCalledWith('inventory');
});

test('says the level each country store has reached', async () => {
  const state = testState();
  const site = {level: 1, plot_id: 1, status: 'ready', x: 0, y: 0};
  state.catalog.store_room = {food_store: 500, warehouse: 1000};
  state.tribes[0].sites = {
    food_store: {...site, id: 12},
    furnace: null,
    shipping_depot: {...site, id: 14},
    treasury: {...site, id: 13},
    warehouse: {...site, id: 11, level: 3},
    workshop: null,
  };
  state.tribes[0].storage = {food: {capacity: 500, used: 8}, materials: {capacity: 3000, used: 20}};
  await render(state);

  const owners = Array.from(container.querySelectorAll('section[aria-labelledby]:has([role="meter"])')).map(
    (store) => store.querySelector('h3')!.parentElement!.nextElementSibling!.textContent,
  );
  expect(owners).toEqual(['United States · shared · level 3', 'United States · shared · level 1', 'Yours alone']);
});

test('lists what needs the player now, the most pressing first, with the way to each', async () => {
  const state = seasoned();
  state.tribes[0].hungry = true;
  state.tribes[0].food = 0;
  await render(state);

  expect(container.querySelector('h2')!.textContent).toBe('United States · 2 things need you');
  expect(lines()).toEqual([
    '1Needs you now: Your citizens are hungry. The food store has no meals, so gathering runs at half speed, ' +
      'except for wheat and fish.Craft food',
    '2Needs you soon: You have no work queued. You do one job at a time. Idle hours never come back.Queue work',
    'Next move: Raise your first production building. Farms, mines and docks make goods while you are away.' +
      'Open the map',
  ]);
  expect(vital('Meals').textContent).toContain(
    'No meals in the food store. Gathering is halved, except wheat and fish.',
  );
  await act(async () => buttonWith('Craft food').click());
  expect(go).toHaveBeenLastCalledWith('work?craft=bread');
  await act(async () => buttonWith('Open the map').click());
  expect(go).toHaveBeenLastCalledWith('world');
});

test('says when a building, a gather or a weapon has stopped, with the way to each', async () => {
  const state = seasoned();
  state.jobs[0] = {...state.jobs[0], completed: 10, expected_amount: 40, stopped: 'pack_full'};
  state.tribes[0].food = 100;
  state.tribes[0].output = [
    {capacity: 100, id: 21, item: 'lumber_camp', plot_id: 1, resource: 'timber', store: 'warehouse', stored: 100},
  ];
  state.units = [
    {
      controller_id: 1,
      id: 31,
      item: 'catapult',
      plot_id: 1,
      quantity: 1,
      size: 3,
      tribe_id: 1,
      x: 0,
      y: 0,
    },
  ];
  await render(state);

  expect(container.querySelector('h2')!.textContent).toBe('United States · 4 things need you');
  expect(lines()).toEqual([
    '1Needs you now: The lumber camp on Capital is full. It has stopped producing. Collect from it into the ' +
      'warehouse.Collect',
    '2Needs you soon: Your timber gather stopped early. It brought in 10 of 40. Your pack was full then and has ' +
      'room now.Gather again',
    '3Needs you soon: You have no work queued. You do one job at a time. Idle hours never come back.Queue work',
  ]);
  expect(vital('Army').textContent).toContain('1 weapon ready to launch.');
  await act(async () => buttonWith('Collect').click());
  expect(go).toHaveBeenLastCalledWith('world?plot=1');
  await act(async () => buttonWith('Gather again').click());
  expect(go).toHaveBeenLastCalledWith('work?gather=timber');

  // With work under way and the pack seen to, the ready weapon comes up
  state.jobs.push({...state.jobs[0], end_at: '2026-12-10T13:00:00Z', id: 2, start_at: '2026-12-10T11:30:00Z'});
  delete state.jobs[1].stopped;
  state.jobs[1].status = 'working';
  await render({...state});
  expect(lines()[1]).toBe(
    '2Needs you soon: 1 weapon ready to launch. Choose a rival weapon or production building and check the forecast. Attacks take two hours per plot.Choose a target',
  );
  await act(async () => buttonWith('Choose a target').click());
  expect(go).toHaveBeenLastCalledWith('world');
});

test('keeps three lines when nothing needs the player, and says when more than three things do', async () => {
  const state = seasoned();
  state.jobs[0] = {...state.jobs[0], end_at: '2026-12-10T13:00:00Z', status: 'working'};
  state.tribes[0].food = 100;
  await render(state);
  expect(container.querySelector('h2')!.textContent).toBe('United States · All caught up');
  expect(lines()).toHaveLength(3);
  expect(container.textContent).not.toContain('Top 3 shown');

  state.jobs[0].status = 'completed';
  state.tribes[0].hungry = true;
  state.tribes[0].storage!.materials = {capacity: 100, used: 100};
  state.viewer!.storage = {capacity: 100, used: 100};
  await render({...state});
  expect(container.querySelector('h2')!.textContent).toBe('United States · 4 things need you');
  expect(container.textContent).toContain('Top 3 shown');
  expect(lines()).toHaveLength(3);
  expect(container).toHaveTextContent('Your pack is full.');
});

test('welcomes a citizen on their first visit with three first steps', async () => {
  const chat = document.createElement('div');
  chat.id = 'messages';
  chat.appendChild(document.createElement('textarea'));
  document.body.appendChild(chat);
  const state = testState();
  state.tribes[0].hungry = true;
  await render(state);

  expect(container.querySelector('h2')!.textContent).toBe('Welcome to United States, maya.');
  expect(container.textContent).not.toContain('Your citizens are hungry.');
  expect(lines()).toEqual([
    '1Queue some work. Gather, craft or build. You do one job at a time.Queue work',
    '2Say hello in the chat. Ask what the country needs most.Open the chat',
    '3Skim the guide. How building, attacks and repairs work.Read the guide',
  ]);

  await act(async () => buttonWith('Queue work').click());
  expect(go).toHaveBeenLastCalledWith('work');
  await act(async () => buttonWith('Open the chat').click());
  expect(document.activeElement).toBe(chat.querySelector('textarea'));
  expect(go).toHaveBeenCalledTimes(1);
  await act(async () => buttonWith('Read the guide').click());
  expect(go).toHaveBeenLastCalledWith('guide');
  expect(lines()[2]).toBe('Skim the guide. How building, attacks and repairs work. Done');

  // The welcome ends with the first work queued, so it never hides what needs the player. The steps still open
  // carry on as next moves.
  const working = seasoned();
  working.jobs[0] = {...working.jobs[0], end_at: '2026-12-10T13:00:00Z', status: 'working'};
  working.tribes[0].hungry = true;
  await render(working);
  expect(container.querySelector('h2')!.textContent).toBe('United States · 1 thing needs you');
  expect(lines().slice(0, 2)).toEqual([
    '1Needs you now: Your citizens are hungry. The food store has no meals, so gathering runs at half speed, ' +
      'except for wheat and fish.Craft food',
    'Next move: Say hello in the chat. Ask what the country needs most.Open the chat',
  ]);
  await act(async () => buttonWith('Open the chat').click());
  expect(document.activeElement).toBe(chat.querySelector('textarea'));

  // The message is read from the country's own record
  const spoken = {...working, messages: [...working.messages]};
  spoken.messages.push({
    created_at: working.server_time,
    from_tribe_id: 1,
    id: 1,
    text: 'Hello',
    to_tribe_id: 1,
    user_id: 1,
    username: 'maya',
  });
  await render(spoken);
  expect(container.textContent).not.toContain('Say hello in the chat.');
  expect(container.textContent).not.toContain('Skim the guide.');
  chat.remove();
});

test('lets a new citizen skip the welcome, and does not bring it back', async () => {
  await render();
  await act(async () => buttonWith('Skip').click());
  expect(container.querySelector('h2')!.textContent).toBe('United States · 1 thing needs you');
  expect(lines()[0]).toContain('You have no work queued.');

  await act(async () => root.unmount());
  root = createRoot(container);
  await render();
  expect(container.querySelector('h2')!.textContent).toBe('United States · 1 thing needs you');
});

test('does not welcome a player who has already worked here, or one who cannot play', async () => {
  await render(seasoned());
  expect(container.textContent).not.toContain('Welcome to United States');

  localStorage.clear();
  await act(async () => root.unmount());
  root = createRoot(container);
  await render(testState(), {canPlay: false});
  expect(container.querySelector('h2')!.textContent).toBe('United States · All caught up');
});

test('leaves the world map to the World section', async () => {
  await render();
  expect(container.querySelector('[aria-label="World map"]')).toBeNull();
  expect(container.textContent).not.toContain('The world');
  expect(container.textContent).toContain('[queue][messages][activity]');
});

test('invites a player without a country to find one', async () => {
  await render(testState(), {canPlay: false, tribe: undefined});

  expect(container.textContent).toContain('Join a country');
  expect(container.querySelector('article')).toBeNull();
  expect(container.textContent).not.toContain('[messages]');
  await act(async () => buttonWith('View countries').click());
  expect(go).toHaveBeenLastCalledWith('rosters');
  await act(async () => buttonWith('Explore the world map').click());
  expect(go).toHaveBeenLastCalledWith('world');
});

test('leads a player without a country to an invitation and ignores a retired application', async () => {
  const state = testState();
  state.viewer = {...state.viewer!, id: 99, is_participant: false, tribe_id: null, username: 'kai'};
  state.applications = [
    {
      id: 5,
      inviter_id: 1,
      kind: 'invitation',
      max_fee: 40,
      payer: 'tribe',
      status: 'pending',
      tribe_id: 1,
      user_id: 99,
      username: 'kai',
    },
  ];
  await render(state, {canPlay: false, tribe: undefined});
  expect(container.textContent).toContain('United States invited you');
  expect(container.textContent).toContain(
    'Invited by maya. Accept the invitation on the Countries page or choose any other country for free.',
  );
  expect(container.textContent).not.toContain('Join a country');
  await act(async () => buttonWith('Answer the invitation').click());
  expect(go).toHaveBeenLastCalledWith('rosters');

  state.applications = [
    {...state.applications[0], inviter_id: null, kind: 'application', payer: 'personal', tribe_id: 2},
  ];
  await render(state, {canPlay: false, tribe: undefined});
  expect(container.textContent).not.toContain('You applied to India');
  await act(async () => buttonWith('View countries').click());
  expect(go).toHaveBeenLastCalledWith('rosters');
});
