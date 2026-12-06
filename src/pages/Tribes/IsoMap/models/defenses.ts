// Defenses: the field barricade, the stone wall that joins its neighbours into one, and the fortress. The wall and
// the fortress are laid in courses of the same limestone blocks, each block in its own tone.

import {Object3D, Vector3} from 'three';

import {LinkSide, wallShape} from '../links';

import {
  beam,
  blob,
  chunk,
  cone,
  cylinder,
  dye,
  facing,
  group,
  hash,
  Hex,
  jitter,
  ModelBuilder,
  Paint,
  pennant,
  roller,
  shade,
  Surface,
  Wash,
} from './kit';
import {archPoints, barrel, flower, pitch, plate, stone, tiledCone, tiledRoof, tuft} from './parts';

type Color = Hex | Paint;
type Point = [number, number, number];

const UP = new Vector3(0, 1, 0);
// The gap left between neighbouring blocks
const GAP = 0.012;
// What shows in the joints between blocks
const CORE: Wash = {color: shade('stoneDark', -0.2), drift: 0, mottle: 0.03};
// The dark of an arrow slit
const SLIT: Wash = {color: '#2f2622', drift: 0, mottle: 0.02};
const MOSSY: Hex = '#b3b792';
const FLOWERS: Paint[] = ['petalYellow', 'petalRed', 'petalPink', 'petalWhite'];
const LEAVES: Paint[] = ['foliageDark', 'foliage', 'foliageLight'];

// The paint of one block in a wall: mostly the warm limestone, with the odd weathered, mossy or pale block
const blockPaint = (seed: number, salt: number): Color => {
  const pick = hash(seed * 0.731 + 0.37, salt * 1.93 + 5.1, 53);
  if (pick < 0.05) return MOSSY;
  if (pick < 0.12) return 'stoneDark';
  if (pick < 0.24) return 'cobble';
  if (pick < 0.3) return 'stoneLight';
  return 'stone';
};

// Where the blocks of a course meet between `from` and `to`: blocks about `each` long, no two the same. `half`
// starts with a short block, so the joints of one course fall over the blocks of the course under it.
const joints = (from: number, to: number, each: number, seed: number, half = false) => {
  const points = [from];
  let at = from;
  let index = 0;
  while (to - at > 0.001) {
    let long = each * (0.8 + hash(seed, index, 4) * 0.4) * (index === 0 && half ? 0.55 : 1);
    if (to - at - long < each * 0.5) long = to - at;
    at += long;
    points.push(at);
    index += 1;
  }
  return points;
};

interface CourseOptions {
  each?: number;
  // Start with a short block
  half?: boolean;
  // One paint for every block; left out, each block picks its own
  paint?: Color;
  // How far a block's thickness strays from the course's
  rough?: number;
}

// A course of separate blocks along `axis` from `from` to `to`, `across` thick and centred on `line` on the other
// axis. The blocks at its two ends keep the exact thickness, so a course that carries on from the next tile meets
// it flush.
const course = (
  axis: 'x' | 'z',
  from: number,
  to: number,
  line: number,
  y: number,
  h: number,
  across: number,
  seed: number,
  {each = 0.24, half = false, paint, rough = 0}: CourseOptions = {},
) => {
  const points = joints(from, to, each, seed, half);
  return points.slice(1).map((end, index) => {
    const start = points[index];
    const inner = index > 0 && index < points.length - 2;
    const deep = across + (inner ? (hash(seed, index, 23) - 0.5) * 2 * rough : 0);
    const long = end - start - GAP;
    const middle = (start + end) / 2;
    const options = {paint: paint ?? blockPaint(seed, index)};
    return axis === 'x'
      ? stone(long, h, deep, middle, y, line, seed * 13 + index, options)
      : stone(deep, h, long, line, y, middle, seed * 13 + index, options);
  });
};

interface RingOptions {
  paint?: Color;
  // Blocks left out because something hides them
  skip?: number[];
}

// One course of a round tower: `count` blocks around (x, z), their outer faces `radius` from it. `turn` is where the
// first block faces, as an angle from +z.
const ring = (
  x: number,
  z: number,
  radius: number,
  y: number,
  h: number,
  deep: number,
  count: number,
  turn: number,
  seed: number,
  {paint, skip = []}: RingOptions = {},
) => {
  const wide = 2 * radius * Math.tan(Math.PI / count);
  return Array.from({length: count}, (_, index) => index)
    .filter((index) => !skip.includes(index))
    .map((index) => {
      const angle = turn + (index / count) * Math.PI * 2;
      const out = radius - deep / 2;
      return stone(wide, h, deep, x + Math.sin(angle) * out, y, z + Math.cos(angle) * out, seed * 3 + index, {
        paint: paint ?? blockPaint(seed, index),
        turn: angle,
      });
    });
};

// A stake from its foot to its sharpened point: a dark pole with the point freshly cut
const stake = (foot: Point, tip: Point, thick: number, paint: Color) => {
  const from = new Vector3(...foot);
  const reach = new Vector3(...tip).sub(from);
  const length = reach.length();
  const point = Math.min(length * 0.3, thick * 2.4);
  const pivot = group(
    cylinder(thick / 2, length - point, paint, 0, 0, 0, {segments: 6}),
    cone(thick / 2, point, 'woodCut', 0, length - point, 0, 6),
  );
  pivot.position.copy(from);
  pivot.quaternion.setFromUnitVectors(UP, reach.normalize());
  return pivot;
};

