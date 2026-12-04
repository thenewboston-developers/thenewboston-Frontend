import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {checkTribesTransfer} from 'api/tribes';
import {TribesPanelProps, TribesState, TribesTransferCheck} from 'types/tribes';

import {NoticeContext} from '../notices';
import {testState} from '../testState';

import Inventory from './index';
import {CHECK_DELAY} from './useTransferCheck';

jest.mock('api/tribes', () => ({checkTribesTransfer: jest.fn()}));
jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));

const FITS: TribesTransferCheck = {detail: null, full: false, ok: true};
const FULL: TribesTransferCheck = {
  detail: 'The receiving pack, warehouse or food store has no room for these goods.',
  full: true,
  ok: false,
};

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let alert: jest.Mock;
let container: HTMLDivElement;
let root: Root;

const amountInput = (form: HTMLFormElement) => form.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!;
const buttonWith = (scope: ParentNode, text: string) =>
  Array.from(scope.querySelectorAll('button')).find((button) => button.textContent?.includes(text))!;
const click = async (element: HTMLElement) => act(async () => element.click());
const heading = (title: string) => Array.from(container.querySelectorAll('h2')).find((h2) => h2.textContent === title)!;
const coinsForm = () => heading('TNB').parentElement!.querySelector('form')!;
const panel = () => container.querySelector<HTMLElement>('[data-panel]');
const panelForm = () => panel()!.querySelector('form')!;
// The arrow on a stack that sends all of it across
const quick = (slot: string) =>
  container.querySelector<HTMLButtonElement>(`[data-slot="${slot}"] > button:not([aria-haspopup])`);
const radio = (form: HTMLFormElement, group: string, value: string) =>
  form.querySelector<HTMLInputElement>(`input[name$="-${group}"][value="${value}"]`)!;
const sendForm = () => heading('Give or send goods').parentElement!.querySelector('form')!;
// A stack is named by its side and its good: "pack:timber", "country:bread"
const stack = (slot: string) =>
  container.querySelector<HTMLButtonElement>(`[data-slot="${slot}"] > button[aria-haspopup]`);
const status = (form: HTMLFormElement) => form.querySelector('[id$="-status"]')!.textContent;
const submitButton = (form: HTMLFormElement) => form.querySelector<HTMLButtonElement>('button[type="submit"]')!;

const choose = async (select: HTMLSelectElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value')!.set!.call(select, value);
    select.dispatchEvent(new Event('change', {bubbles: true}));
  });

const type = async (input: HTMLInputElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });

const press = async (key: string) =>
  act(async () => {
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key}));
  });

// jsdom has no pointer events, and React reads a mouse event of the same name as one
const pointer = (target: EventTarget, name: string, x = 0, y = 0) =>
  target.dispatchEvent(new MouseEvent(name, {bubbles: true, button: 0, clientX: x, clientY: y}));

const render = async (overrides: Partial<TribesPanelProps> = {}) => {
  const state = overrides.state ?? testState();
  const props: TribesPanelProps = {
    act: jest.fn().mockResolvedValue(true),
    busy: false,
    canPlay: true,
    go: jest.fn(),
    now: Date.parse(state.server_time),
    state,
    tribe: state.tribes.find((entry) => entry.id === state.viewer?.tribe_id),
    ...overrides,
  };
  await act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <NoticeContext.Provider value={alert}>
          <Inventory {...props} />
        </NoticeContext.Provider>
      </MemoryRouter>,
    );
  });
  return props;
};

// The viewer's pack has 5 timber free, 2 more listed for sale and 5 set aside for work. The country has 20 timber free,
// 3 listed and 7 set aside for work, and 8 bread in its food store.
const listedState = (): TribesState => {
  const state = testState();
  state.viewer!.reserved = {timber: 5};
  state.viewer!.storage = {capacity: 100, used: 12};
  state.tribes[0].reserved = {timber: 7};
  state.tribes[0].storage = {food: {capacity: 100, used: 8}, materials: {capacity: 100, used: 30}};
  state.listings = [
    {account: 'personal', id: 1, item: 'timber', kind: 'sell', price: 4, quantity: 2, tribe_id: 1, user_id: 1},
    {account: 'tribe', id: 2, item: 'timber', kind: 'sell', price: 4, quantity: 3, tribe_id: 1, user_id: 2},
    {account: 'personal', id: 3, item: 'wheat', kind: 'buy', price: 2, quantity: 10, tribe_id: 1, user_id: 1},
    {account: 'tribe', id: 4, item: 'wheat', kind: 'buy', price: 3, quantity: 5, tribe_id: 1, user_id: 2},
  ];
  return state;
};

