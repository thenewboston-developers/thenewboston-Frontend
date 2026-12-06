import {joins, linksOf, Piece, wallShape} from './links';

const wall = (x: number, y: number, overrides: Partial<Piece> = {}): Piece => ({
  item: 'stone_wall',
  size: 1,
  x,
  y,
  ...overrides,
});

test('a wall alone has no links', () => {
  expect(linksOf(wall(4, 4), [])).toBe('');
  expect(linksOf(wall(4, 4), [wall(4, 4)])).toBe('');
});

test('a wall links to the walls on the tiles beside it, named by compass side', () => {
  const middle = wall(4, 4);
  expect(linksOf(middle, [wall(4, 3)])).toBe('n');
  expect(linksOf(middle, [wall(5, 4)])).toBe('e');
  expect(linksOf(middle, [wall(4, 5)])).toBe('s');
  expect(linksOf(middle, [wall(3, 4)])).toBe('w');
  expect(linksOf(middle, [wall(3, 4), wall(5, 4)])).toBe('ew');
  expect(linksOf(middle, [wall(3, 4), wall(4, 5), wall(5, 4), wall(4, 3)])).toBe('nesw');
});

test('walls that only touch at a corner, or stand a tile apart, do not link', () => {
  const middle = wall(4, 4);
  expect(linksOf(middle, [wall(3, 3), wall(5, 3), wall(3, 5), wall(5, 5)])).toBe('');
  expect(linksOf(middle, [wall(6, 4), wall(4, 2)])).toBe('');
});

test('only walls of a single tile link, and only to each other', () => {
  const middle = wall(4, 4);
  expect(linksOf(middle, [wall(5, 4, {item: 'barricade'}), wall(4, 5, {item: 'house'})])).toBe('');
  // A footprint of several tiles is no wall segment, whatever it is called
  expect(linksOf(middle, [wall(5, 4, {size: 2})])).toBe('');
  expect(linksOf(wall(4, 4, {size: 2}), [wall(6, 4)])).toBe('');
  expect(linksOf(wall(4, 4, {item: 'scorpion'}), [wall(5, 4, {item: 'scorpion'})])).toBe('');
  expect(joins(middle)).toBe(true);
  expect(joins({item: 'fortress', size: 2})).toBe(false);
  expect(joins({item: 'scorpion', size: 1})).toBe(false);
});

test('barricades link to the barricades beside them, and never to a stone wall', () => {
  const barricade = (x: number, y: number, overrides: Partial<Piece> = {}) =>
    wall(x, y, {item: 'barricade', ...overrides});
  const middle = barricade(4, 4);
  expect(joins(middle)).toBe(true);
  expect(linksOf(middle, [barricade(4, 3), barricade(5, 4), barricade(4, 5), barricade(3, 4)])).toBe('nesw');
  expect(linksOf(middle, [barricade(5, 4), wall(3, 4), barricade(5, 5)])).toBe('e');
  // A barricade from before they shrank to one tile stands apart
  expect(linksOf(middle, [barricade(5, 4, {size: 2})])).toBe('');
  expect(linksOf(barricade(4, 4, {size: 2}), [barricade(6, 4)])).toBe('');
});

test('a wall alone is a short stretch from west to east, closed at both ends', () => {
  expect(wallShape('')).toEqual({joined: [], open: ['w', 'e'], tower: false});
});

test('a wall joined on one side ends opposite it', () => {
  expect(wallShape('n')).toEqual({joined: ['n'], open: ['s'], tower: false});
  expect(wallShape('e')).toEqual({joined: ['e'], open: ['w'], tower: false});
  expect(wallShape('s')).toEqual({joined: ['s'], open: ['n'], tower: false});
  expect(wallShape('w')).toEqual({joined: ['w'], open: ['e'], tower: false});
});

test('a wall between two others in a line runs straight through, with no tower and no open end', () => {
  expect(wallShape('ns')).toEqual({joined: ['n', 's'], open: [], tower: false});
  expect(wallShape('ew')).toEqual({joined: ['e', 'w'], open: [], tower: false});
});

test('a tower stands where a wall turns or meets a third wall', () => {
  ['ne', 'es', 'sw', 'nw', 'nes', 'esw', 'nsw', 'new', 'nesw'].forEach((links) => {
    const shape = wallShape(links);
    expect(shape.tower).toBe(true);
    expect(shape.open).toEqual([]);
    expect(shape.joined.join('')).toBe(links);
  });
});
