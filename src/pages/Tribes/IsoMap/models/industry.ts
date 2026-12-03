// Resource buildings: the camps, mines, quarry and well that gather raw materials. Each has one big shape that reads
// from far away (a log pile by a saw shed, a rocky hill, a headframe, a stepped cut, a log cabin, a derrick) on a
// worked patch of ground of its own, with the tools and the takings lying about it.

import {Object3D} from 'three';

import {
  animated,
  beam,
  blob,
  chunk,
  cone,
  cylinder,
  facing,
  group,
  hash,
  Hex,
  jitter,
  ModelBuilder,
  Paint,
  roller,
  shade,
  slab,
} from './kit';
import {
  bargeBoards,
  barrel,
  chimney,
  doorUnit,
  dropAt,
  flower,
  gablePoints,
  lantern,
  outAt,
  pitch,
  plate,
  stone,
  stoneCourse,
  tiledRoof,
  tuft,
  UNDER,
  windowUnit,
} from './parts';

type Color = Hex | Paint;

type Point = [number, number, number];

// One of several colours, picked by `salt`
const pick = (colors: readonly Color[], salt: number) =>
  colors[Math.floor(hash(salt, 17) * colors.length) % colors.length];

// The point a share `t` of the way from one point to another
const along = (from: Point, to: Point, t: number): Point => [
  from[0] + (to[0] - from[0]) * t,
  from[1] + (to[1] - from[1]) * t,
  from[2] + (to[2] - from[2]) * t,
];

// Parts built around the origin, leant by `lean` about the z axis and tipped by `tip` about the x axis, then moved to
// (x, y, z)
const tilted = (x: number, y: number, z: number, lean: number, tip: number, ...children: Object3D[]) => {
  const pivot = group(...children);
  pivot.position.set(x, y, z);
  pivot.rotation.set(tip, 0, lean);
  return pivot;
};

// A flat patch on the ground round (x, z) with an uneven edge: sawdust, coal dust, a stain, a puddle
const patch = (rx: number, rz: number, color: Color, x: number, z: number, salt: number, y = 0.014) => {
  const points = Array.from({length: 14}, (_, index) => {
    const angle = (index / 14) * Math.PI * 2;
    const reach = 0.8 + hash(salt, index, 23) * 0.3;
    return [Math.cos(angle) * rx * reach, Math.sin(angle) * rz * reach];
  });
  const mesh = plate(points, 0.006, {color, drift: 0.01, mottle: 0.03, rise: 0}, x, y, z, 'z', {salt});
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
};

const BARK: Color[] = ['trunk', '#6a452b', '#8b5d3a', '#7f6044', '#74482c'];

// A log lying along x or z, centred on (x, y, z): bark round a pale cut end with a darker heart
const log = (
  radius: number,
  length: number,
  x: number,
  y: number,
  z: number,
  axis: 'x' | 'z',
  salt: number,
  bark: readonly Color[] = BARK,
) =>
  group(
    roller(radius, length, {color: pick(bark, salt), drift: 0.04}, x, y, z, axis, radius > 0.075 ? 10 : 8),
    roller(radius * 0.8, length + 0.024, 'woodCut', x, y, z, axis, radius > 0.075 ? 10 : 8),
    roller(radius * 0.34, length + 0.034, shade('woodCut', -0.09), x, y, z, axis, 7),
  );

// A tree stump or chopping block standing on (x, 0, z), wider at the foot, with a pale top
const stump = (radius: number, tall: number, x: number, z: number, salt: number) =>
  group(
    cylinder(radius, tall, {color: pick(BARK, salt), drift: 0.04}, x, 0, z, {segments: 9, top: 0.84}),
    cylinder(radius * 0.7, 0.014, 'woodCut', x, tall - 0.004, z, {segments: 9}),
    cylinder(radius * 0.3, 0.014, shade('woodCut', -0.09), x, tall, z, {segments: 7}),
  );

const PLANKS: Color[] = ['woodCut', 'plank', '#e4b877', 'woodLight'];

// Packed earth
const EARTH: Hex = '#a87c4c';

// The saw shed's roof from ridge to eave
const SHED = pitch(0.5, 0.42, 4, 0.22);

// A lumber camp: an open saw shed on four stout posts sheltering a stack of sawn planks, a pyramid of logs with their
// pale cut ends to the sun, a sawhorse carrying a log with a two-handed saw in the cut, and a chopping block with an
// axe and split firewood
export const lumberCamp: ModelBuilder = ({seed}) => {
  const parts: Object3D[] = [];
  const cx = 1.42;
  const cz = 0.6;
  const postsX = [1.04, 1.8];
  const postsZ = [0.26, 0.94];
  const top = 0.66;
  const half = 0.39;
  const ridge = top + dropAt(SHED, half) + UNDER;
  const length = 1.0;

  // The yard: packed earth with drifts of sawdust, grass creeping in at the edges
  parts.push(slab(1.84, 0.014, 1.84, EARTH, 1, 0, 1));
  [
    [1.6, 1.56, 0.3, 0.3],
    [1.08, 1.5, 0.26, 0.3],
    [0.52, 0.66, 0.4, 0.26],
  ].forEach(([x, z, rx, rz], index) => parts.push(patch(rx, rz, shade('woodCut', 0.03), x, z, seed + index)));
  [
    [1.3, 1.2, 0.3, 0.12],
    [0.98, 0.5, 0.12, 0.4],
  ].forEach(([x, z, rx, rz], index) => parts.push(patch(rx, rz, shade(EARTH, -0.06), x, z, seed + index + 5, 0.011)));
  [
    [0.14, 0.94],
    [0.94, 1.86],
    [1.87, 1.12],
    [0.9, 0.13],
    [1.86, 1.87],
    [0.13, 0.4],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));
  parts.push(flower(0.13, 0.13, seed, jitter(seed, 2) > 0.5 ? 'petalYellow' : 'petalWhite'));
  parts.push(stone(0.09, 0.05, 0.07, 1.3, 0.014, 1.86, seed + 40, {turn: 0.5}));

  // Saw shed: posts on stone pads, plates and tie beams, knee braces and a tiled roof on an open frame
  postsX.forEach((x, column) =>
    postsZ.forEach((z, row) => {
      parts.push(stone(0.2, 0.08, 0.2, x, 0, z, seed + column * 2 + row));
      parts.push(chunk(0.115, 0.5, 0.115, 'timber', x, 0.07, z, {radius: 0.026}));
      const inX = column ? -1 : 1;
      const inZ = row ? -1 : 1;
      parts.push(beam(0.06, 'timber', [x + inX * 0.04, 0.37, z], [x + inX * 0.22, 0.58, z], {radius: 0.016}));
      parts.push(beam(0.06, 'timber', [x, 0.37, z + inZ * 0.04], [x, 0.58, z + inZ * 0.22], {radius: 0.016}));
    }),
  );
  postsZ.forEach((z) =>
    parts.push(beam(0.1, 'timber', [cx - 0.47, top - 0.05, z], [cx + 0.47, top - 0.05, z], {radius: 0.024})),
  );
  postsX.forEach((x) => {
    parts.push(beam(0.115, 'timber', [x, top - 0.04, cz - 0.44], [x, top - 0.04, cz + 0.44], {radius: 0.026}));
    parts.push(chunk(0.08, ridge - UNDER - top - 0.02, 0.08, 'timber', x, top, cz, {radius: 0.02}));
  });
  parts.push(tiledRoof({length, profile: SHED, seed}, cx, ridge, cz, 'x'));
  [-1, 1].forEach((end) =>
    parts.push(facing(cx, ridge, cz, 0, bargeBoards(SHED, 0.085, 0.06, 'timber', end * (length / 2 - 0.035), 0.075))),
  );

  // Sawn planks stacked to season under the roof, each layer on stickers
  [0, 1, 2, 3].forEach((layer) => {
    const y = 0.05 + layer * 0.062;
    [1.2, 1.44, 1.68].forEach((x) =>
      parts.push(chunk(0.04, 0.022, 0.5, 'timberDark', x, y - 0.022, cz, {radius: 0, seat: true})),
    );
    [0, 1, 2, 3].forEach((row) => {
      const salt = seed + layer * 7 + row;
      parts.push(
        chunk(0.64 + hash(salt, 2) * 0.06, 0.04, 0.112, pick(PLANKS, salt), 1.44, y, cz - 0.18 + row * 0.12, {
          radius: 0.01,
          salt,
          seat: true,
        }),
      );
    });
  });

  // Log pile on bearers between four stakes, cut ends toward the sun
  const radius = 0.108;
  [0.2, 0.64].forEach((offset) => {
    parts.push(chunk(0.8, 0.05, 0.09, 'timberDark', 0.52, 0, 1.0 + offset, {seat: true}));
    [0.15, 0.89].forEach((x) =>
      parts.push(chunk(0.065, 0.36, 0.065, 'timber', x, 0, 1.0 + offset, {radius: 0.018, seat: true})),
    );
  });
  [
    [0.3, 0],
    [0.52, 0],
    [0.74, 0],
    [0.41, 1],
    [0.63, 1],
    [0.52, 2],
  ].forEach(([x, row], index) => {
    const long = 0.74 + jitter(seed, index) * 0.1;
    const front = 1.8 + (jitter(seed, index + 20) - 0.5) * 0.05;
    parts.push(log(radius, long, x, 0.05 + radius + row * radius * 1.74, front - long / 2, 'z', seed + index));
  });

  // Sawhorse: two crossed trestles carrying a log, a two-handed saw standing in the cut
  const sx = 1.62;
  [1.34, 1.7].forEach((z) => {
    parts.push(beam(0.055, 'wood', [sx - 0.2, 0, z], [sx + 0.14, 0.36, z], {radius: 0.014}));
    parts.push(beam(0.055, 'wood', [sx + 0.2, 0, z + 0.055], [sx - 0.14, 0.36, z + 0.055], {radius: 0.014}));
  });
  parts.push(beam(0.045, 'wood', [sx - 0.13, 0.075, 1.34], [sx - 0.13, 0.075, 1.755], {radius: 0.012}));
  parts.push(log(0.082, 0.68, sx, 0.368, 1.55, 'z', seed + 11));
  parts.push(
    tilted(
      sx,
      0.44,
      1.54,
      -0.2,
      0,
      chunk(0.56, 0.09, 0.016, '#aeb6ba', 0, -0.03, 0, {radius: 0.004}),
      chunk(0.04, 0.15, 0.04, 'woodLight', -0.28, -0.02, 0, {radius: 0.012}),
      chunk(0.04, 0.15, 0.04, 'woodLight', 0.28, -0.02, 0, {radius: 0.012}),
    ),
  );

  // Two fresh planks by the shed
  parts.push(chunk(0.62, 0.035, 0.13, 'woodCut', 1.5, 0.014, 1.15, {radius: 0.01, seat: true, turn: 0.04}));
  parts.push(chunk(0.58, 0.035, 0.13, 'plank', 1.53, 0.049, 1.14, {radius: 0.01, seat: true, turn: -0.04}));

  // Chopping block with an axe bitten into it, its handle banded in red, and split firewood
  const [bx, bz] = [1.04, 1.36];
  const grip: Point = [bx - 0.02, 0.25, bz];
  const butt: Point = [bx - 0.26, 0.5, bz + 0.1];
  parts.push(stump(0.16, 0.22, bx, bz, seed + 5));
  parts.push(tilted(grip[0], grip[1], bz, 0.76, 0, chunk(0.14, 0.1, 0.045, 'iron', 0, -0.05, 0, {radius: 0.012})));
  parts.push(beam(0.04, 'woodLight', grip, butt, {radius: 0.012}));
  parts.push(beam(0.052, 'red', along(grip, butt, 0.62), along(grip, butt, 0.86), {radius: 0.012}));
  [
    [1.72, 0],
    [1.79, 0],
    [1.86, 0],
    [1.755, 1],
    [1.825, 1],
  ].forEach(([z, row], index) =>
    parts.push(
      chunk(0.2, 0.065, 0.065, pick(PLANKS, seed + index), 1.12 + row * 0.02, 0.014 + row * 0.062, z, {
        radius: 0.012,
        seat: true,
        turn: (hash(seed, index, 3) - 0.5) * 0.2,
      }),
    ),
  );
  parts.push(chunk(0.07, 0.06, 0.18, 'woodCut', 1.3, 0.014, 1.5, {radius: 0.012, seat: true, turn: 0.9}));
  parts.push(chunk(0.06, 0.055, 0.17, 'plank', 0.98, 0.014, 1.62, {radius: 0.012, seat: true, turn: -0.5}));
  for (let index = 0; index < 9; index += 1) {
    const x = 0.95 + hash(seed, index, 51) * 0.5;
    const z = 1.3 + hash(seed, index, 53) * 0.5;
    parts.push(chunk(0.05, 0.014, 0.028, 'woodCut', x, 0.02, z, {radius: 0, seat: true, turn: hash(index, 57) * 3}));
  }

  // Behind the pile: trimmed poles stacked between pegs and the stump of a felled tree
  [
    [0.56, 0],
    [0.74, 0],
    [0.65, 1],
  ].forEach(([z, row], index) =>
    parts.push(log(0.088, 0.6 + jitter(seed, index + 30) * 0.06, 0.55, 0.1 + row * 0.153, z, 'x', seed + index + 60)),
  );
  [0.45, 0.85].forEach((z) => parts.push(chunk(0.055, 0.2, 0.055, 'timber', 0.55, 0, z, {radius: 0.014, seat: true})));
  parts.push(stump(0.12, 0.13, 0.28, 0.26, seed + 8));
  return group(...parts);
};

