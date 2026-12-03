import {LinkSide, wallShape} from '../links';

import {beam, blob, box, cylinder, dye, group, jitter, ModelBuilder, Paint, pennant, roller, roof} from './kit';

type Point = [number, number, number];
// Where a sack stands (x, z) and how tall it is
type Sack = [number, number, number];

// A hessian sack of earth standing on end, tied off at the top
const sack = ([x, z, h]: Sack) => [
  cylinder(0.075, h, 'rope', x, 0.03, z, {segments: 7, top: 0.72}),
  blob(0.04, 0.035, 0.04, 'rope', x, 0.04 + h, z),
];

// A field barricade: rough planks of mixed lengths along the +x and +z edges, braced by a rail, crossed pairs of
// sharpened stakes bristling out in front, sacks of earth heaped at the corner and the open ends, and the country's
// pennant behind it
export const barricade: ModelBuilder = ({color, seed}) => {
  const line = 1.5;
  const planks = [0.46, 0.68, 0.9, 1.12, 1.34].flatMap((position, index) => {
    const tall = 0.33 + jitter(seed, index) * 0.09;
    const across = 0.34 + jitter(seed, index + 5) * 0.09;
    const paint = index % 2 ? 'woodLight' : 'plank';
    return [
      box(0.05, tall, 0.2, paint, line, 0.03, position),
      box(0.2, across, 0.05, index % 2 ? 'plank' : 'woodLight', position, 0.03, line),
    ];
  });
  // Two stakes planted at the foot of the planks, crossed and leaning out with pale sharpened points; `out` runs
  // away from the planks and `shift` along them
  const cross = (position: number, along: 'x' | 'z') =>
    [-1, 1].flatMap((side) => {
      const at = (out: number, y: number, shift: number): Point =>
        along === 'z' ? [line + out, y, position + side * shift] : [position + side * shift, y, line + out];
      const top = at(0.3, 0.42, -0.09);
      return [beam(0.06, 'timber', at(0.07, 0, 0.11), top), beam(0.036, 'woodCut', top, at(0.35, 0.51, -0.13))];
    });
  const stakes = [0.52, 0.92, 1.32].flatMap((position) => [...cross(position, 'z'), ...cross(position, 'x')]);
  const sacks: Sack[] = [
    // Heaped against the corner
    [1.66, 1.64, 0.17],
    [1.82, 1.7, 0.15],
    [1.68, 1.82, 0.14],
    // Closing the open ends
    [line - 0.02, 0.26, 0.16],
    [line + 0.11, 0.17, 0.14],
    [0.26, line - 0.02, 0.16],
    [0.17, line + 0.11, 0.14],
  ];
  return group(
    box(1.86, 0.03, 1.86, 'soil', 1, 0, 1),
    ...planks,
    box(0.1, 0.44, 0.1, 'timber', line, 0.03, line),
    box(0.03, 0.05, 1.1, 'timber', line + 0.04, 0.2, 0.9),
    box(1.1, 0.05, 0.03, 'timber', 0.9, 0.2, line + 0.04),
    ...stakes,
    ...sacks.flatMap(sack),
    // Spare stakes piled inside, ready to be sharpened
    roller(0.05, 0.62, 'wood', 0.56, 0.08, 0.5, 'x', 7),
    roller(0.05, 0.58, 'wood', 0.58, 0.08, 0.6, 'x', 7),
    roller(0.05, 0.6, 'woodLight', 0.57, 0.165, 0.55, 'x', 7),
    pennant(color, 1.22, 0.03, 1.04, 0.56),
  );
};

// A side of a wall's tile: the axis the wall runs along to reach it, and which way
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

