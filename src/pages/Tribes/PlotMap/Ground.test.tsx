import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {Tribe, TribesPlotDetail, TribesState, TribesSupply} from 'types/tribes';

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
const supply = (resource: string, extra: Partial<TribesSupply> = {}): TribesSupply => ({
  buildings: 0,
  capacity: 4000,
  draw: 0,
  gatherers: [],
  regrowth: resource === 'stone' ? 0 : 58.08,
  remaining: 4000,
  renewable: resource !== 'stone',
  resource,
  ...extra,
});
// What the plot holds: one amount of each resource. Two citizens gather the stone and a quarry works it.
const supplies = [supply('timber'), supply('stone', {buildings: 1, draw: 50, gatherers: [1, 2], remaining: 3346.4})];
const plot = (extra: Partial<TribesPlotDetail> = {}): TribesPlotDetail => ({
  buildings: [],
  plot: state.plots[0],
  supplies,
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

test('tells a citizen what is left of each resource, whether it grows back and who is taking it', async () => {
  await render(plot());
  expect(container).toHaveTextContent('In the ground');
  expect(container).toHaveTextContent('Point at a resource, or tap it, to find it on the map.');
  const stone = card('Stone');
  // One amount for the whole plot, however many patches of rock it lies in
  expect(stone).toHaveTextContent('Stone3,346 of 4,000Fixed amount128 tiles');
  expect(stone).not.toHaveTextContent('deposit');
  expect(stone).toHaveTextContent('Fixed amount');
  expect(stone).toHaveTextContent('2 gathering·1 quarry·50 an hour taken');
  // One bar, filled as far as the ground is full
  const bars = stone.querySelectorAll('[role="img"]');
  expect(bars).toHaveLength(1);
  expect(bars[0]).toHaveAccessibleName('3,346 of 4,000 left, 83%');
  expect((bars[0].firstElementChild as HTMLElement).style.width).toBe('83.66%');
  const timber = card('Timber');
  expect(timber).toHaveTextContent('4,000 of 4,000');
  expect(timber).toHaveTextContent('Grows back 58 an hour128 tiles');
  // A resource nobody works says nothing about who takes it
  expect(timber).not.toHaveTextContent('gathering');
  expect(timber).not.toHaveTextContent('an hour taken');
  expect(timber).not.toHaveTextContent('Fixed amount');
});

test('says when a fixed amount is used up', async () => {
  await render(plot({supplies: [supply('timber', {remaining: 0}), supply('stone', {remaining: 0.3})]}));
  expect(card('Stone')).toHaveTextContent('0 of 4,000');
  expect(card('Stone')).toHaveTextContent('Fixed amount, used up');
  // What grows back is never used up for good
  expect(card('Timber')).toHaveTextContent('0 of 4,000');
  expect(card('Timber')).toHaveTextContent('Grows back 58 an hour');
});

test('shows the map where a resource lies while the pointer or the focus is on it', async () => {
  await render(plot());
  const stone = card('Stone');
  await move(null, stone);
  // All eight patches of rock
  expect(onShow.mock.lastCall![0]).toHaveLength(8);
  expect(onShow.mock.lastCall![0]).toContainEqual({d: 4, w: 4, x: 12, y: 12});
  // The bar is part of the card, so the whole resource stays outlined over it
  const calls = onShow.mock.calls.length;
  await move(stone, stone.querySelector('[role="img"]'));
  expect(onShow).toHaveBeenCalledTimes(calls);
  await move(stone, null);
  expect(onShow).toHaveBeenLastCalledWith(null);
  await act(async () => card('Timber').focus());
  expect(onShow.mock.lastCall![0]).toHaveLength(8);
  expect(onShow.mock.lastCall![0]).toContainEqual({d: 4, w: 4, x: 0, y: 0});
  await act(async () => card('Timber').blur());
  expect(onShow).toHaveBeenLastCalledWith(null);
});

test('tells nobody else how much is left, only which resources the ground holds', async () => {
  // Another country's plot
  await render(plot({plot: {...state.plots[0], tribe_id: 2}, supplies: null}), state.tribes[1]);
  expect(container).toHaveTextContent('Only citizens of India are told how much is left.');
  expect(card('Stone').textContent).toBe('Stone128 tiles');
  expect(container).not.toHaveTextContent('of 4,000');
  expect(container.querySelector('[role="img"]')).toBeNull();
  expect(container).not.toHaveTextContent('Fixed amount');
  // The ground is drawn on the map for everyone, so pointing at a resource still finds its tiles
  expect(card('Stone')).not.toHaveAttribute('tabindex');
  await move(null, card('Stone'));
  expect(onShow.mock.lastCall![0]).toHaveLength(8);
  await move(card('Stone'), null);
  expect(onShow).toHaveBeenLastCalledWith(null);
  // A plot nobody holds, for a citizen and for someone watching
  await render(plot({plot: {...state.plots[0], tribe_id: null}, supplies: null}), null);
  expect(container).toHaveTextContent('How much is left is told once your country holds this plot.');
  await render(plot({plot: {...state.plots[0], tribe_id: null}, supplies: null}), null, {
    ...state,
    viewer: {...state.viewer!, tribe_id: null},
  });
  expect(container).toHaveTextContent('Only citizens of the country that holds a plot are told how much is left.');
});

test('speaks of the water on a sea plot, and shows nothing where the ground yields nothing', async () => {
  const sea = plot({plot: state.plots[1], supplies: null});
  sea.tiles = sea.tiles.map((tile) => ({...tile, terrain: 'water'}));
  await render(sea, null);
  expect(container).toHaveTextContent('In the water');
  expect(card('Fish')).toHaveTextContent('256 tiles');
  const barren = plot({supplies: null});
  barren.tiles = barren.tiles.map((tile) => ({...tile, terrain: 'frozen'}));
  await render(barren);
  expect(container).toBeEmptyDOMElement();
});
