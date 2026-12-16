// The shipping depot: the carriers' office in a country's town, where its citizens send goods to another country. It
// is built like the house, from separate stones, timbers, planks and tiles, under a roof of green tiles: green is the
// depot's colour, as blue is the warehouse's.

import {Object3D} from 'three';

import {
  beam,
  chunk,
  cone,
  dye,
  facing,
  group,
  Hex,
  jitter,
  ModelBuilder,
  Paint,
  pennant,
  roller,
  shade,
  slab,
  Surface,
  Wash,
} from './kit';
import {
  bargeBoards,
  barrel,
  crate,
  doorUnit,
  dropAt,
  flags,
  footing,
  gablePoints,
  lantern,
  outAt,
  pitch,
  plate,
  sack,
  stone,
  stoneCourse,
  tiledRoof,
  tuft,
  UNDER,
  windowUnit,
} from './parts';
import {cartWheel, doorLeaf, pick, PLANKS, post} from './works';

// The depot roof from ridge to eave: steep, its last rows swinging out over the wall
const TILED = pitch(0.62, 0.74, 5, 0.2);
// The line the boards under its ends follow: the same roof in two straight runs
const VERGE = [TILED[0], TILED[3], TILED[5]];
// It is laid in green tiles over a dark green bed
const TILES = {paint: 'roofGreen', under: '#23402f'} as const;
// The same green as paint, on the doors, the shutters and the wagon
const GREEN: Hex = '#3f7d5c';
// Packed earth, and the darker lines the wheels have worn into it
const EARTH: Wash = {color: '#bb9c70', mottle: 0.07};
const RUT: Wash = {color: '#94744d', drift: 0, mottle: 0.05};
// The inside of the building, seen through an open door
const GLOOM: Wash = {color: '#2b2420', drift: 0};
// Canvas for the awning and the wagon cover
const CANVAS: Wash = {color: 'cloth', mottle: 0.05, rise: 0.1};
const SACKING: Hex = '#dcc594';

// Where the wagon stands in the yard
const WAGON_X = 0.84;
const WAGON_Z = 1.69;

// A fingerpost standing on the ground at (x, z): a post on a stone pad under a green cap, with three arms tipped in
// green. `turns` is the way each arm points, from the top one down, as a turn about the post: 0 points along +x, a
// quarter turn along -z.
const fingerpost = (x: number, z: number, seed: number, turns: number[]) => {
  // Each arm: how high it is, which way it points, and how long it is
  const arms = [
    [0.9, 0.27],
    [0.77, 0.26],
    [0.64, 0.25],
  ].map(([y, long], index) => [y, turns[index] + (jitter(seed, 11 + index) - 0.5) * 0.3, long]);
  const cap = cone(0.064, 0.075, GREEN, 0, 1.03, 0, 4);
  cap.rotation.y = Math.PI / 4;
  const result = group(
    stone(0.17, 0.06, 0.17, 0, 0.012, 0, seed + 3),
    chunk(0.07, 0.98, 0.07, 'timber', 0, 0.05, 0, {radius: 0.018}),
    cap,
    ...arms.map(([y, turn, long], index) => {
      const arm = group(
        chunk(long - 0.025, 0.104, 0.03, {color: 'cloth', mottle: 0.05}, (long - 0.125) / 2, y - 0.052, 0.05, {
          radius: 0.006,
          salt: seed + index,
        }),
        plate(
          [
            [long - 0.078, -0.056],
            [long, 0],
            [long - 0.078, 0.056],
          ],
          0.034,
          GREEN,
          0,
          y,
          0.033,
          'z',
        ),
        chunk(long * 0.42, 0.014, 0.006, 'timberDark', long * 0.36, y - 0.007, 0.064, {radius: 0}),
      );
      arm.rotation.y = turn;
      return arm;
    }),
  );
  result.position.set(x, 0, z);
  return result;
};

// A horse trough along z round (x, z): thick boards on two stone blocks, full of water
export const trough = (x: number, z: number, seed: number) => [
  stone(0.2, 0.06, 0.12, x, 0.012, z - 0.14, seed),
  stone(0.2, 0.06, 0.12, x, 0.012, z + 0.14, seed + 1),
  chunk(0.2, 0.13, 0.46, 'timber', x, 0.06, z, {radius: 0.022}),
  chunk(0.14, 0.012, 0.4, 'water', x, 0.183, z, {radius: 0}),
];