// The country as the server describes it now that its stores are buildings: where each stands and at what level,
// what a level holds, and what waits in its production buildings. The warehouse is at level 2. A full lumber camp and
// a quarry feed it, and an empty farm feeds the food store.
const townState = (): TribesState => {
  const state = testState();
  const site = {level: 1, plot_id: 1, status: 'ready', x: 0, y: 0};
  state.catalog.store_room = {food_store: 500, warehouse: 1000};
  state.tribes[0].output = [
    {capacity: 100, id: 21, item: 'lumber_camp', plot_id: 1, resource: 'timber', store: 'warehouse', stored: 100},
    {capacity: 100, id: 22, item: 'quarry', plot_id: 1, resource: 'stone', store: 'warehouse', stored: 40},
    {capacity: 100, id: 23, item: 'farm', plot_id: 1, resource: 'wheat', store: 'food_store', stored: 0},
  ];
  state.tribes[0].sites = {
    food_store: {...site, id: 12},
    furnace: null,
    treasury: {...site, id: 13},
    warehouse: {...site, id: 11, level: 2},
    workshop: null,
  };
  state.tribes[0].storage = {food: {capacity: 500, used: 8}, materials: {capacity: 2000, used: 20}};
  return state;
};

const store = (name: string) => container.querySelector<HTMLElement>(`[data-store="${name}"]`)!;

