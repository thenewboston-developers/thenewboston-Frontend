// The homestead: the house every other building takes its look from, and the farm.
//
// The look is a hand-painted cottage: a steep roof of separate clay tiles, a dark timber frame around cream plaster,
// stone piers and footings, a round-headed plank door, sage shutters and a kerbed lawn. Proportions are chunky and a
// little exaggerated, colours are warm, and one or two small things on every building carry a bright colour.

import {Group, Object3D} from 'three';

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
  Surface,
} from './kit';
import {
  bargeBoards,
  chimney,
  doorUnit,
  dropAt,
  flags,
  flower,
  footing,
  gablePoints,
  kerb,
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

// The house roof from ridge to eave: steep, with the last rows swinging out over the wall
const CLAY = [
  [0, 0],
  [0.125, 0.15],
  [0.25, 0.3],
  [0.375, 0.45],
  [0.5, 0.6],
  [0.63, 0.745],
  [0.78, 0.86],
];

const FLOWERS: Paint[] = ['petalYellow', 'petalRed', 'petalPink', 'petalWhite'];

// A cottage: the door and a window in the gable that faces +z under a shuttered attic window, a chimney toward the
// back, flower boxes, and a kerbed lawn with a flagged path. Houses differ in which side carries the chimney and
// the flowers, and in the flowers' colour.
export const house: ModelBuilder = ({seed}) => {
  const side = jitter(seed, 3) > 0.5 ? 1 : -1;
  const flowers = FLOWERS[Math.floor(jitter(seed, 5) * FLOWERS.length) % FLOWERS.length];
  const timber: Surface = 'timber';
  const cx = side === 1 ? 0.98 : 1.02;
  const cz = 0.9;
  const w = 1.16;
  const d = 1.2;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const base = 0.16;
  const top = 0.94;
  const ridge = top + dropAt(CLAY, w / 2) + UNDER;
  const length = d + 0.26;
  const innerX = x0 + 0.53;
  const doorX = (innerX + 0.0525 + x1 - 0.09) / 2;
  const windowX = (x0 + 0.09 + innerX - 0.0525) / 2;
  const under = (out: number) => ridge - UNDER - dropAt(CLAY, out);
  const parts: Object3D[] = [];

  // The lot: a kerbed lawn, a flagged path to the door, tufts of grass and a few flowers
  parts.push(slab(1.8, 0.012, 1.8, 'lawn', 1, 0, 1));
  parts.push(kerb(seed, [['z', doorX - 0.22, doorX + 0.22]]));
  parts.push(flags(doorX, z1 + 0.34, doorX, 1.99, 0.36, seed + 5));
  [
    [0.2, 1.7],
    [0.62, 1.8],
    [1.74, 1.76],
    [1.8, 0.3],
    [0.22, 1.2],
    [0.2, 0.3],
    [1.2, 0.16],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));
  [
    [0.36, 1.72],
    [0.24, 1.5],
    [1.78, 1.5],
  ].forEach(([x, z], index) => parts.push(flower(x, z, seed + index, flowers)));
  parts.push(stone(0.09, 0.05, 0.07, 0.3, 0.012, 1.34, seed + 80, {turn: 0.4}));
  parts.push(stone(0.06, 0.04, 0.06, 1.72, 0.012, 1.62, seed + 81, {turn: 0.2}));

  // Stone footing: piers under the corner posts and a course of blocks between them
  parts.push(footing(x0, z0, x1, z1, base, seed));
  parts.push(stoneCourse(x0 + 0.13, z1 - 0.005, innerX - 0.09, z1 - 0.005, 0, base, 0.08, seed + 1));
  parts.push(stoneCourse(x1 - 0.005, z0 + 0.13, x1 - 0.005, z1 - 0.13, 0, base, 0.08, seed + 2));
  parts.push(stoneCourse(x0 + 0.13, z0 + 0.005, x1 - 0.13, z0 + 0.005, 0, base, 0.08, seed + 3));
  parts.push(stoneCourse(x0 + 0.005, z0 + 0.13, x0 + 0.005, z1 - 0.13, 0, base, 0.08, seed + 4));

  // Plaster walls and gables, corner posts
  parts.push(slab(w, top - base, d, 'plaster', cx, base, cz));
  parts.push(plate(gablePoints(CLAY, w / 2, ridge - top), d, 'plaster', cx, top, z0, 'z'));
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
      const collar = top + 0.36;
      const reach = outAt(CLAY, ridge - UNDER - collar - 0.06) - 0.01;
      parts.push(beam(0.07, timber, [cx - reach, collar, z], [cx + reach, collar, z], {depth: 0.06, radius: 0.018}));
      parts.push(chunk(0.075, under(0) - collar - 0.05, 0.06, timber, cx, collar, z, {radius: 0.018}));
      parts.push(facing(cx, top + 0.1, z - 0.02, 0, windowUnit(0.13, 0.16, {seed: seed + 7})));
    } else {
      parts.push(chunk(0.1, under(0) - top - 0.02, 0.07, timber, cx, top - 0.02, z, {radius: 0.02}));
      [-1, 1].forEach((lean) =>
        parts.push(
          beam(0.075, timber, [cx + lean * 0.04, top + 0.06, z], [cx + lean * 0.29, under(0.29) - 0.035, z], {
            depth: 0.06,
            radius: 0.018,
          }),
        ),
      );
    }
  });

  // The post beside the door and the knee braces under the tie beam
  parts.push(stone(0.17, 0.22, 0.16, innerX, 0, z1 + 0.02, seed + 60));
  parts.push(chunk(0.105, top - 0.34, 0.1, timber, innerX, 0.22, z1 + 0.02, {radius: 0.024}));
  [
    [x0 + 0.09, 1],
    [innerX - 0.05, -1],
    [innerX + 0.05, 1],
    [x1 - 0.09, -1],
  ].forEach(([x, lean]) =>
    parts.push(
      beam(0.06, timber, [x, top - 0.28, z1 + 0.04], [x + lean * 0.1, top - 0.13, z1 + 0.04], {radius: 0.016}),
    ),
  );

  // Door, steps and the window beside it
  parts.push(chunk(0.56, 0.05, 0.3, 'stoneLight', doorX, 0, z1 + 0.17, {radius: 0.018, seat: true}));
  parts.push(chunk(0.44, 0.1, 0.17, 'stone', doorX, 0, z1 + 0.105, {radius: 0.02, seat: true}));
  parts.push(facing(doorX, 0.1, z1, 0, doorUnit(0.32, 0.6, {straps: true})));
  parts.push(facing(windowX, 0.42, z1, 0, windowUnit(0.13, 0.19, {seed, stonework: true})));

  // Side and back windows; the side with the chimney gets the flowers
  parts.push(
    facing(
      side === 1 ? x1 : x0,
      0.42,
      cz + 0.2 * side,
      side === 1 ? 1 : 3,
      windowUnit(0.2, 0.21, {box: true, flowers, seed: seed + 2}),
    ),
  );
  parts.push(facing(side === 1 ? x0 : x1, 0.42, cz, side === 1 ? 3 : 1, windowUnit(0.2, 0.21, {seed: seed + 4})));
  parts.push(facing(cx, 0.42, z0, 2, windowUnit(0.2, 0.21, {box: true, flowers, seed: seed + 3})));

  // Roof, the boards under its ends and the chimney
  parts.push(tiledRoof({length, profile: CLAY, seed}, cx, ridge, cz, 'z'));
  [-1, 1].forEach((end) =>
    parts.push(facing(cx, ridge, cz, 1, bargeBoards(CLAY, 0.095, 0.06, timber, end * (length / 2 - 0.02), 0.078))),
  );
  parts.push(
    chimney(cx + side * 0.27, ridge - dropAt(CLAY, 0.27) - 0.2, cz - 0.42, dropAt(CLAY, 0.27) + 0.5, 0.24, seed + 9),
  );
  return group(...parts) as Group;
};

