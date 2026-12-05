import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {Tribe, TribesDeposit, TribesPlotDetail, TribesState} from 'types/tribes';

import {testState} from '../testState';

import Ground from './Ground';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const base = testState();
const state: TribesState = {
  ...base,
  catalog: {
    ...base.catalog,
    buildings: {
      ...base.catalog.buildings,
      lumber_camp: {resource: 'timber', size: 2},
      quarry: {resource: 'stone', size: 2},
    },
    land: {
      forest: {price: 30, resource: 'timber'},
      rock: {price: 30, resource: 'stone'},
      water: {price: 30, resource: 'fish'},
    },
  },
};

// The west half of the plot is forest and the east half rock
const terrainAt = (x: number) => (x < 8 ? 'forest' : 'rock');
const deposit = (x: number, y: number, extra: Partial<TribesDeposit> = {}): TribesDeposit => {
  const stone = terrainAt(x) === 'rock';
  return {
    buildings: 0,
    by_hand: false,
    capacity: 500,
    draw: 0,
    gatherers: [],
    regrowth: stone ? 0 : 7.26,
    remaining: 500,
    renewable: !stone,
    resource: stone ? 'stone' : 'timber',
    size: 4,
    x,
    y,
    ...extra,
  };
};
// Every deposit of the plot's ground. The stone gathered by hand is nearly spent, with two citizens still on it, and a
// quarry works another deposit of it.
const deposits = [0, 4, 8, 12].flatMap((y) =>
  [0, 4, 8, 12].map((x) => {
    if (x === 8 && y === 0) return deposit(x, y, {by_hand: true, draw: 20, gatherers: [1, 2], remaining: 96});
    if (x === 12 && y === 0) return deposit(x, y, {buildings: 1, draw: 30, remaining: 250});
    if (x === 0 && y === 0) return deposit(x, y, {by_hand: true});
    return deposit(x, y);
  }),
);
const plot = (extra: Partial<TribesPlotDetail> = {}): TribesPlotDetail => ({
  buildings: [],
  deposits,
  plot: state.plots[0],
  tile_size: 16,
  tiles: Array.from({length: 256}, (_, index) => ({
    terrain: terrainAt(index % 16),
    x: index % 16,
    y: Math.floor(index / 16),
  })),
  ...extra,
});

let container: HTMLDivElement;
let root: Root;
const onShow = jest.fn();

const card = (resource: string) =>
  Array.from(container.querySelectorAll('li')).find(
    (entry) => entry.querySelector('strong')?.textContent === resource,
  )!;
// Moves the pointer from one element to another, or in from outside the page or out of it where one is left out. React
// hears a move inside its own tree as the browser's `mouseout` and a move in from outside as `mouseover`.
const move = async (from: Element | null, to: Element | null) =>
  act(async () => {
    from?.dispatchEvent(new MouseEvent('mouseout', {bubbles: true, relatedTarget: to}));
    to?.dispatchEvent(new MouseEvent('mouseover', {bubbles: true, relatedTarget: from}));
  });
// A plot nobody holds has no owner, which null stands for here
const render = async (detail: TribesPlotDetail, owner: Tribe | null = state.tribes[0], viewed = state) =>
  act(async () => root.render(<Ground detail={detail} onShow={onShow} owner={owner ?? undefined} state={viewed} />));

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

test('tells a citizen what is left of each resource, how fast it grows back and who is taking it', async () => {
  await render(plot());
  expect(container).toHaveTextContent('In the ground');
  expect(container).toHaveTextContent('Point at a resource, or tap it, to find it on the map.');
  const stone = card('Stone');
  expect(stone).toHaveTextContent('128 tiles in 8 deposits');
  // 96 and 250 left in the two worked deposits, and six untouched ones of 500
  expect(stone).toHaveTextContent('3,346left of 4,00083%');
  expect(stone).toHaveTextContent('Does not grow back');
  expect(stone).toHaveTextContent('96 left to gather by hand');
  expect(stone).toHaveTextContent('2 gathering·1 quarry·50 an hour taken');
  // One part of the bar for each deposit, the one gathered by hand first
  const parts = stone.querySelectorAll('[data-part]');
  expect(parts).toHaveLength(8);
  expect((parts[0].firstElementChild as HTMLElement).style.width).toBe('19.2%');
  expect(stone.querySelector('[role="img"]')).toHaveAccessibleName(
    expect.stringContaining(
      '8 deposits. north side, east of the middle: 96 of 500, gathered by hand; north-east corner',
    ),
  );
  const timber = card('Timber');
  expect(timber).toHaveTextContent('4,000of 4,000100%');
  // Eight deposits that each grow back 7.26 an hour
  expect(timber).toHaveTextContent('Grows back 58 an hour');
  expect(timber).toHaveTextContent('No one gathering');
  expect(timber).not.toHaveTextContent('an hour taken');
});

