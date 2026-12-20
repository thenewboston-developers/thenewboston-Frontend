import {CSSProperties} from 'react';

type Point = [number, number];

// Where one player sits, as percentages of the table: the nameplate, the chips bet this round and the dealer button
interface Slot {
  bet: Point;
  button: Point;
  seat: Point;
}

const slot = (seat: Point, bet: Point, button: Point): Slot => ({bet, button, seat});

// A wide table, for desktops and tablets. The viewer sits bottom center and play runs clockwise from their left.
const WIDE_VIEWER = slot([50, 87.5], [50, 66], [35.5, 74]);
const WIDE: Record<number, Slot[]> = {
  1: [slot([50, 13.5], [60.5, 24.5], [59.5, 25])],
  2: [slot([27, 14], [31, 30.5], [38, 23.5]), slot([73, 14], [69, 30.5], [62, 23.5])],
  3: [
    slot([8.5, 47], [22, 47], [17, 33.5]),
    slot([50, 13.5], [60.5, 24.5], [59.5, 25]),
    slot([91.5, 47], [78, 47], [83, 33.5]),
  ],
  4: [
    slot([8.5, 52], [22, 51], [17, 38.5]),
    slot([29, 14], [32, 30.5], [39.5, 23.5]),
    slot([71, 14], [68, 30.5], [60.5, 23.5]),
    slot([91.5, 52], [78, 51], [83, 38.5]),
  ],
  5: [
    slot([8.5, 56], [22, 54], [17, 42.5]),
    slot([21, 15.5], [26.5, 32], [32.5, 23.5]),
    slot([50, 13.5], [60.5, 24.5], [59.5, 25]),
    slot([79, 15.5], [73.5, 32], [67.5, 23.5]),
    slot([91.5, 56], [78, 54], [83, 42.5]),
  ],
};

// A tall table, for phones: opponents share the top and upper sides so the board can use the full width
const TALL_VIEWER = slot([50, 90], [50, 70.5], [20, 79]);
const TALL: Record<number, Slot[]> = {
  1: [slot([50, 9.5], [50, 24.5], [66, 19.5])],
  2: [slot([27, 9.5], [30, 24.5], [42, 19]), slot([73, 9.5], [70, 24.5], [58, 19])],
  3: [
    slot([15.5, 31], [31, 39], [13, 43]),
    slot([50, 9.5], [50, 24.5], [66, 19.5]),
    slot([84.5, 31], [69, 39], [87, 43]),
  ],
  4: [
    slot([15.5, 32], [31, 40], [13, 44]),
    slot([30, 9.5], [32, 24.5], [45, 19]),
    slot([70, 9.5], [68, 24.5], [55, 19]),
    slot([84.5, 32], [69, 40], [87, 44]),
  ],
  5: [
    slot([15.5, 33], [36, 29.5], [13, 45]),
    slot([17.5, 9.5], [34, 23], [33, 18]),
    slot([50, 8.5], [50, 24.5], [62.5, 19.5]),
    slot([82.5, 9.5], [66, 23], [67, 18]),
    slot([84.5, 33], [64, 29.5], [87, 45]),
  ],
};

/** Seat numbers in the order they are drawn: the viewer first, then every other seat clockwise from their left. */
export const seatOrder = (viewer: number, size: number): number[] =>
  Array.from({length: size}, (_, index) => (viewer + index) % size);

type Place = 'bet' | 'button' | 'seat';

/**
 * Positions for the seat drawn at `index` of `seatOrder`, as custom properties. Both table shapes are set at once and
 * the stylesheet picks one by the width of the table, so nothing has to be measured.
 */
export const place = (index: number, size: number, which: Place): CSSProperties => {
  const opponents = Math.min(Math.max(size - 1, 1), 5);
  const wide = index === 0 ? WIDE_VIEWER : WIDE[opponents][index - 1];
  const tall = index === 0 ? TALL_VIEWER : TALL[opponents][index - 1];
  return {
    '--tx': tall[which][0],
    '--ty': tall[which][1],
    '--wx': wide[which][0],
    '--wy': wide[which][1],
  } as CSSProperties;
};

// Where the pot sits, so chips can travel to and from it
export const POT = {tall: [50, 37.5] as Point, wide: [50, 36.5] as Point};

/** The way from a place on the table to the pot, used by chips that are swept in or paid out. */
export const toPot = (index: number, size: number, which: Place): CSSProperties => {
  const opponents = Math.min(Math.max(size - 1, 1), 5);
  const wide = (index === 0 ? WIDE_VIEWER : WIDE[opponents][index - 1])[which];
  const tall = (index === 0 ? TALL_VIEWER : TALL[opponents][index - 1])[which];
  return {
    '--tdx': POT.tall[0] - tall[0],
    '--tdy': POT.tall[1] - tall[1],
    '--wdx': POT.wide[0] - wide[0],
    '--wdy': POT.wide[1] - wide[1],
  } as CSSProperties;
};
