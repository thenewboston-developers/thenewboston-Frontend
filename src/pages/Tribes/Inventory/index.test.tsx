import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesPanelProps, TribesState} from 'types/tribes';

import {NoticeContext} from '../notices';
import {testState} from '../testState';

import Inventory from './index';
import * as delta from './useDelta';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let alert: jest.Mock;
let container: HTMLDivElement;
let root: Root;

const buttonWith = (scope: ParentNode, text: string) =>
  Array.from(scope.querySelectorAll('button')).find((button) => button.textContent?.includes(text))!;
const click = async (element: HTMLElement) => act(async () => element.click());
const headings = () => Array.from(container.querySelectorAll('h2, h3')).map((heading) => heading.textContent);
const panel = () => container.querySelector<HTMLElement>('[data-panel]');
// The arrow on a stack that sends all of it across
const quick = (slot: string) =>
  container.querySelector<HTMLButtonElement>(`[data-slot="${slot}"] > button:not([aria-haspopup])`);
// A stack is named by its side and its good: "pack:timber"
const stack = (slot: string) =>
  container.querySelector<HTMLButtonElement>(`[data-slot="${slot}"] > button[aria-haspopup]`);
// The card that leads to the country's buildings on the map, and one building's line in it
const town = () =>
  Array.from(container.querySelectorAll('h3'))
    .find((heading) =>
      ["Your country's buildings", 'Warehouse, food store and treasury'].includes(heading.textContent!),
    )!
    .closest('section')!;
const building = (name: string) =>
  Array.from(town().querySelectorAll('li')).find((line) =>
    line.querySelector('strong')!.textContent!.startsWith(name),
  )!;

const press = async (key: string) =>
  act(async () => {
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key}));
  });

// jsdom has no pointer events, and React reads a mouse event of the same name as one
const pointer = (target: EventTarget, name: string, x = 0, y = 0) =>
  target.dispatchEvent(new MouseEvent(name, {bubbles: true, button: 0, clientX: x, clientY: y}));

const render = async (overrides: Partial<TribesPanelProps> = {}) => {
  const state = overrides.state ?? townState();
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
      <NoticeContext.Provider value={alert}>
        <Inventory {...props} />
      </NoticeContext.Provider>,
    );
  });
  return props;
};

// The country as the server describes it: its warehouse, food store, treasury and shipping depot stand on plot 1,
// the warehouse at level 2. The viewer carries 5 timber.
const townState = (): TribesState => {
  const state = testState();
  const site = {level: 1, plot_id: 1, status: 'ready', x: 0, y: 0};
  state.catalog.store_room = {food_store: 500, warehouse: 1000};
  state.tribes[0].sites = {
    food_store: {...site, id: 12},
    furnace: null,
    shipping_depot: {...site, id: 14},
    treasury: {...site, id: 13},
    warehouse: {...site, id: 11, level: 2},
    workshop: null,
  };
  state.tribes[0].storage = {food: {capacity: 500, used: 8}, materials: {capacity: 2000, used: 20}};
  return state;
};

// The viewer's pack has 5 timber free, 2 more listed for sale and 5 set aside for work
const listedState = (): TribesState => {
  const state = townState();
  state.viewer!.reserved = {timber: 5};
  state.viewer!.storage = {capacity: 100, used: 12};
  state.tribes[0].reserved = {timber: 7};
  state.listings = [
    {account: 'personal', id: 1, item: 'timber', kind: 'sell', price: 4, quantity: 2, tribe_id: 1, user_id: 1},
    {account: 'tribe', id: 2, item: 'timber', kind: 'sell', price: 4, quantity: 3, tribe_id: 1, user_id: 2},
  ];
  return state;
};

beforeEach(() => {
  alert = jest.fn();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  jest.restoreAllMocks();
});

