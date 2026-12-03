import {NO_INSET} from '../mapGeometry';

import {pickAt, pickBox, pickCell, PickGrid, pickTarget} from './picking';
import {
  arrowStep,
  basis,
  cameraDirection,
  clampView,
  fitBounds,
  IsoView,
  panBy,
  project,
  Rotation,
  screenBox,
  unproject,
  zoomAt,
} from './projection';

const viewport = {height: 600, width: 800};
const ROTATIONS: Rotation[] = [0, 1, 2, 3];
const flat = (columns: number, rows: number, height = 0): PickGrid => ({
  columns,
  heightAt: () => height,
  maxHeight: height,
  minHeight: height,
  rows,
});
// Where a point inside a cell is drawn, for clicking it the way a player would
const screenOf = (view: IsoView, x: number, y: number, h = 0) => project(view, viewport, x, y, h);

describe('projection', () => {
  test('draws a cell as a 2:1 diamond with columns running down-right and rows down-left', () => {
    const view: IsoView = {centerX: 0, centerY: 0, rotation: 0, zoom: 10};
    const origin = screenOf(view, 0, 0);
    const column = screenOf(view, 1, 0);
    const row = screenOf(view, 0, 1);
    expect(column.x - origin.x).toBeCloseTo(10 * Math.SQRT1_2);
    expect(column.y - origin.y).toBeCloseTo(5 * Math.SQRT1_2);
    expect(row.x - origin.x).toBeCloseTo(-10 * Math.SQRT1_2);
    expect(row.y - origin.y).toBeCloseTo(5 * Math.SQRT1_2);
    const corners = [screenOf(view, 3, 4), screenOf(view, 4, 4), screenOf(view, 4, 5), screenOf(view, 3, 5)];
    const width = Math.max(...corners.map((p) => p.x)) - Math.min(...corners.map((p) => p.x));
    const height = Math.max(...corners.map((p) => p.y)) - Math.min(...corners.map((p) => p.y));
    expect(width / height).toBeCloseTo(2);
  });

  test('raises points straight up the screen', () => {
    const view: IsoView = {centerX: 5, centerY: 5, rotation: 0, zoom: 20};
    const ground = screenOf(view, 2, 3, 0);
    const raised = screenOf(view, 2, 3, 1);
    expect(raised.x).toBeCloseTo(ground.x);
    expect(ground.y - raised.y).toBeCloseTo(20 * Math.cos(Math.PI / 6));
  });

  test.each(ROTATIONS)('unprojects every pixel back to the ground point drawn there (rotation %i)', (rotation) => {
    const view: IsoView = {centerX: 31.5, centerY: 12.25, rotation, zoom: 23.7};
    [
      [0, 0, 0],
      [17.2, 3.9, 0],
      [70.5, 35.5, 0.25],
      [-3, 40, 1.5],
    ].forEach(([x, y, h]) => {
      const pixel = screenOf(view, x, y, h);
      const back = unproject(view, viewport, pixel.x, pixel.y, h);
      expect(back.x).toBeCloseTo(x, 9);
      expect(back.y).toBeCloseTo(y, 9);
    });
  });

  test('keeps the basis right-handed so the camera agrees with three.js lookAt', () => {
    ROTATIONS.forEach((rotation) => {
      const {right, toward} = basis(rotation);
      expect(right.x * toward.x + right.y * toward.y).toBeCloseTo(0);
      // three.js: right = normalize(up × backward) with backward = (cos·toward.x, sin, cos·toward.y)
      const backward = cameraDirection(rotation);
      const length = Math.hypot(backward.z, backward.x);
      expect(backward.z / length).toBeCloseTo(right.x);
      expect(-backward.x / length).toBeCloseTo(right.y);
    });
  });

  test('zooms toward the pointer without moving the ground under it', () => {
    const view: IsoView = {centerX: 10, centerY: 8, rotation: 1, zoom: 12};
    const before = unproject(view, viewport, 610, 140);
    const zoomed = zoomAt(view, viewport, 610, 140, 48);
    const after = unproject(zoomed, viewport, 610, 140);
    expect(zoomed.zoom).toBe(48);
    expect(after.x).toBeCloseTo(before.x, 9);
    expect(after.y).toBeCloseTo(before.y, 9);
  });

  test('pans so the ground follows the drag', () => {
    const view: IsoView = {centerX: 4, centerY: 9, rotation: 2, zoom: 30};
    const grabbed = unproject(view, viewport, 300, 200);
    const moved = panBy(view, 57, -21);
    const released = unproject(moved, viewport, 357, 179);
    expect(released.x).toBeCloseTo(grabbed.x, 9);
    expect(released.y).toBeCloseTo(grabbed.y, 9);
  });

  test.each(ROTATIONS)('fits a raised map inside the viewport, centred (rotation %i)', (rotation) => {
    const bounds = {maxH: 0.6, maxX: 72, maxY: 36, minH: -0.4, minX: 0, minY: 0};
    const view = fitBounds(viewport, bounds, 20, rotation);
    const points = [0, 72].flatMap((x) => [0, 36].flatMap((y) => [-0.4, 0.6].map((h) => screenOf(view, x, y, h))));
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    expect(Math.min(...xs)).toBeGreaterThanOrEqual(19.999);
    expect(Math.max(...xs)).toBeLessThanOrEqual(780.001);
    expect(Math.min(...ys)).toBeGreaterThanOrEqual(19.999);
    expect(Math.max(...ys)).toBeLessThanOrEqual(580.001);
    // One axis touches the padding and the drawing is centred on both
    expect(Math.min(...xs) + Math.max(...xs)).toBeCloseTo(800);
    expect(Math.min(...ys) + Math.max(...ys)).toBeCloseTo(600);
    expect(Math.min(Math.min(...xs) - 20, Math.min(...ys) - 20)).toBeCloseTo(0);
  });

  test.each(ROTATIONS)('measures the screen box the whole map is drawn in (rotation %i)', (rotation) => {
    const bounds = {maxH: 1.6, maxX: 16, maxY: 16, minH: -0.94, minX: 0, minY: 0};
    const fitted = fitBounds(viewport, bounds, 20, rotation);
    const box = screenBox(fitted, viewport, bounds);
    // Fitted, the plot lies inside the padding and touches it at the sides
    expect(box.left).toBeCloseTo(20);
    expect(box.right).toBeCloseTo(780);
    expect(box.top).toBeGreaterThanOrEqual(19.999);
    expect(box.bottom).toBeLessThanOrEqual(580.001);
    // Zoomed in on the middle, it runs past the frame at the top and the bottom as well
    const near = screenBox(zoomAt(fitted, viewport, 400, 300, fitted.zoom * 3), viewport, bounds);
    expect(near.left).toBeLessThan(0);
    expect(near.right).toBeGreaterThan(800);
    expect(near.top).toBeLessThan(0);
    expect(near.bottom).toBeGreaterThan(600);
  });

  test.each(ROTATIONS)(
    'fits the whole map in the part of the viewport the buttons leave open, centred there (rotation %i)',
    (rotation) => {
      const padding = 28;
      const plot = {maxX: 16, maxY: 16, minX: 0, minY: 0};
      const layouts = [
        // A column of buttons along the right, where the width is the tighter limit
        {inset: {bottom: 0, right: 48}, size: viewport, tight: 'left'},
        // A row of buttons along the bottom of a wide viewport, where the height is
        {inset: {bottom: 56, right: 0}, size: {height: 400, width: 800}, tight: 'top'},
      ] as const;
      layouts.forEach(({inset, size, tight}) => {
        const open = {height: size.height - inset.bottom, width: size.width - inset.right};
        // A flat plot, and one with raised land and a sunken sea floor
        [plot, {...plot, maxH: 1.6, minH: -0.94}].forEach((bounds) => {
          const box = screenBox(fitBounds(size, bounds, padding, rotation, inset), size, bounds);
          // Inside the open part with the padding to spare, and centred there
          expect(box.left).toBeGreaterThanOrEqual(padding - 1e-6);
          expect(box.top).toBeGreaterThanOrEqual(padding - 1e-6);
          expect(box.right).toBeLessThanOrEqual(open.width - padding + 1e-6);
          expect(box.bottom).toBeLessThanOrEqual(open.height - padding + 1e-6);
          expect((box.left + box.right) / 2).toBeCloseTo(open.width / 2, 6);
          expect((box.top + box.bottom) / 2).toBeCloseTo(open.height / 2, 6);
          // Just the padding to spare along the tighter limit
          expect(box[tight]).toBeCloseTo(padding, 6);
          // Leaving the inset out is the same as an inset of nothing
          expect(fitBounds(size, bounds, padding, rotation)).toEqual(
            fitBounds(size, bounds, padding, rotation, NO_INSET),
          );
        });
      });
    },
  );

  test('keeps the view over the map and within the zoom range', () => {
    const view = clampView(
      {centerX: -9, centerY: 99, rotation: 0, zoom: 900},
      {maxX: 16, maxY: 16, minX: 0, minY: 0},
      4,
      80,
    );
    expect(view).toEqual({centerX: 0, centerY: 16, rotation: 0, zoom: 80});
  });

  test.each(ROTATIONS)('moves the keyboard cursor in each arrow’s screen direction (rotation %i)', (rotation) => {
    const view: IsoView = {centerX: 8, centerY: 8, rotation, zoom: 30};
    const start = screenOf(view, 8.5, 8.5);
    const moved = (key: string) => {
      const step = arrowStep(key, rotation)!;
      return screenOf(view, 8.5 + step.x, 8.5 + step.y);
    };
    expect(moved('ArrowRight').x).toBeGreaterThan(start.x);
    expect(moved('ArrowRight').y).toBeGreaterThan(start.y);
    expect(moved('ArrowDown').x).toBeLessThan(start.x);
    expect(moved('ArrowDown').y).toBeGreaterThan(start.y);
    expect(moved('ArrowLeft').x).toBeLessThan(start.x);
    expect(moved('ArrowLeft').y).toBeLessThan(start.y);
    expect(moved('ArrowUp').x).toBeGreaterThan(start.x);
    expect(moved('ArrowUp').y).toBeLessThan(start.y);
    expect(arrowStep('Enter', rotation)).toBeNull();
  });
});