// A rough block of rock sitting on (x, y, z), turned a little out of square, in one of the rock's tones
const crag = (
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  salt: number,
  colors: readonly Color[],
) =>
  chunk(w, h, d, pick(colors, salt), x, y, z, {
    radius: Math.min(w, h, d) * 0.26,
    salt,
    seat: true,
    turn: (hash(salt, 5) - 0.5) * 0.3,
  });

// A heap of lumps round a low core, centred on (x, 0, z): spoil, ore or coal. Every `glint`th lump takes the second
// set of colours.
const heap = (
  radius: number,
  tall: number,
  x: number,
  z: number,
  salt: number,
  colors: readonly Color[],
  glints: readonly Color[] = colors,
  glint = 4,
) => {
  const parts: Object3D[] = [blob(radius * 0.86, tall * 0.9, radius * 0.8, shade(colors[0], -0.05), x, 0, z, 1)];
  const lumps = Math.round(8 + radius * 36);
  for (let index = 0; index < lumps; index += 1) {
    const out = Math.sqrt(hash(salt, index, 61)) * radius;
    const angle = hash(salt, index, 67) * Math.PI * 2;
    const size = (0.045 + radius * 0.16) * (0.7 + hash(salt, index, 71) * 0.6);
    const up = Math.max(0, tall * (1 - (out / radius) ** 1.5) - size * 0.4);
    parts.push(
      chunk(
        size * 1.2,
        size,
        size,
        pick(index % glint === 1 ? glints : colors, salt + index),
        x + Math.cos(angle) * out,
        up,
        z + Math.sin(angle) * out * 0.92,
        {
          radius: size * 0.3,
          salt: salt + index,
          seat: true,
          turn: hash(salt, index, 73) * 3,
        },
      ),
    );
  }
  return group(...parts);
};

// A length of mine track along z, centred on x = 0: two iron rails spiked to timber sleepers
const track = (from: number, to: number) => {
  const count = Math.max(2, Math.round((to - from) / 0.22));
  return group(
    ...[-0.12, 0.12].map((x) =>
      chunk(0.036, 0.036, to - from, 'ironDark', x, 0.042, (from + to) / 2, {radius: 0.008, seat: true}),
    ),
    ...Array.from({length: count}, (_, index) =>
      chunk(0.42, 0.036, 0.085, 'timberDark', 0, 0.012, from + ((index + 0.5) * (to - from)) / count, {
        radius: 0.012,
        salt: index,
        seat: true,
        turn: (hash(index, from, 3) - 0.5) * 0.08,
      }),
    ),
  );
};

// A mine cart built around the origin to run along z: plank sides between iron corner straps on four iron wheels,
// its top plank painted `band`, carrying `load`
const cart = (band: Color, salt: number, ...load: Object3D[]) => {
  const parts: Object3D[] = [chunk(0.3, 0.2, 0.4, {color: '#2a211c', drift: 0}, 0, 0.17, 0, {radius: 0})];
  [-1, 1].forEach((side) => {
    [-0.115, 0.115].forEach((z) => {
      parts.push(roller(0.07, 0.045, 'ironDark', side * 0.12, 0.148, z, 'x', 10));
      parts.push(roller(0.028, 0.06, 'iron', side * 0.12, 0.148, z, 'x', 6));
      parts.push(chunk(0.05, 0.25, 0.05, 'ironDark', side * 0.165, 0.15, z * 1.83, {radius: 0.01}));
    });
    [0, 1, 2].forEach((row) => {
      const color = row === 2 ? band : pick(['wood', 'woodLight', '#a9713f'], salt + row * 3 + side);
      parts.push(chunk(0.04, 0.066, 0.4, color, side * 0.165, 0.17 + row * 0.07, 0, {radius: 0.012}));
      parts.push(chunk(0.31, 0.066, 0.04, color, 0, 0.17 + row * 0.07, side * 0.205, {radius: 0.012}));
    });
  });
  parts.push(chunk(0.26, 0.05, 0.3, 'timberDark', 0, 0.125, 0, {radius: 0}));
  return group(...parts, ...load);
};

// Rust-brown rock, ore and the worked ground of the iron mine
const IRONSTONE: Color[] = ['#9c8770', '#8e7a65', '#a9957d', '#82705c'];
const ORE: Color[] = ['ore', 'ore', 'oreDark'];

