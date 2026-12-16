import {act, ComponentProps} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesBuilding, TribesPlotDetail} from 'types/tribes';

import {IsoViewportProps, MapPick} from '../IsoMap/IsoViewport';
import {testState} from '../testState';

import PlotMap from './index';

// What the plot map last handed its viewport, and how often it drew it
const mockViewport: {props: IsoViewportProps | null; renders: number} = {props: null, renders: 0};

// The stand-in viewport draws only the buttons of a pin, which the real one places beside what is pinned
jest.mock('../IsoMap/IsoViewport', () => ({
  __esModule: true,
  default: (props: IsoViewportProps) => {
    mockViewport.props = props;
    mockViewport.renders += 1;
    return props.pin?.content ?? null;
  },
}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const state = testState();
const detail: TribesPlotDetail = {
  buildings: [],
  plot: state.plots[0],
  tile_size: 16,
  tiles: Array.from({length: 256}, (_, index) => ({terrain: 'grass', x: index % 16, y: Math.floor(index / 16)})),
};
// A finished house on tiles 11 and 12 of both axes
const house: TribesBuilding = {
  capacity: 0,
  id: 5,
  item: 'house',
  level: 1,
  rate: 0,
  size: 2,
  status: 'ready',
  x: 10,
  y: 10,
};
const built: TribesPlotDetail = {...detail, buildings: [house]};

let container: HTMLDivElement;
let root: Root;
const onAnchor = jest.fn();
const onBuild = jest.fn();
const onCancel = jest.fn();

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text)!;
// The footprint the map draws where the item being placed would stand
const ghost = () => mockViewport.props!.marks.ghost;
// What the viewport reports for a point of the ground under a mouse, a finger or the keyboard cursor
const at = (x: number, y: number, input: MapPick['input'] = 'mouse', shift = false): MapPick => ({
  cell: {x: Math.floor(x), y: Math.floor(y)},
  input,
  objectId: null,
  point: {h: 0, x, y},
  shift,
  source: input === 'key' ? 'keyboard' : 'pointer',
});
const carry = async (pick: MapPick | null) => act(async () => mockViewport.props!.onCarry!(pick));
const hover = async (x: number, y: number, input: MapPick['input'] = 'mouse') =>
  act(async () => mockViewport.props!.onHover!(at(x, y, input)));
const choose = async (pick: MapPick) => act(async () => mockViewport.props!.onPick!(pick));
const render = async (item: string, props: Partial<ComponentProps<typeof PlotMap>> = {}) =>
  act(async () =>
    root.render(
      <PlotMap
        detail={detail}
        now={Date.parse(state.server_time)}
        onAnchor={onAnchor}
        onBuild={onBuild}
        onCancel={onCancel}
        placing={{item}}
        state={state}
        {...props}
      />,
    ),
  );

beforeEach(() => {
  jest.clearAllMocks();
  Object.assign(mockViewport, {props: null, renders: 0});
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

test('keeps the footprint under the mouse when another item is chosen after a small move', async () => {
  await render('catapult');
  await hover(5.2, 5.2);
  expect(ghost()).toMatchObject({size: 3, x: 4, y: 4});
  // A move across the middle of the tile leaves a three-tile footprint where it was
  await hover(5.7, 5.2);
  expect(ghost()).toMatchObject({size: 3, x: 4, y: 4});
  // A two-tile footprint centres on the tile corner nearest the mouse, which that move changed
  await render('house');
  expect(ghost()).toMatchObject({size: 2, x: 5, y: 4});
  // A move that stays in the same half of the tile draws nothing again
  const {renders} = mockViewport;
  await hover(5.9, 5.4);
  expect(mockViewport.renders).toBe(renders);
  expect(ghost()).toMatchObject({size: 2, x: 5, y: 4});
});

test('builds where a click or Enter lands if the footprint fits there, and keeps it in hand with Shift', async () => {
  await render('house', {detail: built});
  await choose(at(5.2, 5.2));
  expect(onBuild).toHaveBeenLastCalledWith({x: 4, y: 4}, false);
  await choose(at(8.5, 3.5, 'key', true));
  expect(onBuild).toHaveBeenLastCalledWith({x: 8, y: 3}, true);
  // Nothing is built over the house that stands there
  await choose(at(11, 11));
  expect(onBuild).toHaveBeenCalledTimes(2);
  // Nor while an order is on its way, which the bar over the map says
  await render('house', {busy: true, detail: built});
  await choose(at(5.2, 5.2));
  expect(onBuild).toHaveBeenCalledTimes(2);
  expect(container).toHaveTextContent('Sending the order…');
  // A click never moves a pin
  expect(onAnchor).not.toHaveBeenCalled();
});

test('says over the map what a click or a key does next, and why the footprint cannot stand where it is', async () => {
  await render('house', {detail: built});
  expect(container).toHaveTextContent('House · 2 × 2');
  expect(container).toHaveTextContent('Choose a spot on the plot.');
  await hover(5.2, 5.2);
  expect(ghost()).toMatchObject({valid: true, x: 4, y: 4});
  expect(container).toHaveTextContent('Click to build here. Hold Shift to place more.');
  // The footprint's colour says it fits, so the tooltip has nothing to add
  expect(mockViewport.props!.tooltip!({x: 5, y: 5})).toBeNull();
  await hover(8.5, 8.5, 'key');
  expect(container).toHaveTextContent('Enter builds here. Hold Shift to place more.');
  await hover(11, 11);
  expect(ghost()).toMatchObject({valid: false, x: 10, y: 10});
  expect(container).toHaveTextContent('Part of this footprint is already built on.');
  expect(mockViewport.props!.tooltip!({x: 11, y: 11})).not.toBeNull();
  // The bar's button puts what is being placed away
  await act(async () => (container.querySelector('[aria-label="Stop placing"]') as HTMLButtonElement).click());
  expect(onCancel).toHaveBeenCalledTimes(1);
});

test('pins the footprint for a finger, which a tap moves, a drag carries and the buttons beside it build or put away', async () => {
  await render('house', {anchor: {x: 7, y: 7}});
  expect(ghost()).toMatchObject({valid: true, x: 7, y: 7});
  expect(mockViewport.props!.pin).toMatchObject({label: 'Place the house', rect: {d: 2, w: 2, x: 7, y: 7}});
  expect(container).toHaveTextContent('Drag it into place, then tap Build.');
  // A tap moves the pin there rather than building, and a tap on the footprint itself leaves it be
  await choose(at(3.5, 3.5, 'touch'));
  expect(onAnchor).toHaveBeenLastCalledWith({x: 3, y: 3});
  await choose(at(8.2, 8.6, 'touch'));
  expect(onAnchor).toHaveBeenCalledTimes(1);
  expect(onBuild).not.toHaveBeenCalled();
  // A finger that takes hold of the footprint off its middle keeps that hold as it drags
  await carry(at(8.6, 8.6, 'touch'));
  expect(onAnchor).toHaveBeenCalledTimes(1);
  await carry(at(10.6, 8.6, 'touch'));
  expect(onAnchor).toHaveBeenLastCalledWith({x: 9, y: 7});
  // Lifting the finger lets go, so the next hold starts afresh
  await carry(null);
  await carry(at(7.2, 7.2, 'touch'));
  expect(onAnchor).toHaveBeenCalledTimes(2);
  // The buttons beside the pin
  await act(async () => button('Build').click());
  expect(onBuild).toHaveBeenCalledWith({x: 7, y: 7}, false);
  await act(async () => (container.querySelector('[aria-label="Cancel"]') as HTMLButtonElement).click());
  expect(onCancel).toHaveBeenCalledTimes(1);
});

test('offers no Build where the pinned footprint cannot stand, and puts the pin away while a mouse leads', async () => {
  await render('house', {anchor: {x: 10, y: 10}, detail: built});
  expect(ghost()).toMatchObject({valid: false, x: 10, y: 10});
  expect(button('Build')).toBeUndefined();
  expect(container).toHaveTextContent('Already built on');
  expect(container.querySelector('[aria-label="Cancel"]')).not.toBeNull();
  // The footprint follows a mouse that moves over the map, with nothing pinned
  await hover(2.2, 2.2);
  expect(ghost()).toMatchObject({valid: true, x: 1, y: 1});
  expect(mockViewport.props!.pin).toBeNull();
  // An order on its way holds the footprint where it will be built, without the buttons
  await render('house', {anchor: {x: 4, y: 4}, busy: true, detail: built});
  expect(ghost()).toMatchObject({x: 4, y: 4});
  expect(mockViewport.props!.pin).toBeNull();
});

test('asks the map for a compass', async () => {
  await render('house');
  expect(mockViewport.props!.compass).toBe(true);
});

test('places a stone wall on the single tile under the pointer, beside a wall that already stands', async () => {
  const wall: TribesBuilding = {...house, id: 6, item: 'stone_wall', size: 1, x: 4, y: 5};
  const walled = testState();
  walled.catalog.defense_sizes = {stone_wall: 1};
  await render('stone_wall', {detail: {...detail, buildings: [wall]}, state: walled});
  expect(container).toHaveTextContent('Stone wall · 1 tile');
  // The tile next to the wall is free, and the wall's own tile is not
  await hover(5.2, 5.2);
  expect(ghost()).toMatchObject({size: 1, valid: true, x: 5, y: 5});
  await hover(4.7, 5.7);
  expect(ghost()).toMatchObject({size: 1, valid: false, x: 4, y: 5});
  // A click builds on the one tile the pointer is over
  await choose(at(5.2, 5.2));
  expect(onBuild).toHaveBeenLastCalledWith({x: 5, y: 5}, false);
});

test('outlines on the map the resource the key to the ground points at, and leaves the key out where it is not wanted', async () => {
  const farmed = testState();
  farmed.catalog.land = {grass: {price: 30, resource: 'wheat'}};
  // The whole plot is grass, and holds one amount of wheat
  const supplies = [
    {
      buildings: 0,
      capacity: 4800,
      draw: 0,
      gatherers: [],
      regrowth: 96,
      remaining: 4800,
      renewable: true,
      resource: 'wheat',
    },
  ];
  const show = async (props: Partial<ComponentProps<typeof PlotMap>> = {}) =>
    act(async () =>
      root.render(
        <PlotMap detail={{...detail, supplies}} now={Date.parse(farmed.server_time)} state={farmed} {...props} />,
      ),
    );
  await show();
  expect(container).toHaveTextContent('In the ground');
  expect(mockViewport.props!.marks.shown).toBeUndefined();
  const wheat = container.querySelector('li')!;
  expect(wheat).toHaveTextContent('4,800 of 4,800');
  await act(async () => wheat.focus());
  expect(mockViewport.props!.marks.shown).toHaveLength(16);
  expect(mockViewport.props!.marks.shown).toContainEqual({d: 4, w: 4, x: 12, y: 8});
  await act(async () => wheat.blur());
  expect(mockViewport.props!.marks.shown).toBeUndefined();
  // Nothing of one plot's ground stays outlined on the next
  await act(async () => wheat.focus());
  await show({detail: {...detail, plot: farmed.plots[1], supplies}});
  expect(mockViewport.props!.marks.shown).toBeUndefined();
  // Nor once the key is put away, as while a building on the plot is open
  await act(async () => container.querySelector('li')!.focus());
  expect(mockViewport.props!.marks.shown).toHaveLength(16);
  await show({detail: {...detail, plot: farmed.plots[1], supplies}, ground: false});
  expect(container).not.toHaveTextContent('In the ground');
  expect(mockViewport.props!.marks.shown).toBeUndefined();
});

describe('several spots for the same thing', () => {
  const onBuildPlan = jest.fn();
  const onPlan = jest.fn();
  const draw = async (from: [number, number], to: [number, number], done = true) =>
    act(async () => mockViewport.props!.onDraw!({from: {x: from[0], y: from[1]}, to: {x: to[0], y: to[1]}}, done));
  const show = async (plan: {x: number; y: number}[] | null, most = 100, shown = detail) =>
    render('house', {detail: shown, onBuildPlan, onPlan, placing: {item: 'house', several: {most, plan}}});

  test('start with the switch, which also goes back to one at a time', async () => {
    await show(null);
    expect(mockViewport.props!.drawing).toBe(false);
    await act(async () => button('Several').click());
    expect(onPlan).toHaveBeenLastCalledWith([]);
    await show([]);
    expect(button('Several')).toHaveAttribute('aria-pressed', 'true');
    expect(mockViewport.props!.drawing).toBe(true);
    await act(async () => button('Several').click());
    expect(onPlan).toHaveBeenLastCalledWith(null);
  });

  test('are added by a click and taken away by another, and build nothing yet', async () => {
    await show([{x: 0, y: 0}]);
    await choose(at(5, 5));
    expect(onPlan).toHaveBeenLastCalledWith([
      {x: 0, y: 0},
      {x: 4, y: 4},
    ]);
    await choose(at(1.5, 1.5));
    expect(onPlan).toHaveBeenLastCalledWith([]);
    expect(onBuild).not.toHaveBeenCalled();
    // Shift and Enter build them all
    await choose(at(1.5, 1.5, 'key', true));
    expect(onBuildPlan).toHaveBeenCalledTimes(1);
  });

  test('are drawn out by a drag, which shows what fits and what does not before it ends', async () => {
    await show([], 100, built);
    await draw([5, 11], [13, 11], false);
    const ghosts = mockViewport.props!.marks.ghosts!;
    expect(ghosts.filter((entry) => entry.valid).map((entry) => entry.x)).toEqual([4, 6, 8, 12]);
    expect(ghosts.filter((entry) => !entry.valid).map((entry) => entry.x)).toEqual([10]);
    expect(onPlan).not.toHaveBeenCalled();
    await draw([5, 11], [13, 11]);
    expect(onPlan).toHaveBeenCalledTimes(1);
    expect(onPlan.mock.calls[0][0]).toHaveLength(4);
    // A drag a second finger gives up adds nothing
    await draw([5, 3], [13, 3], false);
    await act(async () => mockViewport.props!.onDraw!(null, false));
    expect(onPlan).toHaveBeenCalledTimes(1);
  });

  test('stop at the most that can be built', async () => {
    await show([{x: 0, y: 0}], 2);
    await draw([5, 5], [13, 5]);
    expect(onPlan.mock.calls[0][0]).toHaveLength(2);
    await show([{x: 0, y: 0}], 1);
    await hover(8, 8);
    // Nothing follows the pointer, as no more can be chosen
    expect(ghost()).toBeFalsy();
    expect(container).toHaveTextContent('No more can be built at once.');
  });
});

describe('several things on the plot', () => {
  const onGroup = jest.fn();
  const onSelect = jest.fn();
  const wall: TribesBuilding = {...house, id: 6, item: 'stone_wall', size: 1, x: 4, y: 5};
  const town: TribesPlotDetail = {...detail, buildings: [house, wall]};
  const show = async (group: number[] | null, groupMost = 100) =>
    render('house', {detail: town, group, groupMost, onGroup, onSelect, placing: null});

  test('are added and taken away one by one once several are selected, and bare ground changes nothing', async () => {
    await show([5]);
    await choose(at(4.5, 5.5));
    expect(onGroup).toHaveBeenLastCalledWith([5, 6]);
    await choose(at(11, 11));
    expect(onGroup).toHaveBeenLastCalledWith([]);
    await choose(at(1, 1));
    expect(onGroup).toHaveBeenCalledTimes(2);
    expect(onSelect).not.toHaveBeenCalled();
    // As many as one order can name
    await show([5], 1);
    await choose(at(4.5, 5.5));
    expect(onGroup).toHaveBeenLastCalledWith([5]);
  });

  test('are taken in by a box, and selected one at a time without Shift', async () => {
    await show(null);
    await choose(at(4.5, 5.5));
    expect(onSelect).toHaveBeenLastCalledWith({id: 6, kind: 'entity'});
    await choose(at(4.5, 5.5, 'mouse', true));
    expect(onGroup).toHaveBeenLastCalledWith([6]);
    await act(async () => mockViewport.props!.onDraw!({from: {x: 2, y: 2}, to: {x: 11.5, y: 11.5}}, true));
    expect(onGroup.mock.calls[1][0].sort()).toEqual([5, 6]);
    await show([5, 6]);
    expect(mockViewport.props!.marks.group).toHaveLength(2);
  });
});
