// The works: the furnace, the workshop, the warehouse and the silo. Each is built like the house, from separate
// stones, timbers, planks and tiles, and stands on a yard of its own with the things that say what it does.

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
  Surface,
  Wash,
} from './kit';
import {
  archPoints,
  bargeBoards,
  barrel,
  chimney,
  crate,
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
  sack,
  stone,
  stoneCourse,
  tiledCone,
  tiledRoof,
  tuft,
  UNDER,
  windowUnit,
} from './parts';

type Color = Hex | Paint;

// The dark bed the stones of a wall are set in, seen in the joints between them
const MORTAR: Wash = {color: shade('stoneDark', -0.14), drift: 0};
const EARTH: Wash = {color: '#8f7a5e', drift: 0, mottle: 0.04};
const SOOT: Hex = '#7d7369';
const FIREBRICK: Hex = '#d59a66';
const SAND: Hex = '#e2c78f';
// Iron that has just been poured: bright, but cooler than the fire it came from
const HOT: Hex = '#ff8a2e';

interface Paving {
  // How deep one row of flagstones is
  deep?: number;
  each?: number;
  // The rectangle a building stands on, as [x0, z0, x1, z1], left unpaved
  hole?: number[];
  paint?: Color;
}

// Flagstones laid in rows over the rectangle from (x0, z0) to (x1, z1)
const paving = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  seed: number,
  {deep = 0.24, each = 0.3, hole, paint = 'cobble'}: Paving = {},
) => {
  const result: Object3D[] = [];
  const rows = Math.round((z1 - z0) / deep);
  const row = (z1 - z0) / rows;
  for (let index = 0; index < rows; index += 1) {
    const z = z0 + row * (index + 0.5);
    const spans =
      hole && z > hole[1] && z < hole[3]
        ? [
            [x0, hole[0]],
            [hole[2], x1],
          ]
        : [[x0, x1]];
    spans.forEach(([from, to], span) => {
      if (to - from > 0.08) {
        result.push(stoneCourse(from, z, to, z, 0, 0.03, row - 0.014, seed + index * 3 + span, {each, paint}));
      }
    });
  }
  return result;
};

interface Ring {
  // Whether the course is solid; a hollow one is the lip round a flue
  core?: boolean;
  each?: number;
  // Whether the runs along x lap over the corners, or the runs along z
  lap?: boolean;
  paint?: Color;
}

// One course of a square stack round (cx, cz), w wide and d deep: a dark core inside four runs of stones that lap
// over the corners in turn, like bonded masonry
const ringCourse = (
  cx: number,
  cz: number,
  w: number,
  d: number,
  y: number,
  h: number,
  deep: number,
  seed: number,
  {core = true, each = 0.22, lap = true, paint = 'stone'}: Ring = {},
) => {
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const alongX = lap ? 0 : deep;
  const alongZ = lap ? deep : 0;
  return group(
    ...(core ? [chunk(w - 0.03, h, d - 0.03, MORTAR, cx, y, cz, {radius: 0})] : []),
    stoneCourse(x0 + alongX, z1 - deep / 2, x1 - alongX, z1 - deep / 2, y, h, deep, seed, {each, paint}),
    stoneCourse(x0 + alongX, z0 + deep / 2, x1 - alongX, z0 + deep / 2, y, h, deep, seed + 1, {each, paint}),
    stoneCourse(x1 - deep / 2, z0 + alongZ, x1 - deep / 2, z1 - alongZ, y, h, deep, seed + 2, {each, paint}),
    stoneCourse(x0 + deep / 2, z0 + alongZ, x0 + deep / 2, z1 - alongZ, y, h, deep, seed + 3, {each, paint}),
  );
};

// The stones of a round-headed opening w wide and h tall: jambs up to the springing and wedges round the head with
// a bigger keystone, built around x = 0 on y = 0 against a wall at z = 0 that faces +z
const archStones = (w: number, h: number, band: number, deep: number, seed: number, paint: Color) => {
  const radius = w / 2;
  const straight = h - radius;
  const parts: Object3D[] = [];
  const courses = Math.max(1, Math.round(straight / 0.13));
  const tall = straight / courses;
  [-1, 1].forEach((side) => {
    for (let index = 0; index < courses; index += 1) {
      parts.push(
        stone(band, tall - 0.006, deep, side * (radius + band / 2), index * tall, deep / 2, seed + index * 2 + side, {
          paint,
        }),
      );
    }
  });
  const wedges = 5;
  const middle = radius + band / 2;
  for (let index = 0; index < wedges; index += 1) {
    const angle = ((index + 0.5) / wedges) * Math.PI;
    const key = index === (wedges - 1) / 2;
    const out = deep + (key ? 0.02 : 0);
    const wedge = group(
      chunk((Math.PI * middle) / wedges - 0.008, band * (key ? 1.3 : 1), out, paint, 0, -band / 2, 0, {
        radius: 0.016,
        salt: seed + 20 + index,
      }),
    );
    wedge.position.set(Math.cos(angle) * middle, straight + Math.sin(angle) * middle, out / 2);
    wedge.rotation.z = angle - Math.PI / 2;
    parts.push(wedge);
  }
  return group(...parts);
};

// A heap of lumps round (x, y, z), `wide` across at its foot and `tall` high: coal, ore, rubble
const heap = (
  x: number,
  y: number,
  z: number,
  wide: number,
  tall: number,
  count: number,
  seed: number,
  paints: Color[],
) =>
  Array.from({length: count}, (_, index) => {
    // The first lumps ring the foot of the heap and the last sit on its crown
    const share = index / Math.max(1, count - 1);
    const reach = wide * (1 - share) * 0.9;
    const angle = index * 2.4 + jitter(seed, index) * 0.8;
    const size = wide * (0.42 + jitter(seed, index + 20) * 0.2);
    const lump = blob(
      size,
      size * 0.8,
      size,
      paints[index % paints.length],
      x + Math.cos(angle) * reach,
      y + share * tall + size * 0.35,
      z + Math.sin(angle) * reach,
      0,
    );
    lump.rotation.y = jitter(seed, index + 40) * 3;
    return lump;
  });

// A flat board cut to an outline of [along x, along z] points, lying on (x, y, z)
const board = (points: number[][], thick: number, material: Surface, x = 0, y = 0, z = 0) => {
  const mesh = plate(points, thick, material, x, y, z, 'z');
  mesh.rotation.x = -Math.PI / 2;
  return mesh;
};

// Half the outline of a bellows board from its nozzle at the origin, as [along, across]
const BELLOWS = [
  [0, 0.04],
  [0.12, 0.11],
  [0.26, 0.165],
  [0.38, 0.165],
  [0.45, 0.11],
  [0.47, 0.04],
];

const bellowsOutline = (scale = 1) => [
  ...BELLOWS.map(([along, across]) => [along * scale, across * scale]),
  ...BELLOWS.map(([along, across]) => [along * scale, -across * scale]).reverse(),
];

// A timber post on a stone pad, its foot on the ground at (x, z) and its top at `top`
const post = (x: number, z: number, top: number, seed: number, thick = 0.09) => [
  stone(thick + 0.07, 0.09, thick + 0.07, x, 0.02, z, seed),
  chunk(thick, top - 0.1, thick, 'timber', x, 0.1, z, {radius: 0.022}),
];

// The tones a wall or a crate of sawn planks is made of
const PLANKS: Color[] = ['plank', 'woodLight', 'plank', '#c9955b', 'woodLight'];

const pick = (paints: Color[], seed: number, index = 0) =>
  paints[Math.floor(hash(seed, index, 3) * paints.length) % paints.length];

interface Boarding {
  paints?: Color[];
  thick?: number;
  wide?: number;
}

// Upright planks along a wall from (x0, z0) to (x1, z1), standing on y, each in its own tone. `tall` gives a
// plank's height from how far along the wall its middle is.
const boarding = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  tall: (along: number) => number,
  seed: number,
  {paints = PLANKS, thick = 0.04, wide = 0.13}: Boarding = {},
) => {
  const total = Math.hypot(x1 - x0, z1 - z0);
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  const count = Math.max(1, Math.round(total / wide));
  const each = total / count;
  return Array.from({length: count}, (_, index) => {
    const share = (index + 0.5) / count;
    return chunk(
      alongX ? each - 0.008 : thick,
      tall(share * total),
      alongX ? thick : each - 0.008,
      {color: pick(paints, seed, index), mottle: 0.1, rise: 0.06},
      x0 + (x1 - x0) * share,
      y,
      z0 + (z1 - z0) * share,
      {radius: 0.008, salt: seed * 7 + index, seat: true},
    );
  });
};

// The planks of a barn wall, a touch browner than fresh-sawn boards
const WEATHERED: Color[] = ['woodLight', '#bf8950', '#c9955b', 'woodLight', '#b88249'];

// Parts built facing +z at z = 0, moved onto a round wall of the given radius about (cx, cz) and turned to face
// outward at `angle` from +z toward +x
const around = (cx: number, cz: number, radius: number, angle: number, y: number, ...children: Object3D[]) => {
  const pivot = group(...children);
  pivot.position.set(cx + Math.sin(angle) * radius, y, cz + Math.cos(angle) * radius);
  pivot.rotation.y = angle;
  return pivot;
};

interface Round {
  count?: number;
  paint?: Color;
  // How far round the ring the first stone starts, as a share of one stone, so that courses break joint
  shift?: number;
}