describe('the combined inventory', () => {
  test('shows how full the pack and both country stores are', async () => {
    await render({state: listedState()});

    const meters = Array.from(container.querySelectorAll('[role="meter"]')).map((meter) => [
      meter.getAttribute('aria-label'),
      meter.getAttribute('aria-valuetext'),
    ]);
    expect(meters).toEqual([
      ['My pack space', '12 of 100 spaces used, 88 free'],
      ['Warehouse space', '20 of 2,000 spaces used, 1,980 free'],
      ['Food store space', '8 of 500 spaces used, 492 free'],
    ]);
    const pack = container.querySelector('[aria-label="What fills your pack"]')!.textContent;
    expect(pack).toContain('5 available');
    expect(pack).toContain('2 listed for sale');
    expect(pack).toContain('5 reserved for work');
    expect(container.textContent).toContain('Yours alone');
    expect(container.textContent).toContain(
      'Pick a stack to move it between your pack and the warehouse or food store',
    );
  });

  test('shows all goods together and keeps links to the country buildings', async () => {
    await render();

    expect(headings()).toEqual(['Your inventory', 'My pack', 'Warehouse', 'Food store', "Your country's buildings"]);
    expect(container.querySelector('[data-store="warehouse"]')).not.toBeNull();
    expect(container.querySelector('[data-store="food_store"]')).not.toBeNull();
    expect(stack('pack:timber')).not.toBeNull();
    expect(stack('country:timber')).not.toBeNull();
    expect(stack('country:bread')).not.toBeNull();
  });

  test('shows every good it holds, with listed and reserved goods counted', async () => {
    await render({state: listedState()});

    const labels = Array.from(container.querySelectorAll('[data-side="pack"] [data-slot] > button[aria-haspopup]')).map(
      (button) => button.getAttribute('aria-label'),
    );
    expect(labels).toEqual(['Timber: 5 in my pack, 2 listed for sale, 5 set aside for work']);
    // The pack keeps its spare pockets, so goods that arrive have a place to land
    expect(container.querySelectorAll('[data-side="pack"] [data-pocket]')).toHaveLength(11);
  });

  test('says so when it is empty', async () => {
    const state = townState();
    state.viewer!.inventory = {};
    state.viewer!.storage = {capacity: 100, used: 0};
    await render({state});

    expect(container.querySelector('[data-side="pack"] [data-slot]')).toBeNull();
    expect(container.textContent).toContain('Your pack is empty.');
  });

  test('says a full pack stops gathering', async () => {
    const state = townState();
    state.viewer!.storage = {capacity: 100, used: 100};
    await render({state});

    expect(container.querySelector('[data-side="pack"]')!.textContent).toContain(
      'Full. Gathering stops until it has room. Move goods to the warehouse or food store, or use them.',
    );
  });

  test('says meals in it feed no one', async () => {
    const state = townState();
    state.viewer!.inventory = {bread: 3, timber: 5};
    state.viewer!.storage = {capacity: 100, used: 8};
    await render({state});

    expect(container.querySelector('[data-side="pack"]')!.textContent).toContain(
      '3 meals here feed no one. Citizens eat only from the food store.',
    );
  });

  test('moves material and food stacks to the appropriate store from one page', async () => {
    const state = townState();
    state.viewer!.inventory = {bread: 3, timber: 5};
    const props = await render({state});

    await click(quick('pack:timber')!);
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'timber',
      quantity: 5,
      source: 'personal',
    });
    await click(quick('pack:bread')!);
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'bread',
      quantity: 3,
      source: 'personal',
    });
    await click(quick('country:bread')!);
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'personal',
      item: 'bread',
      quantity: 8,
      source: 'tribe',
    });
  });
});