// An iron mine: a hill of rough rock blocks seamed with orange ore, a heavy timber frame round a dark tunnel mouth,
// rails bringing a loaded cart out past a lantern, a spoil heap and a stack of pit props
export const ironMine: ModelBuilder = ({seed}) => {
  const parts: Object3D[] = [];
  const tx = 1.0;

  // Worked ground, stained with ore along the track and round the heap
  parts.push(slab(1.84, 0.014, 1.84, '#99694a', 1, 0, 1));
  [
    [1.0, 1.5, 0.3, 0.4],
    [1.54, 1.5, 0.34, 0.32],
  ].forEach(([x, z, rx, rz], index) => parts.push(patch(rx, rz, '#8a5636', x, z, seed + index)));
  [
    [0.14, 1.5],
    [0.7, 1.87],
    [1.87, 1.86],
    [1.87, 1.26],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index, 'crop')));

  // The hill, in tiers of blocks that step back to a peak at the far corner
  [
    [0.48, 0.36, 0.46, 0.36, 0, 0.36],
    [0.46, 0.4, 0.46, 0.82, 0, 0.34],
    [0.46, 0.38, 0.46, 1.26, 0, 0.36],
    [0.4, 0.3, 0.44, 1.66, 0, 0.36],
    [0.36, 0.34, 0.5, 0.31, 0, 0.84],
    [0.3, 0.66, 0.46, 0.55, 0, 0.8],
    [0.3, 0.64, 0.46, 1.45, 0, 0.8],
    [0.36, 0.3, 0.5, 1.7, 0, 0.82],
    [0.46, 0.34, 0.44, 0.5, 0.3, 0.38],
    [0.46, 0.36, 0.44, 0.94, 0.3, 0.36],
    [0.4, 0.3, 0.42, 1.36, 0.3, 0.4],
    [0.3, 0.3, 0.36, 0.34, 0.3, 0.78],
    [0.74, 0.3, 0.42, tx, 0.56, 0.8],
    [0.3, 0.24, 0.36, 1.66, 0.28, 0.76],
    [0.44, 0.3, 0.42, 0.56, 0.6, 0.4],
    [0.42, 0.26, 0.4, 0.98, 0.6, 0.4],
    [0.36, 0.2, 0.3, 0.84, 0.8, 0.74],
    [0.3, 0.2, 0.3, 1.3, 0.56, 0.44],
    [0.4, 0.24, 0.38, 0.7, 0.84, 0.42],
  ].forEach(([w, h, d, x, y, z], index) => parts.push(crag(w, h, d, x, y, z, seed + index * 3, IRONSTONE)));
  [
    [0.2, 0.17, 0.18, 0.25, 0.08, 1.2],
    [0.12, 0.1, 0.12, 0.5, 0.05, 1.12],
    [0.18, 0.15, 0.17, 1.76, 0.08, 1.16],
    [0.15, 0.09, 0.14, 1.14, 0.86, 0.46],
    [0.14, 0.09, 0.13, 0.3, 0.66, 0.6],
  ].forEach(([rx, ry, rz, x, y, z], index) =>
    parts.push(blob(rx, ry, rz, pick(IRONSTONE, seed + index + 50), x, y, z, 1)),
  );

  // Ore showing in the rock
  [
    [0.3, 0.2, 1.08],
    [0.66, 0.5, 0.96],
    [1.56, 0.16, 1.02],
    [1.86, 0.2, 0.7],
    [1.52, 0.5, 0.6],
    [1.2, 0.72, 0.58],
    [0.46, 0.92, 0.5],
    [0.9, 1.02, 0.6],
    [1.84, 0.26, 0.3],
  ].forEach(([x, y, z], index) => {
    const size = 0.07 + hash(seed, index, 81) * 0.04;
    parts.push(blob(size, size * 0.8, size, pick(ORE, seed + index), x, y, z, 0));
  });

  // Moss and grass where the hill has been left alone
  [
    [0.16, 0.13, 0.62, 1.07, 0.4],
    [0.12, 0.1, 1.02, 0.85, 0.36],
    [0.1, 0.1, 1.62, 0.29, 0.3],
  ].forEach(([rx, rz, x, y, z]) => parts.push(blob(rx, 0.022, rz, 'lawn', x, y, z, 1)));
  [
    [0.74, 1.08, 0.5],
    [0.52, 1.08, 0.36],
    [1.08, 0.86, 0.3],
    [1.7, 0.3, 0.24],
  ].forEach(([x, y, z], index) => parts.push(facing(0, y, 0, 0, tuft(x, z, seed + index + 9))));

  // Tunnel mouth: a dark way in behind two leaning posts, a heavy lintel and its braces
  parts.push(chunk(0.56, 0.6, 0.5, {color: '#2a1f1a', drift: 0, mottle: 0.02}, tx, 0, 0.79, {radius: 0}));
  [-1, 1].forEach((side) => {
    parts.push(beam(0.14, 'timber', [tx + side * 0.325, 0, 1.08], [tx + side * 0.285, 0.62, 1.08], {radius: 0.03}));
    parts.push(beam(0.065, 'timber', [tx + side * 0.25, 0.4, 1.13], [tx + side * 0.1, 0.6, 1.13], {radius: 0.016}));
  });
  parts.push(chunk(0.92, 0.16, 0.2, 'timber', tx, 0.6, 1.08, {radius: 0.036}));

  // Rails out of the tunnel to a buffer, a cart heaped with ore, and a lantern on the frame
  parts.push(facing(tx, 0, 0, 0, track(0.86, 1.87)));
  parts.push(chunk(0.4, 0.1, 0.07, 'timber', tx, 0.012, 1.885, {radius: 0.02, seat: true}));
  parts.push(
    facing(
      tx,
      0,
      1.58,
      0,
      cart(
        'teal',
        seed,
        blob(0.13, 0.08, 0.17, 'oreDark', 0, 0.37, 0, 1),
        ...[
          [-0.06, 0.41, -0.09],
          [0.05, 0.43, 0.02],
          [-0.03, 0.42, 0.1],
          [0.07, 0.4, -0.12],
          [0.0, 0.46, -0.03],
        ].map(([x, y, z], index) =>
          chunk(0.1, 0.08, 0.09, pick(ORE, seed + index + 7), x, y, z, {
            radius: 0.026,
            seat: true,
            turn: hash(seed, index, 91) * 3,
          }),
        ),
      ),
    ),
  );
  parts.push(beam(0.035, 'ironDark', [tx + 0.34, 0.58, 1.17], [tx + 0.34, 0.58, 1.32], {radius: 0.008}));
  parts.push(...lantern(tx + 0.34, 0.6, 1.29));

  // Spoil heap with a shovel in it
  parts.push(heap(0.3, 0.24, 1.56, 1.52, seed + 9, IRONSTONE, ORE, 3));
  parts.push(beam(0.035, 'woodLight', [1.6, 0.2, 1.56], [1.74, 0.56, 1.62], {radius: 0.01}));
  parts.push(tilted(1.59, 0.14, 1.555, -0.37, 0, chunk(0.1, 0.13, 0.03, 'iron', 0, 0, 0, {radius: 0.01})));

  // Pit props stacked by the mouth and a pick against the rock
  [
    [1.5, 0],
    [1.63, 0],
    [1.565, 1],
  ].forEach(([z, row], index) => parts.push(log(0.062, 0.36, 0.36, 0.075 + row * 0.108, z, 'x', seed + index + 20)));
  parts.push(beam(0.035, 'woodLight', [0.62, 0, 1.3], [0.58, 0.42, 1.08], {radius: 0.01}));
  parts.push(beam(0.045, 'iron', [0.44, 0.36, 1.1], [0.58, 0.42, 1.1], {radius: 0.01}));
  parts.push(beam(0.045, 'iron', [0.58, 0.42, 1.1], [0.72, 0.37, 1.1], {radius: 0.01}));
  return group(...parts);
};

// A spoked wheel in the y-z plane round the origin, to turn about x: a rim of straight felloes, spokes and a hub
const spoked = (radius: number, color: Color, thick: number, deep: number, pairs: number, felloes: number) => {
  const at = (angle: number, reach: number): Point => [0, Math.sin(angle) * reach, Math.cos(angle) * reach];
  const step = (Math.PI * 2) / felloes;
  return [
    ...Array.from({length: felloes}, (_, index) =>
      beam(thick, color, at(index * step, radius), at((index + 1) * step, radius), {depth: deep, radius: thick * 0.22}),
    ),
    ...Array.from({length: pairs}, (_, index) => {
      const angle = (index * Math.PI) / pairs + 0.26;
      return beam(thick * 0.72, color, at(angle, radius - thick * 0.3), at(angle + Math.PI, radius - thick * 0.3), {
        radius: thick * 0.18,
      });
    }),
    roller(thick, deep * 1.4, 'ironDark', 0, 0, 0, 'x', 8),
  ];
};

