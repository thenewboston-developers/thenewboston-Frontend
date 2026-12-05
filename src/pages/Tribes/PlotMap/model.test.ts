import {TribesBuilding, TribesJob, TribesPlotDetail} from 'types/tribes';

import {anchorAt} from '../IsoMap/placement';
import {testState} from '../testState';

import {
  checkPlotPlacement,
  cursorFor,
  footprintLabel,
  footprintSize,
  footprintText,
  groundProblems,
  problemShort,
  problemText,
  suggestSpot,
  workOn,
} from './model';

const {catalog, plots} = testState();
// A plot's detail with the ground a function gives each tile
const ground = (
  terrain: (x: number, y: number) => string,
  buildings: TribesBuilding[] = [],
  plot = plots[0],
): TribesPlotDetail => ({
  buildings,
  plot,
  tile_size: 16,
  tiles: Array.from({length: 256}, (_, index) => {
    const x = index % 16;
    const y = Math.floor(index / 16);
    return {terrain: terrain(x, y), x, y};
  }),
});
const hall: TribesBuilding = {
  capacity: 0,
  id: 4,
  item: 'house',
  level: 1,
  rate: 0,
  size: 4,
  status: 'ready',
  x: 6,
  y: 6,
};

const job = (overrides: Partial<TribesJob>): TribesJob => ({
  completed: 0,
  destination: null,
  end_at: '2026-12-02T00:30:00Z',
  id: 1,
  item: 'house',
  kind: 'build',
  plot_id: 1,
  quantity: 1,
  source: 'tribe',
  start_at: '2026-12-02T00:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
  ...overrides,
});

test('finds the work under way on a building whatever its kind, including a defense crafted on its site', () => {
  const wall = job({building_id: 41, id: 2, item: 'stone_wall', kind: 'craft'});
  const upgrade = job({building_id: 7, id: 3, kind: 'upgrade', status: 'queued'});
  const construction = job({building_id: 8, id: 4});
  expect(workOn([wall, upgrade, construction], 41)).toBe(wall);
  expect(workOn([wall, upgrade, construction], 7)).toBe(upgrade);
  expect(workOn([wall, upgrade, construction], 8)).toBe(construction);
  // Finished or cancelled work, work on another building and crafting for the stores are not
  expect(workOn([job({building_id: 41, status: 'completed'}), job({building_id: 41, status: 'cancelled'})], 41)).toBe(
    undefined,
  );
  expect(workOn([wall], 42)).toBeUndefined();
  expect(workOn([job({item: 'bread', kind: 'craft'})], 41)).toBeUndefined();
});

test('keeps the keyboard cursor on the tile Enter was pressed on where the footprint was pushed inside the plot', () => {
  // Enter on the last column or the first one chooses a three by three footprint that starts further in
  [
    {keyed: {x: 15, y: 8}, size: 3},
    {keyed: {x: 0, y: 8}, size: 3},
    {keyed: {x: 15, y: 15}, size: 2},
  ].forEach(({keyed, size}) => {
    const anchor = anchorAt({x: keyed.x + 0.5, y: keyed.y + 0.5}, size);
    expect(anchor).not.toEqual(keyed);
    expect(cursorFor({anchor, keyed, selected: null, size})).toEqual(keyed);
  });
  // A spot chosen some other way puts the cursor where Enter chooses that spot again
  expect(cursorFor({anchor: {x: 13, y: 7}, keyed: null, selected: null, size: 3})).toEqual({x: 14, y: 8});
  const from = cursorFor({anchor: {x: 4, y: 4}, keyed: {x: 5, y: 5}, selected: null, size: 2})!;
  expect(from).toEqual({x: 4, y: 4});
  expect(anchorAt({x: from.x + 0.5, y: from.y + 0.5}, 2)).toEqual({x: 4, y: 4});
});

test('keeps the keyboard cursor inside the selection it chose, and otherwise puts it on the selection’s corner', () => {
  const farm = {d: 3, w: 3, x: 4, y: 4};
  expect(cursorFor({anchor: null, keyed: {x: 5, y: 6}, selected: farm, size: 1})).toEqual({x: 5, y: 6});
  expect(cursorFor({anchor: null, keyed: {x: 9, y: 9}, selected: farm, size: 1})).toEqual({x: 4, y: 4});
  expect(cursorFor({anchor: null, keyed: null, selected: farm, size: 1})).toEqual({x: 4, y: 4});
  expect(cursorFor({anchor: null, keyed: {x: 5, y: 6}, selected: null, size: 1})).toBeNull();
});

