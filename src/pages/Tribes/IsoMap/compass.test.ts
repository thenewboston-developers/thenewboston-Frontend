import {FrameSize, ScreenPoint} from '../mapGeometry';

import {COMPASS_PLATE, compassPoint, Side, SideLabel, sideLabels, SIDES} from './compass';
import {Bounds, fitBounds, IsoView, panBy, project, Rotation} from './projection';

const BOUNDS: Bounds = {maxH: 1.6, maxX: 16, maxY: 16, minH: -0.94, minX: 0, minY: 0};
const FRAME = {height: 450, width: 600};
const ROTATIONS: Rotation[] = [0, 1, 2, 3];
// The slope of every tile line on screen, in radians
const DIAGONAL = Math.atan(0.5);
// What the letters keep to, as the map sets them: this far from the plot, this much room along a side, and this far
// inside the frame and from the compass
const GAP = 15;
const MARGIN = 14;
const ROOM = 18;
// The corner of the frame the compass keeps to itself: left of `x` and above `y`
const CORNER = {
  x: COMPASS_PLATE.left + COMPASS_PLATE.width + MARGIN,
  y: COMPASS_PLATE.top + COMPASS_PLATE.height + MARGIN,
};
// The two corners of each side, and the way out of the plot through it
const CORNERS: Record<Side, {from: [number, number]; out: [number, number]; to: [number, number]}> = {
  east: {from: [16, 0], out: [1, 0], to: [16, 16]},
  north: {from: [0, 0], out: [0, -1], to: [16, 0]},
  south: {from: [0, 16], out: [0, 1], to: [16, 16]},
  west: {from: [0, 0], out: [-1, 0], to: [0, 16]},
};

const fitted = (rotation: Rotation = 0) => fitBounds(FRAME, BOUNDS, 28, rotation);
const marked = (view: IsoView, frame: FrameSize = FRAME, open: FrameSize = frame) =>
  Object.fromEntries(sideLabels(view, frame, BOUNDS, open).map((label) => [label.side, label])) as Partial<
    Record<Side, SideLabel>
  >;