// A tapering timber tower standing on stone pads round (cx, cz): four legs, a ring of rails at each level and a
// brace across every face between levels. Above the first level the face numbered `open` is left unbraced, for
// something to reach in through: 0 faces -z, 1 faces +x, 2 faces +z and 3 faces -x.
const tower = (
  paint: Color,
  cx: number,
  cz: number,
  foot: number,
  head: number,
  height: number,
  levels: number[],
  thick: number,
  salt: number,
  open = -1,
) => {
  const half = (y: number) => foot + ((head - foot) * y) / height;
  const corners = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const stops = [0.06, ...levels];
  const parts: Object3D[] = [];
  corners.forEach(([sx, sz], index) => {
    parts.push(
      stone(thick * 2, 0.07, thick * 2, cx + sx * foot, 0, cz + sz * foot, salt + index, {paint: 'stoneGrey'}),
    );
    parts.push(
      beam(thick, paint, [cx + sx * foot, 0.05, cz + sz * foot], [cx + sx * head, height, cz + sz * head], {
        radius: thick * 0.22,
      }),
    );
  });
  levels.forEach((y, level) => {
    const upper = half(y);
    const lower = half(stops[level]);
    corners.forEach(([sx, sz], index) => {
      const [nx, nz] = corners[(index + 1) % 4];
      const flip = (level + index) % 2 === 0;
      const [ax, az, bx, bz] = flip ? [sx, sz, nx, nz] : [nx, nz, sx, sz];
      parts.push(
        beam(thick * 0.8, paint, [cx + sx * upper, y, cz + sz * upper], [cx + nx * upper, y, cz + nz * upper], {
          radius: thick * 0.18,
        }),
      );
      if (level === 0 || index !== open) {
        parts.push(
          beam(
            thick * 0.62,
            paint,
            [cx + ax * lower, stops[level] + 0.03, cz + az * lower],
            [cx + bx * upper, y - 0.03, cz + bz * upper],
            {radius: thick * 0.14},
          ),
        );
      }
    });
  });
  return group(...parts);
};

// Coal, its sheen and the trodden ground of the pit yard
const COAL: Color[] = ['coal', 'coal', '#23262d', 'coalLight'];
const SHEEN: Color[] = ['coalLight', '#525a69'];
const YARD: Hex = '#7b7268';

// The winding hut's roof from ridge to eave
const HUT = pitch(0.4, 0.36, 3, 0.2);

// A coal mine: a stout timber headframe over a stone-lined shaft with a red winding wheel turning on top, backstays
// braced toward a slate-roofed winding hut, a loaded cart on rails and heaps of coal
export const coalMine: ModelBuilder = ({seed}) => {
  const parts: Object3D[] = [];
  // The shaft sits under the frame; the wheel rides forward of it so the hoist rope drops straight into the shaft
  const [cx, cz] = [0.62, 0.52];
  const rim = 0.26;
  const [wheelY, wheelZ] = [1.25, cz + rim];
  // The hut stands in line with the wheel
  const [hz0, hz1] = [1.34, 1.84];
  const [hx0, hx1] = [cx - 0.3, cx + 0.3];
  const wall = 0.42;
  const ridge = wall + dropAt(HUT, 0.3) + UNDER;

  // Pit yard: trodden earth black with coal dust round the heaps and the track
  parts.push(slab(1.84, 0.014, 1.84, YARD, 1, 0, 1));
  [
    [1.44, 1.44, 0.46, 0.44],
    [1.4, 0.52, 0.5, 0.28],
    [0.62, 0.56, 0.42, 0.42],
  ].forEach(([x, z, rx, rz], index) => parts.push(patch(rx, rz, '#55504e', x, z, seed + index)));
  [
    [0.14, 1.1],
    [1.88, 1.9],
    [1.86, 0.14],
    [1.1, 1.88],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index, 'foliageDark')));

  // Shaft collar: a ring of stone round the dark shaft
  parts.push(chunk(0.4, 0.1, 0.4, {color: '#1c1a1d', drift: 0, mottle: 0.02}, cx, 0, cz, {radius: 0}));
  [
    [-0.2, -0.2, 0.2, -0.2],
    [0.2, -0.2, 0.2, 0.2],
    [0.2, 0.2, -0.2, 0.2],
    [-0.2, 0.2, -0.2, -0.2],
  ].forEach(([x0, z0, x1, z1], index) =>
    parts.push(
      stoneCourse(cx + x0, cz + z0, cx + x1, cz + z1, 0, 0.13, 0.1, seed + index * 5, {each: 0.17, paint: 'stoneGrey'}),
    ),
  );

  // Headframe: four stout legs, sheave beams on top carrying the wheel's bearings, and backstays leaning toward the
  // hut against the pull of the rope
  parts.push(tower('timber', cx, cz, 0.31, 0.13, 1.06, [0.44, 0.82], 0.095, seed));
  [-1, 1].forEach((side) => {
    const x = cx + side * 0.13;
    parts.push(beam(0.095, 'timber', [x, 1.1, cz - 0.2], [x, 1.1, wheelZ + 0.17], {radius: 0.022}));
    parts.push(chunk(0.09, 0.15, 0.13, 'timberDark', x, 1.14, wheelZ, {radius: 0.02}));
    parts.push(beam(0.085, 'timber', [x, 1.06, wheelZ + 0.1], [x + side * 0.07, 0.03, 1.2], {radius: 0.02}));
    parts.push(stone(0.17, 0.07, 0.17, x + side * 0.07, 0, 1.2, seed + side + 20, {paint: 'stoneGrey'}));
  });
  parts.push(beam(0.07, 'timber', [cx - 0.17, 0.5, 1.0], [cx + 0.17, 0.5, 1.0], {radius: 0.016}));

  // The winding wheel, painted red
  parts.push(
    animated(
      'spin',
      cx,
      wheelY,
      wheelZ,
      ...spoked(rim, 'red', 0.055, 0.07, 3, 12),
      roller(0.03, 0.36, 'ironDark', 0, 0, 0, 'x', 6),
    ),
  );

  // Hoist rope down the shaft with its hook, and the winding rope from the wheel to the hut
  parts.push(beam(0.024, 'rope', [cx, wheelY, cz], [cx, 0.3, cz], {radius: 0}));
  parts.push(chunk(0.06, 0.09, 0.06, 'ironDark', cx, 0.22, cz, {radius: 0.014}));
  parts.push(
    beam(0.024, 'rope', [cx, wheelY + rim * 0.62, wheelZ + rim * 0.78], [cx, wall + 0.12, hz0 + 0.02], {radius: 0}),
  );

  // Winding hut: stone walls between timber corner posts under a slate roof, a red door in the gable that faces the
  // sun and a dark slot in the other for the rope
  parts.push(
    chunk(0.54, wall, hz1 - hz0 - 0.06, {color: shade('stoneGrey', -0.2), drift: 0}, cx, 0, (hz0 + hz1) / 2, {
      radius: 0,
    }),
  );
  [0, 1, 2].forEach((course) => {
    const y = course * 0.14;
    const salt = seed + course * 11;
    parts.push(
      stoneCourse(hx0 + 0.05, hz1 - 0.03, hx1 - 0.05, hz1 - 0.03, y, 0.14, 0.08, salt + 1, {
        each: 0.16,
        paint: 'stoneGrey',
      }),
    );
    parts.push(
      stoneCourse(hx0 + 0.05, hz0 + 0.03, hx1 - 0.05, hz0 + 0.03, y, 0.14, 0.08, salt + 2, {
        each: 0.16,
        paint: 'stoneGrey',
      }),
    );
    parts.push(
      stoneCourse(hx1 - 0.03, hz0 + 0.05, hx1 - 0.03, hz1 - 0.05, y, 0.14, 0.08, salt + 3, {
        each: 0.16,
        paint: 'stoneGrey',
      }),
    );
    parts.push(
      stoneCourse(hx0 + 0.03, hz0 + 0.05, hx0 + 0.03, hz1 - 0.05, y, 0.14, 0.08, salt + 4, {
        each: 0.16,
        paint: 'stoneGrey',
      }),
    );
  });
  [hx0 + 0.03, hx1 - 0.03].forEach((x) =>
    [hz0 + 0.03, hz1 - 0.03].forEach((z) => parts.push(chunk(0.1, wall, 0.1, 'timberDark', x, 0, z, {radius: 0.022}))),
  );
  parts.push(plate(gablePoints(HUT, 0.3, ridge - wall), hz1 - hz0, 'wood', cx, wall, hz0, 'z'));
  [hz0 - 0.012, hz1 + 0.012].forEach((z) =>
    parts.push(beam(0.085, 'timberDark', [hx0 - 0.03, wall, z], [hx1 + 0.03, wall, z], {depth: 0.07, radius: 0.02})),
  );
  parts.push(
    chunk(0.14, 0.12, 0.04, {color: '#1c1a1d', drift: 0, mottle: 0.02}, cx, wall + 0.06, hz0 - 0.03, {radius: 0}),
  );
  parts.push(chunk(0.3, 0.38, 0.03, 'timberDark', cx, 0, hz1 + 0.012, {radius: 0}));
  parts.push(facing(cx, 0, hz1 + 0.03, 0, doorUnit(0.2, 0.33, {paint: 'red'})));
  parts.push(chunk(0.3, 0.035, 0.12, 'stoneGrey', cx, 0, hz1 + 0.09, {radius: 0.012, seat: true}));
  parts.push(
    tiledRoof({length: hz1 - hz0 + 0.14, paint: 'roofSlate', profile: HUT, seed}, cx, ridge, (hz0 + hz1) / 2, 'z'),
  );
  [-1, 1].forEach((end) =>
    parts.push(
      facing(
        cx,
        ridge,
        (hz0 + hz1) / 2,
        1,
        bargeBoards(HUT, 0.07, 0.05, 'timberDark', end * ((hz1 - hz0) / 2 + 0.045), 0.07),
      ),
    ),
  );

  // Rails from the shaft with a cart of coal
  parts.push(facing(0, 0, cz, 1, track(0.96, 1.88)));
  parts.push(chunk(0.07, 0.1, 0.4, 'timber', 1.895, 0.012, cz, {radius: 0.02, seat: true}));
  parts.push(
    facing(
      1.44,
      0,
      cz,
      1,
      cart(
        'red',
        seed,
        blob(0.13, 0.08, 0.17, 'coal', 0, 0.37, 0, 1),
        ...[
          [-0.06, 0.41, -0.09],
          [0.05, 0.43, 0.02],
          [-0.03, 0.42, 0.1],
          [0.07, 0.4, -0.12],
          [0.0, 0.46, -0.03],
        ].map(([x, y, z], index) =>
          chunk(0.1, 0.08, 0.09, pick(index % 3 ? COAL : SHEEN, seed + index + 7), x, y, z, {
            radius: 0.026,
            seat: true,
            turn: hash(seed, index, 91) * 3,
          }),
        ),
      ),
    ),
  );

  // Coal heaps, a shovel and two baskets filled for carrying
  parts.push(heap(0.38, 0.32, 1.46, 1.44, seed + 9, COAL, SHEEN, 4));
  parts.push(heap(0.17, 0.13, 1.08, 1.74, seed + 12, COAL, SHEEN, 4));
  parts.push(beam(0.035, 'woodLight', [1.5, 0.28, 1.52], [1.66, 0.66, 1.6], {radius: 0.01}));
  parts.push(tilted(1.485, 0.22, 1.515, -0.4, 0, chunk(0.1, 0.13, 0.03, 'iron', 0, 0, 0, {radius: 0.01})));
  [
    [1.02, 1.12],
    [1.78, 0.98],
  ].forEach(([x, z], index) => {
    parts.push(cylinder(0.085, 0.15, '#a98652', x, 0.012, z, {segments: 8, top: 1.22}));
    parts.push(cylinder(0.108, 0.03, '#8c6a3c', x, 0.15, z, {segments: 8}));
    parts.push(blob(0.085, 0.05, 0.085, 'coal', x, 0.18, z, 1));
    parts.push(
      chunk(0.06, 0.05, 0.055, pick(SHEEN, seed + index), x + 0.02, 0.19, z - 0.01, {
        radius: 0.016,
        seat: true,
        turn: 0.5,
      }),
    );
  });
  return group(...parts);
};

