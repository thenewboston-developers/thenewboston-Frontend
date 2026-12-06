import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTribesPlot} from 'api/tribes';
import {Tribe, TribesJob, TribesPanelProps, TribesPlot, TribesPlotDetail, TribesState, TribesUnit} from 'types/tribes';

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
  target_id: null,
  tribe_id: 1,
  valid_target_ids: [],
  x: 2,
  y: 2,
  ...values,
});

const button = (text: string, within: ParentNode = container) =>
  Array.from(within.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text);
// The card of the weapon that is open, under the plot map
const card = (id: number) => container.querySelector<HTMLElement>(`[data-unit-card="${id}"]`);
const click = async (element: Element | null | undefined) => act(async () => (element as HTMLElement).click());
const labelled = (label: string) => container.querySelector<HTMLElement>(`[aria-label="${label}"]`);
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
// alex, a citizen of the United States who does not lead it, looks at the page
const renderAsCitizen = async () => {
  state.viewer = {...state.viewer!, id: 2, username: 'alex'};
  await render();
};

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
    // Aimed at India from the capital
    unit(1, 'catapult', {target_id: 2, valid_target_ids: [2]}),
    // For sale, so it has no target
    unit(4, 'battering_ram', {listing_id: 31, plot_id: 4, size: 2, valid_target_ids: [2], x: 10, y: 2}),
    // Too far south to reach anyone
    unit(3, 'battering_ram', {plot_id: 6, size: 2, x: 12, y: 12}),
    // Reaches India and waits for a target
    unit(2, 'catapult', {plot_id: 4, valid_target_ids: [2], x: 5, y: 5}),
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

test('opens on the attack that counts, the defense, what could come in and the thing still to do', async () => {
  await render();
  const ready = labelled('Battle readiness')!;
  // Only the catapult aimed at India counts: the others have no target, reach no one or are for sale
  expect(ready).toHaveTextContent('Attack80damage');
  expect(ready).toHaveTextContent('80 aimed at India · 80 with no target · 8 out of range · 8 for sale');
  expect(ready).toHaveTextContent('Defense200blocked');
  expect(ready).toHaveTextContent('2 defenses. One number for the whole country, the same wherever they stand.');
  // India's catapult could reach the capital, and the two walls would block all it deals
  expect(ready).toHaveTextContent('Could reach you80damageFrom India. Your defenses would block all of it.');
  expect(ready).toHaveTextContent(
    'The catapult has no target. It does not fight until it is aimed, so its 80 damage does not count.',
  );
  await click(button('Aim at India', ready));
  expect(action).toHaveBeenCalledWith('deploy', {target_id: 2, unit_id: 2});
});

test('lists the weapons that do not fight first, each with the countries it can reach', async () => {
  await render();
  expect(rowIds()).toEqual([2, 3, 4, 1]);
  expect(row(2)).toHaveTextContent('CatapultSouth land · can reach IndiaNo target');
  expect(row(3)).toHaveTextContent('Battering ramSouth land 2 · reaches no countryOut of range');
  expect(row(4)).toHaveTextContent('Battering ramSouth landFor sale');
  expect(row(1)).toHaveTextContent('CatapultCapitalaimed at India');
  expect(container).toHaveTextContent('Not fighting96 damage does not count');
  expect(container).toHaveTextContent('Fighting80 damage counts');
  expect(container).toHaveTextContent('1 of 4 weapons fights. Open one to see its range and its target on the map.');
  // The first of them is open, on the plot it stands on, and says that it does not fight
  expect(row(2)).toHaveAttribute('aria-pressed', 'true');
  expect(getTribesPlot).toHaveBeenCalledWith(1, 4, expect.any(AbortSignal));
  expect(card(2)).toHaveTextContent('South land · tile 6, 6');
  expect(card(2)).toHaveTextContent('No target. It does not fight until it is aimed.');
  expect(card(2)).toHaveTextContent('From here it can reach India.');
  // One that reaches a single country is aimed there from its row
  await click(labelled('Aim the catapult at India'));
  expect(action).toHaveBeenCalledWith('deploy', {target_id: 2, unit_id: 2});
});

