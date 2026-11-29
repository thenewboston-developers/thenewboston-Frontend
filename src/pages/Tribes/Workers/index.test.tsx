import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesState} from 'types/tribes';

import Workers from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
const now = new Date('2026-11-26T12:00:00Z').getTime();
// The viewer's tribe owns a home plot, a forest with the workshop and a quarry near the only rival plot
const makeState = (): TribesState => ({
  activity: [],
  battle: null,
  catalog: {
    building_capacity: 3,
    buildings: {
      farm: {land: ['plains'], resource: 'wheat'},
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
  work_orders: [],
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
const book = () => container.querySelector('#workshop') as HTMLElement;
const buttonWith = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent!.trim() === text)!;
const click = async (text: string) => act(async () => buttonWith(text).click());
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
  action.mockReset();
  action.mockResolvedValue(true);
  go.mockReset();
  state = makeState();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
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

it('explains a recipe whose facility is missing and leads to it, with no control left unusable', async () => {
  state.plots[1].buildings = [];
  await render();
  await open('Military', 'Catapult');
  expect(book()).toHaveTextContent('Build a workshop first');
  expect(book()).toHaveTextContent('A catapult is made in a workshop, and your tribe does not have one yet.');
  expect(order()).toBeNull();
  expect(book().querySelector('input:disabled, select:disabled, fieldset:disabled, button:disabled')).toBeNull();
  await click('Show the workshop recipe');
  expect(openPageName()).toBe('building');
  expect(openRecipeName()).toMatch(/^Workshop/);
  expect(choices('Build on')).toEqual([
    'Plains (1, 1)No buildings yet',
    'Forest (2, 1)No buildings yet',
    'Quarry (4, 1)No buildings yet',
  ]);
  expect(book()).toHaveTextContent('Any plot will do: a workshop serves the whole tribe wherever it stands.');
  await submit();
  expect(action).toHaveBeenCalledWith('queue', {
    item: 'workshop',
    kind: 'build',
    plot_id: 1,
    quantity: 1,
    source: 'tribe',
  });
  // Once a teammate has started one, the recipe says when it will be there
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
  expect(book()).toHaveTextContent('A workshop is already on its way');
  expect(order()).toBeNull();
  await open('Military', 'Catapult');
  expect(book()).toHaveTextContent('A workshop is on its way');
  expect(book()).toHaveTextContent('alex is building one');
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

it('offers only the plots a building can stand on and says why one is taken', async () => {
  await render();
  await open('Buildings', 'Farm');
  expect(book()).toHaveTextContent('It adds +10 wheat an hour to gathering on the plot it stands on, and only there.');
  expect(choices('Build on')).toEqual(['Plains (1, 1)10 an hour now, 20 with it']);
  state.plots[0].buildings = ['farm'];
  await render();
  expect(book()).toHaveTextContent('Nowhere left to build this');
  expect(order()).toBeNull();
  await click('Open the world map');
  expect(go).toHaveBeenCalledWith('world');
  // A facility serves every member, so the one the tribe has is all it needs
  await openRecipe('Workshop');
  expect(book()).toHaveTextContent('Your tribe already has a workshop');
  expect(book()).toHaveTextContent('It stands on Forest (2, 1) and serves every member. A second one adds nothing.');
  expect(order()).toBeNull();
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
});