// Freshly cut stone, and the weathered rock it is cut from
const CUT: Color[] = ['#b39a68', '#a48b5b', '#bfa672', '#967e52', '#ab9261'];
const WORN: Color[] = ['#84735a', '#77674f', '#8f7e63', '#6d5e48'];

// A bench of quarried blocks from (x0, z0) to (x1, z1), `deep` across: blocks of uneven length with dark joints
// between them, each in one of the stone's tones
const bench = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  h: number,
  deep: number,
  salt: number,
  colors: readonly Color[],
) => {
  const total = Math.hypot(x1 - x0, z1 - z0);
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const count = Math.max(1, Math.round(total / 0.33));
  const shares = Array.from({length: count}, (_, index) => 0.75 + hash(salt, index, 4) * 0.5);
  const sum = shares.reduce((all, share) => all + share, 0);
  const parts: Object3D[] = [
    chunk(
      alongX ? total - 0.04 : deep - 0.04,
      h - 0.03,
      alongX ? deep - 0.04 : total - 0.04,
      {color: shade('stoneDark', -0.14), drift: 0},
      (x0 + x1) / 2,
      y,
      (z0 + z1) / 2,
      {radius: 0},
    ),
  ];
  let at = 0;
  shares.forEach((share, index) => {
    const long = (share / sum) * total;
    const middle = (at + long / 2) / total;
    parts.push(
      chunk(
        alongX ? long - 0.014 : deep,
        h * (0.96 + hash(salt, index, 21) * 0.08),
        alongX ? deep : long - 0.014,
        {color: pick(colors, salt * 7 + index), mottle: 0.07, rise: 0.1},
        x0 + (x1 - x0) * middle,
        y,
        z0 + (z1 - z0) * middle,
        {radius: 0.032, salt: salt * 7 + index, seat: true},
      ),
    );
    at += long;
  });
  return group(...parts);
};

