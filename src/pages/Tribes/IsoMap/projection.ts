// The plot map's orthographic projection. The plot is a grid of unit tiles: `x` counts columns, `y` counts rows and
// `h` is height above the ground. A tile (x, y) covers [x, x + 1) × [y, y + 1).
//
// The camera looks down at 30°, which draws every tile as a 2:1 diamond, the classic proportion of isometric games.
// It sits beyond the south-east corner of the plot in the default orientation, so columns run down to the right and
// rows run down to the left. A view can be turned in quarter turns, which only moves the camera around the plot.
//
// Everything here is plain arithmetic shared by the WebGL camera, pointer picking and the keyboard cursor, so the
// pixel a player clicks always maps to the same tile the renderer drew there.

import {FrameInset, FrameSize, NO_INSET, openPart, ScreenPoint} from '../mapGeometry';

export const PITCH = Math.PI / 6;
const COS = Math.cos(PITCH);
const SIN = Math.sin(PITCH);
const HALF_SQRT2 = Math.SQRT1_2;

export type Rotation = 0 | 1 | 2 | 3;

export interface IsoView {
  // The ground point (height 0) drawn at the middle of the viewport
  centerX: number;
  centerY: number;
  // Screen pixels per world unit
  zoom: number;
  rotation: Rotation;
}

// How each map was last looked at, by its view key, for a page that shows the same maps again. A view the player never
// moved is fitted again, as the frame may have another size by then, and keeps only its turn.
export type PlotViews = Map<string, {moved: boolean; view: IsoView}>;

export interface GroundPoint {
  x: number;
  y: number;
}

export interface Bounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  minH?: number;
  maxH?: number;
}

export interface Basis {
  // Unit ground direction that runs to the right on screen
  right: GroundPoint;
  // Unit ground direction that points from the map toward the camera (down on screen)
  toward: GroundPoint;
}

// A quarter turn of a ground direction. Turning `right` once gives `toward`, which keeps the basis right-handed for
// every rotation and matches what three.js derives from `camera.lookAt` with a vertical up vector.
const turn = ({x, y}: GroundPoint): GroundPoint => ({x: -y, y: x});

export const basis = (rotation: Rotation): Basis => {
  let right: GroundPoint = {x: HALF_SQRT2, y: -HALF_SQRT2};
  for (let index = 0; index < rotation; index += 1) right = turn(right);
  return {right, toward: turn(right)};
};

// The unit vector from the camera's target toward the camera, in three.js coordinates (x = column, y = height,
// z = row)
export const cameraDirection = (rotation: Rotation) => {
  const {toward} = basis(rotation);
  return {x: COS * toward.x, y: SIN, z: COS * toward.y};
};

// Where a world point lands on screen
export const project = (view: IsoView, viewport: FrameSize, x: number, y: number, h = 0): ScreenPoint => {
  const {right, toward} = basis(view.rotation);
  const dx = x - view.centerX;
  const dy = y - view.centerY;
  const across = dx * right.x + dy * right.y;
  const depth = dx * toward.x + dy * toward.y;
  return {
    x: viewport.width / 2 + view.zoom * across,
    y: viewport.height / 2 - view.zoom * (COS * h - SIN * depth),
  };
};

// The ground point at height `h` that is drawn at a screen pixel
export const unproject = (view: IsoView, viewport: FrameSize, sx: number, sy: number, h = 0): GroundPoint => {
  const {right, toward} = basis(view.rotation);
  const across = (sx - viewport.width / 2) / view.zoom;
  const up = (viewport.height / 2 - sy) / view.zoom;
  const depth = (COS * h - up) / SIN;
  return {
    x: view.centerX + across * right.x + depth * toward.x,
    y: view.centerY + across * right.y + depth * toward.y,
  };
};

// Zooms so the ground under (sx, sy) stays under it, the way maps zoom toward the pointer
export const zoomAt = (view: IsoView, viewport: FrameSize, sx: number, sy: number, zoom: number): IsoView => {
  const anchor = unproject(view, viewport, sx, sy);
  const ratio = view.zoom / zoom;
  return {
    ...view,
    centerX: anchor.x - (anchor.x - view.centerX) * ratio,
    centerY: anchor.y - (anchor.y - view.centerY) * ratio,
    zoom,
  };
};

