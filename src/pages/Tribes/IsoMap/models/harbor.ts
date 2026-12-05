// The harbour: the fishing dock and the war galley. Both stand on open water, whose surface is y = 0. Piles and
// hulls reach a little below it, where the sea shows them dimly, so the swell never lifts a hull clear of the water.

import {Object3D} from 'three';

import {
  animated,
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
  slab,
  Surface,
  vary,
  Wash,
} from './kit';
import {
  bargeBoards,
  barrel,
  crate,
  doorUnit,
  dropAt,
  gablePoints,
  lantern,
  pitch,
  plate,
  sack,
  tiledRoof,
  UNDER,
  windowUnit,
} from './parts';

type Color = Hex | Paint;
type Point = [number, number, number];

const DECK = 0.3;
const PLANK = 0.05;
const SEABED = -0.3;

// Timber in a tone of its own, so no plank, pile or strake matches the next
const wood = (paint: Color, drift = 0.07): Wash => ({color: paint, drift});

// A flat outline lying down and given height: the points are [x, z] around (x, z) and the piece stands on y
const laid = (points: number[][], h: number, material: Surface, x: number, y: number, z: number, bevel = 0) => {
  const mesh = plate(
    points.map(([u, v]) => [u, -v]),
    h,
    material,
    x,
    y,
    z,
    'z',
    {bevel},
  );
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
};

// The value at `at` in a table of [at, value] pairs, on straight lines between them
const lookup = (table: number[][], at: number) => {
  for (let index = 0; index < table.length - 1; index += 1) {
    const [a0, v0] = table[index];
    const [a1, v1] = table[index + 1];
    if (at <= a1) return v0 + ((at - a0) / (a1 - a0)) * (v1 - v0);
  }
  return table[table.length - 1][1];
};

// Parts built around the origin, moved to (x, y, z) and turned by any angle about the vertical
const placed = (x: number, y: number, z: number, turn: number, ...children: Object3D[]) => {
  const pivot = group(...children);
  pivot.position.set(x, y, z);
  pivot.rotation.y = turn;
  return pivot;
};

const DECKING: Paint[] = ['plank', 'plank', 'woodLight', 'plank', 'woodCut', 'woodLight'];

// One deck plank w wide (x) and d deep (z) lying on the bearers around (x, z), in a tone of its own
const deckPlank = (w: number, d: number, x: number, z: number, key: number) =>
  chunk(
    w,
    PLANK,
    d,
    wood(DECKING[Math.floor(hash(key, 5) * DECKING.length) % DECKING.length], 0.05),
    x,
    DECK - PLANK,
    z,
    {
      radius: 0.012,
      salt: key,
      seat: true,
    },
  );

// A round pile driven into the seabed, its pale cut top standing `rise` above the deck
const pile = (x: number, z: number, rise: number) => [
  cylinder(0.075, DECK + rise - SEABED, wood('timber'), x, SEABED, z, {segments: 8, top: 0.9}),
  cylinder(0.05, 0.012, 'woodCut', x, DECK + rise, z, {segments: 8}),
];

// A cross of braces between two piles, in the gap between the water and the deck
const braces = (x0: number, z0: number, x1: number, z1: number) => [
  beam(0.05, 'timberDark', [x0, 0.01, z0], [x1, DECK - 0.14, z1], {radius: 0}),
  beam(0.05, 'timberDark', [x0, DECK - 0.14, z0], [x1, 0.01, z1], {radius: 0}),
];

// A lobster pot lying along x on (x, y, z): a withy cage arched over a board, with a dark mouth at each end
const pot = (x: number, y: number, z: number, key: number) => [
  chunk(0.27, 0.03, 0.2, wood('wood'), x, y, z, {radius: 0.008, seat: true}),
  roller(0.085, 0.24, {color: vary('rope', key, 0.06), drift: 0, mottle: 0.1}, x, y + 0.035, z, 'x', 8),
  roller(0.045, 0.246, 'ironDark', x, y + 0.045, z, 'x', 6),
  ...[-0.085, 0, 0.085].map((at) => roller(0.094, 0.026, 'timber', x + at, y + 0.035, z, 'x', 8)),
];

// A coil of rope lying on (x, y, z)
const coil = (x: number, y: number, z: number) => [
  cylinder(0.11, 0.035, 'rope', x, y, z, {segments: 10}),
  cylinder(0.088, 0.03, wood('rope', 0.05), x, y + 0.035, z, {segments: 10}),
  cylinder(0.042, 0.006, 'timberDark', x, y + 0.062, z, {segments: 6}),
];

// A fish hung by its tail from (x, y, z), `long` from tail to nose
const fish = (x: number, y: number, z: number, long: number, key: number) => [
  blob(0.042, long * 0.5, 0.02, vary('#aebfc4', key, 0.06), x, y - long * 0.56, z, 0),
  blob(0.03, 0.022, 0.012, '#8fa3aa', x, y - 0.012, z, 0),
];

