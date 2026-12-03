import {TribesBuilding, TribesJob, TribesPlotDetail} from 'types/tribes';

import {anchorAt} from '../IsoMap/placement';
import {testState} from '../testState';

import {
  checkPlotPlacement,
  cursorFor,
  footprintLabel,
  footprintSize,
  footprintText,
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
  expect(checkPlotPlacement({anchor: spot, detail: built, item: 'house', size: 2}).valid).toBe(true);
  expect(Math.hypot(spot.x - 7, spot.y - 7)).toBe(3);
  // A house keeps off a mineral vein under the middle
  const vein = ground((x, y) => (x >= 6 && x < 10 && y >= 6 && y < 10 ? 'rock' : 'grass'));
  const beside = suggestSpot({catalog, detail: vein, item: 'house', size: 2});
  expect(checkPlotPlacement({anchor: beside, detail: vein, item: 'house', size: 2}).valid).toBe(true);
  expect(Math.hypot(beside.x - 7, beside.y - 7)).toBe(3);
});

test('suggests a spot on or beside the ground a building draws from, and the middle when nothing fits', () => {
  // Wheat grows on the plains in the plot's top corner
  const corner = ground((x, y) => (x < 4 && y < 4 ? 'plains' : 'grass'));
  expect(suggestSpot({catalog, detail: corner, item: 'farm', size: 2})).toEqual({x: 4, y: 4});
  // A house draws nothing from the ground, so it stays in the middle
  expect(suggestSpot({catalog, detail: corner, item: 'house', size: 2})).toEqual({x: 7, y: 7});
  // With the plains built over, the farm still goes beside them
  const taken = ground((x, y) => (x < 4 && y < 4 ? 'plains' : 'grass'), [{...hall, x: 0, y: 0}]);
  const spot = suggestSpot({catalog, detail: taken, item: 'farm', size: 2});
  expect(checkPlotPlacement({anchor: spot, detail: taken, item: 'farm', size: 2}).valid).toBe(true);
  expect(Math.min(spot.x, spot.y)).toBeLessThanOrEqual(4);
  // No house fits anywhere on the sea, so it stands in the middle, where the map shows what is wrong
  const sea = ground(() => 'water', [], plots[1]);
  expect(suggestSpot({catalog, detail: sea, item: 'house', size: 2})).toEqual({x: 7, y: 7});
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