const WICKER: Hex[] = ['#c99f63', '#b0854b'];
const RUBBLE: Paint[] = ['stoneGrey', 'stoneDark', 'stone', 'stoneGrey', 'cobble'];

// A wicker gabion: bands of weave around upright rods, heaped with rubble
const gabion = (x: number, z: number, radius: number, tall: number, seed: number) => {
  const parts: Object3D[] = [];
  const bands = 4;
  const each = tall / bands;
  for (let band = 0; band < bands; band += 1) {
    const weave = cylinder(radius * (band % 2 ? 1 : 0.94), each + 0.004, WICKER[band % 2], x, band * each, z, {
      segments: 9,
    });
    weave.rotation.y = band * 0.35;
    parts.push(weave);
  }
  for (let rod = 0; rod < 8; rod += 1) {
    const angle = (rod / 8) * Math.PI * 2 + hash(seed, 2) * 0.7;
    parts.push(
      chunk(0.04, tall + 0.045, 0.04, 'timberDark', x + Math.sin(angle) * radius, 0, z + Math.cos(angle) * radius, {
        radius: 0,
        turn: angle,
      }),
    );
  }
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2 + hash(seed, 5) * 2;
    const out = radius * 0.5;
    parts.push(
      stone(
        0.12 + hash(seed, index, 7) * 0.04,
        0.075 + hash(seed, index, 9) * 0.04,
        0.1 + hash(seed, index, 11) * 0.04,
        x + Math.sin(angle) * out,
        tall - 0.02,
        z + Math.cos(angle) * out,
        seed * 5 + index,
        {paint: RUBBLE[index % RUBBLE.length], turn: hash(seed, index, 13) * 3},
      ),
    );
  }
  parts.push(stone(0.14, 0.09, 0.12, x, tall + 0.035, z, seed + 40, {paint: 'stone', turn: hash(seed, 17) * 3}));
  return parts;
};

// A hessian sack of earth standing on end, tied off at the top
const sack = (x: number, z: number, tall: number) => [
  cylinder(0.085, tall, 'rope', x, 0.02, z, {segments: 7, top: 0.72}),
  blob(0.045, 0.04, 0.045, 'rope', x, 0.035 + tall, z, 0),
];

// The outline of a shield, standing on its point
const SHIELD = [
  [-0.14, 0.38],
  [0.14, 0.38],
  [0.14, 0.2],
  [0.09, 0.08],
  [0, 0],
  [-0.09, 0.08],
  [-0.14, 0.2],
];

// A painted shield leaning back against whatever is behind it: the country's colour with a pale bar and a brass
// boss. It faces +z with its point on the origin.
const shield = (color: string, lean: number) => {
  const body = group(
    plate(SHIELD, 0.03, dye(color), 0, 0, 0, 'z', {bevel: 0.008}),
    chunk(0.275, 0.06, 0.012, 'cloth', 0, 0.225, 0.03, {radius: 0}),
    blob(0.045, 0.045, 0.025, 'brass', 0, 0.255, 0.04, 1),
  );
  body.rotation.x = -lean;
  return body;
};

// A side of a wall's or a barricade's tile: the axis the line runs along to reach it, and which way
interface WallSide {
  axis: 'x' | 'z';
  sign: -1 | 1;
}

const WALL_SIDES: Record<LinkSide, WallSide> = {
  e: {axis: 'x', sign: 1},
  n: {axis: 'z', sign: -1},
  s: {axis: 'z', sign: 1},
  w: {axis: 'x', sign: -1},
};

// The sides of the tile that the two faces of a line look out on: the face below the line's centre, then the face
// above it
const FACES: Record<WallSide['axis'], [LinkSide, LinkSide]> = {x: ['n', 's'], z: ['w', 'e']};

// The middle of the tile
const MID = 0.5;

// How high the stakes cross their beam
const CROSS = 0.2;
// Trodden earth under a barricade, the same on every tile
const TRODDEN: Wash = {color: '#ab8553', drift: 0, mottle: 0.06, rise: 0};
// How far from the middle of the tile the gabion closing an open end stands
const END = 0.345;

