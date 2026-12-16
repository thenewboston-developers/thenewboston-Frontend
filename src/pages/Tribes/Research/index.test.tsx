import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesState} from 'types/tribes';

import {testState} from '../testState';
import {buildProblem} from '../World/Build';

import Research from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const action = jest.fn();
const button = (name: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent === name)!;
const render = () =>
  act(async () =>
    root.render(
      <Research
        act={action}
        busy={false}
        canPlay
        now={Date.parse(state.server_time)}
        state={state}
        tribe={state.tribes[0]}
      />,
    ),
  );

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  action.mockReset().mockResolvedValue(true);
  state = testState();
  state.catalog.recipes.bronze = {inputs: {copper: 3, tin: 1}, seconds: 300, facility: 'furnace', research_level: 1};
  state.catalog.recipes.wheel = {
    inputs: {lumber: 4, iron_ingot: 1},
    seconds: 300,
    facility: 'workshop',
    research_level: 1,
  };
  state.catalog.recipes.catapult.research_level = 1;
  state.catalog.balance = {research_seconds: [7200, 7200, 14400, 21600, 28800, 43200]};
  state.tribes[0].inventory = {copper: 30, tin: 10, lumber: 40, stone_block: 40};
  state.tribes[0].known_recipes = ['house', 'bread', 'lumber'];
  state.tribes[0].research = {
    school: {id: 14, plot_id: 1, level: 1, status: 'ready'},
    job: null,
    available: ['bronze'],
    requirements: {
      bronze: {level: 1, ingredients_known: true, missing_prerequisites: []},
      wheel: {level: 1, ingredients_known: false, missing_prerequisites: ['iron_ingot']},
    },
    next_upgrade: {level: 2, inputs: {lumber: 40, stone_block: 40}, seconds: 3600},
  };
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

test('shows recipe prerequisites and tournament pace, then queues a prototype for the country', async () => {
  await render();
  expect(container).toHaveTextContent('First research: Iron ingot');
  expect(container).toHaveTextContent('Research at School 1 · 2h');
  expect(button('Research Wheel')).toBeDisabled();
  expect(button('Research Bronze')).toBeEnabled();
  await act(async () => button('Research Bronze').click());
  expect(action).toHaveBeenCalledWith('queue_job', {item: 'bronze', kind: 'research', source: 'tribe'});
});

test('country research in progress prevents a second research and school upgrade', async () => {
  state.tribes[0].research!.job = {
    id: 9,
    user_id: 2,
    tribe_id: 1,
    kind: 'research',
    item: 'wheel',
    quantity: 1,
    completed: 0,
    plot_id: 1,
    start_at: state.server_time,
    end_at: '2026-12-10T14:00:00Z',
    status: 'working',
    source: 'tribe',
    destination: null,
  };
  await render();
  expect(container).toHaveTextContent('Researching Wheel');
  expect(button('Research Bronze')).toBeDisabled();
  expect(button('Upgrade to School 2')).toBeDisabled();
  expect(button('Cancel research')).toBeUndefined();
});

test('upgrade uses the school site and authoritative costs, including university progression', async () => {
  state.tribes[0].research!.school!.level = 3;
  state.tribes[0].research!.next_upgrade = {
    level: 4,
    inputs: {brick: 100, stone_block: 40, iron_ingot: 20},
    seconds: 3600,
  };
  await render();
  expect(button('Upgrade to University 1')).toBeDisabled();
  state.tribes[0].inventory = {brick: 100, stone_block: 40, iron_ingot: 20};
  await render();
  await act(async () => button('Upgrade to University 1').click());
  expect(action).toHaveBeenCalledWith('queue_job', {building_id: 14, kind: 'upgrade', plot_id: 1, source: 'tribe'});
});

test('known recipe displays success and build is blocked until researched', async () => {
  expect(buildProblem({item: 'catapult', now: Date.parse(state.server_time), source: 'tribe', state})).toEqual({
    kind: 'research',
    text: 'Research at School 1.',
  });
  state.tribes[0].known_recipes!.push('bronze', 'catapult');
  await render();
  expect(button('Research Bronze')).toBeUndefined();
  expect(container).toHaveTextContent('Known by your country');
  expect(buildProblem({item: 'catapult', now: Date.parse(state.server_time), source: 'tribe', state})?.kind).toBe(
    'facility',
  );
});

test('a country without a school sees how to begin and cannot research', async () => {
  state.tribes[0].research!.school = null;
  state.tribes[0].research!.available = [];
  state.tribes[0].research!.next_upgrade = null;
  await render();
  expect(container).toHaveTextContent('Build a school');
  expect(button('Research Bronze')).toBeDisabled();
});

test('research cannot fit beyond the tournament end and unfinished schools cannot queue it', async () => {
  state.tournament.ends_at = '2026-12-10T13:00:00Z';
  await render();
  expect(button('Research Bronze')).toBeDisabled();
  expect(container).toHaveTextContent('This research does not fit in your work queue before the tournament ends.');
  state.tournament.ends_at = '2026-12-17T00:00:00Z';
  state.tribes[0].research!.school!.status = 'constructing';
  await render();
  expect(button('Research Bronze')).toBeDisabled();
});
