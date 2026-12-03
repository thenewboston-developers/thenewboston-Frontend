// The country's siege weapons, each parked on a patch of trampled earth and pointing toward +x, its front. They are
// built like hand-made miniatures: chunky frames of dark timber with pale cut ends, fat wheels with iron tyres, iron
// bands and round-headed nails, rope and windlasses, and one painted accent each so they are told apart at a glance.

import {BufferAttribute, BufferGeometry, Group, Object3D, TorusGeometry} from 'three';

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
  ModelBuilder,
  part,
  pennant,
  roller,
  shade,
  Surface,
} from './kit';
import {bargeBoards, dropAt, pitch, stone, tiledRoof, tuft, UNDER} from './parts';

export type Point = [number, number, number];

const BRONZE: Hex = '#c08d45';
const EARTH: Hex = '#b28f5f';
// The trebuchet's counterweight box
const BLUE: Hex = '#2f6fae';

// Trampled earth under a machine: overlapping patches of bare soil around (x, z), rx by rz across
export const trampled = (x: number, z: number, rx: number, rz: number, seed: number) => {
  const result = new Group();
  [
    [0, 0, 1, 1, 0],
    [0.2, -0.14, 0.78, 0.8, 0.035],
    [-0.2, 0.16, 0.76, 0.74, -0.035],
  ].forEach(([dx, dz, sx, sz, light], index) => {
    const patch = cylinder(1, 0.012 + index * 0.004, shade(EARTH, light), x + dx * rx, 0, z + dz * rz, {segments: 12});
    patch.scale.set(rx * sx, 1, rz * sz);
    patch.rotation.y = hash(seed, index, 5) * 0.6;
    result.add(patch);
  });
  return result;
};

// A squared timber between two points with pale cut ends: sills, braces, rafters and throwing arms. `thick` is its
// height on the frame and `deep` how far it stands off it.
export const spar = (
  thick: number,
  paint: Surface,
  from: Point,
  to: Point,
  {deep = thick, ends = true}: {deep?: number; ends?: boolean} = {},
) => {
  const length = Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
  const salt = Math.round(
    (from[0] * 13.7 + from[1] * 7.3 + from[2] * 29.1 + to[0] * 3.3 + to[1] * 5.9 + to[2] * 11.1) * 100,
  );
  const cut = Math.min(Math.min(thick, deep) * 0.2, 0.026);
  const pivot = group(chunk(deep, thick, length, paint, 0, -thick / 2, length / 2, {radius: cut, salt}));
  if (ends) {
    [0.002, length - 0.002].forEach((z, index) =>
      pivot.add(
        chunk(deep - cut * 2, thick - cut * 2, 0.012, 'woodCut', 0, cut - thick / 2, z, {
          radius: 0,
          salt: salt + index,
        }),
      ),
    );
  }
  pivot.position.set(...from);
  pivot.lookAt(...to);
  return pivot;
};

// A squared timber lying along x or z, `length` long, standing on (x, y, z)
export const balk = (
  length: number,
  thick: number,
  deep: number,
  paint: Surface,
  x: number,
  y: number,
  z: number,
  axis: 'x' | 'z',
  ends = true,
) =>
  spar(
    thick,
    paint,
    axis === 'x' ? [x - length / 2, y + thick / 2, z] : [x, y + thick / 2, z - length / 2],
    axis === 'x' ? [x + length / 2, y + thick / 2, z] : [x, y + thick / 2, z + length / 2],
    {deep, ends},
  );

// An upright timber standing on (x, y, z) with a pale cut top
export const post = (wide: number, tall: number, paint: Surface, x: number, y: number, z: number, deep = wide) => {
  const cut = Math.min(Math.min(wide, deep) * 0.2, 0.026);
  return group(
    chunk(wide, tall, deep, paint, x, y, z, {radius: cut}),
    chunk(wide - cut * 2, 0.012, deep - cut * 2, 'woodCut', x, y + tall - 0.008, z, {radius: 0}),
  );
};

