// The arithmetic behind the ground marks, kept apart from three.js so it can be checked without a GPU: the flat strips
// a frame is drawn with, how far a frame's dark band reaches, the order marks are drawn in, and how strongly a pulsing
// mark shows at a given moment.

import {PROJECTION} from '../projection';

export interface FrameRect {
  x: number;
  y: number;
  // Width along x and depth along y, in cells
  w: number;
  d: number;
  h: number;
}

// Frames that can lie over one another: a plain frame such as the selection, the footprint being placed, and the
// cursor
export type FramePart = 'cursor' | 'footprint' | 'frame';

export type MarkPart = 'edge' | 'fill' | FramePart;

// Marks float this far above the ground they lie on; frames sit above fills
export const LIFT = 0.012;
export const FRAME_LIFT = LIFT * 2;

// A band shows at full strength only in pixels it covers whole. Along a tile's slant it covers a whole pixel in every
// column of pixels once it is two device pixels wide; a narrower one leaves some columns only partly dark.
const BAND_DEVICE_PIXELS = 2;

const PULSE_MS = 1600;
// A pulsing mark dims to this share of its full strength and no further, so it keeps its contrast at the low point
export const PULSE_FLOOR = 0.8;

// Fills first, then the dark bands beneath frames, then the frames, so a band never covers a frame. Frames that lie
// over one another stack by part rather than by which was drawn first: the footprint and the cursor go over the
// selection.
const PART_ORDER: Record<MarkPart, number> = {cursor: 4, edge: 1, fill: 0, footprint: 3, frame: 2};

// How many screen pixels across a strip one tile wide is at zoom 1, measured square to the tile edge it lies along.
// Tile edges run on a slant, so it is less than one.
const STRIP_SCALE = PROJECTION.SIN / Math.sqrt((1 + PROJECTION.SIN ** 2) / 2);

// How far a frame's band reaches past each side of the frame, in tiles: `width`, or further when the view is zoomed
// out so far that `width` would show narrower than `pixels` screen pixels or two device pixels
export const edgeReach = (width: number, pixels: number, zoom: number, pixelRatio: number) =>
  Math.max(width, Math.max(pixels, BAND_DEVICE_PIXELS / pixelRatio) / (STRIP_SCALE * zoom));

// Four flat strips `width` wide just inside the edge of each rectangle, after growing it by `outset` on every side,
// as triangle corners (x, y, z) facing up. Two strips run the full width and two fit between them, so the strips
// never overlap and a see-through frame is evenly strong all round, corners included.
export const framePositions = (rects: FrameRect[], width: number, outset = 0) => {
  const positions: number[] = [];
  const strip = (x0: number, z0: number, x1: number, z1: number, y: number) => {
    // prettier-ignore
    positions.push(
      x0, y, z0, x0, y, z1, x1, y, z1,
      x0, y, z0, x1, y, z1, x1, y, z0,
    );
  };
  rects.forEach(({d, h, w, x, y}) => {
    const x0 = x - outset;
    const x1 = x + w + outset;
    const z0 = y - outset;
    const z1 = y + d + outset;
    const band = Math.min(width, (x1 - x0) / 2, (z1 - z0) / 2);
    const top = h + FRAME_LIFT;
    strip(x0, z0, x1, z0 + band, top);
    strip(x0, z1 - band, x1, z1, top);
    strip(x0, z0 + band, x0 + band, z1 - band, top);
    strip(x1 - band, z0 + band, x1, z1 - band, top);
  });
  return positions;
};

// Marks kept on top of everything come after all the others
export const markOrder = (part: MarkPart, onTop: boolean) => (onTop ? 20 : 5) + PART_ORDER[part];

// How strongly a pulsing mark shows at `time` in milliseconds, between PULSE_FLOOR and 1
export const pulseStrength = (time: number) =>
  PULSE_FLOOR + (1 - PULSE_FLOOR) * (0.5 + 0.5 * Math.sin((time / PULSE_MS) * Math.PI * 2));