// A quarry: benches of pale cut stone stepping up to rough rock on two sides of the pit floor, a timber crane on
// the lowest bench swinging a block out on its rope, a stack of dressed blocks, a ladder and a barrow of rubble
export const quarry: ModelBuilder = ({seed}) => {
  const parts: Object3D[] = [];
  const [mx, mz] = [1.62, 0.4];
  const step = 0.24;
  const foot: Point = [mx - 0.04, step + 0.26, mz + 0.06];
  const tip: Point = [1.26, 1.2, 1.08];

  // Pit floor: bare stone, white with dust where the blocks are dressed
  parts.push(slab(1.84, 0.014, 1.84, '#86775c', 1, 0, 1));
  [
    [1.02, 1.58, 0.36, 0.28],
    [1.26, 1.06, 0.3, 0.26],
    [1.6, 1.56, 0.22, 0.26],
  ].forEach(([x, z, rx, rz], index) => parts.push(patch(rx, rz, '#b9ae95', x, z, seed + index)));

  // Benches: steps of big cut blocks along the back and the left, the back one left low at its far end for the
  // crane to stand on
  parts.push(bench(0.1, 0.4, 1.9, 0.4, 0, step, 0.6, seed + 1, CUT));
  parts.push(bench(0.1, 0.3, 1.3, 0.3, step - 0.01, step, 0.4, seed + 2, CUT));
  parts.push(bench(0.1, 0.2, 0.98, 0.2, step * 2 - 0.02, step, 0.2, seed + 3, WORN));
  parts.push(bench(0.35, 0.7, 0.35, 1.9, 0, step, 0.5, seed + 4, CUT));
  parts.push(bench(0.24, 0.5, 0.24, 1.36, step - 0.01, step, 0.28, seed + 5, CUT));
  parts.push(bench(0.19, 0.3, 0.19, 0.86, step * 2 - 0.02, step, 0.18, seed + 6, WORN));

  // Rough rock and turf where the hill is still uncut
  [
    [0.3, 0.2, 0.26, 0.27, 0.68, 0.25],
    [0.22, 0.14, 0.2, 0.6, 0.69, 0.2],
    [0.2, 0.15, 0.24, 0.2, 0.69, 0.56],
    [0.2, 0.11, 0.2, 0.2, 0.46, 1.18],
    [0.2, 0.11, 0.2, 1.12, 0.46, 0.2],
  ].forEach(([w, h, d, x, y, z], index) => parts.push(crag(w, h, d, x, y, z, seed + index * 3, WORN)));
  parts.push(blob(0.13, 0.03, 0.11, 'lawn', 0.29, 0.87, 0.26, 1));
  parts.push(facing(0, 0.88, 0, 0, tuft(0.25, 0.3, seed + 1), tuft(0.36, 0.22, seed + 2)));
  parts.push(facing(0, 0.7, 0, 0, tuft(0.84, 0.2, seed + 3), tuft(0.19, 0.82, seed + 4)));

  // A block wedged off the back bench with the wedge holes for the next one, rubble at the foot of the faces and
  // a ladder up them
  parts.push(
    chunk(0.3, 0.2, 0.24, 'stoneLight', 1.0, 0.014, 0.88, {radius: 0.03, salt: seed + 30, seat: true, turn: 0.2}),
  );
  [0, 1, 2, 3].forEach((index) =>
    parts.push(chunk(0.03, 0.012, 0.03, 'stoneDark', 0.72 + index * 0.1, step, 0.6, {radius: 0, seat: true})),
  );
  parts.push(chunk(0.035, 0.07, 0.035, 'iron', 1.12, step - 0.01, 0.6, {radius: 0.008, seat: true}));
  [
    [0.72, 0.8, 0.1],
    [1.46, 0.78, 0.08],
    [0.68, 1.3, 0.09],
    [0.72, 1.84, 0.07],
    [1.84, 0.8, 0.07],
    [1.3, 0.8, 0.06],
    [0.84, 1.14, 0.06],
  ].forEach(([x, z, size], index) =>
    parts.push(crag(size * 1.3, size * 0.8, size, x, 0.014, z, seed + index + 40, CUT)),
  );
  const rails: Point[][] = [0.96, 1.1].map((z) => [
    [0.76, 0.014, z],
    [0.44, 0.56, z],
  ]);
  rails.forEach(([low, high]) => parts.push(beam(0.04, 'woodLight', low, high, {radius: 0.01})));
  [0.2, 0.42, 0.64, 0.86].forEach((t) =>
    parts.push(
      beam(0.035, 'woodLight', along(rails[0][0], rails[0][1], t), along(rails[1][0], rails[1][1], t), {
        radius: 0.008,
      }),
    ),
  );

  // Crane: a mast braced on crossed sills, a jib held by a stay, and a winch with a blue hand wheel
  parts.push(beam(0.075, 'timberDark', [mx - 0.24, step + 0.03, mz], [mx + 0.24, step + 0.03, mz], {radius: 0.018}));
  parts.push(beam(0.08, 'timberDark', [mx, step + 0.032, mz - 0.22], [mx, step + 0.032, mz + 0.22], {radius: 0.018}));
  parts.push(chunk(0.105, 1.04, 0.105, 'timber', mx, step, mz, {radius: 0.024}));
  parts.push(chunk(0.15, 0.05, 0.15, 'timberDark', mx, step + 1.03, mz, {radius: 0.014}));
  [
    [-0.22, 0],
    [0.22, 0],
    [0, -0.2],
  ].forEach(([dx, dz]) =>
    parts.push(
      beam(0.055, 'timber', [mx + dx, step + 0.06, mz + dz], [mx + dx * 0.16, step + 0.4, mz + dz * 0.16], {
        radius: 0.014,
      }),
    ),
  );
  parts.push(beam(0.09, 'timber', foot, tip, {radius: 0.022}));
  parts.push(beam(0.028, 'rope', [mx, step + 1.03, mz], tip, {radius: 0}));
  parts.push(chunk(0.08, 0.09, 0.08, 'ironDark', tip[0], tip[1] - 0.05, tip[2], {radius: 0.018}));
  parts.push(roller(0.055, 0.2, 'rope', mx, step + 0.5, mz + 0.1, 'x', 8));
  [-0.1, 0.1].forEach((dx) => parts.push(roller(0.075, 0.03, 'timberDark', mx + dx, step + 0.5, mz + 0.1, 'x', 8)));
  parts.push(facing(mx + 0.15, step + 0.5, mz + 0.1, 0, ...spoked(0.13, 'blue', 0.04, 0.045, 2, 8)));
  parts.push(beam(0.024, 'rope', [mx, step + 0.54, mz + 0.13], along(foot, tip, 0.96), {radius: 0}));

  // The block on the rope
  parts.push(
    animated(
      'sway',
      tip[0],
      tip[1] - 0.06,
      tip[2],
      beam(0.028, 'rope', [0, 0, 0], [0, -0.44, 0], {radius: 0}),
      chunk(0.055, 0.07, 0.055, 'ironDark', 0, -0.5, 0, {radius: 0.014}),
      ...[-0.075, 0.075].flatMap((x) => [
        beam(0.024, 'rope', [0, -0.48, 0], [x, -0.535, 0], {radius: 0}),
        chunk(0.036, 0.2, 0.236, 'rope', x, -0.735, 0, {radius: 0.008}),
      ]),
      chunk(0.28, 0.17, 0.21, 'stoneLight', 0, -0.72, 0, {radius: 0.03, salt: seed + 3}),
    ),
  );

  // Dressed blocks stacked on bearers, with the mason's mallet left on top
  const [sx, sz] = [1.0, 1.6];
  [-0.13, 0.13].forEach((dx) =>
    parts.push(chunk(0.06, 0.04, 0.48, 'timberDark', sx + dx, 0.014, sz, {radius: 0.01, seat: true})),
  );
  [
    [-0.135, 0, -0.118],
    [0.135, 0, -0.118],
    [-0.135, 0, 0.118],
    [0.135, 0, 0.118],
    [-0.11, 1, -0.06],
    [0.16, 1, -0.1],
  ].forEach(([dx, row, dz], index) =>
    parts.push(
      stone(0.25, 0.16, 0.215, sx + dx, 0.05 + row * 0.158, sz + dz, seed + index + 60, {
        paint: 'stoneLight',
        turn: row ? (hash(seed, index, 3) - 0.5) * 0.16 : 0,
      }),
    ),
  );
  parts.push(roller(0.04, 0.1, 'wood', sx - 0.1, 0.4, sz - 0.06, 'x', 8));
  parts.push(beam(0.03, 'woodLight', [sx - 0.1, 0.4, sz - 0.06], [sx - 0.08, 0.385, sz + 0.14], {radius: 0.008}));

  // A blue barrow of rubble
  parts.push(
    facing(
      1.58,
      0.014,
      1.5,
      1,
      chunk(0.25, 0.12, 0.32, 'blue', 0, 0.11, 0, {radius: 0.024}),
      chunk(0.19, 0.02, 0.26, {color: '#3a3a3a', drift: 0}, 0, 0.214, 0, {radius: 0}),
      ...[
        [-0.04, -0.05],
        [0.05, 0.03],
        [-0.02, 0.09],
      ].map(([x, z], index) => crag(0.1, 0.07, 0.09, x, 0.215, z, seed + index + 70, ['stoneLight', 'stone'])),
      roller(0.085, 0.055, 'timberDark', 0, 0.085, 0.25, 'x', 10),
      roller(0.03, 0.2, 'ironDark', 0, 0.085, 0.25, 'x', 6),
      ...[-1, 1].flatMap((side) => [
        beam(0.035, 'wood', [side * 0.09, 0.13, 0.1], [side * 0.09, 0.085, 0.26], {radius: 0.008}),
        beam(0.038, 'woodLight', [side * 0.11, 0.2, -0.12], [side * 0.14, 0.27, -0.4], {radius: 0.01}),
        chunk(0.04, 0.12, 0.04, 'wood', side * 0.1, 0, -0.11, {radius: 0.01}),
      ]),
    ),
  );
  return group(...parts);
};

// The lodge roof from ridge to eave
const LODGE = pitch(0.6, 0.72, 5, 0.2);

// Peeled wall logs, a little redder than bark
const WALL_LOGS: Color[] = ['timber', 'wood', '#8a5631', '#75492c'];

// The outline of a hide pegged out by its four legs, round the origin
const HIDE = [
  [-0.2, 0.2],
  [-0.1, 0.16],
  [-0.04, 0.2],
  [0.04, 0.2],
  [0.1, 0.16],
  [0.2, 0.2],
  [0.15, 0.08],
  [0.14, -0.08],
  [0.2, -0.2],
  [0.1, -0.17],
  [0.03, -0.21],
  [-0.03, -0.21],
  [-0.1, -0.17],
  [-0.2, -0.2],
  [-0.14, -0.08],
  [-0.15, 0.08],
];

