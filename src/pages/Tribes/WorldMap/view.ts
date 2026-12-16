// The world map seen straight from above: north up, one square per plot. A view is the world point at the middle of
// the frame and how many screen pixels one plot spans. Drawing, the pointer and the keyboard all go through these
// functions, so a click always lands on the plot drawn under it.

import {Cell, FrameInset, FrameSize, NO_INSET, openPart} from '../mapGeometry';

export interface FlatView {
  x: number;
  y: number;
  zoom: number;
}

// How the view was last chosen. 'auto' is the map's own choice (a linked plot, the viewer's country on a phone or the
// whole world), made again when the frame resizes. 'world' is the whole world the player asked for, which stays in
// view. 'moved' is the player's own pan or zoom, which a resize only keeps inside the frame.
export type Framing = 'auto' | 'moved' | 'world';

// Where a player left the map, for a page that shows it again
export interface WorldView {
  framing: Framing;
  view: FlatView;
}

// The whole world, as large as it fits with `padding` to spare, in the middle of the part of the frame the map's
// buttons leave open
export const fitView = (
  frame: FrameSize,
  columns: number,
  rows: number,
  padding = 12,
  inset: FrameInset = NO_INSET,
): FlatView => {
  const open = openPart(frame, inset);
  const zoom = Math.max(0.1, Math.min((open.width - padding * 2) / columns, (open.height - padding * 2) / rows));
  return {x: columns / 2 + inset.right / 2 / zoom, y: rows / 2 + inset.bottom / 2 / zoom, zoom};
};

export const toScreen = (view: FlatView, frame: FrameSize, x: number, y: number) => ({
  x: (x - view.x) * view.zoom + frame.width / 2,
  y: (y - view.y) * view.zoom + frame.height / 2,
});

export const toWorld = (view: FlatView, frame: FrameSize, x: number, y: number) => ({
  x: (x - frame.width / 2) / view.zoom + view.x,
  y: (y - frame.height / 2) / view.zoom + view.y,
});

// The plot under a point of the frame, or null off the edge of the world
export const cellAt = (
  view: FlatView,
  frame: FrameSize,
  x: number,
  y: number,
  columns: number,
  rows: number,
): Cell | null => {
  const point = toWorld(view, frame, x, y);
  const cell = {x: Math.floor(point.x), y: Math.floor(point.y)};
  return cell.x >= 0 && cell.y >= 0 && cell.x < columns && cell.y < rows ? cell : null;
};

// Zooms while the world point under (x, y) stays put, as under a pinch or the mouse wheel
export const zoomAround = (view: FlatView, frame: FrameSize, x: number, y: number, zoom: number): FlatView => {
  const point = toWorld(view, frame, x, y);
  return {x: point.x - (x - frame.width / 2) / zoom, y: point.y - (y - frame.height / 2) / zoom, zoom};
};

// Moves the world with the pointer: dragging right shows what lies to the west
export const panBy = (view: FlatView, dx: number, dy: number): FlatView => ({
  ...view,
  x: view.x - dx / view.zoom,
  y: view.y - dy / view.zoom,
});

// Keeps the zoom within its limits and the world in the part of the frame the map's buttons leave open: a world smaller
// than that part stays in its middle, and a larger one can be moved only until its edge is `margin` pixels inside it
export const clampView = (
  view: FlatView,
  frame: FrameSize,
  columns: number,
  rows: number,
  minZoom: number,
  maxZoom: number,
  margin = 24,
  inset: FrameInset = NO_INSET,
): FlatView => {
  const zoom = Math.min(maxZoom, Math.max(minZoom, view.zoom));
  // Along one axis: `taken` pixels at the far end belong to the buttons, so the open part's middle lies `shift` plots
  // before the frame's
  const axis = (value: number, size: number, span: number, taken: number) => {
    const shift = taken / 2 / zoom;
    const half = (span - taken) / 2 / zoom;
    const slack = margin / zoom;
    if (size <= (half - slack) * 2) return size / 2 + shift;
    return Math.min(size - half + slack, Math.max(half - slack, value - shift)) + shift;
  };
  return {x: axis(view.x, columns, frame.width, inset.right), y: axis(view.y, rows, frame.height, inset.bottom), zoom};
};

// What a touch on the map leaves to the page. While every row of the world is in view, a vertical swipe could only
// slide the world a few pixels inside its margin, so the page scrolls instead and the map keeps sideways drags and
// pinches. Once rows are cut off at the top or the bottom (or hidden under a row of buttons there), which a world only
// a little taller than the frame does when it sits against one edge of its margin, the map takes every touch so a
// swipe can bring them back. `slack` lets either edge of the world sit a few pixels past the frame, or past the row of
// buttons along the bottom.
export const touchActionFor = (
  view: FlatView | null,
  frame: FrameSize,
  rows: number,
  inset: FrameInset = NO_INSET,
  slack = 4,
) => {
  if (!view) return 'pan-y';
  const top = toScreen(view, frame, 0, 0).y;
  const bottom = toScreen(view, frame, 0, rows).y;
  return top >= -slack && bottom <= openPart(frame, inset).height + slack ? 'pan-y' : 'none';
};

export const ARROWS: Record<string, Cell> = {
  ArrowDown: {x: 0, y: 1},
  ArrowLeft: {x: -1, y: 0},
  ArrowRight: {x: 1, y: 0},
  ArrowUp: {x: 0, y: -1},
};

interface KeyPress {
  altKey: boolean;
  ctrlKey: boolean;
  getModifierState?: (key: 'AltGraph') => boolean;
  key: string;
  metaKey: boolean;
}

// A key press the browser keeps for itself, so a map must neither act on it nor cancel it: ⌘ or Ctrl with any key
// (page zoom, Back and Forward) and Alt with an arrow or Home (Back, Forward and the home page). AltGr, which reports
// Ctrl as well, and Option still reach the map, because some keyboard layouts need them to type '+', '-', '[' or ']'.
// So does Shift, which '+' and '_' need.
export const isBrowserShortcut = (event: KeyPress) =>
  event.metaKey ||
  (event.ctrlKey && !event.getModifierState?.('AltGraph')) ||
  (event.altKey && (event.key.startsWith('Arrow') || event.key === 'Home'));
