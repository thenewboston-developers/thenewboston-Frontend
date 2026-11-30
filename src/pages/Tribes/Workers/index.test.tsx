import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesState} from 'types/tribes';

import {clearRequestedItem, requestItem} from '../itemRequest';
import {clearRequestedPlot, requestedPlot, requestPlot} from '../plotRequest';

import Workers from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
const now = new Date('2026-11-26T12:00:00Z').getTime();
// The viewer's tribe owns a home plot, a forest with the workshop and a quarry near the only rival plot. Plains and
// forest can be upgraded; this catalog has no upgrade for a quarry.
const makeState = (): TribesState => ({
  activity: [],
  battle: null,
  catalog: {
    building_capacity: 3,
    buildings: {
      farm: {land: ['plains'], resource: 'wheat'},
      furnace: {land: ['forest', 'plains', 'quarry'], resource: null},
      lumber_camp: {land: ['forest'], resource: 'timber'},
      workshop: {land: ['forest', 'plains', 'quarry'], resource: null},
    },
    currency: 'TNB',
    defenses: {barricade: 30},
    gather_capacity: 5,
    gather_rate: 10,
    items: ['timber', 'wheat', 'stone', 'lumber', 'flour', 'pickaxe', 'axe', 'catapult', 'barricade'],
    land: {
      forest: {price: 40, resource: 'timber'},
      plains: {price: 30, resource: 'wheat'},
      quarry: {price: 40, resource: 'stone'},
    },
    max_members: 8,
    queue_seconds: 86400,
    recipes: {
      lumber: {inputs: {timber: 2}, seconds: 120, facility: null},
      flour: {inputs: {wheat: 2}, seconds: 60, facility: null},
      pickaxe: {inputs: {lumber: 2}, seconds: 1800, facility: 'workshop'},
      axe: {inputs: {lumber: 2}, seconds: 1800, facility: 'workshop'},
      catapult: {inputs: {lumber: 20}, seconds: 7200, facility: 'workshop'},
      barricade: {inputs: {lumber: 5}, seconds: 900, facility: null},
      farm: {inputs: {timber: 15}, seconds: 3600, facility: null},
      furnace: {inputs: {stone: 30}, seconds: 3600, facility: null},
      lumber_camp: {inputs: {timber: 20}, seconds: 3600, facility: null},
      workshop: {inputs: {timber: 30}, seconds: 3600, facility: null},
    },
    trade_items: ['timber', 'wheat', 'stone', 'lumber', 'flour', 'pickaxe', 'axe'],
    unit_capacity: 100,
    units: {catapult: {damage: 80, range: 2}},
  },
  jobs: [],
  listings: [],
  messages: [],
  plots: [
    {id: 1, x: 0, y: 0, terrain: 'plains', tribe_id: 1, price: 0, buildings: []},
    {id: 2, x: 1, y: 0, terrain: 'forest', tribe_id: 1, price: 40, buildings: ['workshop']},
    {id: 3, x: 3, y: 0, terrain: 'quarry', tribe_id: 1, price: 40, buildings: []},
    {id: 4, x: 5, y: 0, terrain: 'forest', tribe_id: 2, price: 40, buildings: []},
  ],
  server_time: '2026-11-26T12:00:00Z',
  tournament: {
    ends_at: '2026-12-02T12:00:00Z',
    id: 1,
    is_participant: true,
    max_players: 16,
    player_count: 3,
    starts_at: '2026-11-25T12:00:00Z',
    status: 'active',
    title: 'Autumn Cup',
  },
  tribes: [
    {
      color: '#43654b',
      description: '',
      emblem: '🐺',
      founder_id: 7,
      id: 1,
      inventory: {lumber: 40, timber: 30},
      members: [
        {id: 7, username: 'maya'},
        {id: 8, username: 'alex'},
      ],
      motto: '',
      name: 'Iron Wolves',
      treasury: 200,
    },
    {
      color: '#876634',
      description: '',
      emblem: '🦉',
      founder_id: 9,
      id: 2,
      inventory: null,
      members: [{id: 9, username: 'sam'}],
      motto: '',
      name: 'Golden Owls',
      treasury: null,
    },
  ],
  units: [],
  viewer: {
    experience: {},
    id: 7,
    inventory: {timber: 500},
    is_participant: true,
    production: {},
    tribe_id: 1,
    username: 'maya',
    wallet_balance: 500,
  },
});

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
const go = jest.fn();
const render = async () =>
  act(async () =>
    root.render(
      <Workers
        act={action}
        busy={false}
        canPlay={!!state.viewer?.tribe_id}
        go={go}
        now={now}
        state={state}
        tribe={state.tribes.find((tribe) => tribe.id === state.viewer?.tribe_id)}
      />,
    ),
  );