// A field barricade on a single tile: a cheval de frise, sharpened stakes crossed over a beam and lashed to it, so
// their points bristle out of both faces. It runs to the tile's edge on every side where another barricade stands
// (`links`), so barricades on neighbouring tiles read as one. An open end is closed by a wicker gabion of rubble with
// sacks of earth and a painted shield or the country's pennant, and a turn or a junction gets a stouter gabion flying
// the pennant. No stakes point into the inside of a turn, where they would cross the next stretch's. A barricade
// standing alone is a short stretch from west to east with a gabion at each end.
export const barricade: ModelBuilder = ({color, links = '', seed}) => {
  const {joined, open, tower: corner} = wallShape(links);
  const parts: Object3D[] = [];

  // A point on the way to `side`: `along` from the middle of the tile and `off` to one side of the line
  const at = ({axis, sign}: WallSide, along: number, y: number, off = 0): Point =>
    axis === 'x' ? [MID + sign * along, y, MID + off] : [MID + off, y, MID + sign * along];

  // A shield leaning on the sunlit side of the gabion at (x, z)
  const lean = (axis: 'x' | 'z', x: number, z: number, out: number, tilt: number) =>
    axis === 'x' ? facing(x, 0.02, z + out, 0, shield(color, tilt)) : facing(x + out, 0.02, z, 1, shield(color, tilt));

  const arm = (name: LinkSide, index: number) => {
    const side = WALL_SIDES[name];
    const closed = open.includes(name);
    const [below, above] = FACES[side.axis];
    // The beam runs from the gabion at a turn, or the middle of the tile, to the gabion closing an open end, or the
    // tile's edge
    const from = corner ? 0.17 : 0;
    const to = closed ? 0.2 : 0.5;
    parts.push(roller(0.05, to - from, 'timberDark', ...at(side, (from + to) / 2, CROSS), side.axis, 8));

    // Trodden earth along the line, running on into the next tile wherever the barricade does. Each arm lies a hair
    // higher than the one before it, so two that overlap at a turn do not flicker.
    const reach = closed ? 0.47 : 0.5;
    const [x, , z] = at(side, reach / 2, 0);
    const tall = 0.02 + index * 0.0015;
    parts.push(
      side.axis === 'x'
        ? chunk(reach, tall, 0.72, TRODDEN, x, 0, z, {radius: 0, salt: index, seat: true})
        : chunk(0.72, tall, reach, TRODDEN, x, 0, z, {radius: 0, salt: index, seat: true}),
    );

    // Four pairs of stakes to a tile, a quarter of a tile apart, so their rhythm carries on from one tile to the
    // next. A gabion takes the place of the pair it covers. One stake of a pair points out of each face, and the one
    // that would point into the inside of a turn is left out.
    [0.125, 0.375]
      .filter((spot) => spot > from + 0.1 && spot < to)
      .forEach((spot, order) => {
        const key = index * 10 + order;
        const long = 0.86 + jitter(seed, key) * 0.3;
        const short = 0.82 + jitter(seed, key + 31) * 0.3;
        const thick = 0.066 + jitter(seed, key + 53) * 0.016;
        if (!joined.includes(above)) {
          parts.push(
            stake(
              at(side, spot - 0.04, 0, -0.2),
              at(side, spot - 0.04, CROSS + 0.3 * long, 0.3 * long),
              thick,
              'timber',
            ),
          );
        }
        if (!joined.includes(below)) {
          parts.push(
            stake(
              at(side, spot + 0.04, 0, 0.2),
              at(side, spot + 0.04, CROSS + 0.3 * short, -0.3 * short),
              thick,
              'timberDark',
            ),
          );
        }
        parts.push(roller(0.066, 0.05, 'rope', ...at(side, spot, CROSS), side.axis, 7));
      });

    // Chips from sharpening the stakes, and grass at the edge of the earth
    const face = hash(seed, index, 3) > 0.5 ? 1 : -1;
    if (!joined.includes(face === 1 ? above : below)) {
      const [chipX, , chipZ] = at(side, 0.08 + hash(seed, index, 5) * 0.3, 0, face * 0.29);
      parts.push(chunk(0.05, 0.014, 0.03, 'woodCut', chipX, tall, chipZ, {radius: 0, turn: hash(seed, index, 7) * 3}));
      const [tuftX, , tuftZ] = at(side, 0.1 + hash(seed, index, 9) * 0.3, 0, face * 0.4);
      if (hash(seed, index, 11) > 0.4) parts.push(tuft(tuftX, tuftZ, seed + index));
    }

    if (!closed) return;
    // The gabion closing an open end. The east or south end flies the pennant and has its sacks of earth on the
    // sunlit side; the other end has a shield leaning there and its sacks behind.
    const [endX, , endZ] = at(side, END, 0);
    const flown = name === 'e' || name === 's';
    parts.push(...gabion(endX, endZ, 0.14, 0.26, seed + 2 + index));
    if (!flown) parts.push(lean(side.axis, endX, endZ, 0.28, 0.4));
    const [firstX, , firstZ] = at(side, 0.29, 0, flown ? 0.215 : -0.215);
    const [secondX, , secondZ] = at(side, 0.41, 0, flown ? 0.2 : -0.2);
    parts.push(...sack(firstX, firstZ, 0.16), ...sack(secondX, secondZ, 0.13));
  };

  [...joined, ...open].forEach(arm);

  if (corner) {
    parts.push(
      chunk(0.72, 0.027, 0.72, TRODDEN, MID, 0, MID, {radius: 0, salt: 9, seat: true}),
      ...gabion(MID, MID, 0.2, 0.34, seed + 1),
      pennant(color, MID, 0.32, MID, 0.66),
    );
    // A shield on the gabion's south side, or its east side, where no arm of the barricade is in the way
    if (!joined.includes('s')) parts.push(lean('x', MID, MID, 0.34, 0.42));
    else if (!joined.includes('e')) parts.push(lean('z', MID, MID, 0.34, 0.42));
  } else {
    // A barricade without a turn flies its pennant from the gabion at its east or south end, so a run of barricades
    // flies one pennant, not one at each end
    const flown = open.find((name) => name === 'e' || name === 's');
    if (flown) {
      const [x, , z] = at(WALL_SIDES[flown], END, 0);
      parts.push(pennant(color, x, 0.24, z, 0.62));
    }
  }
  return group(...parts);
};

