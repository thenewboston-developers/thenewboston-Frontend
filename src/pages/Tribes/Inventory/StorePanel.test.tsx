import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesPanelProps, TribesState, TribesStore} from 'types/tribes';

import {NoticeContext} from '../notices';
import {testState} from '../testState';

import StorePanel from './StorePanel';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let alert: jest.Mock;
let container: HTMLDivElement;
let root: Root;

const buttonWith = (scope: ParentNode, text: string) =>
  Array.from(scope.querySelectorAll('button')).find((button) => button.textContent?.includes(text))!;
const click = async (element: HTMLElement) => act(async () => element.click());
const meters = () =>
  Array.from(container.querySelectorAll('[role="meter"]')).map((meter) => meter.getAttribute('aria-label'));
const panel = () => container.querySelector<HTMLElement>('[data-panel]');
// jsdom has no pointer events, and React reads a mouse event of the same name as one
const pointer = (target: EventTarget, name: string, x = 0, y = 0) =>
  target.dispatchEvent(new MouseEvent(name, {bubbles: true, button: 0, clientX: x, clientY: y}));
// The arrow on a stack that sends all of it across
const quick = (slot: string) =>
  container.querySelector<HTMLButtonElement>(`[data-slot="${slot}"] > button:not([aria-haspopup])`);
// A stack is named by its side and its good: "pack:timber", "country:bread"
const stack = (slot: string) =>
  container.querySelector<HTMLButtonElement>(`[data-slot="${slot}"] > button[aria-haspopup]`);

// The viewer carries 5 timber and 3 bread. The country's warehouse is at level 2 and its food store at level 1, and
// a lumber camp with 60 timber waiting feeds the warehouse.
const townState = (): TribesState => {
  const state = testState();
  const site = {level: 1, plot_id: 1, status: 'ready', x: 0, y: 0};
  state.catalog.store_room = {food_store: 500, warehouse: 1000};
  state.tribes[0].output = [
    {capacity: 100, id: 21, item: 'lumber_camp', plot_id: 1, resource: 'timber', store: 'warehouse', stored: 60},
  ];
  state.tribes[0].sites = {
    food_store: {...site, id: 12},
    furnace: null,
    treasury: {...site, id: 13},
    warehouse: {...site, id: 11, level: 2},
    workshop: null,
  };
  state.tribes[0].storage = {food: {capacity: 500, used: 8}, materials: {capacity: 2000, used: 20}};
  state.viewer!.inventory = {bread: 3, timber: 5};
  state.viewer!.storage = {capacity: 100, used: 8};
  return state;
};

const render = async (store: TribesStore, overrides: Partial<TribesPanelProps> = {}) => {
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
        <StorePanel {...props} store={store} />
      </NoticeContext.Provider>,
    );
  });
  return props;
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
});

test('shows the pack beside the warehouse alone', async () => {
  await render('warehouse');

  expect(meters()).toEqual(['My pack space', 'Warehouse space']);
  expect(container.querySelector('[data-store="food_store"]')).toBeNull();
  expect(stack('pack:timber')).not.toBeNull();
  expect(stack('pack:bread')).not.toBeNull();
  expect(stack('country:timber')).not.toBeNull();
  expect(stack('country:bread')).toBeNull();
  expect(container.textContent).toContain('Pick a stack to move it between your pack and the warehouse');
  // The place that embeds the panel names it, and sending goods to someone else stays on the Inventory page
  expect(container.querySelector('h2')).toBeNull();
  expect(container.querySelector('form')).toBeNull();
});

test('shows the pack beside the food store alone', async () => {
  await render('food_store');

  expect(meters()).toEqual(['My pack space', 'Food store space']);
  expect(container.querySelector('[data-store="warehouse"]')).toBeNull();
  expect(stack('country:bread')).not.toBeNull();
  expect(stack('country:timber')).toBeNull();
  expect(container.textContent).toContain('8 meals feed 2 citizens for about 1 day.');
});

test('moves a stack between the pack and the store with its arrow', async () => {
  const props = await render('warehouse');

  await click(quick('pack:timber')!);
  expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
    destination: 'tribe',
    item: 'timber',
    quantity: 5,
    source: 'personal',
  });
  await click(quick('country:timber')!);
  expect(props.act).toHaveBeenLastCalledWith('transfer_items', {
    destination: 'personal',
    item: 'timber',
    quantity: 20,
    source: 'tribe',
  });
});

