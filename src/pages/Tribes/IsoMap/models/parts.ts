// The pieces the map's buildings share: roofs of separate overlapping tiles, stone courses and piers, windows with
// plank shutters and flower boxes, round-headed plank doors, block chimneys, the small things on the ground around a
// building, and the stores stacked beside it. Each takes its colours as paints, so a building picks its own trim.

import {ExtrudeGeometry, Group, Object3D, Shape, TorusGeometry} from 'three';

import {beam, blob, chunk, cone, cylinder, group, hash, Hex, Paint, part, shade, Surface, vary, Wash} from './kit';

type Color = Hex | Paint;

interface PlateOptions {
  // How far the front and back edges are cut back
  bevel?: number;
  salt?: number;
}

// A flat outline given thickness. On a wall that faces +z ('z') the points are [along x, up] and the plate grows
// toward +z from z; on a wall that faces +x ('x') they are [along z, up] and it grows toward +x from x.
export const plate = (
  points: number[][],
  depth: number,
  material: Surface,
  x: number,
  y: number,
  z: number,
  face: 'x' | 'z',
  {bevel = 0, salt}: PlateOptions = {},
) => {
  const shape = new Shape();
  points.forEach(([u, v], index) => (index ? shape.lineTo(u, v) : shape.moveTo(u, v)));
  shape.closePath();
  const geometry = bevel
    ? new ExtrudeGeometry(shape, {
        bevelEnabled: true,
        bevelOffset: -bevel,
        bevelSegments: 1,
        bevelSize: bevel,
        bevelThickness: bevel,
        depth: Math.max(0.001, depth - bevel * 2),
      }).translate(0, 0, bevel)
    : new ExtrudeGeometry(shape, {bevelEnabled: false, depth});
  geometry.deleteAttribute('uv');
  if (face === 'x') geometry.translate(0, 0, -depth).rotateY(-Math.PI / 2);
  return part(geometry, material, x, y, z, salt);
};

// The outline of a round-headed opening, w wide and h tall to its crown, standing on v = 0 around u = 0
export const archPoints = (w: number, h: number, segments = 8) => {
  const radius = w / 2;
  const straight = h - radius;
  const points = [
    [-radius, 0],
    [radius, 0],
  ];
  for (let index = 0; index <= segments; index += 1) {
    const angle = (index / segments) * Math.PI;
    points.push([radius * Math.cos(angle), straight + radius * Math.sin(angle)]);
  }
  return points;
};

// The band around a round-headed opening, `band` wide
export const archBand = (w: number, h: number, band: number, segments = 8) => {
  const [outerLeft, ...outer] = archPoints(w + band * 2, h + band, segments);
  const [innerLeft, innerRight, ...inner] = archPoints(w, h, segments);
  return [...outer, outerLeft, innerLeft, ...inner.reverse(), innerRight];
};

// A ring flat against a wall that faces +z or +x: a door knocker, a mooring ring
export const ring = (
  radius: number,
  wire: number,
  material: Surface,
  x: number,
  y: number,
  z: number,
  face: 'x' | 'z',
) => {
  const geometry = new TorusGeometry(radius, wire, 5, 9);
  geometry.deleteAttribute('uv');
  if (face === 'x') geometry.rotateY(Math.PI / 2);
  return part(geometry, material, x, y, z);
};

// A roof's line from ridge to eave as [out, down] steps, one row of tiles per step. `kick` flattens the last rows so
// the eave swings out over the wall.
export const pitch = (out: number, down: number, rows: number, kick = 0) => {
  const steps = Array.from({length: rows}, (_, row) => {
    let share = 0;
    if (row === rows - 1) share = kick;
    else if (row === rows - 2) share = kick / 3;
    return [1 + share, 1 - share];
  });
  const across = steps.reduce((sum, [o]) => sum + o, 0);
  const fall = steps.reduce((sum, [, d]) => sum + d, 0);
  const profile = [[0, 0]];
  steps.forEach(([o, d]) => {
    const [lastOut, lastDown] = profile[profile.length - 1];
    profile.push([lastOut + (o / across) * out, lastDown + (d / fall) * down]);
  });
  return profile;
};

// How far below the ridge the roof surface is at a distance `out` from it
export const dropAt = (profile: number[][], out: number) => {
  for (let index = 0; index < profile.length - 1; index += 1) {
    const [o0, d0] = profile[index];
    const [o1, d1] = profile[index + 1];
    if (out <= o1) return d0 + ((out - o0) / (o1 - o0)) * (d1 - d0);
  }
  return profile[profile.length - 1][1];
};