test('suggests the free spot nearest the middle of the plot, or nearest where the last one was pinned', () => {
  const open = ground(() => 'grass');
  expect(suggestSpot({catalog, detail: open, item: 'house', size: 2})).toEqual({x: 7, y: 7});
  expect(suggestSpot({catalog, detail: open, item: 'house', near: {x: 2, y: 12}, size: 2})).toEqual({x: 2, y: 12});
  // A footprint that would reach past the edge from there starts further in
  expect(suggestSpot({catalog, detail: open, item: 'catapult', near: {x: 15, y: 15}, size: 3})).toEqual({x: 13, y: 13});
  // What stands in the middle pushes it to the nearest spot beside it
  const built = ground(() => 'grass', [hall]);
  const spot = suggestSpot({catalog, detail: built, item: 'house', size: 2});
  expect(checkPlotPlacement({anchor: spot, catalog, detail: built, item: 'house', size: 2}).valid).toBe(true);
  expect(Math.hypot(spot.x - 7, spot.y - 7)).toBe(3);
  // A house keeps off a mineral vein under the middle
  const vein = ground((x, y) => (x >= 6 && x < 10 && y >= 6 && y < 10 ? 'rock' : 'grass'));
  const beside = suggestSpot({catalog, detail: vein, item: 'house', size: 2});
  expect(checkPlotPlacement({anchor: beside, catalog, detail: vein, item: 'house', size: 2}).valid).toBe(true);
  expect(Math.hypot(beside.x - 7, beside.y - 7)).toBe(3);
});

test('suggests a spot on the ground a building draws from, and the middle when nothing fits', () => {
  // Wheat grows on the grass in the plot's top corner, and the rest of the plot is forest
  const corner = ground((x, y) => (x < 4 && y < 4 ? 'grass' : 'forest'));
  // The farm goes on the grass, as near the middle as it fits
  expect(suggestSpot({catalog, detail: corner, item: 'farm', size: 2})).toEqual({x: 2, y: 2});
  // A house draws nothing from the ground, so it stays in the middle
  expect(suggestSpot({catalog, detail: corner, item: 'house', size: 2})).toEqual({x: 7, y: 7});
  // With the grass built over, the farm has no place left: it stands in the middle, where the map says why
  const taken = ground((x, y) => (x < 4 && y < 4 ? 'grass' : 'forest'), [{...hall, x: 0, y: 0}]);
  const spot = suggestSpot({catalog, detail: taken, item: 'farm', size: 2});
  expect(spot).toEqual({x: 7, y: 7});
  expect(checkPlotPlacement({anchor: spot, catalog, detail: taken, item: 'farm', size: 2}).problem).toBe('ground');
  // No house fits anywhere on the sea, so it stands in the middle, where the map shows what is wrong
  const sea = ground(() => 'water', [], plots[1]);
  expect(suggestSpot({catalog, detail: sea, item: 'house', size: 2})).toEqual({x: 7, y: 7});
});

test('keeps a production building wholly on the ground that holds what it makes, and names that ground', () => {
  const real = {
    ...catalog,
    buildings: {
      ...catalog.buildings,
      hunting_lodge: {resource: 'animal_hide', size: 2},
      lumber_camp: {resource: 'timber', size: 2},
      oil_well: {resource: 'oil', size: 2},
    },
    land: {
      forest: {price: 100, resource: 'timber'},
      frozen: {price: 100, resource: 'animal_hide'},
      grass: {price: 100, resource: 'wheat'},
      oil_field: {price: 100, resource: 'oil'},
      wilderness: {price: 100, resource: 'animal_hide'},
    },
  };
  // An oil field in the plot's top corner with forest beside it, wilderness along the far side, and grass between
  const plot = ground((x, y) => {
    if (y >= 12) return 'wilderness';
    if (y >= 4) return 'grass';
    if (x < 4) return 'oil_field';
    return x < 8 ? 'forest' : 'grass';
  });
  const place = (item: string, x: number, y: number) =>
    checkPlotPlacement({anchor: {x, y}, catalog: real, detail: plot, item, size: 2});
  expect(place('oil_well', 2, 2).valid).toBe(true);
  // Half on the oil field is not on it: the tiles off it are the ones marked
  const half = place('oil_well', 3, 1);
  expect(half.problem).toBe('ground');
  expect(half.cells.map((cell) => cell.problem)).toEqual([null, 'ground', null, 'ground']);
  expect(place('oil_well', 8, 8).problem).toBe('ground');
  expect(place('lumber_camp', 4, 0).valid).toBe(true);
  expect(place('lumber_camp', 2, 2).problem).toBe('ground');
  // What draws nothing from the ground stands on any of it, though a house keeps off a mineral vein
  expect(place('catapult', 2, 2).valid).toBe(true);
  expect(place('house', 8, 8).valid).toBe(true);
  expect(place('house', 2, 2).problem).toBe('vein');
  // Something already standing there is said first
  const built = {...plot, buildings: [{...hall, size: 2, x: 2, y: 2}]};
  expect(
    checkPlotPlacement({anchor: {x: 3, y: 2}, catalog: real, detail: built, item: 'oil_well', size: 2}).problem,
  ).toBe('occupied');
  expect(problemText(real, plot, 'oil_well', 'ground')).toBe('An oil well must stand on an oil field.');
  expect(problemShort(real, plot, 'oil_well', 'ground')).toBe('Not on an oil field');
  expect(problemText(real, plot, 'lumber_camp', 'ground')).toBe('A lumber camp must stand on forest.');
  expect(problemShort(real, plot, 'farm', 'ground')).toBe('Not on grass');
  // Hides lie in wilderness, and on frozen ground where the country has that instead
  expect(problemText(real, plot, 'hunting_lodge', 'ground')).toBe('A hunting lodge must stand on wilderness.');
  const cold = ground((x) => (x < 8 ? 'frozen' : 'grass'));
  expect(problemText(real, cold, 'hunting_lodge', 'ground')).toBe('A hunting lodge must stand on frozen ground.');
  // Every other problem keeps its own words
  expect(problemText(real, plot, 'house', 'vein')).toBe('A permanent house cannot cover a mineral vein.');
  expect(problemShort(real, plot, 'house', 'occupied')).toBe(problemShort(real, plot, 'oil_well', 'occupied'));
});

