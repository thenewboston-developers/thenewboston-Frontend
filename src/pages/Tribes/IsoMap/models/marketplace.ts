// The marketplace: the square in a country's town where goods and weapons are bought and sold. It is not one roof
// but a pair of stalls on a cobbled square, built like the house from separate stones, timbers and tiles, under
// canvas striped in plum and cream: plum is the marketplace's colour, as blue is the warehouse's.

import {Object3D} from 'three';

import {
  beam,
  blob,
  chunk,
  cone,
  cylinder,
  dye,
  facing,
  group,
  Hex,
  jitter,
  ModelBuilder,
  mottled,
  Paint,
  pennant,
  roller,
  shade,
  Wash,
} from './kit';
import {barrel, footing, lantern, plate, stone, stoneCourse, tiledCone, tuft} from './parts';
import {boarding, coinChest, doorLeaf, paving, post} from './works';

type Color = Hex | Paint;

// The marketplace's plum, as canvas, as paint and as roof tiles, and the dark bed the tiles lie on
export const PLUM: Hex = '#7b3f6e';
const PLUM_UNDER: Hex = '#3a1d35';
const AWNING: Wash[] = [
  {color: PLUM, drift: 0.01, mottle: 0.05},
  {color: 'cloth', drift: 0.01, mottle: 0.04},
];
// Dark earth between the cobbles
const EARTH: Wash = {color: '#8f7a5e', drift: 0, mottle: 0.04};
// The inside of the hut, seen between its planks
const GLOOM: Wash = {color: '#33232c', drift: 0};
// Fired clay, and the colours cloth is dyed
const CLAY: Hex = '#c8744a';
const DYES: Color[] = ['mustard', 'teal', '#f1e2c2', 'red', '#a8689a', 'sage'];
// The lengths of cloth hung up to be looked at
const HUNG: Color[] = ['mustard', '#a8689a', 'teal'];

// The cut edge of a hanging cloth `wide` across: a point between two shoulders, hung from v = 0 around u = 0
const scallop = (wide: number, drop: number) => [
  [-wide / 2 + 0.003, 0],
  [-wide / 2 + 0.003, -drop * 0.45],
  [0, -drop],
  [wide / 2 - 0.003, -drop * 0.45],
  [wide / 2 - 0.003, 0],
];

// How long a stall is, from end to end of its frame
const LONG = 0.94;
// Where its posts stand: at the back, at the front, and how far out from the middle
const BACK = -0.32;
const FRONT = 0.34;
const REACH = LONG / 2 - 0.05;
// How high the top of its counter is
const COUNTER = 0.42;

// How high a stall's canvas is at `z`: it falls from the back toward the counter
const canvasAt = (z: number) => 0.99 - z * 0.33;

// A market stall built round the origin with its counter toward +z: four posts on stone pads under a canvas of plum
// and cream stripes that falls toward the front and ends in a scalloped edge, the same cloth hung down the back, and
// a plank counter that stands out past the canvas so what lies on it is seen
const stall = (seed: number) => {
  const parts: Object3D[] = [];
  [-1, 1].forEach((end) => {
    const x = end * REACH;
    parts.push(...post(x, BACK, canvasAt(BACK) - 0.03, seed + end, 0.075));
    parts.push(...post(x, FRONT, canvasAt(FRONT) - 0.03, seed + 4 + end, 0.075));
    parts.push(
      beam(0.05, 'timber', [x, canvasAt(BACK) - 0.05, BACK], [x, canvasAt(FRONT) - 0.05, FRONT], {radius: 0.012}),
    );
    parts.push(
      beam(0.04, 'timber', [x, 0.6, FRONT], [x - end * 0.17, canvasAt(FRONT) - 0.075, FRONT], {radius: 0}),
      beam(0.04, 'timber', [x, 0.82, BACK], [x - end * 0.17, canvasAt(BACK) - 0.075, BACK], {radius: 0}),
    );
  });
  [BACK, FRONT].forEach((z) =>
    parts.push(
      beam(0.055, 'timber', [-LONG / 2, canvasAt(z) - 0.058, z], [LONG / 2, canvasAt(z) - 0.058, z], {radius: 0.014}),
    ),
  );

  // The canvas, the scalloped edge along its front and the cloth down the back
  const strips = 7;
  const wide = (LONG + 0.1) / strips;
  for (let index = 0; index < strips; index += 1) {
    const x = -(LONG + 0.1) / 2 + wide * (index + 0.5);
    const cloth = AWNING[index % 2];
    parts.push(
      beam(0.024, cloth, [x, canvasAt(-0.4), -0.4], [x, canvasAt(0.46), 0.46], {depth: wide - 0.004, radius: 0}),
    );
    parts.push(plate(scallop(wide, 0.1), 0.014, cloth, x, canvasAt(0.46) - 0.006, 0.446, 'z'));
    parts.push(chunk(wide - 0.004, canvasAt(-0.372) - 0.44, 0.014, cloth, x, 0.42, -0.372, {radius: 0}));
  }

  // The counter: thick boards on four legs
  parts.push(chunk(LONG - 0.26, 0.045, 0.46, 'woodLight', 0, 0.375, 0.17, {radius: 0.012}));
  [-1, 1].forEach((end) =>
    [0, 0.34].forEach((z) =>
      parts.push(chunk(0.055, 0.36, 0.055, 'timber', end * (LONG / 2 - 0.2), 0.02, z, {radius: 0, seat: true})),
    ),
  );
  return parts;
};

