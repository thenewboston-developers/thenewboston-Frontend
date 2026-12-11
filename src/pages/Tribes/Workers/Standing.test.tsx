import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesBuilding, TribesStandingOrder, TribesState} from 'types/tribes';

import {testState} from '../testState';

import Standing from './Standing';

jest.mock('utils/gameplayAnalytics', () => ({captureGameplayEvent: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const action = jest.fn();

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text)!;
const click = async (element: Element) =>
  act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  });
const submit = async () =>
  act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
const type = async (input: HTMLInputElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });
const keep = () => container.querySelector<HTMLInputElement>('input[name="keep"]')!;
const offered = () =>
  Array.from(container.querySelectorAll<HTMLInputElement>('input[name="item"]')).map((entry) => entry.value);

const furnace: TribesBuilding = {
  capacity: 0,
  id: 9,
  item: 'furnace',
  level: 2,
  rate: 0,
  size: 2,
  status: 'ready',
  x: 4,
  y: 4,
};

// A country whose furnace can keep making iron ingots, and bricks once it has researched them
const country = () => {
  const state = testState();
  state.catalog.buildings.furnace = {resource: null, size: 2};
  state.catalog.faster_by_level = ['furnace'];
  state.catalog.recipes.brick = {facility: 'furnace', inputs: {clay: 2}, research_level: 1, seconds: 300};
  state.catalog.recipes.iron_ingot = {facility: 'furnace', inputs: {coal: 1, iron_ore: 2}, seconds: 600};
  state.catalog.standing_orders = {furnace: ['iron_ingot', 'brick']};
  return state;
};

const order = (values: Partial<TribesStandingOrder> = {}): TribesStandingOrder => ({
  building: 'furnace',
  building_id: 9,
  held: 4,
  item: 'iron_ingot',
  keep: 20,
  level: 2,
  made: 3,
  missing: {},
  plot_id: 1,
  progress: 150,
  seconds_each: 300,
  state: 'working',
  user_id: 2,
  ...values,
});

const render = async (state: TribesState, building: TribesBuilding = furnace) =>
  act(async () => {
    root.render(
      <MemoryRouter>
        <Standing
          act={action}
          building={building}
          busy={false}
          canPlay
          plotId={1}
          state={state}
          tribe={state.tribes[0]}
        />
      </MemoryRouter>,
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

it('offers what the building can keep making, with nothing chosen for how many', async () => {
  await render(country());
  expect(container).toHaveTextContent('Keep the furnace working by itself');
  expect(container).toHaveTextContent('Not making anything by itself yet');
  expect(offered()).toEqual(['iron_ingot', 'brick']);
  // A level 2 furnace takes half the recipe's time
  expect(container).toHaveTextContent('5m each');
  expect(container).toHaveTextContent('Research at');
  expect(keep().value).toBe('');
  expect(container).toHaveTextContent('The furnace stops at the number you choose');
});

it('tells the building what to keep making and how many', async () => {
  await render(country());
  await type(keep(), '25');
  expect(container).toHaveTextContent('The furnace stops at 25 in the warehouse');
  await submit();
  expect(action).toHaveBeenCalledWith('set_order', {building_id: 9, item: 'iron_ingot', keep: 25, plot_id: 1});
});

it('shows what the building is doing, who set it and how to stop it', async () => {
  const state = country();
  state.tribes[0].orders = [order()];
  await render(state);
  expect(container).toHaveTextContent('Keeps making iron ingots until the warehouse holds 20');
  expect(container).toHaveTextContent('Making one now · 50% · 5m each');
  expect(container).toHaveTextContent('3 made so far · the warehouse holds 4 · set by alex');
  expect(container.querySelector('[role="progressbar"]')).toHaveAttribute('aria-valuenow', '50');
  expect(button('Change how many to keep')).toBeDefined();
  // The number already asked for is shown beside the field, never typed into it
  expect(keep().value).toBe('');
  expect(container).toHaveTextContent('now 20');
  await click(button('Stop'));
  expect(action).toHaveBeenCalledWith('set_order', {building_id: 9, item: null, plot_id: 1});
});

it('says what it waits for', async () => {
  const state = country();
  state.tribes[0].orders = [order({missing: {coal: 1}, progress: 0, state: 'waiting'})];
  await render(state);
  expect(container.querySelector('[role="status"]')).toHaveTextContent('Waiting for 1 coal in the warehouse.');
});

it('does not start work on a recipe the country has not researched', async () => {
  await render(country());
  await click(container.querySelector('input[name="item"][value="brick"]')!);
  expect(button('Keep making brick')).toBeDisabled();
  expect(container).toHaveTextContent('The furnace can keep making it once the country knows the recipe.');
});

it('is left out for a building that makes nothing by itself', async () => {
  await render(country(), {...furnace, item: 'house'});
  expect(container).toBeEmptyDOMElement();
});