// A freight wagon built round the origin with its shafts toward +x and resting on the ground: four spoked wheels,
// the hind pair bigger, a plank bed inside painted boards, and a load of crates and sacks with a canvas cover drawn
// over hoops above half of it. `side` picks which half is covered. The boards are the depot's green unless `paint`
// says otherwise.
export const wagon = (seed: number, side: number, paint: Hex | Paint = GREEN) => {
  const floor = 0.25;
  const bed = floor + 0.035;
  const board: Wash = {color: paint, mottle: 0.07, rise: 0.08};
  const parts: Object3D[] = [];

  // The wheels, each pair on an iron axle under a bolster
  [
    [-0.27, 0.19],
    [0.27, 0.15],
  ].forEach(([x, radius], axle) => {
    [-1, 1].forEach((hand) => {
      const wheel = cartWheel(radius, seed + axle * 20 + hand);
      wheel.position.set(x, 0, hand * 0.21);
      parts.push(wheel);
    });
    parts.push(roller(0.026, 0.46, 'ironDark', x, radius, 0, 'z', 6));
    parts.push(chunk(0.08, floor - radius, 0.3, 'timberDark', x, radius, 0, {radius: 0}));
  });

  // The bed: two bearers under three floor planks, painted boards round it held by cleats, and the shafts
  [-1, 0, 1].forEach((plank) =>
    parts.push(
      chunk(0.86, 0.035, 0.09, pick(PLANKS, seed + 70, plank), 0, floor, plank * 0.093, {radius: 0.008, seat: true}),
    ),
  );
  [-1, 1].forEach((hand) => {
    parts.push(chunk(0.86, 0.045, 0.05, 'timber', 0, floor - 0.045, hand * 0.085, {radius: 0}));
    parts.push(chunk(0.86, 0.13, 0.03, board, 0, floor + 0.01, hand * 0.152, {radius: 0.01}));
    [-0.36, 0, 0.36].forEach((x) =>
      parts.push(chunk(0.035, 0.15, 0.016, 'woodLight', x, floor, hand * 0.173, {radius: 0})),
    );
    parts.push(beam(0.04, 'woodLight', [0.4, 0.2, hand * 0.1], [0.86, 0.035, hand * 0.13], {radius: 0.012}));
    parts.push(chunk(0.03, 0.13, 0.3, board, hand * 0.415, floor + 0.01, 0, {radius: 0.01}));
  });
  parts.push(chunk(0.035, 0.035, 0.3, 'wood', 0.74, 0.06, 0, {radius: 0}));

  // The load: one half under canvas on three hoops, open at the ends, the other half crates and sacks
  const coverX = -0.05 - side * 0.175;
  const openX = -0.05 + side * 0.175;
  parts.push(roller(0.15, 0.34, CANVAS, coverX, bed + 0.06, 0, 'x', 10));
  parts.push(roller(0.122, 0.35, GLOOM, coverX, bed + 0.06, 0, 'x', 10));
  [-1, 0, 1].forEach((hoop) =>
    parts.push(roller(0.158, 0.028, shade('canvas', -0.05), coverX + hoop * 0.156, bed + 0.06, 0, 'x', 10)),
  );
  parts.push(crate(0.2, openX - side * 0.06, bed, -0.02, 0.08, seed + 80));
  parts.push(crate(0.15, openX - side * 0.05, bed + 0.2, 0, 0.3, seed + 81));
  parts.push(...sack(openX + side * 0.11, bed, 0.04, {cloth: SACKING, size: 0.95, tie: 'red'}));
  return group(...parts);
};