// One course of a round wall about (cx, cz): a dark core inside a ring of stones
const roundCourse = (
  cx: number,
  cz: number,
  radius: number,
  y: number,
  h: number,
  deep: number,
  seed: number,
  {count = 14, paint = 'stone', shift = 0}: Round = {},
) => {
  const wide = 2 * (radius - deep * 0.3) * Math.tan(Math.PI / count) - 0.006;
  const parts: Object3D[] = [cylinder(radius - 0.03, h, MORTAR, cx, y, cz, {segments: 16})];
  for (let index = 0; index < count; index += 1) {
    const angle = ((index + shift) / count) * Math.PI * 2;
    parts.push(
      stone(
        wide,
        h * (0.95 + hash(seed, index, 21) * 0.07),
        deep,
        cx + Math.sin(angle) * (radius - deep / 2),
        y,
        cz + Math.cos(angle) * (radius - deep / 2),
        seed * 7 + index,
        {paint, turn: angle},
      ),
    );
  }
  return group(...parts);
};

// A ladder leaning on a wall at z = 0 that faces +z: its head on the wall at `tall`, its feet `out` from it
const ladder = (tall: number, out: number, wide = 0.2, paint: Color = 'woodLight') => {
  const parts: Object3D[] = [-1, 1].map((side) =>
    beam(0.04, paint, [(side * wide) / 2, 0, out], [(side * wide) / 2, tall, 0], {radius: 0.012}),
  );
  const rungs = Math.round(Math.hypot(tall, out) / 0.15);
  for (let rung = 1; rung < rungs; rung += 1) {
    const share = rung / rungs;
    parts.push(chunk(wide, 0.03, 0.03, paint, 0, tall * share - 0.015, out * (1 - share), {radius: 0}));
  }
  return parts;
};

// A blast furnace: a tapering stack of stone blocks bound with iron on a square hearth block, a glowing mouth that
// runs iron into a casting bed, bellows blowing into the same face, and a tiled lean-to over the coal and the ingots
export const furnace: ModelBuilder = ({seed}) => {
  const cx = 0.8;
  const cz = 0.74;
  const block = 1.08;
  const x1 = cx + block / 2;
  const z0 = cz - block / 2;
  const z1 = cz + block / 2;
  const mouthX = cx + 0.24;
  const bellowsX = cx - 0.24;
  const parts: Object3D[] = [];

  // The yard: flagstones on dark earth, with grass coming up at the edges
  parts.push(chunk(1.86, 0.014, 1.86, EARTH, 1, 0, 1, {radius: 0}));
  parts.push(...paving(0.06, 0.06, 1.94, 1.94, seed, {hole: [cx - block / 2 + 0.06, z0 + 0.06, x1 - 0.06, z1 - 0.06]}));
  [
    [0.09, 1.9],
    [1.9, 0.1],
    [1.92, 1.9],
    [0.1, 0.1],
    [1.3, 1.93],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));

  // The hearth block: three courses of big stones
  const hearth = [0.19, 0.18, 0.17];
  let level = 0;
  hearth.forEach((tall, index) => {
    parts.push(
      ringCourse(cx, cz, block, block, level, tall, index === 2 ? 0.2 : 0.12, seed + index * 4, {
        each: 0.27,
        lap: index % 2 === 0,
      }),
    );
    level += tall;
  });

  // The stack: courses that step in as they rise and darken with soot toward the top, under a heavy lip
  const paints: Color[] = ['stone', 'stone', 'stoneGrey', 'stoneDark', SOOT, shade(SOOT, -0.06)];
  const widthAt = (index: number) => 0.9 - index * 0.056;
  const rise = 0.135;
  paints.forEach((paint, index) => {
    parts.push(
      ringCourse(cx, cz, widthAt(index), widthAt(index), level + index * rise, rise, 0.1, seed + 20 + index * 4, {
        each: 0.21,
        lap: index % 2 === 1,
        paint,
      }),
    );
  });
  const top = level + paints.length * rise;
  parts.push(
    ringCourse(cx, cz, 0.74, 0.74, top, 0.11, 0.15, seed + 50, {core: false, each: 0.25, paint: shade(SOOT, -0.12)}),
  );
  parts.push(chunk(0.46, 0.04, 0.46, {color: '#2b2320', drift: 0}, cx, top, cz, {radius: 0}));
  parts.push(chunk(0.36, 0.055, 0.36, 'ember', cx, top, cz, {radius: 0}));
  parts.push(chunk(0.22, 0.07, 0.22, 'fire', cx, top, cz, {radius: 0}));
  parts.push(
    animated(
      'puff',
      cx,
      top + 0.17,
      cz,
      blob(0.11, 0.075, 0.11, '#e3ddd2', 0, 0.04, 0, 1),
      blob(0.08, 0.06, 0.08, '#d6cfc3', 0.09, 0.09, -0.07, 1),
      blob(0.065, 0.05, 0.065, '#ece7de', -0.08, 0.08, 0.06, 1),
    ),
  );

  // Iron bands round the stack, clasped at the corners
  [1, 3].forEach((index) => {
    const wide = widthAt(index);
    const at = level + index * rise + 0.045;
    [-1, 1].forEach((side) => {
      parts.push(chunk(wide + 0.07, 0.06, 0.035, 'iron', cx, at, cz + side * (wide / 2 + 0.0175), {radius: 0.012}));
      parts.push(chunk(0.035, 0.06, wide, 'iron', cx + side * (wide / 2 + 0.0175), at, cz, {radius: 0.012}));
      [-1, 1].forEach((end) =>
        parts.push(
          chunk(
            0.08,
            0.09,
            0.08,
            'ironDark',
            cx + side * (wide / 2 + 0.012),
            at - 0.015,
            cz + end * (wide / 2 + 0.012),
            {
              radius: 0.014,
              seat: true,
            },
          ),
        ),
      );
    });
  });

  // The mouth in the sunny face: a firebrick arch round the glowing hearth, with flames licking out over the sill
  parts.push(
    facing(
      mouthX,
      0.03,
      z1,
      0,
      plate(archPoints(0.34, 0.42), 0.014, {color: 'ember', mottle: 0.1, rise: -0.3}, 0, 0, 0.004, 'z'),
      plate(archPoints(0.22, 0.25), 0.01, 'fire', 0, 0, 0.016, 'z'),
      archStones(0.34, 0.42, 0.09, 0.1, seed + 60, FIREBRICK),
    ),
  );
  parts.push(
    animated(
      'flicker',
      mouthX,
      0.07,
      z1 + 0.07,
      cone(0.07, 0.22, 'fire', 0, 0, 0, 6),
      cone(0.05, 0.14, 'fire', -0.085, 0, 0.01, 6),
      cone(0.05, 0.15, 'fire', 0.085, 0, 0.01, 6),
    ),
  );
  parts.push(stone(0.56, 0.05, 0.2, mouthX, 0.02, z1 + 0.1, seed + 70, {paint: 'stoneDark'}));

  // The runner and the casting bed: a sow and its pigs glowing in a box of sand
  const bedZ = 1.7;
  parts.push(chunk(0.17, 0.075, 0.24, 'stoneDark', mouthX, 0.02, z1 + 0.19, {radius: 0.02, seat: true}));
  parts.push(chunk(0.06, 0.012, 0.34, 'fire', mouthX, 0.09, z1 + 0.2, {radius: 0}));
  parts.push(chunk(0.46, 0.055, 0.4, SAND, mouthX, 0.02, bedZ, {radius: 0.012, seat: true}));
  [-1, 1].forEach((side) => {
    parts.push(chunk(0.05, 0.085, 0.46, 'timber', mouthX + side * 0.25, 0.02, bedZ, {radius: 0.016, seat: true}));
    parts.push(
      chunk(0.2, 0.085, 0.05, 'timber', mouthX + side * 0.15, 0.02, bedZ - 0.215, {radius: 0.016, seat: true}),
    );
  });
  parts.push(chunk(0.45, 0.085, 0.05, 'timber', mouthX, 0.02, bedZ + 0.215, {radius: 0.016, seat: true}));
  parts.push(chunk(0.055, 0.012, 0.36, 'fire', mouthX, 0.072, bedZ - 0.01, {radius: 0}));
  const pigs: Color[] = [HOT, HOT, 'ember'];
  [-0.1, 0.01, 0.12].forEach((offset, index) =>
    [-1, 1].forEach((side) =>
      parts.push(chunk(0.14, 0.012, 0.055, pigs[index], mouthX + side * 0.1, 0.072, bedZ + offset, {radius: 0})),
    ),
  );

  // The bellows on a stone bench, blowing through an iron nozzle. The upper board and its leather pleats rock on
  // the hinge at the nozzle.
  const hingeZ = z1 + 0.12;
  [0, 1].forEach((course) =>
    parts.push(
      ringCourse(
        bellowsX,
        hingeZ + 0.23,
        0.42,
        0.52,
        0.02 + course * 0.1,
        0.1,
        course ? 0.2 : 0.1,
        seed + 80 + course * 4,
        {
          each: 0.2,
          lap: course === 0,
          paint: 'stoneGrey',
        },
      ),
    ),
  );
  parts.push(
    facing(
      bellowsX,
      0.22,
      hingeZ,
      3,
      board(bellowsOutline(), 0.035, 'woodLight'),
      chunk(0.1, 0.13, 0.15, 'timber', 0, 0, 0, {radius: 0.02}),
      roller(0.034, 0.16, 'iron', -0.08, 0.07, 0, 'x', 6),
    ),
  );
  parts.push(roller(0.07, 0.04, 'ironDark', bellowsX, 0.29, z1 + 0.015, 'z', 8));
  const lung = group(
    board(bellowsOutline(), 0.035, 'woodLight'),
    chunk(0.045, 0.022, 0.3, 'timber', 0.3, 0.03, 0, {radius: 0.008}),
    chunk(0.2, 0.04, 0.05, 'timberDark', 0.5, 0.004, 0, {radius: 0.012}),
    chunk(0.05, 0.05, 0.2, 'timberDark', 0.6, 0, 0, {radius: 0.014}),
    ...[1, 2, 3, 4, 5].map((fold) => {
      const pleat = group(
        board(bellowsOutline(fold % 2 ? 0.86 : 0.93), 0.04, fold % 2 ? shade('leather', -0.06) : 'leather'),
      );
      pleat.rotation.z = -0.1 * fold;
      return pleat;
    }),
  );
  lung.rotation.z = 0.34;
  const rocker = animated('nod', bellowsX, 0.26, hingeZ, lung);
  rocker.rotation.y = -Math.PI / 2;
  parts.push(rocker);

  // The lean-to against the shaded face: clay tiles on rafters, a ledger on the stack and two posts
  const pitched = pitch(0.74, 0.42, 5);
  const ridgeX = cx + widthAt(3) / 2 + 0.02;
  const ridge = 0.99;
  const long = 0.86;
  const under = (out: number) => ridge - UNDER - dropAt(pitched, out);
  const postX = ridgeX + 0.64;
  const plateTop = under(0.64);
  parts.push(tiledRoof({length: long, profile: pitched, ridge: false, seed, sides: [1]}, ridgeX, ridge, cz, 'z'));
  parts.push(chunk(0.07, 0.09, long - 0.04, 'timber', ridgeX + 0.03, under(0.03) - 0.1, cz, {radius: 0.02}));
  parts.push(chunk(0.08, 0.08, long - 0.04, 'timber', postX, plateTop - 0.08, cz, {radius: 0.02}));
  [-1, 1].forEach((end) => {
    parts.push(
      facing(ridgeX, ridge, cz, 1, bargeBoards(pitched, 0.07, 0.055, 'timber', end * (long / 2 - 0.035), 0.075, [1])),
    );
    parts.push(...post(postX, cz + end * (long / 2 - 0.07), plateTop - 0.07, seed + 90 + end));
    parts.push(
      beam(
        0.05,
        'timber',
        [postX, plateTop - 0.28, cz + end * (long / 2 - 0.09)],
        [postX, plateTop - 0.09, cz + end * (long / 2 - 0.26)],
        {radius: 0.014},
      ),
    );
  });

  // Under it, a plank bin heaped with coal and a stack of cast ingots on sleepers
  const binX = x1 + 0.27;
  const binZ = cz - 0.2;
  [0, 1].forEach((row) => {
    parts.push(chunk(0.42, 0.1, 0.035, 'plank', binX, 0.03 + row * 0.108, binZ - 0.17, {radius: 0.01}));
    parts.push(chunk(0.035, 0.1, 0.34, 'plank', binX - 0.2, 0.03 + row * 0.108, binZ, {radius: 0.01}));
    if (row === 0) {
      parts.push(chunk(0.035, 0.1, 0.34, 'plank', binX + 0.2, 0.03, binZ, {radius: 0.01}));
      parts.push(chunk(0.42, 0.1, 0.035, 'plank', binX, 0.03, binZ + 0.17, {radius: 0.01}));
    }
  });
  [
    [-0.2, -0.17],
    [0.2, -0.17],
    [-0.2, 0.17],
    [0.2, 0.17],
  ].forEach(([dx, dz]) =>
    parts.push(chunk(0.05, dz < 0 ? 0.27 : 0.15, 0.05, 'timberDark', binX + dx, 0.03, binZ + dz, {radius: 0.012})),
  );
  parts.push(...heap(binX, 0.08, binZ, 0.17, 0.15, 12, seed + 7, ['coal', 'coal', 'coalLight']));
  parts.push(blob(0.06, 0.045, 0.06, 'coal', binX + 0.12, 0.05, binZ + 0.24, 0));
  const stackZ = cz + 0.25;
  const ingot: Wash = {color: 'iron', drift: 0.05, mottle: 0.08};
  [-0.1, 0.1].forEach((offset) =>
    parts.push(chunk(0.34, 0.04, 0.05, 'timberDark', binX, 0.03, stackZ + offset, {radius: 0.01, seat: true})),
  );
  [-0.1, 0, 0.1].forEach((offset) => {
    parts.push(chunk(0.075, 0.055, 0.28, ingot, binX + offset, 0.07, stackZ, {radius: 0.016, seat: true}));
    parts.push(chunk(0.28, 0.055, 0.075, ingot, binX, 0.127, stackZ + offset * 0.95, {radius: 0.016, seat: true}));
  });
  [-0.05, 0.05].forEach((offset) =>
    parts.push(chunk(0.075, 0.055, 0.28, ingot, binX + offset, 0.184, stackZ, {radius: 0.016, seat: true})),
  );

  // A quenching tub by the casting bed, tongs across it, and two pigs left to cool
  parts.push(cylinder(0.15, 0.17, 'wood', 1.68, 0.03, 1.66, {segments: 9, top: 1.08}));
  parts.push(cylinder(0.158, 0.03, 'ironDark', 1.68, 0.07, 1.66, {segments: 9}));
  parts.push(cylinder(0.164, 0.03, 'ironDark', 1.68, 0.15, 1.66, {segments: 9}));
  parts.push(cylinder(0.14, 0.012, 'water', 1.68, 0.192, 1.66, {segments: 9}));
  parts.push(beam(0.022, 'ironDark', [1.5, 0.215, 1.6], [1.86, 0.215, 1.74], {radius: 0}));
  parts.push(chunk(0.075, 0.055, 0.26, ingot, 1.46, 0.03, 1.48, {radius: 0.016, seat: true, turn: 0.5}));
  parts.push(chunk(0.075, 0.055, 0.26, ingot, 1.56, 0.03, 1.38, {radius: 0.016, seat: true, turn: 1.2}));

  // Round the back: a blind arch where the stack is cleaned out, a ladder to the top and a heap of ore
  parts.push(
    facing(
      cx,
      0.03,
      z0,
      2,
      plate(archPoints(0.26, 0.3), 0.014, {color: '#2f2622', drift: 0}, 0, 0, 0.004, 'z'),
      archStones(0.26, 0.3, 0.08, 0.07, seed + 100, 'stoneLight'),
    ),
  );
  const ladderX = cx - widthAt(4) / 2 - 0.03;
  parts.push(facing(ladderX, 0.03, cz - 0.1, 3, ...ladder(1.09, ladderX - 0.09)));
  parts.push(...heap(0.2, 0.03, 1.7, 0.11, 0.12, 8, seed + 11, ['ore', 'ore', 'oreDark']));
  return group(...parts);
};