const middle = (view: IsoView, frame: FrameSize = FRAME) => project(view, frame, 8, 8);
// Where a step out of the plot through a side leads on screen
const outward = (view: IsoView, side: Side): ScreenPoint => {
  const [x, y] = CORNERS[side].out;
  const there = project(view, FRAME, 8 + x, 8 + y);
  return {x: there.x - middle(view).x, y: there.y - middle(view).y};
};
// A side's edge as drawn at a height, and how far a point lies from it: the way out of the plot counts as positive
const offset = (view: IsoView, side: Side, h: number, point: ScreenPoint, frame: FrameSize = FRAME) => {
  const {from, to} = CORNERS[side];
  const start = project(view, frame, from[0], from[1], h);
  const end = project(view, frame, to[0], to[1], h);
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
// The height a side's letter is set against: the foot of the cut earth at the front, the tallest thing at the back
const anchor = (view: IsoView, side: Side) => (outward(view, side).y > 0 ? BOUNDS.minH! : BOUNDS.maxH!);

test('marks the four sides of a fitted plot: north and west at the back, south and east at the front', () => {
  const view = fitted();
  const letters = marked(view);
  const centre = middle(view);
  expect(Object.keys(letters).sort()).toEqual([...SIDES].sort());
  // Rows count south and columns count east, so the first row is the north side: it runs down to the right from the
  // corner at the top of the screen
  expect(letters.north!.x).toBeGreaterThan(centre.x);
  expect(letters.north!.y).toBeLessThan(centre.y);
  expect(letters.west!.x).toBeLessThan(centre.x);
  expect(letters.west!.y).toBeLessThan(centre.y);
  expect(letters.south!.x).toBeLessThan(centre.x);
  expect(letters.south!.y).toBeGreaterThan(centre.y);
  expect(letters.east!.x).toBeGreaterThan(centre.x);
  expect(letters.east!.y).toBeGreaterThan(centre.y);
});

test.each(ROTATIONS)('keeps every letter beside its own side when the view is turned (rotation %i)', (rotation) => {
  const view = fitted(rotation);
  const letters = marked(view);
  const centre = middle(view);
  SIDES.forEach((side) => {
    const letter = letters[side]!;
    const out = outward(view, side);
    expect((letter.x - centre.x) * out.x + (letter.y - centre.y) * out.y).toBeGreaterThan(0);
    // A side that faces the camera has its letter below the cut earth; one at the back has it above whatever may stand
    // along it. Either way the letter is the same small step clear of the plot as drawn, at the middle of its side.
    const at = offset(view, side, anchor(view, side), letter);
    expect(at.across).toBeCloseTo(GAP);
    expect(at.share).toBeCloseTo(0.5);
  });
});

test('moves north one side round the plot with every quarter turn', () => {
  const corners = ROTATIONS.map((rotation) => {
    const view = fitted(rotation);
    const north = marked(view).north!;
    return `${north.y < middle(view).y ? 'top' : 'bottom'} ${north.x < middle(view).x ? 'left' : 'right'}`;
  });
  expect(corners).toEqual(['top right', 'top left', 'bottom left', 'bottom right']);
});

test('keeps a letter on the part of its side the frame shows', () => {
  // Zoomed in on the plot's east: the middle of the north side is above the frame, and its east end is in it
  const view: IsoView = {...fitted(), centerX: 14, centerY: 6, zoom: fitted().zoom * 2};
  expect(project(view, FRAME, 8, 0, BOUNDS.maxH).y).toBeLessThan(0);
  const {north} = marked(view);
  expect(north).toBeDefined();
  // Still beside its side and clear of it, as near the middle of the side as the frame allows
  const at = offset(view, 'north', BOUNDS.maxH!, north!);
  expect(at.across).toBeCloseTo(GAP);
  expect(at.share).toBeGreaterThan(0.5);
  expect(at.share).toBeLessThan(1);
  expect(north!.y).toBeCloseTo(MARGIN + (ROOM / 2) * Math.sin(DIAGONAL));
});

test('keeps a letter left of a column of buttons at the right of the frame', () => {
  // Turned once and zoomed in just north of the plot's north-west corner, the north side runs up to the right and
  // leaves the frame through its right edge
  const view: IsoView = {...fitted(1), centerX: 0, centerY: -2, zoom: fitted(1).zoom * 2};
  // The buttons take 48 pixels of the frame. In a frame without them the letter stands in that strip
  const open = {height: FRAME.height, width: FRAME.width - 48};
  expect(marked(view).north!.x).toBeGreaterThan(open.width);
  const beside = marked(view, FRAME, open).north!;
  expect(beside.x).toBeCloseTo(open.width - MARGIN - (ROOM / 2) * Math.cos(DIAGONAL));
  expect(offset(view, 'north', BOUNDS.maxH!, beside).across).toBeCloseTo(GAP);
});

test('moves a letter along its side, out from under the compass', () => {
  // A phone's frame, with a row of buttons along its bottom: the middle of the west side is just under the compass
  const phone = {height: 281, width: 317};
  const open = {height: phone.height - 60, width: phone.width};
  const view = fitBounds(phone, BOUNDS, 28, 0, {bottom: 60, right: 0});
  const natural = project(view, phone, 0, 8, BOUNDS.maxH);
  expect(natural.x).toBeLessThan(CORNER.x);
  expect(natural.y).toBeLessThan(CORNER.y);
  const west = marked(view, phone, open).west!;
  // It stands just past the compass's corner, still beside its own side, and the other three stay where they were
  expect(west.x).toBeCloseTo(CORNER.x);
  expect(west.y).toBeLessThan(CORNER.y);
  const at = offset(view, 'west', BOUNDS.maxH!, west, phone);
  expect(at.across).toBeCloseTo(GAP);
  expect(Math.abs(at.share - 0.5) * at.length).toBeLessThan(12);
  (['north', 'east', 'south'] as Side[]).forEach((side) =>
    expect(offset(view, side, anchor(view, side), marked(view, phone, open)[side]!, phone).share).toBeCloseTo(0.5),
  );
});

test('leaves a side unmarked when the compass covers all the frame shows of it', () => {
  const view = fitted();
  const west = marked(view).west!;
  // The plot moved up and to the left until the west side only crosses the frame's top left corner, under the compass
  const under = panBy(view, 50 - west.x, 32 - west.y);
  expect(marked(under).west).toBeUndefined();
  // Moved a little less far, the side shows below the compass, and its letter stands there
  const lower = panBy(view, 50 - west.x, 92 - west.y);
  const below = marked(lower).west!;
  expect(below.x < CORNER.x && below.y < CORNER.y).toBe(false);
  expect(offset(lower, 'west', BOUNDS.maxH!, below).across).toBeCloseTo(GAP);
});

test('shows a letter only where the frame has room for it beside its side, clear of the compass', () => {
  const steps = [0, 4, 8, 12, 16];
  let hidden = 0;
  let shown = 0;
  ROTATIONS.forEach((rotation) =>
    [1, 2, 4].forEach((factor) =>
      steps.forEach((centerX) =>
        steps.forEach((centerY) => {
          const view: IsoView = {centerX, centerY, rotation, zoom: fitted().zoom * factor};
          const letters = marked(view);
          SIDES.forEach((side) => {
            const letter = letters[side];
            hidden += letter ? 0 : 1;
            shown += letter ? 1 : 0;
            if (!letter) return;
            // Inside the frame, and not in the compass's corner of it
            expect(letter.x).toBeGreaterThanOrEqual(MARGIN - 1e-6);
            expect(letter.x).toBeLessThanOrEqual(FRAME.width - MARGIN + 1e-6);
            expect(letter.y).toBeGreaterThanOrEqual(MARGIN - 1e-6);
            expect(letter.y).toBeLessThanOrEqual(FRAME.height - MARGIN + 1e-6);
            expect(letter.x < CORNER.x - 1e-6 && letter.y < CORNER.y - 1e-6).toBe(false);
            // Beside its own side, clear of the plot, and between the side's corners
            const at = offset(view, side, anchor(view, side), letter);
            expect(at.across).toBeCloseTo(GAP);
            expect(at.share * at.length).toBeGreaterThanOrEqual(ROOM / 2 - 1e-6);
            expect((1 - at.share) * at.length).toBeGreaterThanOrEqual(ROOM / 2 - 1e-6);
          });
        }),
      ),
    ),
  );
  // The views above show some sides whole, some in part and some not at all
  expect(shown).toBeGreaterThan(100);
  expect(hidden).toBeGreaterThan(100);
});

test('leaves every side unmarked far in on the middle of the plot, and on a plot drawn smaller than a letter', () => {
  expect(sideLabels({centerX: 8, centerY: 8, rotation: 0, zoom: 130}, FRAME, BOUNDS)).toEqual([]);
  expect(sideLabels({centerX: 8, centerY: 8, rotation: 0, zoom: 1}, FRAME, BOUNDS)).toEqual([]);
});

test.each(ROTATIONS)(
  'lays the compass flat on the ground, with north where the rows lead (rotation %i)',
  (rotation) => {
    const view = fitted(rotation);
    const here = project(view, FRAME, 8, 8);
    // A step toward each side on the ground is the same step on the compass, at the compass's own scale
    SIDES.forEach((side) => {
      const [x, y] = CORNERS[side].out;
      const there = project(view, FRAME, 8 + x, 8 + y);
      const point = compassPoint(side, rotation);
      expect(point.x).toBeCloseTo((there.x - here.x) / view.zoom);
      expect(point.y).toBeCloseTo((there.y - here.y) / view.zoom);
      // On the oval the camera makes of a circle on the ground: half as tall as it is wide
      expect(point.x ** 2 + (point.y * 2) ** 2).toBeCloseTo(1);
    });
    // Opposite directions face each other, and no direction is straight up: the compass's axes run diagonally, the
    // way the plot's sides do
    expect(compassPoint('south', rotation).x).toBeCloseTo(-compassPoint('north', rotation).x);
    expect(compassPoint('west', rotation).y).toBeCloseTo(-compassPoint('east', rotation).y);
    expect(Math.abs(compassPoint('north', rotation).y / compassPoint('north', rotation).x)).toBeCloseTo(0.5);
  },
);