// Which block of a tower's course faces each side
const TOWER_BLOCK: Record<LinkSide, number> = {e: 2, n: 4, s: 0, w: 6};
// The wall from the ground up: a plinth course, three courses of blocks and the slabs of the wall walk. Everything
// that reaches the tile's edge has these sizes on every tile, so neighbours meet without a step.
const PLINTH = 0.1;
const RISE = 0.125;
const ROWS = 3;
const WALK = PLINTH + RISE * ROWS;
const DECK = 0.05;
const THICK = 0.32;
const WIDE = 0.4;
// How far from the middle of the tile the pier closing an open end stands
const PIER = 0.37;
// Where the merlons stand along a tile, measured from its middle
const MERLONS = [-1 / 3, 0, 1 / 3];
// Trodden earth along the foot of the wall, the same on every tile
const EARTH: Wash = {color: '#b9a682', drift: 0, mottle: 0.05, rise: 0};

// A stone wall on a single tile: a plinth, three courses of blocks, a wall walk and merlons along both edges. It runs
// to the tile's edge on every side where another wall stands (`links`), so walls on neighbouring tiles read as one.
// A straight stretch carries on unbroken, a turn or a junction gets a round tower under a clay cap flying the
// country's pennant, and an open end is closed by a squared pier. A wall standing alone is a short stretch from west
// to east with a pier at each end.
export const stoneWall: ModelBuilder = ({color, links = '', seed}) => {
  const {joined, open, tower} = wallShape(links);
  const parts: Object3D[] = [];

  // A plain block lying along the wall from `from` to `to`, both measured from the middle of the tile
  const lay = (
    axis: 'x' | 'z',
    from: number,
    to: number,
    across: number,
    h: number,
    material: Surface,
    salt: number,
  ) =>
    axis === 'x'
      ? chunk(to - from, h, across, material, MID + (from + to) / 2, 0, MID, {radius: 0, salt})
      : chunk(across, h, to - from, material, MID, 0, MID + (from + to) / 2, {radius: 0, salt});

  // A stretch of wall from `from` to `to`, both measured from the middle of the tile
  const stretch = (axis: 'x' | 'z', from: number, to: number, key: number) => {
    const run = (y: number, h: number, across: number, salt: number, options: CourseOptions) =>
      parts.push(...course(axis, MID + from, MID + to, MID, y, h, across, seed * 7 + key + salt, options));
    // The core stops just short of the tile's edge, so a wall's end is closed by its own blocks
    const inset = (end: number) => (Math.abs(end) > 0.499 ? end - Math.sign(end) * 0.02 : end);
    parts.push(
      lay(axis, from, to, 0.62, 0.02, EARTH, 1),
      lay(axis, inset(from), inset(to), THICK - 0.08, WALK, CORE, 2),
    );
    run(0, PLINTH, WIDE, 0, {each: 0.27});
    for (let row = 0; row < ROWS; row += 1) {
      run(PLINTH + row * RISE, RISE, THICK, (row + 1) * 31, {half: row % 2 === 0, rough: 0.012});
    }
    run(WALK, DECK, WIDE, 211, {each: 0.3, paint: 'cobble'});
    // Three merlons to a tile on each edge of the walk, a third of a tile apart, so their rhythm carries on from one
    // tile to the next. A tower or a pier takes the place of those it covers.
    MERLONS.forEach((spot, index) => {
      if (spot - 0.09 < from - 0.001 || spot + 0.09 > to + 0.001) return;
      [-1, 1].forEach((face) => {
        const salt = seed * 5 + key + index * 2 + (face + 1) / 2;
        const off = face * (WIDE / 2 - 0.05);
        parts.push(
          axis === 'x'
            ? stone(0.17, 0.12, 0.1, MID + spot, WALK + DECK, MID + off, salt)
            : stone(0.1, 0.12, 0.17, MID + off, WALK + DECK, MID + spot, salt),
        );
      });
    });
    // Grass coming up at the foot of the wall
    if (key > 0) return;
    [-1, 1].forEach((face) => {
      const spot = from + (to - from) * (0.15 + hash(seed, key, face) * 0.7);
      const off = face * 0.26;
      if (hash(seed, key + 3, face) > 0.35) {
        parts.push(axis === 'x' ? tuft(MID + spot, MID + off, seed + face) : tuft(MID + off, MID + spot, seed + face));
      }
    });
  };

  // The pier closing an open end: a stouter, taller stack of blocks under a cap stone
  const pier = (name: LinkSide, key: number) => {
    const {axis, sign} = WALL_SIDES[name];
    // A stone of the pier, `long` along the wall and `across` it, `off` to one side of the wall's centre line
    const put = (long: number, h: number, across: number, off: number, y: number, salt: number, paint?: Color) => {
      const options = {paint: paint ?? blockPaint(seed + key, salt)};
      return axis === 'x'
        ? stone(long, h, across, MID + sign * PIER, y, MID + off, seed * 3 + key + salt, options)
        : stone(across, h, long, MID + off, y, MID + sign * PIER, seed * 3 + key + salt, options);
    };
    // Two stones side by side, meeting at a different place in each course
    const pair = (long: number, h: number, across: number, y: number, salt: number) => {
      const first = across * (0.38 + hash(seed, key, salt) * 0.24);
      return [
        put(long, h, first - GAP / 2, -across / 2 + first / 2, y, salt),
        put(long, h, across - first - GAP / 2, across / 2 - (across - first) / 2, y, salt + 1),
      ];
    };
    parts.push(
      lay(axis, sign * PIER - 0.13, sign * PIER + 0.13, 0.72, 0.024, EARTH, 3),
      lay(axis, sign * PIER - 0.09, sign * PIER + 0.09, 0.36, PLINTH + RISE * 4, CORE, 4),
      ...pair(0.25, PLINTH, 0.5, 0, 10),
    );
    for (let row = 0; row < 4; row += 1) parts.push(...pair(0.22, RISE, 0.44, PLINTH + row * RISE, 20 + row * 2));
    const top = PLINTH + RISE * 4;
    parts.push(put(0.25, 0.055, 0.5, 0, top, 40, 'cobble'), put(0.15, 0.07, 0.3, 0, top + 0.055, 41, 'stone'));
  };

  if (tower) {
    joined.forEach((name, index) => {
      const {axis, sign} = WALL_SIDES[name];
      if (sign === 1) stretch(axis, 0.2, 0.5, index * 50);
      else stretch(axis, -0.5, -0.2, index * 50);
    });
    // The tower: courses of eight blocks, every other course turned by half a block. The blocks an arm of the wall
    // hides are left out.
    const hidden = joined.map((name) => TOWER_BLOCK[name]);
    const levels = 6;
    const top = PLINTH + RISE * levels;
    parts.push(chunk(0.62, 0.024, 0.62, EARTH, MID, 0, MID, {radius: 0, salt: 3}));
    parts.push(cylinder(0.2, top, CORE, MID, 0, MID, {segments: 8}));
    parts.push(...ring(MID, MID, 0.3, 0, PLINTH, 0.13, 8, 0, seed * 3 + 400, {skip: hidden}));
    for (let level = 0; level < levels; level += 1) {
      const turned = level % 2 === 1;
      parts.push(
        ...ring(
          MID,
          MID,
          0.27,
          PLINTH + level * RISE,
          RISE,
          0.11,
          8,
          turned ? Math.PI / 8 : 0,
          seed * 3 + 410 + level * 9,
          {skip: !turned && level < ROWS ? hidden : []},
        ),
      );
    }
    parts.push(...ring(MID, MID, 0.3, top, 0.055, 0.14, 8, Math.PI / 8, seed * 3 + 460, {paint: 'cobble'}));
    // Arrow slits on the faces between the arms
    [1, 3, 5, 7].forEach((eighth) => {
      const angle = (eighth * Math.PI) / 4;
      [PLINTH + RISE * 2, PLINTH + RISE * 4].forEach((y) =>
        parts.push(
          chunk(0.045, 0.1, 0.02, SLIT, MID + Math.sin(angle) * 0.265, y + 0.012, MID + Math.cos(angle) * 0.265, {
            radius: 0,
            turn: angle,
          }),
        ),
      );
    });
    parts.push(
      tiledCone(0.36, 0.36, MID, top + 0.055, MID, {finial: null, rows: 3, seed, thick: 0.04, width: 0.16}),
      pennant(color, MID, top + 0.35, MID, 0.4),
    );
  } else {
    const axis = [...joined, ...open].some((name) => WALL_SIDES[name].axis === 'x') ? 'x' : 'z';
    const end = (sign: number) =>
      open.some((name) => WALL_SIDES[name].sign === sign) ? sign * (PIER - 0.1) : sign * 0.5;
    stretch(axis, end(-1), end(1), 0);
    open.forEach((name, index) => pier(name, 600 + index * 100));
    // A wall without a tower flies its pennant from the pier at its east or south end, so a run of walls flies one
    // pennant, not one at each end
    const flown = open.find((name) => name === 'e' || name === 's');
    if (flown) {
      const {sign} = WALL_SIDES[flown];
      const spot = MID + sign * PIER;
      parts.push(pennant(color, axis === 'x' ? spot : MID, PLINTH + RISE * 4 + 0.05, axis === 'x' ? MID : spot, 0.44));
    }
  }
  return group(...parts);
};