// The workshop roof from ridge to eave on the side away from the yard: steep, like the house
const HALL = pitch(0.9, 1, 7, 0.22);

// The other side of the same roof: after five rows the slope breaks and runs on, flatter, over the open bay
const SWEEP = [
  [0.145, 0.12],
  [0.165, 0.085],
  [0.165, 0.085],
  [0.165, 0.085],
  [0.165, 0.085],
  [0.165, 0.085],
].reduce(
  (profile, [out, down]) => {
    const [lastOut, lastDown] = profile[profile.length - 1];
    return [...profile, [lastOut + out, lastDown + down]];
  },
  HALL.slice(0, 6),
);

// A log lying along z with its middle at (x, y, z), its sawn end toward +z
const log = (radius: number, long: number, x: number, y: number, z: number) => [
  roller(radius, long, 'wood', x, y, z, 'z', 7),
  roller(radius - 0.014, 0.012, 'woodCut', x, y, z + long / 2, 'z', 7),
];

// A trestle: a rail along z on four splayed legs, standing on the ground at (x, z)
const trestle = (x: number, z: number, tall: number, long: number) => [
  chunk(0.06, 0.05, long, 'timber', x, tall - 0.05, z, {radius: 0.014}),
  ...[-1, 1].flatMap((end) =>
    [-1, 1].map((side) =>
      beam(
        0.04,
        'timber',
        [x + side * 0.1, 0.012, z + end * (long / 2 - 0.02)],
        [x, tall - 0.03, z + end * (long / 2 - 0.07)],
        {radius: 0},
      ),
    ),
  ),
];

// A spoked cart wheel standing on y = 0 around x = 0, its axle along z
const cartWheel = (radius: number, seed: number, count = 8) => {
  const parts: Object3D[] = [];
  const middle = radius - 0.028;
  for (let index = 0; index < count; index += 1) {
    const angle = (index / count) * Math.PI * 2;
    const felloe = group(
      chunk(2 * radius * Math.tan(Math.PI / count), 0.056, 0.05, 'wood', 0, -0.028, 0, {
        radius: 0.012,
        salt: seed + index,
      }),
    );
    felloe.position.set(Math.cos(angle) * middle, radius + Math.sin(angle) * middle, 0);
    felloe.rotation.z = angle - Math.PI / 2;
    parts.push(felloe);
    parts.push(
      beam(
        0.03,
        'woodLight',
        [0, radius, 0],
        [Math.cos(angle) * (middle - 0.02), radius + Math.sin(angle) * (middle - 0.02), 0],
        {radius: 0},
      ),
    );
  }
  parts.push(roller(0.055, 0.085, 'timberDark', 0, radius, 0, 'z', 8));
  parts.push(roller(0.03, 0.11, 'ironDark', 0, radius, 0, 'z', 6));
  return group(...parts);
};