test('says which buildings a plot has no place for: ground it lacks, or ground that is built over', () => {
  const real = {
    ...catalog,
    buildings: {
      ...catalog.buildings,
      hunting_lodge: {resource: 'animal_hide', size: 2},
      lumber_camp: {resource: 'timber', size: 2},
      oil_well: {resource: 'oil', size: 2},
    },
    land: {
      forest: {price: 100, resource: 'timber'},
      frozen: {price: 100, resource: 'animal_hide'},
      grass: {price: 100, resource: 'wheat'},
      oil_field: {price: 100, resource: 'oil'},
      wilderness: {price: 100, resource: 'animal_hide'},
    },
  };
  const items = ['house', 'farm', 'lumber_camp', 'oil_well', 'hunting_lodge', 'catapult'];
  // Forest in the plot's top corner, frozen ground beside it, and grass everywhere else
  const terrain = (x: number, y: number) => {
    if (y >= 4) return 'grass';
    if (x < 4) return 'forest';
    return x < 8 ? 'frozen' : 'grass';
  };
  // Only what draws a resource the plot does not hold is ruled out
  expect(groundProblems(real, ground(terrain), items)).toEqual({oil_well: "No oil in this plot's ground."});
  // A town on the forest leaves a strip one tile wide, which no lumber camp fits on
  const town = ground(terrain, [{...hall, size: 3, x: 0, y: 0}]);
  expect(groundProblems(real, town, items)).toEqual({
    lumber_camp: 'No free forest left on this plot.',
    oil_well: "No oil in this plot's ground.",
  });
  // A smaller building on it leaves room for one
  const hut = ground(terrain, [{...hall, size: 2, x: 0, y: 0}]);
  expect(groundProblems(real, hut, items)).toEqual({oil_well: "No oil in this plot's ground."});
  const lodge = ground(terrain, [{...hall, x: 4, y: 0}]);
  expect(groundProblems(real, lodge, items).hunting_lodge).toBe('No free frozen ground left on this plot.');
});

test('covers the tiles the catalog gives a building, a weapon or a defense', () => {
  // Its own copy of the rules, so the changes here stay out of the other tests
  const rules = testState().catalog;
  rules.defenses = {barricade: 30, fortress: 400, stone_wall: 100};
  rules.defense_sizes = {barricade: 1, fortress: 2, stone_wall: 1};
  expect(footprintSize(rules, 'house')).toBe(2);
  expect(footprintSize(rules, 'catapult')).toBe(3);
  expect(footprintSize(rules, 'barricade')).toBe(1);
  expect(footprintSize(rules, 'stone_wall')).toBe(1);
  expect(footprintSize(rules, 'fortress')).toBe(2);
  // A defense the catalog gives no size covers 2 × 2, as every defense did before the catalog said
  delete rules.defense_sizes;
  expect(footprintSize(rules, 'barricade')).toBe(2);
  expect(footprintSize(rules, 'stone_wall')).toBe(2);
});

test('names a footprint of one tile in the singular', () => {
  expect(footprintText(1)).toBe('1 tile');
  expect(footprintText(2)).toBe('2 × 2 tiles');
  expect(footprintText(3)).toBe('3 × 3 tiles');
  // Where there is little room, only a single tile is named as tiles
  expect(footprintLabel(1)).toBe('1 tile');
  expect(footprintLabel(2)).toBe('2 × 2');
});
