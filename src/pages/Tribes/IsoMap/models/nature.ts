// Terrain dressing: small, still props that make each kind of plot tile read at a glance, painted by the same hand as
// the buildings: chunky storybook trees, soft-edged boulders, fat tufts and bright little flowers. Each terrain has a
// few variants, nudged in size and placement by the seed. Every prop stays clear of the tile edges and leaves most of
// the ground showing, so the plot scene can turn any tile a quarter and a field of them still reads as texture rather
// than a pattern. A variant is baked once and drawn on many tiles, so each keeps to a few hundred triangles and to
// the one painted material.

import {BufferAttribute, BufferGeometry, ConeGeometry, IcosahedronGeometry, Object3D} from 'three';

import {
  beam,
  blob,
  chunk,
  cone,
  cylinder,
  group,
  hash,
  Hex,
  jitter,
  ModelBuilder,
  Paint,
  part,
  roller,
  shade,
  Surface,
  Wash,
} from './kit';

type Color = Hex | Paint;
type Vector = [number, number, number];

// Colours the paint box has no name for
const BIRCH: Hex = '#ece3cf';
const CANE: Hex = '#6d4038';
const ICE_DEEP: Hex = '#8fc7e2';
const MOSS: Hex = '#6f9a45';
const OIL_SHEEN: Hex = '#262c38';
const ORE_BRIGHT: Hex = '#f4ad5a';
const ROCK: Hex = '#a89b84';
const ROCK_DARK: Hex = '#83786a';
const ROCK_GREY: Hex = '#8f8c84';
const ROCK_LIGHT: Hex = '#bbae95';
const SCRUB: Hex = '#7d9a4a';
const SHEEN: Hex = '#74809a';
const SLATE: Hex = '#5a5b5e';
const SNOW_SHADE: Hex = '#c9dfec';
const STAIN: Hex = '#5b4632';

// A stable value between `from` and `to` for this seed
const between = (seed: number, salt: number, from: number, to: number) => from + jitter(seed, salt) * (to - from);

// Parts built around the origin, moved to (x, z) and turned by any angle, for things that lie askew on their tile
const turned = (x: number, z: number, angle: number, ...children: Object3D[]) => {
  const pivot = group(...children);
  pivot.position.set(x, 0, z);
  pivot.rotation.y = angle;
  return pivot;
};

// A geometry of separate flat faces from corners listed three to a face
const faces = (corners: ArrayLike<number>) => {
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(Float32Array.from(corners), 3));
  geometry.computeVertexNormals();
  return geometry;
};

// The corners of a ball of twenty flat faces, three to a face
let ball: Float32Array | null = null;

const ballCorners = () => {
  if (!ball) {
    const source = new IcosahedronGeometry(1, 0);
    ball = Float32Array.from(source.getAttribute('position').array);
    source.dispose();
  }
  return ball;
};

// One face of a lump, drawn again a hair above it, for a face of another colour
const overlay = (target: number[], corners: Float32Array, face: number) => {
  const [ax, ay, az, bx, by, bz, cx, cy, cz] = Array.from(corners.subarray(face, face + 9));
  const nx = (by - ay) * (cz - az) - (bz - az) * (cy - ay);
  const ny = (bz - az) * (cx - ax) - (bx - ax) * (cz - az);
  const nz = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
  const length = Math.hypot(nx, ny, nz) || 1;
  const lift = [(nx / length) * 0.003, (ny / length) * 0.003, (nz / length) * 0.003];
  for (let corner = 0; corner < 9; corner += 1) target.push(corners[face + corner] + lift[corner % 3]);
};

interface CragOptions {
  // A few upward faces painted this colour, as light catching them
  glint?: Color;
  // How far the corners are knocked out of round, as a share of the radius
  knock?: number;
  salt?: number;
  // How much of the lump is below ground, as a share of its height
  sink?: number;
}

// An angular lump standing on (x, y, z): a ball of twenty flat faces with its corners knocked out of round and its
// foot cut off level. Coal, ore and other broken stone.
const crag = (
  rx: number,
  ry: number,
  rz: number,
  surface: Surface,
  x: number,
  y: number,
  z: number,
  {glint, knock = 0.22, salt = 0, sink = 0.35}: CragOptions = {},
) => {
  const source = ballCorners();
  const corners = new Float32Array(source.length);
  for (let at = 0; at < source.length; at += 3) {
    const noise = hash(
      Math.round(source[at] * 40),
      Math.round(source[at + 1] * 40),
      Math.round(source[at + 2] * 40),
      salt,
    );
    const push = 1 + (noise - 0.5) * 2 * knock;
    corners[at] = source[at] * push * rx;
    corners[at + 1] = (Math.max(source[at + 1] * push, -sink) + sink) * ry;
    corners[at + 2] = source[at + 2] * push * rz;
  }
  const body = part(faces(corners), surface, x, y, z, salt);
  if (!glint) return body;
  const lit: number[] = [];
  for (let face = 0; face < source.length; face += 9) {
    const up = (source[face + 1] + source[face + 4] + source[face + 7]) / 3;
    if (up > 0 && hash(face, salt, 17) < 0.3) overlay(lit, corners, face);
  }
  return lit.length ? group(body, part(faces(lit), {color: glint, mottle: 0.05}, x, y, z, salt + 1)) : body;
};

interface BoulderOptions {
  paint?: Color;
  // How far it leans off level, in radians
  tip?: number;
  turn?: number;
  y?: number;
}

// Field stone is painted a shade deeper than building stone, so a boulder holds its own on pale ground, and lightens
// toward its top
const fieldStone = (color: Color): Wash => ({color, drift: 0.05, mottle: 0.07, rise: 0.15});

// A boulder: a block with deeply cut edges, turned, tipped a little and part sunk in the ground
const boulder = (
  w: number,
  h: number,
  d: number,
  x: number,
  z: number,
  salt: number,
  {paint = ROCK, tip = 0, turn = 0, y = 0}: BoulderOptions = {},
) => {
  const mesh = chunk(w, h, d, fieldStone(paint), x, y - h * 0.16, z, {
    radius: Math.min(w, h, d) * 0.36,
    salt,
    turn,
  });
  mesh.rotation.z = tip;
  mesh.rotation.x = tip * 0.6;
  return mesh;
};

// A boulder with a seam through it: two blocks, the upper one smaller and askew, with a layer of coal or ore showing
// in the groove between them
const seamed = (
  w: number,
  h: number,
  d: number,
  x: number,
  z: number,
  salt: number,
  seam: Color,
  {paint = ROCK, tip = 0, turn = 0}: BoulderOptions = {},
) => {
  const lower = h * 0.58;
  const band = h * 0.07;
  const pivot = group(
    chunk(w, lower, d, fieldStone(paint), 0, -h * 0.14, 0, {radius: Math.min(w, lower, d) * 0.36, salt}),
    chunk(w * 0.9, band + 0.03, d * 0.9, {color: seam, mottle: 0.1}, 0, lower - h * 0.14 - 0.015, 0, {
      radius: 0.012,
      salt: salt + 1,
      turn: 0.1,
    }),
    chunk(w * 0.84, h * 0.4, d * 0.86, fieldStone(paint), w * 0.03, lower + band - h * 0.14, -d * 0.02, {
      radius: Math.min(w, h * 0.4, d) * 0.36,
      salt: salt + 2,
      turn: 0.22,
    }),
  );
  pivot.position.set(x, 0, z);
  pivot.rotation.set(tip * 0.6, turn, tip);
  return pivot;
};

// A pebble lying on the ground
const pebble = (x: number, z: number, size: number, salt: number, paint: Color = 'stone') =>
  chunk(size, size * 0.6, size * 0.8, paint, x, 0, z, {
    radius: size * 0.24,
    salt,
    seat: true,
    turn: hash(salt, 5) * 3,
  });

interface BlotOptions {
  // Leaves one wedge out, as a lily pad has
  notch?: boolean;
  points?: number;
  // How far the outline strays from round, as a share of the radius
  ragged?: number;
  salt?: number;
}