describe('the buildings on the map', () => {
  test('says what each one is for and how it stands', async () => {
    await render();

    expect(Array.from(town().querySelectorAll('li')).map((line) => line.querySelector('strong')!.textContent)).toEqual([
      'Warehouse',
      'Food store',
      'Treasury',
      'Shipping depot',
    ]);
    expect(building('Warehouse').textContent).toContain('Materials and tools · 1,980 of 2,000 spaces free');
    expect(building('Food store').textContent).toContain(
      'Wheat, fish and meals · 492 of 500 spaces free · meals for about 1 day',
    );
    expect(building('Treasury').textContent).toContain('Your country’s TNB · 200 TNB');
    expect(building('Shipping depot').textContent).toContain('Sends goods to another country');
    expect(town().textContent).toContain("Open your country's buildings");
  });

  test('opens each one on the plot it stands on', async () => {
    const state = townState();
    state.tribes[0].sites!.shipping_depot!.plot_id = 4;
    const props = await render({state});

    await click(buttonWith(town(), 'Open the warehouse'));
    expect(props.go).toHaveBeenLastCalledWith('world?plot=1&place=warehouse');
    await click(buttonWith(town(), 'Open the food store'));
    expect(props.go).toHaveBeenLastCalledWith('world?plot=1&place=food_store');
    await click(buttonWith(town(), 'Open the treasury'));
    expect(props.go).toHaveBeenLastCalledWith('world?plot=1&place=treasury');
    await click(buttonWith(town(), 'Open the shipping depot'));
    expect(props.go).toHaveBeenLastCalledWith('world?plot=4&place=shipping_depot');
  });

  test('marks a store that is full, and one with no meals left', async () => {
    const state = townState();
    state.tribes[0].food = 0;
    state.tribes[0].hungry = true;
    state.tribes[0].storage!.materials = {capacity: 2000, used: 2000};
    await render({state});

    expect(building('Warehouse').querySelector('strong')!.textContent).toBe('WarehouseFull');
    expect(building('Warehouse').textContent).toContain('0 of 2,000 spaces free');
    expect(building('Food store').textContent).toContain('492 of 500 spaces free · no meals left');
  });

  test('lists only the buildings the country has', async () => {
    const state = townState();
    state.tribes[0].sites!.shipping_depot = null;
    await render({state});

    expect(building('Shipping depot')).toBeUndefined();
    expect(building('Treasury')).toBeDefined();
  });
});

