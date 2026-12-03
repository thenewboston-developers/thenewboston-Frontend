// The four sides of a plot by compass direction. A plot's tiles count the way the world map counts its plots: columns
// run east and rows run south. So the side along the first row is the north side, whichever way the view is turned.
//
// The plot is drawn as a diamond, with a corner at the top of the screen instead of a side, so nothing on screen says
// which way is up. The map therefore shows a compass in a corner of its frame, and marks each side of the plot faintly
// with the compass's letter for it. A letter stands beside its side, just clear of the plot, and stays on the part of
// its side the frame shows for as long as there is room for it there. The compass is always there, also when the view
// is too far in to show any side.

import {clamp, FrameSize, ScreenPoint} from '../mapGeometry';

import {basis, Bounds, GroundPoint, IsoView, project, PROJECTION, Rotation} from './projection';

export type Side = 'east' | 'north' | 'south' | 'west';

export interface SideLabel {
  side: Side;
  // Where the middle of the letter goes
  x: number;
  y: number;
}

// The compass's plate, at the top left of the map's frame
export const COMPASS_PLATE = {height: 42, left: 12, top: 12, width: 68};
export const SIDE_LETTERS: Record<Side, string> = {east: 'E', north: 'N', south: 'S', west: 'W'};
export const SIDES: Side[] = ['north', 'east', 'south', 'west'];

// From the edge of the plot to the middle of the letter beside it
const GAP = 15;
// How near a letter may come to the edge of the frame, and to the compass
const MARGIN = 14;
// The room a letter takes along its side
const ROOM = 18;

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

// The corner of the frame the compass keeps to itself: everything left of `x` that is also above `y`
const COMPASS_CORNER = {
  x: COMPASS_PLATE.left + COMPASS_PLATE.width + MARGIN,
  y: COMPASS_PLATE.top + COMPASS_PLATE.height + MARGIN,
};

// Where a compass that lies flat on the ground has each direction, as the camera draws it: a step of one unit from
// the compass's middle, `x` to the right and `y` down. The four of them stand on the 2:1 oval the camera makes of a
// circle on the ground, and the lines between opposite ones run the way the plot's sides do.
export const compassPoint = (side: Side, rotation: Rotation): ScreenPoint => onScreen(OUTWARD[side], rotation);

// Where each side's letter goes. `open` is the part of the frame the map's buttons leave open, which starts at the
// frame's top left. A side with no room for its letter in that part, clear of the compass, goes unmarked.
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
    // The letter stays clear of the plot as it is drawn. A side that faces the camera shows the cut earth beneath it,
    // so its letter goes below that. Whatever stands along a side at the back rises over that side's edge on screen,
    // so its letter goes above the tallest thing the plot makes room for.
    const h = (outward.y > 0 ? bounds.minH : bounds.maxH) ?? 0;
    const start = project(view, viewport, from.x, from.y, h);
    const end = project(view, viewport, to.x, to.y, h);
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    if (length < ROOM) return [];
    const along = {x: (end.x - start.x) / length, y: (end.y - start.y) / length};
    // Square to the side on screen, on the side of it that leads away from the plot
    const away = Math.sign(-along.y * outward.x + along.x * outward.y) || 1;
    const shift = {x: -along.y * away * GAP, y: along.x * away * GAP};
    const first = {x: start.x + shift.x, y: start.y + shift.y};
    const last = {x: end.x + shift.x, y: end.y + shift.y};
    const part = partInside(first, last, box);
    const half = ROOM / 2 / length;
    if (!part || part.high - part.low < half * 2) return [];
    const at = (share: number) => ({x: first.x + (last.x - first.x) * share, y: first.y + (last.y - first.y) * share});
    const clear = ({x, y}: ScreenPoint) => x >= COMPASS_CORNER.x - 1e-6 || y >= COMPASS_CORNER.y - 1e-6;
    // The middle of the side while the frame shows it, and otherwise as near to it as the frame allows
    const wanted = clamp(0.5, part.low + half, part.high - half);
    if (clear(at(wanted))) return [{side, ...at(wanted)}];
    // The compass is in the way, so the letter moves along its side to the nearest place past the compass's corner
    const past = [(COMPASS_CORNER.x - first.x) / (last.x - first.x), (COMPASS_CORNER.y - first.y) / (last.y - first.y)]
      .filter((share) => share >= part.low + half && share <= part.high - half)
      .sort((one, other) => Math.abs(one - wanted) - Math.abs(other - wanted));
    return past.length ? [{side, ...at(past[0])}] : [];
  });
};
