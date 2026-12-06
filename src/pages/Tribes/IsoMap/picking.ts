// Turns a pointer position into the plot map tile or object drawn under it.
//
// The pointer's ray is walked across the grid from the camera's side to the far side, the way a voxel ray caster
// walks a grid, and the first tile whose top or side the ray reaches is the tile the player sees. The plot's ground is
// flat, so that is the tile under the ray at height zero, at every zoom and rotation.
//
// Ground picking never looks at buildings, weapons or trees. A tall object can hide the ground behind it on screen,
// but never stops that ground from being chosen. Only a touch tap, which has no hover to aim with, asks for the object
// drawn on top instead.

import {Cell, FrameSize} from '../mapGeometry';

import {basis, GroundPoint, IsoView, project, PROJECTION} from './projection';

const {COS, SIN} = PROJECTION;
const EPSILON = 1e-9;

export interface PickGrid {
  columns: number;
  rows: number;
  // Height of a cell's top face, or null where nothing stands
  heightAt: (x: number, y: number) => number | null;
  minHeight: number;
  maxHeight: number;
}

export interface CellHit {
  x: number;
  y: number;
  // Where the ray met the cell: on its top face, or on a side wall when the cell is raised above the one in front
  face: 'side' | 'top';
  point: GroundPoint & {h: number};
}

export interface PickBox {
  id: number;
  x: number;
  y: number;
  size: number;
  // Bottom and top heights of the object
  base: number;
  top: number;
}

export interface BoxHit {
  id: number;
  // Height where the ray enters the box; higher is nearer the camera
  h: number;
}

export interface PickTarget {
  cell: Cell;
  objectId: number | null;
  point: GroundPoint & {h: number};
}

// The pointer's ray: the ground position it passes over at height h is origin + slope * h, both in grid units
const rayAt = (view: IsoView, viewport: FrameSize, sx: number, sy: number) => {
  const {right, toward} = basis(view.rotation);
  const across = (sx - viewport.width / 2) / view.zoom;
  const up = (viewport.height / 2 - sy) / view.zoom;
  // depth(h) = (COS * h - up) / SIN along `toward`
  return {
    origin: {
      x: view.centerX + across * right.x - (up / SIN) * toward.x,
      y: view.centerY + across * right.y - (up / SIN) * toward.y,
    },
    slope: {x: (COS / SIN) * toward.x, y: (COS / SIN) * toward.y},
  };
};

const groundAt = (ray: ReturnType<typeof rayAt>, h: number): GroundPoint => ({
  x: ray.origin.x + ray.slope.x * h,
  y: ray.origin.y + ray.slope.y * h,
});

export const pickCell = (view: IsoView, viewport: FrameSize, sx: number, sy: number, grid: PickGrid) => {
  const ray = rayAt(view, viewport, sx, sy);
  const top = grid.maxHeight + 0.001;
  const bottom = grid.minHeight - 0.001;
  const start = groundAt(ray, top);
  const end = groundAt(ray, bottom);
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const heightAt = (t: number) => top + (bottom - top) * t;
  const pointAt = (t: number) => ({h: heightAt(t), x: start.x + dx * t, y: start.y + dy * t});

  let cellX = Math.floor(start.x);
  let cellY = Math.floor(start.y);
  const stepX = Math.sign(dx);
  const stepY = Math.sign(dy);
  const deltaX = stepX ? Math.abs(1 / dx) : Infinity;
  const deltaY = stepY ? Math.abs(1 / dy) : Infinity;
  let nextX = stepX ? ((stepX > 0 ? cellX + 1 : cellX) - start.x) / dx : Infinity;
  let nextY = stepY ? ((stepY > 0 ? cellY + 1 : cellY) - start.y) / dy : Infinity;
  let enter = 0;

  // The walk spans the few cells between the highest and lowest faces, so it always ends
  for (let guard = 0; guard < 10000; guard += 1) {
    const exit = Math.min(nextX, nextY, 1);
    const inside = cellX >= 0 && cellY >= 0 && cellX < grid.columns && cellY < grid.rows;
    const surface = inside ? grid.heightAt(cellX, cellY) : null;
    if (surface !== null && heightAt(exit) <= surface + EPSILON) {
      if (heightAt(enter) <= surface + EPSILON) {
        return {face: 'side', point: pointAt(enter), x: cellX, y: cellY} as CellHit;
      }
      const t = (top - surface) / (top - bottom);
      return {face: 'top', point: pointAt(t), x: cellX, y: cellY} as CellHit;
    }
    if (exit >= 1) return null;
    enter = exit;
    if (nextX < nextY) {
      cellX += stepX;
      nextX += deltaX;
    } else {
      cellY += stepY;
      nextY += deltaY;
    }
  }
  return null;
};