// A banner hanging down a wall that faces +z from a brass rod at (x, y, z): cloth with a swallowtail hem and a gold
// band
const hanging = (cloth: Surface, x: number, y: number, z: number, wide: number, long: number) => [
  roller(0.017, wide + 0.07, 'brass', x, y, z + 0.03, 'x', 6),
  plate(
    [
      [-wide / 2, 0],
      [wide / 2, 0],
      [wide / 2, -long],
      [0, -long + wide * 0.45],
      [-wide / 2, -long],
    ],
    0.016,
    cloth,
    x,
    y,
    z + 0.012,
    'z',
  ),
  chunk(wide, 0.035, 0.008, 'gold', x, y - long * 0.24, z + 0.028, {radius: 0}),
];

// The fortress door: how wide and how tall to its crown
const DOOR_WIDE = 0.3;
const DOOR_TALL = 0.46;

// A stone keep: a square tower of coursed blocks on a battered plinth between corner buttresses, a crenellated top,
// a bartizan under a clay cap on every corner, and arrow slits. The round-arched door on +z is teal with brass
// studs, behind a plank drawbridge let down on its chains, under the country's banner; a timber hoarding hangs from
// the +x side beside a long banner, more banners hang on the other sides, and the pennant flies from the roof.
export const fortress: ModelBuilder = ({color, seed}) => {
  const banner = dye(color, {double: true});
  const flowers = FLOWERS[Math.floor(jitter(seed, 5) * FLOWERS.length) % FLOWERS.length];
  const cx = 1;
  const cz = 0.92;
  const half = 0.52;
  const base = 0.26;
  const rise = 0.122;
  const rows = 8;
  const top = base + rise * rows;
  const deck = top + 0.06;
  // How far the courses of a side run each way before the corner stones take over
  const reach = half - 0.1;
  const parts: Object3D[] = [];
  const yard: Wash = {color: '#c7b189', drift: 0, mottle: 0.05, rise: 0};

  // The yard: trodden earth, with grass, flowers and a stray stone or two around the foot of the walls
  [1, -1].forEach((way) => {
    const patch = blob(1.1, way === 1 ? 0.026 : 0.022, 0.82, yard, 1, 0, 1, 3);
    patch.rotation.y = (way * Math.PI) / 4;
    parts.push(patch);
  });
  [
    [0.2, 1.3],
    [0.26, 0.56],
    [1.8, 1.44],
    [1.76, 0.4],
    [0.5, 1.74],
    [1.5, 1.8],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));
  [
    [0.56, 1.7],
    [0.4, 1.6],
    [1.44, 1.72],
  ].forEach(([x, z], index) => parts.push(flower(x, z, seed + index, flowers)));
  parts.push(stone(0.1, 0.06, 0.08, 1.74, 0.012, 1.24, seed + 80, {turn: 0.4}));
  parts.push(stone(0.07, 0.045, 0.06, 0.28, 0.012, 1.02, seed + 81, {turn: 1.2}));

  // What shows in the joints, the planks of the roof, and the pennant on its footing stone
  parts.push(chunk(half * 2 - 0.08, top, half * 2 - 0.08, CORE, cx, 0, cz, {radius: 0}));
  const span = half * 2 - 0.16;
  for (let index = 0; index < 6; index += 1) {
    parts.push(
      chunk(
        span / 6 - 0.006,
        0.03,
        span,
        index % 2 ? 'timber' : 'timberDark',
        cx - span / 2 + (span / 6) * (index + 0.5),
        top,
        cz,
        {radius: 0.008, salt: seed + index, seat: true},
      ),
    );
  }
  parts.push(stone(0.16, 0.07, 0.16, cx, top + 0.03, cz, seed + 9, {paint: 'cobble'}));
  parts.push(pennant(color, cx, top + 0.09, cz, 0.74));

  // An arrow slit over a small sill, on a side that faces +z
  const slit = (x: number, y: number, tall = 0.17) => [
    chunk(0.045, tall, 0.02, SLIT, x, y, half - 0.004, {radius: 0}),
    chunk(0.11, 0.032, 0.03, 'cobble', x, y - 0.034, half + 0.004, {radius: 0}),
  ];

  // Each side is built facing +z around the keep's middle, then turned into place
  [0, 1, 2, 3].forEach((quarter) => {
    const local: Object3D[] = [];
    const key = seed * 11 + quarter * 97;

    // The battered plinth: two courses of sloping blocks between the corner buttresses
    [0, 1].forEach((row) => {
      const y0 = (row * base) / 2;
      const y1 = y0 + base / 2;
      const section = [
        [-0.04, y0],
        [row ? 0.075 : 0.14, y0],
        [row ? 0.03 : 0.09, y1],
        [-0.04, y1],
      ];
      const points = joints(-reach - 0.02, reach + 0.02, 0.32, key + row * 5, row === 1);
      points.slice(1).forEach((end, index) => {
        const start = points[index];
        local.push(
          plate(section, end - start - GAP, blockPaint(key + 300, row * 20 + index), start + GAP / 2, 0, half, 'x', {
            bevel: 0.014,
            salt: key + row * 40 + index,
          }),
        );
      });
    });

    // The wall: courses of blocks, parted on the side with the door
    for (let row = 0; row < rows; row += 1) {
      const y = base + row * rise;
      const frame = DOOR_WIDE / 2 + 0.1;
      const parted = quarter === 0 && y < base + DOOR_TALL + 0.1;
      (parted
        ? [
            [-reach, -frame],
            [frame, reach],
          ]
        : [[-reach, reach]]
      ).forEach(([from, to], index) =>
        local.push(
          ...course('x', from, to, half - 0.05, y, rise, 0.1, key + row * 31 + index * 7, {
            each: 0.29,
            half: row % 2 === 1,
            rough: 0.006,
          }),
        ),
      );
    }

    // The wall walk's corbelled course and the merlons on it
    local.push(
      ...course('x', -(half - 0.09), half - 0.09, half - 0.02, top, 0.06, 0.16, key + 500, {
        each: 0.3,
        paint: 'cobble',
      }),
    );
    [-0.27, 0, 0.27].forEach((x, index) =>
      local.push(
        stone(0.15, 0.13, 0.11, x, deck, half + 0.005, key + 520 + index, {paint: blockPaint(key, 520 + index)}),
      ),
    );

    if (quarter === 0) {
      // The door: a round arch of separate stones on stone jambs around teal planks with iron straps and brass studs
      const spring = base + DOOR_TALL - DOOR_WIDE / 2;
      const radius = DOOR_WIDE / 2;
      local.push(
        chunk(
          DOOR_WIDE + 0.22,
          DOOR_TALL + 0.16,
          0.03,
          {color: shade('stone', -0.06), drift: 0},
          0,
          base,
          half - 0.03,
          {
            radius: 0,
          },
        ),
        plate(
          archPoints(DOOR_WIDE, DOOR_TALL),
          0.03,
          {color: 'teal', mottle: 0.06, rise: 0.12},
          0,
          base,
          half - 0.006,
          'z',
        ),
      );
      [-0.25, 0, 0.25].forEach((share) => {
        const u = share * DOOR_WIDE;
        const tall = DOOR_TALL - radius + Math.sqrt(radius * radius - u * u) - 0.02;
        local.push(chunk(0.008, tall, 0.004, shade('teal', -0.13), u, base + 0.01, half + 0.023, {radius: 0}));
      });
      [0.09, 0.27].forEach((up) => {
        local.push(chunk(DOOR_WIDE - 0.03, 0.03, 0.012, 'ironDark', 0, base + up, half + 0.028, {radius: 0}));
        [-0.09, 0, 0.09].forEach((u) =>
          local.push(chunk(0.034, 0.034, 0.014, 'brass', u, base + up - 0.002, half + 0.036, {radius: 0})),
        );
      });
      [-1, 1].forEach((side) => {
        for (let level = 0; level < 3; level += 1) {
          local.push(
            stone(
              0.1,
              (spring - base) / 3,
              0.11,
              side * (radius + 0.05),
              base + (level * (spring - base)) / 3,
              half + 0.012,
              key + 600 + level + side,
              {paint: level % 2 ? 'stone' : 'cobble'},
            ),
          );
        }
      });
      for (let index = 0; index < 7; index += 1) {
        const angle = ((index + 0.5) / 7 - 0.5) * Math.PI;
        const keystone = index === 3;
        const block = chunk(
          keystone ? 0.094 : 0.08,
          keystone ? 0.125 : 0.1,
          0.11,
          index % 2 ? 'stone' : 'cobble',
          Math.sin(angle) * radius,
          spring + Math.cos(angle) * radius,
          half + 0.012,
          {radius: 0, salt: key + 620 + index},
        );
        block.rotation.z = -angle;
        local.push(block);
      }
      // The drawbridge, let down as a ramp from the door's sill onto a threshold stone, on its two chains
      const sill = half + 0.03;
      const landing = half + 0.47;
      local.push(stone(0.5, 0.045, 0.14, 0, 0, landing + 0.02, key + 640, {paint: 'cobble'}));
      [-1.5, -0.5, 0.5, 1.5].forEach((lane, index) =>
        local.push(
          beam(
            0.04,
            index % 2 ? 'plank' : 'woodLight',
            [lane * 0.092, base - 0.012, sill],
            [lane * 0.092, 0.045, landing],
            {
              depth: 0.086,
              radius: 0.01,
            },
          ),
        ),
      );
      [0.3, 0.72].forEach((share) => {
        const y = base + (0.062 - base) * share + 0.012;
        const z = sill + (landing - sill) * share;
        local.push(beam(0.035, 'timberDark', [-0.2, y, z], [0.2, y, z], {radius: 0.008}));
      });
      [-1, 1].forEach((side) =>
        local.push(
          beam(
            0.026,
            'iron',
            [side * 0.25, base + DOOR_TALL + 0.14, half + 0.04],
            [side * 0.19, 0.09, landing - 0.04],
            {
              radius: 0,
            },
          ),
          chunk(0.06, 0.06, 0.04, 'ironDark', side * 0.25, base + DOOR_TALL + 0.11, half + 0.02, {radius: 0}),
        ),
      );
      local.push(...hanging(banner, 0, top - 0.05, half, 0.22, 0.3));
      local.push(...slit(-0.3, base + 0.3), ...slit(0.3, base + 0.3));
    } else if (quarter === 1) {
      // The hoarding: a plank gallery on joists and braces under a lean-to of clay tiles
      const middle = 0.14;
      const wide = 0.46;
      const floor = top - 0.42;
      [-1, 0, 1].forEach((side) => {
        const x = middle + side * (wide / 2 - 0.04);
        local.push(
          beam(0.065, 'timberDark', [x, floor - 0.03, half - 0.03], [x, floor - 0.03, half + 0.23], {radius: 0}),
          beam(0.05, 'timber', [x, floor - 0.24, half + 0.01], [x, floor - 0.06, half + 0.19], {radius: 0}),
        );
      });
      local.push(chunk(wide + 0.02, 0.035, 0.22, 'plank', middle, floor, half + 0.1));
      const planks = 6;
      const each = wide / planks;
      for (let index = 0; index < planks; index += 1) {
        local.push(
          chunk(
            each - 0.006,
            index % 3 === 1 ? 0.085 : 0.17,
            0.035,
            index % 2 ? 'plank' : 'woodLight',
            middle - wide / 2 + each * (index + 0.5),
            floor + 0.035,
            half + 0.195,
            {radius: 0.008, salt: key + 700 + index, seat: true},
          ),
        );
      }
      [-1, 1].forEach((side) =>
        local.push(
          chunk(0.035, 0.17, 0.17, 'woodLight', middle + side * (wide / 2 - 0.0175), floor + 0.035, half + 0.095, {
            radius: 0.008,
            seat: true,
          }),
          chunk(0.05, 0.26, 0.05, 'timberDark', middle + side * (wide / 2), floor, half + 0.2, {radius: 0.012}),
        ),
      );
      local.push(
        tiledRoof(
          {length: wide + 0.12, profile: pitch(0.3, 0.14, 2), ridge: false, seed: seed + 3, sides: [1]},
          middle,
          top - 0.02,
          half - 0.01,
          'x',
        ),
      );
      local.push(...hanging(banner, -0.27, top - 0.05, half, 0.17, 0.6));
      local.push(...slit(-0.27, base + 0.1, 0.14), ...slit(0.14, base + 0.14));
    } else {
      local.push(...hanging(banner, 0, top - 0.05, half, 0.22, 0.62));
      local.push(...slit(-0.28, base + 0.36), ...slit(0.28, base + 0.36));
      if (quarter === 2) {
        // Stores stacked at the back
        local.push(...barrel(-0.26, 0.02, half + 0.26, {size: 0.82}), ...barrel(-0.08, 0.02, half + 0.3, {size: 0.76}));
        local.push(chunk(0.17, 0.15, 0.17, 'plank', 0.3, 0.02, half + 0.27, {seat: true, turn: 0.2}));
      } else {
        // Ivy climbing beside the banner
        [
          [0.3, 0.1, 0.12],
          [0.2, 0.2, 0.1],
          [0.36, 0.28, 0.11],
          [0.26, 0.38, 0.1],
          [0.35, 0.5, 0.1],
          [0.27, 0.6, 0.085],
          [0.36, 0.7, 0.08],
          [0.3, 0.8, 0.065],
          [0.4, 0.14, 0.08],
          [0.19, 0.46, 0.06],
        ].forEach(([x, y, size], index) =>
          local.push(
            blob(size, size * 0.8, 0.05, LEAVES[index % 3], x, y, half + (y < base ? 0.11 : 0.025), index < 5 ? 1 : 0),
          ),
        );
      }
    }
    parts.push(facing(cx, 0, cz, quarter, ...local));
  });

  // The corners: a stepped buttress, long and short corner stones up the wall, and a bartizan on a corbel
  [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ].forEach(([sx, sz], corner) => {
    const x = cx + sx * half;
    const z = cz + sz * half;
    const key = seed * 17 + corner * 61;
    parts.push(
      stone(0.32, 0.15, 0.32, x + sx * 0.05, 0, z + sz * 0.05, key),
      stone(0.26, 0.13, 0.26, x + sx * 0.035, 0.15, z + sz * 0.035, key + 1, {paint: 'cobble'}),
      stone(0.21, 0.05, 0.21, x + sx * 0.02, 0.28, z + sz * 0.02, key + 2),
    );
    for (let row = 0; row < rows; row += 1) {
      const wide = row % 2 ? 0.15 : 0.23;
      const deep = row % 2 ? 0.23 : 0.15;
      parts.push(
        stone(
          wide,
          rise,
          deep,
          x - sx * (wide / 2 - 0.018),
          base + row * rise,
          z - sz * (deep / 2 - 0.018),
          key + 10 + row,
          {paint: row % 3 ? 'cobble' : 'stone'},
        ),
      );
    }
    const bx = x + sx * 0.02;
    const bz = z + sz * 0.02;
    const out = Math.atan2(sx, sz);
    const foot = top - 0.1;
    parts.push(
      cylinder(0.04, 0.1, 'cobble', bx, foot - 0.2, bz, {segments: 8, top: 2.2}),
      cylinder(0.088, 0.1, 'stone', bx, foot - 0.1, bz, {segments: 8, top: 1.5}),
      cylinder(0.09, 0.3, CORE, bx, foot, bz, {segments: 6}),
      ...ring(bx, bz, 0.125, foot, 0.15, 0.08, 6, out + Math.PI / 6, key + 100),
      ...ring(bx, bz, 0.125, foot + 0.15, 0.15, 0.08, 6, out, key + 110),
      cylinder(0.15, 0.035, 'cobble', bx, foot + 0.3, bz, {segments: 10}),
      tiledCone(0.185, 0.32, bx, foot + 0.335, bz, {finial: null, rows: 3, seed: key, thick: 0.024, width: 0.1}),
      blob(0.034, 0.04, 0.034, 'brass', bx, foot + 0.68, bz, 0),
    );
  });
  return group(...parts);
};
