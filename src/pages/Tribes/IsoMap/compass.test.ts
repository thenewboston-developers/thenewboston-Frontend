import {FrameSize, ScreenPoint} from '../mapGeometry';

import {northBearing, Side, SideLabel, sideLabels, SIDES} from './compass';
import {Bounds, fitBounds, IsoView, project, Rotation} from './projection';

const BOUNDS: Bounds = {maxH: 1.6, maxX: 16, maxY: 16, minH: -0.94, minX: 0, minY: 0};
const FRAME = {height: 450, width: 600};
const ROTATIONS: Rotation[] = [0, 1, 2, 3];
// The slope of every tile line on screen, in degrees
const DIAGONAL = (Math.atan(0.5) * 180) / Math.PI;
// What the names keep to, as the map sets them: this far from the plot, this long, and this far inside the frame
const GAP = 15;
const LENGTH = 72;
const MARGIN = 12;
// The two corners of each side, and the way out of the plot through it
const CORNERS: Record<Side, {from: [number, number]; out: [number, number]; to: [number, number]}> = {
  east: {from: [16, 0], out: [1, 0], to: [16, 16]},
  north: {from: [0, 0], out: [0, -1], to: [16, 0]},
  south: {from: [0, 16], out: [0, 1], to: [16, 16]},
  west: {from: [0, 0], out: [-1, 0], to: [0, 16]},
};

const fitted = (rotation: Rotation = 0) => fitBounds(FRAME, BOUNDS, 28, rotation);
const named = (view: IsoView, open: FrameSize = FRAME) =>
  Object.fromEntries(sideLabels(view, FRAME, BOUNDS, open).map((label) => [label.side, label])) as Partial<
    Record<Side, SideLabel>
  >;
const middle = (view: IsoView) => project(view, FRAME, 8, 8);
// Where a step out of the plot through a side leads on screen
const outward = (view: IsoView, side: Side): ScreenPoint => {
  const [x, y] = CORNERS[side].out;
  const there = project(view, FRAME, 8 + x, 8 + y);
  return {x: there.x - middle(view).x, y: there.y - middle(view).y};
};
// A side's edge as drawn at a height, and how far a point lies from it: the way out of the plot counts as positive
const offset = (view: IsoView, side: Side, h: number, point: ScreenPoint) => {
  const {from, to} = CORNERS[side];
  const start = project(view, FRAME, from[0], from[1], h);
  const end = project(view, FRAME, to[0], to[1], h);
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  const along = {x: (end.x - start.x) / length, y: (end.y - start.y) / length};
  const out = outward(view, side);
  const across = -along.y * (point.x - start.x) + along.x * (point.y - start.y);
  return {
    across: across * Math.sign(-along.y * out.x + along.x * out.y),
    length,
    // How far along the side the point lies, from 0 at one corner to 1 at the other
    share: ((point.x - start.x) * along.x + (point.y - start.y) * along.y) / length,
  };
};
// The two ends of a name on screen
const tips = (name: SideLabel) => {
  const radians = (name.angle * Math.PI) / 180;
  return [-1, 1].map((end) => ({
    x: name.x + ((end * LENGTH) / 2) * Math.cos(radians),
    y: name.y + ((end * LENGTH) / 2) * Math.sin(radians),
  }));
};

test('names the four sides of a fitted plot: north and west at the back, south and east at the front', () => {
  const view = fitted();
  const names = named(view);
  const centre = middle(view);
  expect(Object.keys(names).sort()).toEqual([...SIDES].sort());
  // Rows count south and columns count east, so the first row is the north side: it runs down to the right from the
  // corner at the top of the screen
  expect(names.north!.x).toBeGreaterThan(centre.x);
  expect(names.north!.y).toBeLessThan(centre.y);
  expect(names.west!.x).toBeLessThan(centre.x);
  expect(names.west!.y).toBeLessThan(centre.y);
  expect(names.south!.x).toBeLessThan(centre.x);
  expect(names.south!.y).toBeGreaterThan(centre.y);
  expect(names.east!.x).toBeGreaterThan(centre.x);
  expect(names.east!.y).toBeGreaterThan(centre.y);
  // Each name runs along its side and reads from left to right
  expect(names.north!.angle).toBeCloseTo(DIAGONAL);
  expect(names.south!.angle).toBeCloseTo(DIAGONAL);
  expect(names.east!.angle).toBeCloseTo(-DIAGONAL);
  expect(names.west!.angle).toBeCloseTo(-DIAGONAL);
});

test.each(ROTATIONS)('keeps every name beside its own side when the view is turned (rotation %i)', (rotation) => {
  const view = fitted(rotation);
  const names = named(view);
  const centre = middle(view);
  SIDES.forEach((side) => {
    const name = names[side]!;
    const out = outward(view, side);
    expect((name.x - centre.x) * out.x + (name.y - centre.y) * out.y).toBeGreaterThan(0);
    expect(Math.abs(name.angle)).toBeCloseTo(DIAGONAL);
    // A side that faces the camera has its name below the cut earth; one at the back has it above whatever may stand
    // along it. Either way the name is the same small step clear of the plot as drawn, at the middle of its side.
    const at = offset(view, side, out.y > 0 ? BOUNDS.minH! : BOUNDS.maxH!, name);
    expect(at.across).toBeCloseTo(GAP);
    expect(at.share).toBeCloseTo(0.5);
  });
});

