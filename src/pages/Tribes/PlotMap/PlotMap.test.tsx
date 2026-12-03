import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesPlotDetail} from 'types/tribes';

import {IsoViewportProps, MapPick} from '../IsoMap/IsoViewport';
import {testState} from '../testState';

import PlotMap from './index';

// What the plot map last handed its viewport, and how often it drew it
const mockViewport: {props: IsoViewportProps | null; renders: number} = {props: null, renders: 0};

jest.mock('../IsoMap/IsoViewport', () => ({
  __esModule: true,
  default: (props: IsoViewportProps) => {
    mockViewport.props = props;
    mockViewport.renders += 1;
    return null;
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

let container: HTMLDivElement;
let root: Root;

// The footprint the map draws where the item being placed would stand
const ghost = () => mockViewport.props!.marks.ghost;
// The mouse over a point of the ground, as the viewport reports it
const hover = async (x: number, y: number) => {
  const pick: MapPick = {
    cell: {x: Math.floor(x), y: Math.floor(y)},
    objectId: null,
    point: {h: 0, x, y},
    source: 'pointer',
  };
  await act(async () => mockViewport.props!.onHover!(pick));
};
const render = async (item: string) =>
  act(async () =>
    root.render(<PlotMap detail={detail} now={Date.parse(state.server_time)} placing={{item}} state={state} />),
  );

beforeEach(() => {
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

test('asks the map to name the plot’s sides by compass direction', async () => {
  await render('house');
  expect(mockViewport.props!.compass).toBe(true);
});