// A bolt of cloth `long` from end to end round a wooden core, lying with its middle at (x, y, z)
const bolt = (x: number, y: number, z: number, long: number, axis: 'x' | 'z', paint: Color) => [
  roller(0.05, long, {color: paint, mottle: 0.05}, x, y, z, axis, 8),
  roller(0.02, long + 0.03, 'woodCut', x, y, z, axis, 6),
];

// The cloth merchant's goods: bolts piled on the counter, folded lengths beside them, a few lengths hung at one end,
// a basket of bolts on the ground and a rug over the rail at the back. `end` is the end of the stall the lengths
// hang at.
const drapery = (seed: number, end: number) => {
  const parts: Object3D[] = [];
  const start = -end * (LONG / 2 - 0.24);
  // Bolts lying front to back, three below, two in the dips between them and one on top
  [3, 2, 1].forEach((count, row) => {
    for (let index = 0; index < count; index += 1) {
      const x = start + end * (index + row * 0.5) * 0.104;
      const paint = DYES[(index + row * 2 + Math.floor(jitter(seed, 3) * 6)) % DYES.length];
      parts.push(...bolt(x, COUNTER + 0.05 + row * 0.088, 0.17 + row * 0.01, 0.34 - row * 0.02, 'z', paint));
    }
  });
  // Folded lengths in a pile
  const pile = start + end * 0.44;
  [0, 1, 2, 3, 4].forEach((layer) =>
    parts.push(
      chunk(0.2, 0.034, 0.26, DYES[(layer * 2 + 1) % DYES.length], pile, COUNTER + layer * 0.034, 0.2, {
        radius: 0.012,
        salt: seed + layer,
        seat: true,
        turn: (jitter(seed, layer + 20) - 0.5) * 0.3,
      }),
    ),
  );
  // Lengths of cloth hung from the rafter at one end of the stall
  [-0.2, 0, 0.2].forEach((z, index) => {
    const y = canvasAt(z) - 0.11;
    parts.push(
      chunk(0.014, 0.4 + index * 0.03, 0.17, HUNG[index], end * REACH, y - 0.4, z, {
        radius: 0,
        salt: seed + 30 + index,
      }),
    );
  });
  // A basket of bolts standing on end, out in front
  const basket = start + end * 0.08;
  parts.push(cylinder(0.11, 0.17, 'thatchDark', basket, 0.02, 0.62, {segments: 9, top: 1.2}));
  [
    [-0.05, -0.03, 2],
    [0.05, -0.02, 0],
    [0, 0.05, 4],
  ].forEach(([dx, dz, paint], index) => {
    const roll = group(...bolt(0, 0.17, 0, 0.36, 'x', DYES[paint]));
    roll.rotation.z = Math.PI / 2 + (index - 1) * 0.16;
    roll.position.set(basket + dx, 0.06, 0.62 + dz);
    parts.push(roll);
  });
  // A rug hung over the rail at the back of the stall
  parts.push(
    facing(
      end * 0.2,
      0,
      -0.386,
      2,
      chunk(0.34, 0.5, 0.016, 'mustard', 0, 0.56, 0, {radius: 0}),
      chunk(0.34, 0.06, 0.02, PLUM, 0, 0.62, 0, {radius: 0}),
      chunk(0.34, 0.06, 0.02, PLUM, 0, 0.94, 0, {radius: 0}),
    ),
  );
  return parts;
};