// A flat-sided ring around the z axis, `width` deep
const ringGeometry = (inner: number, outer: number, width: number, segments: number) => {
  const positions: number[] = [];
  const normals: number[] = [];
  const index: number[] = [];
  const half = width / 2;
  // One band of the ring: `corners` gives its two edges at an angle as [x, y, z, nx, ny, nz]
  const band = (corners: (cos: number, sin: number) => number[][], flip: boolean) => {
    const first = positions.length / 3;
    for (let step = 0; step <= segments; step += 1) {
      const angle = (step / segments) * Math.PI * 2;
      corners(Math.cos(angle), Math.sin(angle)).forEach(([x, y, z, nx, ny, nz]) => {
        positions.push(x, y, z);
        normals.push(nx, ny, nz);
      });
    }
    for (let step = 0; step < segments; step += 1) {
      const a = first + step * 2;
      if (flip) index.push(a, a + 2, a + 1, a + 1, a + 2, a + 3);
      else index.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  };
  band(
    (cos, sin) => [
      [cos * inner, sin * inner, half, 0, 0, 1],
      [cos * outer, sin * outer, half, 0, 0, 1],
    ],
    false,
  );
  band(
    (cos, sin) => [
      [cos * inner, sin * inner, -half, 0, 0, -1],
      [cos * outer, sin * outer, -half, 0, 0, -1],
    ],
    true,
  );
  band(
    (cos, sin) => [
      [cos * outer, sin * outer, half, cos, sin, 0],
      [cos * outer, sin * outer, -half, cos, sin, 0],
    ],
    false,
  );
  band(
    (cos, sin) => [
      [cos * inner, sin * inner, half, -cos, -sin, 0],
      [cos * inner, sin * inner, -half, -cos, -sin, 0],
    ],
    true,
  );
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setIndex(index);
  return geometry;
};

// A ring centred on (x, y, z) around the given axis: felloes, the hoops on casks and guns, the lip of a muzzle
export const hoop = (
  inner: number,
  outer: number,
  width: number,
  material: Surface,
  x: number,
  y: number,
  z: number,
  axis: 'x' | 'y' | 'z',
  segments = 12,
) => {
  const geometry = ringGeometry(inner, outer, width, segments);
  if (axis === 'x') geometry.rotateY(Math.PI / 2);
  if (axis === 'y') geometry.rotateX(Math.PI / 2);
  return part(geometry, material, x, y, z);
};

// A round-headed nail or rivet
export const nail = (x: number, y: number, z: number, size = 0.02, material: Surface = 'ironDark') =>
  blob(size, size, size, material, x, y, z, 0);

export interface WheelOptions {
  // Spokes on a dark ground instead of a face of planks
  spoked?: boolean;
  thick?: number;
  // How far round the wheel has rolled, in radians
  turn?: number;
}

// A fat wheel with an iron tyre standing on the ground at (x, z), its axle along z. `side` is 1 when its outer face
// looks toward +z and -1 toward -z; the outer face carries the planks and battens, or the spokes.
export const wheel = (
  radius: number,
  x: number,
  z: number,
  side: number,
  {spoked = false, thick = 0.11, turn = 0}: WheelOptions = {},
) => {
  const face = new Group();
  face.position.set(x, radius, z + (side * thick) / 2);
  face.rotation.z = turn;
  face.scale.z = side;
  const parts: Object3D[] = [roller(radius, thick * 0.76, 'ironDark', x, radius, z, 'z', 14), face];
  if (spoked) {
    parts.push(hoop(radius * 0.66, radius * 0.9, thick, 'timber', x, radius, z, 'z', 14));
    for (let index = 0; index < 8; index += 1) {
      const spoke = group(
        chunk(radius * 0.56, radius * 0.17, thick * 0.3, 'wood', radius * 0.44, -radius * 0.085, -thick * 0.14, {
          radius: 0.008,
          salt: index,
        }),
      );
      spoke.rotation.z = (index / 8) * Math.PI * 2;
      face.add(spoke);
    }
    face.add(roller(radius * 0.25, thick * 0.5, 'timberDark', 0, 0, -0.01, 'z', 8));
  } else {
    parts.push(roller(radius * 0.88, thick, 'timber', x, radius, z, 'z', 14));
    // Seams between the planks, and the two battens nailed across them
    [-0.3, 0.3].forEach((at) =>
      face.add(
        chunk(0.012, radius * 1.6, 0.006, shade('timberDark', -0.08), radius * at, -radius * 0.8, 0, {radius: 0}),
      ),
    );
    [-0.46, 0.46].forEach((at) => {
      face.add(
        chunk(radius * 1.36, radius * 0.24, 0.03, 'wood', 0, radius * (at - 0.12), 0.012, {radius: 0.01, salt: at}),
      );
      [-0.42, 0.42].forEach((along) => face.add(nail(radius * along, radius * at, 0.03, 0.018)));
    });
  }
  face.add(roller(radius * 0.17, 0.06, 'iron', 0, 0, 0.03, 'z', 8));
  face.add(nail(0, 0, 0.06, radius * 0.1));
  return group(...parts);
};

// A coil of rope lying on (x, y, z)
const coil = (x: number, y: number, z: number, radius = 0.1) => {
  const tube = radius * 0.3;
  return group(
    ...[0, 1, 2].map((turn) => {
      const geometry = new TorusGeometry(radius - turn * tube * 0.25, tube, 5, 10).rotateX(Math.PI / 2);
      geometry.deleteAttribute('uv');
      return part(geometry, turn % 2 ? shade('rope', -0.05) : 'rope', x, y + tube * (0.9 + turn * 1.3), z);
    }),
  );
};

// A round stone shot resting on (x, y, z)
export const shot = (radius: number, x: number, y: number, z: number, seed: number) =>
  blob(
    radius,
    radius * 0.96,
    radius,
    {color: hash(seed, 3) > 0.5 ? 'stoneGrey' : 'stone', mottle: 0.08, rise: 0.14},
    x,
    y + radius * 0.94,
    z,
    1,
  );

// A stack of stone shot around (x, z): three on the ground and one on top
export const shotPile = (radius: number, x: number, z: number, seed: number) => {
  const turn = hash(seed, 7) * 2;
  const reach = radius * 1.12;
  return group(
    ...[0, 1, 2].map((index) => {
      const angle = turn + (index / 3) * Math.PI * 2;
      return shot(radius, x + Math.cos(angle) * reach, 0.01, z + Math.sin(angle) * reach, seed + index);
    }),
    shot(radius, x, radius * 1.52, z, seed + 3),
  );
};

// An upright cask standing on (x, y, z), bound with two hoops
const cask = (radius: number, tall: number, x: number, y: number, z: number, hoops: Surface = 'ironDark') =>
  group(
    cylinder(radius * 0.86, tall / 2, 'wood', x, y, z, {segments: 10, top: 1 / 0.86}),
    cylinder(radius, tall / 2, 'wood', x, y + tall / 2, z, {segments: 10, top: 0.86}),
    cylinder(radius * 0.93 + 0.008, tall * 0.13, hoops, x, y + tall * 0.14, z, {segments: 10, top: 1.035}),
    cylinder(radius * 0.965 + 0.008, tall * 0.13, hoops, x, y + tall * 0.73, z, {segments: 10, top: 0.965}),
    cylinder(radius * 0.74, 0.012, 'plank', x, y + tall - 0.006, z, {segments: 10}),
  );

// A wooden bucket of water standing on (x, y, z)
export const bucket = (x: number, y: number, z: number, radius = 0.075) =>
  group(
    cylinder(radius * 0.8, radius * 1.7, 'woodLight', x, y, z, {segments: 8, top: 1.25}),
    cylinder(radius * 0.86 + 0.006, radius * 0.3, 'ironDark', x, y + radius * 0.3, z, {segments: 8, top: 1.04}),
    cylinder(radius * 0.97 + 0.006, radius * 0.3, 'ironDark', x, y + radius * 1.2, z, {segments: 8, top: 1.04}),
    cylinder(radius * 0.84, 0.012, 'water', x, y + radius * 1.7 - 0.008, z, {segments: 8}),
  );

// A wooden mallet lying on the ground at (x, z), turned by `turn` radians
export const mallet = (x: number, z: number, turn = 0) => {
  const result = group(
    roller(0.065, 0.19, 'timber', 0, 0.075, 0, 'z', 8),
    roller(0.068, 0.03, 'ironDark', 0, 0.075, 0.06, 'z', 8),
    roller(0.068, 0.03, 'ironDark', 0, 0.075, -0.06, 'z', 8),
    beam(0.04, 'woodLight', [0, 0.07, 0], [0.34, 0.03, 0], {radius: 0.01}),
  );
  result.position.set(x, 0.012, z);
  result.rotation.y = turn;
  return result;
};

// A battering ram: a wheeled shed with a steep roof of wooden shingles on red-painted end frames, open at both ends,
// and a heavy log slung inside on ropes, its bronze ram's head jutting out of the front
export const batteringRam: ModelBuilder = ({color, seed}) => {
  const cx = 0.92;
  const cz = 1;
  const length = 1.26;
  const half = 0.6;
  const ridge = 1.3;
  const profile = pitch(half, 0.84, 5);
  const under = (out: number) => ridge - UNDER - dropAt(profile, out);
  const logY = 0.56;
  const parts: Object3D[] = [trampled(1, 1, 0.9, 0.86, seed)];
  [
    [0.14, 0.3],
    [1.84, 0.26],
    [0.2, 1.84],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));
  parts.push(stone(0.08, 0.05, 0.07, 1.8, 0.012, 0.42, seed + 40, {turn: 0.5}));

  // Wheels on two axles
  [0.5, 1.34].forEach((x, index) => {
    parts.push(roller(0.045, 1.3, 'timberDark', x, 0.19, cz, 'z', 6));
    [-1, 1].forEach((side) => parts.push(wheel(0.19, x, cz + side * 0.67, side, {turn: hash(seed, index, side) * 3})));
  });

  // Chassis: two sills that run out of the back as handles for the crew, and cross beams
  [-1, 1].forEach((side) => parts.push(balk(1.52, 0.12, 0.13, 'timber', 0.86, 0.2, cz + side * 0.5, 'x')));
  [0.2, 0.92, 1.54].forEach((x) => parts.push(balk(1.12, 0.1, 0.11, 'timberDark', x, 0.19, cz, 'z', false)));

  // End frames: short posts on the sills, red-painted rafters, a collar and the ridge beam
  [-1, 1].forEach((end) => {
    const x = cx + end * (length / 2 - 0.05);
    [-1, 1].forEach((side) =>
      parts.push(chunk(0.1, under(half - 0.1) - 0.3, 0.1, 'timber', x, 0.31, cz + side * 0.5, {radius: 0.02})),
    );
    parts.push(balk(0.6, 0.08, 0.07, 'timber', x, 0.82, cz, 'z', false));
    parts.push(chunk(0.08, under(0) - 0.9, 0.07, 'timber', x, 0.88, cz, {radius: 0.016}));
    parts.push(facing(cx, ridge, cz, 0, bargeBoards(profile, 0.1, 0.075, 'red', end * (length / 2 - 0.035), 0.085)));
  });
  // A red board under each eave
  [-1, 1].forEach((side) =>
    parts.push(balk(length - 0.1, 0.07, 0.05, 'red', cx, under(half) - 0.075, cz + side * (half - 0.02), 'x', false)),
  );
  parts.push(balk(length + 0.16, 0.09, 0.09, 'timber', cx, under(0) - 0.1, cz, 'x'));
  parts.push(tiledRoof({length, paint: 'woodLight', profile, seed, thick: 0.045, width: 0.2}, cx, ridge, cz, 'x'));

  // The ram: a log with iron bands, slung from the ridge on ropes, and its bronze head with curled horns
  parts.push(roller(0.115, 1.5, 'woodLight', 0.97, logY, cz, 'x', 10));
  parts.push(roller(0.09, 0.012, 'woodCut', 0.218, logY, cz, 'x', 10));
  [0.34, 1.6].forEach((x) => parts.push(roller(0.124, 0.06, 'ironDark', x, logY, cz, 'x', 10)));
  [0.36, 1.48].forEach((x) => {
    parts.push(roller(0.126, 0.05, 'rope', x + 0.08, logY, cz, 'x', 10));
    [-1, 1].forEach((side) =>
      parts.push(beam(0.03, 'rope', [x + 0.08, under(0) - 0.08, cz], [x + 0.08, logY + 0.08, cz + side * 0.1])),
    );
  });
  parts.push(roller(0.15, 0.12, BRONZE, 1.75, logY, cz, 'x', 10));
  parts.push(chunk(0.2, 0.25, 0.24, BRONZE, 1.86, logY - 0.12, cz, {radius: 0.07}));
  parts.push(chunk(0.1, 0.13, 0.15, shade(BRONZE, 0.04), 1.94, logY - 0.14, cz, {radius: 0.04}));
  [-1, 1].forEach((side) => {
    const horn = new TorusGeometry(0.09, 0.04, 5, 8, Math.PI * 1.5).rotateZ(Math.PI / 2);
    horn.deleteAttribute('uv');
    parts.push(part(horn, shade(BRONZE, -0.12), 1.8, logY + 0.05, cz + side * 0.155));
  });

  // Arrows stuck in the shingles
  [
    [0.62, 0.3, 1, 0.2],
    [1.18, 0.48, 1, -0.3],
    [0.9, 0.45, -1, 0.1],
  ].forEach(([x, out, side, lean], index) => {
    const y = ridge - dropAt(profile, out) + 0.05;
    const z = cz + side * (out + 0.03);
    const tip: Point = [x + lean * 0.2, y + 0.17, z + side * 0.13];
    parts.push(beam(0.022, 'woodCut', [x, y, z], tip, {radius: 0}));
    parts.push(
      beam(0.07, index === 1 ? 'mustard' : 'red', [x + lean * 0.14, y + 0.12, z + side * 0.09], tip, {
        depth: 0.012,
        radius: 0,
      }),
    );
  });

  // The country's shield on each end frame and its pennant on the ridge
  [-1, 1].forEach((end) => {
    const x = cx + end * (length / 2 + 0.01);
    parts.push(roller(0.125, 0.03, dye(color), x, 1.0, cz, 'x', 10));
    parts.push(hoop(0.105, 0.135, 0.036, 'brass', x, 1.0, cz, 'x', 10));
    parts.push(nail(x + end * 0.018, 1.0, cz, 0.035, 'brass'));
  });
  parts.push(pennant(color, 0.34, ridge - 0.02, cz, 0.5));
  parts.push(bucket(1.74, 0.012, 1.74));
  return group(...parts);
};