// The shed roof from ridge to eave
const SHED_ROOF = pitch(0.56, 0.58, 4, 0.45);

// The harbour master's shed, in the house's manner: cream plaster in a dark frame under a steep clay roof, a teal
// door and a window with a flower box in the gable that faces +z, shuttered windows in the other walls and a
// stovepipe through the roof
const shed = (seed: number) => {
  const timber: Surface = 'timber';
  const cx = 2.25;
  const cz = 0.6;
  const w = 0.9;
  const d = 0.76;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const top = DECK + 0.5;
  const ridge = top + dropAt(SHED_ROOF, w / 2) + UNDER;
  const length = d + 0.22;
  const doorX = x0 + 0.3;
  const windowX = x1 - 0.24;
  const flowers: Paint = jitter(seed, 5) > 0.5 ? 'petalRed' : 'petalYellow';
  const under = (out: number) => ridge - UNDER - dropAt(SHED_ROOF, out);
  const pipeX = cx + 0.24;
  const pipeZ = cz - 0.16;
  const pipeFoot = ridge - dropAt(SHED_ROOF, 0.24) - 0.04;
  const pipeTop = ridge + 0.2;
  const parts: Object3D[] = [];

  // Plaster walls and gables, corner posts and a sill of dark timber
  parts.push(slab(w, top - DECK, d, 'plaster', cx, DECK, cz));
  parts.push(plate(gablePoints(SHED_ROOF, w / 2, ridge - top), d, 'plaster', cx, top, z0, 'z'));
  [
    [x0 + 0.025, z0 + 0.025],
    [x1 - 0.025, z0 + 0.025],
    [x0 + 0.025, z1 - 0.025],
    [x1 - 0.025, z1 - 0.025],
  ].forEach(([x, z]) => parts.push(chunk(0.1, top - DECK, 0.1, timber, x, DECK, z, {radius: 0.022, seat: true})));
  parts.push(
    chunk(x1 - doorX - 0.24, 0.07, 0.06, timber, (doorX + 0.17 + x1 - 0.07) / 2, DECK, z1 + 0.012, {seat: true}),
  );
  parts.push(chunk(w - 0.18, 0.07, 0.06, timber, cx, DECK, z0 - 0.012, {seat: true}));
  parts.push(chunk(0.06, 0.07, d - 0.18, timber, x1 + 0.012, DECK, cz, {seat: true}));
  parts.push(chunk(0.06, 0.07, d - 0.18, timber, x0 - 0.012, DECK, cz, {seat: true}));

  // Gable frames: a tie beam at each end, a shuttered window under a short post in front, a king post and two
  // struts behind
  [z1 + 0.02, z0 - 0.02].forEach((z, index) => {
    parts.push(beam(0.1, timber, [x0 - 0.03, top - 0.05, z], [x1 + 0.03, top - 0.05, z], {depth: 0.1, radius: 0.022}));
    if (index === 0) {
      parts.push(chunk(0.07, under(0) - top - 0.3, 0.05, timber, cx, top + 0.28, z, {radius: 0.016}));
      parts.push(facing(cx, top + 0.08, z - 0.02, 0, windowUnit(0.11, 0.13, {seed: seed + 7})));
    } else {
      parts.push(chunk(0.09, under(0) - top - 0.02, 0.06, timber, cx, top - 0.02, z, {radius: 0.02}));
      [-1, 1].forEach((lean) =>
        parts.push(
          beam(0.065, timber, [cx + lean * 0.04, top + 0.05, z], [cx + lean * 0.24, under(0.24) - 0.03, z], {
            depth: 0.05,
            radius: 0.016,
          }),
        ),
      );
    }
  });

  // Door with a plank step, and the window beside it
  parts.push(chunk(0.36, 0.03, 0.12, wood('woodLight'), doorX, DECK, z1 + 0.07, {radius: 0.01, seat: true}));
  parts.push(facing(doorX, DECK + 0.02, z1, 0, doorUnit(0.24, 0.33, {paint: 'teal', straps: true})));
  parts.push(facing(windowX, DECK + 0.25, z1, 0, windowUnit(0.11, 0.13, {box: true, flowers, seed, shutters: null})));

  // Side and back windows
  parts.push(facing(x1, DECK + 0.2, cz, 1, windowUnit(0.14, 0.17, {seed: seed + 2})));
  parts.push(facing(x0, DECK + 0.2, cz, 3, windowUnit(0.14, 0.17, {seed: seed + 4})));
  parts.push(facing(cx, DECK + 0.22, z0, 2, windowUnit(0.16, 0.16, {box: true, flowers, seed: seed + 3})));

  // Roof, the boards under its ends and the stovepipe under its little hat
  parts.push(tiledRoof({length, profile: SHED_ROOF, seed}, cx, ridge, cz, 'z'));
  [-1, 1].forEach((end) =>
    parts.push(facing(cx, ridge, cz, 1, bargeBoards(SHED_ROOF, 0.08, 0.05, timber, end * (length / 2 - 0.02), 0.068))),
  );
  parts.push(cylinder(0.045, pipeTop - pipeFoot, 'iron', pipeX, pipeFoot, pipeZ, {segments: 8}));
  parts.push(cone(0.085, 0.07, 'ironDark', pipeX, pipeTop + 0.02, pipeZ, 8));
  // Smoke from the stovepipe
  parts.push(
    animated(
      'puff',
      pipeX,
      pipeTop + 0.14,
      pipeZ,
      blob(0.06, 0.05, 0.06, 'stoneLight', 0, 0, 0, 1),
      blob(0.045, 0.04, 0.045, 'stoneLight', -0.03, 0.09, -0.02, 1),
    ),
  );
  return parts;
};

