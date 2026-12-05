// The town hall: where a country's citizens vote and where it is governed. It is built like the house, from separate
// stones and tiles, but of white limestone, with gold on its dome, its clock and its door: white stone and gold are
// the town hall's colours, as blue is the warehouse's and plum the marketplace's.

import {Object3D} from 'three';

import {
  beam,
  blob,
  chunk,
  cylinder,
  dye,
  facing,
  group,
  Hex,
  jitter,
  ModelBuilder,
  mottled,
  pennant,
  roller,
  shade,
  Wash,
} from './kit';
import {
  archBand,
  archPoints,
  bargeBoards,
  dropAt,
  gablePoints,
  lantern,
  pitch,
  plate,
  ring,
  stone,
  stoneCourse,
  tiledRoof,
  tuft,
  UNDER,
} from './parts';
import {paving, ringCourse} from './works';

// White limestone in the two tones its courses are laid in, the darker stone of the base course and the sills, and
// the bed the blocks are set in
const LIMESTONE: Hex = '#f5eede';
const LIMESTONE_WARM: Hex = '#ede4d0';
const PLINTH: Hex = '#cdc1a8';
const BED: Wash = {color: '#b8ad97', drift: 0};
// Dressed stone: columns, cornices and the bars of the windows
const DRESSED: Wash = {color: LIMESTONE, drift: 0.008, mottle: 0.03, rise: 0.05};
// Pale slate, a light warm grey, and the dark layer it lies on
const SLATE: Hex = '#aaa69d';
const SLATE_UNDER: Hex = '#5d5953';
// Gold leaf on the dome
const GILT: Wash = {color: 'gold', drift: 0.01, mottle: 0.05, rise: 0.14};
const OAK: Hex = '#553726';
const PAPER: Hex = '#fbf5e6';
// Dark earth between the flagstones
const EARTH: Wash = {color: '#8f7a5e', drift: 0, mottle: 0.04};

// The roof from ridge to eave. Its ridge runs from the back wall to the front of the porch.
const ROOF = pitch(0.72, 0.42, 4, 0.12);

// The dome from its foot to its crown, as [how wide, how high] rings
const DOME = [
  [0.21, 0],
  [0.185, 0.098],
  [0.123, 0.17],
  [0.05, 0.205],
];

// The outline of a hanging banner `wide` across that ends in two tails `long` below v = 0, around u = 0
const swallowtail = (wide: number, long: number) => [
  [-wide / 2, 0],
  [-wide / 2, -long],
  [0, -long + wide * 0.42],
  [wide / 2, -long],
  [wide / 2, 0],
];

// A banner in the country's colour on a wall at z = 0 that faces +z: an iron rod at y = 0 around x = 0, the cloth
// hanging from it under a gilt bar
const banner = (wide: number, long: number, color: string) => [
  beam(0.022, 'ironDark', [-wide / 2 - 0.035, 0, 0.03], [wide / 2 + 0.035, 0, 0.03], {radius: 0}),
  plate(swallowtail(wide, long), 0.012, dye(color, {double: true}), 0, -0.008, 0.024, 'z'),
  chunk(wide + 0.02, 0.032, 0.022, 'gold', 0, -0.03, 0.03, {radius: 0}),
];

// A tall round-headed window in a wall at z = 0 that faces +z, its sill on y = 0 around x = 0
const tallWindow = (seed: number) =>
  group(
    plate(archPoints(0.15, 0.36, 6), 0.02, 'glass', 0, 0.03, 0.002, 'z'),
    chunk(0.016, 0.33, 0.012, DRESSED, 0, 0.03, 0.018, {radius: 0}),
    chunk(0.14, 0.016, 0.012, DRESSED, 0, 0.19, 0.018, {radius: 0}),
    stone(0.24, 0.045, 0.07, 0, -0.012, 0.02, seed, {paint: PLINTH}),
    stone(0.065, 0.07, 0.05, 0, 0.375, 0.016, seed + 1, {paint: PLINTH}),
  );

