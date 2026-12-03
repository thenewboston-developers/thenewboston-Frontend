import {NO_INSET, openPart} from '../mapGeometry';

import {
  cellAt,
  clampView,
  fitView,
  FlatView,
  isBrowserShortcut,
  panBy,
  toScreen,
  touchActionFor,
  toWorld,
  zoomAround,
} from './view';

const frame = {height: 400, width: 800};
// Where the edges of the 72 by 36 world are drawn
const edges = (view: FlatView) => {
  const first = toScreen(view, frame, 0, 0);
  const last = toScreen(view, frame, 72, 36);
  return {bottom: last.y, left: first.x, right: last.x, top: first.y};
};

test('the whole world fits the frame inside its padding, centred', () => {
  const wide = {height: 500, width: 800};
  const view = fitView(wide, 72, 36, 16);
  expect(view).toEqual({x: 36, y: 18, zoom: (800 - 32) / 72});
  expect(toScreen(view, wide, 0, 0).x).toBeCloseTo(16);
  expect(toScreen(view, wide, 72, 36).x).toBeCloseTo(784);
  // The taller limit wins in a tall frame
  expect(fitView({height: 300, width: 800}, 72, 36, 0).zoom).toBeCloseTo(300 / 36);
});

test('the whole world fits the part of the frame the buttons leave open, centred there', () => {
  // A column of buttons along the right leaves 752 by 400 pixels open. The width is the tighter limit there, so the
  // world touches the padding at both sides and has more to spare above and below.
  const beside = edges(fitView(frame, 72, 36, 12, {bottom: 0, right: 48}));
  expect(beside.left).toBeCloseTo(12);
  expect(beside.right).toBeCloseTo(752 - 12);
  expect(beside.top).toBeGreaterThanOrEqual(12);
  expect(beside.top + beside.bottom).toBeCloseTo(400);
  // A row of buttons along the bottom leaves 800 by 360 pixels open, where the height is the tighter limit
  const above = edges(fitView(frame, 72, 36, 12, {bottom: 40, right: 0}));
  expect(above.top).toBeCloseTo(12);
  expect(above.bottom).toBeCloseTo(360 - 12);
  expect(above.left).toBeGreaterThanOrEqual(12);
  expect(above.left + above.right).toBeCloseTo(800);
});

test('screen and world positions convert both ways', () => {
  const view = {x: 10.5, y: 4.25, zoom: 23};
  [
    [0, 0],
    [123, 321],
    [800, 400],
  ].forEach(([x, y]) => {
    const point = toWorld(view, frame, x, y);
    const back = toScreen(view, frame, point.x, point.y);
    expect(back.x).toBeCloseTo(x);
    expect(back.y).toBeCloseTo(y);
  });
});

test('a point picks the plot drawn under it, including its edges, and nothing off the world', () => {
  const view = {x: 36, y: 18, zoom: 10};
  // The plot at column 5, row 7 spans these pixels
  const corner = toScreen(view, frame, 5, 7);
  expect(cellAt(view, frame, corner.x + 0.01, corner.y + 0.01, 72, 36)).toEqual({x: 5, y: 7});
  expect(cellAt(view, frame, corner.x + 9.99, corner.y + 9.99, 72, 36)).toEqual({x: 5, y: 7});
  expect(cellAt(view, frame, corner.x + 10.01, corner.y + 5, 72, 36)).toEqual({x: 6, y: 7});
  expect(cellAt(view, frame, corner.x - 0.01, corner.y + 5, 72, 36)).toEqual({x: 4, y: 7});
  const outside = toScreen(view, frame, -0.5, 3);
  expect(cellAt(view, frame, outside.x, outside.y, 72, 36)).toBeNull();
  const below = toScreen(view, frame, 3, 36.2);
  expect(cellAt(view, frame, below.x, below.y, 72, 36)).toBeNull();
});

test('zooming keeps the point under the pointer still, and panning follows the pointer', () => {
  const view = {x: 30, y: 12, zoom: 9};
  const before = toWorld(view, frame, 610, 95);
  const zoomed = zoomAround(view, frame, 610, 95, 27);
  const after = toWorld(zoomed, frame, 610, 95);
  expect(after.x).toBeCloseTo(before.x);
  expect(after.y).toBeCloseTo(before.y);
  const panned = panBy(view, 90, -45);
  expect(toScreen(panned, frame, 30, 12)).toEqual({x: 400 + 90, y: 200 - 45});
});

test('the view keeps the world in the frame and the zoom within its limits', () => {
  // Zoomed out past the limit: the zoom stops and a world smaller than the frame stays centred
  expect(clampView({x: 3, y: 50, zoom: 1}, frame, 72, 36, 4, 60)).toEqual({x: 36, y: 18, zoom: 4});
  // Zoomed in: the world's edge can come at most 24 pixels inside the frame
  const view = clampView({x: -100, y: 1000, zoom: 20}, frame, 72, 36, 4, 60);
  expect(view.zoom).toBe(20);
  expect(toScreen(view, frame, 0, 0).x).toBeCloseTo(24);
  expect(toScreen(view, frame, 0, 36).y).toBeCloseTo(400 - 24);
  expect(clampView({x: 10, y: 10, zoom: 900}, frame, 72, 36, 4, 60).zoom).toBe(60);
});