// A jar standing on (x, y, z): a foot, a round belly, a neck and a rim. 1 is a jar 0.28 tall.
const jar = (x: number, y: number, z: number, size: number, paint: Color) => [
  cylinder(0.05 * size, 0.03 * size, paint, x, y, z, {segments: 8, top: 1.3}),
  blob(0.09 * size, 0.105 * size, 0.09 * size, {color: paint, mottle: 0.05, rise: 0.18}, x, y + 0.125 * size, z),
  cylinder(0.045 * size, 0.07 * size, paint, x, y + 0.2 * size, z, {segments: 8, top: 0.8}),
  cylinder(0.05 * size, 0.022 * size, shade(paint, -0.08), x, y + 0.262 * size, z, {segments: 8}),
];

// Bars of metal stacked on (x, y, z), each lying along z; `rows` is how many lie in each layer from the bottom up
const ingots = (x: number, y: number, z: number, paint: Color, salt: number, rows = [3, 2, 1]) =>
  rows.flatMap((count, row) =>
    Array.from({length: count}, (_, index) =>
      chunk(
        0.066,
        0.04,
        0.15,
        {color: paint, mottle: 0.06, rise: 0.2},
        x + (index - (count - 1) / 2) * 0.072,
        y + row * 0.04,
        z,
        {
          radius: 0.012,
          salt: salt + row * 3 + index,
          seat: true,
        },
      ),
    ),
  );

// A round shield hung on a cloth at z = 0 that faces +z, its middle at (x, y): painted boards in an iron rim under a
// brass boss
const shield = (x: number, y: number, paint: Color) => [
  roller(0.125, 0.024, 'ironDark', x, y, 0.014, 'z', 10),
  roller(0.105, 0.03, {color: paint, mottle: 0.06}, x, y, 0.018, 'z', 10),
  blob(0.04, 0.04, 0.03, 'brass', x, y, 0.036, 0),
];

// A spear standing on the origin: an ash shaft under an iron head
const spear = (long: number) =>
  group(
    chunk(0.03, long, 0.03, 'woodLight', 0, 0, 0, {radius: 0}),
    cone(0.04, 0.12, 'iron', 0, long, 0, 4),
    chunk(0.05, 0.03, 0.05, 'ironDark', 0, long - 0.03, 0, {radius: 0}),
  );

// The goods of the stall that sells wares and weapons: jars and bars of iron and brass on the counter, a shield
// leaning on its front, big jars on the ground, a barrel of spears at one end and a second shield on the back of the
// stall. `end` is the end of the stall the spears stand at.
const wares = (seed: number, end: number) => {
  const parts: Object3D[] = [];
  const start = -end * (LONG / 2 - 0.24);
  const glazes: Color[] = [CLAY, 'teal', '#f1e2c2', CLAY, PLUM];
  // Jars along the counter, the smaller ones in front
  [
    [0, 0.12, 0.95],
    [0.15, 0.1, 0.8],
    [0.07, 0.29, 0.6],
    [0.23, 0.28, 0.7],
  ].forEach(([dx, z, size], index) =>
    parts.push(...jar(start + end * dx, COUNTER, z, size, glazes[(index + Math.floor(jitter(seed, 7) * 5)) % 5])),
  );
  // Bars of iron, and of brass in front of them
  parts.push(...ingots(start + end * 0.43, COUNTER, 0.13, 'iron', seed + 1));
  parts.push(...ingots(start + end * 0.43, COUNTER, 0.31, 'brass', seed + 2, [3, 2]));
  // A shield leaning on the front of the counter, and a second one hung on the back of the stall
  const leant = group(...shield(0, 0, 'red'));
  leant.position.set(end * 0.24, 0.145, 0.46);
  leant.rotation.x = -0.26;
  parts.push(leant);
  parts.push(facing(end * 0.2, 0, -0.386, 2, ...shield(0, 0.76, 'teal')));
  // Spears standing in a barrel at the end of the stall
  const rack = end * (LONG / 2 - 0.04);
  parts.push(...barrel(rack, 0.02, 0.6, {size: 0.95}).slice(0, 4));
  [
    [-0.03, -0.02, 0.1, 0.06],
    [0.03, -0.01, -0.12, -0.04],
    [0, 0.035, 0.02, -0.13],
  ].forEach(([dx, dz, leanX, leanZ], index) => {
    const standing = spear(0.94 + index * 0.05);
    standing.position.set(rack + dx, 0.04, 0.6 + dz);
    standing.rotation.set(leanX, 0, leanZ);
    parts.push(standing);
  });
  // Big jars on the ground before the counter
  parts.push(...jar(start + end * 0.02, 0.02, 0.62, 1.25, CLAY));
  parts.push(...jar(start + end * 0.25, 0.02, 0.66, 1.05, '#f1e2c2'));
  return parts;
};

