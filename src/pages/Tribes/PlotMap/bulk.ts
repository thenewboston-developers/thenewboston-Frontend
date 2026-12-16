// Several things at once on one plot: the tiles a drag covers, the spots chosen so far for what is being built, what a
// selection box takes in, and how weapons that move together stand beside one another and where each of them lands.

import {TribesPlotDetail, TribesState} from 'types/tribes';

import {covers, overlaps, PLOT_TILES} from '../IsoMap/placement';
import {GroundPoint} from '../IsoMap/projection';
import {Rect} from '../IsoMap/scenes/types';
import {Cell, clamp} from '../mapGeometry';

import {checkPlotPlacement} from './model';

type Catalog = TribesState['catalog'];

// One of several things carried together. While they are carried, `x` and `y` are how many tiles it stands from the top
// left corner of them all.
export interface Carried extends Cell {
  id: number;
  item: string;
  size: number;
}

// Where one of them would be put down: `x` and `y` are its tile on the plot. `valid` is false where the plot has no
// room left for it.
export interface Landed extends Carried {
  valid: boolean;
}

// The footprint's top-left tile for something `w` by `d` tiles centred under the pointer and kept inside the plot
export const cornerAt = (point: GroundPoint, {d, w}: {d: number; w: number}, grid = PLOT_TILES): Cell => ({
  x: clamp(Math.round(point.x - w / 2), 0, Math.max(0, grid - w)),
  y: clamp(Math.round(point.y - d / 2), 0, Math.max(0, grid - d)),
});

// The footprints a drag covers with something `size` tiles wide, side by side from where the drag began toward the
// pointer: a row while it keeps to one line, and a block once it leaves it. They come in the order they are built in,
// the one the drag began on first.
export const spread = ({
  from,
  grid = PLOT_TILES,
  size,
  to,
}: {
  from: GroundPoint;
  grid?: number;
  size: number;
  to: GroundPoint;
}): Cell[] => {
  const first = cornerAt(from, {d: size, w: size}, grid);
  // The footprints' corners along one side, as far as the plot goes
  const steps = (start: number, end: number) => {
    const away = end - (start + size / 2);
    const total = Math.round(Math.abs(away) / size);
    return Array.from({length: total + 1}, (_, index) => start + Math.sign(away) * index * size).filter(
      (corner) => corner >= 0 && corner + size <= grid,
    );
  };
  const columns = steps(first.x, to.x);
  return steps(first.y, to.y).flatMap((y) => columns.map((x) => ({x, y})));
};

// The tiles between the two ends of a drag, both ends included
export const boxBetween = (from: GroundPoint, to: GroundPoint, grid = PLOT_TILES): Rect => {
  const tile = (value: number) => clamp(Math.floor(value), 0, grid - 1);
  const x = Math.min(tile(from.x), tile(to.x));
  const y = Math.min(tile(from.y), tile(to.y));
  return {d: Math.abs(tile(from.y) - tile(to.y)) + 1, w: Math.abs(tile(from.x) - tile(to.x)) + 1, x, y};
};

// Everything that stands in a box, wholly or in part
export const within = <Standing extends Cell & {size: number}>(standing: Standing[], box: Rect) =>
  standing.filter(
    (entry) =>
      entry.x < box.x + box.w &&
      entry.x + entry.size > box.x &&
      entry.y < box.y + box.d &&
      entry.y + entry.size > box.y,
  );

// The chosen spot whose footprint covers a tile, if any
export const spotAt = (plan: Cell[], size: number, tile: Cell) =>
  plan.find((spot) => covers({...spot, size}, tile.x, tile.y));

// Adds spots to those chosen so far, each wherever it fits beside the rest, and never more than `most` together.
// `blocked` are those the plot has no place for. One that is chosen already is neither.
export const extendPlan = ({
  catalog,
  detail,
  item,
  most,
  plan,
  size,
  spots,
}: {
  catalog: Catalog;
  detail: TribesPlotDetail;
  item: string;
  most: number;
  plan: Cell[];
  size: number;
  spots: Cell[];
}) => {
  const blocked: Cell[] = [];
  const next = [...plan];
  spots.forEach((spot) => {
    if (!checkPlotPlacement({anchor: spot, catalog, detail, item, size}).valid) blocked.push(spot);
    else if (next.length < most && !next.some((entry) => overlaps({...entry, size}, {...spot, size}))) next.push(spot);
  });
  return {blocked, plan: next};
};