// A column `tall` high standing on (x, y, z): a round shaft that narrows a little toward the top, between a square
// foot and a square cap
const column = (x: number, y: number, z: number, tall: number) => [
  chunk(0.15, 0.045, 0.15, DRESSED, x, y, z, {radius: 0.012, seat: true}),
  cylinder(0.058, tall - 0.09, DRESSED, x, y + 0.045, z, {segments: 10, top: 0.84}),
  chunk(0.16, 0.045, 0.16, DRESSED, x, y + tall - 0.045, z, {radius: 0.012}),
];

// A clock on a wall at z = 0 that faces +z, round the origin: a white face in a gilt rim, a mark at each quarter and
// two iron hands that show `hour` o'clock
const clock = (hour: number) => {
  const hand = (long: number, thick: number, turn: number) => {
    const result = group(chunk(thick, long, 0.01, 'ironDark', 0, -0.012, 0, {radius: 0}));
    result.rotation.z = turn;
    result.position.z = 0.046;
    return result;
  };
  const marks = [0, 1, 2, 3].map((quarter) => {
    const mark = group(chunk(0.018, 0.03, 0.008, 'ironDark', 0, 0.078, 0, {radius: 0}));
    mark.rotation.z = (quarter * Math.PI) / 2;
    mark.position.z = 0.04;
    return mark;
  });
  return [
    roller(0.152, 0.03, 'gold', 0, 0, 0.015, 'z', 12),
    roller(0.122, 0.036, {color: PAPER, drift: 0, mottle: 0.02}, 0, 0, 0.02, 'z', 12),
    ...marks,
    hand(0.104, 0.015, 0),
    hand(0.072, 0.022, -(hour / 12) * Math.PI * 2),
    blob(0.02, 0.02, 0.012, 'gold', 0, 0, 0.052, 0),
  ];
};

// A notice board built round the origin facing +z: a board between two posts under a little roof, with papers
// pinned to it
const noticeBoard = (seed: number) => {
  const parts: Object3D[] = [
    ...[-1, 1].map((end) => chunk(0.05, 0.56, 0.05, 'timber', end * 0.19, 0, 0, {radius: 0.012, seat: true})),
    chunk(0.34, 0.28, 0.028, 'wood', 0, 0.22, 0, {radius: 0.006}),
    chunk(0.36, 0.035, 0.04, 'timber', 0, 0.2, 0, {radius: 0.008}),
    ...[-1, 1].map((end) =>
      beam(0.03, 'timberDark', [end * 0.26, 0.53, 0], [0, 0.61, 0], {depth: 0.12, radius: 0.008}),
    ),
  ];
  [
    [-0.1, 0.36, 0.09, 0.11, 0.06],
    [0.02, 0.38, 0.08, 0.09, -0.05],
    [0.11, 0.35, 0.07, 0.12, 0.04],
    [-0.04, 0.25, 0.11, 0.08, -0.03],
    [0.09, 0.25, 0.065, 0.07, 0.08],
  ].forEach(([x, y, wide, tall, lean], index) => {
    const sheet = group(
      chunk(wide, tall, 0.006, index % 3 === 1 ? '#f1e2c2' : PAPER, 0, 0, 0, {radius: 0, salt: seed + index}),
      chunk(0.016, 0.016, 0.008, index % 2 ? 'red' : 'blue', 0, tall - 0.024, 0.004, {radius: 0}),
    );
    sheet.position.set(x, y, 0.016);
    sheet.rotation.z = lean;
    parts.push(sheet);
  });
  return parts;
};

// The ballot box on its table, built round the origin: a box bound in gilt with a slot in its lid, a ballot going
// in and more waiting beside it
const ballotTable = () => {
  const ballot = chunk(0.07, 0.06, 0.006, PAPER, -0.045, 0.345, 0, {radius: 0});
  ballot.rotation.z = 0.22;
  return [
    chunk(0.3, 0.03, 0.19, 'woodLight', 0, 0.2, 0, {radius: 0.008}),
    ...[-1, 1].flatMap((end) =>
      [-1, 1].map((edge) => chunk(0.03, 0.2, 0.03, 'timber', end * 0.12, 0, edge * 0.065, {radius: 0, seat: true})),
    ),
    chunk(0.16, 0.13, 0.13, 'wood', -0.045, 0.23, 0, {radius: 0.012, seat: true}),
    chunk(0.166, 0.03, 0.136, 'gold', -0.045, 0.275, 0, {radius: 0}),
    chunk(0.09, 0.008, 0.024, '#2b2420', -0.045, 0.357, 0, {radius: 0}),
    ballot,
    chunk(0.075, 0.02, 0.095, PAPER, 0.095, 0.23, 0.01, {radius: 0, turn: 0.2}),
  ];
};

