import {basis, IsoView, Rotation} from '../projection';

import {sameSunPose, sunPose} from './sun';

// The region the plot scene asks shadows to cover: its sixteen tiles and a tile of margin
const PLOT = {maxX: 17, maxY: 17, minX: -1, minY: -1};
const MAP_SIZE = 2048;
const VIEWPORT = {height: 560, width: 900};

const view = (over: Partial<IsoView> = {}): IsoView => ({centerX: 8, centerY: 8, rotation: 0, zoom: 30, ...over});
const pose = (over: Partial<IsoView> = {}) => sunPose(view(over), VIEWPORT, PLOT, MAP_SIZE);

test('panning while the whole plot is on screen leaves the sun and its shadows where they are', () => {
  const fitted = pose();
  expect(sameSunPose(fitted, pose({centerX: 8.4, centerY: 7.7}))).toBe(true);
  expect(sameSunPose(fitted, pose({centerX: 3, centerY: 12, zoom: 36}))).toBe(true);
  expect(fitted.centerX).toBeCloseTo(8);
  expect(fitted.centerY).toBeCloseTo(8);
});

test('zoomed in, the shadowed square follows the view in whole shadow-map texels', () => {
  const near = pose({zoom: 130});
  const texel = (near.radius * 2) / MAP_SIZE;
  const start = pose({centerX: near.centerX, centerY: near.centerY, zoom: 130});
  expect(sameSunPose(start, pose({centerX: near.centerX + texel / 4, centerY: near.centerY, zoom: 130}))).toBe(true);
  const moved = pose({centerX: near.centerX + texel * 3, centerY: near.centerY, zoom: 130});
  expect(sameSunPose(start, moved)).toBe(false);
  expect(moved.centerX - start.centerX).toBeCloseTo(texel * 3);
  expect(sameSunPose(start, pose({centerX: near.centerX, centerY: near.centerY, zoom: 140}))).toBe(false);
});

test('the sun stays above the upper left of the screen whichever way the view is turned', () => {
  const poses = ([0, 1, 2, 3] as Rotation[]).map((rotation) => {
    const placed = pose({rotation});
    const {right, toward} = basis(rotation);
    const across = placed.x - placed.centerX;
    const along = placed.z - placed.centerY;
    expect(placed.y).toBeGreaterThan(0);
    expect(across * right.x + along * right.y).toBeLessThan(0);
    expect(across * toward.x + along * toward.y).toBeLessThan(0);
    return placed;
  });
  poses.forEach((placed, index) => expect(sameSunPose(poses[(index + 1) % 4], placed)).toBe(false));
});

test('a sun that has not been placed yet always counts as moved', () => {
  expect(sameSunPose(null, pose())).toBe(false);
});