// How far from the ridge the roof surface has dropped by `drop`
export const outAt = (profile: number[][], drop: number) => {
  for (let index = 0; index < profile.length - 1; index += 1) {
    const [o0, d0] = profile[index];
    const [o1, d1] = profile[index + 1];
    if (drop <= d1) return o0 + ((drop - d0) / (d1 - d0)) * (o1 - o0);
  }
  return profile[profile.length - 1][0];
};

export interface TileRoof {
  // The gap between neighbouring tiles
  gap?: number;
  // How far the roof runs along its ridge
  length: number;
  // The tiles' paint; each tile takes one of its colours. Clay by default; 'thatch', 'roofSlate' and 'plank' make
  // thatch, slates and wooden shingles of the same roof.
  paint?: Color;
  // From ridge to eave as [out, down] steps, one row of tiles per step; see `pitch`
  profile: number[][];
  // Ridge tiles, or none where a ridge beam or another roof covers the top
  ridge?: boolean;
  // How round the tile edges are, as a share of the tile's thickness
  round?: number;
  seed?: number;
  // 1 is the slope that falls toward +z (or +x when the ridge runs along z), -1 the other
  sides?: number[];
  thick?: number;
  // The dark layer the tiles lie on
  under?: Color;
  // How wide one tile is
  width?: number;
}

// How thick the dark layer under the tiles is
export const UNDER = 0.04;

// One tile, its lower end at the origin and its length running up the slope toward -z
const tile = (wide: number, thick: number, long: number, round: number, paint: Color, salt: number) =>
  chunk(wide, thick, long, {color: paint, drift: 0.03, mottle: 0.05, run: 0.16}, 0, 0, -long / 2, {
    radius: thick * round,
    salt,
    seat: true,
  });

// A roof of separate overlapping tiles. Its ridge is centred on (x, y, z) and runs along `axis`.
export const tiledRoof = (
  {
    gap = 0.012,
    length,
    paint = 'roofClay',
    profile,
    ridge = true,
    round = 0.49,
    seed = 1,
    sides = [1, -1],
    thick = 0.05,
    under = 'roofUnder',
    width = 0.165,
  }: TileRoof,
  x: number,
  y: number,
  z: number,
  axis: 'x' | 'z',
) => {
  const result = new Group();
  const rows = profile.length - 1;
  const tileAt = (
    row: number,
    side: number,
    center: number,
    wide: number,
    long: number,
    out: number,
    down: number,
    angle: number,
    raise: number,
    key: number,
  ) => {
    const mesh = tile(wide, thick, long, round, paint, seed * 31 + key * 17 + row);
    mesh.rotation.y = (hash(seed, key, row * 3 + side) - 0.5) * 0.02;
    const pivot = new Group();
    pivot.position.set(center, -down + Math.cos(angle) * raise, out + Math.sin(angle) * raise);
    pivot.rotation.x = angle - Math.atan2(raise, long);
    pivot.add(mesh);
    return pivot;
  };
  sides.forEach((side) => {
    const half = new Group();
    half.rotation.y = side === 1 ? 0 : Math.PI;
    for (let row = 0; row < rows; row += 1) {
      const [o0, d0] = profile[row];
      const [out, down] = profile[row + 1];
      const angle = Math.atan2(down - d0, out - o0);
      const span = Math.hypot(out - o0, down - d0);
      const count = Math.max(1, Math.round(length / width));
      const wide = length / count;
      const shift = row % 2 ? wide / 2 : 0;
      for (let index = row % 2 ? -1 : 0; index < count; index += 1) {
        const from = Math.max(-length / 2, -length / 2 + index * wide + shift);
        const to = Math.min(length / 2, -length / 2 + (index + 1) * wide + shift);
        if (to - from >= 0.035) {
          const key = (index + 2) * 11 + row * 131 + (side === 1 ? 0 : 977);
          const long = span * (row ? 1.3 : 1) * (1 + (hash(seed, key, 5) - 0.5) * 0.03);
          const slip = (hash(seed, key, 8) - 0.5) * 0.008;
          half.add(
            tileAt(
              row,
              side,
              (from + to) / 2,
              to - from - gap,
              long,
              out + Math.cos(angle) * slip,
              down + Math.sin(angle) * slip,
              angle,
              thick,
              key,
            ),
          );
          // A starter course under the eave row fills the wedge the tilted tiles leave
          if (row === rows - 1) {
            half.add(tileAt(row, side, (from + to) / 2, to - from - gap, span * 0.5, out, down, angle, 0, key + 5000));
          }
        }
      }
    }
    result.add(half);
  });
  // The dark layer under the tiles, seen in the gaps between them
  const surface: Wash = {color: under, drift: 0, mottle: 0.03};
  const long = length - 0.03;
  if (sides.length === 2) {
    const outline = [
      ...profile.map(([out, down]) => [out, -down]).reverse(),
      ...profile.slice(1).map(([out, down]) => [-out, -down]),
    ];
    const inner = outline.map(([u, v]) => [u, v - UNDER]).reverse();
    result.add(plate([...outline, ...inner], long, surface, -long / 2, 0, 0, 'x'));
  } else {
    const one = profile.map(([out, down]) => [out * sides[0], -down]);
    const back = one.map(([u, v]) => [u, v - UNDER]).reverse();
    result.add(plate([...one, ...back], long, surface, -long / 2, 0, 0, 'x'));
  }
  if (ridge) {
    const count = Math.max(2, Math.round(length / (width * 0.95)));
    const each = length / count;
    for (let index = 0; index < count; index += 1) {
      const cap = chunk(
        each * 1.04,
        thick * 1.5,
        thick * 3.4,
        {color: paint, drift: 0.03, mottle: 0.05, rise: 0.12},
        -length / 2 + each * (index + 0.5),
        thick * 0.35,
        0,
        {radius: thick * 0.6, salt: index * 19 + seed},
      );
      cap.rotation.z = index % 2 ? 0.035 : -0.035;
      result.add(cap);
    }
  }
  result.position.set(x, y, z);
  if (axis === 'z') result.rotation.y = Math.PI / 2;
  return result;
};