// A flat blot lying at height y around (x, z): a pool, a stain, a ring of foam, a lily pad, the cut top of a stump.
// Its rim leans outward a little so the edge shades softly.
const blot = (
  radius: number,
  surface: Surface,
  x: number,
  y: number,
  z: number,
  {notch = false, points = 9, ragged = 0, salt = 0}: BlotOptions = {},
) => {
  const positions = [0, 0, 0];
  const normals = [0, 1, 0];
  const index: number[] = [];
  for (let point = 0; point < points; point += 1) {
    const angle = (point / points) * Math.PI * 2;
    const reach = radius * (1 + (hash(point, points, salt) - 0.5) * 2 * ragged);
    positions.push(Math.sin(angle) * reach, 0, Math.cos(angle) * reach);
    normals.push(Math.sin(angle) * 0.34, 0.94, Math.cos(angle) * 0.34);
    if (!notch || point < points - 1) index.push(0, 1 + point, 1 + ((point + 1) % points));
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setAttribute('normal', new BufferAttribute(new Float32Array(normals), 3));
  geometry.setIndex(index);
  return part(geometry, surface, x, y, z, salt);
};

// One chunky blade rooted at (x, z): a flattened spike `h` tall that leans `lean` radians toward `spin`
const blade = (x: number, z: number, h: number, paint: Color, spin: number, lean: number, wide = 0.032) => {
  const mesh = cone(wide, h, paint, x, -0.008, z, 4);
  mesh.rotation.set(0, spin, -lean);
  mesh.scale.x = 0.55;
  return mesh;
};

// A point `along` the length of such a blade
const bladePoint = (x: number, z: number, h: number, spin: number, lean: number, along = 1): Vector => [
  x + Math.sin(lean) * Math.cos(spin) * h * along,
  Math.cos(lean) * h * along - 0.008,
  z - Math.sin(lean) * Math.sin(spin) * h * along,
];

// A tuft of grass, fern or dry stems: one tall blade with shorter ones splayed around it
const tuft = (
  x: number,
  z: number,
  h: number,
  paint: Color = 'foliage',
  spin = 0,
  blades = 5,
  splay = 0.5,
  wide = 0.032,
) =>
  group(
    blade(x, z, h, paint, spin, splay * 0.24, wide),
    ...Array.from({length: blades - 1}, (_, index) => {
      const angle = spin + 0.7 + (index / (blades - 1)) * Math.PI * 2;
      const tall = h * (0.6 + hash(index, blades, spin) * 0.3);
      return blade(
        x + Math.cos(angle) * 0.016,
        z - Math.sin(angle) * 0.016,
        tall,
        paint,
        angle,
        splay * (0.8 + hash(index, 7) * 0.4),
        wide,
      );
    }),
  );

// A tall stem with a fat head near its tip: a reed's cattail or a seeding grass
const stalk = (x: number, z: number, h: number, paint: Color, head: Color, spin: number, lean: number, size = 0.03) => {
  const [hx, hy, hz] = bladePoint(x, z, h, spin, lean, 0.86);
  return [blade(x, z, h, paint, spin, lean, 0.026), blob(size, size * 2, size, head, hx, hy, hz, 0)];
};

// A flower: a stem carrying a round head with a centre of another colour
const bloom = (x: number, z: number, tall: number, paint: Color, size = 0.05, eye: Color = 'gold') => [
  cone(0.016, tall, 'foliageDark', x, 0, z, 3),
  blob(size, size * 0.62, size, {color: paint, mottle: 0.04}, x, tall, z, 0),
  blob(size * 0.45, size * 0.4, size * 0.45, eye, x, tall + size * 0.38, z, 0),
];

// A flower spike: a stem hung with bells that shrink toward its tip
const spire = (x: number, z: number, tall: number, paint: Color) => [
  cone(0.02, tall, 'foliageDark', x, 0, z, 3),
  blob(0.044, 0.04, 0.044, {color: paint, mottle: 0.04}, x, tall * 0.42, z, 0),
  blob(0.037, 0.038, 0.037, {color: paint, mottle: 0.04}, x, tall * 0.68, z, 0),
  blob(0.028, 0.036, 0.028, {color: paint, mottle: 0.04}, x, tall * 0.93, z, 0),
];

// Small round things studded over the upper part of a ball around (x, y, z): fruit in a crown, berries on a bush,
// blossom on a shrub
const studs = (
  count: number,
  size: number,
  paint: Color,
  x: number,
  y: number,
  z: number,
  rx: number,
  ry: number,
  rz: number,
  salt = 0,
) =>
  Array.from({length: count}, (_, index) => {
    const up = 0.08 + (0.74 * (index + 0.5)) / count;
    const ring = Math.sqrt(1 - up * up);
    const angle = index * 2.4 + salt * 1.7;
    return blob(
      size,
      size,
      size,
      {color: paint, mottle: 0.04},
      x + Math.cos(angle) * ring * rx,
      y + up * ry,
      z + Math.sin(angle) * ring * rz,
      0,
    );
  });

// A fat trunk standing on (x, z), tapering toward the crown
const trunk = (x: number, z: number, radius: number, h: number, paint: Color = 'trunk') =>
  cylinder(radius * 1.2, h, paint, x, 0, z, {segments: 7, top: 0.52});

// A crown as clumps of leaves, each [across, up, along, size] in shares of the crown's radius, with its paint
type Clump = [number, number, number, number, Color];

// A round crown: a big heart, darker clumps low on its sides and the lightest on top
const ROUND: Clump[] = [
  [0, 0, 0, 1, 'foliage'],
  [-0.66, -0.26, 0.3, 0.64, 'foliageDark'],
  [0.6, -0.3, -0.34, 0.68, 'foliageDark'],
  [0.34, -0.1, 0.62, 0.58, 'foliage'],
  [-0.14, 0.56, 0.16, 0.66, 'foliageLight'],
];

// A tall crown: clumps climbing into an oval, yellowing toward the top
const TALL: Clump[] = [
  [0, -0.5, 0, 0.9, 'foliage'],
  [0.52, -0.1, 0.3, 0.66, 'foliageLight'],
  [-0.48, 0.2, -0.3, 0.7, 'foliage'],
  [0.12, 0.64, -0.1, 0.72, 'foliageLight'],
  [-0.1, 1.22, 0.1, 0.5, 'crop'],
];

// A small crown for a fruit tree or a sapling
const SMALL: Clump[] = [
  [0, 0, 0, 1, 'foliage'],
  [-0.6, -0.2, 0.34, 0.66, 'foliageDark'],
  [0.56, -0.16, -0.3, 0.7, 'foliage'],
  [0.06, 0.52, 0.1, 0.68, 'foliageLight'],
];

const crown = (x: number, y: number, z: number, radius: number, clumps: Clump[], spin = 0) =>
  clumps.map(([across, up, along, size, paint]) =>
    blob(
      radius * size,
      radius * size * 0.86,
      radius * size,
      paint,
      x + (across * Math.cos(spin) - along * Math.sin(spin)) * radius,
      y + up * radius,
      z + (across * Math.sin(spin) + along * Math.cos(spin)) * radius,
    ),
  );

// A broadleaf tree `h` tall: a fat trunk under a crown of overlapping clumps
const broadleaf = (x: number, z: number, h: number, clumps: Clump[] = ROUND, spin = 0, spread = 0.3) => [
  trunk(x, z, h * 0.085, h * 0.5),
  ...crown(x, h * 0.64, z, h * spread, clumps, spin),
];

// A pine tier's line from tip to hem as [share of its reach, share of its height]: a bell that swells and then droops
const BELL = [
  [0.46, 0.52],
  [0.84, 0.17],
  [1, 0],
];

// One tier of a pine standing on (x, y, z): a bell of boughs whose hem droops at every other point. `reach` is how
// far the hem stands out and `h` the height from hem to tip.
const skirt = (reach: number, h: number, surface: Surface, x: number, y: number, z: number, points = 8, salt = 0) => {
  const positions = [0, h, 0];
  const ringAt = (out: number, level: number, droop: number) => {
    for (let point = 0; point < points; point += 1) {
      const angle = (point / points) * Math.PI * 2 + salt;
      const hangs = point % 2 === 0;
      const radius = reach * out * (hangs ? 1 : 1 - droop);
      positions.push(Math.cos(angle) * radius, h * (level + (hangs ? 0 : droop)), Math.sin(angle) * radius);
    }
  };
  BELL.forEach(([out, level], ring) => ringAt(out, level, ring === BELL.length - 1 ? 0.08 : 0));
  // The underside, with corners of its own so it does not drag the hem's shading down
  const under = positions.length / 3;
  positions.push(0, h * 0.08, 0);
  ringAt(1, 0, 0.08);
  const index: number[] = [];
  for (let point = 0; point < points; point += 1) {
    const next = (point + 1) % points;
    index.push(0, 1 + next, 1 + point);
    for (let ring = 0; ring < BELL.length - 1; ring += 1) {
      const upper = 1 + ring * points;
      const lower = upper + points;
      index.push(upper + point, upper + next, lower + point, upper + next, lower + next, lower + point);
    }
    index.push(under, under + 1 + point, under + 1 + next);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  geometry.setIndex(index);
  geometry.computeVertexNormals();
  return part(geometry, surface, x, y, z, Math.round(salt * 10));
};

// A pine `h` tall: a trunk showing under tiers of drooping boughs, each tier lighter than the one below and lightest
// at its tips. With `snow` each tier wears a cap of snow that stops short of its hem.
const pine = (x: number, z: number, h: number, tiers = 4, snow = false) => {
  const parts: Object3D[] = [cylinder(h * 0.065, h * 0.34, 'trunk', x, 0, z, {segments: 6, top: 0.7})];
  for (let tier = 0; tier < tiers; tier += 1) {
    const share = tier / (tiers - 1);
    const reach = h * (0.3 - 0.17 * share);
    const base = h * (0.2 + 0.48 * share);
    const tall = h * (0.36 - 0.04 * share);
    const needles = {color: shade('pine', -0.02 + 0.05 * share), mottle: 0.07, rise: -0.16};
    parts.push(skirt(reach, tall, needles, x, base, z, 8, tier * 0.4));
    if (snow) parts.push(skirt(reach * 0.8, tall * 0.7, 'snow', x, base + tall * 0.3 + 0.014, z, 8, tier * 0.4));
  }
  return parts;
};

// A fern: fronds splayed low around one root
const fern = (x: number, z: number, h: number, spin = 0) => tuft(x, z, h, 'foliageDark', spin, 6, 1, 0.046);

// A toadstool: a pale stalk under a red cap with white spots
const toadstool = (x: number, z: number, h: number, cap: Color = 'petalRed') => [
  cylinder(h * 0.2, h * 0.7, 'cloth', x, 0, z, {segments: 5, top: 0.75}),
  blob(h * 0.6, h * 0.4, h * 0.6, {color: cap, mottle: 0.04}, x, h * 0.74, z, 1),
  blob(h * 0.14, h * 0.1, h * 0.14, 'petalWhite', x + h * 0.26, h * 1.02, z + h * 0.18, 0),
  blob(h * 0.12, h * 0.09, h * 0.12, 'petalWhite', x - h * 0.3, h * 0.98, z - h * 0.08, 0),
];

// A felled stump: bark flaring into roots under a pale cut top with a darker ring and a pale heart
const stump = (x: number, z: number, radius: number, h: number) => [
  cylinder(radius, h, 'trunk', x, 0, z, {segments: 7, top: 0.84}),
  cylinder(radius * 1.45, h * 0.42, 'trunk', x, 0, z, {segments: 7, top: 0.6}),
  blot(radius * 0.74, 'woodCut', x, h + 0.004, z, {points: 7}),
  blot(radius * 0.5, 'woodLight', x, h + 0.008, z, {points: 7}),
  blot(radius * 0.24, 'woodCut', x, h + 0.012, z, {points: 7}),
];

// A fallen log lying along x through the origin: a slightly longer pale core pokes out of the bark at both ends
const log = (radius: number, length: number, bark: Color = 'trunk') => [
  roller(radius, length, bark, 0, radius * 0.86, 0, 'x', 7),
  roller(radius * 0.72, length + 0.024, 'woodCut', 0, radius * 0.86, 0, 'x', 7),
];

// A round bush: a heart, a darker clump low on one side and a lighter one on top
const bush = (x: number, z: number, radius: number, spin = 0) =>
  crown(x, radius * 0.62, z, radius, SMALL.slice(0, 2).concat([[0.2, 0.46, 0.2, 0.66, 'foliageLight']]), spin);

// Grass: tufts of long grass, a daisy and a pebble
const grassTufts: ModelBuilder = ({seed}) => {
  const x = between(seed, 1, 0.26, 0.48);
  const z = between(seed, 2, 0.32, 0.58);
  return group(
    tuft(x, z, between(seed, 3, 0.17, 0.21), 'foliage', seed),
    tuft(x + 0.27, z - 0.1, 0.13, 'foliageLight', seed + 2, 4),
    ...bloom(x + 0.12, z + 0.2, 0.07, 'petalWhite'),
    pebble(x + 0.34, z + 0.18, 0.07, seed + 4),
  );
};

// Grass: a clump of daisies around one buttercup
const grassDaisies: ModelBuilder = ({seed}) => {
  const x = between(seed, 4, 0.38, 0.56);
  const z = between(seed, 5, 0.38, 0.56);
  return group(
    blot(0.17, 'foliage', x, 0.008, z, {ragged: 0.22, salt: seed}),
    blob(0.06, 0.03, 0.05, 'foliageLight', x + 0.02, 0.02, z + 0.02, 0),
    ...bloom(x - 0.1, z + 0.05, 0.09, 'petalWhite', 0.058),
    ...bloom(x + 0.08, z - 0.07, 0.12, 'petalWhite', 0.062),
    ...bloom(x + 0.05, z + 0.12, 0.07, 'petalWhite', 0.054),
    ...bloom(x - 0.04, z - 0.13, 0.08, 'petalYellow', 0.05, 'ember'),
    tuft(x + 0.26, z + 0.1, 0.13, 'foliageLight', seed, 4),
  );
};

// Grass: red poppies nodding at different heights over a leafy patch
const grassPoppies: ModelBuilder = ({seed}) => {
  const x = between(seed, 6, 0.38, 0.58);
  const z = between(seed, 7, 0.36, 0.54);
  return group(
    blot(0.15, 'foliage', x, 0.008, z, {ragged: 0.22, salt: seed}),
    blob(0.055, 0.03, 0.05, 'foliageDark', x - 0.02, 0.02, z + 0.01, 0),
    ...bloom(x - 0.07, z + 0.06, 0.14, 'petalRed', 0.062, 'ironDark'),
    ...bloom(x + 0.08, z - 0.03, 0.18, 'petalRed', 0.068, 'ironDark'),
    ...bloom(x + 0.03, z + 0.12, 0.09, 'petalRed', 0.058, 'ironDark'),
    ...bloom(x - 0.05, z - 0.11, 0.11, 'petalRed', 0.054, 'ironDark'),
    tuft(x - 0.22, z + 0.2, 0.15, 'foliage', seed, 4),
  );
};

// Grass: a low round bush hung with red berries, a tuft and a pebble
const grassBush: ModelBuilder = ({seed}) => {
  const x = between(seed, 8, 0.38, 0.55);
  const z = between(seed, 9, 0.38, 0.55);
  const radius = between(seed, 10, 0.15, 0.18);
  return group(
    ...bush(x, z, radius, seed),
    ...studs(6, 0.03, 'petalRed', x, radius * 0.62, z, radius * 1.02, radius * 0.9, radius * 1.02, seed),
    tuft(x + 0.27, z + 0.16, 0.13, 'foliageLight', seed, 4),
    pebble(x - 0.2, z + 0.24, 0.07, seed + 3),
  );
};

// Grass: a patch of clover in pink blossom
const grassClover: ModelBuilder = ({seed}) => {
  const x = between(seed, 11, 0.38, 0.6);
  const z = between(seed, 12, 0.38, 0.6);
  const leaves = [
    [-0.09, -0.04],
    [0.05, -0.1],
    [0.11, 0.03],
    [-0.02, 0.09],
    [-0.13, 0.08],
    [0.01, -0.01],
  ];
  return group(
    blot(0.19, 'foliage', x, 0.008, z, {points: 10, ragged: 0.2, salt: seed}),
    ...leaves.map(([dx, dz], index) =>
      blob(0.056, 0.024, 0.056, index % 2 ? 'foliageLight' : 'lawn', x + dx, 0.022, z + dz, 0),
    ),
    ...bloom(x - 0.07, z + 0.02, 0.06, 'petalPink', 0.046, 'petalWhite'),
    ...bloom(x + 0.07, z - 0.05, 0.075, 'petalPink', 0.05, 'petalWhite'),
    ...bloom(x + 0.03, z + 0.1, 0.055, 'petalPink', 0.044, 'petalWhite'),
    pebble(x + 0.24, z + 0.14, 0.06, seed + 2),
  );
};

// Grass: pink flower spikes over a scatter of buttercups
const grassSpires: ModelBuilder = ({seed}) => {
  const x = between(seed, 13, 0.34, 0.56);
  const z = between(seed, 14, 0.36, 0.58);
  return group(
    blob(0.07, 0.035, 0.06, 'foliage', x + 0.02, 0.02, z, 0),
    ...spire(x - 0.05, z + 0.02, 0.26, 'petalPink'),
    ...spire(x + 0.07, z - 0.05, 0.2, 'petalPink'),
    ...spire(x + 0.04, z + 0.1, 0.16, 'petalPink'),
    ...bloom(x + 0.22, z + 0.12, 0.06, 'petalYellow', 0.048, 'ember'),
    ...bloom(x + 0.27, z - 0.02, 0.05, 'petalYellow', 0.042, 'ember'),
    tuft(x - 0.2, z - 0.14, 0.14, 'foliageLight', seed, 4),
  );
};

// Forest: a broad old tree with a fern and a toadstool at its foot
const forestBroadleaf: ModelBuilder = ({seed}) => {
  const x = between(seed, 20, 0.46, 0.54);
  const z = between(seed, 21, 0.46, 0.54);
  return group(
    ...broadleaf(x, z, between(seed, 22, 0.9, 1), ROUND, seed * 1.7),
    fern(x + 0.26, z + 0.24, 0.13, seed),
    ...toadstool(x - 0.22, z + 0.25, 0.09),
  );
};

// Forest: a tall pine with a fern at its foot
const forestPine: ModelBuilder = ({seed}) => {
  const x = between(seed, 23, 0.44, 0.56);
  const z = between(seed, 24, 0.44, 0.56);
  return group(
    ...pine(x, z, between(seed, 25, 0.98, 1.08)),
    fern(x + 0.24, z + 0.26, 0.12, seed),
    pebble(x - 0.26, z + 0.22, 0.07, seed + 2, 'stone'),
  );
};

// Forest: an old pine and a young one
const forestPines: ModelBuilder = ({seed}) => {
  const x = between(seed, 26, 0.34, 0.4);
  const z = between(seed, 27, 0.34, 0.4);
  return group(
    ...pine(x, z, between(seed, 28, 0.86, 0.96)),
    ...pine(x + 0.34, z + 0.32, between(seed, 29, 0.5, 0.6), 3),
  );
};

// Forest: a pale-barked tree with a tall crown beside a small pine
const forestMixed: ModelBuilder = ({seed}) => {
  const x = between(seed, 30, 0.36, 0.42);
  const z = between(seed, 31, 0.38, 0.44);
  const h = between(seed, 32, 0.88, 0.98);
  return group(
    trunk(x, z, h * 0.065, h * 0.52, BIRCH),
    ...[0.1, 0.19, 0.27].map((level) =>
      cylinder(h * 0.078 * (1.04 - level * 0.92), h * 0.022, 'ironDark', x, h * level, z, {segments: 7}),
    ),
    ...crown(x, h * 0.62, z, h * 0.24, TALL, seed * 2.1),
    ...pine(x + 0.36, z + 0.3, between(seed, 33, 0.48, 0.56), 3),
  );
};

// Forest: a clearing with a felled stump, the log beside it, toadstools and a sapling
const forestClearing: ModelBuilder = ({seed}) => {
  const x = between(seed, 34, 0.3, 0.38);
  const z = between(seed, 35, 0.56, 0.64);
  return group(
    ...stump(x, z, 0.1, 0.13),
    turned(x + 0.3, z - 0.3, between(seed, 36, 0.3, 0.7), ...log(0.075, 0.4)),
    ...toadstool(x + 0.2, z + 0.12, 0.1),
    ...toadstool(x + 0.3, z + 0.2, 0.07),
    ...pine(x + 0.44, z - 0.02, between(seed, 37, 0.4, 0.46), 3),
    fern(x - 0.08, z - 0.24, 0.12, seed),
  );
};

// Forest: a fruit tree hung with red apples, one fallen in the grass
const forestFruit: ModelBuilder = ({seed}) => {
  const x = between(seed, 38, 0.44, 0.56);
  const z = between(seed, 39, 0.44, 0.56);
  const h = between(seed, 19, 0.74, 0.84);
  const radius = h * 0.31;
  return group(
    trunk(x, z, h * 0.085, h * 0.5),
    ...crown(x, h * 0.64, z, radius, SMALL, seed * 1.3),
    ...studs(7, 0.036, 'petalRed', x, h * 0.6, z, radius * 1.12, radius * 1.1, radius * 1.12, seed),
    blob(0.036, 0.034, 0.036, 'petalRed', x + 0.25, 0.03, z + 0.22, 0),
    tuft(x - 0.24, z + 0.24, 0.13, 'foliageDark', seed, 4),
  );
};

// Rock: a big boulder with smaller ones leaning on it
const rockBoulders: ModelBuilder = ({seed}) => {
  const x = between(seed, 40, 0.4, 0.5);
  const z = between(seed, 41, 0.4, 0.5);
  const size = between(seed, 42, 0.3, 0.36);
  return group(
    boulder(size, size * 0.8, size * 0.86, x, z, seed + 1, {tip: 0.1, turn: 0.4}),
    boulder(size * 0.6, size * 0.48, size * 0.56, x + size * 0.66, z + size * 0.36, seed + 2, {
      paint: ROCK_DARK,
      tip: -0.2,
      turn: 1.1,
    }),
    boulder(size * 0.42, size * 0.32, size * 0.42, x - size * 0.34, z + size * 0.66, seed + 3, {
      paint: ROCK_LIGHT,
      turn: 0.2,
    }),
    pebble(x + 0.06, z - size * 0.84, 0.07, seed + 4),
    tuft(x - size * 0.9, z + size * 0.2, 0.11, 'foliageDark', seed, 4),
  );
};

// Rock: a boulder split in two, its halves leaning apart over the rubble
const rockCracked: ModelBuilder = ({seed}) => {
  const x = between(seed, 43, 0.42, 0.56);
  const z = between(seed, 44, 0.42, 0.56);
  return group(
    boulder(0.2, 0.36, 0.3, x - 0.105, z, seed + 1, {tip: 0.14, turn: 0.1}),
    boulder(0.18, 0.3, 0.27, x + 0.1, z + 0.02, seed + 2, {paint: ROCK_LIGHT, tip: -0.16, turn: -0.08}),
    boulder(0.11, 0.09, 0.1, x + 0.03, z + 0.27, seed + 3, {paint: ROCK_DARK, turn: 0.7}),
    pebble(x + 0.24, z + 0.2, 0.06, seed + 4),
    pebble(x - 0.2, z + 0.24, 0.05, seed + 5, 'stone'),
  );
};

// Rock: a tor, flat boulders stacked one on another
const rockTor: ModelBuilder = ({seed}) => {
  const x = between(seed, 45, 0.4, 0.52);
  const z = between(seed, 46, 0.4, 0.52);
  return group(
    boulder(0.36, 0.2, 0.32, x, z, seed + 1, {turn: 0.3}),
    boulder(0.27, 0.16, 0.25, x - 0.02, z + 0.01, seed + 2, {paint: ROCK_LIGHT, tip: 0.07, turn: 0.9, y: 0.18}),
    boulder(0.17, 0.13, 0.16, x + 0.01, z - 0.01, seed + 3, {tip: -0.1, turn: 0.2, y: 0.32}),
    boulder(0.14, 0.1, 0.13, x + 0.25, z + 0.17, seed + 4, {paint: ROCK_DARK, turn: 1.3}),
    pebble(x - 0.14, z + 0.26, 0.06, seed + 5),
  );
};

// Rock: loose scree with a hardy tuft and one yellow flower
const rockScree: ModelBuilder = ({seed}) => {
  const x = between(seed, 48, 0.3, 0.44);
  const z = between(seed, 49, 0.3, 0.44);
  return group(
    boulder(0.17, 0.12, 0.15, x, z, seed + 1, {tip: 0.12, turn: 0.5}),
    boulder(0.13, 0.1, 0.12, x + 0.21, z + 0.07, seed + 2, {paint: ROCK_DARK, turn: 1.2}),
    boulder(0.12, 0.09, 0.11, x + 0.06, z + 0.23, seed + 3, {paint: ROCK_LIGHT, tip: -0.1, turn: 0.1}),
    pebble(x + 0.3, z + 0.28, 0.08, seed + 4, 'stone'),
    pebble(x - 0.1, z + 0.14, 0.055, seed + 5),
    pebble(x + 0.18, z - 0.14, 0.05, seed + 6, 'stoneGrey'),
    tuft(x + 0.36, z - 0.04, 0.13, 'foliageDark', seed, 4),
    ...bloom(x + 0.24, z + 0.42, 0.06, 'petalYellow', 0.04, 'ember'),
  );
};

// Rock: a low boulder under a cap of moss, with a fern in its lee
const rockMossy: ModelBuilder = ({seed}) => {
  const x = between(seed, 50, 0.42, 0.54);
  const z = between(seed, 51, 0.42, 0.54);
  return group(
    boulder(0.4, 0.24, 0.34, x, z, seed + 1, {paint: ROCK_GREY, tip: 0.06, turn: 0.35}),
    blob(0.13, 0.045, 0.11, 'foliageDark', x - 0.04, 0.2, z + 0.03),
    blob(0.07, 0.035, 0.06, MOSS, x - 0.11, 0.2, z + 0.09, 0),
    blob(0.06, 0.03, 0.055, MOSS, x + 0.1, 0.19, z - 0.06, 0),
    boulder(0.15, 0.11, 0.14, x + 0.25, z + 0.2, seed + 2, {paint: ROCK_DARK, turn: 1}),
    fern(x - 0.2, z + 0.27, 0.12, seed),
  );
};

// A lump of ore: rust orange with a bright face or two
const oreLump = (x: number, z: number, size: number, salt: number, paint: Color = 'ore', y = 0) =>
  crag(size, size * 0.8, size * 0.9, {color: paint, rise: 0.14}, x, y, z, {glint: ORE_BRIGHT, knock: 0.26, salt});

// Iron: a boulder streaked with rust, nuggets of ore at its foot
const ironBoulder: ModelBuilder = ({seed}) => {
  const x = between(seed, 60, 0.4, 0.5);
  const z = between(seed, 61, 0.4, 0.5);
  return group(
    seamed(0.38, 0.3, 0.33, x, z, seed + 1, 'ore', {paint: ROCK_DARK, tip: 0.1, turn: 0.4}),
    oreLump(x + 0.2, z + 0.02, 0.075, seed + 2, 'oreDark', 0.02),
    oreLump(x - 0.06, z + 0.19, 0.07, seed + 3, 'ore', 0.03),
    oreLump(x + 0.12, z + 0.3, 0.05, seed + 4),
    oreLump(x - 0.22, z + 0.22, 0.04, seed + 5, 'oreDark'),
    oreLump(x + 0.31, z + 0.18, 0.04, seed + 6),
  );
};

// Iron: a heap of rust ore lumps
const ironHeap: ModelBuilder = ({seed}) => {
  const x = between(seed, 62, 0.4, 0.55);
  const z = between(seed, 63, 0.4, 0.55);
  return group(
    oreLump(x - 0.08, z - 0.04, 0.11, seed + 1, 'oreDark'),
    oreLump(x + 0.09, z - 0.02, 0.1, seed + 2),
    oreLump(x, z + 0.11, 0.095, seed + 3),
    oreLump(x + 0.01, z + 0.02, 0.085, seed + 4, 'ore', 0.09),
    oreLump(x + 0.2, z + 0.14, 0.06, seed + 5, 'oreDark'),
    pebble(x - 0.2, z + 0.2, 0.07, seed + 6, 'stoneDark'),
    pebble(x + 0.26, z - 0.12, 0.055, seed + 7, 'stone'),
  );
};

// Iron: a cracked rock with ore showing in the split
const ironVein: ModelBuilder = ({seed}) => {
  const x = between(seed, 64, 0.42, 0.56);
  const z = between(seed, 65, 0.42, 0.56);
  return group(
    boulder(0.2, 0.34, 0.3, x - 0.12, z, seed + 1, {paint: ROCK_DARK, tip: 0.16, turn: 0.1}),
    boulder(0.18, 0.28, 0.27, x + 0.115, z + 0.02, seed + 2, {paint: ROCK_GREY, tip: -0.18, turn: -0.08}),
    crag(0.075, 0.16, 0.14, {color: 'ore', rise: 0.14}, x, 0, z + 0.02, {glint: ORE_BRIGHT, knock: 0.3, salt: seed}),
    oreLump(x + 0.06, z + 0.26, 0.055, seed + 4),
    oreLump(x - 0.12, z + 0.25, 0.04, seed + 5, 'oreDark'),
    pebble(x + 0.26, z + 0.18, 0.06, seed + 6, 'stoneDark'),
  );
};

// Iron: rust nuggets scattered around a small streaked rock
const ironNuggets: ModelBuilder = ({seed}) => {
  const x = between(seed, 66, 0.32, 0.44);
  const z = between(seed, 67, 0.32, 0.44);
  return group(
    seamed(0.22, 0.17, 0.2, x, z, seed + 1, 'oreDark', {paint: ROCK_GREY, tip: -0.1, turn: 0.9}),
    oreLump(x + 0.21, z + 0.05, 0.06, seed + 2),
    oreLump(x + 0.07, z + 0.22, 0.05, seed + 3, 'oreDark'),
    oreLump(x + 0.31, z + 0.26, 0.065, seed + 4),
    oreLump(x - 0.07, z + 0.33, 0.045, seed + 5),
    oreLump(x + 0.36, z - 0.06, 0.04, seed + 6, 'oreDark'),
  );
};

// A lump of coal: black and angular, with light caught on a face or two
const coalLump = (x: number, z: number, size: number, salt: number, y = 0) =>
  crag(size, size * 0.82, size * 0.9, {color: 'coal', rise: 0.3}, x, y, z, {glint: SHEEN, knock: 0.3, salt});

// Coal: a heap of black lumps
const coalHeap: ModelBuilder = ({seed}) => {
  const x = between(seed, 70, 0.4, 0.55);
  const z = between(seed, 71, 0.4, 0.55);
  return group(
    coalLump(x - 0.09, z - 0.04, 0.11, seed + 1),
    coalLump(x + 0.09, z - 0.03, 0.1, seed + 2),
    coalLump(x, z + 0.11, 0.1, seed + 3),
    coalLump(x + 0.01, z + 0.02, 0.085, seed + 4, 0.09),
    coalLump(x + 0.21, z + 0.14, 0.06, seed + 5),
    coalLump(x - 0.19, z + 0.17, 0.05, seed + 6),
    coalLump(x + 0.24, z - 0.14, 0.04, seed + 7),
  );
};

// Coal: a grey boulder with a black seam through it and coal broken out at its foot
const coalBoulder: ModelBuilder = ({seed}) => {
  const x = between(seed, 72, 0.4, 0.5);
  const z = between(seed, 73, 0.4, 0.5);
  return group(
    seamed(0.38, 0.3, 0.33, x, z, seed + 1, 'coal', {paint: SLATE, tip: 0.1, turn: 0.4}),
    coalLump(x - 0.13, z + 0.12, 0.07, seed + 6, 0.04),
    coalLump(x + 0.23, z + 0.12, 0.075, seed + 2),
    coalLump(x + 0.02, z + 0.27, 0.06, seed + 3),
    coalLump(x - 0.2, z + 0.2, 0.045, seed + 4),
    pebble(x + 0.28, z - 0.12, 0.06, seed + 5, 'stoneGrey'),
  );
};

// Coal: big black lumps tumbled together, small ones around them
const coalRocks: ModelBuilder = ({seed}) => {
  const x = between(seed, 74, 0.38, 0.5);
  const z = between(seed, 75, 0.38, 0.5);
  return group(
    coalLump(x, z, 0.13, seed + 1),
    coalLump(x + 0.19, z + 0.06, 0.11, seed + 2),
    coalLump(x + 0.07, z + 0.17, 0.095, seed + 6),
    coalLump(x + 0.09, z + 0.06, 0.08, seed + 7, 0.1),
    coalLump(x + 0.3, z + 0.26, 0.05, seed + 4),
    coalLump(x - 0.16, z + 0.2, 0.045, seed + 5),
    coalLump(x + 0.1, z - 0.2, 0.04, seed + 8),
  );
};

// Coal: a split rock with a black seam in the crack
const coalVein: ModelBuilder = ({seed}) => {
  const x = between(seed, 76, 0.42, 0.56);
  const z = between(seed, 77, 0.42, 0.56);
  return group(
    boulder(0.2, 0.34, 0.3, x - 0.12, z, seed + 1, {paint: SLATE, tip: 0.16, turn: 0.1}),
    boulder(0.18, 0.28, 0.27, x + 0.115, z + 0.02, seed + 2, {paint: ROCK_DARK, tip: -0.18, turn: -0.08}),
    crag(0.075, 0.16, 0.14, {color: 'coal', rise: 0.3}, x, 0, z + 0.02, {glint: SHEEN, knock: 0.3, salt: seed}),
    coalLump(x + 0.06, z + 0.26, 0.055, seed + 4),
    coalLump(x - 0.13, z + 0.25, 0.04, seed + 5),
    coalLump(x + 0.26, z + 0.16, 0.045, seed + 6),
  );
};

// A pool of oil on stained ground: the stain spreads wider than the oil, which carries a streak of sky
const oilPool = (x: number, z: number, radius: number, salt: number) => [
  blot(radius * 1.4, {color: STAIN, mottle: 0.1}, x, 0.006, z, {points: 10, ragged: 0.2, salt}),
  blot(radius, {color: OIL_SHEEN, mottle: 0.05, run: 0.5}, x, 0.011, z, {points: 10, ragged: 0.12, salt: salt + 1}),
  chunk(radius * 0.6, 0.004, radius * 0.14, SHEEN, x - radius * 0.2, 0.012, z + radius * 0.4, {
    radius: 0,
    turn: 0.5,
  }),
];

// A bubble swelling out of the oil, with a point of light on it
const bubble = (x: number, z: number, size: number) => [
  blob(size, size * 0.8, size, 'oil', x, 0.012, z, 1),
  blob(size * 0.26, size * 0.2, size * 0.26, SHEEN, x - size * 0.3, size * 0.62, z + size * 0.34, 0),
];

// A dead bush: bare twigs fanning up out of a low clump of dry straw
const deadBush = (x: number, z: number, h: number, spin: number) => [
  ...[0, 1, 2, 3, 4].map((twig) => {
    const [tx, ty, tz] = bladePoint(x, z, h * (1 - twig * 0.1), spin + twig * 1.7, 0.25 + twig * 0.16);
    return beam(0.026, 'timber', [x, 0, z], [tx, ty, tz], {radius: 0});
  }),
  tuft(x, z, h * 0.6, 'thatch', spin, 5, 1.1),
];

// Oil: a black seep spreading in lobes, a bubble rising
const oilSeep: ModelBuilder = ({seed}) => {
  const x = between(seed, 80, 0.38, 0.5);
  const z = between(seed, 81, 0.38, 0.5);
  return group(
    ...oilPool(x, z, 0.16, seed),
    ...oilPool(x + 0.17, z + 0.13, 0.1, seed + 3),
    ...bubble(x + 0.03, z - 0.04, 0.045),
    ...bubble(x + 0.16, z + 0.12, 0.028),
    tuft(x - 0.16, z + 0.26, 0.14, 'thatch', seed, 4),
  );
};

// Oil: a small pool beside a dead bush
const oilScrub: ModelBuilder = ({seed}) => {
  const x = between(seed, 82, 0.34, 0.46);
  const z = between(seed, 83, 0.36, 0.48);
  return group(
    ...oilPool(x, z, 0.13, seed),
    ...bubble(x + 0.02, z + 0.03, 0.03),
    ...deadBush(x + 0.3, z + 0.16, between(seed, 88, 0.22, 0.26), seed),
    pebble(x + 0.1, z + 0.32, 0.06, seed + 2, 'stoneDark'),
  );
};

// Oil: a dark rock with oil bubbling up in pools at its foot
const oilBubbles: ModelBuilder = ({seed}) => {
  const x = between(seed, 84, 0.36, 0.48);
  const z = between(seed, 85, 0.36, 0.48);
  return group(
    boulder(0.22, 0.17, 0.2, x - 0.1, z - 0.08, seed + 1, {paint: ROCK_DARK, tip: 0.1, turn: 0.5}),
    ...oilPool(x + 0.1, z + 0.12, 0.14, seed),
    ...bubble(x + 0.12, z + 0.1, 0.045),
    ...bubble(x + 0.03, z + 0.2, 0.03),
    ...bubble(x + 0.19, z + 0.18, 0.022),
  );
};

// Oil: a dead bush on soaked ground, a small puddle at the edge of the stain
const oilStain: ModelBuilder = ({seed}) => {
  const x = between(seed, 86, 0.36, 0.48);
  const z = between(seed, 87, 0.36, 0.48);
  return group(
    blot(0.2, {color: STAIN, mottle: 0.1}, x + 0.06, 0.006, z + 0.04, {points: 11, ragged: 0.24, salt: seed}),
    ...oilPool(x + 0.2, z + 0.16, 0.075, seed + 2),
    ...deadBush(x, z, between(seed, 89, 0.22, 0.26), seed),
    tuft(x + 0.3, z - 0.12, 0.12, 'thatch', seed, 4),
  );
};

// A scrubby shrub: ragged clumps of leaves of uneven size, huddled low to the ground
const shrub = (x: number, z: number, radius: number, spin: number, paints: Color[] = ['foliageDark', SCRUB]) =>
  [0, 1, 2, 3, 4].map((clump) => {
    const angle = spin + clump * 1.9;
    const size = radius * (0.64 - clump * 0.07);
    const out = clump ? radius * (0.5 + (clump % 3) * 0.12) : 0;
    return blob(
      size,
      size * 0.72,
      size,
      paints[clump % paints.length],
      x + Math.cos(angle) * out,
      size * (0.5 + (clump % 2) * 0.55),
      z + Math.sin(angle) * out,
      clump < 2 && size > 0.07 ? 1 : 0,
    );
  });

// Wilderness: two scrubby shrubs and a stand of dry grass
const wildShrubs: ModelBuilder = ({seed}) => {
  const x = between(seed, 90, 0.34, 0.46);
  const z = between(seed, 91, 0.34, 0.46);
  return group(
    ...shrub(x, z, 0.17, seed),
    ...shrub(x + 0.3, z + 0.2, 0.11, seed + 2, [SCRUB, 'foliage']),
    tuft(x + 0.02, z + 0.3, 0.2, 'thatch', seed, 5, 0.4),
    pebble(x + 0.3, z - 0.12, 0.06, seed + 3, 'stone'),
  );
};

// Wilderness: a stand of tall dry grass gone to seed
const wildGrass: ModelBuilder = ({seed}) => {
  const x = between(seed, 92, 0.34, 0.46);
  const z = between(seed, 93, 0.36, 0.48);
  const tall = between(seed, 94, 0.3, 0.36);
  return group(
    ...stalk(x, z, tall, 'thatch', 'wheatLight', seed, 0.1),
    ...stalk(x + 0.03, z + 0.02, tall * 0.86, 'thatch', 'wheatLight', seed + 2.2, 0.3),
    ...stalk(x - 0.02, z + 0.03, tall * 0.74, 'thatchDark', 'wheatLight', seed + 4.1, 0.36),
    tuft(x, z, tall * 0.5, 'thatchDark', seed, 5, 0.9),
    ...stalk(x + 0.27, z + 0.12, tall * 0.8, 'thatch', 'wheatLight', seed + 1, 0.14),
    ...stalk(x + 0.29, z + 0.14, tall * 0.62, 'thatch', 'wheatLight', seed + 3.4, 0.34),
    tuft(x + 0.28, z + 0.13, tall * 0.42, 'crop', seed + 1, 5, 0.9),
    tuft(x + 0.06, z + 0.32, 0.13, 'crop', seed + 2, 4),
  );
};

// Wilderness: a fallen log under moss, with bracket fungus on its side and grass grown up around it
const wildLog: ModelBuilder = ({seed}) => {
  const x = between(seed, 96, 0.44, 0.54);
  const z = between(seed, 97, 0.44, 0.54);
  const length = between(seed, 98, 0.42, 0.5);
  return group(
    turned(
      x,
      z,
      between(seed, 95, 0.2, 0.9),
      ...log(0.08, length),
      blob(0.1, 0.035, 0.07, 'foliageDark', -0.06, 0.14, 0),
      blob(0.06, 0.03, 0.05, MOSS, 0.1, 0.145, -0.01, 0),
      blob(0.05, 0.016, 0.04, 'mustard', 0.02, 0.07, 0.09, 0),
      blob(0.04, 0.014, 0.034, 'mustard', 0.07, 0.1, 0.08, 0),
    ),
    tuft(x - 0.2, z + 0.2, 0.2, 'thatch', seed, 5, 0.4),
    tuft(x + 0.22, z - 0.2, 0.14, 'crop', seed + 1, 4),
  );
};

// Wilderness: a thorn thicket, bare dark branches bristling with spikes over a few red hips
const wildThicket: ModelBuilder = ({seed}) => {
  const x = between(seed, 99, 0.4, 0.54);
  const z = between(seed, 100, 0.4, 0.54);
  const branches = [0, 1, 2, 3, 4, 5].map((branch) => {
    const spin = seed + branch * 1.05;
    const lean = 0.35 + hash(branch, seed, 3) * 0.5;
    const h = 0.22 + hash(branch, seed, 5) * 0.12;
    const rx = x + Math.cos(branch * 2.3) * 0.06;
    const rz = z + Math.sin(branch * 2.3) * 0.06;
    return {h, lean, rx, rz, spin};
  });
  return group(
    ...branches.map(({h, lean, rx, rz, spin}) =>
      beam(0.034, CANE, [rx, 0, rz], bladePoint(rx, rz, h, spin, lean), {radius: 0}),
    ),
    ...branches.flatMap(({h, lean, rx, rz, spin}, branch) =>
      [0.5, 0.95].map((along, thorn) => {
        const [tx, ty, tz] = bladePoint(rx, rz, h, spin, lean, along);
        const spike = cone(0.02, 0.07, 'timberDark', tx, ty, tz, 3);
        spike.rotation.set(0, spin + 1.6 + thorn * 3, -1.1 + thorn * 0.5 + branch * 0.1);
        return spike;
      }),
    ),
    blob(0.09, 0.06, 0.08, SCRUB, x - 0.02, 0.07, z + 0.02),
    blob(0.06, 0.045, 0.06, 'foliageDark', x + 0.1, 0.16, z - 0.06, 0),
    blob(0.055, 0.04, 0.055, SCRUB, x - 0.11, 0.2, z + 0.07, 0),
    ...studs(4, 0.028, 'petalRed', x, 0.1, z, 0.15, 0.2, 0.15, seed),
  );
};

// Wilderness: a low bramble mound, thorny shoots sticking out of it, hung with red and dark berries
const wildBramble: ModelBuilder = ({seed}) => {
  const x = between(seed, 101, 0.4, 0.54);
  const z = between(seed, 102, 0.4, 0.54);
  return group(
    blob(0.18, 0.11, 0.15, 'foliageDark', x, 0.06, z),
    blob(0.11, 0.08, 0.1, SCRUB, x + 0.08, 0.13, z + 0.06),
    blob(0.07, 0.06, 0.07, 'foliage', x - 0.11, 0.11, z - 0.05, 0),
    ...[0, 1, 2, 3, 4].map((thorn) => {
      const angle = seed + thorn * 1.3 + 0.4;
      const spike = cone(0.024, 0.11, CANE, x + Math.cos(angle) * 0.12, 0.1, z - Math.sin(angle) * 0.1, 4);
      spike.rotation.set(0, angle, -0.9);
      return spike;
    }),
    ...studs(4, 0.032, 'petalRed', x, 0.06, z, 0.19, 0.15, 0.16, seed),
    ...studs(3, 0.032, 'plum', x, 0.06, z, 0.18, 0.16, 0.15, seed + 2),
    tuft(x + 0.26, z + 0.24, 0.15, 'thatch', seed, 4),
  );
};

// A snow drift: a soft white mound on a wider skirt of blue shade
const drift = (x: number, z: number, rx: number, ry: number, rz: number) => [
  blob(rx * 1.18, ry * 0.62, rz * 1.18, SNOW_SHADE, x, 0, z),
  blob(rx, ry, rz, 'snow', x, ry * 0.14, z),
];

// A shard of ice standing on (x, y, z): a faceted spike, deep blue at the foot and pale at the tip, leaning `lean`
// radians toward `spin`
const shard = (x: number, y: number, z: number, radius: number, h: number, spin = 0, lean = 0) => {
  const geometry = new ConeGeometry(radius, h, 5).translate(0, h / 2, 0).toNonIndexed();
  geometry.deleteAttribute('uv');
  geometry.computeVertexNormals();
  const mesh = part(geometry, {color: ICE_DEEP, mottle: 0.05, rise: 0.22}, x, y, z);
  mesh.rotation.set(0, spin, -lean);
  return mesh;
};

// Frozen: wind-packed snow drifts
const frozenDrifts: ModelBuilder = ({seed}) => {
  const x = between(seed, 110, 0.38, 0.5);
  const z = between(seed, 111, 0.38, 0.5);
  return group(
    ...drift(x, z, 0.22, 0.1, 0.14),
    ...drift(x + 0.16, z + 0.2, 0.14, 0.075, 0.1),
    shard(x + 0.3, -0.01, z - 0.02, 0.045, 0.15, seed, 0.2),
    tuft(x - 0.18, z + 0.24, 0.12, 'thatch', seed, 4),
  );
};

// Frozen: a cluster of ice shards in a drift
const frozenShards: ModelBuilder = ({seed}) => {
  const x = between(seed, 112, 0.4, 0.55);
  const z = between(seed, 113, 0.4, 0.55);
  return group(
    ...drift(x + 0.03, z + 0.03, 0.2, 0.055, 0.17),
    shard(x, 0, z, 0.075, between(seed, 114, 0.32, 0.38), seed, 0.08),
    shard(x + 0.11, 0, z + 0.05, 0.06, 0.22, seed + 1, 0.3),
    shard(x - 0.04, 0, z + 0.12, 0.05, 0.16, seed + 3.4, 0.36),
    shard(x + 0.05, 0, z - 0.1, 0.045, 0.13, seed + 5, 0.4),
    shard(x - 0.12, 0, z - 0.02, 0.04, 0.11, seed + 2.2, 0.5),
  );
};

// Frozen: a pine heavy with snow, a drift at its foot
const frozenPine: ModelBuilder = ({seed}) => {
  const x = between(seed, 115, 0.42, 0.54);
  const z = between(seed, 116, 0.42, 0.54);
  return group(...pine(x, z, between(seed, 117, 0.62, 0.72), 3, true), ...drift(x + 0.2, z + 0.2, 0.12, 0.05, 0.09));
};

// Frozen: a rock under a cap of snow, an icicle fallen beside it
const frozenRock: ModelBuilder = ({seed}) => {
  const x = between(seed, 118, 0.4, 0.54);
  const z = between(seed, 119, 0.4, 0.54);
  return group(
    boulder(0.32, 0.24, 0.28, x, z, seed + 1, {paint: ROCK_GREY, tip: 0.08, turn: 0.4}),
    blob(0.15, 0.06, 0.13, 'snow', x - 0.01, 0.2, z + 0.01),
    blob(0.08, 0.04, 0.07, 'snow', x + 0.1, 0.17, z + 0.08),
    boulder(0.13, 0.1, 0.12, x + 0.24, z + 0.16, seed + 2, {paint: ROCK_DARK, turn: 1.1}),
    blob(0.06, 0.03, 0.055, 'snow', x + 0.24, 0.085, z + 0.16, 0),
    shard(x - 0.2, -0.01, z + 0.2, 0.04, 0.13, seed, 0.3),
    ...drift(x + 0.04, z + 0.27, 0.1, 0.04, 0.07),
  );
};

// Frozen: a patch of bare blue ice with a crack across it, snow banked along one side
const frozenPond: ModelBuilder = ({seed}) => {
  const x = between(seed, 105, 0.42, 0.54);
  const z = between(seed, 106, 0.42, 0.54);
  return group(
    blot(0.27, 'snow', x, 0.006, z, {points: 11, ragged: 0.16, salt: seed}),
    blot(0.21, {color: ICE_DEEP, mottle: 0.05, run: 0.16}, x, 0.011, z, {points: 11, ragged: 0.14, salt: seed + 1}),
    chunk(0.2, 0.004, 0.016, 'snow', x - 0.02, 0.012, z + 0.02, {radius: 0, turn: 0.5}),
    chunk(0.1, 0.004, 0.014, 'snow', x + 0.05, 0.012, z - 0.04, {radius: 0, turn: -0.7}),
    ...drift(x - 0.16, z - 0.16, 0.13, 0.06, 0.09),
    shard(x + 0.2, -0.01, z + 0.16, 0.04, 0.12, seed, 0.25),
  );
};

// Water: rocks breaking the surface, each in a ring of pale foam
const waterRocks: ModelBuilder = ({seed}) => {
  const x = between(seed, 120, 0.4, 0.54);
  const z = between(seed, 121, 0.4, 0.54);
  const size = between(seed, 127, 0.22, 0.27);
  return group(
    blot(size * 0.86, 'snow', x, 0.005, z, {points: 11, ragged: 0.12, salt: seed}),
    boulder(size, size * 0.7, size * 0.86, x, z, seed + 1, {tip: 0.1, turn: 0.5, y: -0.02}),
    blot(0.1, 'snow', x + 0.24, 0.005, z + 0.14, {points: 9, ragged: 0.12, salt: seed + 1}),
    boulder(0.12, 0.1, 0.11, x + 0.24, z + 0.14, seed + 2, {paint: ROCK_DARK, turn: 1.2, y: -0.02}),
  );
};

// Water: a stand of reeds topped with brown cattails
const waterReeds: ModelBuilder = ({seed}) => {
  const x = between(seed, 122, 0.4, 0.52);
  const z = between(seed, 123, 0.4, 0.52);
  const tall = between(seed, 126, 0.34, 0.4);
  return group(
    ...stalk(x, z, tall, 'foliage', 'timber', seed, 0.06),
    ...stalk(x + 0.05, z + 0.03, tall * 0.84, 'foliage', 'timber', seed + 2.2, 0.2),
    ...stalk(x - 0.03, z + 0.05, tall * 0.7, 'crop', 'timber', seed + 4.1, 0.24),
    tuft(x, z, tall * 0.6, 'crop', seed, 5, 0.6),
    ...stalk(x + 0.22, z + 0.16, tall * 0.74, 'foliage', 'timber', seed + 1, 0.1),
    tuft(x + 0.22, z + 0.16, tall * 0.44, 'foliage', seed + 1, 4, 0.7),
    blot(0.08, 'foliage', x - 0.2, 0.006, z + 0.2, {notch: true, points: 9, salt: seed}),
  );
};

// Water: lily pads, one carrying a pink flower
const waterLilies: ModelBuilder = ({seed}) => {
  const x = between(seed, 124, 0.38, 0.5);
  const z = between(seed, 125, 0.38, 0.5);
  return group(
    turned(x, z, seed * 1.3, blot(0.13, 'foliage', 0, 0.006, 0, {notch: true, points: 10})),
    turned(x + 0.24, z + 0.1, seed * 2.1 + 2, blot(0.09, 'foliageLight', 0, 0.006, 0, {notch: true, points: 9})),
    turned(x + 0.06, z + 0.26, seed * 0.7 + 4, blot(0.1, 'foliage', 0, 0.006, 0, {notch: true, points: 9})),
    blob(0.055, 0.03, 0.055, {color: 'petalPink', mottle: 0.04}, x + 0.01, 0.03, z + 0.01, 0),
    blob(0.036, 0.034, 0.036, 'petalWhite', x + 0.01, 0.05, z + 0.01, 0),
    blob(0.016, 0.014, 0.016, 'gold', x + 0.01, 0.082, z + 0.01, 0),
    blob(0.026, 0.034, 0.026, 'petalPink', x + 0.24, 0.03, z + 0.1, 0),
  );
};

// One tile's dressing per terrain, several variants each, chosen by seed. Not every tile is dressed: the plot scene
// leaves a share of each terrain bare (see `scenes/dressing.ts`). Water only covers sea plots, every tile of them.
export const TILE_DECOR: Record<string, ModelBuilder[]> = {
  coal_deposit: [coalHeap, coalBoulder, coalRocks, coalVein],
  forest: [forestBroadleaf, forestPine, forestPines, forestMixed, forestClearing, forestFruit],
  frozen: [frozenDrifts, frozenShards, frozenPine, frozenRock, frozenPond],
  grass: [grassTufts, grassDaisies, grassPoppies, grassBush, grassClover, grassSpires],
  iron_deposit: [ironBoulder, ironHeap, ironVein, ironNuggets],
  oil_field: [oilSeep, oilScrub, oilBubbles, oilStain],
  rock: [rockBoulders, rockCracked, rockTor, rockScree, rockMossy],
  water: [waterRocks, waterReeds, waterLilies],
  wilderness: [wildShrubs, wildGrass, wildLog, wildThicket, wildBramble],
};