beforeEach(() => {
  alert = jest.fn();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  jest.mocked(checkTribesTransfer).mockResolvedValue(FITS);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe('storage', () => {
  test('shows who owns each place, how full it is and what fills it', async () => {
    await render({state: listedState()});

    const meters = Array.from(container.querySelectorAll('[role="meter"]')).map((meter) => [
      meter.getAttribute('aria-label'),
      meter.getAttribute('aria-valuetext'),
    ]);
    expect(meters).toEqual([
      ['My pack space', '12 of 100 spaces used, 88 free'],
      ['Warehouse space', '30 of 100 spaces used, 70 free'],
      ['Food store space', '8 of 100 spaces used, 92 free'],
    ]);
    const pack = container.querySelector('[aria-label="What fills your pack"]')!.textContent;
    expect(pack).toContain('5 available');
    expect(pack).toContain('2 listed for sale');
    expect(pack).toContain('5 reserved for work');
    const warehouse = container.querySelector('[aria-label="What fills the warehouse"]')!.textContent;
    expect(warehouse).toContain('20 available');
    expect(warehouse).toContain('3 listed for sale');
    expect(warehouse).toContain('7 reserved for work');
    expect(container.textContent).toContain('Yours alone');
    expect(container.textContent).toContain('United States · shared');
    expect(container.textContent).toContain('8 meals feed 2 citizens for about 1 day.');
  });

  test('says what a part of a meter holds when the pointer is on it', async () => {
    await render({state: listedState()});
    const meter = container.querySelector('[role="meter"][aria-label="Warehouse space"]')!;
    const point = async (element: Element, kind = 'mousemove') =>
      act(async () => {
        element.dispatchEvent(new MouseEvent(kind, {bubbles: true, relatedTarget: document.body}));
      });
    const tip = () => document.body.querySelector(':scope > [aria-hidden]');
    expect(tip()).toBeNull();

    await point(meter.querySelector('[data-part="available"]')!);
    expect(tip()).toHaveTextContent('20 available');
    expect(tip()).toHaveTextContent('Free to use, move or sell');
    expect(tip()).toHaveTextContent('Timber20');

    await point(meter.querySelector('[data-part="listed"]')!);
    expect(tip()).toHaveTextContent('3 listed for sale');
    expect(tip()).toHaveTextContent('Takes space until sold or cancelled');

    await point(meter.querySelector('[data-part="reserved"]')!);
    expect(tip()).toHaveTextContent('7 reserved for work');
    expect(tip()).toHaveTextContent('Timber7');

    await point(meter, 'mouseout');
    expect(tip()).toBeNull();
    const foodStore = container.querySelector('[role="meter"][aria-label="Food store space"]')!;
    await point(foodStore.querySelector('[data-part="available"]')!);
    expect(tip()).toHaveTextContent('8 available');
    expect(tip()).toHaveTextContent('Bread8');
  });

  test('says what a full country store stops and how it gets room', async () => {
    const state = townState();
    state.tribes[0].storage!.materials = {capacity: 2000, used: 2000};
    await render({state});

    const warehouse = container.querySelector('[aria-label="What fills the warehouse"]')!.parentElement!;
    expect(warehouse.textContent).toContain('Full');
    expect(store('warehouse').textContent).toContain(
      'Full. Nothing can be collected or moved into it. Upgrade it on the map, or use or sell goods.',
    );
  });

  test('leaves upgrading out for a full store at its last level', async () => {
    const state = townState();
    state.tribes[0].sites!.warehouse!.level = 5;
    state.tribes[0].storage!.materials = {capacity: 5000, used: 5000};
    await render({state});

    expect(store('warehouse').textContent).toContain(
      'Full. Nothing can be collected or moved into it. Use or sell goods to make room.',
    );
  });

  test('says a full pack stops gathering', async () => {
    const state = testState();
    state.viewer!.storage = {capacity: 100, used: 100};
    await render({state});

    expect(container.querySelector('[data-side="pack"]')!.textContent).toContain(
      'Full. Gathering stops until it has room. Move goods to the warehouse or food store, or use them.',
    );
  });

  test('says meals in the pack feed no one, with the food store one click away', async () => {
    const state = testState();
    state.viewer!.inventory = {bread: 3, timber: 5};
    state.viewer!.storage = {capacity: 100, used: 8};
    const props = await render({state});

    expect(container.querySelector('[data-side="pack"]')!.textContent).toContain(
      '3 meals here feed no one. Citizens eat only from the food store.',
    );
    await click(quick('pack:bread')!);
    expect(props.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'bread',
      quantity: 3,
      source: 'personal',
    });
  });
});

describe('the country stores as buildings', () => {
  test('says the level of each store and what its levels hold', async () => {
    await render({state: townState()});

    expect(store('warehouse').textContent).toContain('Level 2 of 5. Each level holds 1,000 spaces.');
    expect(store('food_store').textContent).toContain('Level 1 of 5. Each level holds 500 spaces.');
  });

  test('says what the first level of a food store holds when the country began with many citizens', async () => {
    const state = townState();
    state.tribes[0].sites!.food_store!.level = 2;
    state.tribes[0].storage!.food = {capacity: 1100, used: 8};
    await render({state});

    expect(store('food_store').textContent).toContain(
      'Level 2 of 5. The first level holds 600 spaces and each further level 500.',
    );
  });

  test('opens a store on the map, where it is upgraded', async () => {
    const state = townState();
    state.tribes[0].sites!.food_store!.plot_id = 7;
    const props = await render({state});

    await click(buttonWith(store('food_store'), 'Upgrade it on the map'));
    expect(props.go).toHaveBeenCalledWith('world?plot=7');
  });

  test('offers no upgrade for a store at its last level or already being upgraded', async () => {
    const state = townState();
    state.tribes[0].sites!.food_store!.status = 'upgrading';
    state.tribes[0].sites!.warehouse!.level = 5;
    await render({state});

    expect(store('food_store').textContent).toContain('Level 1 of 5, being upgraded.');
    for (const name of ['food_store', 'warehouse']) {
      expect(buttonWith(store(name), 'Upgrade it on the map')).toBeUndefined();
      expect(buttonWith(store(name), 'See it on the map')).toBeDefined();
    }
  });
});

describe('collecting from production buildings', () => {
  const collect = (name: string) => buttonWith(store(name), 'Collect from all');
  // What the line beside the button says about what waits
  const note = (name: string) =>
    document.getElementById(collect(name).getAttribute('aria-describedby')!)!.textContent!.trim();

  test('collects into the warehouse from every building that feeds it', async () => {
    const props = await render({state: townState()});

    expect(collect('warehouse').textContent).toBe('Collect from all buildings');
    expect(note('warehouse')).toBe('140 goods wait in 2 buildings. 1 is full and has stopped.');
    await click(collect('warehouse'));
    expect(props.act).toHaveBeenCalledWith('collect_all', {store: 'warehouse'});
  });

  test('collects into the food store from farms and docks', async () => {
    const state = townState();
    state.tribes[0].output![2].stored = 100;
    const props = await render({state});

    expect(collect('food_store').textContent).toBe('Collect from all farms and docks');
    expect(note('food_store')).toBe('100 goods wait in 1 building. It is full and has stopped.');
    await click(collect('food_store'));
    expect(props.act).toHaveBeenCalledWith('collect_all', {store: 'food_store'});
  });

  test('is disabled and says so while nothing waits', async () => {
    const props = await render({state: townState()});

    expect(collect('food_store').disabled).toBe(true);
    expect(note('food_store')).toBe('Nothing waits in its one building yet.');
    await click(collect('food_store'));
    expect(props.act).not.toHaveBeenCalled();
  });

  test('is disabled and says so while no building feeds the store', async () => {
    const state = townState();
    state.tribes[0].output = [];
    await render({state});

    expect(collect('warehouse').disabled).toBe(true);
    expect(note('warehouse')).toBe('No production building feeds the warehouse yet.');
    expect(collect('food_store').disabled).toBe(true);
    expect(note('food_store')).toBe('No farm or dock feeds the food store yet.');
  });

  test('is disabled and says so while the store has no room at all', async () => {
    const state = townState();
    state.tribes[0].storage!.materials = {capacity: 2000, used: 2000};
    await render({state});

    expect(collect('warehouse').disabled).toBe(true);
    expect(note('warehouse')).toBe(
      '140 goods wait in 2 buildings. 1 is full and has stopped. The warehouse has no room for them.',
    );
  });

  test('says how much fits when the store has room for only part of what waits', async () => {
    const state = townState();
    state.tribes[0].storage!.materials = {capacity: 2000, used: 1950};
    await render({state});

    expect(collect('warehouse').disabled).toBe(false);
    expect(note('warehouse')).toBe(
      '140 goods wait in 2 buildings. 1 is full and has stopped. The warehouse has room for 50.',
    );
  });

  test('waits while another action is under way', async () => {
    await render({busy: true, state: townState()});

    expect(collect('warehouse').disabled).toBe(true);
  });

  test('is not offered once the tournament is over', async () => {
    const state = townState();
    state.tournament.status = 'finished';
    await render({canPlay: false, state});

    expect(collect('warehouse')).toBeUndefined();
    expect(store('warehouse').textContent).toContain('Level 2 of 5.');
  });
});

describe('stacks', () => {
  test('shows every good in the place that holds it, with listed and reserved goods counted', async () => {
    await render({state: listedState()});

    const labels = (side: string) =>
      Array.from(container.querySelectorAll(`[data-side="${side}"] [data-slot] > button[aria-haspopup]`)).map(
        (button) => button.getAttribute('aria-label'),
      );
    expect(labels('pack')).toEqual(['Timber: 5 in my pack, 2 listed for sale, 5 set aside for work']);
    expect(labels('country')).toEqual([
      'Timber: 20 in the warehouse, 3 listed for sale, 7 set aside for work',
      'Wheat: none in the food store',
      'Bread: 8 in the food store',
    ]);
    // The pack keeps its spare pockets, so goods that arrive have a place to land
    expect(container.querySelectorAll('[data-side="pack"] [data-pocket]')).toHaveLength(11);
    const shelves = Array.from(container.querySelectorAll('[data-side="country"] h4')).map(
      (title) => title.firstChild!.textContent,
    );
    expect(shelves).toEqual(['Raw resources', 'Raw food', 'Meals']);
  });

  test('says so when the pack is empty', async () => {
    const state = testState();
    state.viewer!.inventory = {};
    state.viewer!.storage = {capacity: 100, used: 0};
    await render({state});

    expect(container.querySelector('[data-side="pack"] [data-slot]')).toBeNull();
    expect(container.textContent).toContain('Your pack is empty.');
  });

  test('opens the move panel of a stack and closes it with Escape', async () => {
    await render();
    const timber = stack('pack:timber')!;
    expect(timber.getAttribute('aria-expanded')).toBe('false');

    await click(timber);
    expect(timber.getAttribute('aria-expanded')).toBe('true');
    expect(panel()!.getAttribute('role')).toBe('dialog');
    expect(document.getElementById(panel()!.getAttribute('aria-labelledby')!)!.textContent).toBe('Timber');
    expect(panel()!.textContent).toContain('5 free in your pack');
    // The player goes straight on to the button that moves the whole stack
    expect(document.activeElement).toBe(submitButton(panelForm()));

    await press('Escape');
    expect(panel()).toBeNull();
    expect(timber.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(timber);
  });

  test('closes the move panel on a second click and on a press outside it', async () => {
    await render();

    await click(stack('pack:timber')!);
    await click(stack('pack:timber')!);
    expect(panel()).toBeNull();

    await click(stack('country:bread')!);
    expect(panel()!.textContent).toContain('8 free in the food store');
    await act(async () => {
      pointer(heading('TNB'), 'pointerdown');
    });
    expect(panel()).toBeNull();
  });

  test('says what a good is for and where it is held', async () => {
    const props = await render({state: listedState()});
    await click(stack('pack:timber')!);
    expect(panel()!.textContent).toContain('5 free in your pack · 2 listed · 5 for work');

    const about = buttonWith(panel()!, 'About timber');
    expect(about.getAttribute('aria-expanded')).toBe('false');
    await click(about);
    const details = container.querySelector<HTMLElement>('[role="region"][aria-label="Timber details"]')!;
    expect(about.getAttribute('aria-expanded')).toBe('true');
    expect(about.getAttribute('aria-controls')).toBe(details.id);
    expect(details.textContent).toContain('Used forBuildings (20 each)');
    expect(details.textContent).toContain(
      "Also 2 in your sell listings, 3 in United States' sell listings, 5 set aside for your work and 7 set aside for United States' work.",
    );
    expect(details.textContent).toContain(
      'cannot move until they sell or the listing is cancelled in the Marketplace.',
    );
    expect(details.textContent).toContain('The work uses them up as it runs, and cancelling it returns what is left.');

    await click(buttonWith(panel()!, 'Buy or sell in the Marketplace'));
    expect(props.go).toHaveBeenCalledWith('market');
  });

  test('says where to get a good the place holds none of', async () => {
    await render();

    expect(quick('country:wheat')).toBeNull();
    await click(stack('country:wheat')!);
    expect(panel()!.textContent).toContain('None in the food store');
    expect(panel()!.textContent).toContain('Gather or craft wheat from Production, or buy it in the Marketplace.');
    expect(panel()!.querySelector('form')).toBeNull();
  });

  test('hands a stack to the form that gives or sends goods', async () => {
    await render();
    const form = sendForm();
    expect(form.querySelector('select')!.value).toBe('timber');
    expect(radio(form, 'from', 'pack').checked).toBe(true);

    await click(stack('country:bread')!);
    await click(buttonWith(panel()!, 'Give to a fellow citizen or another country'));
    expect(panel()).toBeNull();
    expect(form.querySelector('select')!.value).toBe('bread');
    expect(radio(form, 'from', 'country').checked).toBe(true);
    expect(document.activeElement).toBe(amountInput(form));
  });
});

describe('moving goods between the pack and the country', () => {
  test('stores a whole stack in the warehouse in two clicks', async () => {
    const props = await render();

    await click(stack('pack:timber')!);
    const form = panelForm();
    expect(form.textContent).toContain('How many to store in the warehouse');
    // Nothing is filled in for the player: left empty, the amount is everything that fits
    expect(amountInput(form).value).toBe('');
    expect(amountInput(form).placeholder).toBe('All 5');
    expect(status(form)).toBe('The warehouse will have 75 free spaces left.');
    expect(submitButton(form).textContent).toBe('Store all 5 timber in the warehouse');

    await click(submitButton(form));
    expect(props.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'timber',
      quantity: 5,
      source: 'personal',
    });
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(stack('pack:timber'));
  });

  test('stores part of a stack after checking the amount', async () => {
    const props = await render();
    await click(stack('pack:timber')!);
    const form = panelForm();

    await type(amountInput(form), '7');
    expect(status(form)).toBe('Only 5 timber are free in your pack.');
    expect(amountInput(form).getAttribute('aria-invalid')).toBe('true');
    expect(submitButton(form).disabled).toBe(true);

    await type(amountInput(form), '3');
    expect(status(form)).toBe('The warehouse will have 77 free spaces left.');
    expect(submitButton(form).textContent).toBe('Store 3 timber in the warehouse');
    await click(submitButton(form));
    expect(props.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'timber',
      quantity: 3,
      source: 'personal',
    });
    expect(status(form)).toBe('Stored 3 timber in the warehouse.');
    expect(amountInput(form).value).toBe('');
  });

  test('steps the amount and picks quick amounts', async () => {
    await render();
    await click(stack('country:timber')!);
    const form = panelForm();

    await click(buttonWith(form, 'Half'));
    expect(amountInput(form).value).toBe('10');
    await click(form.querySelector<HTMLButtonElement>('button[aria-label="One more"]')!);
    expect(amountInput(form).value).toBe('11');
    expect(submitButton(form).textContent).toBe('Take 11 timber into my pack');
    await click(buttonWith(form, 'All 20'));
    expect(amountInput(form).value).toBe('20');
    expect(form.querySelector<HTMLButtonElement>('button[aria-label="One more"]')!.disabled).toBe(true);
  });

  test('takes goods from the warehouse only as far as the pack has room', async () => {
    const state = testState();
    state.viewer!.storage = {capacity: 100, used: 97};
    const props = await render({state});

    await click(stack('country:timber')!);
    const form = panelForm();
    expect(amountInput(form).placeholder).toBe('All 3');
    expect(status(form)).toBe('Your pack has room for 3 of the 20.');
    expect(submitButton(form).textContent).toBe('Take 3 timber into my pack');

    await type(amountInput(form), '5');
    expect(status(form)).toBe('Your pack has room for only 3 more.');
    expect(submitButton(form).disabled).toBe(true);

    await type(amountInput(form), '');
    await click(submitButton(form));
    expect(props.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'personal',
      item: 'timber',
      quantity: 3,
      source: 'tribe',
    });
    expect(status(form)).toBe('Took 3 timber into your pack.');
  });

  test('explains a full pack', async () => {
    const state = testState();
    state.viewer!.storage = {capacity: 100, used: 100};
    await render({state});

    expect(quick('country:timber')).toBeNull();
    await click(stack('country:timber')!);
    const form = panelForm();
    expect(status(form)).toBe('Your pack is full. Make room there first.');
    expect(amountInput(form).disabled).toBe(true);
    expect(submitButton(form).disabled).toBe(true);
  });

  test('says why goods in sell listings or set aside for work cannot move', async () => {
    const state = listedState();
    state.viewer!.inventory = {};
    state.viewer!.storage = {capacity: 100, used: 7};
    await render({state});

    expect(stack('pack:timber')!.getAttribute('aria-label')).toBe(
      'Timber: 0 in my pack, 2 listed for sale, 5 set aside for work',
    );
    expect(quick('pack:timber')).toBeNull();
    await click(stack('pack:timber')!);
    expect(status(panelForm())).toBe(
      'Your pack has no timber free to move. 2 are listed for sale and 5 are set aside for work.',
    );
    expect(submitButton(panelForm()).disabled).toBe(true);
    expect(buttonWith(panel()!, 'Give to a fellow citizen or another country')).toBeUndefined();
  });

  test('keeps the amount when the server refuses a move', async () => {
    await render({act: jest.fn().mockResolvedValue(false)});
    await click(stack('pack:timber')!);
    const form = panelForm();

    await type(amountInput(form), '3');
    await click(submitButton(form));
    expect(status(form)).toBe('Nothing moved. The reason is shown at the bottom of the screen.');
    expect(amountInput(form).value).toBe('3');
  });

  test('sends a whole stack across with its arrow', async () => {
    const props = await render();

    expect(quick('pack:timber')!.getAttribute('aria-label')).toBe('Store all 5 timber in the warehouse');
    expect(quick('country:timber')!.getAttribute('aria-label')).toBe('Take all 20 timber into my pack');
    await click(quick('country:bread')!);
    expect(props.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'personal',
      item: 'bread',
      quantity: 8,
      source: 'tribe',
    });
  });

  test('sends only what fits with the arrow', async () => {
    const state = testState();
    state.viewer!.storage = {capacity: 100, used: 97};
    const props = await render({state});

    expect(quick('country:timber')!.getAttribute('aria-label')).toBe('Take 3 of 20 timber into my pack');
    await click(quick('country:timber')!);
    expect(props.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'personal',
      item: 'timber',
      quantity: 3,
      source: 'tribe',
    });
  });
});

