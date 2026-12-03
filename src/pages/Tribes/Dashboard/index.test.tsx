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

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('shows shelter, meals, land and army, each with a way to the section that changes it', async () => {
  const state = testState();
  state.plots[0].buildings = ['house', 'farm'];
  await render(state);

  expect(vital('Shelter').textContent).toContain('2of 4 beds taken');
  expect(vital('Shelter').textContent).toContain('2 beds free for new citizens.');
  expect(meter('Beds').getAttribute('aria-valuetext')).toBe('2 of 4 beds taken, 2 free');
  expect(meter('Beds').children).toHaveLength(4);
  expect(vital('Meals').textContent).toContain('8in the silo');
  expect(meter('Meals').getAttribute('aria-valuetext')).toBe(
    'Meals last about 1 day. The final battle is about 6 days away.',
  );
  expect(vital('Land').textContent).toContain('1plot');
  expect(vital('Land').textContent).toContain('2 buildings on your land.');
  expect(vital('Land').querySelector('[aria-label="Buildings on your land"]')!.children).toHaveLength(2);
  expect(vital('Army').textContent).toContain('0weapons');
  expect(vital('Army').querySelector('[aria-label="No weapons or defenses yet"]')).not.toBeNull();

  const sections = ['Shelter', 'Meals', 'Land', 'Army'].map((name) => {
    const open = vital(name).querySelector('button')!;
    act(() => open.click());
    return [open.getAttribute('aria-label'), go.mock.calls[go.mock.calls.length - 1][0]];
  });
  expect(sections).toEqual([
    ['Open Countries', 'rosters'],
    ['Open Production', 'production'],
    ['Open World', 'world'],
    ['Open Military', 'military'],
  ]);
});

test('draws a large country as one bar and sums up a long list of buildings', async () => {
  const state = testState();
  state.catalog.buildings = Object.fromEntries(
    ['house', 'farm', 'dock', 'silo', 'quarry', 'furnace', 'workshop'].map((item) => [item, {resource: null, size: 2}]),
  );
  state.plots[0].buildings = Object.keys(state.catalog.buildings);
  state.tribes[0].shelter = 40;
  await render(state);

  const beds = vital('Shelter').querySelector('[role="progressbar"]')!;
  expect(beds.getAttribute('aria-label')).toBe('Beds: 2 of 40 beds taken, 38 free');
  const buildings = vital('Land').querySelector('[aria-label="Buildings on your land"]')!;
  expect(buildings.children).toHaveLength(5);
  expect(buildings.lastElementChild!.textContent).toBe('+3and 3 more kinds');
});

test('shows the room left in the warehouse, the silo and the pack', async () => {
  const state = testState();
  state.tribes[0].storage = {food: {capacity: 100, used: 90}, materials: {capacity: 100, used: 120}};
  await render(state);

  const stores = Array.from(container.querySelectorAll('section[aria-labelledby]')).map((store) => [
    store.querySelector('h3')!.textContent,
    store.querySelector('[role="meter"]')!.getAttribute('aria-valuetext'),
    store.querySelector('[role="meter"]')!.getAttribute('aria-valuenow'),
  ]);
  expect(stores).toEqual([
    ['Warehouse', '120 of 100 spaces used, 0 free', '100'],
    ['Silo', '90 of 100 spaces used, 10 free', '90'],
    ['My pack', '5 of 100 spaces used, 95 free', '5'],
  ]);
  expect(container.textContent).toContain('WarehouseFull');
  expect(container.textContent).toContain('SiloNearly full');
  expect(container.textContent).toContain('United States · shared');
  expect(container.textContent).toContain('Yours alone');

  await act(async () => buttonWith('Open inventory').click());
  expect(go).toHaveBeenLastCalledWith('inventory');
});

test('leads with what needs the player now and opens the section that fixes it', async () => {
  const state = testState();
  state.tribes[0].hungry = true;
  state.tribes[0].food = 0;
  await render(state);

  expect(container.textContent).toContain('United States · Needs attention');
  expect(container.textContent).toContain('Your citizens are hungry.');
  expect(vital('Meals').textContent).toContain('No meals left. Gathering is halved, except wheat and fish.');
  await act(async () => buttonWith('Craft food').click());
  expect(go).toHaveBeenLastCalledWith('production');
  await act(async () => buttonWith('Country and elections').click());
  expect(go).toHaveBeenLastCalledWith('rosters');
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