// The rowing boat's side seen from above as [along, half its breadth], from the transom to the stem
const BOAT = [
  [-0.4, 0.13],
  [-0.26, 0.185],
  [-0.02, 0.2],
  [0.2, 0.165],
  [0.36, 0.09],
  [0.46, 0],
];

// One side of a strake of the rowing boat: a plank `thick` through that follows the boat's outline, `swell` times
// as wide, around the boat's middle
const boatStrake = (side: number, swell: number, thick: number, h: number, material: Surface, y: number) => {
  const stern = BOAT[0][0];
  const outer = BOAT.map(([along, half]) => [side * half * swell, along]);
  const inner = BOAT.slice(0, -1)
    .map(([along, half], index) => [side * Math.max(0.004, half * swell - thick), index ? along : along + thick])
    .reverse();
  return laid(
    [[0, stern], ...outer, [0, BOAT[BOAT.length - 1][0] - thick * 2], ...inner, [0, stern + thick]],
    h,
    material,
    0,
    y,
    0,
    0.012,
  );
};

// A fishing dock: a plank quay on fat round piles with the harbour master's shed, a jetty with a timber crane
// lowering a crate into the rowing boat moored in the slip, and a short pier of barrels. A rack of drying fish,
// lobster pots, crates, coils of rope, a lantern and the country's pennant on the jetty's end.
export const dock: ModelBuilder = ({color, seed}) => {
  const timber: Surface = 'timber';
  const parts: Object3D[] = [];

  // Quay along the back, its planks running out toward the slip; their ends are uneven where nothing joins them
  for (let index = 0; index < 16; index += 1) {
    const x = 0.12 + (index + 0.5) * 0.1725;
    const joined = (x > 0.2 && x < 0.86) || x > 2.2;
    const front = joined ? 0.01 : jitter(seed, index) * 0.06;
    const back = jitter(seed, index + 20) * 0.05;
    parts.push(deckPlank(0.16, 1.12 + front + back, x, 0.68 + (front - back) / 2, seed * 7 + index));
  }
  // Jetty on the left and the short pier on the right, planked across
  for (let index = 0; index < 10; index += 1) {
    const left = jitter(seed, index + 40) * 0.045;
    const right = jitter(seed, index + 60) * 0.045;
    parts.push(
      deckPlank(0.66 + left + right, 0.152, 0.53 + (right - left) / 2, 1.24 + (index + 0.5) * 0.164, seed * 11 + index),
    );
  }
  for (let index = 0; index < 5; index += 1) {
    const left = jitter(seed, index + 80) * 0.045;
    const right = jitter(seed, index + 90) * 0.04;
    parts.push(
      deckPlank(0.68 + left + right, 0.16, 2.54 + (right - left) / 2, 1.24 + (index + 0.5) * 0.172, seed * 13 + index),
    );
  }

  // Bearers under the planks, piles under the bearers and braces between the piles
  [
    [0.82, 0.2, 1.4, 0.09],
    [2.2, 0.2, 1.36, 0.09],
    [0.82, 1.16, 1.4, 0.09],
    [2.2, 1.16, 1.36, 0.09],
    [0.26, 2.05, 0.09, 1.66],
    [0.8, 2.05, 0.09, 1.66],
    [2.26, 1.67, 0.09, 0.9],
    [2.82, 1.67, 0.09, 0.9],
  ].forEach(([x, z, w, d]) =>
    parts.push(chunk(w, 0.08, d, wood('timberDark', 0.04), x, DECK - PLANK - 0.08, z, {radius: 0.016, seat: true})),
  );
  [
    [0.17, 0.17, 0.1],
    [1.02, 0.17, 0.07],
    [1.9, 0.17, 0.06],
    [2.83, 0.17, 0.1],
    [0.17, 0.72, 0.07],
    [2.83, 0.72, 0.08],
    [1.25, 1.19, 0.1],
    [1.85, 1.19, 0.07],
    [0.25, 1.4, 0.06],
    [0.25, 2.05, 0.08],
    [0.25, 2.83, 0.14],
    [0.81, 2.05, 0.13],
    [2.83, 1.4, 0.07],
    [2.83, 2.05, 0.12],
    [2.25, 2.05, 0.1],
  ].forEach(([x, z, rise]) => parts.push(...pile(x, z, rise)));
  parts.push(...braces(1.25, 1.19, 1.85, 1.19));
  parts.push(...braces(0.25, 2.83, 0.81, 2.83));
  parts.push(...braces(0.81, 2.05, 0.81, 2.83));
  parts.push(...braces(2.25, 2.05, 2.83, 2.05));
  parts.push(...braces(2.83, 1.4, 2.83, 2.05));

  parts.push(...shed(seed));

  // A rack of drying fish along the back of the quay
  [0.46, 1.14].forEach((x) =>
    [-1, 1].forEach((lean) =>
      parts.push(beam(0.05, wood('woodLight'), [x, DECK, 0.4 + lean * 0.16], [x, DECK + 0.6, 0.4 + lean * 0.012])),
    ),
  );
  parts.push(roller(0.028, 0.86, wood('wood'), 0.8, DECK + 0.58, 0.4, 'x', 6));
  [0.6, 0.74, 0.88, 1.01].forEach((x, index) =>
    parts.push(...fish(x, DECK + 0.56, 0.4, 0.17 + jitter(seed, index + 30) * 0.06, seed + index)),
  );

  // Sacks in the quay's corner and crates by the slip
  parts.push(...sack(0.27, DECK, 0.4, {cloth: '#d2b67e', size: 0.85}));
  parts.push(...sack(0.3, DECK, 0.6, {cloth: '#c9ab72', size: 0.8}));
  parts.push(crate(0.25, 1.2, DECK, 0.92, 0.12, seed + 4));
  parts.push(crate(0.2, 1.47, DECK, 0.98, -0.2, seed + 5));
  parts.push(crate(0.17, 1.21, DECK + 0.25, 0.93, 0.5, seed + 6));

  // Barrels and a coil of rope on the pier, and a gull on its end pile
  parts.push(...barrel(2.66, DECK, 1.48, {lid: 'woodCut', size: 0.94, staves: wood('woodLight')}));
  parts.push(...barrel(2.44, DECK, 1.4, {lid: 'woodCut', size: 0.94, staves: wood('woodLight')}));
  parts.push(...barrel(2.68, DECK, 1.74, {lid: 'woodCut', size: 0.94, staves: wood('woodLight')}));
  parts.push(...coil(2.44, DECK, 1.78));
  parts.push(blob(0.052, 0.046, 0.08, 'snow', 2.83, DECK + 0.176, 2.05, 0));
  parts.push(blob(0.034, 0.034, 0.034, 'snow', 2.83, DECK + 0.24, 2.11, 0));
  parts.push(blob(0.056, 0.022, 0.06, '#98a5ab', 2.83, DECK + 0.2, 2.025, 0));
  parts.push(chunk(0.02, 0.016, 0.045, 'mustard', 2.83, DECK + 0.228, 2.155, {radius: 0}));

  // The crane on the jetty: a post on crossed sleepers, a jib out over the slip and a crate hanging in its sling
  const craneX = 0.53;
  const craneZ = 1.74;
  const reach = craneX + 0.66;
  const head = DECK + 1;
  // The height of the foot of the crate on the crane's hook, just clear of the boat below it
  const load = 0.31;
  parts.push(chunk(0.46, 0.06, 0.1, wood('timberDark', 0.04), craneX, DECK, craneZ, {seat: true}));
  parts.push(chunk(0.1, 0.065, 0.46, wood('timberDark', 0.04), craneX, DECK, craneZ, {seat: true}));
  parts.push(chunk(0.11, 1.04, 0.11, timber, craneX, DECK, craneZ, {radius: 0.026, seat: true}));
  [
    [-1, 0],
    [0, 1],
    [0, -1],
  ].forEach(([a, b]) =>
    parts.push(
      beam(
        0.055,
        timber,
        [craneX + a * 0.2, DECK + 0.05, craneZ + b * 0.2],
        [craneX + a * 0.04, DECK + 0.3, craneZ + b * 0.04],
        {radius: 0.014},
      ),
    ),
  );
  parts.push(beam(0.09, wood('wood'), [craneX + 0.03, DECK + 0.26, craneZ], [reach, head, craneZ], {depth: 0.08}));
  parts.push(
    beam(0.06, timber, [craneX - 0.12, head - 0.02, craneZ], [reach + 0.05, head - 0.02, craneZ], {depth: 0.07}),
  );
  parts.push(chunk(0.07, 0.09, 0.05, 'ironDark', reach - 0.02, head - 0.14, craneZ, {radius: 0.012}));
  parts.push(chunk(0.026, head - 0.14 - load - 0.3, 0.026, 'rope', reach - 0.02, load + 0.3, craneZ, {radius: 0}));
  parts.push(chunk(0.05, 0.05, 0.05, 'ironDark', reach - 0.02, load + 0.27, craneZ, {radius: 0.012}));
  [-1, 1].forEach((lean) =>
    parts.push(
      beam(0.026, 'rope', [reach - 0.02, load + 0.3, craneZ], [reach - 0.02 + lean * 0.1, load + 0.17, craneZ], {
        radius: 0,
      }),
    ),
  );
  parts.push(crate(0.2, reach - 0.02, load, craneZ, 0.3, seed + 7));

  // Lobster pots stacked on the jetty with their floats, and a bollard wound with the boat's rope
  parts.push(...pot(0.42, DECK, 2.3, seed + 1));
  parts.push(...pot(0.42, DECK, 2.54, seed + 2));
  parts.push(...pot(0.42, DECK + 0.15, 2.42, seed + 3));
  parts.push(blob(0.045, 0.055, 0.045, 'red', 0.68, DECK + 0.05, 2.36, 0));
  parts.push(blob(0.04, 0.05, 0.04, 'cloth', 0.7, DECK + 0.045, 2.5, 0));
  parts.push(cylinder(0.125, 0.04, 'rope', 0.81, DECK, 2.05, {segments: 10}));
  parts.push(cylinder(0.108, 0.035, wood('rope', 0.05), 0.81, DECK + 0.04, 2.05, {segments: 10}));

  // The lantern on its post at the jetty's end and the country's pennant beside it, streaming with the smoke
  parts.push(cylinder(0.06, DECK + 0.7 - SEABED, wood('timber'), 0.81, SEABED, 2.83, {segments: 8, top: 0.7}));
  parts.push(beam(0.05, timber, [0.81, DECK + 0.62, 2.83], [0.58, DECK + 0.68, 2.83], {radius: 0.012}));
  parts.push(beam(0.04, timber, [0.8, DECK + 0.46, 2.83], [0.66, DECK + 0.63, 2.83], {radius: 0}));
  parts.push(...lantern(0.61, DECK + 0.67, 2.83));
  parts.push(cylinder(0.04, 0.1, 'ironDark', 0.25, DECK + 0.14, 2.83, {segments: 6}));
  parts.push(facing(0.25, DECK + 0.14, 2.83, 1, pennant(color, 0, 0, 0, 0.9)));

  // The rowing boat, built around its middle at the waterline, the pivot it bobs on. Its top strake wears the
  // country's colour and its bow is tied to the jetty's bollard.
  const boatX = 1.17;
  const boatZ = 1.8;
  parts.push(
    animated(
      'bob',
      boatX,
      0,
      boatZ,
      laid(
        [
          ...BOAT.map(([along, half]) => [half * 0.8, along]),
          ...BOAT.map(([along, half]) => [-half * 0.8, along]).reverse(),
        ],
        0.06,
        wood('timberDark', 0.03),
        0,
        -0.07,
        0,
      ),
      ...[1, -1].flatMap((side) => [
        boatStrake(side, 0.88, 0.045, 0.14, wood('wood'), -0.07),
        boatStrake(side, 1, 0.045, 0.1, dye(color), 0.05),
      ]),
      chunk(0.05, 0.24, 0.06, timber, 0, -0.06, 0.45, {radius: 0.014}),
      chunk(0.32, 0.026, 0.085, wood('plank'), 0, 0.085, -0.14, {radius: 0.008, seat: true}),
      chunk(0.3, 0.026, 0.085, wood('plank'), 0, 0.085, 0.14, {radius: 0.008, seat: true}),
      ...[-1, 1].flatMap((side) => [
        beam(0.026, 'woodCut', [side * 0.075, 0.125, -0.3], [side * 0.05, 0.125, 0.16], {radius: 0}),
        beam(0.018, 'woodCut', [side * 0.05, 0.125, 0.14], [side * 0.04, 0.125, 0.3], {depth: 0.06, radius: 0}),
      ]),
      beam(0.024, 'rope', [0, 0.15, 0.44], [0.81 - boatX, DECK + 0.07, 2.05 - boatZ], {radius: 0}),
    ),
  );
  return group(...parts);
};

