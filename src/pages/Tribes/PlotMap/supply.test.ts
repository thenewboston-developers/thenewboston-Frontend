import {TribesPlotDetail, TribesSupply} from 'types/tribes';

import {testState} from '../testState';

import {
  amount,
  buildingsText,
  emptyIn,
  fullness,
  groundRects,
  groundRows,
  harvesterOf,
  hourly,
  percent,
  supplyLevel,
} from './supply';

const state = testState();
const catalog = {
  ...state.catalog,
  buildings: {
    ...state.catalog.buildings,
    lumber_camp: {resource: 'timber', size: 2},
    quarry: {resource: 'stone', size: 2},
  },
  land: {
    forest: {price: 30, resource: 'timber'},
    grass: {price: 30, resource: 'wheat'},
    rock: {price: 30, resource: 'stone'},
  },
};

// The ground of a plot whose west half is forest, with rock in the north-east and grass in the south-east
const terrainAt = (x: number, y: number) => {
  if (x < 8) return 'forest';
  return y < 8 ? 'rock' : 'grass';
};
const supply = (resource: string, extra: Partial<TribesSupply> = {}): TribesSupply => ({
  buildings: 0,
  capacity: 4000,
  draw: 0,
  gatherers: [],
  regrowth: resource === 'stone' ? 0 : 48,
  remaining: 4000,
  renewable: resource !== 'stone',
  resource,
  ...extra,
});
const plot = (supplies?: TribesSupply[] | null): TribesPlotDetail => ({
  buildings: [],
  plot: state.plots[0],
  supplies,
  tile_size: 16,
  tiles: Array.from({length: 256}, (_, index) => {
    const x = index % 16;
    const y = Math.floor(index / 16);
    return {terrain: terrainAt(x, y), x, y};
  }),
});

test('counts the tiles of each resource for every plot, the one with the most first', () => {
  const rows = groundRows(plot(null), catalog);
  expect(rows.map((row) => [row.resource, row.tiles, row.terrain])).toEqual([
    ['timber', 128, 'forest'],
    ['stone', 64, 'rock'],
    ['wheat', 64, 'grass'],
  ]);
  // Without the plot's supplies nobody is told how much is left
  expect(rows.every((row) => row.supply === null)).toBe(true);
  // Ground that yields nothing has no row
  const bare = plot(null);
  bare.tiles = bare.tiles.map((tile) => ({...tile, terrain: 'frozen'}));
  expect(groundRows(bare, catalog)).toEqual([]);
});

test('gives each resource the one supply the plot holds of it', () => {
  const stone = supply('stone', {buildings: 1, draw: 50, gatherers: [2, 1], remaining: 2500});
  const rows = groundRows(plot([supply('timber', {capacity: 8000, remaining: 8000}), stone]), catalog);
  expect(rows.find((row) => row.resource === 'stone')!.supply).toBe(stone);
  expect(rows.find((row) => row.resource === 'timber')!.supply).toMatchObject({capacity: 8000, renewable: true});
  // The plot holds wheat, and the server said nothing of it
  expect(rows.find((row) => row.resource === 'wheat')!.supply).toBeNull();
  // A supply of something the plot's ground does not show has no row
  expect(groundRows(plot([supply('oil')]), catalog).map((row) => row.resource)).toEqual(['timber', 'stone', 'wheat']);
});

test('outlines the tiles that hold a resource, a whole patch at a time where the patch is all one ground', () => {
  const told = plot();
  expect(groundRects(told, catalog, 'stone')).toEqual([
    {d: 4, w: 4, x: 8, y: 0},
    {d: 4, w: 4, x: 12, y: 0},
    {d: 4, w: 4, x: 8, y: 4},
    {d: 4, w: 4, x: 12, y: 4},
  ]);
  expect(groundRects(told, catalog, 'timber')).toHaveLength(8);
  expect(groundRects(told, catalog, 'oil')).toEqual([]);
  // A patch of mixed ground is outlined tile by tile
  told.tiles = told.tiles.map((tile) => (tile.x === 8 && tile.y === 0 ? {...tile, terrain: 'grass'} : tile));
  const stone = groundRects(told, catalog, 'stone');
  expect(stone).toHaveLength(3 + 15);
  expect(stone).toContainEqual({d: 1, w: 1, x: 9, y: 0});
  expect(stone).not.toContainEqual({d: 1, w: 1, x: 8, y: 0});
  expect(groundRects(told, catalog, 'wheat')).toContainEqual({d: 1, w: 1, x: 8, y: 0});
});

test('says how full the ground is and when it runs low', () => {
  expect(fullness({capacity: 200, remaining: 50})).toBe(0.25);
  expect(fullness({capacity: 200, remaining: 300})).toBe(1);
  expect(fullness({capacity: 0, remaining: 0})).toBe(0);
  expect(supplyLevel({capacity: 200, remaining: 200})).toBe('fine');
  expect(supplyLevel({capacity: 200, remaining: 29})).toBe('low');
  expect(supplyLevel({capacity: 200, remaining: 0.4})).toBe('empty');
  expect(percent({capacity: 4000, remaining: 3346})).toBe('83%');
  expect(percent({capacity: 4000, remaining: 4000})).toBe('100%');
  // Never "0%" while something is left
  expect(percent({capacity: 4000, remaining: 12})).toBe('under 1%');
  expect(percent({capacity: 4000, remaining: 0.2})).toBe('0%');
});

test('forecasts when the ground is empty only while more is taken than grows back', () => {
  expect(emptyIn({draw: 20, regrowth: 0, remaining: 100})).toBe(5 * 3600);
  expect(emptyIn({draw: 20, regrowth: 10, remaining: 100})).toBe(10 * 3600);
  expect(emptyIn({draw: 10, regrowth: 10, remaining: 100})).toBeNull();
  expect(emptyIn({draw: 0, regrowth: 0, remaining: 100})).toBeNull();
  // Empty ground has nothing left to forecast
  expect(emptyIn({draw: 20, regrowth: 0, remaining: 0.2})).toBeNull();
});

test('writes amounts in whole units and slow rates with a decimal', () => {
  expect(amount(2213.9)).toBe('2,213');
  expect(amount(96)).toBe('96');
  expect(amount(0.99)).toBe('0');
  expect(hourly(7.26)).toBe('7.3');
  expect(hourly(20)).toBe('20');
  expect(hourly(145.6)).toBe('146');
  expect(hourly(0)).toBe('0');
});

test('names the building that draws a resource from the ground', () => {
  expect(harvesterOf(catalog, 'stone')).toBe('quarry');
  expect(harvesterOf(catalog, 'oil')).toBeUndefined();
  expect(buildingsText(catalog, 'stone', 1)).toBe('1 quarry');
  expect(buildingsText(catalog, 'stone', 2)).toBe('2 quarries');
  expect(buildingsText(catalog, 'timber', 3)).toBe('3 lumber camps');
  expect(buildingsText(catalog, 'oil', 2)).toBe('2 buildings');
});