test('leaves the hand-gathered line out for a resource with one deposit', async () => {
  const one = deposits.map((entry) => (entry.resource === 'stone' ? {...entry, resource: 'timber'} : entry));
  one[0] = deposit(0, 0, {by_hand: true, resource: 'stone'});
  const tiles = plot().tiles.map((tile) => ({...tile, terrain: tile.x < 4 && tile.y < 4 ? 'rock' : 'forest'}));
  await render(plot({deposits: one, tiles}));
  expect(card('Stone')).toHaveTextContent('16 tiles');
  expect(card('Stone')).not.toHaveTextContent('deposits');
  expect(card('Stone')).not.toHaveTextContent('by hand');
});

test('shows the map where a resource lies while the pointer or the focus is on it', async () => {
  await render(plot());
  const stone = card('Stone');
  await move(null, stone);
  // All eight deposits of stone
  expect(onShow.mock.lastCall![0]).toHaveLength(8);
  expect(onShow.mock.lastCall![0]).toContainEqual({d: 4, w: 4, x: 12, y: 12});
  // One part of the bar stands for one deposit
  const part = stone.querySelectorAll('[data-part]')[1];
  await move(stone, part);
  expect(onShow).toHaveBeenLastCalledWith([{d: 4, w: 4, x: 12, y: 0}]);
  // The line on gathering by hand points at the deposit a gather works
  const hand = Array.from(stone.querySelectorAll('p')).find((entry) => entry.textContent?.includes('by hand'))!;
  await move(part, hand);
  expect(onShow).toHaveBeenLastCalledWith([{d: 4, w: 4, x: 8, y: 0}]);
  await move(hand, null);
  expect(onShow).toHaveBeenLastCalledWith(null);
  await act(async () => card('Timber').focus());
  expect(onShow.mock.lastCall![0]).toHaveLength(8);
  expect(onShow.mock.lastCall![0]).toContainEqual({d: 4, w: 4, x: 0, y: 0});
  await act(async () => card('Timber').blur());
  expect(onShow).toHaveBeenLastCalledWith(null);
});

test('tells nobody else how much is left, only which resources the ground holds', async () => {
  // Another country's plot
  await render(plot({deposits: null, plot: {...state.plots[0], tribe_id: 2}}), state.tribes[1]);
  expect(container).toHaveTextContent('Only citizens of India are told how much is left.');
  expect(card('Stone')).toHaveTextContent('128 tiles');
  expect(container).not.toHaveTextContent('left of');
  expect(container.querySelector('[data-part]')).toBeNull();
  // Nothing on the map answers a card that has no deposits to show
  expect(card('Stone')).not.toHaveAttribute('tabindex');
  await move(null, card('Stone'));
  expect(onShow).not.toHaveBeenCalled();
  // A plot nobody holds, for a citizen and for someone watching
  await render(plot({deposits: null, plot: {...state.plots[0], tribe_id: null}}), null);
  expect(container).toHaveTextContent('How much is left is told once your country holds this plot.');
  await render(plot({deposits: null, plot: {...state.plots[0], tribe_id: null}}), null, {
    ...state,
    viewer: {...state.viewer!, tribe_id: null},
  });
  expect(container).toHaveTextContent('Only citizens of the country that holds a plot are told how much is left.');
});

test('speaks of the water on a sea plot, and shows nothing where the ground yields nothing', async () => {
  const sea = plot({deposits: null, plot: state.plots[1]});
  sea.tiles = sea.tiles.map((tile) => ({...tile, terrain: 'water'}));
  await render(sea, null);
  expect(container).toHaveTextContent('In the water');
  expect(card('Fish')).toHaveTextContent('256 tiles');
  const barren = plot({deposits: null});
  barren.tiles = barren.tiles.map((tile) => ({...tile, terrain: 'frozen'}));
  await render(barren);
  expect(container).toBeEmptyDOMElement();
});