// The galley's side seen from above: half its breadth, as a share of the widest, from the stern (0) to the bow (1)
const BREADTH = [
  [0, 0.2],
  [0.05, 0.62],
  [0.13, 0.86],
  [0.28, 0.98],
  [0.45, 1],
  [0.62, 0.97],
  [0.76, 0.82],
  [0.87, 0.56],
  [0.95, 0.3],
  [1, 0.1],
];
// Where the planks of a strake butt end to end; neighbouring strakes break joint amidships
const JOINTS = [
  [0, 0.05, 0.13, 0.3, 0.5, 0.7, 0.87, 0.95, 1],
  [0, 0.05, 0.13, 0.22, 0.4, 0.6, 0.78, 0.87, 0.95, 1],
];
const BEAM = 0.4;
const SWEEP = 0.22;
const PLANKING = 0.06;
const MAIN_DECK = 0.265;
const CASTLE_DECK = 0.62;
const CASTLE_FRONT = -0.5;

interface Strake {
  // How far out the strake stands, as a share of the hull's breadth
  flare: number;
  // The height of the strake's middle amidships
  level: number;
  paint: Color;
  // How much of the sheer's sweep up toward stem and stern the strake follows
  sweep: number;
  tall: number;
}

// The hull's strakes from the tarred one at the waterline up to the dark wale the shields hang on
const STRAKES: Strake[] = [
  {flare: 0.8, level: -0.02, paint: 'timberDark', sweep: 0.6, tall: 0.2},
  {flare: 0.9, level: 0.115, paint: 'wood', sweep: 1, tall: 0.12},
  {flare: 0.96, level: 0.215, paint: 'woodLight', sweep: 1, tall: 0.12},
  {flare: 1, level: 0.315, paint: 'timber', sweep: 1, tall: 0.12},
];
// The strakes that carry the sides on up around the stern castle
const CASTLE: Strake[] = [
  {flare: 1.03, level: 0.415, paint: 'wood', sweep: 1, tall: 0.12},
  {flare: 1.06, level: 0.515, paint: 'woodLight', sweep: 1, tall: 0.12},
  {flare: 1.09, level: 0.615, paint: 'timber', sweep: 1, tall: 0.12},
];
const WALE = STRAKES[3];