export interface TileCone {
  // A point on top: a ball, or nothing
  finial?: Color | null;
  paint?: Color;
  // How round the tile edges are, as a share of the tile's thickness
  round?: number;
  rows?: number;
  seed?: number;
  thick?: number;
  under?: Color;
  width?: number;
}

// A round roof of tiles in rings, `radius` wide at the eave and `h` tall, its eave centred on (x, y, z)
export const tiledCone = (
  radius: number,
  h: number,
  x: number,
  y: number,
  z: number,
  {
    finial = 'roofClay',
    paint = 'roofClay',
    round = 0.49,
    rows = 5,
    seed = 1,
    thick = 0.045,
    under = 'roofUnder',
    width = 0.15,
  }: TileCone = {},
) => {
  const result = new Group();
  const angle = Math.atan2(h, radius);
  const slope = Math.hypot(h, radius);
  const span = slope / rows;
  for (let row = 0; row < rows; row += 1) {
    const out = (radius * (row + 1)) / rows;
    const down = (h * (row + 1)) / rows;
    const count = Math.max(5, Math.round((Math.PI * 2 * out) / width));
    const wide = (Math.PI * 2 * out) / count;
    for (let index = 0; index < count; index += 1) {
      const key = index * 13 + row * 131;
      const long = span * (row ? 1.3 : 1);
      const mesh = tile(wide - 0.01, thick, long, round, paint, seed * 29 + key);
      const pivot = new Group();
      pivot.position.set(0, h - down + Math.cos(angle) * thick, out + Math.sin(angle) * thick);
      pivot.rotation.x = angle - Math.atan2(thick, long);
      pivot.add(mesh);
      const spoke = new Group();
      spoke.rotation.y = ((index + (row % 2 ? 0.5 : 0)) / count) * Math.PI * 2;
      spoke.add(pivot);
      result.add(spoke);
    }
  }
  result.add(cone(radius - 0.01, h - 0.01, {color: under, drift: 0, mottle: 0.03}, 0, 0, 0, 14));
  if (finial) result.add(blob(thick * 1.3, thick * 1.5, thick * 1.3, finial, 0, h + thick * 0.9, 0, 1));
  result.position.set(x, y, z);
  return result;
};