test('the view keeps the world in the part of the frame the buttons leave open', () => {
  [
    // A column of buttons along the right, and a row of them along the bottom
    {inset: {bottom: 0, right: 48}, open: {height: 400, width: 752}},
    {inset: {bottom: 40, right: 0}, open: {height: 360, width: 800}},
  ].forEach(({inset, open}) => {
    const keep = (view: FlatView) => clampView(view, frame, 72, 36, 4, 60, 24, inset);
    // Zoomed out, a world smaller than the open part stays in its middle wherever it is dragged
    [
      {x: 3, y: 50, zoom: 1},
      {x: 70, y: -20, zoom: 5},
    ].forEach((view) => {
      const small = edges(keep(view));
      expect(small.left + small.right).toBeCloseTo(open.width);
      expect(small.top + small.bottom).toBeCloseTo(open.height);
    });
    // Zoomed in, however far a larger world is dragged, its edge comes at most 24 pixels inside the open part
    const downRight = edges(keep({x: -100, y: -100, zoom: 20}));
    const upLeft = edges(keep({x: 1000, y: 1000, zoom: 20}));
    expect(downRight.left).toBeCloseTo(24);
    expect(downRight.top).toBeCloseTo(24);
    expect(upLeft.right).toBeCloseTo(open.width - 24);
    expect(upLeft.bottom).toBeCloseTo(open.height - 24);
    // Between those limits it stays where it was dragged
    const kept = keep({x: 30, y: 15, zoom: 20});
    expect(kept.x).toBeCloseTo(30);
    expect(kept.y).toBeCloseTo(15);
  });
  // A world a little too wide or too tall for the open part, though not for the whole frame, can still be dragged until
  // its edge is 24 pixels inside the open part
  const wide = (x: number) => edges(clampView({x, y: 18, zoom: 10}, frame, 72, 36, 4, 60, 24, {bottom: 0, right: 48}));
  expect(wide(-100).left).toBeCloseTo(24);
  expect(wide(1000).right).toBeCloseTo(752 - 24);
  const tall = (y: number) => edges(clampView({x: 36, y, zoom: 9}, frame, 72, 36, 4, 60, 24, {bottom: 40, right: 0}));
  expect(tall(-100).top).toBeCloseTo(24);
  expect(tall(1000).bottom).toBeCloseTo(360 - 24);
});

test('a frame without buttons fits and keeps the world just as before', () => {
  // Leaving the inset out is the same as an inset of nothing, which leaves the whole frame open
  expect(fitView(frame, 72, 36, 16)).toEqual(fitView(frame, 72, 36, 16, NO_INSET));
  expect(fitView(frame, 72, 36, 16, NO_INSET)).toEqual({x: 36, y: 18, zoom: (400 - 32) / 36});
  [
    {x: 3, y: 50, zoom: 1},
    {x: -100, y: -100, zoom: 20},
    {x: 1000, y: 1000, zoom: 20},
    {x: 30, y: 15, zoom: 20},
  ].forEach((view) =>
    expect(clampView(view, frame, 72, 36, 4, 60)).toEqual(clampView(view, frame, 72, 36, 4, 60, 24, NO_INSET)),
  );
  expect(clampView({x: 3, y: 50, zoom: 1}, frame, 72, 36, 4, 60, 24, NO_INSET)).toEqual({x: 36, y: 18, zoom: 4});
  // Dragged down and to the left, the world's edges stop 24 pixels inside the right and the top of the whole frame
  const downLeft = edges(clampView({x: 1000, y: -100, zoom: 20}, frame, 72, 36, 4, 60, 24, NO_INSET));
  expect(downLeft.right).toBeCloseTo(800 - 24);
  expect(downLeft.top).toBeCloseTo(24);
});