// How far the planking has swept up at a share of the hull's length: level amidships, steep at stem and stern
const sweepAt = (share: number) => SWEEP * Math.abs(2 * share - 1) ** 3;

// Where a strake ends at the stern and at the bow. Both posts rake, so the higher a strake the longer it is.
const ends = ({level, sweep}: Strake) => {
  const y = level + SWEEP * sweep;
  return [-1.04 - 0.25 * y, 1.02 + 0.3 * y];
};

// The share of a strake's length at which it passes x
const shareAt = (strake: Strake, x: number) => {
  const [stern, bow] = ends(strake);
  return (x - stern) / (bow - stern);
};

// The middle of a strake at a share of its length, on the +z side (1) or the -z side (-1)
const strakePoint = (strake: Strake, share: number, side: number): Point => {
  const [stern, bow] = ends(strake);
  return [
    stern + share * (bow - stern),
    strake.level + sweepAt(share) * strake.sweep,
    side * BEAM * lookup(BREADTH, share) * strake.flare,
  ];
};

// One side of a strake as separate planks from the share `from` to the share `to`, each lapping the next a little
const planking = (strake: Strake, side: number, row: number, from = 0, to = 1) => {
  const joints = [from, ...JOINTS[row % 2].filter((share) => share > from + 0.02 && share < to - 0.02), to];
  return joints.slice(1).map((share, index) => {
    const a = strakePoint(strake, joints[index], side);
    const b = strakePoint(strake, share, side);
    const lap = 0.016 / Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const past = (p: Point, q: Point): Point => [
      p[0] + (p[0] - q[0]) * lap,
      p[1] + (p[1] - q[1]) * lap,
      p[2] + (p[2] - q[2]) * lap,
    ];
    return beam(strake.tall, wood(strake.paint), past(a, b), past(b, a), {
      depth: PLANKING,
      radius: row ? undefined : 0,
    });
  });
};