// Boards under the edge of a roof at one end, following its profile. Built for a ridge along x at the origin; `at` is
// where along the ridge they hang and `drop` how far below the roof surface their middle sits. Wrap them in
// `facing(x, y, z, 1, ...)` for a ridge that runs along z.
export const bargeBoards = (
  profile: number[][],
  thick: number,
  depth: number,
  material: Surface,
  at: number,
  drop: number,
  sides = [1, -1],
) => {
  const result = new Group();
  sides.forEach((side) => {
    for (let row = 0; row < profile.length - 1; row += 1) {
      const [o0, d0] = profile[row];
      const [o1, d1] = profile[row + 1];
      const stretch = 0.02;
      const angle = Math.atan2(d1 - d0, o1 - o0);
      const ax = Math.cos(angle) * stretch;
      const ay = Math.sin(angle) * stretch;
      result.add(
        beam(thick, material, [at, -d0 - drop + ay, (o0 - ax) * side], [at, -d1 - drop - ay, (o1 + ax) * side], {
          depth,
        }),
      );
    }
  });
  return result;
};

// The wall under a roof: everything between its two eaves up to the roof's underside, no wider than `half` each way.
// `ridgeUp` is how far the ridge stands above the foot of this wall. Feed the points to `plate`.
export const gablePoints = (profile: number[][], half: number, ridgeUp: number, under = UNDER) => {
  const edge = ridgeUp - dropAt(profile, half) - under;
  const points = [
    [half, 0],
    [half, edge],
  ];
  profile
    .filter(([out]) => out < half)
    .reverse()
    .forEach(([out, down]) => points.push([out, ridgeUp - down - under]));
  profile
    .filter(([out]) => out > 0 && out < half)
    .forEach(([out, down]) => points.push([-out, ridgeUp - down - under]));
  points.push([-half, edge], [-half, 0]);
  return points.filter(([u, v], index) => {
    const [pu, pv] = points[(index + points.length - 1) % points.length];
    return Math.hypot(u - pu, v - pv) > 0.0005;
  });
};

// One building stone standing on (x, y, z), in its own tone
export const stone = (
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
  seed: number,
  {paint = 'stone', turn = 0}: {paint?: Color; turn?: number} = {},
) => chunk(w, h, d, paint, x, y, z, {radius: Math.min(w, h, d) * 0.22, salt: seed, seat: true, turn});

// A course of stones from (x0, z0) to (x1, z1): soft blocks of uneven length, each in its own tone
export const stoneCourse = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  y: number,
  h: number,
  deep: number,
  seed: number,
  {each = 0.2, paint = 'stone'}: {each?: number; paint?: Color} = {},
) => {
  const result = new Group();
  const total = Math.hypot(x1 - x0, z1 - z0);
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  let at = 0;
  let index = 0;
  while (at < total - 0.001) {
    let long = each * (0.7 + hash(seed, index, 4) * 0.6);
    if (total - at - long < each * 0.5) long = total - at;
    const middle = (at + long / 2) / total;
    result.add(
      stone(
        alongX ? long - 0.012 : deep,
        h * (0.94 + hash(seed, index, 21) * 0.08),
        alongX ? deep : long - 0.012,
        x0 + (x1 - x0) * middle,
        y,
        z0 + (z1 - z0) * middle,
        seed * 7 + index,
        {paint},
      ),
    );
    at += long;
    index += 1;
  }
  return result;
};

// A corner pier of two big stones, centred on (x, z)
export const pier = (x: number, z: number, seed: number, size = 0.2, tall = 0.3, paint: Color = 'stone') =>
  group(
    stone(size, tall * 0.54, size, x, 0, z, seed, {paint}),
    stone(size * 0.88, tall * 0.48, size * 0.88, x, tall * 0.52, z, seed + 1, {paint}),
  );

// A stone footing for the walls between (x0, z0) and (x1, z1): a dark core with a pier at each corner. Add courses of
// stones between the piers with `stoneCourse`, leaving out the stretch under a door.
export const footing = (x0: number, z0: number, x1: number, z1: number, base: number, seed: number) =>
  group(
    chunk(
      x1 - x0 - 0.02,
      base - 0.01,
      z1 - z0 - 0.02,
      {color: shade('stoneDark', -0.12), drift: 0},
      (x0 + x1) / 2,
      0,
      (z0 + z1) / 2,
      {radius: 0},
    ),
    ...[
      [x0 + 0.03, z0 + 0.03],
      [x1 - 0.03, z0 + 0.03],
      [x0 + 0.03, z1 - 0.03],
      [x1 - 0.03, z1 - 0.03],
    ].map(([x, z], index) => pier(x, z, seed * 3 + index * 5)),
  );

