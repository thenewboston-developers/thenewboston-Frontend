import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {checkTribesAttack} from 'api/tribes';
import {
  TribesAttackForecast,
  TribesBuilding,
  TribesPanelProps,
  TribesPlot,
  TribesState,
  TribesUnit,
} from 'types/tribes';

import {testState} from '../testState';

import Attack, {weaponsInRange} from './Attack';
import Flights from './Flights';
import Recovery from './Recovery';

jest.mock('api/tribes', () => ({checkTribesAttack: jest.fn()}));
jest.mock('../useTribes', () => ({errorMessage: () => 'The target is no longer available.'}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
let plot: TribesPlot;
const action = jest.fn();
const go = jest.fn();
const target: TribesBuilding = {
  capacity: 100,
  health: 150,
  id: 91,
  item: 'farm',
  level: 3,
  max_health: 150,
  rate: 30,
  size: 2,
  status: 'ready',
  targetable: true,
  x: 0,
  y: 0,
};
const forecast: TribesAttackForecast = {
  ammunition: {iron_ingot: 15, leather: 5, lumber: 30},
  defenses: [
    {damage: 30, health: 30, id: 90, item: 'barricade', remaining: 0},
    {damage: 100, health: 100, id: 89, item: 'stone_wall', remaining: 0},
  ],
  distance: 2,
  landed: 150,
  lands_at: '2026-12-10T16:00:00Z',
  score: 150,
  sent: 280,
  stopped: 130,
  target_health: 150,
  target_id: 91,
  target_item: 'farm',
  target_plot_id: 3,
  target_remaining: 0,
  target_tribe_id: 2,
  wasted: 0,
};
const weapon = (id: number, values: Partial<TribesUnit> = {}): TribesUnit => ({
  armed: true,
  controller_id: 1,
  health: 80,
  id,
  item: 'catapult',
  max_health: 80,
  plot_id: 1,
  quantity: 1,
  size: 3,
  tribe_id: 1,
  valid_target_ids: [],
  x: 1,
  y: 1,
  ...values,
});
const props = (): TribesPanelProps => ({
  act: action,
  busy: false,
  canPlay: true,
  go,
  now: Date.parse(state.server_time),
  state,
  tribe: state.tribes[0],
});
const button = (name: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === name)!;
const click = async (element: HTMLElement) => act(async () => element.click());
const render = async (values: Partial<TribesPanelProps> = {}) =>
  act(async () => root.render(<Attack {...props()} {...values} plot={plot} target={target} />));

beforeEach(() => {
  state = testState();
  plot = {buildings: [], id: 3, price: 0, terrain: 'land', tribe_id: 2, x: 2, y: 0};
  state.plots.push(plot);
  state.units = [weapon(1), weapon(2, {health: 50, recovery_job_id: 11})];
  action.mockReset().mockResolvedValue(true);
  go.mockReset();
  jest.mocked(checkTribesAttack).mockReset().mockResolvedValue(forecast);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('checks the exact target plot, ammunition and health when offering weapons, including damaged armed weapons being repaired', () => {
  state.units.push(
    weapon(3, {armed: false}),
    weapon(4, {health: 0}),
    weapon(5, {listing_id: 4}),
    weapon(6, {tribe_id: 2}),
    weapon(7, {plot_id: 999}),
  );
  expect(weaponsInRange(state, plot).map((unit) => unit.id)).toEqual([1, 2]);
  expect(weaponsInRange(state, {...plot, x: 3})).toEqual([]);
});

test('requires a server forecast before launching and sends only the selected weapons and entity target', async () => {
  await render();
  await click(button('Plan attack'));
  expect(button('Launch attack')).toBeDisabled();
  await click(container.querySelector<HTMLInputElement>('input[type="checkbox"]')!);
  expect(checkTribesAttack).toHaveBeenLastCalledWith(1, 91, [1], expect.any(AbortSignal));
  expect(container.querySelector('[aria-label="Attack forecast"]')).toHaveTextContent(
    'Sent280Stopped by defenses130Lands on target150Wasted0Attacker score150',
  );
  expect(container).toHaveTextContent('30 lumber');
  await click(button('Launch attack'));
  expect(action).toHaveBeenCalledWith('launch_attack', {target_id: 91, unit_ids: [1]});
  expect(button('Plan attack')).toBeDefined();
});

test('discards an old forecast when weapon selection changes and refuses launch on a failed check', async () => {
  let first!: (value: TribesAttackForecast) => void;
  let second!: (value: TribesAttackForecast) => void;
  jest
    .mocked(checkTribesAttack)
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          first = resolve;
        }),
    )
    .mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          second = resolve;
        }),
    );
  await render();
  await click(button('Plan attack'));
  const inputs = container.querySelectorAll<HTMLInputElement>('input[type="checkbox"]');
  await click(inputs[0]);
  await click(inputs[1]);
  await act(async () => first(forecast));
  expect(button('Launch attack')).toBeDisabled();
  await act(async () => second({...forecast, sent: 160}));
  expect(button('Launch attack')).toBeEnabled();
  jest.mocked(checkTribesAttack).mockRejectedValue(new Error('refused'));
  state = {...state, server_time: '2026-12-10T12:00:15Z'};
  await render();
  expect(button('Launch attack')).toBeDisabled();
  expect(container).toHaveTextContent('The target is no longer available.');
});

