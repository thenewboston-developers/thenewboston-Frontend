// How a plot's buildings fit together, worked out the way the server works it out, so the map can show it before
// anything is built. A production building works the tiles of its own ground within a tile of its walls, the ones it
// stands on included. A tile something else stands on gives nothing, and a tile is worked by one building only: the
// one that was there first. A wagon yard's wagons bring in what every production building within its reach makes.

import {TribesBuilding, TribesPlotDetail, TribesState} from 'types/tribes';

import {label} from '../common';
import {pluralName} from '../Inventory/model';
import {covers, Footprint, overlaps, PLOT_TILES} from '../IsoMap/placement';
import {Rect} from '../IsoMap/scenes/types';
import {Cell} from '../mapGeometry';

type Catalog = TribesState['catalog'];

export const WAGON_YARD = 'wagon_yard';

const keyOf = (x: number, y: number) => `${x}:${y}`;

// "the lumber camp", "the lumber camp and the quarry" or "the 3 lumber camps and the quarry"
export const namesOf = (items: string[]) => {
  const names = Array.from(new Set(items)).map((item) => {
    const total = items.filter((entry) => entry === item).length;
    const name = label(item).toLowerCase();
    return total > 1 ? `the ${total} ${name}s` : `the ${name}`;
  });
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : (names[0] ?? '');
};

// How many tiles past its walls a wagon yard of this level reaches
export const haulReach = (catalog: Catalog, level = 1) => (catalog.haul_reach ?? 3) + Math.max(1, level) - 1;

// The tiles within `distance` of a footprint's walls that lie on the plot, the ones it stands on included
export const reachRect = (footprint: Footprint, distance: number, grid = PLOT_TILES): Rect => {
  const x = Math.max(0, footprint.x - distance);
  const y = Math.max(0, footprint.y - distance);
  return {
    d: Math.min(grid, footprint.y + footprint.size + distance) - y,
    w: Math.min(grid, footprint.x + footprint.size + distance) - x,
    x,
    y,
  };
};

// The parts of the plot the country's wagons reach now, as the map draws rectangles
export const wagonReach = (detail: TribesPlotDetail): Rect[] =>
  (detail.hauling ?? []).map((area) => ({d: area.height, w: area.width, x: area.x, y: area.y}));

const touches = (rect: Rect, footprint: Footprint) =>
  footprint.x < rect.x + rect.w &&
  footprint.x + footprint.size > rect.x &&
  footprint.y < rect.y + rect.d &&
  footprint.y + footprint.size > rect.y;

// How many tiles lie within a building's reach, at most: 16 for one that covers 2 × 2, 25 for 3 × 3
export const workArea = (size: number, reach: number) => (size + reach * 2) ** 2;

// What a production building would work from each spot on a plot. Null where it is not a production building, or
// where buildings make the same wherever on their ground they stand.
export const workPlan = (catalog: Catalog, detail: TribesPlotDetail, item: string) => {
  const resource = catalog.buildings[item]?.resource;
  const reach = detail.work_reach;
  if (!resource || reach == null) return null;
  const grid = detail.tile_size || PLOT_TILES;
  // The tiles of the building's own ground, and the ones another building works already
  const own = new Set(
    detail.tiles
      .filter((tile) => catalog.land[tile.terrain]?.resource === resource)
      .map((tile) => keyOf(tile.x, tile.y)),
  );
  const taken = new Set(detail.buildings.flatMap((building) => (building.tiles ?? []).map(([x, y]) => keyOf(x, y))));
  const {size} = catalog.buildings[item];
  return {
    area: workArea(size, reach),
    // The tiles it would work standing on `spot`. What it stands on is its own, whoever worked it before.
    at: (spot: Cell): Cell[] => {
      const footprint = {...spot, size};
      const rect = reachRect(footprint, reach, grid);
      const tiles: Cell[] = [];
      for (let {y} = rect; y < rect.y + rect.d; y += 1) {
        for (let {x} = rect; x < rect.x + rect.w; x += 1) {
          const inside = covers(footprint, x, y);
          const free =
            inside || (!taken.has(keyOf(x, y)) && !detail.buildings.some((building) => covers(building, x, y)));
          if (own.has(keyOf(x, y)) && free) tiles.push({x, y});
        }
      }
      return tiles;
    },
    resource,
    // What one worked tile gives a level-one building an hour, where the viewer's country is told
    yield: detail.supplies?.find((supply) => supply.resource === resource)?.tile_yield ?? null,
  };
};