// One plank shutter, `wide` across and `tall` high, standing on y = 0 around x = 0 against a wall at z = 0
const shutter = (wide: number, tall: number, paint: Color, seed: number) => {
  const planks = wide > 0.085 ? 3 : 2;
  const each = wide / planks;
  const parts: Object3D[] = [];
  for (let index = 0; index < planks; index += 1) {
    parts.push(
      chunk(
        each - 0.004,
        tall,
        0.026,
        {color: paint, drift: 0.03, mottle: 0.07, rise: 0.1},
        -wide / 2 + each * (index + 0.5),
        0,
        0.02,
        {radius: 0.007, salt: seed * 5 + index},
      ),
    );
  }
  [0.16, 0.74].forEach((at) => {
    parts.push(chunk(wide + 0.006, tall * 0.11, 0.016, shade(paint, -0.07), 0, tall * at, 0.036, {radius: 0}));
  });
  return group(...parts);
};

export interface WindowOptions {
  // A box of flowers under the sill
  box?: boolean;
  // The flowers' paint
  flowers?: Color;
  seed?: number;
  // The shutters' paint, or null for a window without shutters
  shutters?: Color | null;
  // A stone sill and lintel
  stonework?: boolean;
}

// A four-pane window around x = 0 with its glass standing on y = 0, on a wall at z = 0 that faces +z. Turn it onto
// another wall with `facing`.
export const windowUnit = (
  w: number,
  h: number,
  {box = false, flowers = 'petalYellow', seed = 1, shutters = 'sage', stonework = false}: WindowOptions = {},
) => {
  const frame: Wash = {color: shade('timber', -0.02), mottle: 0.1};
  const parts: Object3D[] = [
    chunk(w + 0.02, h + 0.02, 0.016, 'glass', 0, -0.01, 0.01, {radius: 0}),
    chunk(w + 0.085, 0.042, 0.05, frame, 0, -0.04, 0.026, {radius: 0.012}),
    chunk(w + 0.085, 0.042, 0.05, frame, 0, h - 0.002, 0.026, {radius: 0.012}),
    chunk(0.042, h + 0.04, 0.046, frame, -(w / 2 + 0.02), -0.02, 0.024, {radius: 0.012}),
    chunk(0.042, h + 0.04, 0.046, frame, w / 2 + 0.02, -0.02, 0.024, {radius: 0.012}),
    chunk(0.02, h, 0.03, frame, 0, 0, 0.02, {radius: 0}),
    chunk(w, 0.02, 0.03, frame, 0, h / 2 - 0.01, 0.02, {radius: 0}),
  ];
  if (stonework) {
    parts.push(chunk(w + 0.16, 0.06, 0.08, 'stone', 0, -0.095, 0.03, {salt: seed + 3}));
    parts.push(chunk(w + 0.16, 0.06, 0.07, 'stone', 0, h + 0.038, 0.025, {salt: seed + 4}));
  }
  if (shutters) {
    const wide = Math.max(0.07, w * 0.5);
    const tall = h + 0.07;
    [-1, 1].forEach((side) => {
      const leaf = shutter(wide, tall, shutters, seed + side);
      leaf.position.set(side * (w / 2 + 0.05 + wide / 2), -0.035, 0);
      parts.push(leaf);
      [0.2, 0.78].forEach((at) =>
        parts.push(
          chunk(0.03, 0.018, 0.02, 'ironDark', side * (w / 2 + 0.052), -0.035 + tall * at - 0.009, 0.046, {radius: 0}),
        ),
      );
    });
  }
  if (box) {
    const long = w + 0.18;
    const top = -0.06;
    parts.push(
      chunk(long, 0.085, 0.11, {color: shade('timber', -0.04), mottle: 0.1}, 0, top - 0.085, 0.085, {radius: 0.016}),
    );
    parts.push(chunk(long - 0.03, 0.012, 0.08, 'soilDark', 0, top - 0.006, 0.085, {radius: 0}));
    [-1, 1].forEach((side) =>
      parts.push(
        beam(0.03, 'timberDark', [side * long * 0.32, top - 0.2, 0.01], [side * long * 0.32, top - 0.085, 0.1], {
          radius: 0,
        }),
      ),
    );
    const count = Math.max(5, Math.round(long / 0.055));
    for (let index = 0; index < count; index += 1) {
      const at = -long / 2 + 0.03 + ((long - 0.06) * index) / (count - 1);
      const leaf = index % 2 ? 'foliage' : 'foliageLight';
      parts.push(blob(0.036, 0.03, 0.036, leaf, at, top + 0.012, 0.085 + (hash(seed, index, 2) - 0.5) * 0.04, 0));
    }
    for (let index = 0; index < count; index += 1) {
      const at = -long / 2 + 0.025 + (long - 0.05) * hash(seed, index, 41);
      const out = 0.06 + hash(seed, index, 43) * 0.07;
      const up = top + 0.03 + hash(seed, index, 47) * 0.035;
      parts.push(blob(0.024, 0.017, 0.024, {color: flowers, mottle: 0.04}, at, up, out, 0));
    }
  }
  return group(...parts);
};