test('says that a weapon which reaches no country must be moved closer', async () => {
  await render();
  await click(row(3));
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 6, expect.any(AbortSignal));
  expect(card(3)).toHaveTextContent('No target. It does not fight until it is aimed.');
  expect(card(3)).toHaveTextContent(
    'No other country is within 1 plot of this plot. It must be moved closer to one before it can fight.',
  );
  // With no country to choose, there is nothing to aim it at
  expect(labelled('Target of the battering ram')).toBeNull();
  expect(button('Move', card(3)!)).toBeDefined();
});

test('aims a weapon at a country in its range with one press, and clears its target', async () => {
  await render();
  await click(row(1));
  expect(card(1)).toHaveTextContent('Aimed at India');
  const target = labelled('Target of the catapult')!;
  expect(Array.from(target.querySelectorAll('button'), (entry) => entry.textContent)).toEqual(['No target', 'India']);
  expect(button('India', target)).toHaveAttribute('aria-pressed', 'true');
  // The choice in force sends nothing
  await click(button('India', target));
  expect(action).not.toHaveBeenCalled();
  await click(button('No target', target));
  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('deploy', {target_id: null, unit_id: 1});
});

test('brings up the choice of target for a weapon that reaches several countries', async () => {
  state.units.find((entry) => entry.id === 2)!.valid_target_ids = [2, 3];
  await render();
  await click(row(1));
  expect(row(2)).toHaveTextContent('can reach India and Brazil');
  await click(labelled('Choose a target for the catapult'));
  expect(action).not.toHaveBeenCalled();
  expect(row(2)).toHaveAttribute('aria-pressed', 'true');
  const target = card(2)!.querySelector<HTMLElement>('[role="group"]')!;
  expect(button('India', target)).toHaveFocus();
  await click(button('Brazil', target));
  expect(action).toHaveBeenCalledWith('deploy', {target_id: 3, unit_id: 2});
});

