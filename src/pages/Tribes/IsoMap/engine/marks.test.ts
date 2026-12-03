import {IsoView, project, Rotation} from '../projection';

import {edgeReach, FRAME_LIFT, framePositions, markOrder, MarkPart, PULSE_FLOOR, pulseStrength} from './marks';

type Corner = [number, number, number];

const VIEWPORT = {height: 560, width: 900};

const triangles = (positions: number[]) => {
  const result: Corner[][] = [];
  for (let index = 0; index < positions.length; index += 9) {
    result.push([0, 3, 6].map((offset) => positions.slice(index + offset, index + offset + 3) as Corner));
  }
  return result;
};

// Twice the triangle's area seen from above, positive when it faces up
const upward = ([a, b, c]: Corner[]) => (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);

const area = (positions: number[]) => triangles(positions).reduce((sum, triangle) => sum + upward(triangle) / 2, 0);

// How wide a strip `width` tiles across shows on screen, measured square to the tile edge it lies along
const across = (view: IsoView, width: number, along: 'x' | 'y') => {
  const start = project(view, VIEWPORT, 5, 5);
  const end = along === 'x' ? project(view, VIEWPORT, 6, 5) : project(view, VIEWPORT, 5, 6);
  const side = along === 'x' ? project(view, VIEWPORT, 5, 5 + width) : project(view, VIEWPORT, 5 + width, 5);
  const length = Math.hypot(end.x - start.x, end.y - start.y);
  return Math.abs((side.x - start.x) * (end.y - start.y) - (side.y - start.y) * (end.x - start.x)) / length;
};

// How many triangles cover the ground point (x, z)
const coverage = (positions: number[], x: number, z: number) =>
  triangles(positions).filter(([a, b, c]) => {
    const side = (p: Corner, q: Corner) => (q[2] - p[2]) * (x - p[0]) - (q[0] - p[0]) * (z - p[2]);
    const signs = [side(a, b), side(b, c), side(c, a)];
    return signs.every((value) => value >= 0) || signs.every((value) => value <= 0);
  }).length;

test('frame strips face up just above the ground and cover the band inside the rectangle exactly once', () => {
  const positions = framePositions([{d: 1, h: 0, w: 2, x: 2, y: 3}], 0.1);
  const corners = triangles(positions).flat();
  expect(corners.every(([, y]) => y === FRAME_LIFT)).toBe(true);
  expect(triangles(positions).every((triangle) => upward(triangle) > 0)).toBe(true);
  // The band's area, counted once: strips that overlapped at the corners would add up to more
  expect(area(positions)).toBeCloseTo(2 * 1 - 1.8 * 0.8);
  expect(coverage(positions, 2.05, 3.05)).toBe(1);
  expect(coverage(positions, 3.95, 3.95)).toBe(1);
  expect(coverage(positions, 3.3, 3.08)).toBe(1);
  expect(coverage(positions, 3, 3.5)).toBe(0);
  expect(coverage(positions, 1.95, 3.5)).toBe(0);
});

test('a frame edge reaches the same distance past both sides of the frame it lies under', () => {
  const rects = [{d: 1, h: 0, w: 1, x: 0, y: 0}];
  const frame = framePositions(rects, 0.05);
  const edge = framePositions(rects, 0.05 + 0.03 * 2, 0.03);
  // Outside the tile, under the frame, and just inside the frame's inner side
  [-0.02, 0.02, 0.07].forEach((x) => expect(coverage(edge, x, 0.5)).toBe(1));
  expect(coverage(edge, -0.04, 0.5)).toBe(0);
  expect(coverage(edge, 0.09, 0.5)).toBe(0);
  expect(coverage(frame, -0.02, 0.5)).toBe(0);
  expect(coverage(frame, 0.07, 0.5)).toBe(0);
  expect(area(edge)).toBeCloseTo(1.06 * 1.06 - 0.84 * 0.84);
});

test('a frame wider than half its rectangle fills it rather than folding over', () => {
  const positions = framePositions([{d: 1, h: 0.5, w: 1, x: 4, y: 4}], 0.8);
  expect(triangles(positions).every((triangle) => upward(triangle) >= 0)).toBe(true);
  expect(area(positions)).toBeCloseTo(1);
  expect(coverage(positions, 4.5, 4.2)).toBe(1);
});

test('fills draw first, then the bands beneath frames, then the frames, and marks kept on top after all of them', () => {
  const parts: MarkPart[] = ['fill', 'edge', 'frame', 'footprint', 'cursor'];
  const order = [false, true].flatMap((onTop) => parts.map((part) => markOrder(part, onTop)));
  expect([...order].sort((a, b) => a - b)).toEqual(order);
  expect(new Set(order).size).toBe(order.length);
});

test('the cursor and the footprint stack over the selection however they were drawn, never on a tie', () => {
  [false, true].forEach((onTop) => {
    expect(markOrder('cursor', onTop)).toBeGreaterThan(markOrder('frame', onTop));
    expect(markOrder('footprint', onTop)).toBeGreaterThan(markOrder('frame', onTop));
    expect(markOrder('edge', onTop)).toBeLessThan(markOrder('frame', onTop));
  });
});

test('a frame band stays at least a pixel and a half wide on screen, and two device pixels, however far out', () => {
  ([0, 1, 2, 3] as Rotation[]).forEach((rotation) => {
    (['x', 'y'] as const).forEach((along) => {
      // The fitted zoom of a plot on a phone, and on a desktop
      [12.7, 34.5].forEach((zoom) => {
        const view = {centerX: 8, centerY: 8, rotation, zoom};
        expect(across(view, edgeReach(0.03, 1.5, zoom, 2), along)).toBeCloseTo(1.5, 6);
        expect(across(view, edgeReach(0.03, 1.5, zoom, 1), along)).toBeCloseTo(2, 6);
        // The band's own 0.03 tiles would show thinner than a pixel there
        expect(across(view, 0.03, along)).toBeLessThan(1);
      });
      // Zoomed right in, the band's own width in tiles is already wider than that, and it keeps it
      const close = {centerX: 8, centerY: 8, rotation, zoom: 130};
      expect(edgeReach(0.03, 1.5, close.zoom, 1)).toBe(0.03);
      expect(across(close, 0.03, along)).toBeGreaterThan(2);
    });
  });
});

test('a pulsing mark never dims below its floor', () => {
  expect(PULSE_FLOOR).toBeGreaterThanOrEqual(0.8);
  const strengths = Array.from({length: 321}, (_, index) => pulseStrength(index * 10));
  expect(Math.min(...strengths)).toBeGreaterThanOrEqual(PULSE_FLOOR - 1e-9);
  expect(Math.min(...strengths)).toBeCloseTo(PULSE_FLOOR, 2);
  expect(Math.max(...strengths)).toBeCloseTo(1, 2);
  expect(Math.max(...strengths)).toBeLessThanOrEqual(1);
});