// A shipping depot: a small carriers' office of plaster in a timber frame on a stone footing, under a steep roof of
// green tiles. A plank loading bay stands along its sunny gable under a canvas awning on posts, stacked with crates,
// a barrel and sacks; a loaded freight wagon waits in the rutted yard with its shafts on the ground, a fingerpost
// points the ways out and the country's flag flies in the yard. Depots differ in which end of the bay the crates
// stand at, which half of the wagon's load is under canvas, and which corner of the yard has the fingerpost and
// which the flag.
export const shippingDepot: ModelBuilder = ({color, seed}) => {
  const side = jitter(seed, 3) > 0.5 ? 1 : -1;
  const timber: Surface = 'timber';
  const cx = 0.7;
  const cz = 0.55;
  const w = 0.96;
  const d = 0.78;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const base = 0.16;
  const top = 0.9;
  const ridge = top + dropAt(TILED, w / 2) + UNDER;
  const length = d + 0.24;
  const doorZ = cz - 0.08;
  const under = (out: number) => ridge - UNDER - dropAt(TILED, out);
  const parts: Object3D[] = [];

  // The yard: packed earth with the ruts of the wagons across it, a flagged path from the office door, and grass and
  // a stone or two at the edges
  parts.push(chunk(1.9, 0.014, 1.9, EARTH, 1, 0, 1, {radius: 0.012, seat: true}));
  [-1, 1].forEach((hand) => {
    const z = WAGON_Z + hand * 0.21;
    const line = [
      [0.08, z + 0.03],
      [0.62, z],
      [1.36, z + 0.005],
      [1.95, z + 0.035],
    ];
    line.slice(1).forEach(([toX, toZ], index) => {
      const [fromX, fromZ] = line[index];
      parts.push(beam(0.01, RUT, [fromX, 0.014, fromZ], [toX, 0.014, toZ], {depth: 0.07, radius: 0}));
    });
  });
  parts.push(flags(x1 + 0.3, doorZ, 1.98, doorZ, 0.34, seed + 5));
  [
    [0.08, 0.1],
    [1.4, 0.07],
    [0.07, 1.22],
    [1.93, 1.32],
    [1.92, 0.76],
    [1.36, 0.82],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));
  parts.push(stone(0.09, 0.05, 0.07, 1.5, 0.012, 0.16, seed + 80, {turn: 0.4}));
  parts.push(stone(0.07, 0.04, 0.06, 0.1, 0.012, 1.3, seed + 81, {turn: 0.2}));

  // Stone footing: piers under the corner posts and a course of blocks between them, left out under the door
  parts.push(footing(x0, z0, x1, z1, base, seed));
  parts.push(stoneCourse(x1 - 0.005, doorZ + 0.2, x1 - 0.005, z1 - 0.13, 0, base, 0.08, seed + 2));
  parts.push(stoneCourse(x0 + 0.13, z0 + 0.005, x1 - 0.13, z0 + 0.005, 0, base, 0.08, seed + 3));
  parts.push(stoneCourse(x0 + 0.005, z0 + 0.13, x0 + 0.005, z1 - 0.13, 0, base, 0.08, seed + 4));

  // Plaster walls and gables, corner posts
  parts.push(slab(w, top - base, d, 'plaster', cx, base, cz));
  parts.push(plate(gablePoints(TILED, w / 2, ridge - top), d, 'plaster', cx, top, z0, 'z'));
  [
    [x0 + 0.03, z0 + 0.03],
    [x1 - 0.03, z0 + 0.03],
    [x0 + 0.03, z1 - 0.03],
    [x1 - 0.03, z1 - 0.03],
  ].forEach(([x, z]) => parts.push(chunk(0.12, top - 0.28, 0.12, timber, x, 0.29, z, {radius: 0.026})));

  // Gable frames: a tie beam at each end. Above it the front gable has a shuttered window under a collar, the back
  // gable a king post and two struts.
  [z1 + 0.02, z0 - 0.02].forEach((z, index) => {
    parts.push(
      beam(0.125, timber, [x0 - 0.035, top - 0.07, z], [x1 + 0.035, top - 0.07, z], {depth: 0.11, radius: 0.026}),
    );
    if (index === 0) {
      const collar = top + 0.3;
      const reach = outAt(TILED, ridge - UNDER - collar - 0.06) - 0.01;
      parts.push(beam(0.07, timber, [cx - reach, collar, z], [cx + reach, collar, z], {depth: 0.06, radius: 0.018}));
      parts.push(chunk(0.075, under(0) - collar - 0.05, 0.06, timber, cx, collar, z, {radius: 0.018}));
      parts.push(facing(cx, top + 0.08, z - 0.02, 0, windowUnit(0.13, 0.15, {seed: seed + 7, shutters: GREEN})));
    } else {
      parts.push(chunk(0.1, under(0) - top - 0.02, 0.07, timber, cx, top - 0.02, z, {radius: 0.02}));
      [-1, 1].forEach((lean) =>
        parts.push(
          beam(0.075, timber, [cx + lean * 0.04, top + 0.06, z], [cx + lean * 0.25, under(0.25) - 0.035, z], {
            depth: 0.06,
            radius: 0.018,
          }),
        ),
      );
    }
  });

  // The office door in the long wall, on two stone steps, and a lantern on an iron bracket beside it
  parts.push(chunk(0.3, 0.05, 0.52, 'stoneLight', x1 + 0.17, 0, doorZ, {radius: 0.018, seat: true}));
  parts.push(chunk(0.17, 0.1, 0.4, 'stone', x1 + 0.105, 0, doorZ, {radius: 0.02, seat: true}));
  parts.push(facing(x1, 0.1, doorZ, 1, doorUnit(0.28, 0.54, {paint: GREEN, straps: true})));
  parts.push(beam(0.028, 'ironDark', [x1, 0.66, doorZ + 0.31], [x1 + 0.13, 0.66, doorZ + 0.31], {radius: 0}));
  parts.push(...lantern(x1 + 0.1, 0.67, doorZ + 0.31));

  // A shuttered window in the other long wall with a water butt below the eave, and in the back wall a window
  // beside the country's banner
  parts.push(facing(x0, 0.42, cz, 3, windowUnit(0.18, 0.21, {seed: seed + 4, shutters: GREEN})));
  parts.push(...barrel(x0 - 0.115, 0.012, z1 - 0.1, {size: 0.9}));
  parts.push(facing(cx - 0.19, 0.42, z0, 2, windowUnit(0.16, 0.19, {seed: seed + 3, shutters: null, stonework: true})));
  parts.push(beam(0.03, 'ironDark', [cx + 0.04, 0.75, z0 - 0.04], [cx + 0.36, 0.75, z0 - 0.04], {radius: 0}));
  parts.push(chunk(0.26, 0.44, 0.012, dye(color, {double: true}), cx + 0.2, 0.3, z0 - 0.04, {radius: 0}));
  parts.push(chunk(0.26, 0.04, 0.016, 'gold', cx + 0.2, 0.29, z0 - 0.04, {radius: 0}));

  // Roof and the boards under its ends
  parts.push(tiledRoof({...TILES, length, profile: TILED, seed}, cx, ridge, cz, 'z'));
  [-1, 1].forEach((end) =>
    parts.push(facing(cx, ridge, cz, 1, bargeBoards(VERGE, 0.095, 0.06, timber, end * (length / 2 - 0.02), 0.078))),
  );

  // The loading doorway in the sunny gable: one leaf shut, the other side open on the dark inside
  parts.push(chunk(0.46, 0.57, 0.012, GLOOM, cx, 0.14, z1 + 0.004, {radius: 0}));
  [-1, 1].forEach((end) =>
    parts.push(chunk(0.085, top - 0.24, 0.07, timber, cx + end * 0.275, 0.14, z1 + 0.02, {radius: 0.02})),
  );
  const leaf = doorLeaf(0.23, 0.55, GREEN, seed + 1);
  leaf.position.set(cx - 0.23, 0.145, z1 + 0.03);
  parts.push(leaf);

  // The loading bay: a deck of planks on a timber sill along the gable, and a plank ramp down from its end
  const deck = 0.14;
  const bayFront = z1 + 0.36;
  const bayZ = (z1 + bayFront) / 2;
  parts.push(
    chunk(0.96, deck - 0.04, bayFront - z1 - 0.02, {color: shade('wood', -0.14), drift: 0}, cx, 0, bayZ, {radius: 0}),
  );
  for (let index = 0; index < 8; index += 1) {
    parts.push(
      chunk(
        0.119,
        0.04,
        bayFront - z1 + 0.03,
        pick(PLANKS, seed + 20, index),
        cx - 0.5 + 0.125 * (index + 0.5),
        deck - 0.04,
        bayZ + 0.015,
        {radius: 0.008, seat: true},
      ),
    );
  }
  parts.push(chunk(1.02, 0.09, 0.05, timber, cx, 0.012, bayFront, {radius: 0.016}));
  [0.09, 0.225].forEach((offset, index) =>
    parts.push(
      beam(
        0.03,
        pick(PLANKS, seed + 60, index),
        [cx + 0.49, deck - 0.02, z1 + offset],
        [cx + 0.86, 0.02, z1 + offset],
        {
          depth: 0.125,
          radius: 0.008,
        },
      ),
    ),
  );

  // Goods on the deck, ready to go: a roped stack of crates at one end, a barrel and sacks at the other
  const stackX = cx - side * 0.27;
  parts.push(crate(0.26, stackX - side * 0.1, deck, z1 + 0.19, 0.05, seed + 30));
  parts.push(crate(0.22, stackX + side * 0.16, deck, z1 + 0.2, -0.08, seed + 31));
  parts.push(crate(0.2, stackX - side * 0.08, deck + 0.26, z1 + 0.19, 0, seed + 32));
  const ropeX = stackX - side * 0.08;
  parts.push(
    beam(0.022, 'rope', [ropeX, deck + 0.468, z1 + 0.08], [ropeX, deck + 0.468, z1 + 0.3], {radius: 0}),
    beam(0.022, 'rope', [ropeX, deck + 0.47, z1 + 0.298], [ropeX, deck + 0.26, z1 + 0.33], {radius: 0}),
  );
  const goodsX = cx + side * 0.27;
  parts.push(...barrel(goodsX - side * 0.08, deck, z1 + 0.16, {size: 1.05}));
  parts.push(...sack(goodsX + side * 0.13, deck, z1 + 0.13, {size: 1.1}));
  parts.push(...sack(goodsX + side * 0.11, deck, z1 + 0.28, {cloth: SACKING, size: 1, tie: 'red'}));

  // The awning: canvas striped in the depot's green, from under the tie beam out over the deck, with a scalloped
  // edge, on a timber frame and two braced posts
  const awningBack = z1 + 0.05;
  const awningFront = bayFront + 0.12;
  const postZ = bayFront + 0.06;
  let awningX = cx - 0.51;
  for (let index = 0; index < 9; index += 1) {
    const stripe = index % 2 === 1;
    const wide = stripe ? 0.0575 : 0.158;
    const x = awningX + wide / 2;
    const cloth: Wash = stripe ? {color: GREEN, mottle: 0.05} : CANVAS;
    parts.push(
      beam(0.024, cloth, [x, 0.79, awningBack], [x, 0.63, awningFront], {
        depth: wide - 0.004,
        radius: stripe ? 0 : 0.008,
      }),
    );
    parts.push(
      plate(
        [
          [-wide / 2 + 0.003, 0],
          [-wide / 2 + 0.003, -0.035],
          [0, stripe ? -0.05 : -0.085],
          [wide / 2 - 0.003, -0.035],
          [wide / 2 - 0.003, 0],
        ],
        0.014,
        cloth,
        x,
        0.625,
        awningFront - 0.012,
        'z',
      ),
    );
    awningX += wide;
  }
  parts.push(beam(0.06, timber, [cx - 0.53, 0.6, postZ], [cx + 0.53, 0.6, postZ], {radius: 0.016}));
  [-1, 1].forEach((end) => {
    const x = cx + end * 0.48;
    parts.push(...post(x, postZ, 0.58, seed + 40 + end));
    parts.push(beam(0.05, timber, [x, 0.755, z1 + 0.02], [x, 0.612, postZ + 0.03], {radius: 0.014}));
    parts.push(beam(0.045, timber, [x, 0.4, postZ], [x - end * 0.15, 0.575, postZ], {radius: 0.012}));
  });

  // The wagon in the yard, the trough its horse drinks from, the fingerpost and the country's flag
  const cart = wagon(seed, side);
  cart.position.set(WAGON_X, 0.012, WAGON_Z);
  parts.push(cart);
  parts.push(...trough(1.76, 1.0, seed + 90));
  if (side === 1) {
    parts.push(fingerpost(0.2, 1.7, seed, [-Math.PI / 2, -0.2, Math.PI / 2 + 0.3]));
    parts.push(pennant(color, 1.86, 0.012, 0.12, 1));
  } else {
    parts.push(fingerpost(1.72, 0.2, seed, [0.1, -Math.PI / 2 + 0.2, Math.PI - 0.3]));
    parts.push(pennant(color, 0.1, 0.012, 1.5, 1));
  }
  return group(...parts);
};