// A scorpion: a big torsion crossbow on a two-wheeled carriage, cocked with a bolt in the slide and aimed up along +x.
// Its spring frame and the fletching of its bolts are painted teal; a crate of spare bolts stands beside it.
export const scorpion: ModelBuilder = ({color, seed}) => {
  const cz = 1;
  const parts: Object3D[] = [trampled(1, 1, 0.88, 0.84, seed)];
  [
    [1.8, 0.3],
    [0.16, 0.5],
    [1.7, 1.8],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));

  // Carriage: an axle beam between two spoked wheels, a split trail and a braced pedestal with an iron swivel
  [-1, 1].forEach((side) => {
    parts.push(wheel(0.32, 1, cz + side * 0.5, side, {spoked: true, thick: 0.12, turn: hash(seed, side) * 2}));
    parts.push(spar(0.12, 'timber', [1, 0.32, cz + side * 0.26], [0.2, 0.07, cz + side * 0.1]));
    parts.push(spar(0.08, 'timberDark', [1, 0.42, cz + side * 0.36], [1, 0.76, cz + side * 0.07], {ends: false}));
  });
  parts.push(balk(0.9, 0.14, 0.16, 'timber', 1, 0.25, cz, 'z', false));
  parts.push(chunk(0.16, 0.1, 0.42, 'timberDark', 0.2, 0, cz, {radius: 0.024}));
  parts.push(chunk(0.19, 0.46, 0.19, 'timber', 1, 0.38, cz, {radius: 0.03}));
  parts.push(spar(0.08, 'timberDark', [0.5, 0.17, cz], [0.6, 0.78, cz], {ends: false}));
  parts.push(cylinder(0.13, 0.06, 'iron', 1, 0.83, cz, {segments: 10}));

  // The crossbow, built around its swivel and tipped up
  const bow: Object3D[] = [
    // Stock with its slide, the trigger claw, and the windlass at the back with a handspike cross at each end
    balk(1.46, 0.14, 0.2, 'timber', -0.05, 0, 0, 'x'),
    chunk(1.3, 0.03, 0.1, 'woodLight', -0.02, 0.135, 0, {radius: 0.008}),
    chunk(0.1, 0.09, 0.12, 'ironDark', -0.44, 0.14, 0, {radius: 0.02}),
    roller(0.06, 0.56, 'timberDark', -0.66, 0.22, 0, 'z', 8),
    roller(0.082, 0.17, 'rope', -0.66, 0.22, 0, 'z', 8),
    beam(0.026, 'rope', [-0.64, 0.26, 0], [-0.46, 0.2, 0], {radius: 0}),
    // Spring frame: two skeins of twisted rope between teal boards, capped with brass washers
    chunk(0.25, 0.065, 0.84, 'teal', 0.42, -0.2, 0, {radius: 0.022}),
    chunk(0.25, 0.065, 0.84, 'teal', 0.42, 0.29, 0, {radius: 0.022}),
    // The loaded bolt
    roller(0.03, 1.1, 'woodCut', 0.21, 0.195, 0, 'x', 6),
    chunk(0.2, 0.13, 0.016, 'teal', -0.26, 0.13, 0, {radius: 0}),
    chunk(0.2, 0.016, 0.13, 'teal', -0.26, 0.187, 0, {radius: 0}),
  ];
  const head = cone(0.065, 0.2, 'ironDark', 0.75, 0.195, 0, 6);
  head.rotation.z = -Math.PI / 2;
  bow.push(head);
  [-1, 1].forEach((side) => {
    // Windlass cheeks and handspikes
    bow.push(chunk(0.12, 0.17, 0.05, 'timber', -0.66, 0.12, side * 0.125, {radius: 0.014}));
    bow.push(beam(0.045, 'woodLight', [-0.66, 0.04, side * 0.26], [-0.66, 0.4, side * 0.26], {radius: 0.01}));
    bow.push(beam(0.045, 'woodLight', [-0.84, 0.22, side * 0.26], [-0.48, 0.22, side * 0.26], {radius: 0.01}));
    // A skein with its washers, the frame's outer stile and the arm drawn back, iron-tipped, with the string
    bow.push(cylinder(0.082, 0.43, 'rope', 0.42, -0.14, side * 0.25, {segments: 8}));
    [-0.02, 0.13].forEach((up) =>
      bow.push(cylinder(0.09, 0.035, shade('rope', -0.1), 0.42, up, side * 0.25, {segments: 8})),
    );
    bow.push(cylinder(0.095, 0.04, 'brass', 0.42, 0.35, side * 0.25, {segments: 8}));
    bow.push(nail(0.42, 0.395, side * 0.25, 0.036));
    bow.push(chunk(0.12, 0.43, 0.08, 'timber', 0.42, -0.14, side * 0.385, {radius: 0.02}));
    bow.push(spar(0.1, 'woodLight', [0.42, 0.08, side * 0.25], [0.34, 0.08, side * 0.58], {deep: 0.09, ends: false}));
    bow.push(spar(0.085, 'woodLight', [0.35, 0.08, side * 0.56], [0.16, 0.08, side * 0.82], {deep: 0.08, ends: false}));
    bow.push(chunk(0.1, 0.12, 0.1, 'ironDark', 0.15, 0.02, side * 0.83, {radius: 0.024, turn: side * 0.5}));
    bow.push(beam(0.028, 'rope', [0.15, 0.09, side * 0.82], [-0.44, 0.2, 0], {radius: 0}));
  });
  const aimed = group(...bow);
  aimed.position.set(1, 0.89, cz);
  aimed.rotation.z = 0.14;
  parts.push(aimed);

  // A crate of spare bolts, fletching up, a coil of rope and the country's pennant
  const crate: Point = [0.5, 0, 1.72];
  parts.push(chunk(0.36, 0.2, 0.24, 'wood', crate[0], 0.012, crate[2], {radius: 0.02, seat: true}));
  [-1, 1].forEach((side) =>
    parts.push(chunk(0.38, 0.05, 0.02, 'timberDark', crate[0], 0.12, crate[2] + side * 0.12, {radius: 0})),
  );
  [-0.12, -0.04, 0.05, 0.12].forEach((at, index) => {
    const x = crate[0] + at;
    const z = crate[2] + (hash(seed, index, 2) - 0.5) * 0.1;
    const lean = (hash(seed, index, 4) - 0.5) * 0.08;
    const top: Point = [x + lean, 0.6, z + lean];
    parts.push(beam(0.032, 'woodCut', [x, 0.2, z], top, {radius: 0}));
    parts.push(
      beam(0.11, index === 2 ? 'red' : 'teal', [x + lean * 0.6, 0.44, z + lean * 0.6], top, {depth: 0.016, radius: 0}),
    );
  });
  parts.push(coil(0.5, 0.012, 0.3, 0.1));
  parts.push(pennant(color, 0.2, 0, 1.5, 0.8));
  return group(...parts);
};

