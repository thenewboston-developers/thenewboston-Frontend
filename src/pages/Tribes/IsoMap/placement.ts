// Where a building, weapon or defense would stand, and whether the server will accept it there. The checks mirror
// `validate_placement` on the server: inside the plot, sea only for docks and war galleys, no overlap with anything
// built, reserved or deployed, no house over a mineral vein, and a production building wholly on the ground that
// holds what it makes. The server stays the authority; this only lets the map show the answer before the order is
// sent.

import {clamp} from '../mapGeometry';

import {GroundPoint} from './projection';

export const PLOT_TILES = 16;

// Ground that holds a fixed amount of a mineral or of oil. A house there would bury it for good.
export const VEIN_TERRAINS = [
  'rock',
  'iron_deposit',
  'coal_deposit',
  'oil_field',
  'copper_deposit',
  'tin_deposit',
  'saltpeter_deposit',
  'sulfur_deposit',
  'bauxite_deposit',
  'rare_earths_deposit',
  'tantalum_deposit',
  'beryllium_deposit',
  'uranium_ore_deposit',
  'flint_deposit',
  'clay_deposit',
];
export const SEA_ITEMS = [
  'dock',
  'sea_mines',
  'war_canoe',
  'war_galley',
  'fire_ship',
  'galleon',
  'ironclad',
  'battleship',
  'destroyer',
  'submarine',
];

// `ground` is a production building off the ground that holds what it makes, such as an oil well off the oil field
export type CellProblem = 'outside' | 'terrain' | 'occupied' | 'reserved' | 'vein' | 'ground';

export interface Footprint {
  x: number;
  y: number;
  size: number;
}

export interface PlacedEntity extends Footprint {
  id: number;
  item?: string;
  status?: string;
}

export interface PlacementCell {
  x: number;
  y: number;
  problem: CellProblem | null;
}

export interface PlacementCheck {
  cells: PlacementCell[];
  problem: CellProblem | null;
  valid: boolean;
}

// The footprint's top-left tile for a pointer at a ground point: the footprint is centred under the pointer and kept
// inside the plot, so what the preview shows is exactly what gets submitted
export const anchorAt = (point: GroundPoint, size: number, grid = PLOT_TILES) => ({
  x: clamp(Math.round(point.x - size / 2), 0, Math.max(0, grid - size)),
  y: clamp(Math.round(point.y - size / 2), 0, Math.max(0, grid - size)),
});

export const covers = (footprint: Footprint, x: number, y: number) =>
  x >= footprint.x && x < footprint.x + footprint.size && y >= footprint.y && y < footprint.y + footprint.size;

export const overlaps = (a: Footprint, b: Footprint) =>
  a.x < b.x + b.size && a.x + a.size > b.x && a.y < b.y + b.size && a.y + a.size > b.y;

export const footprintCells = ({size, x, y}: Footprint) =>
  Array.from({length: size * size}, (_, index) => ({x: x + (index % size), y: y + Math.floor(index / size)}));

// Most serious first: this is the one problem the placement panel names
const PRIORITY: CellProblem[] = ['outside', 'terrain', 'occupied', 'reserved', 'vein', 'ground'];

export const checkPlacement = ({
  entities,
  excluding,
  footprint,
  grid = PLOT_TILES,
  ground,
  item,
  plotTerrain,
  terrainAt,
}: {
  entities: PlacedEntity[];
  excluding?: number | null;
  footprint: Footprint;
  grid?: number;
  // The kinds of ground a production building works, all of which hold what it makes. It stands wholly on them.
  // Left out for everything that makes nothing from the ground.
  ground?: string[];
  item: string;
  plotTerrain: string;
  terrainAt: (x: number, y: number) => string | undefined;
}): PlacementCheck => {
  const wrongWater = SEA_ITEMS.includes(item) !== (plotTerrain === 'sea');
  const others = entities.filter((entity) => entity.id !== excluding);
  const cells = footprintCells(footprint).map(({x, y}) => {
    let problem: CellProblem | null = null;
    const blocker = others.find((entity) => covers(entity, x, y));
    if (x < 0 || y < 0 || x >= grid || y >= grid) problem = 'outside';
    else if (wrongWater) problem = 'terrain';
    else if (blocker) problem = blocker.status === 'constructing' ? 'reserved' : 'occupied';
    else if (item === 'house' && VEIN_TERRAINS.includes(terrainAt(x, y) ?? '')) problem = 'vein';
    else if (ground && !ground.includes(terrainAt(x, y) ?? '')) problem = 'ground';
    return {problem, x, y};
  });
  const problem = PRIORITY.find((entry) => cells.some((cell) => cell.problem === entry)) ?? null;
  return {cells, problem, valid: !problem};
};

// A few words for the bubble beside a footprint being placed, where there is no room for a sentence
export const PROBLEM_SHORT: Record<CellProblem, string> = {
  ground: 'Wrong ground',
  occupied: 'Already built on',
  outside: 'Outside the plot',
  reserved: 'Already reserved',
  terrain: 'Wrong ground',
  vein: 'Over a mineral vein',
};

// The terrain problem never reaches the build menu, which only offers what the plot's ground can hold. The ground
// problem is said by name where the building is known: see `problemText` beside the plot map.
export const PROBLEM_TEXT: Record<CellProblem, string> = {
  ground: 'A production building must stand on the ground that holds what it makes.',
  occupied: 'Part of this footprint is already built on.',
  outside: 'The footprint must fit inside the plot.',
  reserved: 'Part of this footprint is already under construction.',
  terrain: 'Docks and ships stand on sea; everything else needs land.',
  vein: 'A permanent house cannot cover a mineral vein.',
};