// The barn roof from ridge to eave: thatch, its last row swinging out over the wall
const THATCH = pitch(0.67, 0.56, 4, 0.5);

const BARN_RED: Hex = '#b64c3c';
const PUMPKIN: Hex = '#e98a2c';
const YARD: Hex = '#d3b987';

// A wall face of upright planks from (x0, z0) to (x1, z1), each in its own tone
const plankWall = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  h: number,
  paint: Hex | Paint,
  seed: number,
) => {
  const total = Math.hypot(x1 - x0, z1 - z0);
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const count = Math.max(1, Math.round(total / 0.1));
  const wide = total / count;
  return group(
    ...Array.from({length: count}, (_, index) => {
      const at = (index + 0.5) / count;
      return chunk(
        alongX ? wide - 0.008 : 0.04,
        h,
        alongX ? 0.04 : wide - 0.008,
        {color: paint, drift: 0.04, mottle: 0.08, rise: -0.06},
        x0 + (x1 - x0) * at,
        y,
        z0 + (z1 - z0) * at,
        {radius: 0.01, salt: seed * 13 + index},
      );
    }),
  );
};

// Double barn doors around x = 0 standing on y = 0, on a wall at z = 0 that faces +z: plank leaves with pale cross
// braces in a pale frame
const barnDoors = (w: number, h: number, seed: number) => {
  const trim: Surface = 'cloth';
  const parts: Object3D[] = [chunk(w + 0.02, h, 0.02, shade('timberDark', -0.12), 0, 0, 0.004, {radius: 0})];
  [-1, 1].forEach((side) => {
    const leaf = w / 2 - 0.01;
    const middle = (side * w) / 4;
    for (let index = 0; index < 3; index += 1) {
      parts.push(
        chunk(
          leaf / 3 - 0.004,
          h - 0.01,
          0.03,
          {color: 'plank', drift: 0.04, mottle: 0.08},
          middle + (index - 1) * (leaf / 3),
          0,
          0.03,
          {radius: 0.008, salt: seed + side * 7 + index},
        ),
      );
    }
    [0.02, h - 0.07].forEach((y) => parts.push(chunk(leaf, 0.045, 0.014, trim, middle, y, 0.052, {radius: 0})));
    [-1, 1].forEach((lean) =>
      parts.push(
        beam(
          0.04,
          trim,
          [middle - (lean * (leaf - 0.04)) / 2, 0.06, 0.056],
          [middle + (lean * (leaf - 0.04)) / 2, h - 0.06, 0.056],
          {depth: 0.012, radius: 0},
        ),
      ),
    );
    parts.push(chunk(0.02, 0.07, 0.02, 'ironDark', side * 0.035, h * 0.45, 0.058, {radius: 0}));
  });
  [-1, 1].forEach((side) => parts.push(chunk(0.065, h + 0.02, 0.06, trim, side * (w / 2 + 0.03), 0, 0.034)));
  parts.push(chunk(w + 0.15, 0.065, 0.065, trim, 0, h, 0.036));
  return group(...parts);
};

