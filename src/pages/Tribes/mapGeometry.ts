// Plain geometry both Tribes maps share: grid cells, points on the screen, the size of a map's frame, and the small
// helpers that keep a view or a cursor inside its bounds.

export interface Cell {
  x: number;
  y: number;
}

// The pixels a map's buttons take along the bottom and the right of its frame. A fitted view and the keyboard cursor
// stay clear of them, in the part of the frame the buttons leave open.
export interface FrameInset {
  bottom: number;
  right: number;
}

export interface FrameSize {
  height: number;
  width: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
}

export const NO_INSET: FrameInset = {bottom: 0, right: 0};

export const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

// The part of a frame its buttons leave open, which starts at the frame's top left
export const openPart = (frame: FrameSize, inset: FrameInset): FrameSize => ({
  height: Math.max(0, frame.height - inset.bottom),
  width: Math.max(0, frame.width - inset.right),
});

// How far to move something at `value` to bring it between `low` and `high`
export const nudge = (value: number, low: number, high: number) => {
  if (value < low) return low - value;
  if (value > high) return high - value;
  return 0;
};