describe('stacks', () => {
  test('only redraws the selected stack when opening and closing, and none on a clock tick', async () => {
    // Each spot checks for a change in its count on render, even on an empty shelf.
    const renders = jest.spyOn(delta, 'useDelta');
    const props = await render();
    expect(renders).toHaveBeenCalledTimes(container.querySelectorAll('[data-slot]').length);

    renders.mockClear();
    await click(stack('pack:timber')!);
    expect(renders).toHaveBeenCalledTimes(1);
    expect(renders).toHaveBeenCalledWith(5);

    renders.mockClear();
    await render({...props, now: props.now + 1000});
    expect(renders).not.toHaveBeenCalled();
    await press('Escape');
    expect(renders).toHaveBeenCalledTimes(1);
    expect(document.activeElement).toBe(stack('pack:timber'));
  });

  test('quick moves respect the latest busy state, permissions and pack space', async () => {
    const props = await render();
    await render({...props, busy: true});
    await click(quick('country:timber')!);
    expect(props.act).not.toHaveBeenCalled();

    const state = townState();
    state.viewer!.has_asset_access = false;
    await render({state});
    expect(quick('country:timber')).toBeNull();

    const updated = townState();
    updated.viewer!.storage = {capacity: 100, used: 98};
    const latest = await render({state: updated});
    await click(quick('country:timber')!);
    expect(latest.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'personal',
      item: 'timber',
      quantity: 2,
      source: 'tribe',
    });
    expect(props.act).not.toHaveBeenCalled();
  });

  test('opens the panel of a stack and closes it with Escape', async () => {
    await render();
    const timber = stack('pack:timber')!;
    expect(timber.getAttribute('aria-expanded')).toBe('false');

    await click(timber);
    expect(timber.getAttribute('aria-expanded')).toBe('true');
    expect(panel()!.getAttribute('role')).toBe('dialog');
    expect(document.getElementById(panel()!.getAttribute('aria-labelledby')!)!.textContent).toBe('Timber');
    expect(panel()!.textContent).toContain('5 free in your pack');
    // The player goes straight to the action that moves the selected stack
    expect(document.activeElement).toBe(buttonWith(panel()!, 'Store all 5 timber in the warehouse'));

    await press('Escape');
    expect(panel()).toBeNull();
    expect(timber.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(timber);
  });

  test('closes the panel on a second click and on a press outside it', async () => {
    await render();

    await click(stack('pack:timber')!);
    await click(stack('pack:timber')!);
    expect(panel()).toBeNull();

    await click(stack('pack:timber')!);
    expect(panel()).not.toBeNull();
    await act(async () => {
      pointer(container.querySelector('#inventory-title')!, 'pointerdown');
    });
    expect(panel()).toBeNull();
  });

  test('opens transfer panels for both stores without leaving the inventory', async () => {
    const props = await render();

    await click(stack('country:timber')!);
    expect(buttonWith(panel()!, 'Take all 20 timber into my pack')).toBeDefined();
    await click(buttonWith(panel()!, 'Take all 20 timber into my pack'));
    expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
      destination: 'personal',
      item: 'timber',
      quantity: 20,
      source: 'tribe',
    });

    await click(stack('country:bread')!);
    expect(buttonWith(panel()!, 'Take all 8 bread into my pack')).toBeDefined();
    expect(props.go).not.toHaveBeenCalled();
  });

  test('hands a stack to the shipping depot, which sends it to another country', async () => {
    const props = await render();

    await click(stack('pack:timber')!);
    await click(buttonWith(panel()!, 'Send to another country'));
    expect(panel()).toBeNull();
    expect(props.go).toHaveBeenLastCalledWith('world?plot=1&place=shipping_depot&item=timber&from=pack');
  });

  test('offers no way abroad in a country without a shipping depot', async () => {
    const state = townState();
    state.tribes[0].sites!.shipping_depot = null;
    await render({state});

    await click(stack('pack:timber')!);
    expect(buttonWith(panel()!, 'Store all 5 timber in the warehouse')).toBeDefined();
    expect(buttonWith(panel()!, 'Send to another country')).toBeUndefined();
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

    await click(buttonWith(panel()!, 'Buy or sell at the marketplace'));
    expect(props.go).toHaveBeenCalledWith('market');
  });
});

describe('when goods cannot move', () => {
  test('says why once the tournament is over, and still opens the buildings', async () => {
    const state = townState();
    state.tournament.status = 'finished';
    const props = await render({canPlay: false, state});

    expect(container.textContent).toContain('This tournament is over. Goods are shown as it ended.');
    await click(stack('pack:timber')!);
    expect(buttonWith(panel()!, 'Send to another country')).toBeUndefined();
    expect(quick('pack:timber')).toBeNull();
    expect(quick('country:bread')).toBeNull();
    await click(buttonWith(town(), 'Open the warehouse'));
    expect(props.go).toHaveBeenLastCalledWith('world?plot=1&place=warehouse');
    expect(props.act).not.toHaveBeenCalled();
  });

  test('shows a player without a country their pack and where to find one', async () => {
    const state = townState();
    state.viewer!.tribe_id = null;
    const props = await render({canPlay: false, state, tribe: undefined});

    expect(container.querySelector('#inventory-title')!.textContent).toBe('Your inventory');
    expect(container.querySelectorAll('[role="meter"]')).toHaveLength(1);
    expect(stack('pack:timber')).not.toBeNull();
    expect(town().textContent).toContain('Warehouse, food store and treasury');
    expect(buttonWith(town(), 'Open the')).toBeUndefined();
    expect(container.textContent).toContain('Join a country to move goods or TNB. Your pack stays with you.');

    await click(buttonWith(container, 'Find a country'));
    expect(props.go).toHaveBeenCalledWith('rosters');
  });

  test('asks a visitor to sign in', async () => {
    const state = townState();
    state.viewer = null;
    await render({canPlay: false, state, tribe: undefined});

    expect(container.textContent).toContain('Sign in to see your inventory');
    expect(container.querySelector('[role="meter"]')).toBeNull();
    expect(container.querySelector('form')).toBeNull();
  });
});
