import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {checkTribesAttack} from 'api/tribes';
import {TribesBuilding, TribesPanelProps, TribesPlot, TribesState} from 'types/tribes';

import Capitals from '../Military/Capitals';
import {testState} from '../testState';

import {capitalRows, downText, isCapital, targetName} from './capital';
import CapitalCard from './CapitalCard';

jest.mock('api/tribes', () => ({checkTribesAttack: jest.fn()}));
jest.mock('../useTribes', () => ({errorMessage: () => 'The target is no longer available.'}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
let plot: TribesPlot;
const action = jest.fn();
const go = jest.fn();
const hall = (values: Partial<TribesBuilding> = {}): TribesBuilding => ({
  capacity: 0,
  health: 1000,
  id: 70,
  item: 'town_hall',
  level: 1,
  max_health: 1000,
  rate: 0,
  size: 3,
  status: 'ready',
  targetable: true,
  targeted: false,
  x: 4,
  y: 4,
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
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === name);
const click = async (element?: HTMLElement) => act(async () => element!.click());
// The card as a citizen of the first country sees the second country's capital
const visit = async (building = hall(), values: Partial<TribesPanelProps> = {}) =>
  act(async () =>
    root.render(<CapitalCard {...props()} {...values} hall={building} owner={state.tribes[1]} plot={plot} />),
  );

beforeEach(() => {
  state = testState();
  state.catalog.capital = {health: 1000, item: 'town_hall'};
  plot = {buildings: ['town_hall'], id: 3, price: 0, terrain: 'land', tribe_id: 2, x: 2, y: 0};
  state.plots.push(plot);
  state.units = [
    {
      armed: true,
      controller_id: 1,
      health: 80,
      id: 1,
      item: 'catapult',
      max_health: 80,
      plot_id: 1,
      quantity: 1,
      size: 3,
      tribe_id: 1,
      x: 1,
      y: 1,
    },
  ];
  state.tribes[0].capital = {building_id: 60, health: 640, max_health: 1000, plot_id: 1, targeted: true};
  state.tribes[1].capital = {building_id: 70, health: 1000, max_health: 1000, plot_id: 3, targeted: false};
  action.mockReset().mockResolvedValue(true);
  go.mockReset();
  jest
    .mocked(checkTribesAttack)
    .mockReset()
    .mockResolvedValue(undefined as never);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('names a town hall under attack as a capital, and only where the server says capitals have health', () => {
  expect(targetName('town_hall')).toBe('Capital');
  expect(targetName('lumber_camp')).toBe('Lumber camp');
  expect([downText('town_hall'), downText('farm')]).toEqual(['fallen', 'knocked out']);
  expect(isCapital(state.catalog, 'town_hall')).toBe(true);
  expect(isCapital({...state.catalog, capital: undefined}, 'town_hall')).toBe(false);
});

test('lets a rival leader plan an attack on a capital from its town hall', async () => {
  await visit();
  expect(container.querySelector('h2')).toHaveTextContent('India’s capital');
  expect(container.querySelector('[role="progressbar"]')).toHaveAttribute('aria-valuenow', '1000');
  expect(container).toHaveTextContent('1,000 / 1,000 health');
  expect(container).toHaveTextContent('scores for the attacker and against India, and it never comes back');
  await click(button('Plan attack'));
  expect(container.querySelector('[aria-label="Plan attack"] h3')).toHaveTextContent('Attack the capital');
  expect(container).toHaveTextContent('A capital is never repaired');
});

test('tells a rival citizen that only their leader attacks, and offers nothing once the capital has fallen', async () => {
  state.viewer!.id = 2;
  await visit();
  expect(button('Plan attack')).toBeUndefined();
  expect(container).toHaveTextContent('Only your leader, maya, launches attacks.');
  state.viewer!.id = 1;
  await visit(hall({health: 0, targetable: false}));
  expect(button('Plan attack')).toBeUndefined();
  expect(container).toHaveTextContent('0 / 1,000 health · Fallen');
  expect(container).toHaveTextContent('India’s capital has fallen. It cannot be attacked again.');
});

test('shows a country what its own capital has lost, with no repair and no attack', async () => {
  await act(async () =>
    root.render(
      <CapitalCard
        {...props()}
        hall={hall({health: 640, id: 60, targeted: true})}
        owner={state.tribes[0]}
        plot={state.plots[0]}
      />,
    ),
  );
  expect(container.querySelector('h2')).toHaveTextContent('Your capital');
  expect(container).toHaveTextContent('360 health lost so far.');
  expect(container).toHaveTextContent('a capital cannot be repaired');
  expect(container).toHaveTextContent('An attack is on its way to this capital.');
  expect(container.querySelectorAll('button')).toHaveLength(0);
});

test('shows nothing for a town hall that has no health, as in a tournament that ended before capitals had any', async () => {
  await visit(hall({health: undefined, max_health: undefined}));
  expect(container).toBeEmptyDOMElement();
});

test('lists every capital on Military, the country’s own first, with the weapons that reach each rival', async () => {
  expect(capitalRows(state, state.tribes[0]).map((row) => [row.country.name, row.own])).toEqual([
    ['United States', true],
    ['India', false],
  ]);
  await act(async () => root.render(<Capitals go={go} state={state} tribe={state.tribes[0]} />));
  const rows = Array.from(container.querySelectorAll('strong')).map((entry) => entry.parentElement!.textContent);
  expect(rows).toEqual([
    'Your capitalOnly the defenses on its plot protect it. An attack is on its way to it.',
    'India’s capital1 armed weapon of yours in range.',
  ]);
  await click(container.querySelector<HTMLElement>('button[aria-label="Open India’s capital"]')!);
  expect(go).toHaveBeenCalledWith('world?plot=3&target=70');

  // A fallen capital is out of the game as a target, and a tournament without capitals has no card
  state.tribes[1].capital = {building_id: 70, health: 0, max_health: 1000, plot_id: 3, targeted: false};
  await act(async () => root.render(<Capitals go={go} state={state} tribe={state.tribes[0]} />));
  expect(container).toHaveTextContent('Fallen. It cannot be attacked again.');
  state.tribes.forEach((country) => {
    country.capital = null;
  });
  await act(async () => root.render(<Capitals go={go} state={state} tribe={state.tribes[0]} />));
  expect(container).toBeEmptyDOMElement();
});