test('opens the move panel of a stack without the way to send goods to someone else', async () => {
  const props = await render('warehouse');

  await click(stack('pack:timber')!);
  expect(panel()!.textContent).toContain('5 free in your pack');
  expect(buttonWith(panel()!, 'Store all 5 timber in the warehouse')).toBeDefined();
  expect(buttonWith(panel()!, 'Send to another country')).toBeUndefined();
  await click(buttonWith(panel()!, 'Buy or sell in the Marketplace'));
  expect(props.go).toHaveBeenCalledWith('market');
});

test('collects from the buildings that feed the store', async () => {
  const props = await render('warehouse');
  const collect = buttonWith(container, 'Collect from all buildings');

  expect(document.getElementById(collect.getAttribute('aria-describedby')!)!.textContent).toContain(
    '60 goods wait in 1 building.',
  );
  await click(collect);
  expect(props.act).toHaveBeenCalledWith('collect_all', {store: 'warehouse'});
});

test('collects into the food store from farms and docks', async () => {
  const state = townState();
  state.tribes[0].output = [
    {capacity: 100, id: 23, item: 'farm', plot_id: 1, resource: 'wheat', store: 'food_store', stored: 25},
  ];
  const props = await render('food_store', {state});

  await click(buttonWith(container, 'Collect from all farms and docks'));
  expect(props.act).toHaveBeenCalledWith('collect_all', {store: 'food_store'});
});

test('says the level of the store without leading to the map it is opened from', async () => {
  await render('warehouse');

  expect(container.textContent).toContain('Level 2 of 5. Each level holds 1,000 spaces.');
  expect(buttonWith(container, 'on the map')).toBeUndefined();
});

describe('goods kept in the store that is not shown', () => {
  afterEach(() => {
    delete (document as {elementFromPoint?: unknown}).elementFromPoint;
  });

  test('says meals in the pack feed no one and sends them to the food store with their arrow', async () => {
    const props = await render('warehouse');

    expect(container.querySelector('[data-side="pack"]')!.textContent).toContain(
      '3 meals here feed no one. Citizens eat only from the food store.',
    );
    expect(quick('pack:bread')!.getAttribute('aria-label')).toBe('Store all 3 bread in the food store');
    await click(quick('pack:bread')!);
    expect(props.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'tribe',
      item: 'bread',
      quantity: 3,
      source: 'personal',
    });
  });

  test('does not send them there when they are dropped on the store that is shown', async () => {
    const props = await render('warehouse');
    document.elementFromPoint = jest.fn(() => container.querySelector('[data-side="country"] h3'));

    await act(async () => {
      pointer(stack('pack:bread')!, 'pointerdown');
      pointer(window, 'pointermove', 40, 40);
    });
    expect(container.querySelector('[data-side="country"]')!.textContent).not.toContain('Drop to store');
    await act(async () => {
      pointer(window, 'pointerup', 40, 40);
    });
    expect(alert).toHaveBeenCalledWith('Bread is kept in the food store. Pick the stack to send it.');
    expect(props.act).not.toHaveBeenCalled();
  });
});

describe('when goods cannot move', () => {
  test('says why and offers no move once the tournament is over', async () => {
    const state = townState();
    state.tournament.status = 'finished';
    const props = await render('warehouse', {canPlay: false, state});

    expect(container.textContent).toContain('This tournament is over. Goods are shown as it ended.');
    expect(quick('pack:timber')).toBeNull();
    expect(buttonWith(container, 'Collect from all')).toBeUndefined();
    expect(props.act).not.toHaveBeenCalled();
  });

  test('shows nothing to a player without a country or a visitor', async () => {
    const state = townState();
    state.viewer!.tribe_id = null;
    await render('warehouse', {canPlay: false, state, tribe: undefined});
    expect(container.textContent).toBe('');

    state.viewer = null;
    await render('warehouse', {canPlay: false, state, tribe: undefined});
    expect(container.textContent).toBe('');
  });
});