describe('carrying a stack across with the mouse', () => {
  const carry = async (from: HTMLElement, over: Element | null) => {
    document.elementFromPoint = jest.fn(() => over);
    await act(async () => {
      pointer(from, 'pointerdown');
      pointer(window, 'pointermove', 40, 40);
    });
  };

  const drop = async () =>
    act(async () => {
      pointer(window, 'pointerup', 40, 40);
    });

  afterEach(() => {
    delete (document as {elementFromPoint?: unknown}).elementFromPoint;
  });

  test('stores the stack where it is dropped', async () => {
    const props = await render();
    const warehouse = container.querySelector('[data-side="country"] h3')!;

    await carry(stack('pack:timber')!, warehouse);
    expect(container.querySelector('[data-side="country"]')!.textContent).toContain('Drop to store 5 timber');
    // The click that ends a drag follows the release at once, and does not also open the stack's panel
    await act(async () => {
      pointer(window, 'pointerup', 40, 40);
      stack('pack:timber')!.click();
    });
    expect(props.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'timber',
      quantity: 5,
      source: 'personal',
    });
    expect(panel()).toBeNull();
  });

  test('moves nothing when the stack is dropped where it came from', async () => {
    const props = await render();

    await carry(stack('pack:timber')!, stack('pack:timber'));
    await drop();
    expect(props.act).not.toHaveBeenCalled();
  });

  test('says when the place it is dropped on is full', async () => {
    const state = testState();
    state.viewer!.storage = {capacity: 100, used: 100};
    const props = await render({state});

    await carry(stack('country:timber')!, container.querySelector('[data-side="pack"] h3'));
    expect(container.querySelector('[data-side="pack"]')!.textContent).toContain('Your pack is full');
    await drop();
    expect(alert).toHaveBeenCalledWith('Your pack is full. Make room there first.');
    expect(props.act).not.toHaveBeenCalled();
  });

  test('leaves a short press to pick the stack', async () => {
    await render();
    document.elementFromPoint = jest.fn(() => null);

    await act(async () => {
      pointer(stack('pack:timber')!, 'pointerdown');
      pointer(window, 'pointermove', 2, 2);
      pointer(window, 'pointerup', 2, 2);
    });
    await click(stack('pack:timber')!);
    expect(panel()).not.toBeNull();
  });
});