// A trimmed shrub in a stone planter standing on (x, y, z): two clipped balls on a stem
const planter = (x: number, y: number, z: number, seed: number) => [
  stone(0.19, 0.14, 0.19, x, y, z, seed, {paint: 'stone'}),
  chunk(0.14, 0.02, 0.14, 'soilDark', x, y + 0.13, z, {radius: 0}),
  cylinder(0.02, 0.13, 'trunk', x, y + 0.14, z, {segments: 5}),
  blob(0.11, 0.1, 0.11, 'foliageDark', x, y + 0.29, z, 1),
  blob(0.072, 0.066, 0.072, 'foliage', x, y + 0.43, z, 1),
];

// A town hall: a hall of white limestone on a darker base course, under a roof of pale slate. Across its front a
// porch of four columns carries the roof's pediment at the head of a short flight of steps, with the country's
// banners between the columns and a lantern on each side of the way in; a clock tower rises from the middle of the
// roof to an open bell stage under a gilt dome, and the country's flag flies from the top of it. The ballot box
// waits on a table under the porch, a clipped shrub grows at each end of the steps and a notice board stands before
// them. Town halls differ in the hour their clock shows and in which side of the steps the notice board stands.
export const townHall: ModelBuilder = ({color, seed}) => {
  const side = jitter(seed, 3) > 0.5 ? 1 : -1;
  const hour = 1 + Math.floor(jitter(seed, 5) * 11);
  const cx = 1;
  const w = 1.24;
  const d = 0.8;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = 0.16;
  const z1 = z0 + d;
  const cz = z0 + d / 2;
  const ground = 0.03;
  const plinth = 0.12;
  const rise = 0.19;
  const courses = 4;
  const top = plinth + rise * courses;
  const ridge = top + dropAt(ROOF, w / 2) + UNDER;
  // The porch: how far its floor stands out from the wall, and the line its columns stand on
  const porch = 0.445;
  const front = z1 + 0.36;
  // The roof covers the hall and the porch alike
  const length = front + 0.13 - (z0 - 0.07);
  const middle = z0 - 0.07 + length / 2;
  const sill = plinth + 0.17;
  const dressed: Wash = {color: LIMESTONE, drift: 0, mottle: 0.04};
  const parts: Object3D[] = [];

  // The square: flagstones on dark earth, with grass coming up at the edges
  parts.push(chunk(1.88, 0.014, 1.88, EARTH, 1, 0, 1, {radius: 0}));
  parts.push(
    ...paving(0.06, 0.06, 1.94, 1.94, seed, {
      deep: 0.31,
      each: 0.4,
      hole: [x0 - 0.07, z0 - 0.07, x1 + 0.07, z1 + 0.07],
    }),
  );
  [
    [0.09, 1.9],
    [1.9, 0.1],
    [1.92, 1.9],
    [0.1, 0.1],
    [0.08, 1.2],
    [1.93, 1.1],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));

  // The base course, and four courses of white wall over a pale bed, the last a little proud of the rest
  parts.push(chunk(w + 0.1, plinth - 0.02, d + 0.1, BED, cx, 0, cz, {radius: 0}));
  parts.push(ringCourse(cx, cz, w + 0.14, d + 0.14, 0, plinth, 0.16, seed, {core: false, each: 0.34, paint: PLINTH}));
  parts.push(chunk(w - 0.03, top - plinth, d - 0.03, BED, cx, plinth, cz, {radius: 0}));
  parts.push(
    mottled(
      group(
        ...Array.from({length: courses}, (_, index) => {
          const out = index === courses - 1 ? 0.05 : 0;
          return ringCourse(cx, cz, w + out, d + out, plinth + index * rise, rise, 0.12, seed + 10 + index * 4, {
            core: false,
            each: 0.34,
            lap: index % 2 === 0,
            paint: index % 2 ? LIMESTONE_WARM : LIMESTONE,
          });
        }),
      ),
      seed,
      0.06,
    ),
  );

  // The gable from the back wall to the front of the porch, where it is the pediment, and the stone under the edge
  // of the roof at each end
  parts.push(
    plate(gablePoints(ROOF, w / 2 - 0.01, ridge - top), front + 0.05 - (z0 + 0.01), dressed, cx, top, z0 + 0.01, 'z'),
  );
  [-1, 1].forEach((end) =>
    parts.push(facing(cx, ridge, middle, 1, bargeBoards(ROOF, 0.06, 0.07, DRESSED, end * (length / 2 - 0.035), 0.07))),
  );

  // Pale slate, each slate in its own shade
  parts.push(
    mottled(
      tiledRoof({length, paint: SLATE, profile: ROOF, seed, under: SLATE_UNDER, width: 0.2}, cx, ridge, middle, 'z'),
      seed,
      0.12,
    ),
  );

  // Windows: two in each side wall and two at the back, with the country's banner between them, and a round window
  // in the back gable
  [
    [x1, 1],
    [x0, 3],
  ].forEach(([x, quarter], wall) => {
    [-0.25, 0.25].forEach((offset, index) =>
      parts.push(facing(x, sill, cz + offset, quarter, tallWindow(seed + 30 + wall * 2 + index))),
    );
    parts.push(facing(x, top - 0.1, cz, quarter, ...banner(0.16, 0.4, color)));
  });
  [-0.38, 0.38].forEach((offset, index) => parts.push(facing(cx + offset, sill, z0, 2, tallWindow(seed + 24 + index))));
  parts.push(facing(cx, top - 0.1, z0, 2, ...banner(0.26, 0.44, color)));
  parts.push(
    facing(
      cx,
      top + 0.17,
      z0,
      2,
      roller(0.07, 0.02, 'glass', 0, 0, 0.004, 'z', 10),
      ring(0.083, 0.022, DRESSED, 0, 0, 0.014, 'z'),
    ),
  );

  // The clock tower: four courses of stone up through the roof with a clock on every face, a cornice, an open bell
  // stage on four piers, and a gilt dome under a gilt ball and the country's flag
  const tz = middle - 0.05;
  const half = 0.22;
  const foot = top + 0.12;
  const stage = 0.18;
  const belfry = foot + stage * 4;
  parts.push(chunk(half * 2 - 0.03, stage * 4, half * 2 - 0.03, BED, cx, foot, tz, {radius: 0}));
  parts.push(
    mottled(
      group(
        ...Array.from({length: 4}, (_, index) =>
          ringCourse(cx, tz, half * 2, half * 2, foot + index * stage, stage, 0.12, seed + 40 + index * 4, {
            core: false,
            each: 0.22,
            lap: index % 2 === 0,
            paint: index % 2 ? LIMESTONE : LIMESTONE_WARM,
          }),
        ),
      ),
      seed + 1,
      0.06,
    ),
  );
  [0, 1, 2, 3].forEach((quarter) => {
    const dial = group(...clock(hour));
    dial.position.z = half;
    parts.push(facing(cx, foot + stage * 2.95, tz, quarter, dial));
  });
  parts.push(chunk(half * 2 + 0.1, 0.05, half * 2 + 0.1, DRESSED, cx, belfry, tz, {radius: 0.014}));
  const bell = belfry + 0.05;
  [-1, 1].forEach((sideX) =>
    [-1, 1].forEach((sideZ) =>
      parts.push(chunk(0.08, 0.19, 0.08, DRESSED, cx + sideX * 0.175, bell, tz + sideZ * 0.175, {radius: 0.012})),
    ),
  );
  parts.push(chunk(0.3, 0.024, 0.03, 'timberDark', cx, bell + 0.155, tz, {radius: 0}));
  parts.push(cylinder(0.105, 0.12, 'brass', cx, bell + 0.035, tz, {segments: 8, top: 0.42}));
  parts.push(blob(0.026, 0.026, 0.026, 'ironDark', cx, bell + 0.03, tz, 0));
  parts.push(chunk(half * 2 + 0.06, 0.045, half * 2 + 0.06, DRESSED, cx, bell + 0.19, tz, {radius: 0.012}));
  parts.push(cylinder(0.222, 0.035, DRESSED, cx, bell + 0.235, tz, {segments: 12}));
  const dome = bell + 0.27;
  DOME.slice(0, -1).forEach(([across, up], index) => {
    const [next, crown] = DOME[index + 1];
    parts.push(cylinder(across, crown - up, GILT, cx, dome + up, tz, {segments: 12, top: next / across}));
  });
  parts.push(blob(0.047, 0.052, 0.047, 'gold', cx, dome + 0.24, tz, 1));
  parts.push(pennant(color, cx, dome + 0.27, tz, 0.5));

  // The porch floor, and two steps down from it
  [0, 1, 2].forEach((row) => {
    const z = z1 + 0.07 + 0.125 * (row + 0.5);
    parts.push(stoneCourse(x0 - 0.07, z, x1 + 0.07, z, 0, plinth, 0.125, seed + 60 + row, {each: 0.32, paint: PLINTH}));
  });
  [
    [0.08, 0.42],
    [0.04, 0.46],
  ].forEach(([tall, reach], index) => {
    const z = z1 + porch + 0.05 + index * 0.1;
    parts.push(
      stoneCourse(cx - reach, z, cx + reach, z, 0, tall, 0.1, seed + 64 + index, {each: 0.32, paint: 'stoneLight'}),
    );
  });

  // Four columns, the beams they carry and the cornice under the pediment, with a gilt wreath in it
  [-0.5, -0.2, 0.2, 0.5].forEach((offset) => parts.push(...column(cx + offset, plinth, front, top - 0.1 - plinth)));
  parts.push(beam(0.1, DRESSED, [x0, top - 0.05, front], [x1, top - 0.05, front], {depth: 0.15, radius: 0.016}));
  [-1, 1].forEach((hand) => {
    const x = cx + hand * (w / 2 - 0.075);
    parts.push(beam(0.1, DRESSED, [x, top - 0.05, z1], [x, top - 0.05, front], {depth: 0.15, radius: 0.016}));
  });
  parts.push(
    beam(0.04, DRESSED, [x0 - 0.05, top + 0.02, front + 0.03], [x1 + 0.05, top + 0.02, front + 0.03], {
      depth: 0.2,
      radius: 0.01,
    }),
  );
  parts.push(ring(0.075, 0.022, 'gold', cx, top + 0.17, front + 0.056, 'z'));

  // The door: two oak leaves in a gilt arch, with a gilt knob on each
  parts.push(
    facing(
      cx,
      plinth,
      z1,
      0,
      plate(archPoints(0.28, 0.56), 0.03, {color: OAK, mottle: 0.08, rise: 0.1}, 0, 0, 0.004, 'z'),
      chunk(0.014, 0.53, 0.006, shade(OAK, -0.1), 0, 0, 0.034, {radius: 0}),
      plate(archBand(0.29, 0.565, 0.05), 0.05, 'gold', 0, 0, 0, 'z', {bevel: 0.01}),
      ...[-1, 1].map((hand) => blob(0.02, 0.02, 0.012, 'gold', hand * 0.04, 0.26, 0.04, 0)),
    ),
  );

  // Between the columns: the country's banners in the outer bays, and a lantern on an iron arm each side of the way in
  [-1, 1].forEach((hand) => {
    parts.push(facing(cx + hand * 0.35, top - 0.125, front - 0.03, 0, ...banner(0.16, 0.42, color)));
    const x = cx + hand * 0.2;
    parts.push(beam(0.026, 'ironDark', [x, 0.72, front + 0.04], [x, 0.72, front + 0.14], {radius: 0}));
    parts.push(...lantern(x, 0.73, front + 0.11));
  });

  // Under the porch the ballot box on its table; at each end of the steps a clipped shrub; before them the notice board
  parts.push(facing(cx - 0.2, plinth, z1 + 0.16, 0, ...ballotTable()));
  [-1, 1].forEach((hand) => parts.push(...planter(cx + hand * 0.61, ground, z1 + porch + 0.12, seed + 70 + hand)));
  const board = group(...noticeBoard(seed));
  board.position.set(cx + side * 0.79, ground, z1 + porch + 0.4);
  board.rotation.y = 0.3;
  board.scale.setScalar(0.9);
  parts.push(board);
  return group(...parts);
};
