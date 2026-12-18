import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTribesPlot} from 'api/tribes';
import {Tribe, TribesPanelProps, TribesPlot, TribesPlotDetail, TribesState, TribesUnit} from 'types/tribes';

import {testState} from '../testState';

import Military from './index';

jest.mock('api/tribes', () => ({getTribesPlot: jest.fn()}));
jest.mock('../useTribes', () => ({errorMessage: () => 'Could not load plot.'}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
const go = jest.fn();

const plot = (id: number, x: number, y: number, tribeId: number | null, terrain = 'land'): TribesPlot => ({
  buildings: [],
  country_code: tribeId === 1 ? 'US' : null,
  id,
  price: 0,
  terrain,
  tribe_id: tribeId,
  x,
  y,
});

const unit = (id: number, item: string, values: Partial<TribesUnit> = {}): TribesUnit => ({
  controller_id: 1,
  id,
  item,
  plot_id: 1,
  quantity: 1,
  size: item === 'catapult' ? 3 : 1,
  tribe_id: 1,
  x: 2,
  y: 2,
  ...values,
});

const button = (text: string, within: ParentNode = container) =>
  Array.from(within.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text);
// The card of the weapon that is open, under the plot map
const card = (id: number) => container.querySelector<HTMLElement>(`[data-unit-card="${id}"]`);
const click = async (element: Element | null | undefined) => act(async () => (element as HTMLElement).click());
// One of the page's two maps, found by the start of its label. Both are driven by the keyboard here.
const map = (name: string) => container.querySelector<HTMLElement>(`[role="application"][aria-label^="${name}"]`)!;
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
// A weapon's row in the list, and the rows in the order the list shows them
const row = (id: number) => container.querySelector<HTMLElement>(`button[data-unit-id="${id}"]`)!;
const rowIds = () =>
  Array.from(container.querySelectorAll<HTMLElement>('button[data-unit-id]'), (entry) => Number(entry.dataset.unitId));
const render = async (props: Partial<TribesPanelProps> = {}, path = '/') =>
  act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
        <Military
          act={action}
          busy={false}
          canPlay
          go={go}
          now={Date.parse(state.server_time)}
          state={state}
          tribe={state.tribes[0]}
          {...props}
        />
      </MemoryRouter>,
    );
  });
