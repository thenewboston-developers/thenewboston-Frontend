import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesJob, TribesPanelProps, TribesState} from 'types/tribes';

import {testState} from '../testState';

import Manufacture from './Manufacture';

jest.mock('utils/gameplayAnalytics', () => ({captureGameplayEvent: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

// The test tournament's server time
const NOW = Date.parse('2026-12-10T12:00:00Z');

let container: HTMLDivElement;
let root: Root;
const action = jest.fn();
const go = jest.fn();

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text)!;
const click = async (element: HTMLElement) => act(async () => element.click());
const input = (name: string, value: string) =>
  container.querySelector<HTMLInputElement>(`input[name="${name}"][value="${value}"]`)!;
// The note under the weapon's summary: what stands in its way, or where it goes
const note = () => container.querySelector('[role="status"]')!;
const submit = async () =>
  act(async () => {
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
// The list of weapons the country is making
const underWay = () => container.querySelector('aside')!;

const job = (values: Partial<TribesJob> = {}): TribesJob => ({
  completed: 0,
  destination: null,
  end_at: '2026-12-10T12:10:00Z',
  id: 1,
  item: 'battering_ram',
  kind: 'craft',
  plot_id: null,
  quantity: 1,
  source: 'tribe',
  start_at: '2026-12-10T12:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
  ...values,
});

// A country with a workshop, whose storage holds enough for seven battering rams or two catapults. The viewer's own
// pack holds none of it.
const armed = () => {
  const state = testState();
  state.catalog.recipes = {
    battering_ram: {facility: null, inputs: {lumber: 6, iron_ingot: 1}, seconds: 600},
    ...state.catalog.recipes,
    war_galley: {facility: 'workshop', inputs: {lumber: 30}, seconds: 7200},
  };
  state.catalog.units = {
    battering_ram: {damage: 8, range: 1, sea: false, size: 2},
    ...state.catalog.units,
    war_galley: {damage: 60, range: 2, sea: true, size: 3},
  };
  state.plots[0].buildings = ['workshop'];
  state.tribes[0].inventory = {iron_ingot: 9, lumber: 45};
  return state;
};

const render = async (state: TribesState, props: Partial<TribesPanelProps> = {}) =>
  act(async () => {
    root.render(
      <Manufacture
        act={action}
        busy={false}
        canPlay
        go={go}
        now={NOW}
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

test('shows what the chosen weapon uses, what each store holds and when it would be ready', async () => {
  await render(armed());
  expect(input('item', 'battering_ram').checked).toBe(true);
  expect(input('item', 'battering_ram').parentElement).toHaveTextContent('Battering ram10m');
  expect(input('source', 'tribe').checked).toBe(true);
  expect(input('source', 'personal').parentElement).toHaveTextContent('My packNot enough');
  expect(input('source', 'tribe').parentElement).toHaveTextContent('Country storageEnough for 7');
  expect(container).toHaveTextContent('Lumber45 in country storage6');
  expect(container).toHaveTextContent('Iron ingot9 in country storage1');
  expect(container).toHaveTextContent('8 damage · reaches 1 plot · stands on 2 × 2 tiles of land');
  expect(container).toHaveTextContent(/10m of work · starts now · ready \d/);
  expect(note()).toHaveTextContent('Waits in the country armory until you place it.');
  expect(button('Queue weapon')).toBeEnabled();
  await submit();
  expect(action).toHaveBeenCalledWith('queue_job', {
    item: 'battering_ram',
    kind: 'craft',
    quantity: 1,
    source: 'tribe',
  });
});

test('says what a store is short of before anything is sent, and switches to the store that has it', async () => {
  await render(armed());
  await click(input('source', 'personal'));
  expect(container).toHaveTextContent('Lumber0 in my pack · 6 short6');
  expect(container).toHaveTextContent('Iron ingot0 in my pack · 1 short1');
  expect(note()).toHaveTextContent('Not enough lumber or iron ingot in your pack. Country storage has enough.');
  expect(button('Queue weapon')).toBeDisabled();
  await submit();
  expect(action).not.toHaveBeenCalled();
  await click(button('Use country storage'));
  expect(input('source', 'tribe').checked).toBe(true);
  expect(button('Use country storage')).toBeUndefined();
  expect(button('Queue weapon')).toBeEnabled();
  await submit();
  expect(action).toHaveBeenCalledWith('queue_job', expect.objectContaining({source: 'tribe'}));
});

test('points to where missing materials can be had when neither store has enough', async () => {
  const state = armed();
  state.viewer!.inventory = {lumber: 4};
  state.tribes[0].inventory = {iron_ingot: 1, lumber: 2};
  await render(state);
  // Each store alone is short, but the two together hold a battering ram's worth
  expect(input('item', 'battering_ram').parentElement).toHaveTextContent('No materials');
  expect(note()).toHaveTextContent(
    'Not enough lumber in country storage alone. Together with your pack there is enough: move it into one place first.',
  );
  await click(button('Open inventory'));
  expect(go).toHaveBeenCalledWith('inventory');
  state.viewer!.inventory = {};
  await render({...state});
  expect(note()).toHaveTextContent(
    'Not enough lumber in country storage, and your pack cannot cover it. Gather, craft or buy more first.',
  );
  await click(button('Open production'));
  expect(go).toHaveBeenCalledWith('production');
  expect(button('Queue weapon')).toBeDisabled();
});

test('says which facility a weapon needs, and when one under construction is ready', async () => {
  const state = armed();
  state.plots[0].buildings = [];
  await render(state);
  expect(input('item', 'catapult').parentElement).toHaveTextContent('CatapultNeeds workshop');
  await click(input('item', 'catapult'));
  expect(note()).toHaveTextContent('Needs a finished workshop, and your country has none. Build one on the world map.');
  expect(container).toHaveTextContent('2h of work');
  expect(container).not.toHaveTextContent('starts now');
  expect(button('Queue weapon')).toBeDisabled();
  await click(button('Open world map'));
  expect(go).toHaveBeenCalledWith('world');
  state.plots[0].buildings = ['workshop'];
  state.jobs = [job({end_at: '2026-12-10T12:30:00Z', id: 7, item: 'workshop', kind: 'build', user_id: 2})];
  await render({...state});
  expect(note()).toHaveTextContent(/Your country’s workshop is still being built\. Ready \d/);
  expect(button('Open world map')).toBeUndefined();
});

test('says when the queue has no room, and starts a weapon after the work already queued', async () => {
  const state = armed();
  state.jobs = [job({end_at: '2026-12-10T13:00:00Z', id: 3, item: 'bread'})];
  await render(state);
  expect(container).toHaveTextContent(/10m of work · starts \d+:00 [AP]M, after your other work · ready \d+:10/);
  expect(button('Queue weapon')).toBeEnabled();
  // Twenty-three hours are booked: ten minutes more fit, two hours do not
  state.jobs = [job({end_at: '2026-12-11T11:00:00Z', id: 3, item: 'bread'})];
  await render({...state});
  expect(button('Queue weapon')).toBeEnabled();
  await click(input('item', 'catapult'));
  expect(note()).toHaveTextContent(/Your work queue has no room for another 2h\. It is booked until /);
  expect(button('Queue weapon')).toBeDisabled();
  await click(button('View your queue'));
  expect(go).toHaveBeenCalledWith('production');
});

test('warns that a weapon the country has no ground for would wait in the armory', async () => {
  await render(armed());
  await click(input('item', 'war_galley'));
  expect(note()).toHaveTextContent(
    'Your country holds no sea plot, so it would wait in the armory until one is claimed.',
  );
  expect(button('Queue weapon')).toBeEnabled();
});

test('lists the weapons the country is making and marks the one just queued', async () => {
  const state = armed();
  state.jobs = [
    job({end_at: '2026-12-10T16:00:00Z', id: 4, item: 'catapult', start_at: '2026-12-10T14:00:00Z', user_id: 2}),
  ];
  await render(state);
  expect(underWay()).toHaveTextContent('1 weapon for your country.');
  expect(underWay()).toHaveTextContent(/Catapultalex · starts \d+:00 [AP]M · ready \d+:00 [AP]M/);
  expect(button('View your queue')).toBeUndefined();
  await submit();
  // The server's answer holds the new job, which the list shows at once
  const queued = {...state, jobs: [...state.jobs, job({id: 5})]};
  await render(queued);
  expect(underWay()).toHaveTextContent('2 weapons for your country, 1 of them yours.');
  expect(underWay()).toHaveTextContent(/Battering ramJust queuedYou · being made now · ready \d/);
  expect(underWay().querySelectorAll('li')[0]).toHaveTextContent('Battering ram');
  await click(button('View your queue'));
  expect(go).toHaveBeenCalledWith('production');
  // A minute later it is no longer news
  await render(queued, {now: NOW + 61000});
  expect(underWay()).toHaveTextContent('Battering ram');
  expect(underWay()).not.toHaveTextContent('Just queued');
});

test('says why weapons cannot be made by someone who is not playing', async () => {
  const state = armed();
  await render(state, {canPlay: false, tribe: undefined});
  expect(note()).toHaveTextContent('Join a country to make weapons.');
  expect(container.querySelector('fieldset')).toBeDisabled();
  expect(underWay()).toHaveTextContent('No weapons are being made.');
  await submit();
  expect(action).not.toHaveBeenCalled();
});