describe('giving goods to a fellow citizen', () => {
  test("gives goods as far as the citizen's pack has room", async () => {
    const state = testState();
    state.tribes[0].members[1].pack_room = 3;
    const props = await render({state});
    const form = sendForm();

    expect(radio(form, 'to', 'teammate').checked).toBe(true);
    expect(status(form)).toBe('Choose the citizen who receives them.');
    expect(submitButton(form).textContent).toBe('Give timber to a fellow citizen');
    expect(radio(form, 'teammate', '2').parentElement!.textContent).toContain('3 free');
    await click(radio(form, 'teammate', '2'));
    expect(status(form)).toBe("Up to 3 can move. alex's pack has room for 3.");

    await type(amountInput(form), '4');
    expect(status(form)).toBe("alex's pack has room for only 3 more.");
    expect(submitButton(form).disabled).toBe(true);

    await type(amountInput(form), '2');
    expect(status(form)).toBe("alex's pack will have 1 free space left.");
    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'personal',
      item: 'timber',
      quantity: 2,
      recipient_user_id: 2,
      source: 'personal',
    });
    expect(status(form)).toBe('Gave 2 timber to alex.');
    expect(checkTribesTransfer).not.toHaveBeenCalled();
  });

  test('still gives goods when the server does not say how much room the citizen has', async () => {
    const props = await render();
    const form = sendForm();

    expect(radio(form, 'teammate', '2').parentElement!.textContent).not.toContain('free');
    await click(radio(form, 'teammate', '2'));
    await type(amountInput(form), '2');
    expect(status(form)).toBe("If alex's pack lacks room for all 2, nothing moves.");
    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'personal',
      item: 'timber',
      quantity: 2,
      recipient_user_id: 2,
      source: 'personal',
    });
  });

  test("explains a fellow citizen's full pack", async () => {
    const state = testState();
    state.tribes[0].members[1].pack_room = 0;
    await render({state});
    const form = sendForm();

    await click(radio(form, 'teammate', '2'));
    expect(status(form)).toBe("alex's pack is full. Choose another citizen or destination.");
    expect(amountInput(form).getAttribute('aria-invalid')).toBe('false');
    expect(buttonWith(form, 'Max').disabled).toBe(true);

    await type(amountInput(form), '1');
    expect(amountInput(form).getAttribute('aria-invalid')).toBe('true');
    expect(submitButton(form).disabled).toBe(true);
  });

  test('gives goods out of the warehouse too', async () => {
    const props = await render();
    const form = sendForm();

    await click(radio(form, 'from', 'country'));
    await click(radio(form, 'teammate', '2'));
    await type(amountInput(form), '4');
    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'personal',
      item: 'timber',
      quantity: 4,
      recipient_user_id: 2,
      source: 'tribe',
    });
  });

  test('keeps the amount when the server refuses', async () => {
    await render({act: jest.fn().mockResolvedValue(false)});
    const form = sendForm();

    await click(radio(form, 'teammate', '2'));
    await type(amountInput(form), '3');
    await click(submitButton(form));
    expect(status(form)).toBe('Nothing moved. The reason is shown at the bottom of the screen.');
    expect(amountInput(form).value).toBe('3');
  });
});