export interface DoorOptions {
  // The door's paint
  paint?: Color;
  // Iron strap hinges across the planks
  straps?: boolean;
  // What frames the opening: a plaster reveal or a timber arch
  surround?: 'plaster' | 'timber';
}

// A round-headed plank door around x = 0 standing on y = 0, on a wall at z = 0 that faces +z
export const doorUnit = (
  w: number,
  h: number,
  {paint = 'mustard', straps = false, surround = 'timber'}: DoorOptions = {},
) => {
  const radius = w / 2;
  const straight = h - radius;
  const parts: Object3D[] = [plate(archPoints(w, h), 0.03, {color: paint, mottle: 0.06, rise: 0.12}, 0, 0, 0.004, 'z')];
  [-0.25, 0, 0.25].forEach((at) => {
    const u = at * w;
    const top = straight + Math.sqrt(Math.max(0, radius * radius - u * u)) - 0.012;
    parts.push(chunk(0.007, top - 0.012, 0.004, shade(paint, -0.13), u, 0.012, 0.033, {radius: 0}));
  });
  const band = surround === 'plaster' ? 0.055 : 0.045;
  const material: Wash =
    surround === 'plaster'
      ? {color: shade('plaster', 0.02), mottle: 0.03}
      : {color: shade('timber', -0.03), mottle: 0.1};
  parts.push(
    plate(archBand(w + 0.012, h + 0.006, band), surround === 'plaster' ? 0.045 : 0.055, material, 0, 0, 0, 'z', {
      bevel: 0.012,
    }),
  );
  // Ring knocker
  parts.push(blob(0.014, 0.014, 0.01, 'ironDark', w * 0.2, h * 0.5 + 0.03, 0.04, 0));
  parts.push(ring(0.03, 0.007, 'ironDark', w * 0.2, h * 0.5, 0.045, 'z'));
  if (straps) {
    [0.2, 0.62].forEach((at) => {
      parts.push(chunk(w * 0.62, 0.022, 0.012, 'ironDark', -w * 0.17, h * at, 0.036, {radius: 0}));
      parts.push(chunk(0.03, 0.04, 0.014, 'ironDark', -w * 0.45, h * at - 0.009, 0.036, {radius: 0}));
    });
  }
  return group(...parts);
};

// A chimney of stone courses standing on (x, y, z), with a wider cap around a dark flue
export const chimney = (
  x: number,
  y: number,
  z: number,
  h: number,
  size: number,
  seed: number,
  paint: Color = 'stone',
) => {
  const result = new Group();
  const courses = Math.max(2, Math.round(h / 0.115));
  const each = h / courses;
  result.add(chunk(size - 0.03, h, size - 0.03, {color: shade(paint, -0.22), drift: 0}, x, y, z, {radius: 0}));
  for (let index = 0; index < courses; index += 1) {
    const split = 0.42 + hash(seed, index, 5) * 0.16;
    const along = index % 2 === 0;
    [0, 1].forEach((half) => {
      const share = half ? 1 - split : split;
      const offset = half ? (split * size) / 2 : -((1 - split) * size) / 2;
      result.add(
        stone(
          along ? share * size - 0.005 : size,
          each - 0.005,
          along ? size : share * size - 0.005,
          x + (along ? offset : 0),
          y + index * each,
          z + (along ? 0 : offset),
          seed * 17 + index * 2 + half,
          {paint},
        ),
      );
    });
  }
  const cap = size + 0.075;
  const rim = cap * 0.27;
  const top = y + h;
  result.add(stone(cap, 0.09, rim, x, top, z + cap / 2 - rim / 2, seed + 201, {paint}));
  result.add(stone(cap, 0.09, rim, x, top, z - cap / 2 + rim / 2, seed + 202, {paint}));
  result.add(stone(rim, 0.09, cap - rim * 2 + 0.01, x + cap / 2 - rim / 2, top, z, seed + 203, {paint}));
  result.add(stone(rim, 0.09, cap - rim * 2 + 0.01, x - cap / 2 + rim / 2, top, z, seed + 204, {paint}));
  result.add(
    chunk(cap - rim * 2 + 0.02, 0.05, cap - rim * 2 + 0.02, {color: '#2f2622', drift: 0, mottle: 0.02}, x, top, z, {
      radius: 0,
    }),
  );
  return result;
};