// How many tiles a formation covers each way
export const extentOf = (pieces: Carried[]) => ({
  d: Math.max(1, ...pieces.map((piece) => piece.y + piece.size)),
  w: Math.max(1, ...pieces.map((piece) => piece.x + piece.size)),
});

// How things that move together stand beside one another. From one plot they keep the places they have there. From
// several plots they close up in rows, the largest first, about as wide as they are deep.
export const formationOf = (units: (Carried & {plot_id: number})[], grid = PLOT_TILES): Carried[] => {
  const piece = ({id, item, size}: Carried, x: number, y: number): Carried => ({id, item, size, x, y});
  if (new Set(units.map((unit) => unit.plot_id)).size <= 1) {
    const left = Math.min(...units.map((unit) => unit.x));
    const top = Math.min(...units.map((unit) => unit.y));
    return units.map((unit) => piece(unit, unit.x - left, unit.y - top));
  }
  const sorted = [...units].sort((a, b) => b.size - a.size);
  const area = sorted.reduce((total, unit) => total + unit.size ** 2, 0);
  const wide = clamp(Math.ceil(Math.sqrt(area)), sorted[0].size, grid);
  let row = {depth: 0, x: 0, y: 0};
  return sorted.map((unit) => {
    if (row.x + unit.size > wide) row = {depth: 0, x: 0, y: row.y + row.depth};
    const placed = piece(unit, row.x, row.y);
    row = {depth: Math.max(row.depth, unit.size), x: row.x + unit.size, y: row.y};
    return placed;
  });
};

// The spots on the plot with room for each kind in a formation, by kind. Worked out once for a plot, so carrying the
// formation across it only looks them up.
export const roomFor = (catalog: Catalog, detail: TribesPlotDetail, pieces: Carried[]) => {
  const grid = detail.tile_size || PLOT_TILES;
  const rooms = new Map<string, Cell[]>();
  pieces.forEach(({item, size}) => {
    if (rooms.has(item)) return;
    const spots: Cell[] = [];
    for (let y = 0; y + size <= grid; y += 1) {
      for (let x = 0; x + size <= grid; x += 1) {
        if (checkPlotPlacement({anchor: {x, y}, catalog, detail, item, size}).valid) spots.push({x, y});
      }
    }
    rooms.set(item, spots);
  });
  return rooms;
};

// Where each piece of a formation lands when its top left corner is put on a tile. A piece keeps its place wherever the
// plot has room there. The rest take the free spots nearest to theirs, the largest first, so a tree line of walls or a
// house in the way parts the formation instead of stopping it.
export const landing = ({at, pieces, rooms}: {at: Cell; pieces: Carried[]; rooms: Map<string, Cell[]>}): Landed[] => {
  const taken: (Cell & {size: number})[] = [];
  const landed = new Map<number, Landed>();
  const clear = (spot: Cell, size: number) => !taken.some((entry) => overlaps(entry, {...spot, size}));
  const put = (piece: Carried, spot: Cell) => {
    taken.push({...spot, size: piece.size});
    landed.set(piece.id, {...piece, ...spot, valid: true});
  };
  const aim = (piece: Carried) => ({x: at.x + piece.x, y: at.y + piece.y});
  const apart = pieces.filter((piece) => {
    const spot = aim(piece);
    const fits = rooms.get(piece.item)?.some((entry) => entry.x === spot.x && entry.y === spot.y);
    if (!fits || !clear(spot, piece.size)) return true;
    put(piece, spot);
    return false;
  });
  apart
    .sort((a, b) => b.size - a.size)
    .forEach((piece) => {
      const goal = aim(piece);
      let best: {far: number; spot: Cell} | null = null;
      (rooms.get(piece.item) ?? []).forEach((spot) => {
        const far = Math.hypot(spot.x - goal.x, spot.y - goal.y);
        if ((!best || far < best.far) && clear(spot, piece.size)) best = {far, spot};
      });
      const found = best as {far: number; spot: Cell} | null;
      if (found) put(piece, found.spot);
      else landed.set(piece.id, {...piece, ...goal, valid: false});
    });
  return pieces.map((piece) => landed.get(piece.id)!);
};
