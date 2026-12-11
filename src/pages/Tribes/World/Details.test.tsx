import {act, ComponentProps} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesBuilding, TribesJob, TribesState} from 'types/tribes';

import {testState} from '../testState';

import {EntityCard} from './Details';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

// The test tournament's server time
const NOW = Date.parse('2026-12-10T12:00:00Z');

jest.mock('api/tribes', () => ({checkTribesAttack: jest.fn()}));
jest.mock('../useTribes', () => ({errorMessage: () => 'Could not check attack.'}));

let container: HTMLDivElement;
let root: Root;
const action = jest.fn();
const changed = jest.fn();
const removed = jest.fn();

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text);
const click = async (element: Element) =>
  act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  });
// The price of finishing the site at once, open on its card
const finish = () => container.querySelector<HTMLElement>('[role="group"][aria-label^="Finish the"]');
// The lines of the open price: what is paid for, its minutes and its TNB
const lines = () =>
  Array.from(finish()!.querySelectorAll('dl > div')).map((line) =>
    Array.from(line.children)
      .map((cell) => cell.textContent)
      .join('|'),
  );
const payFrom = (account: string) =>
  container.querySelector<HTMLInputElement>(`input[name^="finish-"][value="${account}"]`)!;

// A house the viewer is building on the capital: half an hour in, half an hour to go
const site: TribesBuilding = {
  capacity: 0,
  id: 21,
  item: 'house',
  level: 1,
  rate: 0,
  size: 2,
  status: 'constructing',
  x: 8,
  y: 8,
};
const work = (values: Partial<TribesJob> = {}): TribesJob => ({
  building_id: 21,
  completed: 0,
  destination: null,
  end_at: '2026-12-10T12:30:00Z',
  id: 31,
  item: 'house',
  kind: 'build',
  plot_id: 1,
  quantity: 1,
  source: 'tribe',
  speed_up_price: 30,
  start_at: '2026-12-10T11:30:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
  ...values,
});

const render = async (
  state: TribesState,
  building: TribesBuilding = site,
  props: Partial<ComponentProps<typeof EntityCard>> = {},
) =>
  act(async () => {
    root.render(
      <EntityCard
        act={action}
        building={building}
        busy={false}
        canPlay
        leader
        now={NOW}
        onChanged={changed}
        onRemoved={removed}
        onSource={jest.fn()}
        own
        plot={state.plots[0]}
        source="tribe"
        state={state}
        tribe={state.tribes[0]}
        {...props}
      />,
    );
  });