// The town's balance, built round the origin with its beam along x: a brass post on two stone steps, a brass beam
// under a gilt ball, and two gilt pans on chains, one with coin in it and one with weights.
// `heavy` is the end that hangs lower.
const balance = (seed: number, heavy: number) => {
  const pivot = 1.2;
  const arm = 0.31;
  const dip = 0.05;
  const chain: Wash = {color: shade('brass', -0.16), drift: 0};
  const parts: Object3D[] = [
    cylinder(0.3, 0.07, 'stone', 0, 0, 0, {segments: 8}),
    cylinder(0.21, 0.08, 'stoneLight', 0, 0.07, 0, {segments: 8}),
    chunk(0.115, pivot - 0.2, 0.115, {color: shade('brass', -0.05), mottle: 0.06, rise: 0.1}, 0, 0.15, 0, {
      radius: 0.026,
    }),
    chunk(0.165, 0.08, 0.165, 'timberDark', 0, 0.15, 0, {radius: 0.02}),
    chunk(0.15, 0.06, 0.15, 'gold', 0, pivot - 0.12, 0, {radius: 0.014}),
    chunk(0.065, 0.16, 0.065, 'brass', 0, pivot - 0.06, 0, {radius: 0.014}),
    blob(0.07, 0.075, 0.07, 'gold', 0, pivot + 0.155, 0, 1),
    beam(0.065, 'brass', [-arm - 0.04, pivot + heavy * dip, 0], [arm + 0.04, pivot - heavy * dip, 0], {
      depth: 0.05,
      radius: 0.014,
    }),
  ];
  [-1, 1].forEach((end) => {
    const x = end * arm;
    const hook = pivot - end * heavy * dip - 0.03;
    const pan = hook - 0.42;
    parts.push(chunk(0.05, 0.07, 0.05, 'brass', x, hook - 0.03, 0, {radius: 0.01}));
    [0, 1, 2].forEach((link) => {
      const angle = (link / 3) * Math.PI * 2 + 0.5;
      parts.push(
        beam(0.02, chain, [x, hook, 0], [x + Math.cos(angle) * 0.13, pan + 0.045, Math.sin(angle) * 0.13], {
          radius: 0,
        }),
      );
    });
    parts.push(cylinder(0.097, 0.05, 'gold', x, pan, 0, {segments: 10, top: 1.55}));
    parts.push(cylinder(0.125, 0.008, shade('brass', -0.1), x, pan + 0.047, 0, {segments: 10}));
    if (end === heavy) {
      // Iron weights, each with a knob to lift it by
      [
        [-0.035, -0.025, 1],
        [0.045, 0.02, 0.8],
        [-0.02, 0.055, 0.6],
      ].forEach(([dx, dz, size]) => {
        parts.push(cylinder(0.04 * size, 0.07 * size, 'ironDark', x + dx, pan + 0.05, dz, {segments: 6, top: 0.8}));
        parts.push(blob(0.018 * size, 0.018 * size, 0.018 * size, 'ironDark', x + dx, pan + 0.05 + 0.08 * size, dz, 0));
      });
    } else {
      // A heap of coin
      parts.push(blob(0.085, 0.04, 0.085, {color: 'gold', mottle: 0.1, rise: 0.2}, x, pan + 0.06, 0, 1));
      for (let index = 0; index < 5; index += 1) {
        const angle = index * 1.26 + jitter(seed, index);
        parts.push(
          cylinder(0.024, 0.012, 'gold', x + Math.cos(angle) * 0.05, pan + 0.082, Math.sin(angle) * 0.05, {
            segments: 6,
          }),
        );
      }
    }
  });
  return parts;
};