// A workshop: a tall half-timbered hall whose roof sweeps down on one side over an open bay with the workbench and
// the timber, under a forge chimney and a painted sign, with an anvil, a grindstone and trestles in the yard
export const workshop: ModelBuilder = ({seed}) => {
  const timber: Surface = 'timber';
  const cx = 1.06;
  const cz = 1.12;
  const w = 1.36;
  const d = 1.64;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const base = 0.18;
  const top = 1.1;
  const ridge = top + dropAt(HALL, w / 2) + UNDER;
  const length = d + 0.22;
  const under = (out: number) => ridge - UNDER - dropAt(HALL, out);
  const sweep = (out: number) => ridge - UNDER - dropAt(SWEEP, out);
  const bayX = x1 + 0.8;
  const front = z1 + 0.02;
  const back = z0 - 0.02;
  const parts: Object3D[] = [];

  // The lot: a kerbed lawn, flagstones under the bay and across the front, tufts and flowers
  parts.push(slab(2.8, 0.012, 2.8, 'lawn', 1.5, 0, 1.5));
  parts.push(kerb(seed, [['z', cx - 0.3, cx + 0.3]], 3));
  parts.push(...paving(x1 + 0.04, z0 + 0.04, 2.7, z1 + 0.04, seed + 11, {deep: 0.3, each: 0.42}));
  parts.push(...paving(cx - 0.4, z1 + 0.07, 2.82, 2.84, seed + 12, {each: 0.36}));
  parts.push(flags(cx, 2.84, cx, 2.99, 0.52, seed + 5));
  [
    [0.2, 2.76],
    [0.5, 2.1],
    [0.2, 1.7],
    [0.22, 0.2],
    [1.3, 0.17],
    [2.2, 0.2],
    [2.82, 0.4],
    [2.82, 1.5],
    [0.6, 2.8],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));
  [
    [0.2, 2.5],
    [0.34, 2.82],
    [2.8, 0.2],
  ].forEach(([x, z], index) => parts.push(flower(x, z, seed + index, 'petalWhite')));

  // Stone footing: piers under the corner posts and courses of blocks between them
  parts.push(footing(x0, z0, x1, z1, base, seed));
  parts.push(stoneCourse(x0 + 0.13, z1 - 0.005, cx - 0.38, z1 - 0.005, 0, base, 0.08, seed + 1));
  parts.push(stoneCourse(cx + 0.38, z1 - 0.005, x1 - 0.13, z1 - 0.005, 0, base, 0.08, seed + 2));
  parts.push(stoneCourse(x1 - 0.005, z0 + 0.13, x1 - 0.005, z1 - 0.13, 0, base, 0.08, seed + 3));
  parts.push(stoneCourse(x0 + 0.13, z0 + 0.005, x1 - 0.13, z0 + 0.005, 0, base, 0.08, seed + 4));
  parts.push(stoneCourse(x0 + 0.005, z0 + 0.13, x0 + 0.005, z1 - 0.13, 0, base, 0.08, seed + 6));

  // Plaster walls and gables, corner posts
  parts.push(slab(w, top - base, d, 'plaster', cx, base, cz));
  parts.push(plate(gablePoints(HALL, w / 2, ridge - top), d, 'plaster', cx, top, z0, 'z'));
  [
    [x0 + 0.03, z0 + 0.03],
    [x1 - 0.03, z0 + 0.03],
    [x0 + 0.03, z1 - 0.03],
    [x1 - 0.03, z1 - 0.03],
  ].forEach(([x, z]) => parts.push(chunk(0.12, top - 0.28, 0.12, timber, x, 0.29, z, {radius: 0.026})));

  // The long walls: two posts each, a rail in the bay, and on the far side crossed braces between two windows
  [x0 - 0.01, x1 + 0.01].forEach((x, wall) => {
    [-0.28, 0.28].forEach((offset) =>
      parts.push(chunk(0.09, top - base - 0.02, 0.1, timber, x, base, cz + offset, {radius: 0.022})),
    );
    if (wall) {
      parts.push(chunk(0.07, 0.075, d - 0.2, timber, x, 0.62, cz, {radius: 0.018}));
    } else {
      [-1, 1].forEach((lean) =>
        parts.push(
          beam(0.065, timber, [x, base + 0.06, cz - lean * 0.22], [x, top - 0.08, cz + lean * 0.22], {radius: 0.016}),
        ),
      );
      [-0.55, 0.55].forEach((offset, index) =>
        parts.push(facing(x0, 0.5, cz + offset, 3, windowUnit(0.2, 0.22, {seed: seed + index, shutters: 'blue'}))),
      );
    }
  });

  // Gable frames: a tie beam at each end. The front gable carries the sign under a collar, the back gable a king
  // post and two struts over a window.
  [front, back].forEach((z, index) => {
    parts.push(
      beam(0.125, timber, [x0 - 0.035, top - 0.07, z], [x1 + 0.035, top - 0.07, z], {depth: 0.11, radius: 0.026}),
    );
    if (index === 0) {
      const collar = top + 0.44;
      const reach = outAt(HALL, ridge - UNDER - collar - 0.06) - 0.01;
      parts.push(beam(0.075, timber, [cx - reach, collar, z], [cx + reach, collar, z], {depth: 0.06, radius: 0.018}));
      parts.push(chunk(0.08, under(0) - collar - 0.05, 0.06, timber, cx, collar, z, {radius: 0.018}));
      [-1, 1].forEach((lean) =>
        parts.push(
          beam(0.07, timber, [cx + lean * 0.5, top, z], [cx + lean * 0.33, collar, z], {depth: 0.06, radius: 0.018}),
        ),
      );
    } else {
      parts.push(chunk(0.1, under(0) - top - 0.02, 0.07, timber, cx, top - 0.02, z, {radius: 0.02}));
      [-1, 1].forEach((lean) =>
        parts.push(
          beam(0.075, timber, [cx + lean * 0.04, top + 0.06, z], [cx + lean * 0.36, under(0.36) - 0.035, z], {
            depth: 0.06,
            radius: 0.018,
          }),
        ),
      );
    }
  });
  parts.push(facing(cx, 0.5, z0, 2, windowUnit(0.22, 0.22, {seed: seed + 3, shutters: 'blue'})));

  // The sign: a painted board with a gilt hammer, hung from the collar on two iron hooks
  const signY = top + 0.14;
  parts.push(chunk(0.46, 0.24, 0.04, 'blue', cx, signY, front + 0.055, {radius: 0.012}));
  [0, 0.215].forEach((up) =>
    parts.push(chunk(0.49, 0.03, 0.055, 'brass', cx, signY - 0.003 + up, front + 0.055, {radius: 0.01})),
  );
  parts.push(beam(0.032, 'gold', [cx - 0.1, signY + 0.06, front + 0.08], [cx + 0.07, signY + 0.17, front + 0.08]));
  parts.push(beam(0.055, 'gold', [cx + 0.03, signY + 0.2, front + 0.08], [cx + 0.11, signY + 0.12, front + 0.08]));
  [-0.15, 0.15].forEach((offset) =>
    parts.push(chunk(0.03, 0.08, 0.03, 'ironDark', cx + offset, signY + 0.23, front + 0.055, {radius: 0})),
  );

  // The door between its posts, under a lintel, with knee braces up to the tie beam, steps and a small window
  [-1, 1].forEach((side) => {
    const x = cx + side * 0.33;
    parts.push(stone(0.17, 0.2, 0.16, x, 0, front, seed + 60 + side));
    parts.push(chunk(0.1, top - 0.32, 0.1, timber, x, 0.2, front, {radius: 0.024}));
    parts.push(
      beam(0.06, timber, [x + side * 0.05, top - 0.3, front + 0.02], [x + side * 0.17, top - 0.13, front + 0.02], {
        radius: 0.016,
      }),
    );
  });
  parts.push(chunk(0.58, 0.075, 0.09, timber, cx, 0.835, front, {radius: 0.02}));
  parts.push(chunk(0.8, 0.05, 0.3, 'stoneLight', cx, 0, z1 + 0.17, {radius: 0.018, seat: true}));
  parts.push(chunk(0.62, 0.1, 0.17, 'stone', cx, 0, z1 + 0.105, {radius: 0.02, seat: true}));
  parts.push(facing(cx, 0.1, z1, 0, doorUnit(0.5, 0.72, {paint: 'woodLight', straps: true})));
  parts.push(
    facing((x0 + 0.09 + cx - 0.38) / 2, 0.5, z1, 0, windowUnit(0.1, 0.18, {seed, shutters: null, stonework: true})),
  );

  // Roof, the boards under its ends and the forge chimney
  parts.push(tiledRoof({length, profile: HALL, seed, sides: [-1]}, cx, ridge, cz, 'z'));
  parts.push(tiledRoof({length, profile: SWEEP, ridge: false, seed: seed + 1, sides: [1]}, cx, ridge, cz, 'z'));
  [-1, 1].forEach((end) => {
    const at = end * (length / 2 - 0.02);
    parts.push(facing(cx, ridge, cz, 1, bargeBoards(HALL, 0.095, 0.06, timber, at, 0.078, [-1])));
    parts.push(facing(cx, ridge, cz, 1, bargeBoards(SWEEP, 0.095, 0.06, timber, at, 0.078, [1])));
  });
  parts.push(chimney(cx + 0.3, ridge - dropAt(HALL, 0.3) - 0.2, cz - 0.5, dropAt(HALL, 0.3) + 0.56, 0.3, seed + 9));

  // The bay: three posts under a plate, braced along it
  const plateTop = sweep(bayX - cx);
  parts.push(chunk(0.09, 0.09, d + 0.04, timber, bayX, plateTop - 0.09, cz, {radius: 0.022}));
  [z0 + 0.08, cz, z1 - 0.08].forEach((z, index) => {
    parts.push(...post(bayX, z, plateTop - 0.08, seed + 30 + index, 0.1));
    [-1, 1].forEach((side) => {
      if (index + side >= 0 && index + side <= 2) {
        parts.push(
          beam(0.055, timber, [bayX, plateTop - 0.3, z + side * 0.05], [bayX, plateTop - 0.1, z + side * 0.24], {
            radius: 0.014,
          }),
        );
      }
    });
  });

  // In the bay: the workbench at the open end with a vice, a mallet and a painted tool chest, and boards drying on
  // sleepers
  const benchX = x1 + 0.42;
  const benchZ = z1 - 0.23;
  parts.push(chunk(0.64, 0.055, 0.28, 'woodLight', benchX, 0.27, benchZ, {radius: 0.016}));
  [-1, 1].forEach((side) =>
    [-1, 1].forEach((end) =>
      parts.push(
        chunk(0.065, 0.25, 0.065, timber, benchX + side * 0.26, 0.03, benchZ + end * 0.09, {radius: 0.014, seat: true}),
      ),
    ),
  );
  parts.push(chunk(0.5, 0.03, 0.2, 'plank', benchX, 0.1, benchZ, {radius: 0}));
  parts.push(chunk(0.06, 0.09, 0.12, 'iron', benchX - 0.27, 0.3, benchZ + 0.06, {radius: 0.012, seat: true}));
  parts.push(roller(0.016, 0.16, 'ironDark', benchX - 0.27, 0.35, benchZ + 0.1, 'z', 5));
  parts.push(
    chunk(0.1, 0.06, 0.06, 'wood', benchX - 0.06, 0.325, benchZ + 0.03, {radius: 0.014, seat: true, turn: 0.5}),
  );
  parts.push(beam(0.024, 'woodCut', [benchX - 0.06, 0.355, benchZ + 0.03], [benchX + 0.07, 0.345, benchZ + 0.11]));
  parts.push(chunk(0.17, 0.09, 0.11, 'blue', benchX + 0.2, 0.325, benchZ - 0.03, {radius: 0.014, seat: true}));
  parts.push(chunk(0.06, 0.02, 0.03, 'brass', benchX + 0.2, 0.415, benchZ - 0.03, {radius: 0}));
  const stackX = bayX - 0.25;
  const stackZ = cz - 0.14;
  [-0.3, 0.3].forEach((offset) =>
    parts.push(chunk(0.4, 0.05, 0.06, 'timberDark', stackX, 0.03, stackZ + offset, {radius: 0.012, seat: true})),
  );
  [0, 1, 2, 3].forEach((layer) => {
    [-0.115, 0, 0.115].forEach((offset, index) => {
      if (layer < 3 || index < 2) {
        parts.push(
          chunk(
            0.105,
            0.036,
            0.84 + jitter(seed, layer * 3 + index) * 0.1,
            index % 2 ? 'woodCut' : 'plank',
            stackX + offset,
            0.08 + layer * 0.052,
            stackZ + (jitter(seed, layer * 5 + index) - 0.5) * 0.06,
            {radius: 0.008, seat: true},
          ),
        );
      }
    });
    if (layer < 3) {
      [-0.25, 0.25].forEach((offset) =>
        parts.push(chunk(0.36, 0.016, 0.03, 'timberDark', stackX, 0.116 + layer * 0.052, stackZ + offset, {radius: 0})),
      );
    }
  });
  parts.push(...log(0.085, 0.5, x1 + 0.3, 0.115, z0 + 0.42));
  parts.push(...log(0.075, 0.46, x1 + 0.47, 0.105, z0 + 0.4));
  parts.push(...log(0.07, 0.44, x1 + 0.38, 0.25, z0 + 0.41));

  // A cart wheel against the front wall
  const wheel = cartWheel(0.22, seed + 40);
  wheel.position.set(x1 - 0.2, 0.03, z1 + 0.15);
  wheel.rotation.x = -0.3;
  parts.push(wheel);

  // The anvil on its stump with a hammer laid across it, and the grindstone over its trough
  const anvilX = x1 + 0.3;
  const anvilZ = z1 + 0.42;
  parts.push(cylinder(0.13, 0.2, 'wood', anvilX, 0.03, anvilZ, {segments: 8, top: 0.9}));
  parts.push(cylinder(0.1, 0.012, 'woodCut', anvilX, 0.225, anvilZ, {segments: 8}));
  parts.push(chunk(0.15, 0.035, 0.11, 'ironDark', anvilX, 0.235, anvilZ, {radius: 0.01, seat: true}));
  parts.push(chunk(0.08, 0.05, 0.07, 'ironDark', anvilX, 0.27, anvilZ, {radius: 0, seat: true}));
  parts.push(chunk(0.24, 0.06, 0.1, 'ironDark', anvilX + 0.01, 0.32, anvilZ, {radius: 0.014}));
  parts.push(roller(0.028, 0.09, 'ironDark', anvilX + 0.17, 0.355, anvilZ, 'x', 6));
  parts.push(beam(0.024, 'woodCut', [anvilX - 0.1, 0.395, anvilZ + 0.09], [anvilX + 0.04, 0.395, anvilZ - 0.02]));
  parts.push(chunk(0.05, 0.05, 0.1, 'iron', anvilX + 0.05, 0.38, anvilZ - 0.03, {radius: 0.01, turn: 0.9}));
  const stoneX = x1 + 0.84;
  const stoneZ = z1 + 0.5;
  parts.push(chunk(0.2, 0.13, 0.46, timber, stoneX, 0.03, stoneZ, {radius: 0.02, seat: true}));
  parts.push(chunk(0.13, 0.012, 0.38, 'water', stoneX, 0.155, stoneZ, {radius: 0}));
  [-1, 1].forEach((side) =>
    parts.push(chunk(0.045, 0.28, 0.07, timber, stoneX + side * 0.09, 0.03, stoneZ, {radius: 0.012, seat: true})),
  );
  parts.push(roller(0.17, 0.075, 'stoneGrey', stoneX, 0.31, stoneZ, 'x', 12));
  parts.push(roller(0.03, 0.3, 'ironDark', stoneX, 0.31, stoneZ, 'x', 6));
  parts.push(chunk(0.03, 0.03, 0.1, 'ironDark', stoneX + 0.15, 0.295, stoneZ + 0.05, {radius: 0}));

  // Trestles on the lawn with a board laid across them, and offcuts in the grass
  const sawX = 0.62;
  const sawZ = 2.44;
  parts.push(...trestle(sawX - 0.2, sawZ, 0.24, 0.34));
  parts.push(...trestle(sawX + 0.2, sawZ, 0.24, 0.34));
  parts.push(chunk(0.72, 0.035, 0.14, 'woodCut', sawX + 0.04, 0.24, sawZ + 0.02, {radius: 0.01, seat: true}));
  parts.push(chunk(0.2, 0.03, 0.09, 'woodCut', sawX - 0.3, 0.012, sawZ + 0.28, {radius: 0.008, seat: true, turn: 0.5}));
  parts.push(chunk(0.14, 0.03, 0.08, 'plank', sawX + 0.1, 0.012, sawZ + 0.3, {radius: 0.008, seat: true, turn: -0.3}));

  // Firewood for the forge along the far wall
  [0.56, 0.86, 1.16, 0.72, 1.02].forEach((offset, index) =>
    parts.push(...log(0.068, 0.3, x0 - 0.15, index < 3 ? 0.08 : 0.2, z0 + offset)),
  );
  return group(...parts);
};

