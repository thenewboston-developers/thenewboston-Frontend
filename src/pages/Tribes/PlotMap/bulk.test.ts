import {TribesBuilding, TribesPlotDetail} from 'types/tribes';

import {testState} from '../testState';

import {
  boxBetween,
  Carried,
  cornerAt,
  extendPlan,
  extentOf,
  formationOf,
  landing,
  roomFor,
  spotAt,
  spread,
} from './bulk';

const {catalog, plots} = testState();
const building = (id: number, item: string, x: number, y: number, size = 1): TribesBuilding => ({
  capacity: 0,
  id,
  item,
  level: 1,
  rate: 0,
  size,
  status: 'ready',
  x,
  y,
});
const detail = (buildings: TribesBuilding[] = []): TribesPlotDetail => ({
  buildings,
  plot: plots[0],
  tile_size: 16,
  tiles: Array.from({length: 256}, (_, index) => ({terrain: 'grass', x: index % 16, y: Math.floor(index / 16)})),
});
const at = (x: number, y: number) => ({h: 0, x, y});
const pairs = (spots: {x: number; y: number}[]) => spots.map((spot) => [spot.x, spot.y]);

describe('a drag over the plot', () => {
  it('covers a row, outward from where it began and in whole footprints', () => {
    expect(pairs(spread({from: at(2.5, 3.5), size: 1, to: at(5.5, 3.6)}))).toEqual([
      [2, 3],
      [3, 3],
      [4, 3],
      [5, 3],
    ]);
    // Toward the other side, two tiles at a time
    expect(pairs(spread({from: at(8, 4), size: 2, to: at(4, 4)}))).toEqual([
      [7, 3],
      [5, 3],
      [3, 3],
    ]);
  });

  it('covers a block once it leaves the row, and never leaves the plot', () => {
    expect(pairs(spread({from: at(0.5, 0.5), size: 1, to: at(1.5, 1.5)}))).toEqual([
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ]);
    expect(pairs(spread({from: at(13, 8), size: 3, to: at(40, 8)}))).toEqual([[12, 7]]);
  });

  it('makes a box with the same corners whichever way it was drawn', () => {
    expect(boxBetween(at(6.5, 7.5), at(2.5, 3.5))).toEqual(boxBetween(at(2.5, 3.5), at(6.5, 7.5)));
  });
});

describe('the spots chosen so far', () => {
  const extend = (spots: {x: number; y: number}[], plan: {x: number; y: number}[] = [], most = 100) =>
    extendPlan({catalog, detail: detail([building(1, 'house', 4, 4, 2)]), item: 'house', most, plan, size: 2, spots});

  it('takes each spot that fits beside the rest, and tells the ones the plot has no place for', () => {
    const {blocked, plan} = extend([
      {x: 0, y: 4},
      {x: 1, y: 4},
      {x: 2, y: 4},
      {x: 5, y: 4},
    ]);
    // The second lies over the first, and the last over a house that stands there
    expect(pairs(plan)).toEqual([
      [0, 4],
      [2, 4],
    ]);
    expect(pairs(blocked)).toEqual([[5, 4]]);
  });

  it('stops at the most that can be built, and finds a spot by any tile it covers', () => {
    const {plan} = extend(
      [
        {x: 2, y: 0},
        {x: 4, y: 0},
      ],
      [{x: 0, y: 0}],
      2,
    );
    expect(pairs(plan)).toEqual([
      [0, 0],
      [2, 0],
    ]);
    expect(spotAt(plan, 2, {x: 3, y: 1})).toEqual({x: 2, y: 0});
    expect(spotAt(plan, 2, {x: 4, y: 0})).toBeUndefined();
  });
});

describe('weapons that move together', () => {
  const unit = (id: number, x: number, y: number, size: number, plotId = 1) => ({
    id,
    item: size === 3 ? 'catapult' : 'stone_wall',
    plot_id: plotId,
    size,
    x,
    y,
  });
  const land = (pieces: Carried[], spot: {x: number; y: number}, standing: TribesBuilding[] = []) =>
    landing({at: spot, pieces, rooms: roomFor(catalog, detail(standing), pieces)});

  it('keep their places beside one another when they come from one plot', () => {
    const pieces = formationOf([unit(1, 4, 5, 3), unit(2, 8, 6, 3)]);
    expect(pairs(pieces)).toEqual([
      [0, 0],
      [4, 1],
    ]);
    expect(extentOf(pieces)).toEqual({d: 4, w: 7});
    expect(pairs(land(pieces, {x: 2, y: 2}))).toEqual([
      [2, 2],
      [6, 3],
    ]);
  });

  it('close up without overlapping when they come from several plots', () => {
    const pieces = formationOf([unit(1, 4, 5, 3), unit(2, 4, 5, 3, 2), unit(3, 4, 5, 3, 3)]);
    const tiles = pieces.flatMap((piece) =>
      Array.from({length: 9}, (_, index) => `${piece.x + (index % 3)}:${piece.y + Math.floor(index / 3)}`),
    );
    expect(new Set(tiles).size).toBe(27);
  });

  it('go round what stands in the way, each to the free spot nearest to its own', () => {
    const pieces = formationOf([unit(1, 0, 0, 3), unit(2, 3, 0, 3)]);
    const landed = land(pieces, {x: 0, y: 0}, [building(9, 'stone_wall', 3, 0)]);
    expect(landed.every((piece) => piece.valid)).toBe(true);
    expect(pairs(landed)).toEqual([
      [0, 0],
      [4, 0],
    ]);
  });

  it('say which of them the plot has no room for', () => {
    const walls = Array.from({length: 256}, (_, index) =>
      building(index + 10, 'stone_wall', index % 16, Math.floor(index / 16)),
    );
    const open = walls.filter((wall) => wall.x > 2 || wall.y > 2);
    const pieces = formationOf([unit(1, 0, 0, 3), unit(2, 3, 0, 3)]);
    expect(land(pieces, {x: 0, y: 0}, open).map((piece) => piece.valid)).toEqual([true, false]);
  });

  it('are held by the middle of them all, inside the plot', () => {
    expect(cornerAt(at(8, 8), {d: 4, w: 7})).toEqual({x: 5, y: 6});
    expect(cornerAt(at(15.9, 0), {d: 4, w: 7})).toEqual({x: 9, y: 0});
  });
});