// A fire thrower: a cart carrying a pot-bellied bronze boiler of oil over an iron firebox, a bellows that blows the
// fire and a brass siphon aimed along +x with a tongue of flame at its mouth. Pots of oil wait on the ground.
export const fireThrower: ModelBuilder = ({color, seed}) => {
  const cz = 1;
  const deck = 0.39;
  const fx = 0.94;
  const tank: Surface = {color: BRONZE, mottle: 0.05, rise: 0.14};
  const parts: Object3D[] = [trampled(0.98, 1, 0.9, 0.84, seed)];
  [
    [1.82, 0.34],
    [0.14, 0.4],
    [0.3, 1.84],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));

  // Cart: plank wheels on two axles, sills and a bed of planks
  [0.5, 1.3].forEach((x, index) => {
    parts.push(roller(0.045, 1.2, 'timberDark', x, 0.2, cz, 'z', 6));
    [-1, 1].forEach((side) => parts.push(wheel(0.2, x, cz + side * 0.62, side, {turn: hash(seed, index, side) * 3})));
  });
  [-1, 1].forEach((side) => parts.push(balk(1.5, 0.13, 0.13, 'timber', 0.9, 0.22, cz + side * 0.42, 'x')));
  for (let index = 0; index < 7; index += 1) {
    parts.push(
      chunk(0.19, 0.045, 1.02, 'plank', 0.3 + index * 0.2, deck - 0.045, cz, {
        radius: 0.012,
        salt: seed + index,
        seat: true,
      }),
    );
  }

  // Firebox: an iron box with a glowing mouth on each side and a stack at its back corner
  parts.push(chunk(0.58, 0.22, 0.58, 'ironDark', fx, deck, cz, {radius: 0.03}));
  [-1, 1].forEach((side) => {
    const z = cz + side * 0.284;
    parts.push(chunk(0.28, 0.12, 0.02, 'ember', fx, deck + 0.04, z, {radius: 0}));
    [-0.08, 0, 0.08].forEach((at, index) =>
      parts.push(cone(0.04, 0.09 + (index % 2) * 0.02, 'fire', fx + at, deck + 0.045, z + side * 0.012, 4)),
    );
    parts.push(chunk(0.36, 0.035, 0.035, 'iron', fx, deck + 0.16, z + side * 0.01, {radius: 0.008}));
    [-0.165, -0.045, 0.045, 0.165].forEach((at) =>
      parts.push(chunk(0.03, 0.17, 0.03, 'iron', fx + at, deck, z + side * 0.016, {radius: 0})),
    );
  });
  parts.push(cylinder(0.045, 0.6, 'ironDark', fx - 0.23, deck + 0.2, cz - 0.23, {segments: 6}));
  parts.push(cylinder(0.06, 0.04, 'iron', fx - 0.23, deck + 0.78, cz - 0.23, {segments: 6}));
  parts.push(
    animated(
      'puff',
      fx - 0.23,
      deck + 0.86,
      cz - 0.23,
      blob(0.07, 0.055, 0.07, '#e3ddd2', 0, 0.03, 0, 1),
      blob(0.05, 0.04, 0.05, '#d6cfc3', 0.04, 0.1, -0.03, 1),
    ),
  );

  // Boiler: a banded bronze pot with a domed lid and a filler cap
  const pot = deck + 0.22;
  parts.push(cylinder(0.245, 0.2, tank, fx, pot, cz, {segments: 12, top: 1.15}));
  parts.push(cylinder(0.282, 0.24, tank, fx, pot + 0.2, cz, {segments: 12, top: 0.87}));
  parts.push(blob(0.245, 0.13, 0.245, tank, fx, pot + 0.44, cz, 2));
  [
    [0.03, 0.262],
    [0.18, 0.292],
    [0.37, 0.264],
  ].forEach(([up, radius], index) => {
    parts.push(cylinder(radius, 0.045, 'ironDark', fx, pot + up, cz, {segments: 12}));
    for (let rivet = 0; rivet < 6; rivet += 1) {
      const angle = ((rivet + index * 0.5) / 6) * Math.PI * 2;
      parts.push(nail(fx + Math.cos(angle) * radius, pot + up + 0.022, cz + Math.sin(angle) * radius, 0.02, 'brass'));
    }
  });
  parts.push(cylinder(0.075, 0.05, 'ironDark', fx, pot + 0.545, cz, {segments: 8}));
  parts.push(nail(fx, pot + 0.6, cz, 0.04, 'brass'));

  // Siphon: a brass pipe from the boiler to a flared nozzle on a braced rest, and the flame it throws
  const pipe = pot + 0.33;
  parts.push(roller(0.045, 0.3, 'brass', 1.32, pipe, cz, 'x', 8));
  parts.push(roller(0.065, 0.05, BRONZE, 1.22, pipe, cz, 'x', 8));
  parts.push(chunk(0.11, pipe - deck - 0.02, 0.13, 'timber', 1.4, deck, cz, {radius: 0.022}));
  [-1, 1].forEach((side) =>
    parts.push(
      spar(0.06, 'timberDark', [1.4, deck, cz + side * 0.3], [1.4, pipe - 0.14, cz + side * 0.05], {ends: false}),
    ),
  );
  parts.push(roller(0.066, 0.09, 'ironDark', 1.4, pipe, cz, 'x', 8));
  const nozzle = cylinder(0.058, 0.17, 'brass', 1.43, pipe, cz, {segments: 8, top: 1.85});
  nozzle.rotation.z = -Math.PI / 2;
  parts.push(nozzle);
  parts.push(roller(0.118, 0.035, BRONZE, 1.59, pipe, cz, 'x', 8));
  parts.push(roller(0.09, 0.01, 'oil', 1.608, pipe, cz, 'x', 8));
  // A tongue of flame leaning `lean` radians forward from upright
  const lick = (radius: number, long: number, paint: Surface, x: number, y: number, z: number, lean: number) => {
    const mesh = cone(radius, long, paint, x, y, z, 6);
    mesh.rotation.z = -lean;
    return mesh;
  };
  parts.push(
    animated(
      'flicker',
      1.6,
      pipe,
      cz,
      blob(0.1, 0.085, 0.09, 'fire', 0.07, 0, 0, 1),
      lick(0.095, 0.36, 'fire', 0.03, 0, 0, 1.0),
      lick(0.065, 0.26, 'fire', 0.07, 0.03, 0.05, 0.5),
      lick(0.055, 0.2, 'fire', 0.03, 0.03, -0.055, 0.3),
      blob(0.055, 0.045, 0.055, 'ember', 0.21, 0.05, 0.03, 0),
      lick(0.045, 0.14, 'ember', 0.17, -0.02, -0.04, 1.2),
    ),
  );

  // Bellows behind the firebox: leather folds between boards, the top board pumping on its hinge
  parts.push(chunk(0.38, 0.035, 0.32, 'wood', 0.44, deck, cz, {radius: 0.012}));
  parts.push(chunk(0.33, 0.05, 0.27, 'leather', 0.44, deck + 0.035, cz, {radius: 0.02}));
  parts.push(chunk(0.31, 0.05, 0.25, shade('leather', -0.08), 0.44, deck + 0.085, cz, {radius: 0.02}));
  parts.push(roller(0.035, 0.1, 'ironDark', 0.65, deck + 0.08, cz, 'x', 6));
  parts.push(
    animated(
      'nod',
      0.63,
      deck + 0.15,
      cz,
      chunk(0.4, 0.035, 0.32, 'wood', -0.2, 0, 0, {radius: 0.012}),
      beam(0.045, 'timberDark', [-0.3, 0.03, 0], [-0.43, 0.3, 0], {radius: 0.01}),
      roller(0.03, 0.3, 'woodLight', -0.43, 0.3, 0, 'z', 6),
      nail(-0.08, 0.04, 0.1, 0.018),
      nail(-0.08, 0.04, -0.1, 0.018),
    ),
  );

  // Clay pots of oil stoppered with rags, a bucket of water and the country's pennant
  [
    [1.7, 1.72],
    [1.84, 1.56],
    [1.56, 1.84],
  ].forEach(([x, z], index) => {
    parts.push(blob(0.085, 0.09, 0.085, {color: 'roofTileDark', mottle: 0.05, rise: 0.12}, x, 0.1, z, 1));
    parts.push(cylinder(0.04, 0.05, 'roofTileDark', x, 0.17, z, {segments: 6}));
    parts.push(blob(0.035, 0.03, 0.035, index === 1 ? 'red' : 'cloth', x, 0.23, z, 0));
  });
  parts.push(bucket(0.3, 0.012, 0.28));
  parts.push(pennant(color, 0.24, deck, cz + 0.42, 0.75));
  return group(...parts);
};