// The warehouse roof from ridge to eave, and the roof of the hoist bay that breaks through it
const BARN = pitch(0.83, 0.74, 6, 0.22);
const LUCAM = pitch(0.4, 0.34, 3, 0.1);

// One leaf of a plank door hung at the origin and reaching toward +x, on a wall at z = 0 that faces +z: painted
// planks under two iron strap hinges, a brace and a ring to pull it by
const doorLeaf = (wide: number, tall: number, paint: Color, seed: number) => {
  const planks = Math.max(2, Math.round(wide / 0.13));
  const each = wide / planks;
  const parts: Object3D[] = [];
  for (let index = 0; index < planks; index += 1) {
    parts.push(
      chunk(
        each - 0.006,
        tall,
        0.04,
        {color: paint, drift: 0.035, mottle: 0.07, rise: 0.1},
        each * (index + 0.5),
        0,
        0,
        {
          radius: 0.008,
          salt: seed * 5 + index,
          seat: true,
        },
      ),
    );
  }
  parts.push(
    beam(0.05, shade(paint, -0.08), [0.03, tall * 0.2, 0.026], [wide - 0.03, tall * 0.74, 0.026], {
      depth: 0.016,
      radius: 0,
    }),
  );
  [0.16, 0.8].forEach((at) => {
    parts.push(chunk(wide * 0.8, 0.04, 0.014, 'ironDark', wide * 0.4, tall * at, 0.026, {radius: 0}));
    parts.push(chunk(0.04, 0.07, 0.02, 'ironDark', 0.02, tall * at - 0.015, 0.026, {radius: 0}));
  });
  parts.push(blob(0.02, 0.02, 0.014, 'ironDark', wide - 0.07, tall * 0.5, 0.03, 0));
  return group(...parts);
};

