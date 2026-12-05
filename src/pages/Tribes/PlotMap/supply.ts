// What a plot's ground holds, for the key under the plot map: each resource with the tiles that hold it and, where the
// viewer is told, how much is left in its deposits, how fast it comes back and what draws on it.

import {TribesDeposit, TribesPlotDetail, TribesState} from 'types/tribes';

import {count, label} from '../common';
import {Rect} from '../IsoMap/scenes/types';

type Catalog = TribesState['catalog'];

// Below this share of what a deposit began with, it shows as running low
const LOW = 0.15;

export interface GroundSupply {
  // The buildings producing from the resource's deposits now
  buildings: number;
  capacity: number;
  // The resource's deposits: the one gathers work first, then the others as they lie on the plot
  deposits: TribesDeposit[];
  draw: number;
  // The citizens gathering the resource here now
  gatherers: number[];
  regrowth: number;
  remaining: number;
  renewable: boolean;
}

export interface GroundRow {
  resource: string;
  // Null where the viewer is not told what the ground holds
  supply: GroundSupply | null;
  // The ground the resource lies in, in whose colour the map draws its tiles
  terrain: string;
  tiles: number;
}

export type SupplyLevel = 'empty' | 'fine' | 'low';

const add = (values: number[]) => values.reduce((total, value) => total + value, 0);

// Each resource in the plot's ground, the one with the most tiles first. Terrain is public, so the tiles are counted
// for every plot; the supply is there only when the server tells the viewer the plot's deposits.
export const groundRows = (detail: TribesPlotDetail, catalog: Catalog): GroundRow[] => {
  const rows = new Map<string, GroundRow>();
  detail.tiles.forEach(({terrain}) => {
    const resource = catalog.land[terrain]?.resource;
    if (!resource) return;
    const row = rows.get(resource) ?? {resource, supply: null, terrain, tiles: 0};
    row.tiles += 1;
    rows.set(resource, row);
  });
  if (detail.deposits) {
    rows.forEach((row) => {
      const deposits = detail.deposits!.filter((deposit) => deposit.resource === row.resource);
      if (!deposits.length) return;
      deposits.sort((a, b) => Number(b.by_hand) - Number(a.by_hand) || a.y - b.y || a.x - b.x);
      row.supply = {
        buildings: add(deposits.map((deposit) => deposit.buildings)),
        capacity: add(deposits.map((deposit) => deposit.capacity)),
        deposits,
        draw: add(deposits.map((deposit) => deposit.draw)),
        gatherers: Array.from(new Set(deposits.flatMap((deposit) => deposit.gatherers))),
        regrowth: add(deposits.map((deposit) => deposit.regrowth)),
        remaining: add(deposits.map((deposit) => deposit.remaining)),
        renewable: deposits.some((deposit) => deposit.renewable),
      };
    });
  }
  return Array.from(rows.values()).sort(
    (a, b) => b.tiles - a.tiles || label(a.resource).localeCompare(label(b.resource)),
  );
};

// The deposit under a tile, where the viewer is told the plot's deposits
export const depositAt = (detail: TribesPlotDetail, cell: {x: number; y: number}) =>
  detail.deposits?.find(
    (deposit) =>
      cell.x >= deposit.x &&
      cell.x < deposit.x + deposit.size &&
      cell.y >= deposit.y &&
      cell.y < deposit.y + deposit.size,
  );

// The tiles of these deposits, for the map to outline
export const depositRects = (deposits: TribesDeposit[]): Rect[] =>
  deposits.map(({size, x, y}) => ({d: size, w: size, x, y}));

// How much of what it began with a deposit, or a resource's deposits together, still holds: from 0 to 1
export const fullness = ({capacity, remaining}: {capacity: number; remaining: number}) =>
  capacity > 0 ? Math.min(1, Math.max(0, remaining / capacity)) : 0;

export const supplyLevel = (supply: {capacity: number; remaining: number}): SupplyLevel => {
  if (supply.remaining < 1) return 'empty';
  return fullness(supply) < LOW ? 'low' : 'fine';
};

// Seconds until a deposit is empty if everything that works it keeps on as now. Null while it gains at least as much
// as is taken, and once it is empty.
export const emptyIn = ({draw, regrowth, remaining}: Pick<TribesDeposit, 'draw' | 'regrowth' | 'remaining'>) =>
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

// Where a deposit lies, in the words of the plot's compass: rows count south and columns count east. A plot's ground
// is four deposits a side, so each has a name of its own: a corner, a place along a side, or one of the four in the
// middle.
export const depositPlace = ({size, x, y}: Pick<TribesDeposit, 'size' | 'x' | 'y'>, grid: number) => {
  // Which quarter of the plot the deposit's middle falls in along one side, from 0 to 3
  const quarter = (at: number) => Math.min(3, Math.max(0, Math.floor(((at + size / 2) / grid) * 4)));
  const column = quarter(x);
  const row = quarter(y);
  const eastWest = column < 2 ? 'west' : 'east';
  const northSouth = row < 2 ? 'north' : 'south';
  const outerColumn = column === 0 || column === 3;
  const outerRow = row === 0 || row === 3;
  if (outerColumn && outerRow) return `${northSouth}-${eastWest} corner`;
  if (outerRow) return `${northSouth} side, ${eastWest} of the middle`;
  if (outerColumn) return `${eastWest} side, ${northSouth} of the middle`;
  return `middle, to the ${northSouth}-${eastWest}`;
};