describe('sending goods to another country', () => {
  const chooseIndia = async (form: HTMLFormElement) => {
    await click(radio(form, 'to', 'abroad'));
    expect(status(form)).toBe('Choose the country that receives them.');
    const country = Array.from(form.querySelectorAll('select')).find((select) =>
      select.textContent?.includes('India'),
    )!;
    await choose(country, '2');
  };

  // Waits out the pause after the last change, so the form asks the server whether the goods fit
  const settle = async () =>
    act(async () => {
      jest.advanceTimersByTime(CHECK_DELAY);
    });

  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  test('asks the server whether the amount fits before sending', async () => {
    jest.mocked(checkTribesTransfer).mockImplementation(async (payload) => (payload.quantity === 5 ? FULL : FITS));
    const props = await render();
    const form = sendForm();

    await chooseIndia(form);
    expect(status(form)).toBe("Up to 5 can move if India's warehouse has room for them.");
    await type(amountInput(form), '6');
    expect(status(form)).toBe('Only 5 timber are free in your pack.');
    await settle();
    expect(checkTribesTransfer).not.toHaveBeenCalled();

    await type(amountInput(form), '5');
    expect(status(form)).toBe("Checking that India's warehouse has room…");
    expect(submitButton(form).disabled).toBe(false);
    await settle();
    expect(checkTribesTransfer).toHaveBeenLastCalledWith(
      {destination: 'tribe', item: 'timber', quantity: 5, recipient_tribe_id: 2, source: 'personal', tournament_id: 1},
      expect.any(AbortSignal),
    );
    expect(status(form)).toBe("India's warehouse lacks room for 5 timber. Try a smaller amount.");
    expect(amountInput(form).getAttribute('aria-invalid')).toBe('true');
    expect(submitButton(form).disabled).toBe(true);

    // Only the amount the player settles on is asked about
    await type(amountInput(form), '4');
    await type(amountInput(form), '3');
    await settle();
    expect(checkTribesTransfer).toHaveBeenCalledTimes(2);
    expect(status(form)).toBe("India's warehouse has room for 3 timber.");
    expect(submitButton(form).textContent).toBe('Send 3 timber to India');

    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'timber',
      quantity: 3,
      recipient_tribe_id: 2,
      source: 'personal',
    });
    expect(status(form)).toBe('Sent 3 timber to India.');
  });

  test('ignores an answer about an amount the player has since changed', async () => {
    let answer: (check: TribesTransferCheck) => void = () => undefined;
    jest.mocked(checkTribesTransfer).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          answer = resolve;
        }),
    );
    await render();
    const form = sendForm();

    await chooseIndia(form);
    await type(amountInput(form), '5');
    await settle();
    await type(amountInput(form), '3');
    await act(async () => answer(FULL));
    expect(status(form)).toBe("Checking that India's warehouse has room…");

    await settle();
    expect(status(form)).toBe("India's warehouse has room for 3 timber.");
  });

  test('says why the server would refuse a move', async () => {
    jest
      .mocked(checkTribesTransfer)
      .mockResolvedValueOnce(FULL)
      .mockResolvedValueOnce({detail: 'Not enough timber.', full: false, ok: false});
    await render();
    const form = sendForm();

    await chooseIndia(form);
    await type(amountInput(form), '1');
    await settle();
    expect(status(form)).toBe("India's warehouse is full. Choose another country.");
    expect(submitButton(form).disabled).toBe(true);

    await type(amountInput(form), '2');
    await settle();
    expect(status(form)).toBe('Not enough timber.');
    expect(submitButton(form).disabled).toBe(true);
  });

  test('still sends goods when the server cannot be asked', async () => {
    jest.mocked(checkTribesTransfer).mockRejectedValue(new Error('Network Error'));
    const props = await render();
    const form = sendForm();

    await chooseIndia(form);
    await type(amountInput(form), '2');
    await settle();
    expect(status(form)).toBe("If India's warehouse lacks room for all 2, nothing moves.");
    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'timber',
      quantity: 2,
      recipient_tribe_id: 2,
      source: 'personal',
    });
  });
});