// A warehouse: a long barn of upright planks in a timber frame on a stone footing, under a clay roof. Wagon doors
// open in the sunny wall below a hoist bay with its beam, rope and load, and the goods wait in the paved yard.
// Warehouses differ in which side of the doors the crates and the barrels stand.
export const warehouse: ModelBuilder = ({seed}) => {
  const timber: Surface = 'timber';
  const side = jitter(seed, 3) > 0.5 ? 1 : -1;
  const cx = 1.42;
  const cz = 1.0;
  const w = 2.2;
  const d = 1.3;
  const x0 = cx - w / 2;
  const x1 = cx + w / 2;
  const z0 = cz - d / 2;
  const z1 = cz + d / 2;
  const base = 0.22;
  const top = 1.3;
  const ridge = top + dropAt(BARN, d / 2) + UNDER;
  const length = w + 0.24;
  const under = (out: number) => ridge - UNDER - dropAt(BARN, out);
  const core: Wash = {color: shade('wood', -0.1), drift: 0};
  const parts: Object3D[] = [];

  // The yard: flagstones on dark earth, with grass at the corners
  parts.push(chunk(2.86, 0.014, 2.86, EARTH, 1.5, 0, 1.5, {radius: 0}));
  parts.push(
    ...paving(0.06, 0.06, 2.94, 2.94, seed, {
      deep: 0.32,
      each: 0.44,
      hole: [x0 + 0.06, z0 + 0.06, x1 - 0.06, z1 - 0.06],
    }),
  );
  [
    [0.1, 2.9],
    [2.9, 0.1],
    [2.92, 2.9],
    [0.1, 0.1],
    [1.3, 2.93],
    [0.08, 1.4],
    [2.1, 0.08],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));

  // Stone footing: piers under the corner posts and courses of blocks between them
  parts.push(footing(x0, z0, x1, z1, base, seed));
  parts.push(stoneCourse(x0 + 0.13, z1 - 0.005, cx - 0.5, z1 - 0.005, 0, base, 0.08, seed + 1));
  parts.push(stoneCourse(cx + 0.5, z1 - 0.005, x1 - 0.13, z1 - 0.005, 0, base, 0.08, seed + 2));
  parts.push(stoneCourse(x1 - 0.005, z0 + 0.13, x1 - 0.005, z1 - 0.13, 0, base, 0.08, seed + 3));
  parts.push(stoneCourse(x0 + 0.13, z0 + 0.005, x1 - 0.13, z0 + 0.005, 0, base, 0.08, seed + 4));
  parts.push(stoneCourse(x0 + 0.005, z0 + 0.13, x0 + 0.005, z1 - 0.13, 0, base, 0.08, seed + 5));

  // Walls of upright planks over a dark core, running up into the gables at each end
  parts.push(chunk(w - 0.04, top - base, d - 0.04, core, cx, base, cz, {radius: 0}));
  parts.push(plate(gablePoints(BARN, d / 2 - 0.02, ridge - top), w - 0.04, core, x0 + 0.02, top, cz, 'x'));
  const wall = () => top - base;
  const gable = (along: number) => under(Math.abs(along - (d - 0.16) / 2) + 0.07) - base;
  parts.push(...boarding(x0 + 0.08, z1, cx - 0.4, z1, base, wall, seed + 11, {paints: WEATHERED}));
  parts.push(...boarding(cx + 0.4, z1, x1 - 0.08, z1, base, wall, seed + 12, {paints: WEATHERED}));
  parts.push(...boarding(x0 + 0.08, z0, x1 - 0.08, z0, base, wall, seed + 13, {paints: WEATHERED}));
  parts.push(...boarding(x1, z0 + 0.08, x1, z1 - 0.08, base, gable, seed + 14, {paints: WEATHERED}));
  parts.push(...boarding(x0, z0 + 0.08, x0, z1 - 0.08, base, gable, seed + 15, {paints: WEATHERED}));

  // The frame: corner posts, a sill and a rail round the walls, posts and braces along them
  [
    [x0 + 0.03, z0 + 0.03],
    [x1 - 0.03, z0 + 0.03],
    [x0 + 0.03, z1 - 0.03],
    [x1 - 0.03, z1 - 0.03],
  ].forEach(([x, z]) => parts.push(chunk(0.13, top - 0.28, 0.13, timber, x, 0.29, z, {radius: 0.026})));
  [z1 + 0.012, z0 - 0.012].forEach((z, index) => {
    const spans = index
      ? [[x0 + 0.1, x1 - 0.1]]
      : [
          [x0 + 0.1, cx - 0.52],
          [cx + 0.52, x1 - 0.1],
        ];
    spans.forEach(([from, to]) => {
      parts.push(beam(0.075, timber, [from, 0.76, z], [to, 0.76, z], {depth: 0.06, radius: 0.018}));
      parts.push(beam(0.08, timber, [from, base + 0.04, z], [to, base + 0.04, z], {depth: 0.07, radius: 0.018}));
    });
    [-0.78, 0.78].forEach((offset) => {
      parts.push(chunk(0.09, top - base - 0.02, 0.07, timber, cx + offset, base, z, {radius: 0.02}));
      const lean = Math.sign(offset);
      parts.push(
        beam(0.065, timber, [cx + offset + lean * 0.05, 0.82, z], [cx + offset + lean * 0.3, top - 0.06, z], {
          depth: 0.05,
          radius: 0.016,
        }),
      );
    });
  });

  // Gable frames: at each end a tie beam, a rail and a sill, braces below, and above the tie a pair of loft hatches
  // between two struts under a collar and a king post
  [x1 + 0.012, x0 - 0.012].forEach((x, index) => {
    parts.push(
      beam(0.125, timber, [x, top - 0.07, z0 - 0.035], [x, top - 0.07, z1 + 0.035], {depth: 0.1, radius: 0.026}),
    );
    parts.push(beam(0.075, timber, [x, 0.76, z0 + 0.1], [x, 0.76, z1 - 0.1], {depth: 0.06, radius: 0.018}));
    parts.push(
      beam(0.08, timber, [x, base + 0.04, z0 + 0.1], [x, base + 0.04, z1 - 0.1], {depth: 0.07, radius: 0.018}),
    );
    parts.push(chunk(0.07, under(0) - top - 0.44, 0.1, timber, x, top + 0.4, cz, {radius: 0.02}));
    parts.push(
      beam(0.07, timber, [x, top + 0.42, cz - 0.22], [x, top + 0.42, cz + 0.22], {depth: 0.06, radius: 0.018}),
    );
    [-1, 1].forEach((lean) => {
      parts.push(
        beam(0.075, timber, [x, top + 0.04, cz + lean * 0.22], [x, top + 0.4, cz + lean * 0.22], {
          depth: 0.06,
          radius: 0.018,
        }),
      );
      parts.push(
        beam(0.065, timber, [x, base + 0.1, cz + lean * 0.5], [x, 0.72, cz + lean * 0.2], {depth: 0.05, radius: 0.016}),
      );
    });
    [-1, 1].forEach((end) => {
      const leaf = doorLeaf(0.15, 0.3, 'teal', seed + 8 + index + end);
      leaf.position.set(end * 0.15, 0.03, 0.028);
      leaf.scale.x = -end;
      parts.push(facing(x, top + 0.05, cz, index ? 3 : 1, leaf));
    });
  });

  // Roof and the boards under its ends
  parts.push(tiledRoof({length, profile: BARN, seed}, cx, ridge, cz, 'x'));
  [-1, 1].forEach((end) =>
    parts.push(facing(cx, ridge, cz, 0, bargeBoards(BARN, 0.095, 0.06, timber, end * (length / 2 - 0.02), 0.078))),
  );

  // The wagon doors between their posts: one leaf shut, the other swung open on the dark inside and the sacks there
  const doorTop = 0.94;
  [-1, 1].forEach((end) => parts.push(...post(cx + end * 0.46, z1 + 0.02, doorTop + 0.02, seed + 20 + end, 0.11)));
  parts.push(chunk(0.82, doorTop - 0.03, 0.012, {color: '#2b2420', drift: 0}, cx, 0.03, z1 + 0.004, {radius: 0}));
  parts.push(chunk(1.0, 0.045, 0.24, 'stoneLight', cx, 0, z1 + 0.1, {radius: 0.016, seat: true}));
  const shut = doorLeaf(0.4, doorTop - 0.08, 'teal', seed + 1);
  shut.position.set(cx - 0.4, 0.05, z1 + 0.03);
  const open = doorLeaf(0.4, doorTop - 0.08, 'teal', seed + 2);
  open.position.set(cx + 0.4, 0.05, z1 + 0.04);
  open.scale.x = -1;
  open.rotation.y = 1.25;
  parts.push(shut, open);
  parts.push(...sack(cx + 0.12, 0.045, z1 + 0.09, {size: 1.15}));
  parts.push(...sack(cx + 0.29, 0.045, z1 + 0.06, {cloth: '#dcc594', size: 1.05, tie: 'red'}));
  parts.push(crate(0.2, cx + 0.22, 0.045, z1 - 0.06, 0.1, seed + 3));

  // The hoist bay: jettied out over the doors on a beam and two braces, with a loft hatch under its own tiled gable
  const bayFront = z1 + 0.22;
  const bayFloor = doorTop + 0.09;
  const bayEave = bayFloor + 0.48;
  const bayRidge = bayEave + dropAt(LUCAM, 0.31) + UNDER;
  const bayLong = 0.86;
  const bayZ = bayFront + 0.08 - bayLong / 2;
  parts.push(chunk(0.62, bayEave - bayFloor, 0.72, 'woodLight', cx, bayFloor, bayFront - 0.37, {radius: 0}));
  parts.push(plate(gablePoints(LUCAM, 0.31, bayRidge - bayEave), 0.72, 'woodLight', cx, bayEave, bayFront - 0.73, 'z'));
  parts.push(chunk(0.76, 0.1, 0.1, timber, cx, doorTop, bayFront - 0.02, {radius: 0.024}));
  parts.push(chunk(0.7, 0.075, 0.08, timber, cx, bayEave - 0.06, bayFront, {radius: 0.02}));
  [-1, 1].forEach((end) => {
    const x = cx + end * 0.3;
    parts.push(chunk(0.085, bayEave - bayFloor, 0.085, timber, x, bayFloor, bayFront - 0.01, {radius: 0.02}));
    parts.push(beam(0.085, timber, [x, doorTop + 0.045, z1], [x, doorTop + 0.045, bayFront], {radius: 0.02}));
    parts.push(
      beam(0.07, timber, [cx + end * 0.46, 0.6, z1 + 0.06], [cx + end * 0.34, doorTop + 0.02, bayFront - 0.04], {
        radius: 0.018,
      }),
    );
    const hatch = doorLeaf(0.2, 0.34, 'teal', seed + 4 + end);
    hatch.position.set(cx + end * 0.2, bayFloor + 0.03, bayFront + 0.01);
    hatch.scale.x = -end;
    parts.push(hatch);
  });
  parts.push(tiledRoof({length: bayLong, profile: LUCAM, seed: seed + 3, width: 0.15}, cx, bayRidge, bayZ, 'z'));
  parts.push(facing(cx, bayRidge, bayZ, 1, bargeBoards(LUCAM, 0.07, 0.05, timber, -(bayLong / 2 - 0.02), 0.07)));

  // The hoist: a braced beam out of the gable, a pulley, and a crate on the rope
  const hoist = bayEave + 0.1;
  const reach = bayFront + 0.38;
  parts.push(beam(0.085, timber, [cx, hoist, bayFront - 0.1], [cx, hoist, reach + 0.08], {radius: 0.02}));
  parts.push(
    beam(0.055, timber, [cx, hoist - 0.2, bayFront + 0.03], [cx, hoist - 0.03, bayFront + 0.24], {radius: 0.014}),
  );
  parts.push(roller(0.055, 0.04, 'ironDark', cx, hoist - 0.085, reach, 'x', 8));
  const load = bayFloor - 0.08;
  parts.push(chunk(0.024, hoist - 0.1 - load - 0.28, 0.024, 'rope', cx, load + 0.28, reach, {radius: 0}));
  [-1, 1].forEach((end) =>
    parts.push(beam(0.02, 'rope', [cx + end * 0.1, load + 0.2, reach], [cx, load + 0.3, reach], {radius: 0})),
  );
  parts.push(crate(0.21, cx, load, reach, 0.2, seed + 6));

  // Goods along the front wall: a stack of crates on one side of the doors, barrels and sacks on the other
  const cratesX = cx - side * 0.92;
  parts.push(crate(0.28, cratesX - side * 0.15, 0.03, z1 + 0.2, 0.06, seed + 30));
  parts.push(crate(0.25, cratesX + side * 0.16, 0.03, z1 + 0.19, -0.08, seed + 31));
  parts.push(crate(0.22, cratesX - side * 0.04, 0.31, z1 + 0.19, 0.3 + jitter(seed, 7) * 0.4, seed + 32));
  parts.push(crate(0.2, cratesX - side * 0.22, 0.03, z1 + 0.52, 0.5, seed + 33));
  const barrelsX = cx + side * 0.9;
  parts.push(...barrel(barrelsX - 0.13, 0.03, z1 + 0.16, {size: 1.15}));
  parts.push(...barrel(barrelsX + 0.12, 0.03, z1 + 0.17, {size: 1.05, staves: 'timber'}));
  parts.push(...barrel(barrelsX, 0.03, z1 + 0.4, {lid: 'woodCut', size: 1.1, staves: 'woodLight'}));
  [
    [0.3, 0.3],
    [0.5, 0.42],
    [0.36, 0.56],
  ].forEach(([dx, dz], index) =>
    parts.push(
      ...sack(barrelsX + side * dx, 0.03, z1 + dz, {
        cloth: index === 2 ? '#dcc594' : 'canvas',
        size: 1.15 + jitter(seed, index) * 0.2,
        tie: index === 1 ? 'red' : 'rope',
      }),
    ),
  );

  // A hand cart in the yard with a crate and a sack aboard
  const cartX = cx - side * 0.62;
  const cartZ = 2.42;
  [-1, 1].forEach((end) => {
    const wheel = cartWheel(0.16, seed + 50 + end, 6);
    wheel.position.set(cartX + end * 0.25, 0.03, cartZ);
    wheel.rotation.y = Math.PI / 2;
    parts.push(wheel);
    parts.push(
      beam(0.04, 'woodLight', [cartX + end * 0.17, 0.25, cartZ - 0.3], [cartX + end * 0.17, 0.2, cartZ + 0.56], {
        radius: 0.012,
      }),
    );
    parts.push(chunk(0.03, 0.09, 0.56, 'wood', cartX + end * 0.2, 0.27, cartZ, {radius: 0}));
  });
  [-0.13, 0, 0.13].forEach((offset, index) =>
    parts.push(
      chunk(0.125, 0.035, 0.58, pick(PLANKS, seed + 60, index), cartX + offset, 0.235, cartZ, {
        radius: 0.008,
        seat: true,
      }),
    ),
  );
  parts.push(roller(0.03, 0.56, 'ironDark', cartX, 0.19, cartZ, 'x', 6));
  parts.push(chunk(0.05, 0.2, 0.05, 'wood', cartX, 0.03, cartZ + 0.3, {radius: 0}));
  parts.push(crate(0.22, cartX - 0.04, 0.27, cartZ - 0.12, 0.15, seed + 61));
  parts.push(...sack(cartX + 0.06, 0.27, cartZ + 0.14, {size: 1.05}));

  // Round the ends and the back: a barrel and a crate under the shaded gable, sacks at the other end, and a barrel
  // below two louvred vents in the back wall
  parts.push(...barrel(x1 + 0.2, 0.03, cz + 0.3, {size: 1.1}));
  parts.push(crate(0.24, x1 + 0.2, 0.03, cz - 0.02, 0.1, seed + 70));
  parts.push(...sack(x0 - 0.16, 0.03, cz + 0.18, {size: 1.25}));
  parts.push(...sack(x0 - 0.17, 0.03, cz - 0.04, {cloth: '#dcc594', size: 1.1, tie: 'red'}));
  parts.push(...barrel(cx - 0.5, 0.03, z0 - 0.16));
  [-0.4, 0.4].forEach((offset) => {
    const x = cx + offset;
    parts.push(chunk(0.22, 0.17, 0.02, {color: '#2b2420', drift: 0}, x, 0.92, z0 - 0.022, {radius: 0}));
    [0, 1, 2].forEach((slat) =>
      parts.push(chunk(0.22, 0.025, 0.035, timber, x, 0.94 + slat * 0.055, z0 - 0.03, {radius: 0})),
    );
    parts.push(chunk(0.28, 0.04, 0.06, timber, x, 0.88, z0 - 0.03, {radius: 0.012}));
  });
  return group(...parts);
};