test('a vertical swipe scrolls the page while every row of the world is in view', () => {
  const phone = {height: 300, width: 332};
  // The phone view: the world's full height inside the padding. Its top edge, 16 pixels down, can move only 8 pixels
  // either way, and every row stays in view wherever it sits.
  const tall = {x: 20, y: 18, zoom: (300 - 32) / 36};
  const lowered = clampView({...tall, y: 0}, phone, 72, 36, 4, 60);
  const raised = clampView({...tall, y: 36}, phone, 72, 36, 4, 60);
  expect(toScreen(tall, phone, 0, 0).y).toBeCloseTo(16);
  expect(toScreen(lowered, phone, 0, 0).y).toBeCloseTo(24);
  expect(toScreen(raised, phone, 0, 0).y).toBeCloseTo(8);
  [tall, lowered, raised].forEach((view) => expect(touchActionFor(view, phone, 36)).toBe('pan-y'));
  // The whole world in a wide frame, and a world a few pixels taller than the frame while it is centred
  const taller = {x: 36, y: 18, zoom: 303 / 36};
  expect(touchActionFor(fitView(frame, 72, 36, 16), frame, 36)).toBe('pan-y');
  expect(touchActionFor(taller, phone, 36)).toBe('pan-y');
  // The same world moved as far down or up as it goes cuts off about three rows at the other edge, which a swipe on
  // the map has to be able to bring back
  const down = clampView({...taller, y: 0}, phone, 72, 36, 4, 60);
  const up = clampView({...taller, y: 36}, phone, 72, 36, 4, 60);
  expect(toScreen(down, phone, 0, 36).y).toBeCloseTo(300 + 27);
  expect(toScreen(up, phone, 0, 0).y).toBeCloseTo(-27);
  expect(touchActionFor(down, phone, 36)).toBe('none');
  expect(touchActionFor(up, phone, 36)).toBe('none');
  // Zoomed in far enough to hide rows, the map takes the swipe to pan
  expect(touchActionFor({x: 36, y: 18, zoom: 310 / 36}, phone, 36)).toBe('none');
  expect(touchActionFor({x: 36, y: 18, zoom: 26}, frame, 36)).toBe('none');
  // Before the map has a view there is nothing to pan
  expect(touchActionFor(null, frame, 36)).toBe('pan-y');
});

test('a vertical swipe pans the map once rows of the world lie under a row of buttons along the bottom', () => {
  // A row of buttons along the bottom takes the last 48 pixels of the frame
  const inset = {bottom: 48, right: 0};
  const open = openPart(frame, inset);
  // The whole world fitted to the part the buttons leave open shows every row above them, so the page keeps the swipe
  const fitted = fitView(frame, 72, 36, 16, inset);
  expect(edges(fitted).bottom).toBeLessThanOrEqual(open.height);
  expect(touchActionFor(fitted, frame, 36, inset)).toBe('pan-y');
  // Zoomed in a little and dragged down as far as it goes, the world still shows its top row, but its last rows lie
  // under the buttons, inside the frame. The map takes the swipe, so they can be dragged out.
  const lowered = clampView({x: 36, y: 0, zoom: 9.5}, frame, 72, 36, 4, 60, 24, inset);
  expect(edges(lowered).top).toBeCloseTo(24);
  expect(edges(lowered).bottom).toBeGreaterThan(open.height + 4);
  expect(edges(lowered).bottom).toBeLessThan(frame.height);
  expect(touchActionFor(lowered, frame, 36, inset)).toBe('none');
  // The buttons' edge lets the last row sit a few pixels past it, as the frame's own edge does
  const past = (pixels: number) => panBy(lowered, 0, open.height + pixels - edges(lowered).bottom);
  expect(touchActionFor(past(2), frame, 36, inset)).toBe('pan-y');
  expect(touchActionFor(past(6), frame, 36, inset)).toBe('none');
  // Without the row, or with a column of buttons at the right as on the world map, the same view shows every row.
  // Leaving the inset out is the same as an inset of nothing.
  expect(touchActionFor(lowered, frame, 36, NO_INSET)).toBe('pan-y');
  expect(touchActionFor(lowered, frame, 36, {bottom: 0, right: 48})).toBe('pan-y');
  expect(touchActionFor(lowered, frame, 36)).toBe('pan-y');
});

test('browser shortcuts are left to the browser, but keys typed with Shift, Option or AltGr reach the map', () => {
  const press = (key: string, modifiers: {altGraph?: boolean; alt?: boolean; ctrl?: boolean; meta?: boolean} = {}) =>
    isBrowserShortcut({
      altKey: !!modifiers.alt || !!modifiers.altGraph,
      ctrlKey: !!modifiers.ctrl || !!modifiers.altGraph,
      getModifierState: (name) => name === 'AltGraph' && !!modifiers.altGraph,
      key,
      metaKey: !!modifiers.meta,
    });
  // Page zoom, Back and Forward
  expect(press('=', {ctrl: true})).toBe(true);
  expect(press('-', {meta: true})).toBe(true);
  expect(press('[', {meta: true})).toBe(true);
  expect(press('ArrowLeft', {meta: true})).toBe(true);
  expect(press('ArrowLeft', {alt: true})).toBe(true);
  expect(press('ArrowRight', {alt: true})).toBe(true);
  expect(press('Home', {alt: true})).toBe(true);
  // Plain keys, and characters that need Option or AltGr on some layouts
  expect(press('ArrowLeft')).toBe(false);
  expect(press('Home')).toBe(false);
  expect(press('+')).toBe(false);
  expect(press('-', {alt: true})).toBe(false);
  expect(press('[', {alt: true})).toBe(false);
  expect(press('+', {altGraph: true})).toBe(false);
  expect(press(']', {altGraph: true})).toBe(false);
  // Without getModifierState, Ctrl is taken as Ctrl
  expect(isBrowserShortcut({altKey: false, ctrlKey: true, key: '+', metaKey: false})).toBe(true);
});