describe('TNB', () => {
  test('notes the TNB held in buy orders', async () => {
    await render({state: listedState()});

    expect(coinsForm().textContent).toContain('+20 held in your buy orders');
    expect(coinsForm().textContent).toContain('+15 held in United States buy orders');
  });

  test('deposits into and withdraws from the treasury', async () => {
    const props = await render();
    const form = coinsForm();

    await type(amountInput(form), '1500');
    expect(status(form)).toBe('Your wallet holds only 1,000 TNB.');
    expect(submitButton(form).disabled).toBe(true);

    await type(amountInput(form), '250');
    expect(status(form)).toBe('The treasury will hold 450 TNB.');
    expect(submitButton(form).textContent).toBe('Deposit 250 TNB into the treasury');
    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('treasury_deposit', {amount: 250});
    expect(status(form)).toBe('Deposited 250 TNB into the treasury.');
    expect(amountInput(form).value).toBe('');

    await click(radio(form, 'direction', 'withdraw'));
    await click(buttonWith(form, 'Half'));
    expect(amountInput(form).value).toBe('100');
    expect(status(form)).toBe('Your wallet will hold 1,100 TNB.');
    await click(submitButton(form));
    expect(props.act).toHaveBeenLastCalledWith('treasury_withdraw', {amount: 100});
    expect(status(form)).toBe('Withdrew 100 TNB to your wallet.');
  });
});