// Parts built around the origin facing +z, hung on the outside of the wale at x and turned to lie against the
// hull's side there. `lift` raises them above the wale's middle.
const hung = (x: number, side: number, lift: number, ...children: Object3D[]) => {
  const share = shareAt(WALE, x);
  const [, y, z] = strakePoint(WALE, share, side);
  const [fromX, , fromZ] = strakePoint(WALE, share - 0.02, side);
  const [toX, , toZ] = strakePoint(WALE, share + 0.02, side);
  return placed(x, y + lift, z + (side * PLANKING) / 2, Math.atan2(fromZ - toZ, toX - fromX), ...children);
};

// A round shield on the wale at x: a painted face with a brass boss on a dark rim
const shield = (x: number, side: number, face: Surface) =>
  hung(
    x,
    side,
    0.02,
    roller(0.096, 0.02, 'timberDark', 0, 0, side * 0.012, 'z', 9),
    roller(0.08, 0.03, face, 0, 0, side * 0.024, 'z', 9),
    blob(0.03, 0.03, 0.02, 'brass', 0, 0, side * 0.042, 0),
  );

// Where the oars leave the hull on each side, and where their blades meet the water: a little aft and well out
const OARS = [-0.44, -0.24, -0.04, 0.16, 0.36, 0.56, 0.76];
const OAR_SWEEP = 0.17;
const OAR_REACH = 1.05;

// An oar from the hull's side at x down to the water, with a broad blade
const oar = (x: number, side: number) => {
  const port = STRAKES[2];
  const [, y, z] = strakePoint(port, shareAt(port, x), side);
  const tip: Point = [x - OAR_SWEEP, -0.03, side * OAR_REACH];
  const neck: Point = [x + (tip[0] - x) * 0.7, y + (tip[1] - y) * 0.7, z + (tip[2] - z) * 0.7];
  return [
    beam(0.036, 'woodCut', [x, y, z], neck, {radius: 0}),
    beam(0.026, wood('woodLight'), neck, tip, {depth: 0.085, radius: 0.008}),
  ];
};