// A counterweight trebuchet at rest: two A-frames on a wide base of sills, a blue box of stones hanging low between
// them, and the long throwing arm standing up above the frames with its empty sling dangling from the tip. A winch
// at the back and a stack of shot wait for the next throw.
export const trebuchet: ModelBuilder = ({color, seed}) => {
  const cz = 1.5;
  const axle: Point = [1.5, 1.3, cz];
  const tip: Point = [1.71, 2.49, cz];
  const parts: Object3D[] = [trampled(1.5, 1.5, 1.38, 1.3, seed)];
  [
    [0.2, 0.5],
    [2.8, 0.9],
    [0.3, 2.7],
    [1.9, 2.84],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));

  // Base: two long sills, cross sills laid over them, the middle one running out to carry the side braces, and a
  // trough of planks the sling is laid in when the arm is hauled down
  [-1, 1].forEach((side) => parts.push(balk(2.56, 0.16, 0.19, 'timber', 1.5, 0.015, cz + side * 0.55, 'x')));
  [0.36, 2.64].forEach((x) => parts.push(balk(1.44, 0.14, 0.17, 'timberDark', x, 0.165, cz, 'z')));
  parts.push(balk(2.24, 0.14, 0.17, 'timberDark', 1.5, 0.165, cz, 'z'));
  [-0.125, 0, 0.125].forEach((at, index) =>
    parts.push(
      chunk(1.36, 0.035, 0.118, 'plank', 1.04, 0.305, cz + at, {radius: 0.01, salt: seed + index, seat: true}),
    ),
  );

  // The A-frames: two legs tied low down and braced out to the side, meeting under a bearing block that carries the
  // axle
  [-1, 1].forEach((side) => {
    const z = cz + side * 0.55;
    const out = z + side * 0.105;
    parts.push(spar(0.16, 'timber', [0.84, 0.17, z], [1.43, axle[1] - 0.02, z], {deep: 0.14, ends: false}));
    parts.push(spar(0.16, 'timber', [2.16, 0.17, z], [1.57, axle[1] - 0.02, z], {deep: 0.14, ends: false}));
    parts.push(balk(1.2, 0.11, 0.08, 'timberDark', 1.5, 0.58, out, 'x'));
    [1.09, 1.91].forEach((x) => parts.push(nail(x, 0.635, out + side * 0.04, 0.026)));
    parts.push(
      spar(0.1, 'timberDark', [1.5, 0.3, z + side * 0.5], [1.5, axle[1] - 0.16, z + side * 0.07], {ends: false}),
    );
    parts.push(post(0.28, 0.24, 'timber', 1.5, axle[1] - 0.12, z, 0.15));
    parts.push(chunk(0.2, 0.18, 0.035, 'ironDark', 1.5, axle[1] - 0.09, z + side * 0.075, {radius: 0.012}));
    parts.push(roller(0.05, 0.07, 'iron', 1.5, axle[1], z + side * 0.12, 'z', 8));
    [0.88, 2.12].forEach((x) => parts.push(nail(x, 0.26, z + side * 0.075, 0.026)));
  });
  parts.push(roller(0.06, 1.2, 'ironDark', axle[0], axle[1], cz, 'z', 8));

  // Throwing arm, built along its length from the axle toward the tip: banded with iron, a hook standing out from
  // the front of the tip and the pin the counterweight hangs from at the short end
  const short = 0.32;
  const arm = group(
    chunk(0.17, 0.2, 0.9, 'woodLight', 0, -0.1, 0.05, {radius: 0.03}),
    chunk(0.13, 0.15, 0.74, 'woodLight', 0, -0.075, 0.83, {radius: 0.026}),
    chunk(0.11, 0.14, 0.012, 'woodCut', 0, -0.07, -0.4, {radius: 0}),
    chunk(0.09, 0.11, 0.012, 'woodCut', 0, -0.055, 1.2, {radius: 0}),
    ...[-short, -0.12, 0.12, 0.48, 0.84, 1.13].map((at) => {
      const thick = at > 0.49 ? 0.15 : 0.2;
      return chunk(thick + 0.004, thick + 0.034, 0.075, 'ironDark', 0, -thick / 2 - 0.017, at, {radius: 0.012});
    }),
    chunk(0.05, 0.14, 0.05, 'ironDark', 0, -0.21, 1.13, {radius: 0.012}),
    roller(0.036, 0.78, 'ironDark', 0, 0, -short, 'x', 6),
  );
  arm.position.set(...axle);
  arm.lookAt(...tip);
  parts.push(arm);

  // Counterweight: a box of blue planks strapped with iron and heaped with stones, hung from the pin just clear of
  // the base
  const reach = Math.hypot(tip[0] - axle[0], tip[1] - axle[1]);
  const lean = [(tip[0] - axle[0]) / reach, (tip[1] - axle[1]) / reach];
  const pin: Point = [axle[0] - lean[0] * short, axle[1] - lean[1] * short, cz];
  const wide = 0.6;
  const tall = 0.42;
  const floor = 0.37;
  parts.push(chunk(wide - 0.07, tall - 0.03, wide - 0.07, shade('timberDark', -0.1), pin[0], floor, cz, {radius: 0}));
  [0, 1, 2, 3].forEach((quarter) => {
    const side: Object3D[] = [];
    for (let index = 0; index < 4; index += 1) {
      side.push(
        chunk(
          wide / 4 - 0.008,
          tall,
          0.05,
          {color: BLUE, drift: 0.05, mottle: 0.08},
          (index - 1.5) * (wide / 4),
          0,
          wide / 2 - 0.025,
          {radius: 0.012, salt: seed + quarter * 4 + index},
        ),
      );
    }
    [0.06, 0.3].forEach((at) => {
      const up = at + (quarter % 2) * 0.005;
      side.push(chunk(wide + 0.04, 0.06, 0.024, 'ironDark', 0, up, wide / 2 + 0.008, {radius: 0}));
      [-0.2, 0.2].forEach((across) => side.push(nail(across, up + 0.03, wide / 2 + 0.022, 0.022, 'iron')));
    });
    parts.push(facing(pin[0], floor, cz, quarter, ...side));
  });
  [
    [0, 0, 0.13],
    [0.15, 0.12, 0.1],
    [-0.14, 0.13, 0.1],
    [0.13, -0.14, 0.11],
    [-0.13, -0.13, 0.1],
    [0.1, 0, 0.1],
  ].forEach(([dx, dz, radius], index) =>
    parts.push(shot(radius, pin[0] + dx, floor + tall - 0.14 + (index === 5 ? 0.09 : 0), cz + dz, seed + index + 20)),
  );
  [-1, 1].forEach((side) =>
    parts.push(
      beam(
        0.07,
        'ironDark',
        [pin[0], pin[1] + 0.04, cz + side * 0.345],
        [pin[0], floor + tall - 0.14, cz + side * 0.345],
        {
          depth: 0.03,
          radius: 0.008,
        },
      ),
    ),
  );

  // Sling: two ropes hanging from the hook, an empty leather pouch dangling between them
  const hook: Point = [axle[0] + lean[0] * 1.13 + lean[1] * 0.19, axle[1] + lean[1] * 1.13 - lean[0] * 0.19, cz];
  const pouch: Point = [hook[0] + 0.05, hook[1] - 0.4, cz];
  [-1, 1].forEach((side) =>
    parts.push(
      beam(0.04, 'rope', [hook[0], hook[1], cz + side * 0.02], [pouch[0], pouch[1] + 0.06, cz + side * 0.11], {
        radius: 0,
      }),
    ),
  );
  parts.push(chunk(0.1, 0.07, 0.28, 'leather', pouch[0], pouch[1], cz, {radius: 0.022}));
  parts.push(chunk(0.08, 0.06, 0.16, 'leather', pouch[0], pouch[1] - 0.04, cz, {radius: 0.02}));

  // Winch at the back: a drum on two posts with a handspike cross at each end, its rope and hook lying slack in the
  // trough
  [-1, 1].forEach((side) => {
    const z = cz + side * 0.55;
    parts.push(post(0.13, 0.42, 'timber', 0.52, 0.17, z, 0.15));
    parts.push(beam(0.05, 'woodLight', [0.52, 0.27, z + side * 0.2], [0.52, 0.69, z + side * 0.2], {radius: 0.01}));
    parts.push(beam(0.05, 'woodLight', [0.31, 0.48, z + side * 0.2], [0.73, 0.48, z + side * 0.2], {radius: 0.01}));
    parts.push(roller(0.085, 0.05, 'ironDark', 0.52, 0.48, z + side * 0.2, 'z', 8));
  });
  parts.push(roller(0.06, 1.56, 'timberDark', 0.52, 0.48, cz, 'z', 8));
  parts.push(roller(0.09, 0.36, 'rope', 0.52, 0.48, cz, 'z', 8));
  parts.push(beam(0.03, 'rope', [0.58, 0.5, cz], [0.9, 0.36, cz], {radius: 0}));
  parts.push(chunk(0.09, 0.03, 0.05, 'ironDark', 0.94, 0.34, cz, {radius: 0.008, seat: true}));

  // A stack of shot, a coil of rope, a mallet for the trigger and the country's pennant on a bearing block
  parts.push(shotPile(0.14, 2.5, 2.56, seed));
  parts.push(shot(0.12, 2.74, 0.01, 2.24, seed + 5));
  parts.push(coil(2.56, 0.012, 0.5, 0.12));
  parts.push(mallet(0.66, 2.62, 0.5));
  parts.push(pennant(color, 1.5, axle[1] + 0.12, cz + 0.55, 0.5));
  return group(...parts);
};