// The height range where the ray's ground position stays within [low, high] along one axis
const slab = (origin: number, slope: number, low: number, high: number): [number, number] | null => {
  if (Math.abs(slope) < EPSILON) return origin >= low && origin <= high ? [-Infinity, Infinity] : null;
  const a = (low - origin) / slope;
  const b = (high - origin) / slope;
  return a < b ? [a, b] : [b, a];
};

export const pickBox = (
  view: IsoView,
  viewport: FrameSize,
  sx: number,
  sy: number,
  boxes: PickBox[],
): BoxHit | null => {
  const ray = rayAt(view, viewport, sx, sy);
  let best: BoxHit | null = null;
  boxes.forEach((box) => {
    const alongX = slab(ray.origin.x, ray.slope.x, box.x, box.x + box.size);
    const alongY = slab(ray.origin.y, ray.slope.y, box.y, box.y + box.size);
    if (!alongX || !alongY) return;
    const low = Math.max(alongX[0], alongY[0], box.base);
    const high = Math.min(alongX[1], alongY[1], box.top);
    if (low > high) return;
    if (!best || high > best.h) best = {h: high, id: box.id};
  });
  return best;
};

// What the pointer is over: an object in front of the ground, otherwise the ground cell
export const pickAt = (
  view: IsoView,
  viewport: FrameSize,
  sx: number,
  sy: number,
  grid: PickGrid,
  boxes: PickBox[] = [],
): {cell: CellHit | null; object: BoxHit | null} => {
  const cell = pickCell(view, viewport, sx, sy, grid);
  const object = boxes.length ? pickBox(view, viewport, sx, sy, boxes) : null;
  if (object && (!cell || object.h >= cell.point.h)) return {cell, object};
  return {cell, object: null};
};

// What a press at a pixel chooses: the tile under it, with the object drawn in front of that tile when objects take
// part. The upper part of a tall object in the back rows is drawn over the empty background behind the plot, where no
// tile lies under the pointer; a press there still chooses the object, with the tile at its corner and the point at
// its middle.
export const pickTarget = (
  view: IsoView,
  viewport: FrameSize,
  sx: number,
  sy: number,
  grid: PickGrid,
  boxes: PickBox[] = [],
): PickTarget | null => {
  const {cell, object} = pickAt(view, viewport, sx, sy, grid, boxes);
  if (cell) return {cell: {x: cell.x, y: cell.y}, objectId: object?.id ?? null, point: cell.point};
  const box = object && boxes.find((entry) => entry.id === object.id);
  if (!box) return null;
  return {
    cell: {x: box.x, y: box.y},
    objectId: box.id,
    point: {h: 0, x: box.x + box.size / 2, y: box.y + box.size / 2},
  };
};

// The objects drawn in front of a ground point, which hide it on screen: the camera's ray to the point passes
// through them above the point
export const boxesInFront = (
  view: IsoView,
  viewport: FrameSize,
  point: GroundPoint & {h: number},
  boxes: PickBox[],
) => {
  const screen = project(view, viewport, point.x, point.y, point.h);
  const ray = rayAt(view, viewport, screen.x, screen.y);
  return boxes
    .filter((box) => {
      const alongX = slab(ray.origin.x, ray.slope.x, box.x, box.x + box.size);
      const alongY = slab(ray.origin.y, ray.slope.y, box.y, box.y + box.size);
      if (!alongX || !alongY) return false;
      const low = Math.max(alongX[0], alongY[0], box.base);
      const high = Math.min(alongX[1], alongY[1], box.top);
      return low <= high && high > point.h + 0.01;
    })
    .map((box) => box.id);
};