test('moves north one side round the plot with every quarter turn', () => {
  const corners = ROTATIONS.map((rotation) => {
    const view = fitted(rotation);
    const north = named(view).north!;
    return `${north.y < middle(view).y ? 'top' : 'bottom'} ${north.x < middle(view).x ? 'left' : 'right'}`;
  });
  expect(corners).toEqual(['top right', 'top left', 'bottom left', 'bottom right']);
});

test('keeps a name on the part of its side the frame shows', () => {
  // Zoomed in on the plot's east: the middle of the north side is above the frame, and its east end is in it
  const view: IsoView = {...fitted(), centerX: 14, centerY: 6, zoom: fitted().zoom * 2};
  expect(project(view, FRAME, 8, 0, BOUNDS.maxH).y).toBeLessThan(0);
  const {north} = named(view);
  expect(north).toBeDefined();
  // Still along its side and clear of it, as near the middle of the side as the frame allows
  const at = offset(view, 'north', BOUNDS.maxH!, north!);
  expect(at.across).toBeCloseTo(GAP);
  expect(at.share).toBeGreaterThan(0.5);
  expect(at.share).toBeLessThan(1);
  // Its upper end stops at the frame's margin
  expect(Math.min(...tips(north!).map((tip) => tip.y))).toBeCloseTo(MARGIN);
});

test('keeps a name left of a column of buttons at the right of the frame', () => {
  // Turned once and zoomed in on the plot's north-west corner, the north side runs up to the right, out of the frame
  const view: IsoView = {...fitted(1), centerX: 0, centerY: 0, zoom: fitted(1).zoom * 2};
  const right = (name: SideLabel) => Math.max(...tips(name).map((tip) => tip.x));
  // The buttons take 48 pixels of the frame. In a frame without them the name reaches into that strip
  const open = {height: FRAME.height, width: FRAME.width - 48};
  expect(right(named(view).north!)).toBeGreaterThan(open.width - MARGIN);
  const beside = named(view, open).north!;
  expect(right(beside)).toBeCloseTo(open.width - MARGIN);
  expect(offset(view, 'north', BOUNDS.maxH!, beside).across).toBeCloseTo(GAP);
});

test('shows a name only where the frame has room for the whole of it beside its side', () => {
  const steps = [0, 4, 8, 12, 16];
  let hidden = 0;
  let shown = 0;
  ROTATIONS.forEach((rotation) =>
    [1, 2, 4].forEach((factor) =>
      steps.forEach((centerX) =>
        steps.forEach((centerY) => {
          const view: IsoView = {centerX, centerY, rotation, zoom: fitted().zoom * factor};
          const names = named(view);
          SIDES.forEach((side) => {
            const name = names[side];
            hidden += name ? 0 : 1;
            shown += name ? 1 : 0;
            if (!name) return;
            // The whole name is inside the frame
            tips(name).forEach((tip) => {
              expect(tip.x).toBeGreaterThanOrEqual(MARGIN - 1e-6);
              expect(tip.x).toBeLessThanOrEqual(FRAME.width - MARGIN + 1e-6);
              expect(tip.y).toBeGreaterThanOrEqual(MARGIN - 1e-6);
              expect(tip.y).toBeLessThanOrEqual(FRAME.height - MARGIN + 1e-6);
            });
            // It runs beside its own side, clear of the plot, and ends before the side's corners do
            const at = offset(view, side, outward(view, side).y > 0 ? BOUNDS.minH! : BOUNDS.maxH!, name);
            expect(at.across).toBeCloseTo(GAP);
            expect(at.share * at.length).toBeGreaterThanOrEqual(LENGTH / 2 - 1e-6);
            expect((1 - at.share) * at.length).toBeGreaterThanOrEqual(LENGTH / 2 - 1e-6);
          });
        }),
      ),
    ),
  );
  // The views above show some sides whole, some in part and some not at all
  expect(shown).toBeGreaterThan(100);
  expect(hidden).toBeGreaterThan(100);
});

test('leaves every side unnamed far in on the middle of the plot, and on a plot drawn smaller than a name', () => {
  expect(sideLabels({centerX: 8, centerY: 8, rotation: 0, zoom: 130}, FRAME, BOUNDS)).toEqual([]);
  expect(sideLabels({centerX: 8, centerY: 8, rotation: 0, zoom: 3}, FRAME, BOUNDS)).toEqual([]);
});

test.each(ROTATIONS)('points the north arrow the way the rows run on screen (rotation %i)', (rotation) => {
  const view = fitted(rotation);
  const here = project(view, FRAME, 8, 8);
  const north = project(view, FRAME, 8, 7);
  const bearing = (Math.atan2(north.x - here.x, here.y - north.y) * 180) / Math.PI;
  expect(northBearing(rotation)).toBeCloseTo(bearing);
  // Never straight up: north lies along the plot's east and west sides, which run diagonally
  expect(Math.abs(Math.abs(northBearing(rotation)) - 90)).toBeCloseTo(DIAGONAL);
});