describe('the treasury as a building', () => {
  const card = () => heading('TNB').parentElement!;

  test('says where the treasury stands and opens it on the map', async () => {
    const state = townState();
    state.tribes[0].sites!.treasury!.plot_id = 4;
    const props = await render({state});

    expect(card().textContent).toContain('The treasury is a building on the capital.');
    await click(buttonWith(card(), 'See it on the map'));
    expect(props.go).toHaveBeenCalledWith('world?plot=4');
  });

  test('leaves the treasury out for a player without a country', async () => {
    const state = testState();
    state.viewer!.tribe_id = null;
    await render({canPlay: false, state, tribe: undefined});

    expect(card().textContent).not.toContain('The treasury is a building');
    expect(buttonWith(card(), 'See it on the map')).toBeUndefined();
  });
});

describe('when goods cannot move', () => {
  test('explains why and disables every move once the tournament is over', async () => {
    const state = testState();
    state.tournament.status = 'finished';
    const props = await render({canPlay: false, state});
    const reason = 'This tournament is over. Goods are shown as it ended.';

    expect(container.textContent).toContain(reason);
    for (const form of [sendForm(), coinsForm()]) {
      expect(status(form)).toBe(reason);
      expect(
        Array.from(form.querySelectorAll<HTMLInputElement>('input, select')).every((field) => field.disabled),
      ).toBe(true);
      expect(submitButton(form).disabled).toBe(true);
    }

    // No stack has an arrow, and its panel says why nothing moves
    expect(quick('pack:timber')).toBeNull();
    expect(quick('country:timber')).toBeNull();
    await click(stack('pack:timber')!);
    expect(status(panelForm())).toBe(reason);
    expect(amountInput(panelForm()).disabled).toBe(true);
    expect(submitButton(panelForm()).disabled).toBe(true);
    expect(buttonWith(panel()!, 'Give to a fellow citizen or another country')).toBeUndefined();
    expect(props.act).not.toHaveBeenCalled();
  });

  test('shows a player without a country their pack and where to find one', async () => {
    const state = testState();
    state.viewer!.tribe_id = null;
    const props = await render({canPlay: false, state, tribe: undefined});

    expect(container.querySelector('#inventory-title')!.textContent).toBe('Your pack');
    expect(container.querySelectorAll('[role="meter"]')).toHaveLength(1);
    expect(stack('pack:timber')).not.toBeNull();
    expect(container.querySelector('[data-side="country"]')).toBeNull();
    expect(container.textContent).toContain('Warehouse and food store');
    expect(container.textContent).toContain('Join a country to move goods or TNB. Your pack stays with you.');
    expect(radio(sendForm(), 'from', 'country').disabled).toBe(true);

    await click(buttonWith(container, 'Find a country'));
    expect(props.go).toHaveBeenCalledWith('rosters');
  });

  test('asks a visitor to sign in', async () => {
    const state = testState();
    state.viewer = null;
    await render({canPlay: false, state, tribe: undefined});

    expect(container.textContent).toContain('Sign in to see your inventory');
    expect(container.querySelector('[role="meter"]')).toBeNull();
    expect(container.querySelector('form')).toBeNull();
  });
});