beforeEach(() => {
  jest.clearAllMocks();
  action.mockResolvedValue(true);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('offers to finish a site at once, shows the price before anything is paid and pays from the chosen place', async () => {
  const state = testState();
  state.jobs = [work()];
  await render(state);
  expect(container).toHaveTextContent('Under construction');
  expect(container).toHaveTextContent('50% · 30m left');
  expect(button('Finish now · 30 TNB')).toHaveAttribute('aria-expanded', 'false');
  expect(button('Cancel construction')).toBeDefined();
  expect(finish()).toBeNull();

  // The button only opens the price
  await click(button('Finish now · 30 TNB')!);
  expect(action).not.toHaveBeenCalled();
  expect(button('Finish now · 30 TNB')).toHaveAttribute('aria-expanded', 'true');
  expect(finish()).toHaveAttribute('aria-label', 'Finish the house now');
  expect(finish()).toHaveFocus();
  expect(lines()).toEqual(['Construction left|30m|30 TNB']);
  expect(finish()).toHaveTextContent('Your wallet holds 1,000 TNB.');

  // Not now closes it, and the focus goes back to the button that opened it
  await click(button('Not now')!);
  expect(finish()).toBeNull();
  expect(button('Finish now · 30 TNB')).toHaveFocus();

  await click(button('Finish now · 30 TNB')!);
  await click(payFrom('tribe'));
  expect(finish()).toHaveTextContent('The treasury holds 200 TNB.');
  await click(button('Pay 30 TNB')!);
  expect(action).toHaveBeenCalledWith('speed_up', {account: 'tribe', job_id: 31, max_price: 30});
  // The plot is read again, so the site shows as the finished house
  expect(changed).toHaveBeenCalledTimes(1);
  expect(removed).not.toHaveBeenCalled();
  expect(finish()).toBeNull();
});

test('lets any citizen pay for another citizen’s construction, wait in their queue included', async () => {
  const state = testState();
  // alex is gathering for an hour, and the house waits behind that
  state.jobs = [
    work({
      building_id: undefined,
      destination: 'personal',
      end_at: '2026-12-10T13:00:00Z',
      id: 30,
      item: 'timber',
      kind: 'gather',
      speed_up_price: undefined,
      start_at: '2026-12-10T12:00:00Z',
      user_id: 2,
    }),
    work({
      end_at: '2026-12-10T14:00:00Z',
      speed_up_price: 120,
      start_at: '2026-12-10T13:00:00Z',
      status: 'queued',
      user_id: 2,
    }),
  ];
  await render(state);
  expect(container).toHaveTextContent('Waiting in the work queue · 2h 0m left');
  // Only the citizen doing the work cancels it, but anyone in the country can pay to finish it
  expect(button('Cancel construction')).toBeUndefined();
  await click(button('Finish now · 120 TNB')!);
  expect(finish()).toHaveTextContent('It has not started yet, so that includes its wait in alex’s queue.');
  expect(lines()).toEqual([
    'Waiting in alex’s queue behind timber|1h|60 TNB',
    'Construction|1h|60 TNB',
    'To finish it now|2h|120 TNB',
  ]);
  // Nobody reorders another citizen's queue, so moving the house first is not offered
  expect(button('Move it first')).toBeUndefined();
  await click(button('Pay 120 TNB')!);
  expect(action).toHaveBeenCalledWith('speed_up', {account: 'personal', job_id: 31, max_price: 120});
});

test('finishes a weapon, a defense and an upgrade the same way', async () => {
  const state = testState();
  state.jobs = [work({item: 'catapult'})];
  await render(state, {...site, item: 'catapult', size: 3});
  expect(container).not.toHaveTextContent('cannot be finished early');
  await click(button('Finish now · 30 TNB')!);
  expect(finish()).toHaveAttribute('aria-label', 'Finish the catapult now');

  state.jobs = [work({id: 32, item: 'stone_wall'})];
  await render(state, {...site, item: 'stone_wall', size: 1});
  expect(container).not.toHaveTextContent('cannot be finished early');
  expect(button('Finish now · 30 TNB')).toBeDefined();

  state.jobs = [work({id: 33, item: 'farm', kind: 'upgrade'})];
  await render(state, {...site, capacity: 100, item: 'farm', rate: 10, status: 'upgrading', stored: 0});
  expect(button('Cancel upgrade')).toBeDefined();
  await click(button('Finish now · 30 TNB')!);
  expect(finish()).toHaveAttribute('aria-label', 'Finish the farm upgrade now');
});

test('offers no finish to a spectator, on another country’s site or where the server set no price', async () => {
  const state = testState();
  state.jobs = [work()];
  await render(state, site, {canPlay: false});
  expect(container).not.toHaveTextContent('Finish now');
  await render(state, site, {own: false});
  expect(container).not.toHaveTextContent('Finish now');
  state.jobs = [work({speed_up_price: undefined})];
  await render(state);
  expect(container).not.toHaveTextContent('Finish now');
  expect(button('Cancel construction')).toBeDefined();
});

test('does not open the price of the next work on a building by itself', async () => {
  const state = testState();
  state.jobs = [work()];
  await render(state);
  await click(button('Finish now · 30 TNB')!);
  expect(finish()).not.toBeNull();
  // The house is done and, later, something else is being done to the same building
  state.jobs = [];
  await render(state, {...site, status: 'ready'});
  expect(finish()).toBeNull();
  state.jobs = [work({id: 34, kind: 'upgrade'})];
  await render(state, {...site, status: 'upgrading'});
  expect(button('Finish now · 30 TNB')).toHaveAttribute('aria-expanded', 'false');
  expect(finish()).toBeNull();
});

describe('the upgrade offer', () => {
  const go = jest.fn();
  const onSource = jest.fn();
  const offer = () =>
    Array.from(container.querySelectorAll<HTMLElement>('section[aria-labelledby]')).find((entry) =>
      entry.querySelector('h4'),
    ) ?? null;
  const costs = () => container.querySelector<HTMLElement>('[aria-label="What the upgrade costs"]');
  // A level 2 farm on the capital, making 30 wheat an hour and holding 200 until collected. Its recipe is 20 timber.
  const standing = (values: Partial<TribesBuilding> = {}): TribesBuilding => ({
    ...site,
    capacity: 200,
    item: 'farm',
    level: 2,
    rate: 30,
    status: 'ready',
    stored: 0,
    ...values,
  });
  const farmState = () => {
    const state = testState();
    state.catalog.recipes.farm = {inputs: {timber: 20}, seconds: 3600, facility: null};
    state.tribes[0].inventory = {timber: 40};
    return state;
  };

  test('leads with what the next level makes and holds, then its price, and queues it', async () => {
    await render(farmState(), standing(), {go});
    expect(offer()).toHaveTextContent('Upgrade to level 3');
    expect(offer()).toHaveTextContent('Makes 50% more wheat');
    // 15 more an hour
    expect(offer()).toHaveTextContent('About 360 more wheat every day.');
    expect(offer()).toHaveTextContent('Wheat an hour30 to 45+50%');
    expect(offer()).toHaveTextContent('Holds until collected200 to 300+100');
    expect(offer()!.querySelector('[role="img"]')).toHaveAttribute(
      'aria-label',
      'Level 2 of 5. Wheat an hour at each level: 15, 30, 45, 60 and 75.',
    );
    // The recipe once for each level the farm has, and an hour of work for each
    expect(costs()).toHaveTextContent('Costs40 timber40 in the warehouse2h 0m of work');
    expect(offer()).toHaveTextContent('Joins your work queue, done around');
    await click(button('Upgrade to level 3')!);
    expect(action).toHaveBeenCalledWith('queue_job', {building_id: 21, kind: 'upgrade', plot_id: 1, source: 'tribe'});
    expect(changed).toHaveBeenCalledTimes(1);
  });

  test('says what is short, and offers the other store or the way to get what is missing', async () => {
    const state = farmState();
    state.catalog.land.forest = {price: 30, resource: 'timber'};
    state.tribes[0].inventory = {timber: 25};
    await render(state, standing(), {go, onSource});
    expect(costs()).toHaveTextContent('40 timber25 in the warehouse');
    expect(offer()).toHaveTextContent('The warehouse is short of 15 timber.');
    expect(button('Upgrade to level 3')).toBeDisabled();
    // The pack holds only 5 timber, so it is no way out
    expect(button('Use your pack')).toBeUndefined();
    await click(button('Gather timber')!);
    expect(go).toHaveBeenCalledWith('work?gather=timber');

    state.viewer!.inventory = {timber: 50};
    await render(state, standing(), {go, onSource});
    await click(button('Use your pack')!);
    expect(onSource).toHaveBeenCalledWith('personal');
    expect(action).not.toHaveBeenCalled();
  });

  test('shows what an upgrade on its way brings, and the top level once it is reached', async () => {
    const state = farmState();
    state.jobs = [work({building_id: 21, item: 'farm', kind: 'upgrade'})];
    await render(state, standing({status: 'upgrading'}));
    expect(offer()).toHaveTextContent('Upgrading to level 3');
    expect(offer()).toHaveTextContent('Makes 50% more wheat');
    expect(offer()).toHaveTextContent('Ready in 30m.');
    expect(offer()).toHaveTextContent('Wheat an hour30 to 45+50%');
    expect(costs()).toBeNull();
    expect(button('Upgrade to level 3')).toBeUndefined();

    state.jobs = [];
    await render(state, standing({capacity: 500, level: 5, rate: 75}));
    expect(offer()).toHaveTextContent('Top level');
    expect(offer()).toHaveTextContent('Fully upgraded');
    expect(offer()).toHaveTextContent('Makes 5 times what it made at level 1.');
    expect(offer()).not.toHaveTextContent('to 90');
    expect(costs()).toBeNull();
  });

  test('offers a warehouse by the room it adds, and says when it is filling up', async () => {
    const state = testState();
    state.catalog.buildings.warehouse = {resource: null, size: 3};
    state.catalog.recipes.warehouse = {inputs: {timber: 20}, seconds: 3600, facility: null};
    state.catalog.store_room = {food_store: 500, warehouse: 1000};
    state.tribes[0].storage = {food: {capacity: 500, used: 8}, materials: {capacity: 2000, used: 1720}};
    const warehouse = standing({capacity: 0, item: 'warehouse', rate: 0, stored: undefined});
    await render(state, warehouse);
    expect(offer()).toHaveTextContent('Room for 1,000 more goods');
    expect(offer()).toHaveTextContent('86% full');
    expect(offer()).toHaveTextContent('Only 280 of its 2,000 spaces are free.');
    expect(offer()).toHaveTextContent('Spaces2,000 to 3,000+50%');
    expect(offer()).toHaveTextContent('Free280 to 1,280+1,000');

    state.tribes[0].storage = {food: {capacity: 500, used: 8}, materials: {capacity: 2000, used: 200}};
    await render(state, warehouse);
    expect(offer()).not.toHaveTextContent('% full');
    expect(offer()).toHaveTextContent('Level 2 of 5 now, with 3 upgrades left.');
  });

  test('offers a furnace by how much faster it smelts', async () => {
    const state = farmState();
    state.catalog.buildings.furnace = {resource: null, size: 2};
    state.catalog.faster_by_level = ['furnace'];
    state.catalog.recipes.furnace = {inputs: {timber: 20}, seconds: 3600, facility: null};
    state.catalog.recipes.iron_ingot = {inputs: {coal: 1, iron_ore: 2}, seconds: 180, facility: 'furnace'};
    const furnace = (level: number) => standing({capacity: 0, item: 'furnace', level, rate: 0, stored: undefined});
    await render(state, furnace(2));
    expect(offer()).toHaveTextContent('Smelts 50% faster');
    expect(offer()).toHaveTextContent(
      'Each iron ingot takes 1m of work instead of 1m 30s, for every citizen working here.',
    );
    expect(offer()).toHaveTextContent('Iron ingots an hour40 to 60+50%');
    expect(offer()!.querySelector('[role="img"]')).toHaveAttribute(
      'aria-label',
      'Level 2 of 5. Iron ingots an hour at each level: 20, 40, 60, 80 and 100.',
    );
    expect(button('Upgrade to level 3')).toBeEnabled();

    await render(state, furnace(1));
    expect(offer()).toHaveTextContent('Smelts twice as fast');
    expect(offer()).toHaveTextContent('Each iron ingot takes 1m 30s of work instead of 3m');

    await render(state, furnace(5));
    expect(offer()).toHaveTextContent('Fully upgraded');
    expect(offer()).toHaveTextContent('Smelts 5 times as fast as it did at level 1.');
  });

  test('offers a workshop by how much faster its tools and weapons are made', async () => {
    const state = farmState();
    state.catalog.buildings.workshop = {resource: null, size: 3};
    state.catalog.faster_by_level = ['furnace', 'workshop'];
    state.catalog.recipes.workshop = {inputs: {timber: 20}, seconds: 3600, facility: null};
    state.catalog.recipes.pickaxe = {inputs: {iron_ingot: 3, lumber: 2}, seconds: 1800, facility: 'workshop'};
    state.catalog.recipes.axe = {inputs: {iron_ingot: 2, lumber: 2}, seconds: 1800, facility: 'workshop'};
    state.catalog.recipes.catapult = {inputs: {iron_ingot: 10, lumber: 20}, seconds: 7200, facility: 'workshop'};
    const workshop = (level: number) => standing({capacity: 0, item: 'workshop', level, rate: 0, stored: undefined});
    await render(state, workshop(1));
    expect(offer()).toHaveTextContent('Makes tools and weapons twice as fast');
    expect(offer()).toHaveTextContent('A pickaxe takes 15m instead of 30m, and a catapult 1h instead of 2h.');
    expect(offer()).toHaveTextContent('Pickaxe30m to 15m-50%');
    expect(offer()).toHaveTextContent('Catapult2h to 1h-50%');
    expect(offer()!.querySelector('[role="img"]')).toHaveAttribute(
      'aria-label',
      'Level 1 of 5. Speed at each level: 1×, 2×, 3×, 4× and 5×.',
    );
    expect(button('Upgrade to level 2')).toBeEnabled();

    await render(state, workshop(3));
    expect(offer()).toHaveTextContent('Makes tools and weapons 33% faster');
    expect(offer()).toHaveTextContent('A pickaxe takes 7m 30s instead of 10m, and a catapult 30m instead of 40m.');

    await render(state, workshop(5));
    expect(offer()).toHaveTextContent('Makes tools and weapons 5 times as fast as it did at level 1.');
  });

  test('says plainly when a level changes nothing, and offers nothing for a house or to anyone else', async () => {
    // A server that does not say which buildings work faster by level
    const state = farmState();
    state.catalog.buildings.furnace = {resource: null, size: 2};
    state.catalog.recipes.furnace = {inputs: {timber: 20}, seconds: 3600, facility: null};
    await render(state, standing({capacity: 0, item: 'furnace', rate: 0, stored: undefined}));
    expect(offer()).toHaveTextContent('A higher level does not change what the furnace makes.');
    expect(offer()).not.toHaveTextContent('Makes');
    expect(button('Upgrade to level 3')).toBeDefined();

    await render(state, standing({capacity: 0, item: 'house', level: 1, rate: 0}));
    expect(offer()).toBeNull();
    await render(state, standing(), {canPlay: false});
    expect(offer()).toBeNull();
    await render(state, standing(), {own: false});
    expect(offer()).toBeNull();
  });
});

describe('how a production building fits its plot', () => {
  // A level 1 farm on the capital that makes 18 wheat an hour from 20 of the 25 tiles in its reach
  const farm = (values: Partial<TribesBuilding> = {}): TribesBuilding => ({
    ...site,
    capacity: 100,
    item: 'farm',
    rate: 18,
    status: 'ready',
    stored: 10,
    work_area: 25,
    worked: 20,
    ...values,
  });

  it('says how much of its reach it works', async () => {
    await render(testState(), farm());
    expect(container).toHaveTextContent('Works 20 of the 25 tiles within a tile of its walls.');
    expect(container).toHaveTextContent('or it is not wheat ground');
  });

  it('says nothing about tiles where buildings make the same from any spot', async () => {
    await render(testState(), farm({work_area: undefined, worked: undefined}));
    expect(container).not.toHaveTextContent('tiles within a tile of its walls');
    expect(container).toHaveTextContent('full in about 5h');
  });

  it('does not count down to full while wagons collect from it', async () => {
    const state = testState();
    state.catalog.haul_reach = 3;
    await render(state, farm({hauled: true}));
    expect(container).toHaveTextContent('18 an hour · wagons collect it');
    expect(container).toHaveTextContent(
      'A wagon yard’s wagons bring what it makes into the food store, so nobody has to collect it.',
    );
    expect(container).not.toHaveTextContent('full in about');
    expect(container).not.toHaveTextContent('No wagons reach it');
  });

  it('points to a wagon yard while a citizen has to collect from it', async () => {
    const state = testState();
    state.catalog.haul_reach = 3;
    await render(state, farm({hauled: false}));
    expect(container).toHaveTextContent('full in about 5h');
    expect(container).toHaveTextContent(
      'No wagons reach it. A wagon yard within 3 tiles would collect its wheat for you.',
    );
  });

  it('says what a wagon yard reaches and collects from on its plot', async () => {
    const state = testState();
    state.catalog.buildings.wagon_yard = {resource: null, size: 2};
    state.catalog.haul_reach = 3;
    const yard: TribesBuilding = {...site, item: 'wagon_yard', level: 2, status: 'ready', x: 8, y: 8};
    const near = farm({id: 22, x: 11, y: 8});
    const detail = {buildings: [yard, near], plot: state.plots[0], tile_size: 16, tiles: []};
    await render(state, yard, {detail});
    expect(container).toHaveTextContent('within 4 tiles of its walls');
    expect(container).toHaveTextContent('On this plot it collects from the farm.');
    expect(container).toHaveTextContent('Its wagons reach a tile further');
  });
});