test('offers launch only to the leader and only for a rival targetable entity', async () => {
  state.viewer!.id = 2;
  await render();
  expect(button('Plan attack')).toBeUndefined();
  state.viewer!.id = 1;
  await render({canPlay: false});
  expect(button('Plan attack')).toBeUndefined();
  await act(async () =>
    root.render(<Attack {...props()} plot={plot} target={{...target, health: 0, targetable: false}} />),
  );
  expect(button('Plan attack')).toBeUndefined();
});

test('shows the current incoming forecast to citizens and opens the pinned target', async () => {
  state.attacks = [
    {
      attacker_id: 2,
      forecast: {...forecast, target_tribe_id: 1},
      id: 12,
      lands_at: forecast.lands_at,
      launched_at: state.server_time,
      result: null,
      sent: 280,
      status: 'in_flight',
      target_id: 91,
      target_item: 'farm',
      target_plot_id: 1,
      target_tribe_id: 1,
      weapons: [{damage: 280, id: 22, item: 'trebuchet', plot_id: 3}],
    },
  ];
  await act(async () => root.render(<Flights {...props()} />));
  expect(container.querySelector('[aria-label="Incoming attack #12"]')).toHaveTextContent('India → United States');
  expect(container).toHaveTextContent('4h 0m');
  expect(container).toHaveTextContent('Build or repair defenses for 150 more health');
  await click(button('Open target plot'));
  expect(go).toHaveBeenCalledWith('world?plot=1&target=91');
  state.attacks[0].forecast = {...forecast, stopped: 280, landed: 0, score: 0, target_remaining: 150};
  await act(async () => root.render(<Flights {...props()} />));
  expect(container.querySelector('[aria-label="Attack forecast"]')).toHaveTextContent(
    'Stopped by defenses280Lands on target0',
  );
});

test('queues recovery with the server quote and keeps queued work visible when quotes are hidden', async () => {
  const entity = {...target, health: 75, repair: {inputs: {timber: 2}, seconds: 900}};
  await act(async () => root.render(<Recovery {...props()} entity={entity} plotId={1} />));
  await click(button('Queue repair'));
  expect(action).toHaveBeenCalledWith('queue_job', {building_id: 91, kind: 'repair', plot_id: 1, source: 'tribe'});
  await act(async () =>
    root.render(<Recovery {...props()} entity={{...entity, recovery_job_id: 7, repair: null}} plotId={1} />),
  );
  expect(container).toHaveTextContent('Recovery work is queued or under way');
  expect(button('Queue repair')).toBeUndefined();
});
