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

// A citizen who has already worked here, so the overview opens on the briefing and not on the welcome
const seasoned = () => {
  const state = testState();
  state.jobs = [
    {
      completed: 1,
      destination: 'tribe',
      end_at: '2026-12-10T11:00:00Z',
      id: 1,
      item: 'timber',
      kind: 'gather',
      plot_id: 1,
      quantity: 1,
      source: 'tribe',
      start_at: '2026-12-10T10:00:00Z',
      status: 'completed',
      tribe_id: 1,
      user_id: 1,
    },
  ];
  return state;
};

const lines = () => Array.from(container.querySelectorAll('ol > li')).map((item) => item.textContent);

beforeEach(() => {
  jest.clearAllMocks();
  localStorage.clear();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('shows houses, meals, land and army, each with a way to the section that changes it', async () => {
  const state = testState();
  state.plots[0].buildings = ['house', 'farm'];
  await render(state);

  expect(vital('Houses').textContent).toContain('2of 4 taken');
  expect(vital('Houses').textContent).toContain('2 houses free for new citizens.');
  expect(meter('Houses').getAttribute('aria-valuetext')).toBe('2 of 4 houses taken, 2 free');
  expect(meter('Houses').children).toHaveLength(4);
  expect(vital('Meals').textContent).toContain('8in the silo');
  expect(meter('Meals').getAttribute('aria-valuetext')).toBe(
    'Meals last about 1 day. The final battle is about 6 days away.',
  );
  expect(vital('Land').textContent).toContain('1plot');
  expect(vital('Land').textContent).toContain('2 buildings on your land.');
  expect(vital('Land').querySelector('[aria-label="Buildings on your land"]')!.children).toHaveLength(2);
  expect(vital('Army').textContent).toContain('0weapons');
  expect(vital('Army').querySelector('[aria-label="No weapons or defenses yet"]')).not.toBeNull();

  const sections = ['Houses', 'Meals', 'Land', 'Army'].map((name) => {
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

  const houses = vital('Houses').querySelector('[role="progressbar"]')!;
  expect(houses.getAttribute('aria-label')).toBe('Houses: 2 of 40 houses taken, 38 free');
  const buildings = vital('Land').querySelector('[aria-label="Buildings on your land"]')!;
  expect(buildings.children).toHaveLength(5);
  expect(buildings.lastElementChild!.textContent).toBe('+3and 3 more kinds');
});

test('shows the room left in the warehouse, the silo and the pack', async () => {
  const state = testState();
  state.tribes[0].storage = {food: {capacity: 100, used: 90}, materials: {capacity: 100, used: 120}};
  await render(state);

  const stores = Array.from(container.querySelectorAll('section[aria-labelledby]:has([role="meter"])')).map((store) => [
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

test('lists what needs the player now, the most pressing first, with the way to each', async () => {
  const state = seasoned();
  state.tribes[0].hungry = true;
  state.tribes[0].food = 0;
  await render(state);

  expect(container.querySelector('h2')!.textContent).toBe('United States · 2 things need you');
  expect(lines()).toEqual([
    '1Needs you now: Your citizens are hungry. Gathering runs at half speed, except for wheat and fish.Craft food',
    '2Needs you soon: You have no work queued. You do one job at a time. Idle hours never come back.Queue work',
    'Next move: Raise your first building. Farms, mines and docks make goods while you are away.Manage buildings',
  ]);
  expect(vital('Meals').textContent).toContain('No meals left. Gathering is halved, except wheat and fish.');
  await act(async () => buttonWith('Craft food').click());
  expect(go).toHaveBeenLastCalledWith('production');
  await act(async () => buttonWith('Manage buildings').click());
  expect(go).toHaveBeenLastCalledWith('world');
});

test('keeps three lines when nothing needs the player, and says when more than three things do', async () => {
  const state = seasoned();
  state.jobs[0] = {...state.jobs[0], end_at: '2026-12-10T13:00:00Z', status: 'working'};
  state.tribes[0].food = 100;
  await render(state);
  expect(container.querySelector('h2')!.textContent).toBe('United States · All caught up');
  expect(lines()).toHaveLength(3);
  expect(container.textContent).not.toContain('Top 3 shown');

  state.jobs[0].status = 'completed';
  state.tribes[0].hungry = true;
  state.tribes[0].storage!.materials = {capacity: 100, used: 100};
  state.applications = [
    {id: 1, kind: 'application', payer: 'personal', status: 'pending', tribe_id: 1, user_id: 9, username: 'ana'},
  ];
  await render({...state});
  expect(container.querySelector('h2')!.textContent).toBe('United States · 4 things need you');
  expect(container.textContent).toContain('Top 3 shown');
  expect(lines()).toHaveLength(3);
  expect(lines()[1]).toBe('2Needs you now: ana wants to join. 1 request waiting.Review');
  await act(async () => buttonWith('Review').click());
  expect(go).toHaveBeenLastCalledWith('rosters');
});

test('welcomes a citizen on their first visit with three first steps', async () => {
  const chat = document.createElement('div');
  chat.id = 'messages';
  chat.appendChild(document.createElement('textarea'));
  document.body.appendChild(chat);
  const state = testState();
  state.tribes[0].hungry = true;
  await render(state);

  expect(container.querySelector('h2')!.textContent).toBe('Welcome to United States, maya.');
  expect(container.textContent).not.toContain('Your citizens are hungry.');
  expect(lines()).toEqual([
    '1Queue some work. Gather, craft or build. You do one job at a time.Queue work',
    '2Say hello in the chat. Ask what the country needs most.Open the chat',
    '3Skim the guide. How the days and the final battle work.Read the guide',
  ]);

  await act(async () => buttonWith('Queue work').click());
  expect(go).toHaveBeenLastCalledWith('production');
  await act(async () => buttonWith('Open the chat').click());
  expect(document.activeElement).toBe(chat.querySelector('textarea'));
  expect(go).toHaveBeenCalledTimes(1);
  await act(async () => buttonWith('Read the guide').click());
  expect(go).toHaveBeenLastCalledWith('guide');
  expect(lines()[2]).toBe('Skim the guide. How the days and the final battle work. Done');

  // The welcome ends with the first work queued, so it never hides what needs the player. The steps still open
  // carry on as next moves.
  const working = seasoned();
  working.jobs[0] = {...working.jobs[0], end_at: '2026-12-10T13:00:00Z', status: 'working'};
  working.tribes[0].hungry = true;
  await render(working);
  expect(container.querySelector('h2')!.textContent).toBe('United States · 1 thing needs you');
  expect(lines().slice(0, 2)).toEqual([
    '1Needs you now: Your citizens are hungry. Gathering runs at half speed, except for wheat and fish.Craft food',
    'Next move: Say hello in the chat. Ask what the country needs most.Open the chat',
  ]);
  await act(async () => buttonWith('Open the chat').click());
  expect(document.activeElement).toBe(chat.querySelector('textarea'));

  // The message is read from the country's own record
  const spoken = {...working, messages: [...working.messages]};
  spoken.messages.push({
    created_at: working.server_time,
    from_tribe_id: 1,
    id: 1,
    text: 'Hello',
    to_tribe_id: 1,
    user_id: 1,
    username: 'maya',
  });
  await render(spoken);
  expect(container.textContent).not.toContain('Say hello in the chat.');
  expect(container.textContent).not.toContain('Skim the guide.');
  chat.remove();
});

test('lets a new citizen skip the welcome, and does not bring it back', async () => {
  await render();
  await act(async () => buttonWith('Skip').click());
  expect(container.querySelector('h2')!.textContent).toBe('United States · 1 thing needs you');
  expect(lines()[0]).toContain('You have no work queued.');

  await act(async () => root.unmount());
  root = createRoot(container);
  await render();
  expect(container.querySelector('h2')!.textContent).toBe('United States · 1 thing needs you');
});

test('does not welcome a player who has already worked here, or one who cannot play', async () => {
  await render(seasoned());
  expect(container.textContent).not.toContain('Welcome to United States');

  localStorage.clear();
  await act(async () => root.unmount());
  root = createRoot(container);
  await render(testState(), {canPlay: false});
  expect(container.querySelector('h2')!.textContent).toBe('United States · All caught up');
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

test('leads a player without a country to the invitation or application that is waiting', async () => {
  const state = testState();
  state.viewer = {...state.viewer!, id: 99, is_participant: false, tribe_id: null, username: 'kai'};
  state.applications = [
    {
      id: 5,
      inviter_id: 1,
      kind: 'invitation',
      max_fee: 40,
      payer: 'tribe',
      status: 'pending',
      tribe_id: 1,
      user_id: 99,
      username: 'kai',
    },
  ];
  await render(state, {canPlay: false, tribe: undefined});
  expect(container.textContent).toContain('United States invited you');
  expect(container.textContent).toContain(
    'Invited by maya · Fee now 40 TNB, paid from United States’ treasury. Accept or decline it on the Countries page.',
  );
  expect(container.textContent).not.toContain('Join a country');
  await act(async () => buttonWith('Answer the invitation').click());
  expect(go).toHaveBeenLastCalledWith('rosters');

  state.applications = [
    {...state.applications[0], inviter_id: null, kind: 'application', payer: 'personal', tribe_id: 2},
  ];
  await render(state, {canPlay: false, tribe: undefined});
  expect(container.textContent).toContain('You applied to India');
  expect(container.textContent).toContain('Fee now 20 TNB, paid from your wallet. The country’s leader answers it.');
  await act(async () => buttonWith('See your application').click());
  expect(go).toHaveBeenLastCalledWith('rosters');
});
