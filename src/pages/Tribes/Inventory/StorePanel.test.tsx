import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesPanelProps, TribesState, TribesStore} from 'types/tribes';
import {captureAnalyticsEvent} from 'utils/analytics';

import {NoticeContext} from '../notices';
import {testState} from '../testState';

import StorePanel from './StorePanel';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let alert: jest.Mock;
let container: HTMLDivElement;
let root: Root;

const amountInput = (form: HTMLFormElement) => form.querySelector<HTMLInputElement>('input[inputmode="numeric"]')!;
const buttonWith = (scope: ParentNode, text: string) =>
  Array.from(scope.querySelectorAll('button')).find((button) => button.textContent?.includes(text))!;
const click = async (element: HTMLElement) => act(async () => element.click());
// The store the pack stands beside, as it is drawn
const country = () => container.querySelector<HTMLElement>('[data-store]')!;
const meters = () =>
  Array.from(container.querySelectorAll('[role="meter"]')).map((meter) => meter.getAttribute('aria-label'));
const panel = () => container.querySelector<HTMLElement>('[data-panel]');
const panelForm = () => panel()!.querySelector('form')!;
// jsdom has no pointer events, and React reads a mouse event of the same name as one
const pointer = (target: EventTarget, name: string, x = 0, y = 0) =>
  target.dispatchEvent(new MouseEvent(name, {bubbles: true, button: 0, clientX: x, clientY: y}));
// The arrow on a stack that sends all of it across
const quick = (slot: string) =>
  container.querySelector<HTMLButtonElement>(`[data-slot="${slot}"] > button:not([aria-haspopup])`);
// A stack is named by its side and its good: "pack:timber", "country:bread"
const stack = (slot: string) =>
  container.querySelector<HTMLButtonElement>(`[data-slot="${slot}"] > button[aria-haspopup]`);
const status = (form: HTMLFormElement) => form.querySelector('[id$="-status"]')!.textContent;
const submitButton = (form: HTMLFormElement) => form.querySelector<HTMLButtonElement>('button[type="submit"]')!;

const press = async (key: string) =>
  act(async () => {
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key}));
  });

const type = async (input: HTMLInputElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });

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
    shipping_depot: {...site, id: 14},
    treasury: {...site, id: 13},
    warehouse: {...site, id: 11, level: 2},
    workshop: null,
  };
  state.tribes[0].storage = {food: {capacity: 500, used: 8}, materials: {capacity: 2000, used: 20}};
  state.viewer!.inventory = {bread: 3, timber: 5};
  state.viewer!.storage = {capacity: 100, used: 8};
  return state;
};

// The country before the server says where its buildings stand. The viewer carries 5 timber, the warehouse holds 20
// timber of 100 spaces and the food store 8 bread of 100.
const plainState = (): TribesState => testState();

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
  ];
  return state;
};