test('moves a weapon to another tile and sends no target with the move', async () => {
  await render();
  await click(row(1));
  await click(button('Move', card(1)!));
  // The keyboard picked it up, so the arrow keys carry it straight away from where it stood
  expect(map('Plot map')).toHaveFocus();
  expect(container).toHaveTextContent('Moving the catapult');
  expect(container).toHaveTextContent('From this plot it reaches India. It stays aimed at India.');
  await press(map('Plot map'), ['ArrowRight', 'ArrowRight', 'ArrowDown', 'Enter']);
  expect(action).toHaveBeenCalledTimes(1);
  // Exactly these: the server keeps the aim while the target is still in range, and clears it otherwise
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

test('shows what a move to another plot would reach, and warns when it would clear the target', async () => {
  await render();
  await click(row(1));
  await click(button('Move', card(1)!));
  // The far plot is opened on the world map: India is out of range from there
  await act(async () => map('World map').focus());
  await press(map('World map'), ['ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'Enter']);
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 6, expect.any(AbortSignal));
  expect(container).toHaveTextContent(
    'From this plot it reaches no other country, so it would have no target. India is out of range from here, so moving it here clears its target.',
  );
  await act(async () => map('Plot map').focus());
  await press(map('Plot map'), ['Enter']);
  expect(action).toHaveBeenCalledWith('deploy', {plot_id: 6, tile_x: 7, tile_y: 7, unit_id: 1});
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
  expect(card(1)).toHaveTextContent('Aimed at India');
  expect(action).not.toHaveBeenCalled();
});

test('shows a listed weapon as it is, with nothing to aim or move', async () => {
  await render();
  await click(row(4));
  expect(card(4)).toHaveTextContent(
    'Listed for sale. It stays where it stands, has no target and does not fight until it is bought or the listing is cancelled.',
  );
  expect(labelled('Target of the battering ram')).toBeNull();
  expect(button('Move', card(4)!)).toBeUndefined();
  await click(button('See its listing', card(4)!));
  expect(go).toHaveBeenCalledWith('market');
});

test('shows every other citizen the same page without the orders, and names the leader', async () => {
  await renderAsCitizen();
  expect(rowIds()).toEqual([2, 3, 4, 1]);
  expect(container).toHaveTextContent('Only the leader, maya, moves, aims and sells weapons.');
  expect(labelled('Battle readiness')).toHaveTextContent(
    'The catapult has no target. It does not fight until maya aims it, so its 80 damage does not count.',
  );
  expect(card(2)).toHaveTextContent('From here it can reach India.');
  expect(button('Aim at India')).toBeUndefined();
  expect(labelled('Aim the catapult at India')).toBeNull();
  expect(labelled('Target of the catapult')).toBeNull();
  expect(button('Move')).toBeUndefined();
  expect(button('Sell on the market')).toBeUndefined();
  // With no button to say it, each row says in sight what keeps its weapon from fighting
  expect(row(2)).toHaveTextContent('No target');
  expect(row(2).querySelector('.sr-only')).toBeNull();
  expect(container).toHaveTextContent('Only the leader, maya, can demolish a defense.');
  // A weapon can still be opened, to see where it stands and what it reaches
  await click(row(1));
  expect(card(1)).toHaveTextContent('Aimed at India');
  expect(getTribesPlot).toHaveBeenLastCalledWith(1, 1, expect.any(AbortSignal));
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
  expect(card(1)).toHaveTextContent('Aimed at India');
  expect(getTribesPlot).toHaveBeenCalledWith(1, 1, expect.any(AbortSignal));
});

test('says which countries could reach the country, and what they could deal', async () => {
  await render();
  const threats = Array.from(container.querySelectorAll('[data-threat]'));
  expect(threats).toHaveLength(1);
  expect(threats[0]).toHaveTextContent('India1 weapon could reach you80 damage');
  expect(container).toHaveTextContent('Together they could deal 80 damage. Your defenses would block all of it.');
  // What another country's weapon is aimed at is never claimed
  expect(container).not.toHaveTextContent('aimed at you');
  const key = labelled('Map key')!;
  expect(key).toHaveTextContent('Your weapons');
  expect(key).toHaveTextContent('Your weapon, not fighting');
  expect(key).toHaveTextContent('Could reach you');
  // A second catapult in India, and less defense than the two could deal
  state = {
    ...state,
    units: [
      ...state.units.filter((entry) => entry.item !== 'stone_wall' || entry.id === 7),
      unit(21, 'catapult', {plot_id: 3, tribe_id: 2}),
    ],
  };
  await render();
  expect(container.querySelector('[data-threat]')).toHaveTextContent('India2 weapons could reach you160 damage');
  expect(container).toHaveTextContent('Together they could deal 160 damage. Your defenses would block 100 of it.');
});

test('says so when no other country could reach the country', async () => {
  state.units = state.units.filter((entry) => entry.tribe_id === 1);
  await render();
  expect(container).toHaveTextContent('No other country has a finished weapon that could reach you.');
  expect(labelled('Map key')).not.toHaveTextContent('Could reach you');
});

test('leaves defenses where they were built, and sends the leader to World to demolish one', async () => {
  await render();
  const defense = container.querySelector('[data-defense="stone_wall"]')!;
  expect(defense).toHaveTextContent('Stone wall × 2100 defense each200 defense');
  expect(container).toHaveTextContent(
    'A defense stays where it was built. It cannot be moved or sold, and it counts the same wherever it stands.',
  );
  expect(container).toHaveTextContent('Together they block 200 damage in the final battle.');
  // No defense is listed among the weapons, opened or picked up
  expect(row(7)).toBeNull();
  expect(row(8)).toBeNull();
  expect(card(7)).toBeNull();
  const moves = Array.from(container.querySelectorAll('button')).filter((entry) =>
    /^Move/.test(entry.textContent!.trim()),
  );
  expect(moves).toEqual([labelled('Move the battering ram'), button('Move', card(2)!)]);
  await click(labelled('Open South land in World'));
  expect(go).toHaveBeenLastCalledWith('world?plot=4');
  await click(button('Build a defense'));
  expect(go).toHaveBeenLastCalledWith('world?build=defense');
});

test('sends citizens to the build menu for a weapon, and lists what is being built', async () => {
  const job = (values: Partial<TribesJob>): TribesJob => ({
    completed: 0,
    destination: null,
    end_at: '2026-12-10T14:00:00Z',
    id: 1,
    item: 'catapult',
    kind: 'build',
    plot_id: 1,
    quantity: 1,
    source: 'tribe',
    start_at: '2026-12-10T12:00:00Z',
    status: 'working',
    tribe_id: 1,
    user_id: 1,
    ...values,
  });
  await render();
  expect(container).toHaveTextContent(
    'Weapons and defenses are built where they stand, by any citizen, and belong to the country.',
  );
  expect(container.querySelector('[data-site]')).toBeNull();
  expect(container).not.toHaveTextContent('Being built');
  await click(button('Build a weapon'));
  expect(go).toHaveBeenCalledWith('world?build=weapons');
  state = {
    ...state,
    jobs: [
      job({end_at: '2026-12-10T16:00:00Z', id: 5, item: 'stone_wall', plot_id: 4, status: 'queued', user_id: 2}),
      job({id: 6}),
      // A farm is no weapon
      job({id: 7, item: 'farm'}),
    ],
  };
  await render();
  const sites = Array.from(container.querySelectorAll('[data-site]'));
  expect(sites).toHaveLength(2);
  // The catapult closes the list of weapons, where it cannot be opened yet, and the wall is among the defenses
  expect(container).toHaveTextContent('Being builtcounts once it is finished and aimed');
  expect(sites[0]).toHaveTextContent('CatapultYou · Capital');
  expect(sites[0]).toHaveTextContent('Done');
  expect(sites[0].querySelector('button')).toBeNull();
  expect(rowIds()).toEqual([2, 3, 4, 1]);
  expect(container.textContent!.match(/Being built/g)).toHaveLength(2);
  expect(sites[1]).toHaveTextContent('Stone wallalex · South land · waits its turn');
});

test('says what could get through when the defenses block less than could come in', async () => {
  // One wall, and a second catapult in India
  state.units = [
    ...state.units.filter((entry) => entry.item !== 'stone_wall' || entry.id === 7),
    unit(21, 'catapult', {plot_id: 3, tribe_id: 2}),
  ];
  await render();
  expect(labelled('Battle readiness')).toHaveTextContent(
    'Could reach you160damageFrom India. Your defenses would block 100, so 60 could get through.',
  );
  state = {...state, units: state.units.filter((entry) => entry.item !== 'stone_wall')};
  await render();
  const ready = labelled('Battle readiness')!;
  expect(ready).toHaveTextContent('Defense0blockedNo defenses yet. Nothing that comes in would be blocked.');
  expect(ready).toHaveTextContent('Could reach you160damageFrom India. You have no defenses to block it.');
  state = {...state, units: state.units.filter((entry) => entry.tribe_id === 1)};
  await render();
  expect(labelled('Battle readiness')).toHaveTextContent(
    'Could reach you0damageNo other country has a finished weapon in range of your land.',
  );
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
  expect(labelled('Battle readiness')).toBeNull();
  expect(rowIds()).toEqual([]);
  expect(map('World map')).not.toBeNull();
  expect(container.querySelector('[data-catalog="catapult"]')).toHaveTextContent('Catapult');
  expect(container).not.toHaveTextContent('Could reach from your land');
  expect(button('Build a weapon')).toBeUndefined();
  expect(getTribesPlot).not.toHaveBeenCalled();
});

test('shows a country without weapons what it has, and no plot to command', async () => {
  state.units = state.units.filter((entry) => entry.tribe_id !== 1 || entry.item === 'stone_wall');
  await render();
  expect(labelled('Battle readiness')).toHaveTextContent('No weapons yet. 2 defenses block 200 damage.');
  expect(rowIds()).toEqual([]);
  expect(container).toHaveTextContent(
    "No weapons yetAny citizen can build one on the country's land. It counts once the leader aims it at a country in its range.",
  );
  // With nothing to open, the leader is not told to open a weapon
  expect(container).not.toHaveTextContent('Open a weapon to aim it');
  await click(button('Build a weapon'));
  expect(go).toHaveBeenCalledWith('world?build=weapons');
  expect(container.querySelector('[role="application"][aria-label^="Plot map"]')).toBeNull();
  expect(getTribesPlot).not.toHaveBeenCalled();
});