// A hunting lodge: a cabin of stacked logs crossed at the corners under a steep roof, antlers over a red door in
// the gable that faces the sun, a stone chimney, a hide stretched on a frame, an archery target and a campfire with
// a pot over it
export const huntingLodge: ModelBuilder = ({seed}) => {
  const parts: Object3D[] = [];
  const [cx, cz] = [0.74, 0.72];
  const [w, d] = [0.94, 0.9];
  const [x0, x1, z0, z1] = [cx - w / 2, cx + w / 2, cz - d / 2, cz + d / 2];
  const r = 0.068;
  const course = 0.125;
  const base = 0.05;
  const top = base + course * 5.5;
  const ridge = top + dropAt(LODGE, w / 2) + UNDER;
  const length = d + 0.24;
  const door = 0.46;
  const [fx, fz] = [1.44, 1.52];

  // A clearing: grass worn to earth by the door and round the fire
  parts.push(slab(1.84, 0.012, 1.84, 'lawn', 1, 0, 1));
  [
    [cx + 0.1, 1.44, 0.3, 0.26],
    [fx, fz, 0.34, 0.3],
  ].forEach(([x, z, rx, rz], index) => parts.push(patch(rx, rz, '#b89766', x, z, seed + index, 0.012)));
  [
    [0.14, 1.2],
    [0.9, 1.88],
    [1.88, 1.86],
    [1.84, 0.16],
    [1.36, 0.14],
    [0.12, 0.2],
    [1.1, 1.3],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));
  parts.push(flower(0.16, 1.84, seed, 'petalWhite'));
  parts.push(flower(1.86, 1.3, seed + 1, 'petalYellow'));
  parts.push(stone(0.1, 0.05, 0.08, 1.84, 0.012, 0.44, seed + 80, {turn: 0.4}));

  // Stones under the walls and a dark heart behind the logs
  parts.push(stoneCourse(x0 + r, z1 - r, x1 - r, z1 - r, 0, base + 0.02, 0.12, seed + 1));
  parts.push(stoneCourse(x0 + r, z0 + r, x1 - r, z0 + r, 0, base + 0.02, 0.12, seed + 2));
  parts.push(stoneCourse(x1 - r, z0 + r, x1 - r, z1 - r, 0, base + 0.02, 0.12, seed + 3));
  parts.push(stoneCourse(x0 + r, z0 + r, x0 + r, z1 - r, 0, base + 0.02, 0.12, seed + 4));
  parts.push(chunk(w - r * 2, top - 0.02, d - r * 2, {color: '#4c311f', drift: 0}, cx, 0.02, cz, {radius: 0}));
  parts.push(
    plate(gablePoints(LODGE, w / 2 - 0.03, ridge - top), d - r * 2, {color: '#4c311f', drift: 0}, cx, top, z0 + r, 'z'),
  );

  // Walls: logs along the front and back, and half a course higher along the sides so the corners cross
  [0, 1, 2, 3, 4].forEach((index) => {
    const y = base + r + index * course;
    const salt = seed + index * 4;
    parts.push(log(r, w + 0.2, cx, y, z0 + r, 'x', salt, WALL_LOGS));
    if (y - r < base + door) {
      [-1, 1].forEach((side) =>
        parts.push(log(r, w / 2 - 0.08, cx + side * (w / 4 + 0.14), y, z1 - r, 'x', salt + 1 + side, WALL_LOGS)),
      );
    } else parts.push(log(r, w + 0.2, cx, y, z1 - r, 'x', salt + 1, WALL_LOGS));
    parts.push(log(r, d + 0.2, x0 + r, y + course / 2, cz, 'z', salt + 2, WALL_LOGS));
    parts.push(log(r, d + 0.2, x1 - r, y + course / 2, cz, 'z', salt + 3, WALL_LOGS));
  });
  // Gables: shorter and shorter logs up to the ridge
  [5, 6, 7, 8].forEach((index) => {
    const y = base + r + index * course;
    const half = outAt(LODGE, ridge - UNDER - y - r) - 0.02;
    [z0 + r, z1 - r].forEach((z, end) =>
      parts.push(log(r, half * 2, cx, y, z, 'x', seed + index * 4 + end, WALL_LOGS)),
    );
  });

  // Door in a timber frame with a stone step, antlers on a board above it
  parts.push(chunk(0.44, door + 0.09, 0.06, 'timberDark', cx, base, z1 - 0.045, {radius: 0.012}));
  parts.push(facing(cx, base, z1 + 0.012, 0, doorUnit(0.28, door, {paint: 'red', straps: true})));
  parts.push(chunk(0.46, base, 0.2, 'stone', cx, 0, z1 + 0.1, {radius: 0.018, seat: true}));
  const antlerZ = z1 + 0.05;
  parts.push(chunk(0.14, 0.15, 0.05, 'woodLight', cx, base + door + 0.07, z1 + 0.005, {radius: 0.014}));
  [-1, 1].forEach((side) => {
    const root: Point = [cx + side * 0.03, base + door + 0.16, antlerZ];
    const elbow: Point = [cx + side * 0.2, base + door + 0.22, antlerZ];
    const crown: Point = [cx + side * 0.27, base + door + 0.42, antlerZ];
    parts.push(beam(0.045, 'cloth', root, elbow, {radius: 0.012}));
    parts.push(beam(0.042, 'cloth', elbow, crown, {radius: 0.012}));
    parts.push(
      beam(0.036, 'cloth', along(root, elbow, 0.5), [cx + side * 0.09, base + door + 0.34, antlerZ], {radius: 0.01}),
    );
    parts.push(
      beam(0.036, 'cloth', along(elbow, crown, 0.4), [cx + side * 0.16, base + door + 0.4, antlerZ], {radius: 0.01}),
    );
  });

  // A window in the side wall
  parts.push(chunk(0.05, 0.3, 0.32, 'timberDark', x1 - 0.03, 0.26, cz, {radius: 0.012}));
  parts.push(facing(x1 + 0.004, 0.33, cz, 1, windowUnit(0.17, 0.16, {seed, shutters: null})));

  // Roof, the boards under its ends and the chimney
  parts.push(tiledRoof({length, paint: 'roofGreen', profile: LODGE, seed}, cx, ridge, cz, 'z'));
  [-1, 1].forEach((end) =>
    parts.push(
      facing(cx, ridge, cz, 1, bargeBoards(LODGE, 0.085, 0.06, 'timberDark', end * (length / 2 - 0.02), 0.075)),
    ),
  );
  parts.push(
    chimney(cx - 0.25, ridge - dropAt(LODGE, 0.25) - 0.2, cz - 0.24, dropAt(LODGE, 0.25) + 0.4, 0.21, seed + 9),
  );

  // A hide stretched on a pole frame
  const [hx, hz] = [0.42, 1.66];
  [-0.27, 0.27].forEach((dx) =>
    parts.push(chunk(0.05, 0.64, 0.05, 'wood', hx + dx, 0, hz, {radius: 0.012, seat: true})),
  );
  [0.1, 0.6].forEach((y) => parts.push(beam(0.045, 'wood', [hx - 0.31, y, hz], [hx + 0.31, y, hz], {radius: 0.012})));
  parts.push(plate(HIDE, 0.022, {color: 'hide', mottle: 0.1}, hx, 0.35, hz - 0.011, 'z'));
  parts.push(
    plate(
      HIDE.map(([u, v]) => [u * 0.5, v * 0.5 + 0.01]),
      0.03,
      shade('hide', 0.08),
      hx,
      0.35,
      hz - 0.015,
      'z',
    ),
  );
  [
    [-0.19, 0.21, -0.25, 0.58],
    [0.19, 0.21, 0.25, 0.58],
    [-0.2, -0.2, -0.25, 0.12],
    [0.2, -0.2, 0.25, 0.12],
  ].forEach(([u, v, px, py]) => parts.push(beam(0.02, 'rope', [hx + u, 0.35 + v, hz], [hx + px, py, hz], {radius: 0})));

  // Archery target on a tripod, two arrows in it
  const [tx, tz] = [1.6, 0.66];
  parts.push(
    tilted(
      tx,
      0.44,
      tz,
      0,
      -0.16,
      roller(0.22, 0.08, 'thatch', 0, 0, 0, 'z', 14),
      roller(0.185, 0.09, 'cloth', 0, 0, 0, 'z', 14),
      roller(0.135, 0.1, 'red', 0, 0, 0, 'z', 12),
      roller(0.085, 0.11, 'cloth', 0, 0, 0, 'z', 10),
      roller(0.04, 0.12, 'red', 0, 0, 0, 'z', 8),
    ),
  );
  [-1, 1].forEach((side) =>
    parts.push(
      beam(0.045, 'wood', [tx + side * 0.15, 0.52, tz - 0.05], [tx + side * 0.24, 0, tz + 0.06], {radius: 0.012}),
    ),
  );
  parts.push(beam(0.045, 'wood', [tx, 0.6, tz - 0.07], [tx, 0, tz - 0.36], {radius: 0.012}));
  [
    [0.05, 0.5],
    [-0.08, 0.38],
  ].forEach(([dx, y]) => {
    const head: Point = [tx + dx, y, tz + 0.04];
    const nock: Point = [tx + dx * 1.4, y + 0.05, tz + 0.3];
    parts.push(beam(0.02, 'woodLight', head, nock, {radius: 0}));
    parts.push(beam(0.045, 'red', along(head, nock, 0.78), nock, {depth: 0.012, radius: 0}));
  });

  // Campfire in a ring of stones, a pot hung over it from two forked posts, and a log to sit on
  for (let index = 0; index < 7; index += 1) {
    const angle = (index / 7) * Math.PI * 2;
    parts.push(
      stone(0.085, 0.055, 0.07, fx + Math.cos(angle) * 0.16, 0.012, fz + Math.sin(angle) * 0.16, seed + index + 30, {
        paint: 'stoneGrey',
        turn: -angle,
      }),
    );
  }
  parts.push(cylinder(0.12, 0.02, {color: '#3a302b', drift: 0}, fx, 0.012, fz, {segments: 8}));
  parts.push(log(0.03, 0.24, fx, 0.05, fz, 'x', seed + 3));
  parts.push(log(0.03, 0.24, fx, 0.075, fz, 'z', seed + 4));
  parts.push(
    animated(
      'flicker',
      fx,
      0.07,
      fz,
      cone(0.09, 0.25, 'fire', 0, 0, 0, 6),
      cone(0.045, 0.13, 'glow', 0.02, 0, 0.02, 5),
    ),
  );
  [-0.25, 0.25].forEach((dx) =>
    parts.push(chunk(0.045, 0.5, 0.045, 'wood', fx + dx, 0, fz, {radius: 0.012, seat: true})),
  );
  parts.push(beam(0.035, 'timberDark', [fx - 0.3, 0.49, fz], [fx + 0.3, 0.49, fz], {radius: 0.008}));
  parts.push(chunk(0.02, 0.1, 0.02, 'ironDark', fx, 0.4, fz, {radius: 0}));
  parts.push(cylinder(0.06, 0.075, 'ironDark', fx, 0.33, fz, {segments: 8, top: 1.2}));
  parts.push(log(0.065, 0.4, 1.12, 0.077, 1.8, 'x', seed + 6));
  return group(...parts);
};