describe('picking', () => {
  test.each(ROTATIONS)('picks the cell under every pixel of a flat map (rotation %i)', (rotation) => {
    const view: IsoView = {centerX: 8, centerY: 8, rotation, zoom: 32};
    const grid = flat(16, 16);
    for (let x = 0; x < 16; x += 3) {
      for (let y = 0; y < 16; y += 2) {
        [
          [0.5, 0.5],
          [0.02, 0.5],
          [0.98, 0.98],
          [0.5, 0.03],
        ].forEach(([u, v]) => {
          const pixel = screenOf(view, x + u, y + v);
          expect(pickCell(view, viewport, pixel.x, pixel.y, grid)).toMatchObject({face: 'top', x, y});
        });
      }
    }
  });

  test('picks nothing off the edge of the map', () => {
    const view: IsoView = {centerX: 8, centerY: 8, rotation: 0, zoom: 32};
    const outside = screenOf(view, -0.5, 4.5);
    expect(pickCell(view, viewport, outside.x, outside.y, flat(16, 16))).toBeNull();
  });

  test('picks raised land, including its cliff, ahead of the lower sea behind it', () => {
    // A single raised land cell at (5, 5) in a sea
    const grid: PickGrid = {
      columns: 10,
      heightAt: (x, y) => (x === 5 && y === 5 ? 0.5 : 0),
      maxHeight: 0.5,
      minHeight: 0,
      rows: 10,
    };
    const view: IsoView = {centerX: 5, centerY: 5, rotation: 0, zoom: 40};
    const top = screenOf(view, 5.5, 5.5, 0.5);
    expect(pickCell(view, viewport, top.x, top.y, grid)).toMatchObject({face: 'top', x: 5, y: 5});
    // The middle of the south-east cliff face, which hides sea cells (5, 6) and (6, 5) behind it
    const cliff = screenOf(view, 6, 6, 0.2);
    expect(pickCell(view, viewport, cliff.x, cliff.y, grid)).toMatchObject({face: 'side', x: 5, y: 5});
    // The sea in front of the cliff is still the sea
    const front = screenOf(view, 6.5, 6.5, 0);
    expect(pickCell(view, viewport, front.x, front.y, grid)).toMatchObject({x: 6, y: 6});
    // The raised land hides the near half of the sea cell behind it, but the far half stays visible and pickable
    const hidden = screenOf(view, 4.5, 4.5, 0);
    expect(pickCell(view, viewport, hidden.x, hidden.y, grid)).toMatchObject({face: 'top', x: 5, y: 5});
    const behind = screenOf(view, 4.1, 4.1, 0);
    expect(pickCell(view, viewport, behind.x, behind.y, grid)).toMatchObject({face: 'top', x: 4, y: 4});
  });

  test.each(ROTATIONS)('round-trips the exact point on uneven terrain (rotation %i)', (rotation) => {
    const heights = (x: number, y: number) => ((x * 7 + y * 3) % 5) * 0.03;
    const grid: PickGrid = {columns: 16, heightAt: heights, maxHeight: 0.12, minHeight: 0, rows: 16};
    const view: IsoView = {centerX: 8, centerY: 8, rotation, zoom: 50};
    for (let x = 1; x < 15; x += 2) {
      for (let y = 1; y < 15; y += 3) {
        const pixel = screenOf(view, x + 0.5, y + 0.5, heights(x, y));
        const hit = pickCell(view, viewport, pixel.x, pixel.y, grid)!;
        expect([hit.x, hit.y]).toEqual([x, y]);
        expect(hit.point.x).toBeCloseTo(x + 0.5, 6);
        expect(hit.point.y).toBeCloseTo(y + 0.5, 6);
      }
    }
  });

  test('lets the ground behind a tall building be picked through it', () => {
    const view: IsoView = {centerX: 8, centerY: 8, rotation: 0, zoom: 40};
    const tower = {base: 0, id: 7, size: 2, top: 3, x: 8, y: 8};
    // A tile two rows behind the tower, hidden by it on screen
    const hidden = screenOf(view, 7.5, 7.5, 0);
    expect(pickBox(view, viewport, hidden.x, hidden.y, [tower])).toMatchObject({id: 7});
    expect(pickCell(view, viewport, hidden.x, hidden.y, flat(16, 16))).toMatchObject({x: 7, y: 7});
    // When objects take part, the tower is in front of that ground
    expect(pickAt(view, viewport, hidden.x, hidden.y, flat(16, 16), [tower]).object).toMatchObject({id: 7});
    // Its own footprint is under it; the tile in front of it is not covered
    const front = screenOf(view, 10.5, 10.5, 0);
    expect(pickAt(view, viewport, front.x, front.y, flat(16, 16), [tower])).toMatchObject({
      cell: {x: 10, y: 10},
      object: null,
    });
    // A press there chooses the tile, with the tower drawn in front of it
    expect(pickTarget(view, viewport, hidden.x, hidden.y, flat(16, 16), [tower])).toMatchObject({
      cell: {x: 7, y: 7},
      objectId: 7,
    });
    expect(pickTarget(view, viewport, front.x, front.y, flat(16, 16), [tower])).toMatchObject({
      cell: {x: 10, y: 10},
      objectId: null,
    });
  });

  test('chooses a tall object in the back row from the part of it drawn over the background', () => {
    const view: IsoView = {centerX: 8, centerY: 8, rotation: 0, zoom: 32};
    const grid = flat(16, 16);
    const tower = {base: 0, id: 41, size: 2, top: 1.4, x: 7, y: 0};
    // High on the tower's back wall, drawn above the plot's far edge where no tile lies under the pointer
    const wall = screenOf(view, 8, 0.2, 1.3);
    expect(pickCell(view, viewport, wall.x, wall.y, grid)).toBeNull();
    expect(pickTarget(view, viewport, wall.x, wall.y, grid, [tower])).toEqual({
      cell: {x: 7, y: 0},
      objectId: 41,
      point: {h: 0, x: 8, y: 1},
    });
    // Without objects there is nothing to choose there
    expect(pickTarget(view, viewport, wall.x, wall.y, grid)).toBeNull();
    // Off the plot and away from every object, nothing is chosen either
    const outside = screenOf(view, -0.5, 4.5);
    expect(pickTarget(view, viewport, outside.x, outside.y, grid, [tower])).toBeNull();
    // Over the ground, the pointer still chooses the exact point under it
    const ground = screenOf(view, 3.25, 5.75);
    const target = pickTarget(view, viewport, ground.x, ground.y, grid, [tower])!;
    expect(target).toMatchObject({cell: {x: 3, y: 5}, objectId: null});
    expect(target.point.x).toBeCloseTo(3.25, 6);
    expect(target.point.y).toBeCloseTo(5.75, 6);
  });
});