// A string of flags from one point to another, sagging between them, plum and cream by turns
const bunting = (from: number[], to: number[], sag: number) => {
  const [ax, ay, az] = from;
  const [bx, by, bz] = to;
  const count = Math.max(3, Math.round(Math.hypot(bx - ax, bz - az) / 0.19));
  const turn = Math.atan2(-(bz - az), bx - ax);
  const at = (share: number): [number, number, number] => [
    ax + (bx - ax) * share,
    ay + (by - ay) * share - Math.sin(share * Math.PI) * sag,
    az + (bz - az) * share,
  ];
  const parts: Object3D[] = [];
  for (let index = 0; index < count; index += 1) {
    parts.push(beam(0.016, 'rope', at(index / count), at((index + 1) / count), {radius: 0}));
    const [x, y, z] = at((index + 0.5) / count);
    const flag = group(plate(scallop(0.12, 0.15), 0.012, AWNING[index % 2], 0, 0, -0.006, 'z', {salt: index}));
    flag.position.set(x, y - 0.004, z);
    flag.rotation.y = turn;
    parts.push(flag);
  }
  return parts;
};

// How high the walls of the market's hut stand, and how tall its roof is
const EAVES = 1.18;
const SPIRE = 0.46;

// The market's hut, where the takings and the spare stock are kept, built round the origin on a stone footing:
// plank walls in a timber frame, a plum door in the wall that faces -x, the country's banner on the wall that faces
// -z, and a round roof of plum tiles under a gilt ball and the country's pennant
const hut = (seed: number, color: string) => {
  const half = 0.29;
  const base = 0.12;
  const parts: Object3D[] = [];

  // Stone footing, the dark inside and the plank walls
  parts.push(footing(-half, -half, half, half, base, seed));
  [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ].forEach(([sideX, sideZ], wall) => {
    const out = half - 0.005;
    const along = half - 0.13;
    parts.push(
      stoneCourse(
        sideX * out - sideZ * along,
        sideZ * out - sideX * along,
        sideX * out + sideZ * along,
        sideZ * out + sideX * along,
        0,
        base,
        0.08,
        seed + 1 + wall,
      ),
    );
    parts.push(
      ...boarding(
        sideX * half - sideZ * (half - 0.07),
        sideZ * half - sideX * (half - 0.07),
        sideX * half + sideZ * (half - 0.07),
        sideZ * half + sideX * (half - 0.07),
        base,
        () => EAVES - base,
        seed + 11 + wall,
      ),
    );
  });
  parts.push(chunk(half * 2 - 0.07, EAVES - base, half * 2 - 0.07, GLOOM, 0, base, 0, {radius: 0}));

  // The frame: corner posts and a plate round the top
  [-1, 1].forEach((sideX) =>
    [-1, 1].forEach((sideZ) =>
      parts.push(
        chunk(0.105, EAVES - 0.28, 0.105, 'timber', sideX * (half - 0.03), 0.29, sideZ * (half - 0.03), {
          radius: 0.026,
        }),
      ),
    ),
  );
  [-1, 1].forEach((side) => {
    const out = side * (half + 0.005);
    parts.push(
      beam(0.11, 'timber', [-half - 0.04, EAVES - 0.05, out], [half + 0.04, EAVES - 0.05, out], {
        depth: 0.09,
        radius: 0.024,
      }),
      beam(0.11, 'timber', [out, EAVES - 0.05, -half - 0.04], [out, EAVES - 0.05, half + 0.04], {
        depth: 0.09,
        radius: 0.024,
      }),
    );
  });

  // A plum door on a stone step in one wall, and the country's banner on the next
  const leaf = doorLeaf(0.28, 0.66, PLUM, seed + 5);
  leaf.position.set(-0.14, base, 0.03);
  parts.push(
    facing(
      -half,
      0,
      0,
      3,
      leaf,
      chunk(0.4, 0.06, 0.16, 'stoneLight', 0, 0, 0.1, {radius: 0.018, seat: true}),
      ...[-1, 1].map((side) => chunk(0.06, 0.74, 0.06, 'timber', side * 0.175, base, 0.03, {radius: 0.014})),
      chunk(0.41, 0.06, 0.07, 'timber', 0, base + 0.7, 0.03, {radius: 0.014}),
    ),
  );
  parts.push(beam(0.03, 'ironDark', [-0.19, 0.96, -half - 0.05], [0.19, 0.96, -half - 0.05], {radius: 0}));
  parts.push(chunk(0.28, 0.52, 0.012, dye(color, {double: true}), 0, 0.42, -half - 0.05, {radius: 0}));
  parts.push(chunk(0.28, 0.04, 0.016, 'gold', 0, 0.41, -half - 0.05, {radius: 0}));

  // The roof: rings of plum tiles, each tile in its own shade
  parts.push(
    mottled(
      tiledCone(0.45, SPIRE, 0, EAVES + 0.02, 0, {finial: 'gold', paint: PLUM, rows: 4, seed, under: PLUM_UNDER}),
      seed,
    ),
  );
  parts.push(pennant(color, 0, EAVES + SPIRE, 0, 0.52));
  return parts;
};