// A hen pecking about, looking along +z
const hen = (x: number, z: number, turn: number, paint: Hex | Paint) => {
  const bird = group(
    blob(0.05, 0.042, 0.062, paint, 0, 0.055, 0, 0),
    blob(0.026, 0.026, 0.026, paint, 0, 0.1, 0.045, 0),
    chunk(0.012, 0.02, 0.026, 'red', 0, 0.118, 0.045, {radius: 0}),
    chunk(0.012, 0.012, 0.022, 'mustard', 0, 0.092, 0.07, {radius: 0}),
    chunk(0.02, 0.04, 0.03, paint, 0, 0.07, -0.07, {radius: 0.006}),
  );
  bird.position.set(x, 0, z);
  bird.rotation.y = turn;
  return bird;
};

// A wheat farm: a red plank barn under thatch, a field of ripening grain behind a rail fence with a scarecrow in it,
// a vegetable patch, a hayrick and a hand cart
export const farm: ModelBuilder = ({seed}) => {
  const timber: Surface = 'timber';
  const cx = 0.78;
  const cz = 0.7;
  const w = 1.1;
  const d = 1.0;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const base = 0.12;
  const top = 0.74;
  const ridge = top + dropAt(THATCH, w / 2) + UNDER;
  const length = d + 0.2;
  const under = (out: number) => ridge - UNDER - dropAt(THATCH, out);
  const parts: Object3D[] = [];

  // The yard of packed earth and the flagged way from the barn doors to the field
  parts.push(slab(2.72, 0.012, 1.52, {color: YARD, mottle: 0.08}, 1.5, 0, 0.92));
  parts.push(flags(cx, z1 + 0.12, cx, 1.64, 0.46, seed + 5));
  [
    [0.2, 1.42],
    [1.46, 0.24],
    [2.74, 1.5],
    [1.52, 1.5],
    [2.8, 0.24],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));
  parts.push(flower(0.3, 1.5, seed + 1, 'petalWhite'));
  parts.push(flower(1.44, 1.3, seed + 2, 'petalYellow'));

  // The barn: stone footing, red plank walls between timber posts, tie beams at both ends
  parts.push(footing(x0, z0, x1, z1, base, seed));
  parts.push(stoneCourse(x0 + 0.13, z1 - 0.005, cx - 0.33, z1 - 0.005, 0, base, 0.08, seed + 1));
  parts.push(stoneCourse(cx + 0.33, z1 - 0.005, x1 - 0.13, z1 - 0.005, 0, base, 0.08, seed + 6));
  parts.push(stoneCourse(x1 - 0.005, z0 + 0.13, x1 - 0.005, z1 - 0.13, 0, base, 0.08, seed + 2));
  parts.push(stoneCourse(x0 + 0.13, z0 + 0.005, x1 - 0.13, z0 + 0.005, 0, base, 0.08, seed + 3));
  parts.push(stoneCourse(x0 + 0.005, z0 + 0.13, x0 + 0.005, z1 - 0.13, 0, base, 0.08, seed + 4));
  parts.push(chunk(w - 0.05, top - base, d - 0.05, shade(BARN_RED, -0.12), cx, base, cz, {radius: 0}));
  parts.push(plankWall(x0 + 0.09, z1 - 0.02, x1 - 0.09, z1 - 0.02, base, top - base, BARN_RED, seed + 11));
  parts.push(plankWall(x0 + 0.09, z0 + 0.02, x1 - 0.09, z0 + 0.02, base, top - base, BARN_RED, seed + 12));
  parts.push(plankWall(x1 - 0.02, z0 + 0.09, x1 - 0.02, z1 - 0.09, base, top - base, BARN_RED, seed + 13));
  parts.push(plankWall(x0 + 0.02, z0 + 0.09, x0 + 0.02, z1 - 0.09, base, top - base, BARN_RED, seed + 14));
  parts.push(
    plate(gablePoints(THATCH, w / 2, ridge - top), d - 0.02, {color: BARN_RED, mottle: 0.06}, cx, top, z0 + 0.01, 'z'),
  );
  [
    [x0 + 0.03, z0 + 0.03],
    [x1 - 0.03, z0 + 0.03],
    [x0 + 0.03, z1 - 0.03],
    [x1 - 0.03, z1 - 0.03],
  ].forEach(([x, z]) => parts.push(chunk(0.12, top - 0.28, 0.12, timber, x, 0.29, z, {radius: 0.026})));
  [z1 + 0.01, z0 - 0.01].forEach((z, index) => {
    parts.push(
      beam(0.115, timber, [x0 - 0.035, top - 0.055, z], [x1 + 0.035, top - 0.055, z], {depth: 0.11, radius: 0.026}),
    );
    if (index === 1) {
      parts.push(chunk(0.09, under(0) - top - 0.02, 0.07, timber, cx, top - 0.02, z, {radius: 0.02}));
      [-1, 1].forEach((lean) =>
        parts.push(
          beam(0.07, timber, [cx + lean * 0.04, top + 0.04, z], [cx + lean * 0.27, under(0.27) - 0.03, z], {
            depth: 0.06,
            radius: 0.018,
          }),
        ),
      );
    }
  });

  // Doors, the loft hatch over them and its hoist
  parts.push(chunk(0.7, 0.035, 0.22, 'stoneLight', cx, 0, z1 + 0.08, {radius: 0.014, seat: true}));
  parts.push(facing(cx, 0.03, z1, 0, barnDoors(0.52, 0.5, seed)));
  parts.push(chunk(0.19, 0.17, 0.03, {color: 'plank', mottle: 0.08}, cx, top + 0.075, z1 + 0.01, {radius: 0.008}));
  parts.push(chunk(0.26, 0.04, 0.05, 'cloth', cx, top + 0.245, z1 + 0.012, {radius: 0.01}));
  [-1, 1].forEach((side) =>
    parts.push(chunk(0.04, 0.19, 0.045, 'cloth', cx + side * 0.115, top + 0.06, z1 + 0.012, {radius: 0.01})),
  );
  parts.push(beam(0.06, 'timberDark', [cx, ridge - 0.11, z1 - 0.1], [cx, ridge - 0.11, z1 + 0.3], {radius: 0.014}));
  parts.push(beam(0.016, 'rope', [cx, ridge - 0.13, z1 + 0.26], [cx, top + 0.1, z1 + 0.26], {radius: 0}));
  parts.push(blob(0.022, 0.026, 0.022, 'ironDark', cx, top + 0.085, z1 + 0.26, 0));

  // A window in each of the other walls
  parts.push(facing(x1, 0.42, cz, 1, windowUnit(0.16, 0.16, {seed: seed + 2, shutters: null})));
  parts.push(facing(x0, 0.42, cz, 3, windowUnit(0.16, 0.16, {seed: seed + 3, shutters: null})));
  parts.push(facing(cx, 0.42, z0, 2, windowUnit(0.2, 0.16, {seed: seed + 4, shutters: null})));

  // Thatch and the boards under its ends
  parts.push(
    tiledRoof(
      {
        gap: 0.006,
        length,
        paint: 'thatchDark',
        profile: THATCH,
        seed,
        thick: 0.075,
        under: shade('thatchDark', -0.22),
        width: 0.125,
      },
      cx,
      ridge,
      cz,
      'z',
    ),
  );
  [-1, 1].forEach((end) =>
    parts.push(facing(cx, ridge, cz, 1, bargeBoards(THATCH, 0.085, 0.055, timber, end * (length / 2 - 0.02), 0.085))),
  );

  // The field: ploughed soil, ridges between the rows, and four rows of grain; the odd row is still green
  const rows = [1.84, 2.12, 2.4, 2.68];
  parts.push(slab(2.66, 0.03, 1.16, 'soil', 1.5, 0, 2.27));
  [1.7, 1.98, 2.26, 2.54, 2.82].forEach((z) =>
    parts.push(chunk(2.6, 0.03, 0.085, 'furrow', 1.5, 0.022, z, {radius: 0.02, seat: true})),
  );
  rows.forEach((z, row) => {
    const ripe = jitter(seed, row) > 0.25;
    for (let index = 0; index < 22; index += 1) {
      const x = 0.26 + index * 0.118;
      // The scarecrow stands in a gap in the third row
      if (row !== 2 || Math.abs(x - 2.2) > 0.1) {
        const salt = seed * 7 + row * 53 + index;
        const tall = 0.15 + hash(salt, 3) * 0.06;
        const turn = (hash(salt, 5) - 0.5) * 0.3;
        const at = x + (hash(salt, 7) - 0.5) * 0.02;
        const depth = z + (hash(salt, 9) - 0.5) * 0.03;
        parts.push(
          chunk(0.1, tall, 0.12, {color: ripe ? 'wheat' : 'crop', rise: 0.12}, at, 0.025, depth, {
            radius: 0.035,
            salt,
            seat: true,
            turn,
          }),
        );
        if (ripe) {
          parts.push(
            chunk(0.06, 0.028, 0.07, 'wheatLight', at, 0.018 + tall, depth, {radius: 0.012, salt, seat: true, turn}),
          );
        }
      }
    }
  });

  // A scarecrow in a bright shirt and a straw hat
  const shirt: Paint = jitter(seed, 21) > 0.5 ? 'blue' : 'red';
  parts.push(
    animated(
      'sway',
      2.2,
      0.03,
      2.4,
      cylinder(0.022, 0.5, timber, 0, 0, 0, {segments: 6}),
      beam(0.035, timber, [-0.19, 0.37, 0], [0.19, 0.37, 0], {radius: 0.008}),
      chunk(0.17, 0.2, 0.08, shirt, 0, 0.2, 0, {radius: 0.03}),
      ...[-1, 1].flatMap((side) => [
        chunk(0.11, 0.06, 0.07, shirt, side * 0.115, 0.34, 0, {radius: 0.02}),
        blob(0.035, 0.03, 0.035, 'wheat', side * 0.2, 0.37, 0, 0),
      ]),
      blob(0.06, 0.065, 0.06, 'canvas', 0, 0.475, 0),
      cylinder(0.11, 0.014, 'thatch', 0, 0.515, 0, {segments: 10}),
      cone(0.065, 0.085, 'thatch', 0, 0.525, 0, 8),
    ),
  );

  // Rail fence round the field's three outer sides
  const posts: number[][] = [];
  for (let index = 0; index < 7; index += 1) posts.push([0.1 + index * 0.4717, 2.93]);
  [2.51, 2.1, 1.68].forEach((z) => posts.unshift([0.1, z]));
  [2.51, 2.1, 1.68].forEach((z) => posts.push([2.93, z]));
  posts.forEach(([x, z], index) => {
    parts.push(
      chunk(0.065, 0.27 + jitter(seed, index + 40) * 0.03, 0.065, 'wood', x, 0, z, {radius: 0.016, seat: true}),
    );
    if (index) {
      const [fromX, fromZ] = posts[index - 1];
      [0.1, 0.2].forEach((y, rail) =>
        parts.push(
          beam(
            0.04,
            'woodLight',
            [fromX, y + (jitter(seed, index * 2 + rail) - 0.5) * 0.02, fromZ],
            [x, y + (jitter(seed, index * 2 + rail + 9) - 0.5) * 0.02, z],
            {depth: 0.03, radius: 0.008},
          ),
        ),
      );
    }
  });

  // Vegetable patch: a row of cabbages and a row of pumpkins
  parts.push(slab(1.26, 0.03, 0.46, 'soil', 2.2, 0, 1.08));
  for (let index = 0; index < 6; index += 1) {
    const x = 1.7 + index * 0.2;
    parts.push(blob(0.07, 0.052, 0.07, 'foliageLight', x, 0.07, 0.97));
    parts.push(blob(0.042, 0.04, 0.042, 'crop', x, 0.1, 0.97, 0));
  }
  for (let index = 0; index < 5; index += 1) {
    const x = 1.74 + index * 0.23;
    const size = 0.058 + jitter(seed, index + 60) * 0.02;
    parts.push(blob(size, size * 0.8, size, {color: PUMPKIN, mottle: 0.05}, x, 0.03 + size * 0.7, 1.19));
    parts.push(chunk(0.016, 0.03, 0.016, 'foliageDark', x, 0.03 + size * 1.4, 1.19, {radius: 0}));
  }

  // Hayrick with a pitchfork, bales by the barn, a hand cart with the day's pumpkins, and hens in the yard
  parts.push(blob(0.31, 0.36, 0.31, {color: 'wheatLight', rise: 0.14}, 2.4, 0.1, 0.52, 2));
  parts.push(blob(0.17, 0.11, 0.17, 'wheat', 2.4, 0.43, 0.52));
  parts.push(cylinder(0.02, 0.16, timber, 2.4, 0.48, 0.52, {segments: 6}));
  parts.push(beam(0.022, timber, [2.74, 0.01, 0.74], [2.6, 0.46, 0.62], {radius: 0}));
  [
    [1.5, 0.92, 0],
    [1.52, 0.72, 0.2],
  ].forEach(([x, z, turn], index) => {
    parts.push(
      chunk(0.14, 0.13, 0.22, 'wheatLight', x, 0.012, z, {radius: 0.03, salt: seed + index, seat: true, turn}),
    );
  });
  parts.push(chunk(0.13, 0.12, 0.2, 'wheat', 1.51, 0.14, 0.83, {radius: 0.03, seat: true, turn: 0.1}));
  parts.push(
    facing(
      1.86,
      0,
      0.42,
      0,
      chunk(0.42, 0.04, 0.27, 'plank', 0, 0.14, 0, {radius: 0.012}),
      ...[-1, 1].flatMap((side) => [
        chunk(0.42, 0.09, 0.028, 'woodLight', 0, 0.17, side * 0.125, {radius: 0.01}),
        roller(0.125, 0.04, 'timberDark', -0.02, 0.125, side * 0.165, 'z', 10),
        roller(0.04, 0.06, 'iron', -0.02, 0.125, side * 0.17, 'z', 6),
        beam(0.03, timber, [0.2, 0.15, side * 0.1], [0.46, 0.03, side * 0.1], {radius: 0.008}),
      ]),
      chunk(0.028, 0.09, 0.27, 'woodLight', -0.2, 0.17, 0, {radius: 0.01}),
      blob(0.07, 0.056, 0.07, {color: PUMPKIN, mottle: 0.05}, -0.08, 0.225, 0.02),
      blob(0.06, 0.05, 0.06, {color: PUMPKIN, mottle: 0.05}, 0.05, 0.22, -0.04),
      blob(0.07, 0.05, 0.07, 'foliageLight', 0.07, 0.215, 0.07),
    ),
  );
  parts.push(hen(1.3, 1.44, 0.6, 'cloth'));
  parts.push(hen(1.58, 1.34, -1.9, '#b9773f'));
  parts.push(hen(2.56, 1.46, 2.6, 'cloth'));
  return group(...parts) as Group;
};
