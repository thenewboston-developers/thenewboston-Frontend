import {act, ComponentProps} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesBuilding, TribesJob, TribesState} from 'types/tribes';

import {testState} from '../testState';

import {EntityCard} from './Details';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

// The test tournament's server time
const NOW = Date.parse('2026-12-10T12:00:00Z');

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
