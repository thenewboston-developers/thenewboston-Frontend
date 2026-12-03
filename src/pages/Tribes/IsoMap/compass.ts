// The four sides of a plot by compass direction. A plot's tiles count the way the world map counts its plots: columns
// run east and rows run south. So the side along the first row is the north side, whichever way the view is turned.
//
// The plot is drawn as a diamond, with a corner at the top of the screen instead of a side, so nothing on screen says
// which way is up. The map therefore writes each side's name beside it. A name runs along its side, just clear of the
// plot, and stays on the part of its side the frame shows for as long as there is room for it there.

import {clamp, FrameSize, ScreenPoint} from '../mapGeometry';

import {basis, Bounds, GroundPoint, IsoView, project, PROJECTION, Rotation} from './projection';

export type Side = 'east' | 'north' | 'south' | 'west';

export interface SideLabel {
  // How far the name turns, in degrees clockwise, to run along its side. It always reads from left to right.
  angle: number;
  side: Side;
  // Where the middle of the name goes
  x: number;
  y: number;
}

export const SIDES: Side[] = ['north', 'east', 'south', 'west'];

// From the edge of the plot to the middle of the name beside it
const GAP = 15;
// The room a name takes along its side: the longest one, with its arrow
const LENGTH = 72;
// How near the ends of a name may come to the edge of the frame
const MARGIN = 12;

// The way out of the plot through each side, on the ground
const OUTWARD: Record<Side, GroundPoint> = {
  east: {x: 1, y: 0},
  north: {x: 0, y: -1},
  south: {x: 0, y: 1},
  west: {x: -1, y: 0},
};

// The two corners a side runs between
const ends = (side: Side, {maxX, maxY, minX, minY}: Bounds): GroundPoint[] => {
  const northEast = {x: maxX, y: minY};
  const northWest = {x: minX, y: minY};
  const southEast = {x: maxX, y: maxY};
  const southWest = {x: minX, y: maxY};
  return {
    east: [northEast, southEast],
    north: [northWest, northEast],
    south: [southWest, southEast],
    west: [northWest, southWest],
  }[side];
};

// Where a ground direction points on screen: `x` to the right and `y` down, not to scale
const onScreen = (direction: GroundPoint, rotation: Rotation): ScreenPoint => {
  const {right, toward} = basis(rotation);
  return {
    x: direction.x * right.x + direction.y * right.y,
    y: (direction.x * toward.x + direction.y * toward.y) * PROJECTION.SIN,
  };
};

// The part of the line from `from` to `to` that lies in a box, as shares of the way along it; null when none does
const partInside = (
  from: ScreenPoint,
  to: ScreenPoint,
  box: {bottom: number; left: number; right: number; top: number},
) => {
  let low = 0;
  let high = 1;
  const axes = [
    {delta: to.x - from.x, max: box.right, min: box.left, start: from.x},
    {delta: to.y - from.y, max: box.bottom, min: box.top, start: from.y},
  ];
  const crosses = axes.every(({delta, max, min, start}) => {
    if (Math.abs(delta) < 1e-9) return start >= min && start <= max;
    const first = (min - start) / delta;
    const second = (max - start) / delta;
    low = Math.max(low, Math.min(first, second));
    high = Math.min(high, Math.max(first, second));
    return true;
  });
  return crosses && low <= high ? {high, low} : null;
};

// How far an arrow that points up the screen turns, in degrees clockwise, to point north across the ground
export const northBearing = (rotation: Rotation) => {
  const north = onScreen(OUTWARD.north, rotation);
  return (Math.atan2(north.x, -north.y) * 180) / Math.PI;
};

// Where each side's name goes. `open` is the part of the frame the map's buttons leave open, which starts at the
// frame's top left. A side with no room for its name in that part goes unnamed.
export const sideLabels = (
  view: IsoView,
  viewport: FrameSize,
  bounds: Bounds,
  open: FrameSize = viewport,
): SideLabel[] => {
  const box = {bottom: open.height - MARGIN, left: MARGIN, right: open.width - MARGIN, top: MARGIN};
  return SIDES.flatMap((side) => {
    const [from, to] = ends(side, bounds);
    const outward = onScreen(OUTWARD[side], view.rotation);
    // The name stays clear of the plot as it is drawn. A side that faces the camera shows the cut earth beneath it, so
    // its name goes below that. Whatever stands along a side at the back rises over that side's edge on screen, so its
    // name goes above the tallest thing the plot makes room for.
    const h = (outward.y > 0 ? bounds.minH : bounds.maxH) ?? 0;
    const start = project(view, viewport, from.x, from.y, h);
    const end = project(view, viewport, to.x, to.y, h);
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (length < LENGTH) return [];
    const along = {x: (end.x - start.x) / length, y: (end.y - start.y) / length};
    // Square to the side on screen, on the side of it that leads away from the plot
    const away = Math.sign(-along.y * outward.x + along.x * outward.y) || 1;
    const shift = {x: -along.y * away * GAP, y: along.x * away * GAP};
    const first = {x: start.x + shift.x, y: start.y + shift.y};
    const last = {x: end.x + shift.x, y: end.y + shift.y};
    const part = partInside(first, last, box);
    const half = LENGTH / 2 / length;
    if (!part || part.high - part.low < half * 2) return [];
    // The middle of the side while the frame shows it, and otherwise as near to it as the frame allows
    const share = clamp(0.5, part.low + half, part.high - half);
    let angle = (Math.atan2(along.y, along.x) * 180) / Math.PI;
    if (angle > 90) angle -= 180;
    else if (angle <= -90) angle += 180;
    return [{angle, side, x: first.x + (last.x - first.x) * share, y: first.y + (last.y - first.y) * share}];
  });
};