const STAVES: Color[] = ['wood', 'woodLight', '#a66f3f', '#b57b47'];

// An oil well: a tall timber derrick over the wellhead, a walking beam nodding on its post with a flywheel turning
// at its tail, a stone-kerbed pool of oil fed by a trough, banded barrels and a stave vat
export const oilWell: ModelBuilder = ({seed}) => {
  const parts: Object3D[] = [];
  const [cx, cz] = [0.6, 0.62];
  const [px, py] = [1.2, 0.82];
  const [wx, wy, wz] = [1.68, 0.3, cz + 0.15];
  const [poolX, poolZ] = [0.5, 1.5];
  const [vatX, vatZ] = [1.6, 1.54];

  // Sandy ground, dark where the oil has soaked in and darker still where it stands
  parts.push(slab(1.84, 0.014, 1.84, '#9c8159', 1, 0, 1));
  [
    [poolX + 0.04, poolZ, 0.42, 0.38],
    [1.1, 1.58, 0.3, 0.28],
    [1.5, 0.74, 0.3, 0.2],
    [1.62, 0.3, 0.24, 0.16],
  ].forEach(([x, z, rx, rz], index) => parts.push(patch(rx, rz, '#5d4936', x, z, seed + index)));
  [
    [cx, 1.06, 0.14, 0.16],
    [1.2, 1.62, 0.15, 0.13],
  ].forEach(([x, z, rx, rz], index) => parts.push(patch(rx, rz, '#3d3027', x, z, seed + index + 6, 0.017)));
  [
    [0.13, 0.14],
    [1.88, 1.88],
    [1.88, 0.14],
    [0.12, 1.06],
    [1.0, 0.13],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index, 'crop')));

  // Derrick on a plank floor over the wellhead, a crown block on top
  [0, 1, 2, 3, 4].forEach((index) =>
    parts.push(
      chunk(0.72, 0.035, 0.136, pick(PLANKS, seed + index), cx, 0.014, cz - 0.288 + index * 0.144, {
        radius: 0.01,
        salt: seed + index,
        seat: true,
      }),
    ),
  );
  parts.push(tower('timber', cx, cz, 0.34, 0.085, 1.42, [0.46, 1.1], 0.08, seed, 1));
  parts.push(chunk(0.27, 0.07, 0.27, 'timberDark', cx, 1.4, cz, {radius: 0.018}));
  [-0.06, 0.06].forEach((dx) => parts.push(chunk(0.04, 0.14, 0.12, 'timber', cx + dx, 1.47, cz, {radius: 0.01})));
  parts.push(roller(0.055, 0.07, 'ironDark', cx, 1.56, cz, 'x', 8));
  parts.push(cylinder(0.055, 0.2, 'ironDark', cx, 0.049, cz, {segments: 8}));
  parts.push(cylinder(0.08, 0.035, 'iron', cx, 0.2, cz, {segments: 8}));

  // Samson post braced on its sill, carrying the walking beam
  parts.push(chunk(0.86, 0.08, 0.17, 'timberDark', px + 0.14, 0.014, cz, {radius: 0.02, seat: true}));
  parts.push(chunk(0.17, 0.08, 0.6, 'timberDark', px, 0.016, cz, {radius: 0.02, seat: true}));
  parts.push(chunk(0.13, py - 0.14, 0.13, 'timber', px, 0.09, cz, {radius: 0.028}));
  parts.push(chunk(0.2, 0.07, 0.2, 'timberDark', px, py - 0.07, cz, {radius: 0.016}));
  [-1, 1].forEach((side) => {
    parts.push(beam(0.065, 'timber', [px + side * 0.3, 0.1, cz], [px + side * 0.04, 0.5, cz], {radius: 0.016}));
    parts.push(beam(0.065, 'timber', [px, 0.1, cz + side * 0.26], [px, 0.46, cz + side * 0.04], {radius: 0.016}));
  });
  parts.push(
    animated(
      'nod',
      px,
      py,
      cz,
      chunk(1.0, 0.115, 0.115, 'wood', 0.03, 0, 0, {radius: 0.026}),
      // The horsehead: flat toward the pivot, curved where the rod hangs from it
      chunk(0.13, 0.3, 0.15, 'timberDark', -0.5, -0.18, 0, {radius: 0.02}),
      roller(0.15, 0.15, 'timberDark', -0.45, -0.03, 0, 'z', 12),
      beam(0.026, 'ironDark', [-0.6, -0.03, 0], [-0.6, -0.56, 0], {radius: 0}),
      chunk(0.15, 0.17, 0.19, 'ironDark', 0.44, -0.16, 0, {radius: 0.02}),
      chunk(0.05, 0.03, 0.13, 'ironDark', 0, 0.115, 0, {radius: 0}),
      // The rod that the crank drives the tail with
      beam(0.045, 'wood', [0.46, -0.08, 0.105], [0.46, -0.45, 0.105], {radius: 0.01}),
    ),
  );

  // Flywheel and crank at the beam's tail, turning on a block
  parts.push(chunk(0.14, wy + 0.05, 0.13, 'timberDark', wx, 0.014, cz, {radius: 0.022, seat: true}));
  parts.push(roller(0.032, 0.3, 'ironDark', wx, wy, cz + 0.05, 'z', 6));
  parts.push(facing(wx, wy, wz, 1, animated('spin', 0, 0, 0, ...spoked(0.2, 'teal', 0.05, 0.055, 2, 10))));

  // Pool of oil in a ring of stones, fed from the wellhead by a trough
  for (let index = 0; index < 11; index += 1) {
    const angle = (index / 11) * Math.PI * 2;
    parts.push(
      stone(
        0.15,
        0.075,
        0.1,
        poolX + Math.sin(angle) * 0.31,
        0.012,
        poolZ + Math.cos(angle) * 0.29,
        seed + index + 30,
        {
          paint: 'stoneGrey',
          turn: angle,
        },
      ),
    );
  }
  parts.push(cylinder(0.3, 0.05, 'oil', poolX, 0.012, poolZ, {segments: 14}));
  parts.push(patch(0.1, 0.045, '#3f3d47', poolX - 0.06, poolZ - 0.08, seed + 3, 0.062));
  parts.push(patch(0.05, 0.03, '#3f3d47', poolX + 0.1, poolZ + 0.07, seed + 4, 0.062));
  parts.push(beam(0.09, 'wood', [cx - 0.02, 0.15, cz + 0.32], [poolX + 0.04, 0.1, poolZ - 0.24], {radius: 0.014}));
  parts.push(
    beam(0.05, 'oil', [cx - 0.02, 0.176, cz + 0.32], [poolX + 0.04, 0.126, poolZ - 0.24], {depth: 0.045, radius: 0}),
  );
  [0.25, 0.75].forEach((t) => {
    const [x, , z] = along([cx - 0.02, 0, cz + 0.32], [poolX + 0.04, 0, poolZ - 0.24], t);
    parts.push(chunk(0.16, 0.1, 0.05, 'timberDark', x, 0.014, z, {radius: 0.012, seat: true}));
  });

  // Barrels banded in teal and red
  parts.push(...barrel(1.0, 0.014, 1.5, {hoops: 'teal', lid: 'timberDark', staves: pick(STAVES, seed + 1)}));
  parts.push(...barrel(1.2, 0.014, 1.66, {hoops: 'red', lid: 'timberDark', staves: pick(STAVES, seed + 2)}));
  parts.push(...barrel(1.04, 0.014, 1.76, {hoops: 'teal', lid: 'timberDark', staves: pick(STAVES, seed + 3)}));
  parts.push(...barrel(1.5, 0.014, 0.24, {hoops: 'teal', lid: 'timberDark', staves: pick(STAVES, seed + 4)}));
  parts.push(...barrel(1.74, 0.014, 0.3, {hoops: 'red', lid: 'timberDark', staves: pick(STAVES, seed + 5)}));

  // Stave vat on bearers, brim full
  [-0.13, 0.13].forEach((dz) =>
    parts.push(chunk(0.5, 0.05, 0.08, 'timberDark', vatX, 0.014, vatZ + dz, {radius: 0.012, seat: true})),
  );
  parts.push(cylinder(0.26, 0.27, {color: 'woodLight', mottle: 0.12}, vatX, 0.06, vatZ, {segments: 14, top: 0.92}));
  [0.1, 0.25].forEach((y) =>
    parts.push(
      cylinder(0.26 * (1 - (y - 0.06) * 0.3) + 0.008, 0.04, 'ironDark', vatX, y, vatZ, {segments: 14, top: 0.985}),
    ),
  );
  parts.push(cylinder(0.215, 0.012, 'oil', vatX, 0.325, vatZ, {segments: 14}));
  return group(...parts);
};