beforeEach(() => {
  action.mockReset().mockResolvedValue(true);
  go.mockReset();
  state = testState();
  // maya leads the United States, which holds the capital, the land south of it and a far plot further south. India
  // lies two plots east of the capital and Brazil far to the east.
  const brazil: Tribe = {...state.tribes[1], country_code: 'BR', id: 3, leader_id: 4, members: [], name: 'Brazil'};
  state.tribes = [...state.tribes, brazil];
  state.tribes[0].capital_id = 1;
  state.catalog.units = {
    battering_ram: {damage: 8, range: 1, sea: false, size: 2},
    catapult: {damage: 80, range: 2, sea: false, size: 3},
  };
  state.plots = [
    plot(1, 0, 0, 1),
    plot(2, 1, 0, null, 'sea'),
    plot(3, 2, 0, 2),
    plot(4, 0, 1, 1),
    plot(5, 7, 0, 3),
    plot(6, 0, 4, 1),
  ];
  // Sent in no order, as the server sends them
  state.units = [
    unit(7, 'stone_wall', {x: 12, y: 12}),
    // Armed from the capital
    unit(1, 'catapult'),
    // Listed for sale
    unit(4, 'battering_ram', {listing_id: 31, plot_id: 4, size: 2, x: 10, y: 2}),
    // Too far south to reach anyone
    unit(3, 'battering_ram', {plot_id: 6, size: 2, x: 12, y: 12}),
    // In range of India
    unit(2, 'catapult', {plot_id: 4, x: 5, y: 5}),
    unit(8, 'stone_wall', {plot_id: 4, x: 1, y: 1}),
    // India's catapult reaches the capital, and Brazil's reaches nothing of the country
    unit(20, 'catapult', {plot_id: 3, tribe_id: 2}),
    unit(24, 'catapult', {plot_id: 5, tribe_id: 3}),
  ];
  // A plot's detail as the server sends it: every tile of the plot's own ground, and what stands there
  jest.mocked(getTribesPlot).mockReset();
  jest.mocked(getTribesPlot).mockImplementation(
    async (_tournament, plotId): Promise<TribesPlotDetail> => ({
      buildings: state.units
        .filter((entry) => entry.plot_id === plotId)
        .map(({id, item, size, x, y}) => ({capacity: 0, id, item, level: 1, rate: 0, size, status: 'ready', x, y})),
      plot: state.plots.find((entry) => entry.id === plotId)!,
      tile_size: 16,
      tiles: Array.from({length: 256}, (_, index) => ({terrain: 'grass', x: index % 16, y: Math.floor(index / 16)})),
    }),
  );
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('moves a weapon to another tile and sends no target with the move', async () => {
  await render();
  await click(row(1));
  await click(button('Move', card(1)!));
  // The keyboard picked it up, so the arrow keys carry it straight away from where it stood
  expect(map('Plot map')).toHaveFocus();
  expect(container).toHaveTextContent('Moving the catapult');
  expect(container).toHaveTextContent('From this plot it reaches plots in India.');
  await press(map('Plot map'), ['ArrowRight', 'ArrowRight', 'ArrowDown', 'Enter']);
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('deploy', {plot_id: 1, tile_x: 4, tile_y: 3, unit_id: 1});
  expect(container).not.toHaveTextContent('Moving the catapult');
  expect(card(1)).not.toBeNull();
});

test('keeps a weapon in hand when the server refuses the move', async () => {
  action.mockResolvedValue(false);
  await render();
  await click(row(1));
  await click(button('Move', card(1)!));
  await press(map('Plot map'), ['ArrowRight', 'Enter']);
  expect(action).toHaveBeenCalledWith('deploy', {plot_id: 1, tile_x: 3, tile_y: 2, unit_id: 1});
  // Still in hand, so the leader can try another spot or put it back
  expect(container).toHaveTextContent('Moving the catapult');
  expect(button('Leave it where it is')).toBeDefined();
});

test('puts a weapon in hand back where it stood, and refuses ground it cannot stand on', async () => {
  await render();
  await click(row(1));
  await click(button('Move', card(1)!));
  // Another country's plot cannot take it
  await act(async () => map('World map').focus());
  await press(map('World map'), ['ArrowRight', 'ArrowRight', 'Enter']);
  expect(container).toHaveTextContent('Moving the catapult');
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 1, expect.any(AbortSignal));
  await click(button('Leave it where it is'));
  expect(container).not.toHaveTextContent('Moving the catapult');
  expect(card(1)).toHaveTextContent('Armed');
  expect(action).not.toHaveBeenCalled();
});

test('opens the weapon standing on a plot picked on the world map', async () => {
  await render();
  await click(row(1));
  await act(async () => map('World map').focus());
  await press(map('World map'), ['ArrowDown', 'Enter']);
  expect(row(2)).toHaveAttribute('aria-pressed', 'true');
  expect(card(2)).not.toBeNull();
});

test('opens on the weapon a link names', async () => {
  await render({}, '/?weapon=1');
  expect(row(1)).toHaveAttribute('aria-pressed', 'true');
  expect(card(1)).toHaveTextContent('Armed');
  expect(getTribesPlot).toHaveBeenCalledWith(1, 1, expect.any(AbortSignal));
});

test('compares what can be built, with the countries each weapon could reach from the country’s land', async () => {
  await render();
  const catapult = container.querySelector('[data-catalog="catapult"]')!;
  expect(catapult).toHaveTextContent('CatapultNeeds a workshop802 plots India20 Lumber2h 0m');
  // India lies two plots from the capital, out of a ram's reach
  expect(container.querySelector('[data-catalog="battering_ram"]')).toHaveTextContent(
    'Battering ram81 plotNo country yet',
  );
  expect(container.querySelector('[data-catalog="stone_wall"]')).toHaveTextContent('Stone wall100');
  // Nothing is said of a workshop the page knows nothing about
  expect(container).not.toHaveTextContent('Your country has no workshop yet');
  const builds = Array.from(container.querySelectorAll('button')).filter(
    (entry) => entry.textContent?.trim() === 'Build a weapon',
  );
  expect(builds).toHaveLength(2);
  await click(builds[1]);
  expect(go).toHaveBeenLastCalledWith('world?build=weapons');
  // A country known to have no workshop is told what that rules out
  state.tribes[0] = {
    ...state.tribes[0],
    sites: {
      food_store: null,
      furnace: null,
      shipping_depot: null,
      treasury: null,
      warehouse: null,
      workshop: null,
    },
  };
  await render();
  expect(container).toHaveTextContent('Your country has no workshop yet, so only what needs none can be built.');
  // Each level of the workshop builds the weapons that need it faster
  state.catalog = {...state.catalog, faster_by_level: ['furnace', 'workshop']};
  state.tribes[0] = {
    ...state.tribes[0],
    sites: {...state.tribes[0].sites!, workshop: {id: 9, level: 2, plot_id: 1, status: 'ready', x: 0, y: 0}},
  };
  await render();
  expect(container.querySelector('[data-catalog="catapult"]')).toHaveTextContent('1h 0m');
});

test('shows someone without a country the world and what can be built, and nothing to command', async () => {
  await render({canPlay: false, tribe: undefined});
  expect(button('Build a defense')).toBeUndefined();
  expect(rowIds()).toEqual([]);
  expect(map('World map')).not.toBeNull();
  expect(container.querySelector('[data-catalog="catapult"]')).toHaveTextContent('Catapult');
  expect(container).not.toHaveTextContent('Could reach from your land');
  expect(button('Build a weapon')).toBeUndefined();
  expect(getTribesPlot).not.toHaveBeenCalled();
});

test('shows health and ammunition, pins incoming targets, and keeps recovery available to citizens', async () => {
  const weapon = state.units.find((entry) => entry.id === 1)!;
  Object.assign(weapon, {
    health: 40,
    max_health: 80,
    armed: false,
    targeted: true,
    repair: {inputs: {timber: 2}, seconds: 1800},
    rearm: {inputs: {timber: 4}, seconds: 3600},
  });
  await render({}, '/?weapon=1');
  expect(card(1)).toHaveTextContent('Needs ammunition');
  expect(card(1)).toHaveTextContent('40 / 80 health');
  expect(button('Move', card(1)!)).toBeDisabled();
  expect(button('Sell on the market', card(1)!)).toBeDisabled();
  state.viewer = {...state.viewer!, id: 2};
  await render();
  expect(button('Move')).toBeUndefined();
  await click(button('Queue repair'));
  expect(action).toHaveBeenCalledWith('queue_job', {building_id: 1, kind: 'repair', plot_id: 1, source: 'tribe'});
});

test('opens a rival plot from the military map to choose one target', async () => {
  await render({}, '/?weapon=1');
  await act(async () => map('World map').focus());
  await press(map('World map'), ['ArrowRight', 'ArrowRight', 'Enter']);
  expect(go).toHaveBeenCalledWith('world?plot=3');
});

describe('several weapons', () => {
  const bar = () => container.querySelector<HTMLElement>('[data-tribes-bar]')!;
  const choose = async (id: number, shiftKey = false) =>
    act(async () => {
      row(id).dispatchEvent(new MouseEvent('click', {bubbles: true, shiftKey}));
    });

  beforeEach(() => {
    state.catalog.bulk_limit = 100;
    // Two catapults on the capital, beside one another, and the third on the plot south of it
    state.units.push(unit(9, 'catapult', {x: 6, y: 3}));
  });

  test('selecting several and clock ticks reuse the catalog until the snapshot changes', async () => {
    const material = jest.fn(() => 20);
    Object.defineProperty(state.catalog.recipes.catapult.inputs, 'lumber', {enumerable: true, get: material});
    await render();
    expect(material).toHaveBeenCalled();
    material.mockClear();
    await click(button('Select several'));
    await render({now: Date.parse(state.server_time) + 1000});
    expect(material).not.toHaveBeenCalled();
    const updated = {
      ...state,
      catalog: {
        ...state.catalog,
        recipes: {
          ...state.catalog.recipes,
          catapult: {...state.catalog.recipes.catapult, inputs: {lumber: 35}},
        },
      },
    };
    await render({state: updated});
    expect(container.querySelector('[data-catalog="catapult"]')).toHaveTextContent('35 Lumber');
  });

  test('are picked up together and put down in one order, in the places they had beside one another', async () => {
    await render();
    await click(button('Select several'));
    await choose(1);
    await choose(9);
    expect(bar()).toHaveTextContent('2 catapults selected');
    await click(button('Move 2 weapons'));
    expect(container).toHaveTextContent('Moving 2 weapons');
    await act(async () => map('Plot map').focus());
    await press(map('Plot map'), ['Enter', 'ArrowDown', 'ArrowDown', 'Enter']);
    expect(action).toHaveBeenCalledTimes(1);
    const [name, data] = action.mock.calls[0];
    expect(name).toBe('move_units');
    expect(data.plot_id).toBe(1);
    const [first, second] = data.moves;
    expect([first.unit_id, second.unit_id]).toEqual([1, 9]);
    expect([second.tile_x - first.tile_x, second.tile_y - first.tile_y]).toEqual([4, 1]);
    expect(container).not.toHaveTextContent('Moving 2 weapons');
  });

  test('leave out what cannot move, and say nothing is sent until they are put down', async () => {
    await render();
    await choose(1);
    // With Shift, the open weapon starts the selection. The one for sale cannot join it.
    await choose(2, true);
    await choose(4);
    expect(row(4)).toHaveAttribute('aria-disabled', 'true');
    expect(bar()).toHaveTextContent('2 catapults selected');
    await click(button('Move 2 weapons'));
    expect(container).toHaveTextContent('From 2 plots');
    await click(button('Leave them where they are'));
    expect(container).not.toHaveTextContent('Moving 2 weapons');
    expect(action).not.toHaveBeenCalled();
  });

  test('stay in hand when the server refuses the move', async () => {
    action.mockResolvedValue(false);
    await render({}, '/?move=1,9');
    expect(container).toHaveTextContent('Moving 2 weapons');
    await act(async () => map('Plot map').focus());
    await press(map('Plot map'), ['Enter', 'ArrowDown', 'Enter']);
    expect(action).toHaveBeenCalledWith('move_units', expect.anything());
    expect(container).toHaveTextContent('Moving 2 weapons');
  });

  test('are only for the leader, and for a server that moves them together', async () => {
    state.catalog.bulk_limit = undefined;
    await render();
    expect(button('Select several')).toBeUndefined();
    state.catalog.bulk_limit = 100;
    state.tribes[0].leader_id = 2;
    await render({}, '/?move=1,9');
    expect(button('Select several')).toBeUndefined();
    expect(container).not.toHaveTextContent('Moving 2 weapons');
  });
});