describe('upgrading the pack', () => {
  // A server that lets packs grow: 50 spaces a level, up to level 5, for 10 leather for each level the pack has
  const levelled = (pack: number, warehouse: number, level?: number): TribesState => {
    const state = townState();
    state.catalog.max_pack_level = 5;
    state.catalog.pack_level_room = 50;
    state.catalog.pack_upgrade = {leather: 10};
    state.tribes[0].inventory = {...state.tribes[0].inventory, leather: warehouse};
    state.viewer!.inventory = {...state.viewer!.inventory, leather: pack};
    if (level) {
      state.viewer!.pack_level = level;
      state.viewer!.storage.capacity = 100 + 50 * (level - 1);
    }
    return state;
  };
  const upgrade = () => buttonWith(container, 'Upgrade to level');
  // The line that says what the upgrade brings and costs, which the button is described by
  const terms = () => document.getElementById(upgrade().getAttribute('aria-describedby')!)!.textContent;
  // Every pocket the pack is drawn with, holding a stack or not
  const pockets = () => container.querySelectorAll('[data-side="pack"] :is([data-pocket], [data-slot])').length;

  test('says the level of the pack and pays for the next from the pack', async () => {
    const props = await render('warehouse', {state: levelled(12, 40)});

    expect(container.querySelector('[data-side="pack"]')!.textContent).toContain(
      'Level 1 of 5. Each level adds 50 spaces.',
    );
    expect(upgrade().textContent).toBe('Upgrade to level 2');
    expect(upgrade().disabled).toBe(false);
    expect(terms()).toBe('Holds 150 after. Costs 10 leather from your pack.');
    await click(upgrade());
    expect(props.act).toHaveBeenCalledTimes(1);
    expect(props.act).toHaveBeenCalledWith('upgrade_pack', {level: 2, source: 'personal'});
  });

  test('pays from the warehouse when the pack does not hold the price', async () => {
    const props = await render('food_store', {state: levelled(4, 35)});

    expect(terms()).toBe('Holds 150 after. Costs 10 leather from the warehouse.');
    await click(upgrade());
    expect(props.act).toHaveBeenCalledWith('upgrade_pack', {level: 2, source: 'tribe'});
  });

  test('asks more for each level and draws a bigger pack', async () => {
    await render('warehouse', {state: levelled(0, 0)});
    expect(pockets()).toBe(12);

    const props = await render('warehouse', {state: levelled(30, 0, 3)});

    expect(container.textContent).toContain('Level 3 of 5. Each level adds 50 spaces.');
    expect(upgrade().textContent).toBe('Upgrade to level 4');
    expect(terms()).toBe('Holds 250 after. Costs 30 leather from your pack.');
    // Two levels, four pockets each
    expect(pockets()).toBe(20);
    await click(upgrade());
    expect(props.act).toHaveBeenCalledWith('upgrade_pack', {level: 4, source: 'personal'});
  });

  test('says what the player has when neither place holds the price', async () => {
    const props = await render('warehouse', {state: levelled(4, 9)});

    expect(upgrade().disabled).toBe(true);
    expect(terms()).toBe('Holds 150 after. Costs 10 leather. Your pack has 4 leather and the warehouse has 9 leather.');
    await click(upgrade());
    expect(props.act).not.toHaveBeenCalled();
  });

  test('waits while another action is on its way', async () => {
    await render('warehouse', {busy: true, state: levelled(12, 40)});

    expect(upgrade().disabled).toBe(true);
  });

  test('offers nothing more at the highest level', async () => {
    await render('warehouse', {state: levelled(500, 500, 5)});

    expect(container.textContent).toContain('Level 5 of 5. Your pack is as big as a pack gets.');
    expect(upgrade()).toBeUndefined();
  });

  test('shows the level without the button once the tournament is over', async () => {
    const state = levelled(12, 40, 2);
    state.tournament.status = 'finished';
    await render('warehouse', {canPlay: false, state});

    expect(container.textContent).toContain('Level 2 of 5. Each level adds 50 spaces.');
    expect(upgrade()).toBeUndefined();
  });

  test('leaves the pack as it was on a server without pack levels', async () => {
    await render('warehouse');

    expect(container.querySelector('[data-side="pack"]')!.textContent).not.toContain('Level');
    expect(upgrade()).toBeUndefined();
    expect(pockets()).toBe(12);
  });
});