// A stone wall on a single tile: a dark footing, a dressed cap and merlons along the top. It runs to the tile's edge
// on every side where another wall stands (`links`), so walls on neighbouring tiles read as one. A straight stretch
// carries on unbroken, a turn or a junction gets a round tower flying the country's pennant, and an open end is closed
// by a squared pier. A wall standing alone is a short stretch from west to east with a pier at each end.
export const stoneWall: ModelBuilder = ({color, links = '', seed}) => {
  const mid = 0.5;
  const thick = 0.3;
  const top = 0.42;
  // How far from the middle of the tile the pier closing an open end stands
  const pier = 0.37;
  const {joined, open, tower} = wallShape(links);

  // A block of the wall on its way to `side`. It runs from `from` to `to`, both measured from the middle of the tile,
  // is `across` wide, and `off` moves it sideways off the wall's centre line.
  const part = (
    side: WallSide,
    across: number,
    h: number,
    from: number,
    to: number,
    paint: Paint,
    y: number,
    off = 0,
  ) => {
    const along = mid + (side.sign * (from + to)) / 2;
    return side.axis === 'x'
      ? box(to - from, h, across, paint, along, y, mid + off)
      : box(across, h, to - from, paint, mid + off, y, along);
  };

  const arm = (name: LinkSide, index: number) => {
    const side = WALL_SIDES[name];
    const closed = open.includes(name);
    const reach = closed ? pier : 0.5;
    // Four merlons to a tile, a quarter tile apart, so their rhythm carries on from one tile to the next. A tower
    // takes the place of the inner one and a pier the place of the outer one.
    const merlons = [0.125, 0.375].filter((at) => (at < 0.25 ? !tower : !closed));
    // A proud stone on each face, on the stretch that neither a tower nor a pier covers
    const stones = [-1, 1].map((face, order) => {
      const salt = index * 2 + order;
      const from = (closed ? 0.06 : 0.3) + jitter(seed, salt) * 0.08;
      const y = 0.12 + jitter(seed, salt + 11) * 0.18;
      const paint = salt % 3 ? 'stoneLight' : 'stoneDark';
      return part(side, 0.012, 0.07, from, from + 0.1, paint, y, face * (thick / 2 + 0.004));
    });
    return [
      part(side, thick + 0.06, 0.08, 0, reach, 'stoneDark', 0.03),
      part(side, thick, top - 0.03, 0, reach, 'stone', 0.03),
      part(side, thick + 0.04, 0.05, 0, reach, 'stoneLight', top),
      ...merlons.map((at) => part(side, thick - 0.02, 0.11, at - 0.065, at + 0.065, 'stone', top + 0.05)),
      ...stones,
      ...(closed
        ? [
            part(side, thick + 0.12, 0.08, pier - 0.12, pier + 0.12, 'stoneDark', 0.03),
            part(side, thick + 0.08, top + 0.14, pier - 0.1, pier + 0.1, 'stone', 0.03),
            part(side, thick + 0.12, 0.05, pier - 0.12, pier + 0.12, 'stoneLight', top + 0.17),
          ]
        : []),
    ];
  };

  // A point around the tower, `angle` from +z; the slits sit on the cylinder's flats, between the arms
  const around = (angle: number, radius: number) => [mid + Math.sin(angle) * radius, mid + Math.cos(angle) * radius];
  const renderTower = () => [
    cylinder(0.3, 0.08, 'stoneDark', mid, 0.03, mid, {segments: 12}),
    cylinder(0.27, 0.59, 'stone', mid, 0.03, mid, {segments: 12}),
    cylinder(0.3, 0.06, 'stoneLight', mid, 0.62, mid, {segments: 12}),
    // A tidy crown of merlons flush with the rim
    ...Array.from({length: 8}, (_, index) => {
      const angle = (index * Math.PI) / 4;
      const [x, z] = around(angle, 0.245);
      return box(0.1, 0.1, 0.08, 'stone', x, 0.68, z, angle);
    }),
    ...[1, 3, 5, 7].map((quarter) => {
      const angle = (quarter * Math.PI) / 4;
      const [x, z] = around(angle, 0.264);
      return box(0.045, 0.16, 0.02, 'window', x, 0.3, z, angle);
    }),
    pennant(color, mid, 0.68, mid, 0.36),
  ];

  // A wall without a tower flies its pennant from the pier at its east or south end, so a run of walls flies one
  // pennant, not one at each end
  const renderPennant = () => {
    const end = open.find((name) => name === 'e' || name === 's');
    if (!end) return [];
    const side = WALL_SIDES[end];
    const at = mid + side.sign * pier;
    return [pennant(color, side.axis === 'x' ? at : mid, top + 0.22, side.axis === 'x' ? mid : at, 0.36)];
  };

  // Cobbles under the wall, running on into the next tile wherever the wall does
  const inset = (side: LinkSide) => (joined.includes(side) ? 0 : 0.07);
  const west = inset('w');
  const east = 1 - inset('e');
  const north = inset('n');
  const south = 1 - inset('s');

  return group(
    box(east - west, 0.03, south - north, 'cobble', (west + east) / 2, 0, (north + south) / 2),
    ...[...joined, ...open].flatMap(arm),
    ...(tower ? renderTower() : renderPennant()),
  );
};