// The buildings that would lose ground to something standing on `footprint`, with how many of their tiles it covers
export const workLost = (detail: TribesPlotDetail, footprint: Footprint) =>
  detail.buildings.flatMap((building) => {
    const tiles = (building.tiles ?? []).filter(([x, y]) => covers(footprint, x, y)).length;
    return tiles ? [{building, tiles}] : [];
  });

// The production buildings on a plot that a wagon yard would serve from `footprint`: every one with a tile in reach
export const servedFrom = (catalog: Catalog, detail: TribesPlotDetail, footprint: Footprint, level = 1) => {
  const rect = reachRect(footprint, haulReach(catalog, level), detail.tile_size || PLOT_TILES);
  return detail.buildings.filter(
    (building) =>
      !!catalog.buildings[building.item]?.resource && !overlaps(building, footprint) && touches(rect, building),
  );
};

export interface Outlook {
  // Where wagons reach: from the yard being placed, or the country's yards while a production building is placed
  reach: Rect[];
  // What the placing bar says about the spot
  text: string;
  // The tiles the building would work
  work: Cell[];
}

// What a spot is worth to the thing being placed on it, before it is built: the ground a production building would
// work and what that makes, what a wagon yard would reach, and the ground anything would take from a building beside
// it. Null where there is nothing to say.
export const outlookAt = ({
  best,
  catalog,
  detail,
  item,
  spot,
}: {
  // The most tiles any free spot on the plot would give the building
  best?: number | null;
  catalog: Catalog;
  detail: TribesPlotDetail;
  item: string;
  spot: Cell;
}): Outlook | null => {
  const size = catalog.buildings[item]?.size ?? catalog.units[item]?.size ?? catalog.defense_sizes?.[item] ?? 2;
  const footprint = {...spot, size};
  const lost = workLost(detail, footprint);
  const taking = lost.length
    ? ` Covers ${lost.reduce((total, entry) => total + entry.tiles, 0)} tiles ${namesOf(
        lost.map((entry) => entry.building.item),
      )} ${lost.length > 1 ? 'work' : 'works'}.`
    : '';
  if (item === WAGON_YARD) {
    const served = servedFrom(catalog, detail, footprint);
    const reach = haulReach(catalog);
    const text = served.length
      ? `Its wagons would collect from ${namesOf(served.map((building) => building.item))}.`
      : `Its wagons reach ${reach} tiles from its walls. Nothing here makes goods within that yet.`;
    return {reach: [reachRect(footprint, reach, detail.tile_size || PLOT_TILES)], text: `${text}${taking}`, work: []};
  }
  const plan = workPlan(catalog, detail, item);
  if (!plan) return taking ? {reach: [], text: taking.trim(), work: []} : null;
  const work = plan.at(spot);
  const reach = wagonReach(detail);
  const made =
    plan.yield === null
      ? ''
      : `: about ${Math.round(work.length * plan.yield)} ${pluralName(catalog, plan.resource)} an hour`;
  let text = `Works ${work.length} of ${plan.area} tiles here${made}.`;
  if (best != null && best > work.length) text += ` The best free spot works ${best}.`;
  text += taking;
  if (reach.length)
    text += reach.some((rect) => touches(rect, footprint))
      ? ' Wagons collect from this spot.'
      : ' Out of reach of your wagons.';
  return {reach, text, work};
};

// What a building that stands on the plot works and reaches, for the map to show while it is selected
export const standingMarks = (catalog: Catalog, building: TribesBuilding, grid = PLOT_TILES) => ({
  reach:
    building.item === WAGON_YARD && building.status !== 'constructing'
      ? [reachRect(building, haulReach(catalog, building.level), grid)]
      : [],
  work: (building.tiles ?? []).map(([x, y]) => ({x, y})),
});