// Moves the view so the ground follows a drag of (dx, dy) pixels
export const panBy = (view: IsoView, dx: number, dy: number): IsoView => {
  const {right, toward} = basis(view.rotation);
  const across = dx / view.zoom;
  const depth = dy / (view.zoom * SIN);
  return {
    ...view,
    centerX: view.centerX - across * right.x - depth * toward.x,
    centerY: view.centerY - across * right.y - depth * toward.y,
  };
};

const corners = (bounds: Bounds) => {
  const heights = [bounds.minH ?? 0, bounds.maxH ?? 0];
  return heights.flatMap((h) => [
    {h, x: bounds.minX, y: bounds.minY},
    {h, x: bounds.maxX, y: bounds.minY},
    {h, x: bounds.minX, y: bounds.maxY},
    {h, x: bounds.maxX, y: bounds.maxY},
  ]);
};

// The screen box that the whole of `bounds` is drawn in
export const screenBox = (view: IsoView, viewport: FrameSize, bounds: Bounds) => {
  const points = corners(bounds).map(({h, x, y}) => project(view, viewport, x, y, h));
  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  return {bottom: Math.max(...ys), left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys)};
};

// The largest zoom, and the matching centre, that shows the whole of `bounds` inside the viewport with `padding`
// pixels to spare on every side. With an `inset`, the whole of it shows in the part of the viewport the map's buttons
// leave open.
export const fitBounds = (
  viewport: FrameSize,
  bounds: Bounds,
  padding = 24,
  rotation: Rotation = 0,
  inset: FrameInset = NO_INSET,
): IsoView => {
  const unit: IsoView = {
    centerX: (bounds.minX + bounds.maxX) / 2,
    centerY: (bounds.minY + bounds.maxY) / 2,
    rotation,
    zoom: 1,
  };
  const box = screenBox(unit, {height: 0, width: 0}, bounds);
  const open = openPart(viewport, inset);
  const zoom = Math.max(
    0.0001,
    Math.min(
      (open.width - padding * 2) / Math.max(box.right - box.left, 0.0001),
      (open.height - padding * 2) / Math.max(box.bottom - box.top, 0.0001),
    ),
  );
  // Centre the drawn box itself in the open part: raised edges make it sit higher on screen than its ground centre
  return panBy(
    {...unit, zoom},
    (-(box.left + box.right) / 2) * zoom - inset.right / 2,
    (-(box.top + box.bottom) / 2) * zoom - inset.bottom / 2,
  );
};

// Keeps the centre of the view over the map, so it can never be dragged away and lost
export const clampView = (view: IsoView, bounds: Bounds, minZoom: number, maxZoom: number): IsoView => ({
  ...view,
  centerX: Math.min(bounds.maxX, Math.max(bounds.minX, view.centerX)),
  centerY: Math.min(bounds.maxY, Math.max(bounds.minY, view.centerY)),
  zoom: Math.min(maxZoom, Math.max(minZoom, view.zoom)),
});

// Grid lines run diagonally on screen, so each arrow key moves the keyboard cursor one cell along the diagonal that
// turns clockwise from it: right goes down-right, down goes down-left, left goes up-left and up goes up-right. The
// four arrows then reach every cell, and each keeps its screen direction whichever way the view is turned.
const ARROWS: Record<string, ScreenPoint> = {
  ArrowDown: {x: -1, y: 1},
  ArrowLeft: {x: -1, y: -1},
  ArrowRight: {x: 1, y: 1},
  ArrowUp: {x: 1, y: -1},
};

export const arrowStep = (key: string, rotation: Rotation): GroundPoint | null => {
  const wanted = ARROWS[key];
  if (!wanted) return null;
  const {right, toward} = basis(rotation);
  const steps: GroundPoint[] = [
    {x: 1, y: 0},
    {x: -1, y: 0},
    {x: 0, y: 1},
    {x: 0, y: -1},
  ];
  // A step's screen direction: `right` measures how far it moves right, `toward` how far it moves down
  const score = (step: GroundPoint) =>
    (step.x * right.x + step.y * right.y) * wanted.x + (step.x * toward.x + step.y * toward.y) * wanted.y;
  return steps.reduce((best, step) => (score(step) > score(best) ? step : best));
};

export const PROJECTION = {COS, SIN};