// A squat stone keep: round corner turrets, a crenellated parapet, arrow slits, an iron-barred gate on +z with its
// drawbridge down, the country's banner hung above the gate and its pennant flying from the roof
export const fortress: ModelBuilder = ({color}) => {
  const banner = dye(color, {double: true});
  const mid = 0.94;
  const size = 1.26;
  const near = mid + size / 2;
  const far = mid - size / 2;
  const turrets = [
    [far, far],
    [near, far],
    [far, near],
    [near, near],
  ].flatMap(([x, z]) => [
    cylinder(0.19, 1.12, 'stone', x, 0.04, z, {segments: 12}),
    cylinder(0.22, 0.06, 'stoneLight', x, 1.1, z, {segments: 12}),
    ...[
      [0, 0.16],
      [0.16, 0],
      [0, -0.16],
      [-0.16, 0],
    ].map(([dx, dz]) => box(dz ? 0.1 : 0.08, 0.1, dz ? 0.08 : 0.1, 'stone', x + dx, 1.16, z + dz)),
  ]);
  // Two merlons on each side of the parapet between the turrets
  const parapet = [0.72, 1.16].flatMap((position) => [
    box(0.18, 0.11, 0.09, 'stone', position, 0.94, near - 0.015),
    box(0.18, 0.11, 0.09, 'stone', position, 0.94, far + 0.015),
    box(0.09, 0.11, 0.18, 'stone', near - 0.015, 0.94, position),
    box(0.09, 0.11, 0.18, 'stone', far + 0.015, 0.94, position),
  ]);
  const slits = [
    box(0.045, 0.18, 0.02, 'window', 0.56, 0.5, near + 0.005),
    box(0.045, 0.18, 0.02, 'window', 1.32, 0.5, near + 0.005),
    box(0.02, 0.18, 0.045, 'window', near + 0.005, 0.5, 0.68),
    box(0.02, 0.18, 0.045, 'window', near + 0.005, 0.5, 1.2),
    box(0.02, 0.18, 0.045, 'window', far - 0.005, 0.5, mid),
    box(0.045, 0.18, 0.02, 'window', mid, 0.5, far - 0.005),
    box(0.045, 0.15, 0.02, 'window', near + 0.13, 0.62, near + 0.13, Math.PI / 4),
  ];
  return group(
    box(1.86, 0.04, 1.86, 'cobble', 1, 0, 1),
    // Keep: a dark plinth, the walls, a dressed band under the parapet and a dark roof inside it
    box(size + 0.1, 0.1, size + 0.1, 'stoneDark', mid, 0.04, mid),
    box(size, 0.84, size, 'stone', mid, 0.04, mid),
    box(size + 0.06, 0.06, size + 0.06, 'stoneLight', mid, 0.88, mid),
    box(size - 0.2, 0.01, size - 0.2, 'stoneDark', mid, 0.94, mid),
    ...parapet,
    ...turrets,
    ...slits,
    // Gate: a pointed stone arch around a timber door behind an iron grille, with the drawbridge down
    box(0.46, 0.3, 0.08, 'stoneLight', mid, 0.04, near + 0.03),
    roof(0.46, 0.14, 0.08, 'stoneLight', mid, 0.34, near + 0.03, 'z'),
    box(0.3, 0.26, 0.02, 'timber', mid, 0.04, near + 0.075),
    roof(0.3, 0.1, 0.02, 'timber', mid, 0.3, near + 0.075, 'z'),
    ...[-0.09, 0, 0.09].map((dx) => box(0.022, dx ? 0.29 : 0.35, 0.015, 'iron', mid + dx, 0.04, near + 0.09)),
    box(0.3, 0.022, 0.015, 'iron', mid, 0.2, near + 0.095),
    box(0.34, 0.03, 0.26, 'plank', mid, 0.04, near + 0.2),
    beam(0.014, 'iron', [mid - 0.2, 0.4, near + 0.07], [mid - 0.15, 0.075, near + 0.31]),
    beam(0.014, 'iron', [mid + 0.2, 0.4, near + 0.07], [mid + 0.15, 0.075, near + 0.31]),
    // Banner on a brass rod above the gate, with a swallowtail hem
    roller(0.014, 0.36, 'brass', mid, 0.83, near + 0.02, 'x', 6),
    box(0.28, 0.24, 0.012, banner, mid, 0.58, near + 0.012),
    box(0.1, 0.06, 0.012, banner, mid - 0.09, 0.52, near + 0.012),
    box(0.1, 0.06, 0.012, banner, mid + 0.09, 0.52, near + 0.012),
    pennant(color, mid, 0.94, mid, 0.62),
  );
};
