import {TribesDeposit, TribesPlotDetail} from 'types/tribes';

import {testState} from '../testState';

import {
  amount,
  buildingsText,
  depositAt,
  depositPlace,
  depositRects,
  emptyIn,
  fullness,
  groundRows,
  harvesterOf,
  hourly,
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
const deposit = (x: number, y: number, extra: Partial<TribesDeposit> = {}): TribesDeposit => {
  const {resource} = catalog.land[terrainAt(x, y) as keyof typeof catalog.land];
  return {
    buildings: 0,
    by_hand: false,
    capacity: 1000,
    draw: 0,
    gatherers: [],
    regrowth: resource === 'stone' ? 0 : 12,
    remaining: 1000,
    renewable: resource !== 'stone',
    resource,
    size: 4,
    x,
    y,
    ...extra,
  };
};
const plot = (deposits?: TribesDeposit[] | null): TribesPlotDetail => ({
  buildings: [],
  deposits,
  plot: state.plots[0],
  tile_size: 16,
  tiles: Array.from({length: 256}, (_, index) => {
    const x = index % 16;
    const y = Math.floor(index / 16);
    return {terrain: terrainAt(x, y), x, y};
  }),
});
const every = (change: (x: number, y: number) => Partial<TribesDeposit> = () => ({})) =>
  [0, 4, 8, 12].flatMap((y) => [0, 4, 8, 12].map((x) => deposit(x, y, change(x, y))));

test('counts the tiles of each resource for every plot, the one with the most first', () => {
  const rows = groundRows(plot(null), catalog);
  expect(rows.map((row) => [row.resource, row.tiles, row.terrain])).toEqual([
    ['timber', 128, 'forest'],
    ['stone', 64, 'rock'],
    ['wheat', 64, 'grass'],
  ]);
  // Without the plot's deposits nobody is told how much is left
  expect(rows.every((row) => row.supply === null)).toBe(true);
  // Ground that yields nothing has no row
  const bare = plot(null);
  bare.tiles = bare.tiles.map((tile) => ({...tile, terrain: 'frozen'}));
  expect(groundRows(bare, catalog)).toEqual([]);
});

test("adds up a resource's deposits, with the one gathered by hand first", () => {
  const deposits = every((x, y) => {
    if (x === 12 && y === 4) return {by_hand: true, draw: 20, gatherers: [2, 1], remaining: 400};
    if (x === 8 && y === 0) return {buildings: 1, draw: 30, gatherers: [1], remaining: 100};
    return {};
  });
  const stone = groundRows(plot(deposits), catalog).find((row) => row.resource === 'stone')!.supply!;
  expect(stone.deposits.map(({x, y}) => [x, y])).toEqual([
    [12, 4],
    [8, 0],
    [12, 0],
    [8, 4],
  ]);
  expect(stone).toMatchObject({
    buildings: 1,
    capacity: 4000,
    draw: 50,
    // A citizen gathering from two deposits is counted once
    gatherers: [2, 1],
    regrowth: 0,
    remaining: 2500,
    renewable: false,
  });
  const timber = groundRows(plot(deposits), catalog).find((row) => row.resource === 'timber')!.supply!;
  expect(timber).toMatchObject({capacity: 8000, regrowth: 96, remaining: 8000, renewable: true});
});

test('finds the deposit under a tile and the tiles a deposit covers', () => {
  const told = plot(every());
  expect(depositAt(told, {x: 5, y: 9})).toMatchObject({x: 4, y: 8});
  expect(depositAt(told, {x: 15, y: 15})).toMatchObject({x: 12, y: 12});
  expect(depositAt(plot(null), {x: 5, y: 9})).toBeUndefined();
  expect(depositRects([deposit(4, 8), deposit(12, 0)])).toEqual([
    {d: 4, w: 4, x: 4, y: 8},
    {d: 4, w: 4, x: 12, y: 0},
  ]);
});

test('gives each of the sixteen deposits a place name of its own', () => {
  const places = every().map((entry) => depositPlace(entry, 16));
  expect(new Set(places).size).toBe(16);
  expect(depositPlace(deposit(0, 0), 16)).toBe('north-west corner');
  expect(depositPlace(deposit(12, 12), 16)).toBe('south-east corner');
  expect(depositPlace(deposit(8, 0), 16)).toBe('north side, east of the middle');
  expect(depositPlace(deposit(0, 8), 16)).toBe('west side, south of the middle');
  expect(depositPlace(deposit(4, 4), 16)).toBe('middle, to the north-west');
  expect(depositPlace(deposit(8, 8), 16)).toBe('middle, to the south-east');
});

test('says how full a deposit is and when it runs low', () => {
  expect(fullness({capacity: 200, remaining: 50})).toBe(0.25);
  expect(fullness({capacity: 200, remaining: 300})).toBe(1);
  expect(fullness({capacity: 0, remaining: 0})).toBe(0);
  expect(supplyLevel({capacity: 200, remaining: 200})).toBe('fine');
  expect(supplyLevel({capacity: 200, remaining: 29})).toBe('low');
  expect(supplyLevel({capacity: 200, remaining: 0.4})).toBe('empty');
});

test('forecasts when a deposit is empty only while more is taken than grows back', () => {
  expect(emptyIn({draw: 20, regrowth: 0, remaining: 100})).toBe(5 * 3600);
  expect(emptyIn({draw: 20, regrowth: 10, remaining: 100})).toBe(10 * 3600);
  expect(emptyIn({draw: 10, regrowth: 10, remaining: 100})).toBeNull();
  expect(emptyIn({draw: 0, regrowth: 0, remaining: 100})).toBeNull();
  // An empty deposit has nothing left to forecast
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