// A tuft of grass: three blades leaning apart
export const tuft = (x: number, z: number, seed: number, paint: Color = 'foliageLight') => {
  const result = new Group();
  [-1, 0, 1].forEach((lean) => {
    const blade = cone(0.012, 0.055 + hash(seed, lean, 3) * 0.035, vary(paint, seed + lean, 0.04), 0, 0, 0, 4);
    blade.position.set(x + lean * 0.014, 0.008, z + (hash(seed, lean, 7) - 0.5) * 0.02);
    blade.rotation.z = -lean * 0.32;
    blade.rotation.x = (hash(seed, lean, 11) - 0.5) * 0.4;
    result.add(blade);
  });
  return result;
};

// A flower on a short stem: a leafy base and a head in one of the paint's colours
export const flower = (x: number, z: number, seed: number, paint: Color = 'petalYellow', tall = 0.07) =>
  group(
    blob(0.03, 0.022, 0.03, 'foliage', x, 0.02, z, 0),
    cylinder(0.006, tall, 'foliageDark', x, 0.01, z, {segments: 4}),
    blob(0.024, 0.018, 0.024, {color: paint, mottle: 0.04}, x, tall + 0.014, z, 0),
    blob(0.009, 0.008, 0.009, 'gold', x, tall + 0.03, z + hash(seed, 3) * 0.004, 0),
  );

// Flat paving stones in a loose row from (x0, z0) to (x1, z1)
export const flags = (
  x0: number,
  z0: number,
  x1: number,
  z1: number,
  wide: number,
  seed: number,
  paint: Color = 'stone',
) => {
  const result = new Group();
  const total = Math.hypot(x1 - x0, z1 - z0);
  const count = Math.max(1, Math.round(total / 0.17));
  const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
  for (let index = 0; index < count; index += 1) {
    const at = (index + 0.5) / count;
    const split = 0.4 + hash(seed, index, 3) * 0.2;
    [0, 1].forEach((half) => {
      const share = half ? 1 - split : split;
      const offset = (half ? split / 2 : -(1 - split) / 2) * wide;
      const long = total / count - 0.014;
      result.add(
        chunk(
          alongX ? long : share * wide - 0.012,
          0.026,
          alongX ? share * wide - 0.012 : long,
          paint,
          x0 + (x1 - x0) * at + (alongX ? 0 : offset),
          0.004,
          z0 + (z1 - z0) * at + (alongX ? offset : 0),
          {
            radius: 0.011,
            salt: seed * 3 + index * 2 + half,
            seat: true,
            turn: (hash(seed, index, half + 9) - 0.5) * 0.08,
          },
        ),
      );
    });
  }
  return result;
};

// A kerb of stones around a lot `size` tiles square, with openings left where paths cross it. Each opening is
// [side, from, to] with side 'z' for the +z edge and 'x' for the +x edge.
export const kerb = (seed: number, openings: ['x' | 'z', number, number][] = [], size = 2) => {
  const result = new Group();
  const near = 0.07;
  const far = size - 0.07;
  const run = (x0: number, z0: number, x1: number, z1: number, salt: number) =>
    result.add(stoneCourse(x0, z0, x1, z1, 0, 0.05, 0.085, seed + salt, {each: 0.19}));
  const edge = (side: 'x' | 'z', salt: number) => {
    const gaps = openings.filter(([which]) => which === side).sort((a, b) => a[1] - b[1]);
    let at = near - 0.04;
    gaps.forEach(([, from, to], index) => {
      if (side === 'z') run(at, far, from, far, salt + index);
      else run(far, at, far, from, salt + index);
      at = to;
    });
    if (side === 'z') run(at, far, far + 0.04, far, salt + 9);
    else run(far, at, far, far + 0.04, salt + 9);
  };
  edge('z', 10);
  edge('x', 30);
  run(near - 0.04, near, far + 0.04, near, 50);
  run(near, near - 0.04, near, far + 0.04, 70);
  return result;
};