// A country whose production buildings wait to be collected from: a full lumber camp and a quarry feed the warehouse,
// and an empty farm feeds the food store
const feedState = (): TribesState => {
  const state = townState();
  state.tribes[0].output = [
    {capacity: 100, id: 21, item: 'lumber_camp', plot_id: 1, resource: 'timber', store: 'warehouse', stored: 100},
    {capacity: 100, id: 22, item: 'quarry', plot_id: 1, resource: 'stone', store: 'warehouse', stored: 40},
    {capacity: 100, id: 23, item: 'farm', plot_id: 1, resource: 'wheat', store: 'food_store', stored: 0},
  ];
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
  jest.mocked(captureAnalyticsEvent).mockClear();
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
  // The place that embeds the panel names it, and goods are sent to another country from the shipping depot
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

test('keeps deposits available while preventing withdrawals and shipments from shared storage', async () => {
  const state = townState();
  state.viewer!.has_asset_access = false;
  state.tribes[0].members[0].has_asset_access = false;
  const props = await render('food_store', {state});
  expect(container).toHaveTextContent('8 meals feed 1 citizen for about 2 days.');
  expect(buttonWith(container, 'Collect from all')).toBeUndefined();
  expect(quick('country:bread')).toBeNull();
  await click(stack('country:bread')!);
  expect(status(panelForm())).toContain('Ask your leader for access');
  expect(submitButton(panelForm())).toBeDisabled();
  expect(buttonWith(panel()!, 'Send to another country')).toBeUndefined();
  await click(quick('pack:bread')!);
  expect(props.act).toHaveBeenCalledWith('transfer_items', {
    destination: 'tribe',
    item: 'bread',
    quantity: 3,
    source: 'personal',
  });

  state.viewer!.has_asset_access = true;
  await render('food_store', {state});
  expect(quick('country:bread')).toBeEnabled();
  expect(buttonWith(container, 'Collect from all')).toBeDefined();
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

test('opens the move panel of a stack, which leads to the marketplace and to the shipping depot', async () => {
  const state = townState();
  state.tribes[0].sites!.shipping_depot!.plot_id = 4;
  const props = await render('warehouse', {state});

  await click(stack('pack:timber')!);
  expect(panel()!.textContent).toContain('5 free in your pack');
  expect(buttonWith(panel()!, 'Store all 5 timber in the warehouse')).toBeDefined();
  // A game without a marketplace keeps the market on a page of its own
  await click(buttonWith(panel()!, 'Buy or sell at the marketplace'));
  expect(props.go).toHaveBeenLastCalledWith('market');

  // Goods leave for another country from the shipping depot, which opens on the stack that asked
  await click(buttonWith(panel()!, 'Send to another country'));
  expect(panel()).toBeNull();
  expect(props.go).toHaveBeenLastCalledWith('world?plot=4&place=shipping_depot&item=timber&from=pack');

  await click(stack('country:timber')!);
  await click(buttonWith(panel()!, 'Send to another country'));
  expect(props.go).toHaveBeenLastCalledWith('world?plot=4&place=shipping_depot&item=timber&from=country');
});

test('offers no way abroad in a country without a shipping depot', async () => {
  const state = townState();
  state.tribes[0].sites!.shipping_depot = null;
  await render('warehouse', {state});

  await click(stack('pack:timber')!);
  expect(buttonWith(panel()!, 'Store all 5 timber in the warehouse')).toBeDefined();
  expect(buttonWith(panel()!, 'Send to another country')).toBeUndefined();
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

    const reason = 'This tournament is over. Goods are shown as it ended.';
    expect(container.textContent).toContain(reason);
    expect(buttonWith(container, 'Collect from all')).toBeUndefined();
    expect(country().textContent).toContain('Level 2 of 5.');

    // No stack has an arrow, and its panel says why nothing moves
    expect(quick('pack:timber')).toBeNull();
    expect(quick('country:timber')).toBeNull();
    await click(stack('pack:timber')!);
    expect(status(panelForm())).toBe(reason);
    expect(amountInput(panelForm()).disabled).toBe(true);
    expect(submitButton(panelForm()).disabled).toBe(true);
    expect(buttonWith(panel()!, 'Send to another country')).toBeUndefined();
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
  // What the button is described by: the price, then where it is paid from or what the player has toward it
  const terms = () =>
    upgrade()
      .getAttribute('aria-describedby')!
      .split(' ')
      .map((id) => document.getElementById(id)!.textContent)
      .join(' ');
  const offer = () => container.querySelector<HTMLElement>('[data-side="pack"] section[aria-labelledby]');
  // Every pocket the pack is drawn with, holding a stack or not
  const pockets = () => container.querySelectorAll('[data-side="pack"] :is([data-pocket], [data-slot])').length;

  test('offers the room the next level adds and pays for it from the pack', async () => {
    const props = await render('warehouse', {state: levelled(12, 40)});

    expect(offer()).toHaveTextContent('Room for 50 more goods');
    expect(offer()).toHaveTextContent('Yours in every country, and ready the moment you pay.');
    expect(offer()).toHaveTextContent('Spaces100 to 150+50%');
    expect(offer()!.querySelector('[role="img"]')).toHaveAttribute(
      'aria-label',
      'Level 1 of 5. Spaces at each level: 100, 150, 200, 250 and 300.',
    );
    expect(upgrade().textContent).toBe('Upgrade to level 2');
    expect(upgrade().disabled).toBe(false);
    expect(terms()).toBe('10 leather Paid from your pack.');
    await click(upgrade());
    expect(props.act).toHaveBeenCalledTimes(1);
    expect(props.act).toHaveBeenCalledWith('upgrade_pack', {level: 2, source: 'personal'});
  });

  test('pays from the warehouse when the pack does not hold the price', async () => {
    const props = await render('food_store', {state: levelled(4, 35)});

    expect(terms()).toBe('10 leather Paid from the warehouse.');
    await click(upgrade());
    expect(props.act).toHaveBeenCalledWith('upgrade_pack', {level: 2, source: 'tribe'});
  });

  test('upgrades from personal goods only until the leader grants access', async () => {
    const state = levelled(4, 35);
    state.viewer!.has_asset_access = false;
    const blocked = await render('warehouse', {state});
    expect(terms()).toContain('Only goods in your pack can pay for this upgrade.');
    expect(upgrade()).toBeDisabled();
    await click(upgrade());
    expect(blocked.act).not.toHaveBeenCalled();
    const stocked = levelled(10, 35);
    stocked.viewer!.has_asset_access = false;
    const allowed = await render('warehouse', {state: stocked});
    await click(upgrade());
    expect(allowed.act).toHaveBeenCalledWith('upgrade_pack', {level: 2, source: 'personal'});
  });

  test('asks more for each level and draws a bigger pack', async () => {
    await render('warehouse', {state: levelled(0, 0)});
    expect(pockets()).toBe(12);

    const props = await render('warehouse', {state: levelled(30, 0, 3)});

    expect(offer()).toHaveTextContent('Spaces200 to 250+25%');
    expect(upgrade().textContent).toBe('Upgrade to level 4');
    expect(terms()).toBe('30 leather Paid from your pack.');
    // Two levels, four pockets each
    expect(pockets()).toBe(20);
    await click(upgrade());
    expect(props.act).toHaveBeenCalledWith('upgrade_pack', {level: 4, source: 'personal'});
  });

  test('says what the player has when neither place holds the price, and leads to crafting it', async () => {
    const state = levelled(4, 9);
    state.catalog.recipes.leather = {inputs: {animal_hide: 2}, seconds: 120, facility: null};
    const props = await render('warehouse', {state});

    expect(upgrade().disabled).toBe(true);
    expect(terms()).toBe('10 leather Your pack has 4 leather and the warehouse has 9 leather.');
    await click(upgrade());
    expect(props.act).not.toHaveBeenCalled();
    await click(buttonWith(container, 'Craft leather'));
    expect(props.go).toHaveBeenCalledWith('work?craft=leather');
  });

  test('tracks a visible material blocker once and resolves it only when the upgrade becomes affordable', async () => {
    const state = levelled(4, 9);
    state.catalog.recipes.leather = {inputs: {animal_hide: 2}, seconds: 120, facility: null};
    await render('warehouse', {state});
    await render('warehouse', {state: {...state}, busy: true});
    await render('warehouse', {state: {...state}});
    const events = () =>
      jest
        .mocked(captureAnalyticsEvent)
        .mock.calls.filter(
          ([event, properties]) => event.startsWith('game_blocker_') && properties?.action === 'upgrade_pack',
        );
    expect(events()).toEqual([
      [
        'game_blocker_presented',
        expect.objectContaining({
          action: 'upgrade_pack',
          reason: 'insufficient_materials',
          screen: 'world',
          tournament_id: state.tournament.id,
        }),
      ],
    ]);
    await click(buttonWith(container, 'Craft leather'));
    await click(buttonWith(container, 'Craft leather'));
    expect(events().map(([event]) => event)).toEqual(['game_blocker_presented', 'game_blocker_remedy_clicked']);
    expect(events()[1][1]).toEqual(expect.objectContaining({remedy: 'craft_materials'}));

    await render('warehouse', {state: levelled(10, 9)});
    expect(upgrade().disabled).toBe(false);
    expect(events().map(([event]) => event)).toEqual([
      'game_blocker_presented',
      'game_blocker_remedy_clicked',
      'game_blocker_resolved',
    ]);

    await render('warehouse', {state: levelled(4, 9)});
    const closed = levelled(4, 9);
    closed.tournament.status = 'finished';
    await render('warehouse', {canPlay: false, state: closed});
    expect(events().map(([event]) => event)).toEqual([
      'game_blocker_presented',
      'game_blocker_remedy_clicked',
      'game_blocker_resolved',
      'game_blocker_presented',
    ]);
  });

  test('waits while another action is on its way', async () => {
    await render('warehouse', {busy: true, state: levelled(12, 40)});

    expect(upgrade().disabled).toBe(true);
  });

  test('offers nothing more at the highest level', async () => {
    await render('warehouse', {state: levelled(500, 500, 5)});

    expect(offer()).toHaveTextContent('As big as a pack gets');
    expect(offer()).toHaveTextContent('Level 5 of 5, with room for 300.');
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

describe('storage', () => {
  // Each place's meter, with how full it says the place is
  const fills = () =>
    Array.from(container.querySelectorAll('[role="meter"]')).map((meter) => [
      meter.getAttribute('aria-label'),
      meter.getAttribute('aria-valuetext'),
    ]);

  test('shows who owns each place, how full it is and what fills it', async () => {
    await render('warehouse', {state: listedState()});

    expect(fills()).toEqual([
      ['My pack space', '12 of 100 spaces used, 88 free'],
      ['Warehouse space', '30 of 100 spaces used, 70 free'],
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

    await render('food_store', {state: listedState()});
    expect(fills()[1]).toEqual(['Food store space', '8 of 100 spaces used, 92 free']);
    expect(container.textContent).toContain('8 meals feed 2 citizens for about 1 day.');
  });

  test('says what a part of a meter holds when the pointer is on it', async () => {
    await render('warehouse', {state: listedState()});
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

    await render('food_store', {state: listedState()});
    const foodStore = container.querySelector('[role="meter"][aria-label="Food store space"]')!;
    await point(foodStore.querySelector('[data-part="available"]')!);
    expect(tip()).toHaveTextContent('8 available');
    expect(tip()).toHaveTextContent('Bread8');
  });

  test('says what a full store stops and how it gets room', async () => {
    const state = townState();
    state.tribes[0].storage!.materials = {capacity: 2000, used: 2000};
    await render('warehouse', {state});

    const warehouse = container.querySelector('[aria-label="What fills the warehouse"]')!.parentElement!;
    expect(warehouse.textContent).toContain('Full');
    // The building's own card stands under the panel, and the store is upgraded there
    expect(country().textContent).toContain(
      'Full. Nothing can be collected or moved into it. Upgrade it below, or use or sell goods.',
    );
  });

  test('leaves upgrading out for a full store at its last level', async () => {
    const state = townState();
    state.tribes[0].sites!.warehouse!.level = 5;
    state.tribes[0].storage!.materials = {capacity: 5000, used: 5000};
    await render('warehouse', {state});

    expect(country().textContent).toContain(
      'Full. Nothing can be collected or moved into it. Use or sell goods to make room.',
    );
  });

  test('says what the levels of a food store hold', async () => {
    const state = townState();
    await render('food_store', {state});
    expect(country().textContent).toContain('Level 1 of 5. Each level holds 500 spaces.');

    // A country that began with many citizens has a bigger first level
    state.tribes[0].sites!.food_store!.level = 2;
    state.tribes[0].storage!.food = {capacity: 1100, used: 8};
    await render('food_store', {state});
    expect(country().textContent).toContain(
      'Level 2 of 5. The first level holds 600 spaces and each further level 500.',
    );
  });

  test('says when a store is being upgraded', async () => {
    const state = townState();
    state.tribes[0].sites!.food_store!.status = 'upgrading';
    await render('food_store', {state});

    expect(country().textContent).toContain('Level 1 of 5, being upgraded.');
  });
});

describe('collecting from production buildings', () => {
  const collect = () => buttonWith(country(), 'Collect from all');
  // What the line beside the button says about what waits
  const note = () => document.getElementById(collect().getAttribute('aria-describedby')!)!.textContent!.trim();

  test('collects into the warehouse from every building that feeds it', async () => {
    const props = await render('warehouse', {state: feedState()});

    expect(collect().textContent).toBe('Collect from all buildings');
    expect(note()).toBe('140 goods wait in 2 buildings. 1 is full and has stopped.');
    await click(collect());
    expect(props.act).toHaveBeenCalledWith('collect_all', {store: 'warehouse'});
  });

  test('says what waits for the food store', async () => {
    const state = feedState();
    state.tribes[0].output![2].stored = 100;
    const props = await render('food_store', {state});

    expect(collect().textContent).toBe('Collect from all farms and docks');
    expect(note()).toBe('100 goods wait in 1 building. It is full and has stopped.');
    await click(collect());
    expect(props.act).toHaveBeenCalledWith('collect_all', {store: 'food_store'});
  });

  test('is disabled and says so while nothing waits', async () => {
    const props = await render('food_store', {state: feedState()});

    expect(collect().disabled).toBe(true);
    expect(note()).toBe('Nothing waits in its one building yet.');
    await click(collect());
    expect(props.act).not.toHaveBeenCalled();
  });

  test('is disabled and says so while no building feeds the store', async () => {
    const state = feedState();
    state.tribes[0].output = [];
    await render('warehouse', {state});
    expect(collect().disabled).toBe(true);
    expect(note()).toBe('No production building feeds the warehouse yet.');

    await render('food_store', {state});
    expect(collect().disabled).toBe(true);
    expect(note()).toBe('No farm or dock feeds the food store yet.');
  });

  test('is disabled and says so while the store has no room at all', async () => {
    const state = feedState();
    state.tribes[0].storage!.materials = {capacity: 2000, used: 2000};
    await render('warehouse', {state});

    expect(collect().disabled).toBe(true);
    expect(note()).toBe(
      '140 goods wait in 2 buildings. 1 is full and has stopped. The warehouse has no room for them.',
    );
  });

  test('says how much fits when the store has room for only part of what waits', async () => {
    const state = feedState();
    state.tribes[0].storage!.materials = {capacity: 2000, used: 1950};
    await render('warehouse', {state});

    expect(collect().disabled).toBe(false);
    expect(note()).toBe('140 goods wait in 2 buildings. 1 is full and has stopped. The warehouse has room for 50.');
  });

  test('waits while another action is under way', async () => {
    await render('warehouse', {busy: true, state: feedState()});

    expect(collect().disabled).toBe(true);
  });
});

describe('stacks', () => {
  const labels = (side: string) =>
    Array.from(container.querySelectorAll(`[data-side="${side}"] [data-slot] > button[aria-haspopup]`)).map((button) =>
      button.getAttribute('aria-label'),
    );
  const shelves = () =>
    Array.from(container.querySelectorAll('[data-side="country"] h4')).map((title) => title.firstChild!.textContent);

  test('shows every good in the place that holds it, with listed and reserved goods counted', async () => {
    await render('warehouse', {state: listedState()});

    expect(labels('pack')).toEqual(['Timber: 5 in my pack, 2 listed for sale, 5 set aside for work']);
    expect(labels('country')).toEqual(['Timber: 20 in the warehouse, 3 listed for sale, 7 set aside for work']);
    // The pack keeps its spare pockets, so goods that arrive have a place to land
    expect(container.querySelectorAll('[data-side="pack"] [data-pocket]')).toHaveLength(11);
    expect(shelves()).toEqual(['Raw resources']);

    await render('food_store', {state: listedState()});
    expect(labels('country')).toEqual(['Wheat: none in the food store', 'Bread: 8 in the food store']);
    expect(shelves()).toEqual(['Raw food', 'Meals']);
  });

  test('opens the move panel of a stack and closes it with Escape', async () => {
    await render('warehouse', {state: plainState()});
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
    await render('food_store', {state: plainState()});

    await click(stack('pack:timber')!);
    await click(stack('pack:timber')!);
    expect(panel()).toBeNull();

    await click(stack('country:bread')!);
    expect(panel()!.textContent).toContain('8 free in the food store');
    await act(async () => {
      pointer(container.querySelector('[data-side="pack"] h3')!, 'pointerdown');
    });
    expect(panel()).toBeNull();
  });

  test('says what a good is for and where it is held', async () => {
    const props = await render('warehouse', {state: listedState()});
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
      'cannot move until they sell or the listing is cancelled at the marketplace.',
    );
    expect(details.textContent).toContain('The work uses them up as it runs, and cancelling it returns what is left.');

    await click(buttonWith(panel()!, 'Buy or sell at the marketplace'));
    expect(props.go).toHaveBeenCalledWith('market');
  });

  test('says where to get a good the place holds none of', async () => {
    await render('food_store', {state: plainState()});

    expect(quick('country:wheat')).toBeNull();
    await click(stack('country:wheat')!);
    expect(panel()!.textContent).toContain('None in the food store');
    expect(panel()!.textContent).toContain('Gather or craft wheat on the Work tab, or buy it at the marketplace.');
    expect(panel()!.querySelector('form')).toBeNull();
  });
});

describe('moving goods between the pack and the store', () => {
  test('stores a whole stack in the warehouse in two clicks', async () => {
    const props = await render('warehouse', {state: plainState()});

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
    const props = await render('warehouse', {state: plainState()});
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
    await render('warehouse', {state: plainState()});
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
    const state = plainState();
    state.viewer!.storage = {capacity: 100, used: 97};
    const props = await render('warehouse', {state});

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

  test('tracks a disabled move into a full pack without a submit and distinguishes closing from clearing it', async () => {
    const state = townState();
    state.viewer!.storage.used = state.viewer!.storage.capacity;
    await render('warehouse', {state});
    await click(stack('country:timber')!);
    const events = () =>
      jest
        .mocked(captureAnalyticsEvent)
        .mock.calls.filter(
          ([event, properties]) => event.startsWith('game_blocker_') && properties?.action === 'transfer_items',
        );
    expect(submitButton(panelForm()).disabled).toBe(true);
    expect(events()).toEqual([
      [
        'game_blocker_presented',
        expect.objectContaining({
          action: 'transfer_items',
          reason: 'pack_full',
          screen: 'world',
          tournament_id: state.tournament.id,
        }),
      ],
    ]);
    await render('warehouse', {state: {...state}, busy: true});
    expect(events()).toHaveLength(1);
    await click(buttonWith(panel()!, 'Buy or sell at the marketplace'));
    expect(events()[1][1]).toEqual(expect.objectContaining({reason: 'pack_full', remedy: 'open_market'}));
    await click(panel()!.querySelector<HTMLButtonElement>('[aria-label="Close"]')!);
    expect(events().some(([event]) => event === 'game_blocker_resolved')).toBe(false);

    await click(stack('country:timber')!);
    const cleared = townState();
    await render('warehouse', {state: cleared});
    expect(submitButton(panelForm()).disabled).toBe(false);
    expect(events().map(([event]) => event)).toEqual([
      'game_blocker_presented',
      'game_blocker_remedy_clicked',
      'game_blocker_presented',
      'game_blocker_resolved',
    ]);
  });

  test('does not resolve pack capacity when unavailable goods hide it', async () => {
    const state = listedState();
    state.viewer!.storage = {capacity: 100, used: 100};
    await render('warehouse', {state});
    await click(stack('country:timber')!);
    const events = () =>
      jest
        .mocked(captureAnalyticsEvent)
        .mock.calls.filter(
          ([event, properties]) => event.startsWith('game_blocker_') && properties?.action === 'transfer_items',
        );
    state.tribes[0].inventory = {...state.tribes[0].inventory, timber: 0};
    await render('warehouse', {state: {...state}});
    expect(status(panelForm())).toContain('has no timber free to move');
    expect(events().some(([event]) => event === 'game_blocker_resolved')).toBe(false);
    expect(events().map(([, properties]) => properties?.reason)).toEqual(['pack_full', 'insufficient_materials']);
  });

  test('explains a full pack', async () => {
    const state = plainState();
    state.viewer!.storage = {capacity: 100, used: 100};
    await render('warehouse', {state});

    expect(container.querySelector('[data-side="pack"]')!.textContent).toContain(
      'Full. Gathering stops until it has room. Move goods to the warehouse or food store, or use them.',
    );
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
    await render('warehouse', {state});

    expect(stack('pack:timber')!.getAttribute('aria-label')).toBe(
      'Timber: 0 in my pack, 2 listed for sale, 5 set aside for work',
    );
    expect(quick('pack:timber')).toBeNull();
    await click(stack('pack:timber')!);
    expect(status(panelForm())).toBe(
      'Your pack has no timber free to move. 2 are listed for sale and 5 are set aside for work.',
    );
    expect(submitButton(panelForm()).disabled).toBe(true);
    expect(buttonWith(panel()!, 'Send to another country')).toBeUndefined();
  });

  test('keeps the amount when the server refuses a move', async () => {
    await render('warehouse', {act: jest.fn().mockResolvedValue(false), state: plainState()});
    await click(stack('pack:timber')!);
    const form = panelForm();

    await type(amountInput(form), '3');
    await click(submitButton(form));
    expect(status(form)).toBe('Nothing moved. The reason is shown at the bottom of the screen.');
    expect(amountInput(form).value).toBe('3');
  });

  test('says on the arrow of a stack what it sends across', async () => {
    await render('warehouse', {state: plainState()});
    expect(quick('pack:timber')!.getAttribute('aria-label')).toBe('Store all 5 timber in the warehouse');
    expect(quick('country:timber')!.getAttribute('aria-label')).toBe('Take all 20 timber into my pack');

    const props = await render('food_store', {state: plainState()});
    await click(quick('country:bread')!);
    expect(props.act).toHaveBeenCalledWith('transfer_items', {
      destination: 'personal',
      item: 'bread',
      quantity: 8,
      source: 'tribe',
    });
  });

  test('sends only what fits with the arrow', async () => {
    const state = plainState();
    state.viewer!.storage = {capacity: 100, used: 97};
    const props = await render('warehouse', {state});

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

  test('prevents dragging shared goods into a pack without access', async () => {
    const state = townState();
    state.viewer!.has_asset_access = false;
    const props = await render('warehouse', {state});
    await carry(stack('country:timber')!, stack('pack:timber'));
    await drop();
    expect(props.act).not.toHaveBeenCalled();
  });

  test('stores the stack where it is dropped', async () => {
    const props = await render('warehouse', {state: plainState()});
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
    const props = await render('warehouse', {state: plainState()});

    await carry(stack('pack:timber')!, stack('pack:timber'));
    await drop();
    expect(props.act).not.toHaveBeenCalled();
  });

  test('says when the place it is dropped on is full', async () => {
    const state = plainState();
    state.viewer!.storage = {capacity: 100, used: 100};
    const props = await render('warehouse', {state});

    await carry(stack('country:timber')!, container.querySelector('[data-side="pack"] h3'));
    expect(container.querySelector('[data-side="pack"]')!.textContent).toContain('Your pack is full');
    await drop();
    expect(alert).toHaveBeenCalledWith('Your pack is full. Make room there first.');
    expect(props.act).not.toHaveBeenCalled();
  });

  test('leaves a short press to pick the stack', async () => {
    await render('warehouse', {state: plainState()});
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