// A bombard: a huge gun of iron staves bound with brass hoops, laid on a timber cradle over a plank platform and
// butted against a braced backstop, aimed along +x. Stone shot, powder casks with red bands, a rammer and a
// smouldering linstock stand ready beside it.
export const bombard: ModelBuilder = ({color, seed}) => {
  const gz = 1.3;
  const floor = 0.06;
  const breech: Point = [0.75, 0.53, gz];
  const tilt = 0.1;
  // How high the underside of the barrel is at x
  const belly = (x: number) => breech[1] + (x - breech[0]) * Math.tan(tilt) - 0.31;
  const parts: Object3D[] = [trampled(1.5, 1.5, 1.38, 1.3, seed)];
  [
    [0.2, 0.3],
    [2.84, 0.5],
    [0.16, 2.2],
    [2.86, 2.84],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));

  // Platform of planks laid across the line of fire
  for (let index = 0; index < 12; index += 1) {
    const long = 1.36 + (hash(seed, index, 3) - 0.5) * 0.08;
    parts.push(
      chunk(0.19, 0.05, long, 'woodLight', 0.4 + index * 0.2, 0.012, gz, {
        radius: 0.012,
        salt: seed + index,
        seat: true,
      }),
    );
  }

  // Cradle: two heavy cheeks beside the barrel and chocks of rising height under it
  [-1, 1].forEach((side) => {
    parts.push(balk(1.84, 0.22, 0.17, 'timber', 1.68, floor, gz + side * 0.4, 'x'));
    [1.0, 1.68, 2.36].forEach((x) => parts.push(nail(x, floor + 0.14, gz + side * 0.49, 0.028)));
  });
  [1.0, 1.62, 2.24].forEach((x, index) =>
    parts.push(balk(0.98, belly(x) - floor + 0.03, 0.17, index % 2 ? 'timber' : 'timberDark', x, floor, gz, 'z')),
  );

  // Backstop: baulks stacked against two posts sunk in the ground, each propped from behind
  [0, 1, 2].forEach((index) =>
    parts.push(balk(1.2, 0.2, 0.2, index % 2 ? 'timberDark' : 'timber', 0.6, floor + index * 0.196, gz, 'z')),
  );
  [-1, 1].forEach((side) => {
    const z = gz + side * 0.4;
    parts.push(post(0.18, 0.88, 'timberDark', 0.42, 0, z));
    parts.push(spar(0.12, 'timber', [0.36, 0.76, z], [0.08, 0.06, z]));
    parts.push(chunk(0.1, 0.17, 0.12, 'timberDark', 0.08, 0, z + side * 0.115, {radius: 0.02}));
    [0.16, 0.36, 0.55].forEach((up) => parts.push(nail(0.705, floor + up, z, 0.026)));
  });

  // The gun, built along its length from the breech: a powder chamber, a barrel of staves, hoops and a muzzle ring
  const gun: Object3D[] = [
    roller(0.215, 0.52, {color: 'ironDark', mottle: 0.08}, 0.26, 0, 0, 'x', 12),
    roller(0.17, 0.05, 'iron', -0.02, 0, 0, 'x', 10),
    roller(0.275, 1.42, shade('ironDark', -0.06), 1.22, 0, 0, 'x', 12),
    hoop(0.2, 0.3, 0.02, 'ironDark', 1.955, 0, 0, 'x', 12),
    roller(0.2, 0.02, 'oil', 1.93, 0, 0, 'x', 12),
    cylinder(0.035, 0.05, 'brass', 0.3, 0.2, 0, {segments: 6}),
  ];
  for (let index = 0; index < 12; index += 1) {
    const stave = group(
      chunk(1.45, 0.045, 0.158, {color: shade('ironDark', 0.05), drift: 0.05, mottle: 0.1}, 1.225, 0.262, 0, {
        radius: 0.014,
        salt: seed + index,
      }),
    );
    stave.rotation.x = (index / 12) * Math.PI * 2;
    gun.push(stave);
  }
  [0.04, 0.26, 0.47].forEach((x) => gun.push(hoop(0.21, 0.245, 0.07, 'brass', x, 0, 0, 'x', 12)));
  [0.56, 0.84, 1.12, 1.4, 1.68].forEach((x) => gun.push(hoop(0.3, 0.335, 0.075, 'brass', x, 0, 0, 'x', 14)));
  gun.push(hoop(0.28, 0.355, 0.1, 'brass', 1.9, 0, 0, 'x', 14));
  [0.98, 1.54].forEach((x) => {
    const loop = new TorusGeometry(0.06, 0.02, 4, 8);
    loop.deleteAttribute('uv');
    gun.push(part(loop, 'ironDark', x, 0.33, 0));
  });
  const aimed = group(...gun);
  aimed.position.set(...breech);
  aimed.rotation.z = tilt;
  parts.push(aimed);

  // Stone shot and powder casks
  parts.push(shotPile(0.17, 2.46, 2.5, seed));
  parts.push(shot(0.17, 2.74, 0.01, 2.14, seed + 6));
  parts.push(cask(0.14, 0.34, 0.5, 0.012, 2.42, 'red'));
  parts.push(cask(0.13, 0.3, 0.8, 0.012, 2.64, 'red'));
  parts.push(cask(0.13, 0.3, 0.36, 0.012, 2.72, 'red'));

  // Rammer leaning on the backstop: a pole with a block at its foot and a sheepskin sponge at its head
  const foot: Point = [1.26, 0.07, 2.34];
  const head: Point = [0.5, 0.98, 1.86];
  const along = (share: number): Point => [
    foot[0] + (head[0] - foot[0]) * share,
    foot[1] + (head[1] - foot[1]) * share,
    foot[2] + (head[2] - foot[2]) * share,
  ];
  parts.push(beam(0.05, 'woodLight', foot, head, {radius: 0.012}));
  parts.push(beam(0.13, 'timber', foot, along(0.1), {radius: 0.03}));
  parts.push(beam(0.17, {color: 'cloth', mottle: 0.1}, along(0.82), along(1.02), {radius: 0.05}));

  // Linstock stuck in the ground with its match smouldering, a bucket of water, a coil of rope and the pennant
  parts.push(beam(0.045, 'timber', [1.74, 0, 2.66], [1.8, 0.66, 2.62], {radius: 0.01}));
  parts.push(beam(0.035, 'ironDark', [1.8, 0.64, 2.62], [1.9, 0.78, 2.6], {radius: 0}));
  parts.push(blob(0.04, 0.04, 0.04, 'fire', 1.91, 0.8, 2.6, 0));
  parts.push(animated('puff', 1.91, 0.86, 2.6, blob(0.04, 0.035, 0.04, '#e3ddd2', 0, 0, 0, 0)));
  parts.push(bucket(1.2, 0.012, 2.7));
  parts.push(coil(2.5, 0.012, 0.4, 0.12));
  parts.push(pennant(color, 0.42, 0.86, gz - 0.4, 0.62));
  return group(...parts);
};