// A marketplace: a cobbled square with the town's brass balance in it. Two stalls stand along its back edges under
// canvas striped in plum and cream, one piled with bolts of cloth, the other with jars, bars of metal, shields and
// spears. In the corner between them is the market's hut, under a round roof of plum tiles and the country's
// pennant; strings of flags run from its roof to a pole at the far end of each stall, where a lantern hangs under the
// canvas, and an open chest of coin stands in the square. Marketplaces differ in which stall sells the cloth, which
// pan of the balance hangs lower and how the balance is turned.
export const marketplace: ModelBuilder = ({color, seed}) => {
  const side = jitter(seed, 3) > 0.5 ? 1 : -1;
  const heavy = jitter(seed, 5) > 0.5 ? 1 : -1;
  const ground = 0.03;
  // Where the hut stands, in from both back edges, and how far along its edge each stall stands
  const corner = 0.5;
  const along = 1.44;
  const parts: Object3D[] = [];

  // The square: cobbles on dark earth, with grass coming up at the edges
  parts.push(chunk(1.88, 0.014, 1.88, EARTH, 1, 0, 1, {radius: 0}));
  parts.push(...paving(0.07, 0.07, 1.93, 1.93, seed, {deep: 0.31, each: 0.36, paint: 'stoneDark'}));
  [
    [0.08, 1.92],
    [1.92, 0.1],
    [1.93, 1.9],
    [0.09, 0.1],
    [1.5, 1.94],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));

  // The two stalls along the back edges, each facing the square. At the far end of each a pole carries the flags,
  // and a lantern hangs from an iron arm under the canvas.
  const cloth = side === 1 ? 1 : 0;
  [0, 1].forEach((quarter) => {
    const end = quarter ? -1 : 1;
    const goods = quarter === cloth ? drapery(seed, end) : wares(seed, end);
    parts.push(
      facing(
        quarter ? corner : along,
        0.012,
        quarter ? along : corner,
        quarter,
        ...stall(seed + quarter * 9),
        ...goods,
        chunk(0.06, 1.44, 0.06, 'timber', end * REACH, 0.01, BACK, {radius: 0.014, seat: true}),
        blob(0.042, 0.047, 0.042, 'gold', end * REACH, 1.47, BACK, 0),
        beam(0.028, 'ironDark', [end * REACH, 0.74, FRONT], [end * REACH, 0.74, FRONT + 0.14], {radius: 0}),
        ...lantern(end * REACH, 0.75, FRONT + 0.11),
      ),
    );
    const reach = along + REACH;
    const pole = corner + BACK;
    parts.push(
      ...bunting([quarter ? pole : reach, 1.42, quarter ? reach : pole], [corner, EAVES + SPIRE - 0.06, corner], 0.08),
    );
  });

  // The hut in the corner between them
  parts.push(facing(corner, 0, corner, 0, ...hut(seed, color)));

  // The balance in the open square, its beam across the way in so both pans are seen
  const scales = group(...balance(seed, heavy));
  scales.position.set(1.56, ground - 0.006, 1.56);
  scales.rotation.y = Math.PI / 4 + (jitter(seed, 9) - 0.5) * 0.3;
  parts.push(scales);

  // An open chest of coin before the stall that sells the cloth
  const chest = group(...coinChest(seed));
  chest.position.set(side === 1 ? 1.16 : 1.82, ground, side === 1 ? 1.82 : 1.16);
  chest.rotation.y = Math.PI / 4 - side * 0.5;
  parts.push(chest);

  parts.push(stone(0.08, 0.045, 0.07, 1.9, 0.012, 1.74, seed + 80, {turn: 0.4}));
  return group(...parts);
};
