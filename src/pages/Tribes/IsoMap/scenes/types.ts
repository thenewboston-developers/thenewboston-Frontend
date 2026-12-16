// What the plot map asks its scene to draw. It is plain data, so React code never touches three.js.

import {Cell} from '../../mapGeometry';

export interface Rect extends Cell {
  // Width along x and depth along y, in cells
  d: number;
  w: number;
}

export type EntityKind = 'building' | 'defense' | 'weapon';

// The ground a production building works, and the line round what a wagon yard's wagons reach. Neither is gold, which
// the map keeps for the selection.
export const WORK_COLOR = '#d9f7c4';
export const REACH_COLOR = '#8fd0f2';

export interface PlotEntity extends Cell {
  color: string;
  id: number;
  item: string;
  kind: EntityKind;
  level: number;
  size: number;
  status: string;
}

export interface PlotSceneData {
  entities: PlotEntity[];
  plotId: number;
  sea: boolean;
  tiles: (Cell & {terrain: string})[];
}

export type GhostProblem = 'ground' | 'occupied' | 'outside' | 'reserved' | 'terrain' | 'vein';

export interface PlotGhost extends Cell {
  cells: (Cell & {problem: GhostProblem | null})[];
  color: string;
  item: string;
  size: number;
  valid: boolean;
}

export interface PlotMarks {
  // The tiles a drag is selecting, while it is under way
  box?: Rect | null;
  // What follows the pointer, or stands on its pin
  ghost: PlotGhost | null;
  // Everything else in hand: the pieces chosen so far where several are placed at once, or the weapons being moved
  // together
  ghosts?: PlotGhost[];
  // The footprints of several things selected together
  group?: Rect[];
  // Placing hides the dressing under the footprint and fades whatever stands in front of it
  mode: 'inspect' | 'place';
  // Where wagons reach: from the country's wagon yards, from the yard that is selected or from one being placed
  reach?: Rect[];
  selected: Rect | null;
  // Ground the key under the map points at, such as the tiles of the resource under the pointer there
  shown?: Rect[];
  // The tiles of ground a production building works: the one selected, or the one being placed where it would stand
  work?: Cell[];
}