// A silo: three round granaries of differing height. The tall one is plaster in a timber frame on a stone base,
// the next is stone, the smallest is a staved bin on staddle stones under thatch; grain runs down a chute onto a
// loading platform, and sacks stand about a kerbed lawn. Silos differ in where the sacks stand and how full they are.
export const silo: ModelBuilder = ({seed}) => {
  const timber: Surface = 'timber';
  const parts: Object3D[] = [];

  // The lot: a kerbed lawn with a flagged path to the tall tower's door, tufts and flowers
  parts.push(slab(2.8, 0.012, 2.8, 'lawn', 1.5, 0, 1.5));
  parts.push(kerb(seed, [['z', 1.17, 1.57]], 3));
  parts.push(flags(1.37, 1.58, 1.37, 2.99, 0.36, seed + 5));
  [
    [0.2, 1.5],
    [0.24, 0.3],
    [1.7, 0.16],
    [2.8, 0.3],
    [2.82, 1.3],
    [1.0, 2.8],
    [1.7, 2.82],
    [0.9, 1.75],
    [2.84, 2.8],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));
  [
    [0.22, 1.72],
    [1.05, 2.6],
    [2.8, 0.52],
    [0.3, 0.2],
  ].forEach(([x, z], index) => parts.push(flower(x, z, seed + index, index % 2 ? 'petalRed' : 'petalYellow')));

  // The tall tower: three courses of stone, then a plaster drum that narrows a little as it rises, hooped and
  // posted in timber
  const ax = 1.05;
  const az = 0.92;
  const foot = 0.54;
  const wallTop = 1.66;
  const girth = (y: number) => 0.5 - 0.03 * ((y - foot) / (wallTop - foot));
  [0, 1, 2].forEach((course) =>
    parts.push(
      roundCourse(ax, az, 0.56, course * 0.18, 0.18, 0.13, seed + course * 3, {count: 15, shift: course % 2 ? 0.5 : 0}),
    ),
  );
  parts.push(cylinder(0.5, wallTop - foot, 'plaster', ax, foot, az, {segments: 18, top: 0.94}));
  const hoops = [foot, 1.08, wallTop - 0.08];
  hoops.forEach((y) => parts.push(cylinder(girth(y) + 0.03, 0.08, timber, ax, y, az, {segments: 18})));
  [0, 1].forEach((tier) => {
    const from = hoops[tier] + 0.08;
    const to = hoops[tier + 1];
    for (let index = 0; index < 8; index += 1) {
      const angle = ((index + tier * 0.5) / 8) * Math.PI * 2;
      const reach = girth((from + to) / 2) + 0.004;
      parts.push(
        chunk(0.075, to - from, 0.05, timber, ax + Math.sin(angle) * reach, from, az + Math.cos(angle) * reach, {
          radius: 0.016,
          seat: true,
          turn: angle,
        }),
      );
    }
  });
  parts.push(tiledCone(0.66, 0.8, ax, wallTop - 0.01, az, {finial: 'brass', rows: 6, seed}));

  // Its door in the stone base, and a ladder up to the loading hatch
  parts.push(
    around(
      ax,
      az,
      0.565,
      0.5,
      0,
      chunk(0.4, 0.05, 0.16, 'stoneLight', 0, 0, 0.06, {radius: 0.016, seat: true}),
      facing(0, 0.05, 0, 0, doorUnit(0.25, 0.46, {paint: 'red', straps: true})),
    ),
  );
  const hatch = doorLeaf(0.2, 0.28, 'red', seed + 1);
  hatch.position.set(-0.1, 0, 0.012);
  parts.push(
    around(
      ax,
      az,
      girth(1.3),
      0,
      1.2,
      hatch,
      chunk(0.3, 0.05, 0.07, timber, 0, -0.05, 0.02, {radius: 0.014}),
      chunk(0.3, 0.05, 0.06, timber, 0, 0.285, 0.015, {radius: 0.014}),
    ),
  );
  parts.push(around(ax, az, girth(1.15) + 0.03, 0, 0.02, ...ladder(1.13, 0.42)));

  // The stone tower: seven courses under a timber ring and a tiled cone
  const bx = 2.22;
  const bz = 0.86;
  const rise = 0.165;
  for (let course = 0; course < 7; course += 1) {
    parts.push(
      roundCourse(bx, bz, 0.4, course * rise, rise, 0.11, seed + 20 + course * 3, {
        count: 12,
        paint: 'stoneGrey',
        shift: course % 2 ? 0.5 : 0,
      }),
    );
  }
  parts.push(cylinder(0.42, 0.07, timber, bx, rise * 7, bz, {segments: 16}));
  parts.push(tiledCone(0.54, 0.64, bx, rise * 7 + 0.06, bz, {finial: 'brass', rows: 5, seed: seed + 1}));

  // Its hatch and the chute that runs the grain down onto the platform
  const chuteTop: [number, number, number] = [0, 0.62, 0.02];
  const chuteEnd: [number, number, number] = [0, 0.4, 0.62];
  parts.push(
    around(
      bx,
      bz,
      0.4,
      0.12,
      0,
      chunk(0.18, 0.2, 0.014, {color: '#2b2420', drift: 0}, 0, 0.6, 0.004, {radius: 0}),
      chunk(0.28, 0.06, 0.06, timber, 0, 0.8, 0.02, {radius: 0.014}),
      beam(0.03, 'woodLight', chuteTop, chuteEnd, {depth: 0.16, radius: 0.008}),
      beam(0.02, 'wheat', [0, 0.64, 0.02], [0, 0.42, 0.62], {depth: 0.1, radius: 0}),
      ...[-1, 1].map((edge) =>
        beam(0.07, timber, [edge * 0.085, 0.64, 0.02], [edge * 0.085, 0.42, 0.62], {depth: 0.03, radius: 0.008}),
      ),
      ...[-1, 1].map((edge) => chunk(0.045, 0.2, 0.045, timber, edge * 0.1, 0.2, 0.52, {radius: 0})),
    ),
  );

  // The loading platform: boards on a low frame, a step up to it, and the grain heaped where the chute drops it
  const px = 2.2;
  const pz = 1.76;
  const deck = 0.2;
  [-1, 1].forEach((side) => {
    parts.push(chunk(0.88, 0.07, 0.08, timber, px, deck - 0.105, pz + side * 0.27, {radius: 0.018}));
    [-1, 1].forEach((end) =>
      parts.push(
        chunk(0.09, deck - 0.03, 0.09, timber, px + end * 0.38, 0.012, pz + side * 0.27, {radius: 0.018, seat: true}),
      ),
    );
  });
  for (let index = 0; index < 6; index += 1) {
    parts.push(
      chunk(0.138, 0.036, 0.68, pick(PLANKS, seed + 30, index), px - 0.365 + index * 0.146, deck - 0.036, pz, {
        radius: 0.008,
        salt: seed + index,
        seat: true,
      }),
    );
  }
  parts.push(chunk(0.34, 0.09, 0.15, 'woodLight', px - 0.18, 0.012, pz + 0.42, {radius: 0.014, seat: true}));
  const heapX = bx + Math.sin(0.12) * 1.02;
  const heapZ = bz + Math.cos(0.12) * 1.02 + 0.06;
  parts.push(cone(0.25, 0.2, 'wheat', heapX, deck, heapZ, 10));
  parts.push(blob(0.31, 0.035, 0.27, 'wheatLight', heapX, deck, heapZ, 1));
  parts.push(blob(0.2, 0.07, 0.15, 'wheat', heapX + 0.2, 0.02, heapZ + 0.36, 1));
  parts.push(blob(0.1, 0.04, 0.09, 'wheatLight', heapX + 0.32, 0.02, heapZ + 0.25, 0));
  parts.push(
    beam(0.028, 'woodCut', [heapX - 0.1, deck + 0.08, heapZ + 0.12], [heapX - 0.26, deck + 0.42, heapZ + 0.24]),
  );
  parts.push(chunk(0.1, 0.03, 0.12, 'woodCut', heapX - 0.08, deck + 0.05, heapZ + 0.1, {radius: 0.008, turn: 0.9}));

  // The little granary: a staved bin on staddle stones, hooped with iron under a cone of thatch
  const gx = 0.56;
  const gz = 2.3;
  for (let index = 0; index < 5; index += 1) {
    const angle = (index / 5) * Math.PI * 2 + 0.3;
    const x = gx + Math.sin(angle) * 0.23;
    const z = gz + Math.cos(angle) * 0.23;
    parts.push(cylinder(0.055, 0.15, 'stone', x, 0.012, z, {segments: 6, top: 0.65}));
    parts.push(cylinder(0.09, 0.045, 'stoneLight', x, 0.16, z, {segments: 8}));
  }
  parts.push(cylinder(0.34, 0.06, timber, gx, 0.205, gz, {segments: 14}));
  parts.push(cylinder(0.27, 0.56, {color: shade('wood', -0.1), drift: 0}, gx, 0.265, gz, {segments: 14}));
  for (let index = 0; index < 14; index += 1) {
    const angle = (index / 14) * Math.PI * 2;
    parts.push(
      chunk(
        0.128,
        0.56,
        0.04,
        pick(PLANKS, seed + 40, index),
        gx + Math.sin(angle) * 0.285,
        0.265,
        gz + Math.cos(angle) * 0.285,
        {
          radius: 0.008,
          salt: seed + index,
          seat: true,
          turn: angle,
        },
      ),
    );
  }
  [0.36, 0.7].forEach((y) => parts.push(cylinder(0.318, 0.04, 'ironDark', gx, y, gz, {segments: 14})));
  parts.push(
    tiledCone(0.44, 0.5, gx, 0.82, gz, {
      finial: 'thatchDark',
      paint: 'thatch',
      rows: 4,
      seed: seed + 2,
      under: shade('thatchDark', -0.2),
      width: 0.14,
    }),
  );
  const flap = doorLeaf(0.16, 0.26, 'red', seed + 2);
  flap.position.set(-0.08, 0, 0.012);
  parts.push(around(gx, gz, 0.31, 0.9, 0.34, flap));
  parts.push(around(gx, gz, 0.33, 0.9, 0.02, ...ladder(0.3, 0.14, 0.16)));

  // Sacks of grain on the platform, by the path and in the corner of the yard
  parts.push(...sack(px - 0.3, deck, pz - 0.12, {size: 1.2}));
  parts.push(...sack(px - 0.26, deck, pz + 0.12, {cloth: '#dcc594', size: 1.1, tie: 'red'}));
  [
    [2.56, 2.5],
    [2.74, 2.36],
    [2.66, 2.68],
    [1.72, 2.36],
    [1.9, 2.5],
    [1.66, 1.5],
  ].forEach(([x, z], index) =>
    parts.push(
      ...sack(x + (jitter(seed, index + 10) - 0.5) * 0.08, 0.012, z + (jitter(seed, index + 20) - 0.5) * 0.08, {
        cloth: index % 2 ? '#dcc594' : 'canvas',
        size: 1.1 + jitter(seed, index) * 0.25,
        tie: index % 3 === 1 ? 'red' : 'rope',
      }),
    ),
  );
  return group(...parts);
};
