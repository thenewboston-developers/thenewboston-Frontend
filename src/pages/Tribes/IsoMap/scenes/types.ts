// What the plot map asks its scene to draw. It is plain data, so React code never touches three.js.

import {Cell} from '../../mapGeometry';

export interface Rect extends Cell {
  // Width along x and depth along y, in cells
  d: number;
  w: number;
}

export type EntityKind = 'building' | 'defense' | 'weapon';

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
  ghost: PlotGhost | null;
  // Placing hides the dressing under the footprint and fades whatever stands in front of it
  mode: 'inspect' | 'place';
  selected: Rect | null;
  // Ground the key under the map points at, such as the tiles of the resource under the pointer there
  shown?: Rect[];
}