const CRATE: Color[] = ['plank', 'woodLight', '#c9955b'];

// A packing crate standing on (x, y, z), `size` along every edge: boards inside a frame of corner posts and top rails,
// braced across each side
export const crate = (size: number, x: number, y: number, z: number, turn: number, salt: number) => {
  const half = size / 2;
  const rail = Math.max(0.03, size * 0.15);
  const frame: Wash = {color: 'wood', mottle: 0.1};
  const boards = CRATE[Math.floor(hash(salt, 61) * CRATE.length) % CRATE.length];
  const parts: Object3D[] = [
    chunk(size - 0.02, size - 0.008, size - 0.02, boards, 0, 0, 0, {radius: 0, salt, seat: true}),
  ];
  [-1, 1].forEach((side) => {
    [-1, 1].forEach((end) =>
      parts.push(chunk(rail, size, rail, frame, side * (half - rail / 2), 0, end * (half - rail / 2), {radius: 0})),
    );
    parts.push(chunk(size - rail * 2, rail, rail, frame, 0, size - rail, side * (half - rail / 2), {radius: 0}));
    parts.push(chunk(rail, rail, size - rail * 2, frame, side * (half - rail / 2), size - rail, 0, {radius: 0}));
    const out = side * (half + 0.002);
    parts.push(
      beam(rail * 0.8, frame, [-half + rail, rail * 0.4, out], [half - rail, size - rail * 1.3, out], {
        depth: 0.014,
        radius: 0,
      }),
      beam(rail * 0.8, frame, [out, rail * 0.4, half - rail], [out, size - rail * 1.3, -half + rail], {
        depth: 0.014,
        radius: 0,
      }),
    );
  });
  const result = group(...parts);
  result.position.set(x, y, z);
  result.rotation.y = turn;
  return result;
};

interface BarrelOptions {
  hoops?: Surface;
  lid?: Surface;
  // 1 is a barrel 0.28 tall
  size?: number;
  staves?: Surface;
}

// A barrel standing on (x, y, z): staves that bulge at the middle, bound with two hoops, under a lid
export const barrel = (
  x: number,
  y: number,
  z: number,
  {hoops = 'ironDark', lid = 'woodLight', size = 1, staves = 'wood'}: BarrelOptions = {},
) => [
  cylinder(0.092 * size, 0.14 * size, staves, x, y, z, {segments: 9, top: 1.15}),
  cylinder(0.106 * size, 0.14 * size, staves, x, y + 0.14 * size, z, {segments: 9, top: 0.87}),
  cylinder(0.102 * size, 0.034 * size, hoops, x, y + 0.042 * size, z, {segments: 9, top: 1.04}),
  cylinder(0.106 * size, 0.034 * size, hoops, x, y + 0.202 * size, z, {segments: 9, top: 0.96}),
  cylinder(0.076 * size, 0.012, lid, x, y + 0.276 * size, z, {segments: 9}),
];

interface SackOptions {
  cloth?: Surface;
  // 1 is a sack 0.23 tall
  size?: number;
  tie?: Surface;
}

// A plump sack standing on (x, y, z), tied at the neck under a tuft of cloth
export const sack = (x: number, y: number, z: number, {cloth = 'canvas', size = 1, tie = 'rope'}: SackOptions = {}) => [
  blob(0.088 * size, 0.105 * size, 0.082 * size, cloth, x, y + 0.072 * size, z, 1),
  cylinder(0.03 * size, 0.03 * size, tie, x, y + 0.162 * size, z, {segments: 6}),
  blob(0.045 * size, 0.03 * size, 0.045 * size, cloth, x, y + 0.2 * size, z, 0),
];

// A lantern hanging from (x, y, z): a warm light between an iron cap and foot
export const lantern = (x: number, y: number, z: number) => [
  chunk(0.024, 0.06, 0.024, 'ironDark', x, y - 0.06, z, {radius: 0}),
  cone(0.085, 0.06, 'ironDark', x, y - 0.11, z, 4),
  chunk(0.085, 0.1, 0.085, 'glow', x, y - 0.21, z, {radius: 0.014}),
  chunk(0.105, 0.024, 0.105, 'ironDark', x, y - 0.232, z, {radius: 0.006}),
];