// Leaving the section and coming back takes it off the page and puts it on again
const reopen = async () => {
  act(() => root.unmount());
  root = createRoot(container);
  await render();
};
const book = () => container.querySelector('#recipes') as HTMLElement;
const buildOrder = () => container.querySelector('#build-order') as HTMLElement;
const step = (id: string) => container.querySelector(`[data-step="${id}"]`) as HTMLElement;
const facilities = () => container.querySelector('#facilities') as HTMLElement;
const facility = (item: string) => container.querySelector(`[data-facility="${item}"]`) as HTMLElement;
const gather = () => container.querySelector('#gather') as HTMLElement;
const buttonWith = (text: string, within: HTMLElement = container) =>
  Array.from(within.querySelectorAll('button')).find((entry) => entry.textContent!.trim() === text)!;
const click = async (text: string, within?: HTMLElement) => act(async () => buttonWith(text, within).click());
const send = async (form: HTMLFormElement) =>
  act(async () => form.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})));
const openPage = async (text: string) =>
  act(async () =>
    Array.from(book().querySelectorAll<HTMLInputElement>('input[name="recipe-category"]'))
      .find((entry) => entry.closest('label')!.textContent === text)!
      .click(),
  );
const openRecipe = async (text: string) =>
  act(async () =>
    Array.from(book().querySelectorAll<HTMLButtonElement>('button[aria-pressed]'))
      .find((entry) => entry.textContent!.startsWith(text))!
      .click(),
  );
const open = async (pageName: string, recipe: string) => {
  await openPage(pageName);
  await openRecipe(recipe);
};
const openPageName = () => book().querySelector<HTMLInputElement>('input[name="recipe-category"]:checked')!.value;
const openRecipeName = () => book().querySelector('button[aria-pressed="true"]')!.textContent;
const order = () => book().querySelector('form') as HTMLFormElement;
const group = (label: string) => book().querySelector(`[role="radiogroup"][aria-label="${label}"]`);
const choices = (label: string) =>
  Array.from(group(label)!.querySelectorAll('label')).map((entry) => entry.textContent);
const type = async (name: string, value: string) =>
  act(async () => {
    const input = order().querySelector(`[name="${name}"]`) as HTMLInputElement;
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
const submit = async () =>
  act(async () => order().dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})));