// A war galley under sail, bow toward +x: a fat hull of lapped plank strakes that sweep up to a curled stem and
// stern post, a bronze ram, a bank of oars on both sides under a row of round shields, a striped square sail and a
// raised stern castle with steering oars and a lantern. Sail, shields and pennant carry the country's colour. The
// whole ship rides the swell while the foam around its waterline stays put.
export const warGalley: ModelBuilder = ({color}) => {
  const country = dye(color);
  const timber: Surface = 'timber';
  const dark: Surface = 'timberDark';
  const castleEnd = (strake: Strake) => shareAt(strake, CASTLE_FRONT);
  const within = (strake: Strake, x: number) =>
    BEAM * lookup(BREADTH, shareAt(strake, x)) * strake.flare - PLANKING / 2 + 0.012;
  const parts: Object3D[] = [];

  // Hull: a dark core inside the planking, the strakes, and the raking posts they run into
  const keel = STRAKES[0];
  parts.push(
    laid(
      [
        ...JOINTS[1].map((share) => strakePoint(keel, share, 1)).map(([x, , z]) => [x, z * 0.95]),
        ...JOINTS[1]
          .map((share) => strakePoint(keel, share, -1))
          .map(([x, , z]) => [x, z * 0.95])
          .reverse(),
      ],
      0.34,
      {color: 'timberDark', drift: 0, mottle: 0.04},
      0,
      -0.12,
      0,
    ),
  );
  STRAKES.forEach((strake, row) => [1, -1].forEach((side) => parts.push(...planking(strake, side, row))));
  CASTLE.forEach((strake, row) =>
    [1, -1].forEach((side) => parts.push(...planking(strake, side, row + STRAKES.length, 0, castleEnd(strake)))),
  );
  parts.push(beam(0.13, dark, [0.984, -0.12, 0], [1.24, 0.74, 0], {depth: 0.12}));
  parts.push(beam(0.1, dark, [1.236, 0.72, 0], [1.15, 0.87, 0], {depth: 0.1}));
  parts.push(blob(0.06, 0.06, 0.06, 'gold', 1.13, 0.91, 0, 1));
  parts.push(beam(0.13, dark, [-1.01, -0.12, 0], [-1.28, 0.95, 0], {depth: 0.13}));
  parts.push(beam(0.11, dark, [-1.276, 0.93, 0], [-1.23, 1.11, 0], {depth: 0.11}));
  parts.push(beam(0.09, dark, [-1.24, 1.1, 0], [-1.06, 1.18, 0], {depth: 0.09}));
  parts.push(...lantern(-1.09, 1.15, 0));

  // The bronze ram at the waterline, and an eye painted on each bow
  parts.push(beam(0.17, 'brass', [0.98, 0.02, 0], [1.3, 0.02, 0], {depth: 0.15}));
  parts.push(beam(0.12, 'brass', [1.28, 0.02, 0], [1.41, 0.02, 0], {depth: 0.11}));
  parts.push(beam(0.075, 'brass', [1.4, 0.02, 0], [1.48, 0.02, 0], {depth: 0.07}));
  [1, -1].forEach((side) =>
    parts.push(
      hung(
        0.98,
        side,
        -0.04,
        roller(0.07, 0.02, 'cloth', 0, 0, side * 0.012, 'z', 9),
        roller(0.034, 0.02, 'ironDark', 0.008, 0, side * 0.02, 'z', 7),
      ),
    ),
  );

  // Decks: planks laid across the hull, a step up to the foredeck, and a gangway down the middle past the mast
  for (let index = 0; index < 12; index += 1) {
    const x = CASTLE_FRONT + (index + 0.5) * 0.1333;
    const fore = index >= 10;
    parts.push(
      chunk(0.124, 0.045, within(WALE, x) * 2, wood('plank', 0.06), x, MAIN_DECK - 0.045 + (fore ? 0.12 : 0), 0, {
        radius: 0.012,
        seat: true,
      }),
    );
  }
  parts.push(
    chunk(0.036, 0.13, within(WALE, 0.83) * 2, timber, 0.826, MAIN_DECK - 0.005, 0, {radius: 0.01, seat: true}),
  );
  for (let index = 0; index < 4; index += 1) {
    parts.push(
      chunk(0.31, 0.03, 0.17, wood('woodLight', 0.05), CASTLE_FRONT + 0.02 + (index + 0.5) * 0.32, MAIN_DECK, 0, {
        radius: 0.01,
        seat: true,
      }),
    );
  }

  // Stern castle: its deck inside the raised sides, a plank bulkhead with a door onto the main deck, and a rail
  // between the posts the raised sides end on
  for (let index = 0; index < 5; index += 1) {
    const x = CASTLE_FRONT - (index + 0.5) * 0.132;
    parts.push(
      chunk(0.124, 0.04, within(CASTLE[2], x) * 2, wood('plank', 0.06), x, CASTLE_DECK - 0.04, 0, {
        radius: 0.012,
        seat: true,
      }),
    );
  }
  [-2, -1, 1, 2].forEach((row) =>
    parts.push(
      chunk(
        0.04,
        CASTLE_DECK - MAIN_DECK - 0.01,
        0.148,
        wood('woodLight', 0.06),
        CASTLE_FRONT,
        MAIN_DECK - 0.005,
        row * 0.154,
        {
          radius: 0.012,
          seat: true,
        },
      ),
    ),
  );
  parts.push(chunk(0.04, 0.09, 0.148, timber, CASTLE_FRONT, CASTLE_DECK - 0.105, 0, {radius: 0.012, seat: true}));
  parts.push(
    chunk(0.05, 0.26, 0.14, {color: 'mustard', mottle: 0.06, rise: 0.1}, CASTLE_FRONT + 0.004, MAIN_DECK - 0.005, 0, {
      radius: 0.012,
      seat: true,
    }),
  );
  [-1, 1].forEach((side) => {
    parts.push(chunk(0.08, 0.46, 0.1, timber, CASTLE_FRONT + 0.01, 0.37, side * 0.425, {radius: 0.02, seat: true}));
    parts.push(chunk(0.045, 0.15, 0.045, timber, CASTLE_FRONT, CASTLE_DECK, side * 0.13, {radius: 0.01, seat: true}));
  });
  parts.push(
    beam(0.05, timber, [CASTLE_FRONT, CASTLE_DECK + 0.16, -0.4], [CASTLE_FRONT, CASTLE_DECK + 0.16, 0.4], {
      radius: 0.012,
    }),
  );

  // Steering oars over both quarters
  [1, -1].forEach((side) => {
    parts.push(beam(0.045, 'woodCut', [-0.8, 0.86, side * 0.45], [-1.06, 0.14, side * 0.5], {radius: 0.01}));
    parts.push(beam(0.13, wood('woodLight'), [-1.03, 0.22, side * 0.5], [-1.15, -0.1, side * 0.52], {depth: 0.032}));
  });

  // Mast in its collar, the yard, and the sail in seven cloths that belly toward the bow: the country's colour
  // with two cream stripes
  parts.push(cylinder(0.09, 0.05, dark, 0.1, MAIN_DECK + 0.03, 0, {segments: 8}));
  parts.push(cylinder(0.056, 1.25, wood('timber'), 0.1, MAIN_DECK, 0, {segments: 8, top: 0.7}));
  parts.push(roller(0.036, 1.56, timber, 0.166, 1.4, 0, 'z', 6));
  for (let index = 0; index < 7; index += 1) {
    const z = (index - 3) * 0.2;
    const belly = 0.035 + 0.075 * (1 - (z / 0.7) ** 2);
    const cloth: Surface = index === 2 || index === 4 ? 'cloth' : {...dye(color, {double: true}), drift: 0.025};
    parts.push(beam(0.026, cloth, [0.2, 1.38, z], [0.2 + belly, 0.56, z], {depth: 0.194, radius: 0.008}));
  }

  // Rigging: stays to stem and stern, shrouds to the rails, braces from the yard and sheets from the sail's foot
  const rope = (from: Point, to: Point) => parts.push(beam(0.02, 'rope', from, to, {radius: 0}));
  rope([0.1, 1.47, 0], [1.2, 0.8, 0]);
  rope([0.1, 1.47, 0], [-1.24, 1.08, 0]);
  [1, -1].forEach((side) => {
    rope([0.1, 1.44, 0], [-0.06, 0.37, side * 0.4]);
    rope([0.1, 1.44, 0], [-0.26, 0.37, side * 0.4]);
    rope([0.166, 1.4, side * 0.75], [-0.52, CASTLE_DECK + 0.16, side * 0.4]);
    rope([0.25, 0.58, side * 0.68], [-0.4, 0.38, side * 0.4]);
  });
  parts.push(facing(0.1, 1.44, 0, 1, pennant(color, 0, 0, 0, 0.6)));

  // Oars under the shields, which alternate the country's colour and cream
  [1, -1].forEach((side) => {
    OARS.forEach((x) => parts.push(...oar(x, side)));
    OARS.slice(1).forEach((x, index) => parts.push(shield(x - 0.1, side, index % 2 ? 'cloth' : country)));
  });

  // Foam where the hull and the oars meet the water, which stays put while the ship rises and falls
  const foam = JOINTS[1].map((share) => {
    const [x, , z] = strakePoint(keel, share, 1);
    return [x + (share - 0.5) * 0.14, z + 0.07];
  });
  return group(
    animated('bob', 1.5, 0, 1.5, ...parts),
    laid([...foam, ...foam.map(([x, z]) => [x, -z]).reverse()], 0.007, 'snow', 1.5, 0, 1.5),
    ...[1, -1].flatMap((side) =>
      OARS.map((x) => blob(0.075, 0.008, 0.05, 'snow', 1.5 + x - OAR_SWEEP, 0.002, 1.5 + side * OAR_REACH, 0)),
    ),
  );
};
