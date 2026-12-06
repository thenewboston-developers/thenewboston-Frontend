// What a plot's ground holds, for the key under the plot map: each resource with the tiles that hold it and, where the
// viewer is told, how much of it is left, how fast it comes back and what draws on it. A plot holds one amount of each
// resource, however many patches of its ground the resource lies in.

import {TribesPlotDetail, TribesState, TribesSupply} from 'types/tribes';

import {count, label} from '../common';
import {PLOT_TILES} from '../IsoMap/placement';
import {Rect} from '../IsoMap/scenes/types';

type Catalog = TribesState['catalog'];

// Below this share of what the ground began with, a resource shows as running low
const LOW = 0.15;
// A plot's ground is laid out in patches this many tiles a side
const PATCH = 4;

export interface GroundRow {
  resource: string;
  // Null where the viewer is not told what the ground holds
  supply: TribesSupply | null;
  // The ground the resource lies in, in whose colour the map draws its tiles
  terrain: string;
  tiles: number;
}

export type SupplyLevel = 'empty' | 'fine' | 'low';

// Each resource in the plot's ground, the one with the most tiles first. Terrain is public, so the tiles are counted
// for every plot; the supply is there only when the server tells the viewer what the plot holds.
export const groundRows = (detail: TribesPlotDetail, catalog: Catalog): GroundRow[] => {
  const rows = new Map<string, GroundRow>();
  detail.tiles.forEach(({terrain}) => {
    const resource = catalog.land[terrain]?.resource;
    if (!resource) return;
    const row = rows.get(resource) ?? {resource, supply: null, terrain, tiles: 0};
    row.tiles += 1;
    rows.set(resource, row);
  });
  detail.supplies?.forEach((supply) => {
    const row = rows.get(supply.resource);
    if (row) row.supply = supply;
  });
  return Array.from(rows.values()).sort(
    (a, b) => b.tiles - a.tiles || label(a.resource).localeCompare(label(b.resource)),
  );
};

// The tiles that hold a resource, for the map to outline: whole patches where a patch is all one ground, as the
// world lays it out, and single tiles anywhere else
export const groundRects = (detail: TribesPlotDetail, catalog: Catalog, resource: string): Rect[] => {
  const grid = detail.tile_size || PLOT_TILES;
  const held = new Set(
    detail.tiles.filter(({terrain}) => catalog.land[terrain]?.resource === resource).map(({x, y}) => `${x}:${y}`),
  );
  const rects: Rect[] = [];
  for (let y = 0; y < grid; y += PATCH) {
    for (let x = 0; x < grid; x += PATCH) {
      const tiles = [];
      for (let dy = 0; dy < PATCH && y + dy < grid; dy += 1) {
        for (let dx = 0; dx < PATCH && x + dx < grid; dx += 1) tiles.push({x: x + dx, y: y + dy});
      }
      const own = tiles.filter((tile) => held.has(`${tile.x}:${tile.y}`));
      if (own.length === tiles.length) rects.push({d: PATCH, w: PATCH, x, y});
      else own.forEach((tile) => rects.push({d: 1, w: 1, ...tile}));
    }
  }
  return rects;
};

// How much of what it began with the ground still holds: from 0 to 1
export const fullness = ({capacity, remaining}: {capacity: number; remaining: number}) =>
  capacity > 0 ? Math.min(1, Math.max(0, remaining / capacity)) : 0;

export const supplyLevel = (supply: {capacity: number; remaining: number}): SupplyLevel => {
  if (supply.remaining < 1) return 'empty';
  return fullness(supply) < LOW ? 'low' : 'fine';
};

// "81%", and never "0%" while something is left
export const percent = (supply: {capacity: number; remaining: number}) => {
  const share = Math.floor(fullness(supply) * 100);
  return share === 0 && supply.remaining >= 1 ? 'under 1%' : `${share}%`;
};

// Seconds until the ground is empty if everything that works it keeps on as now. Null while it gains at least as much
// as is taken, and once it is empty.
export const emptyIn = ({draw, regrowth, remaining}: Pick<TribesSupply, 'draw' | 'regrowth' | 'remaining'>) =>
  remaining >= 1 && draw > regrowth ? (remaining / (draw - regrowth)) * 3600 : null;

// Whole units, as goods are counted everywhere else. What is left of a unit is not shown.
export const amount = (value: number) => count(Math.floor(value + 1e-6));

// A rate an hour. Slow ones keep a decimal, so slow growth does not read as none.
export const hourly = (value: number) =>
  value > 0 && value < 10 ? (Math.round(value * 10) / 10).toLocaleString() : count(Math.round(value));

// The production building that draws a resource from the ground, such as the lumber camp for timber
export const harvesterOf = (catalog: Catalog, resource: string) =>
  Object.keys(catalog.buildings).find((key) => catalog.buildings[key].resource === resource);

// "1 quarry" but "2 quarries": a count of buildings by their own name
export const buildingsText = (catalog: Catalog, resource: string, buildings: number) => {
  const name = label(harvesterOf(catalog, resource) ?? 'building').toLowerCase();
  if (buildings === 1) return `1 ${name}`;
  return `${count(buildings)} ${name.endsWith('y') ? `${name.slice(0, -1)}ies` : `${name}s`}`;
};
