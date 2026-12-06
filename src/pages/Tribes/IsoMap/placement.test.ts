import {anchorAt, checkPlacement, footprintCells, PlacedEntity} from './placement';

const grass = () => 'grass';

const check = (
  x: number,
  y: number,
  size: number,
  entities: PlacedEntity[] = [],
  {excluding = null, ground = undefined, item = 'house', plotTerrain = 'grass', terrainAt = grass} = {} as {
    excluding?: number | null;
    ground?: string[];
    item?: string;
    plotTerrain?: string;
    terrainAt?: (x: number, y: number) => string | undefined;
  },
) => checkPlacement({entities, excluding, footprint: {size, x, y}, ground, item, plotTerrain, terrainAt});

test('footprints cannot cross plot edges or overlap buildings, weapons or reservations', () => {
  expect(check(14, 14, 2).valid).toBe(true);
  expect(check(14, 14, 3).problem).toBe('outside');
  expect(check(-1, 0, 2).problem).toBe('outside');
  expect(check(1, 1, 2, [{id: 1, size: 3, status: 'ready', x: 2, y: 2}]).problem).toBe('occupied');
  expect(check(5, 2, 2, [{id: 1, size: 3, status: 'ready', x: 2, y: 2}]).valid).toBe(true);
  expect(check(1, 1, 2, [{id: 1, size: 3, status: 'constructing', x: 2, y: 2}]).problem).toBe('reserved');
});

test('each footprint tile carries its own problem so the map can mark exactly the blocked ones', () => {
  const result = check(1, 1, 2, [{id: 1, size: 3, status: 'ready', x: 2, y: 2}]);
  expect(result.cells).toEqual([
    {problem: null, x: 1, y: 1},
    {problem: null, x: 2, y: 1},
    {problem: null, x: 1, y: 2},
    {problem: 'occupied', x: 2, y: 2},
  ]);
  expect(check(15, 3, 2).cells.filter((cell) => cell.problem === 'outside')).toEqual([
    {problem: 'outside', x: 16, y: 3},
    {problem: 'outside', x: 16, y: 4},
  ]);
});

test('docks and war galleys need sea and everything else needs land', () => {
  expect(check(0, 0, 3, [], {item: 'dock', plotTerrain: 'sea'}).valid).toBe(true);
  expect(check(0, 0, 3, [], {item: 'war_galley', plotTerrain: 'sea'}).valid).toBe(true);
  expect(check(0, 0, 3, [], {item: 'dock', plotTerrain: 'grass'}).problem).toBe('terrain');
  expect(check(0, 0, 2, [], {item: 'farm', plotTerrain: 'sea'}).problem).toBe('terrain');
});

test('only houses are kept off mineral veins', () => {
  const terrainAt = (x: number) => (x === 3 ? 'iron_deposit' : 'grass');
  expect(check(2, 0, 2, [], {terrainAt}).problem).toBe('vein');
  expect(check(2, 0, 2, [], {item: 'iron_mine', terrainAt}).valid).toBe(true);
  expect(check(4, 0, 2, [], {terrainAt}).valid).toBe(true);
});

test('a building that draws from the ground stands wholly on the ground it is told', () => {
  const terrainAt = (x: number) => (x < 4 ? 'oil_field' : 'grass');
  const ground = ['oil_field'];
  expect(check(2, 0, 2, [], {ground, item: 'oil_well', terrainAt}).valid).toBe(true);
  const half = check(3, 0, 2, [], {ground, item: 'oil_well', terrainAt});
  expect(half.problem).toBe('ground');
  expect(half.cells.map((cell) => cell.problem)).toEqual([null, 'ground', null, 'ground']);
  expect(check(8, 0, 2, [], {ground, item: 'oil_well', terrainAt}).problem).toBe('ground');
  // Hides lie in two kinds of ground, and either will do
  const mixed = (x: number) => (x < 4 ? 'wilderness' : 'frozen');
  expect(check(3, 0, 2, [], {ground: ['wilderness', 'frozen'], item: 'hunting_lodge', terrainAt: mixed}).valid).toBe(
    true,
  );
  // Without ground to keep to, anything on land goes anywhere on it
  expect(check(8, 0, 2, [], {item: 'oil_well', terrainAt}).valid).toBe(true);
  // What is in the way is said before the ground
  const taken = [{id: 1, size: 2, status: 'ready', x: 8, y: 0}];
  expect(check(8, 0, 2, taken, {ground, item: 'oil_well', terrainAt}).problem).toBe('occupied');
});

test('a weapon being moved within its plot does not block its own new position', () => {
  const weapon = {id: 7, size: 2, status: 'ready', x: 4, y: 4};
  expect(check(5, 5, 2, [weapon], {item: 'scorpion'}).problem).toBe('occupied');
  expect(check(5, 5, 2, [weapon], {excluding: 7, item: 'scorpion'}).valid).toBe(true);
});

test('the footprint is centred under the pointer and kept inside the plot', () => {
  // Inside the tile at column 4, row 5, a two by two footprint takes the nearest half of its neighbours
  expect(anchorAt({x: 4.2, y: 5.8}, 2)).toEqual({x: 3, y: 5});
  expect(anchorAt({x: 4.8, y: 5.2}, 2)).toEqual({x: 4, y: 4});
  // Odd sizes are centred on the tile under the pointer
  expect(anchorAt({x: 4.5, y: 5.5}, 3)).toEqual({x: 3, y: 4});
  expect(anchorAt({x: 4.5, y: 5.5}, 1)).toEqual({x: 4, y: 5});
  // Near an edge the footprint stays inside instead of hanging over it
  expect(anchorAt({x: 0.1, y: 15.9}, 3)).toEqual({x: 0, y: 13});
  // The pointer is always inside the footprint it previews
  [1, 2, 3].forEach((size) => {
    [0.05, 3.5, 7.95, 15.95].forEach((x) => {
      const anchor = anchorAt({x, y: 8.4}, size);
      const cells = footprintCells({...anchor, size});
      expect(cells.some((cell) => cell.x === Math.floor(x) && cell.y === 8)).toBe(true);
    });
  });
});