beforeEach(() => {
  localStorage.clear();
  clearRequestedItem();
  clearRequestedPlot();
  action.mockReset();
  action.mockResolvedValue(true);
  go.mockReset();
  state = makeState();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

it('shows every teammate job in queue order with quantities and completion times without sharing or editing controls', async () => {
  const common = {
    completed: 0,
    destination: 'tribe' as const,
    kind: 'craft' as const,
    plot_id: 1,
    source: 'tribe' as const,
    status: 'queued' as const,
    tribe_id: 1,
    user_id: 8,
  };
  state.jobs = [
    {...common, id: 52, item: 'lumber', quantity: 20, start_at: '2026-11-26T13:00:00Z', end_at: '2026-11-26T13:40:00Z'},
    {
      ...common,
      id: 51,
      item: 'flour',
      quantity: 10,
      completed: 5,
      status: 'working',
      start_at: '2026-11-26T11:55:00Z',
      end_at: '2026-11-26T12:05:00Z',
    },
    {...common, id: 53, item: 'pickaxe', quantity: 1, start_at: '2026-11-26T13:40:00Z', end_at: '2026-11-26T14:10:00Z'},
    {
      ...common,
      id: 54,
      item: 'axe',
      quantity: 1,
      tribe_id: 2,
      user_id: 9,
      start_at: '2026-11-26T14:10:00Z',
      end_at: '2026-11-26T14:40:00Z',
    },
  ];
  await render();
  const team = container.querySelector('[aria-label="Teammate production queues"]')!;
  expect(Array.from(team.querySelectorAll('li strong')).map((entry) => entry.textContent)).toEqual([
    '1. Craft · Flour',
    '2. Craft · Lumber',
    '3. Craft · Pickaxe',
  ]);
  expect(team).toHaveTextContent('Working now');
  expect(team).toHaveTextContent('5 / 10 completed');
  expect(team.querySelectorAll('li')).toHaveLength(3);
  Array.from(team.querySelectorAll('li')).forEach((entry) => expect(entry).toHaveTextContent('Estimated finish'));
  expect(team.querySelectorAll('button')).toHaveLength(0);
  expect(team).not.toHaveTextContent('sam');
  state.viewer!.tribe_id = null;
  await render();
  expect(container.querySelector('[aria-label="Teammate production queues"]')).toBeNull();
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('opens every page on the recipe last looked at there and reopens the book where it was left', async () => {
  await render();
  expect(openPageName()).toBe('material');
  expect(openRecipeName()).toMatch(/^Lumber/);
  await openPage('Tools');
  expect(openRecipeName()).toMatch(/^Pickaxe/);
  await openRecipe('Axe');
  await openPage('Materials');
  expect(openRecipeName()).toMatch(/^Lumber/);
  await openRecipe('Flour');
  await openPage('Tools');
  expect(openRecipeName()).toMatch(/^Axe/);
  await openPage('Materials');
  expect(openRecipeName()).toMatch(/^Flour/);
  await openPage('Military');
  await reopen();
  expect(openPageName()).toBe('unit');
  expect(openRecipeName()).toMatch(/^Catapult/);
  await openPage('Tools');
  expect(openRecipeName()).toMatch(/^Axe/);
  // Another tournament has a book of its own
  state.tournament = {...state.tournament, id: 2};
  await reopen();
  expect(openPageName()).toBe('material');
  expect(openRecipeName()).toMatch(/^Lumber/);
});

it('makes goods without asking for a plot', async () => {
  await render();
  expect(order().querySelector('[name="plot_id"]')).toBeNull();
  expect(book()).not.toHaveTextContent('Location');
  expect(book()).toHaveTextContent('2 TimberPack 500 · Warehouse 30');
  await type('quantity', '3');
  expect(book()).toHaveTextContent('Ingredients for 3');
  await submit();
  expect(action).toHaveBeenCalledWith('queue', {
    destination: 'tribe',
    item: 'lumber',
    kind: 'craft',
    plot_id: 1,
    quantity: 3,
    source: 'tribe',
  });
});

it('says which store is short and offers the one that has enough', async () => {
  await render();
  await type('quantity', '100');
  expect(order()).toHaveTextContent('The warehouse is short 170 timber. Your pack has enough.');
  await click('Use my pack');
  expect(order()).not.toHaveTextContent('is short');
  await submit();
  expect(action).toHaveBeenCalledWith('queue', expect.objectContaining({quantity: 100, source: 'personal'}));
});

it('explains a recipe whose facility is missing and leads to where it is built, with no control left unusable', async () => {
  state.plots[1].buildings = [];
  await render();
  await open('Military', 'Catapult');
  expect(book()).toHaveTextContent('Build a workshop first');
  expect(book()).toHaveTextContent('A catapult is made in a workshop, and your tribe does not have one yet.');
  expect(order()).toBeNull();
  expect(book().querySelector('input:disabled, select:disabled, fieldset:disabled, button:disabled')).toBeNull();
  expect(facilities().querySelector('form')).toBeNull();
  await click('Build a workshop', book());
  // A facility is built from the tribe's facilities, and the game picks its plot
  const form = facilities().querySelector('form') as HTMLFormElement;
  expect(facilities()).toHaveTextContent('It will stand on your home plot.');
  expect(form.querySelector('[name="plot_id"]')).toBeNull();
  await send(form);
  expect(action).toHaveBeenCalledWith('queue', {
    item: 'workshop',
    kind: 'build',
    plot_id: 1,
    quantity: 1,
    source: 'tribe',
  });
  expect(facilities().querySelector('form')).toBeNull();
  // Once a teammate has started one, the facility and the recipe both say when it will be there
  state.jobs = [
    {
      completed: 0,
      destination: 'tribe',
      end_at: '2026-11-26T13:00:00Z',
      id: 5,
      item: 'workshop',
      kind: 'build',
      plot_id: 1,
      quantity: 1,
      source: 'tribe',
      start_at: '2026-11-26T12:00:00Z',
      status: 'working',
      tribe_id: 1,
      user_id: 8,
    },
  ];
  await render();
  expect(facility('workshop')).toHaveTextContent('On its way');
  expect(facility('workshop')).toHaveTextContent('alex is building it · ready around');
  expect(facility('workshop').querySelector('button')).toBeNull();
  expect(book()).toHaveTextContent('A workshop is on its way');
  expect(book()).toHaveTextContent('alex is building one');
});

it('shows at the top which facilities the tribe has and builds a missing one only once', async () => {
  await render();
  // Only the order to build in comes before them
  expect(Array.from(container.firstElementChild!.children).slice(0, 2)).toEqual([buildOrder(), facilities()]);
  expect(facilities()).toHaveTextContent('1 of 2 built');
  expect(facility('workshop')).toHaveTextContent('Built');
  expect(facility('workshop')).toHaveTextContent('Every member can make: pickaxe, axe and catapult.');
  expect(facility('workshop')).toHaveTextContent('Stands on Forest (2, 1)');
  expect(facility('workshop').querySelector('button')).toBeNull();
  expect(facility('furnace')).toHaveTextContent('Not built');
  // What it takes is said on the facility itself, before any form is opened
  expect(facility('furnace')).toHaveTextContent('What it costs30 stone1h 0m of work');
  expect(facility('furnace')).toHaveTextContent(
    'The warehouse is short 30 stone. Stone comes from a quarry. Gather more below, or buy it on the marketplace.',
  );
  await click('buy it on the marketplace');
  expect(go).toHaveBeenLastCalledWith('market');
  // Neither store has the stone, and the form says so without hiding the order
  await click('Build a furnace');
  expect(facilities()).toHaveTextContent('The warehouse is short 30 stone.');
  await click('Close');
  expect(facilities().querySelector('form')).toBeNull();
  // The pack pays when only the pack can
  state.viewer!.inventory = {stone: 40};
  await render();
  expect(facility('furnace')).toHaveTextContent('Your pack has all of it. Ready to build.');
  await click('Build a furnace');
  expect(facilities()).not.toHaveTextContent('is short');
  await send(facilities().querySelector('form') as HTMLFormElement);
  expect(action).toHaveBeenLastCalledWith('queue', {
    item: 'furnace',
    kind: 'build',
    plot_id: 1,
    quantity: 1,
    source: 'personal',
  });
  // A facility the viewer queued is theirs to wait for
  state.jobs = [
    {
      completed: 0,
      destination: 'tribe',
      end_at: '2026-11-26T15:00:00Z',
      id: 9,
      item: 'furnace',
      kind: 'build',
      plot_id: 1,
      quantity: 1,
      source: 'personal',
      start_at: '2026-11-26T14:00:00Z',
      status: 'queued',
      tribe_id: 1,
      user_id: 7,
    },
  ];
  await render();
  expect(facility('furnace')).toHaveTextContent('You have it queued · ready around');
  expect(facility('furnace').querySelector('button')).toBeNull();
});

it('keeps buildings out of the recipe book', async () => {
  await render();
  expect(
    Array.from(book().querySelectorAll('input[name="recipe-category"]')).map(
      (entry) => entry.closest('label')!.textContent,
    ),
  ).toEqual(['Materials', 'Tools', 'Military', 'Defenses']);
  expect(book()).not.toHaveTextContent('Farm');
});

it('says what each plot means for a weapon and suggests the one in range of an enemy', async () => {
  state.units = [
    {controller_id: 8, id: 20, item: 'catapult', plot_id: 3, quantity: 40, tribe_id: 1, valid_target_ids: [2]},
  ];
  state.jobs = [
    {
      completed: 4,
      destination: 'tribe',
      end_at: '2026-11-26T20:00:00Z',
      id: 6,
      item: 'barricade',
      kind: 'craft',
      plot_id: 3,
      quantity: 10,
      source: 'tribe',
      start_at: '2026-11-26T12:00:00Z',
      status: 'working',
      tribe_id: 1,
      user_id: 8,
    },
  ];
  state.listings = [
    {
      account: 'personal',
      escrow_unit: {controller_id: 8, plot_id: 3},
      id: 30,
      item: 'catapult',
      kind: 'sell',
      price: 9,
      quantity: 5,
      tribe_id: 1,
      user_id: 8,
    },
  ];
  await render();
  await open('Military', 'Catapult');
  expect(choices('Station at')).toEqual([
    'Quarry (4, 1)SuggestedReaches Golden Owls · room for 49',
    'Plains (1, 1)No enemy land in range · room for 100',
    'Forest (2, 1)No enemy land in range · room for 100',
  ]);
  expect(group('Deposit output into')).toBeNull();
  expect(Array.from(order().querySelectorAll('[name="target_id"] option')).map((entry) => entry.textContent)).toEqual([
    'Unassigned · choose later',
    '🦉 Golden Owls',
  ]);
  await type('quantity', '1');
  await submit();
  expect(action).toHaveBeenLastCalledWith('queue', expect.objectContaining({item: 'catapult', plot_id: 3}));
  await act(async () => (order().querySelector('[name="plot_id"][value="2"]') as HTMLInputElement).click());
  expect(order().querySelectorAll('[name="target_id"] option')).toHaveLength(1);
  await type('quantity', '1');
  await submit();
  expect(action).toHaveBeenLastCalledWith('queue', expect.objectContaining({plot_id: 2, target_id: null}));
  // Defenses work from anywhere, so they are steered away from the plots weapons need
  await open('Defenses', 'Barricade');
  expect(book()).toHaveTextContent('Defenses protect the whole tribe from any plot.');
  expect(choices('Place on')).toEqual([
    'Plains (1, 1)SuggestedRoom for 100',
    'Forest (2, 1)Room for 100',
    'Quarry (4, 1)Room for 49 · weapons can reach enemies from here',
  ]);
});

it('leaves land to the world map: the page is the facilities, gathering, the recipe book and the player’s own work', async () => {
  await render();
  expect(Array.from(container.querySelectorAll('h2')).map((entry) => entry.textContent)).toEqual([
    'What to build first',
    'Tribe facilities',
    'Gather resources',
    'Craft and manufacture',
    'Your work',
    'Your teammates’ work',
  ]);
  expect(container).not.toHaveTextContent('Your land');
  expect(container.querySelector('#land')).toBeNull();
  // Every plot can still be chosen to gather on, with what it yields an hour
  expect(
    Array.from(gather().querySelectorAll('[name="plot_id"]')).map((entry) => entry.closest('label')!.textContent),
  ).toEqual(['Wheat1, 1 · 10/h', 'Timber2, 1 · 10/h', 'Stone4, 1 · 10/h']);
});

it('sends the upgrade of the plot being gathered on to the world map and gathers on a plot the map asked for', async () => {
  await render();
  expect(container).toHaveTextContent(
    'This plot has no farm yet. A farm adds +10 wheat an hour here for every member.',
  );
  await click('Upgrade this plot');
  // The map opens on that plot with the upgrade ready to order
  expect(requestedPlot('upgrade')).toBe(1);
  expect(go).toHaveBeenCalledWith('world');
  // The quarry has no upgrade in this tournament, so nothing is offered for it
  await act(async () => (container.querySelector('[name="plot_id"][value="3"]') as HTMLInputElement).click());
  expect(container).not.toHaveTextContent('Upgrade this plot');
  // The world map sends the player here to gather on the plot they were looking at
  requestPlot(2, 'gather');
  await reopen();
  expect(gather().querySelector<HTMLInputElement>('[name="plot_id"]:checked')!.value).toBe('2');
  expect(gather()).toHaveTextContent('About 40 timber over 4 hours');
});

it('makes one tool for the whole tribe unless more are asked for', async () => {
  await render();
  await open('Tools', 'Pickaxe');
  expect(book()).toHaveTextContent('One pickaxe is enough for the whole tribe');
  expect(order().querySelector('[name="quantity"]')).toBeNull();
  expect(group('Deposit output into')).toBeNull();
  await submit();
  expect(action).toHaveBeenLastCalledWith('queue', {
    destination: 'tribe',
    item: 'pickaxe',
    kind: 'craft',
    plot_id: 2,
    quantity: 1,
    source: 'tribe',
  });
  await act(async () => (order().querySelector('input[type="checkbox"]') as HTMLInputElement).click());
  expect((order().querySelector('[name="quantity"]') as HTMLInputElement).value).toBe('');
  expect(choices('Deposit output into')).toEqual(['My pack', 'Warehouse']);
  await type('quantity', '3');
  await submit();
  expect(action).toHaveBeenLastCalledWith('queue', expect.objectContaining({destination: 'tribe', quantity: 3}));
});

it('says where the tribe’s tool is and moves one out of a pack into the warehouse', async () => {
  state.viewer!.inventory = {pickaxe: 1};
  await render();
  await open('Tools', 'Pickaxe');
  expect(book()).toHaveTextContent('Only you get the bonus right now');
  await click('Move it to the warehouse');
  expect(action).toHaveBeenCalledWith('transfer_items', {
    destination: 'tribe',
    item: 'pickaxe',
    quantity: 1,
    source: 'personal',
  });
  state.viewer!.inventory = {};
  state.tribes[0].inventory = {pickaxe: 1};
  await render();
  expect(book()).toHaveTextContent('Your tribe already has a pickaxe');
  expect(book()).toHaveTextContent('make extra only to sell or give away');
  expect(order().querySelector('input[type="checkbox"]')).toBeNull();
  expect((order().querySelector('[name="quantity"]') as HTMLInputElement).value).toBe('');
  state.tribes[0].inventory = {};
  state.jobs = [
    {
      completed: 0,
      destination: 'tribe',
      end_at: '2026-11-26T12:30:00Z',
      id: 7,
      item: 'pickaxe',
      kind: 'craft',
      plot_id: 2,
      quantity: 1,
      source: 'tribe',
      start_at: '2026-11-26T12:00:00Z',
      status: 'working',
      tribe_id: 1,
      user_id: 7,
    },
  ];
  await render();
  expect(book()).toHaveTextContent('A pickaxe is on its way to the warehouse');
  expect(book()).toHaveTextContent('You are making one');
});

it('points from gathering to the tool that would speed it up', async () => {
  await render();
  expect(container).not.toHaveTextContent('Your tribe has no');
  await act(async () => (container.querySelector('[name="plot_id"][value="2"]') as HTMLInputElement).click());
  expect(container).toHaveTextContent(
    'Your tribe has no axe yet. One in the warehouse adds +5 timber an hour for every member.',
  );
  await click('See the recipe');
  expect(openPageName()).toBe('tool');
  expect(openRecipeName()).toMatch(/^Axe/);
  state.tribes[0].inventory = {axe: 1};
  await render();
  expect(container).not.toHaveTextContent('Your tribe has no');
});

it('tells a spectator why nothing can be ordered', async () => {
  state.viewer = {...state.viewer!, tribe_id: null};
  await render();
  expect(book()).toHaveTextContent('You need a tribe to make this');
  expect(order()).toBeNull();
  expect(facilities()).toBeNull();
});

it('leaves the building buttons off once production has closed', async () => {
  await act(async () =>
    root.render(
      <Workers act={action} busy={false} canPlay={false} go={go} now={now} state={state} tribe={state.tribes[0]} />,
    ),
  );
  expect(facility('furnace')).toHaveTextContent('Not built');
  expect(facilities().querySelector('button')).toBeNull();
  expect(container).not.toHaveTextContent('Upgrade this plot');
});

it('says what to build first, marks how far the tribe has come and opens the step it names', async () => {
  const steps = () =>
    Array.from(buildOrder().querySelectorAll('[data-step]')).map((entry) => [
      entry.getAttribute('data-step'),
      entry.querySelector('small')!.textContent,
    ]);
  await render();
  // This tribe built its workshop before a furnace, so the furnace is what it is sent to build
  expect(steps()).toEqual([
    ['furnace', 'Do this now'],
    ['workshop', 'Done'],
    ['tools', 'Later'],
    ['upgrade', 'Later'],
    ['army', 'Later'],
  ]);
  expect(step('furnace')).toHaveAttribute('aria-current', 'step');
  expect(buildOrder()).toHaveTextContent('1 of 5 done');
  expect(buildOrder()).toHaveTextContent('Build the furnace first. It costs 30 stone.');
  expect(facility('furnace')).toHaveTextContent('Build this first');
  expect(facility('workshop')).not.toHaveTextContent('Build this');
  await click('Build the furnace');
  expect(facilities().querySelector('form')).not.toBeNull();
  expect(facilities()).toHaveTextContent('Build a furnace');

  // With both facilities up the tools are next, and the step opens their recipe
  state.plots[0].buildings = ['furnace'];
  await render();
  expect(steps().slice(0, 3)).toEqual([
    ['furnace', 'Done'],
    ['workshop', 'Done'],
    ['tools', 'Do this now'],
  ]);
  expect(buildOrder()).toHaveTextContent('Make an axe and a pickaxe for the warehouse.');
  await click('See the recipe');
  expect(openPageName()).toBe('tool');
  expect(openRecipeName()).toMatch(/^Axe/);

  // A tool that is being made counts as on its way, and the step after it becomes the one to do
  state.tribes[0].inventory = {...state.tribes[0].inventory, pickaxe: 1};
  state.jobs = [
    {
      completed: 0,
      destination: 'tribe',
      end_at: '2026-11-26T12:30:00Z',
      id: 31,
      item: 'axe',
      kind: 'craft',
      plot_id: 1,
      quantity: 1,
      source: 'tribe',
      start_at: '2026-11-26T12:00:00Z',
      status: 'working',
      tribe_id: 1,
      user_id: 8,
    },
  ];
  await render();
  expect(steps().slice(2, 4)).toEqual([
    ['tools', 'On its way'],
    ['upgrade', 'Do this now'],
  ]);
  await click('Open the map');
  expect(go).toHaveBeenLastCalledWith('world');
});

it('reminds a tribe to build the furnace before the workshop only while the furnace is not on its way', async () => {
  // The rules of the real game: the workshop's goods are made of the furnace's ingots
  state.catalog.recipes.iron_ingot = {facility: 'furnace', inputs: {stone: 1}, seconds: 180};
  state.catalog.recipes.pickaxe = {facility: 'workshop', inputs: {iron_ingot: 3}, seconds: 1800};
  state.plots[1].buildings = [];
  await render();
  expect(facility('furnace')).toHaveTextContent('Build this first');
  expect(facility('workshop')).toHaveTextContent(
    'What is made here is made of iron ingots from a furnace, so build the furnace first.',
  );
  expect(facility('workshop')).not.toHaveTextContent('Build this');
  state.jobs = [
    {
      completed: 0,
      destination: null,
      end_at: '2026-11-26T13:00:00Z',
      id: 40,
      item: 'furnace',
      kind: 'build',
      plot_id: 1,
      quantity: 1,
      source: 'tribe',
      start_at: '2026-11-26T12:00:00Z',
      status: 'working',
      tribe_id: 1,
      user_id: 8,
    },
  ];
  await render();
  expect(facility('workshop')).toHaveTextContent('Build this next');
  expect(facility('workshop')).not.toHaveTextContent('build the furnace first');
});

it('steps aside once the tribe has been through its opening', async () => {
  state.plots[0].buildings = ['furnace', 'farm'];
  state.tribes[0].inventory = {axe: 1, pickaxe: 1};
  state.units = [
    {controller_id: 7, id: 20, item: 'catapult', plot_id: 1, quantity: 1, tribe_id: 1, valid_target_ids: []},
  ];
  await render();
  expect(buildOrder()).toBeNull();
  expect(container.firstElementChild!.firstElementChild).toBe(facilities());
  expect(facilities()).toHaveTextContent('2 of 2 built');
});

it('opens what the overview sent the player to build', async () => {
  jest.useFakeTimers();
  try {
    requestItem('furnace');
    await render();
    expect(facilities().querySelector('form')).toBeNull();
    await act(async () => {
      jest.advanceTimersByTime(100);
    });
    expect(facilities().querySelector('form')).not.toBeNull();
    // The request is spent: coming back to the section later opens nothing
    await reopen();
    await act(async () => {
      jest.advanceTimersByTime(100);
    });
    expect(facilities().querySelector('form')).toBeNull();
  } finally {
    jest.useRealTimers();
  }
});
