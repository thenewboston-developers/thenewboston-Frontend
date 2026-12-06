// The miniature kit every map object is built from: a paint box and a handful of soft-edged shapes, in the look of a
// hand-painted model. A part's colour is painted onto its corners, so every plank, tile and stone can have its own
// tone and shading while one material draws them all: a building is a single draw call once it is baked.
//
// Model space: x runs along columns, z along rows and y up, in tile units. A model for an n × n footprint stands in
// the box [0, n] × [0, n] with its base at y = 0. In the default view the camera looks from the +x/+z corner, the
// sun lights +z faces (left on screen) and +x faces (right on screen) sit in shade. The map turns in quarter turns,
// so every side of a model is seen.

import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  IcosahedronGeometry,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
} from 'three';

export type Hex = `#${string}`;

const paints = <T extends Record<string, Hex | readonly Hex[]>>(value: T) => value;

// A paint with several colours gives each part one of them, so a roof's tiles or a wall's stones never match exactly
export const PAINT = paints({
  // Walls and timber
  plaster: '#fbe8c0',
  plasterWarm: '#f3d8a4',
  timber: '#80502f',
  timberDark: '#623b23',
  wood: '#9c6539',
  woodLight: '#c48c52',
  plank: '#d39d60',
  woodCut: '#ecc48c',
  // Roofs
  roofClay: ['#dc673e', '#cf5c37', '#e57547', '#c45433'],
  roofUnder: '#5e2418',
  roofTile: ['#d2603a', '#c65635', '#db6d43'],
  roofTileDark: ['#a94a2e', '#9d4229', '#b45434'],
  // Slate is a warm charcoal with no blue in it, so that blue stays the warehouse's alone
  roofSlate: ['#4f4c49', '#464341', '#595652', '#3e3c3a'],
  roofSlateDark: ['#3a3836', '#333130', '#42403d'],
  roofGreen: ['#4f8a67', '#467d5d', '#5a9672'],
  // The warehouse's own blue, the colour it has everywhere else in the game
  roofBlue: ['#4c6d8c', '#446381', '#587a99', '#3d5976'],
  roofBlueUnder: '#1f3542',
  thatch: ['#dcb463', '#d0a856', '#e6c074'],
  thatchDark: ['#b98d47', '#ad823f', '#c49a52'],
  // Stone and metal
  stone: ['#d1c5ad', '#c4b79d', '#dcd2bc', '#b7aa91'],
  stoneLight: ['#e6dcc8', '#dcd1ba', '#efe7d6'],
  stoneDark: ['#978c79', '#8a7f6d', '#a39884'],
  stoneGrey: ['#b3b0a6', '#a6a399', '#c0bdb3', '#99968c'],
  cobble: ['#c2b59b', '#b6a98f', '#cdc1a8'],
  iron: '#6d7379',
  ironDark: '#3f3a36',
  brass: '#d9aa45',
  gold: '#f0b83a',
  // Trim: the pops of colour on doors, shutters and signs
  sage: '#79a868',
  mustard: '#edb53c',
  teal: '#2f9197',
  blue: '#2c86a6',
  red: '#cf4a3a',
  plum: '#8c5cab',
  glass: '#3d5f66',
  // Cloth, rope and leather
  cloth: '#f6ecd6',
  canvas: '#ead9b4',
  rope: '#c9a56d',
  leather: '#9a5c32',
  hide: '#c98450',
  // Earth, crops and plants
  lawn: '#a9c45a',
  soil: '#8f6238',
  soilDark: '#6b4729',
  furrow: '#7a5230',
  wheat: ['#ecbb3e', '#e3b036', '#f3c650'],
  wheatLight: ['#f6d77c', '#f1ce6c', '#fae08e'],
  crop: ['#a9c257', '#9db64d', '#b5cc64'],
  foliage: ['#5aa348', '#4f9645', '#66ad4f'],
  foliageDark: ['#3f8243', '#37773f', '#488c49'],
  foliageLight: ['#86bf55', '#79b952', '#93c75f'],
  pine: ['#2f7a55', '#2a6f4f', '#36855d'],
  trunk: '#7a5232',
  petalYellow: ['#f8d552', '#fbe27f', '#f3bd3c'],
  petalRed: ['#ea5241', '#f1725c', '#de413c'],
  petalPink: ['#f47ca8', '#f79cbd', '#ec6195'],
  petalWhite: ['#fdf6e3', '#f7edd2'],
  // Resources
  coal: '#2c2f36',
  coalLight: '#4a4f59',
  ore: ['#d57f3f', '#c97336', '#de8d4c'],
  oreDark: '#a55a28',
  oil: '#1d1a19',
  ice: '#d6edf4',
  snow: '#f6f9f7',
  water: '#3f9ab4',
  // Light
  window: '#3d5f66',
  glow: '#ffcf73',
  fire: '#ff9a3c',
  ember: '#e25f3c',
});

export type Paint = keyof typeof PAINT;

// How a part is painted. `rise` lightens (+) or darkens (-) it toward its top and `run` toward its +z end, `mottle`
// dabs it unevenly, all as fractions of the colour. `drift` is how far its tone strays from the next part's.
export interface Wash {
  color: Hex | Paint;
  // Drawn from both sides: flags, sails and other cloth
  double?: boolean;
  drift?: number;
  mottle?: number;
  rise?: number;
  run?: number;
}

export type Surface = Hex | Material | Paint | Wash;

type Finish = Pick<Wash, 'drift' | 'mottle' | 'rise'>;

const WALL: Finish = {drift: 0.012, mottle: 0.035, rise: -0.1};
const WOOD: Finish = {mottle: 0.1, rise: 0.05};
const ROCK: Finish = {drift: 0.03, mottle: 0.07, rise: 0.08};
const LEAF: Finish = {drift: 0.035, mottle: 0.07, rise: 0.22};
const CROP: Finish = {drift: 0.03, mottle: 0.06, rise: 0.16};

const FINISH: Partial<Record<Paint, Finish>> = {
  cobble: ROCK,
  crop: CROP,
  foliage: LEAF,
  foliageDark: LEAF,
  foliageLight: LEAF,
  glass: {drift: 0.01, mottle: 0.05, rise: 0.22},
  lawn: {drift: 0.01, mottle: 0.06, rise: 0},
  pine: LEAF,
  plank: WOOD,
  plaster: WALL,
  plasterWarm: WALL,
  stone: ROCK,
  stoneDark: ROCK,
  stoneGrey: ROCK,
  stoneLight: ROCK,
  timber: WOOD,
  timberDark: WOOD,
  trunk: WOOD,
  wheat: CROP,
  wheatLight: CROP,
  window: {drift: 0.01, mottle: 0.05, rise: 0.22},
  wood: WOOD,
  woodCut: WOOD,
  woodLight: WOOD,
};

const GLOWS: Partial<Record<Paint, number>> = {fire: 1.25, glow: 1.3};

// Deterministic 0..1 noise from up to four numbers
export const hash = (a: number, b = 0, c = 0, d = 0) => {
  const value = Math.sin(a * 127.1 + b * 311.7 + c * 74.7 + d * 19.19) * 43758.5453;
  return value - Math.floor(value);
};

const hexOf = (color: Color) => `#${color.getHexString()}` as Hex;

const scratch = new Color();

// One of a paint's colours, picked by `salt`, or the colour itself
export const tone = (color: Hex | Paint, salt = 0): Hex => {
  if (color.startsWith('#')) return color as Hex;
  const source: Hex | readonly Hex[] = PAINT[color as Paint];
  return typeof source === 'string' ? source : source[Math.floor(hash(salt, 31) * source.length) % source.length];
};

// The same colour a touch lighter or darker and a little warmer or cooler, picked by `salt`
export const vary = (color: Hex | Paint, salt: number, amount = 0.03): Hex =>
  hexOf(
    scratch
      .set(tone(color, salt))
      .offsetHSL((hash(salt, 3) - 0.5) * amount * 0.5, 0, (hash(salt, 9) - 0.5) * amount * 2),
  );

// The colour made lighter (+) or darker (-), and more or less saturated
export const shade = (color: Hex | Paint, lightness: number, saturation = 0): Hex =>
  hexOf(scratch.set(tone(color)).offsetHSL(0, saturation, lightness));

const BRUSH = `
varying vec3 vBrush;
float brushHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float brushNoise(vec3 x) {
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(brushHash(i), brushHash(i + vec3(1, 0, 0)), f.x), mix(brushHash(i + vec3(0, 1, 0)), brushHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(brushHash(i + vec3(0, 0, 1)), brushHash(i + vec3(1, 0, 1)), f.x), mix(brushHash(i + vec3(0, 1, 1)), brushHash(i + vec3(1, 1, 1)), f.x), f.y),
    f.z
  );
}`;

// Adds the brush marks and the colour kept in shade to the standard material's shader
const brushed = (shader: {fragmentShader: string; vertexShader: string}) => {
  shader.vertexShader = shader.vertexShader
    .replace('#include <common>', '#include <common>\nvarying vec3 vBrush;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\n\tvBrush = position;');
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', `#include <common>${BRUSH}`)
    .replace(
      '#include <color_fragment>',
      `#include <color_fragment>
\tfloat brush = brushNoise(vBrush * 9.0) * 0.6 + brushNoise(vBrush * vec3(31.0, 13.0, 31.0)) * 0.4;
\tdiffuseColor.rgb *= 1.0 + (brush - 0.5) * 0.24;`,
    )
    .replace(
      '#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance += diffuseColor.rgb * 0.22;',
    );
};

// Matte paint with the colour on the corners of each part. Two things make it read as painted by hand: soft brush
// marks that follow the model, so a flat face is never one flat colour, and a share of the colour kept in shade, as
// light bounced off the ground would. A copy is made by the same constructor, so it keeps both: a building that is
// fading or going up looks the same.
class PaintedMaterial extends MeshStandardMaterial {
  constructor() {
    super({roughness: 0.92, vertexColors: true});
    this.customProgramCacheKey = () => 'painted';
    this.onBeforeCompile = brushed;
  }
}

const materials = new Map<string, Material>();

const shared = <T extends {userData: Record<string, unknown>}>(value: T) => {
  value.userData.shared = true;
  return value;
};

const painted = (double = false) => {
  const key = double ? 'painted:double' : 'painted';
  let material = materials.get(key);
  if (!material) {
    material = shared(new PaintedMaterial());
    if (double) material.side = DoubleSide;
    materials.set(key, material);
  }
  return material;
};

// Fire and lamplight shine by themselves, so they keep a material of their own
const glowing = (name: Paint, strength: number) => {
  let material = materials.get(name);
  if (!material) {
    const color = tone(name);
    material = shared(
      new MeshStandardMaterial({
        color: '#000000',
        emissive: new Color(color),
        emissiveIntensity: strength,
        roughness: 1,
      }),
    );
    materials.set(name, material);
  }
  return material;
};

// A country colour or other one-off colour, such as a banner or a sail
export const dye = (hex: string, {double = false} = {}): Wash => ({
  color: hex as Hex,
  double,
  drift: 0,
  mottle: 0.03,
});

const saltOf = (x: number, y: number, z: number) => Math.round((x * 13.7 + y * 7.3 + z * 29.1) * 100);

// Paints `surface` onto the geometry's corners and returns the mesh
const coat = (geometry: BufferGeometry, surface: Surface, salt: number) => {
  let material: Material;
  if (typeof surface === 'object' && 'isMaterial' in surface) {
    material = surface;
  } else {
    const wash: Wash = typeof surface === 'string' ? {color: surface} : surface;
    const name = wash.color.startsWith('#') ? null : (wash.color as Paint);
    const strength = name ? GLOWS[name] : undefined;
    if (name && strength) {
      material = glowing(name, strength);
    } else {
      const finish = name ? FINISH[name] : undefined;
      const mottle = wash.mottle ?? finish?.mottle ?? 0.06;
      const rise = wash.rise ?? finish?.rise ?? 0.05;
      const run = wash.run ?? 0;
      const base = new Color(vary(tone(wash.color, salt), salt, wash.drift ?? finish?.drift ?? 0.022));
      const positions = geometry.getAttribute('position');
      let minY = Infinity;
      let maxY = -Infinity;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let index = 0; index < positions.count; index += 1) {
        const y = positions.getY(index);
        const z = positions.getZ(index);
        minY = Math.min(minY, y);
        maxY = Math.max(maxY, y);
        minZ = Math.min(minZ, z);
        maxZ = Math.max(maxZ, z);
      }
      const spanY = maxY - minY || 1;
      const spanZ = maxZ - minZ || 1;
      const colors = new Float32Array(positions.count * 3);
      for (let index = 0; index < positions.count; index += 1) {
        const x = positions.getX(index);
        const y = positions.getY(index);
        const z = positions.getZ(index);
        const noise = hash(Math.round(x * 61), Math.round(y * 61), Math.round(z * 61), salt) - 0.5;
        const scale = Math.max(
          0,
          1 + rise * 2 * ((y - minY) / spanY - 0.5) + run * 2 * ((z - minZ) / spanZ - 0.5) + mottle * 2 * noise,
        );
        colors[index * 3] = base.r * scale;
        colors[index * 3 + 1] = base.g * scale;
        colors[index * 3 + 2] = base.b * scale;
      }
      geometry.setAttribute('color', new BufferAttribute(colors, 3));
      material = painted(wash.double);
    }
  }
  const mesh = new Mesh(geometry, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

// A mesh of a geometry made elsewhere, painted like every other part and placed at (x, y, z)
export const part = (geometry: BufferGeometry, surface: Surface, x = 0, y = 0, z = 0, salt = saltOf(x, y, z)) => {
  const mesh = coat(geometry, surface, salt);
  mesh.position.set(x, y, z);
  return mesh;
};

type Vector = [number, number, number];

// Triangles for a flat face through the given corners, wound so it faces `out`
const fan = (ids: number[], at: (id: number) => Vector, out: Vector) => {
  const points = ids.map(at);
  const centre = points.reduce<Vector>(
    (sum, point) => [sum[0] + point[0] / ids.length, sum[1] + point[1] / ids.length, sum[2] + point[2] / ids.length],
    [0, 0, 0],
  );
  const length = Math.hypot(...out);
  const n: Vector = [out[0] / length, out[1] / length, out[2] / length];
  const helper: Vector = Math.abs(n[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0];
  const cross = (a: Vector, b: Vector): Vector => [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
  const raw = cross(helper, n);
  const rawLength = Math.hypot(...raw);
  const e1: Vector = [raw[0] / rawLength, raw[1] / rawLength, raw[2] / rawLength];
  const e2 = cross(n, e1);
  const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ordered = ids
    .map((id, index) => {
      const offset: Vector = [points[index][0] - centre[0], points[index][1] - centre[1], points[index][2] - centre[2]];
      return {angle: Math.atan2(dot(offset, e2), dot(offset, e1)), id};
    })
    .sort((a, b) => a.angle - b.angle)
    .map(({id}) => id);
  const triangles: number[] = [];
  for (let index = 1; index < ordered.length - 1; index += 1) {
    triangles.push(ordered[0], ordered[index], ordered[index + 1]);
  }
  return triangles;
};

// A box with every edge cut back: 24 corners, four to a face, joined across the edges and at the corners. Each
// corner keeps its face's direction, so the faces stay flat and the cut edges shade as if they were round.
const SOFT = (() => {
  const corners: [number, number, number, number][] = [];
  [0, 1, 2].forEach((axis) =>
    [-1, 1].forEach((sign) => [-1, 1].forEach((a) => [-1, 1].forEach((b) => corners.push([axis, sign, a, b])))),
  );
  const idOf = (axis: number, sign: number, where: Vector) =>
    (axis * 2 + (sign > 0 ? 1 : 0)) * 4 + (where[(axis + 1) % 3] > 0 ? 2 : 0) + (where[(axis + 2) % 3] > 0 ? 1 : 0);
  const at = (id: number): Vector => {
    const [axis, sign, a, b] = corners[id];
    const point: Vector = [0, 0, 0];
    point[axis] = sign;
    point[(axis + 1) % 3] = a * 0.7;
    point[(axis + 2) % 3] = b * 0.7;
    return point;
  };
  const index: number[] = [];
  const signs = [-1, 1];
  // Faces
  [0, 1, 2].forEach((axis) =>
    signs.forEach((sign) => {
      const out: Vector = [0, 0, 0];
      out[axis] = sign;
      index.push(
        ...fan(
          [0, 1, 2, 3].map((corner) => (axis * 2 + (sign > 0 ? 1 : 0)) * 4 + corner),
          at,
          out,
        ),
      );
    }),
  );
  // Edges
  [
    [0, 1, 2],
    [1, 2, 0],
    [2, 0, 1],
  ].forEach(([first, second, along]) =>
    signs.forEach((a) =>
      signs.forEach((b) => {
        const out: Vector = [0, 0, 0];
        out[first] = a;
        out[second] = b;
        const ids = signs.flatMap((c) => {
          const where: Vector = [0, 0, 0];
          where[first] = a;
          where[second] = b;
          where[along] = c;
          return [idOf(first, a, where), idOf(second, b, where)];
        });
        index.push(...fan(ids, at, out));
      }),
    ),
  );
  // Corners
  signs.forEach((x) =>
    signs.forEach((y) =>
      signs.forEach((z) => {
        const where: Vector = [x, y, z];
        index.push(...fan([idOf(0, x, where), idOf(1, y, where), idOf(2, z, where)], at, where));
      }),
    ),
  );
  const normals = new Float32Array(72);
  corners.forEach(([axis, sign], id) => {
    normals[id * 3 + axis] = sign;
  });
  return {corners, index, normals};
})();

// A block that sits on something: its top edges are cut back, its upright corners only shade as round, and it has
// no underside. Half the triangles of a soft box, for tiles, stones and anything else that is never seen from below.
const SEAT = (() => {
  const ring = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  const at = (id: number): Vector => {
    const [x, z] = ring[id % 4];
    const level = Math.floor(id / 4);
    if (level === 0) return [x * 0.7, 1, z * 0.7];
    return [x, level === 1 ? 0.7 : -1, z];
  };
  const index = [...fan([0, 1, 2, 3], at, [0, 1, 0])];
  ring.forEach((_, side) => {
    const next = (side + 1) % 4;
    const out: Vector = [ring[side][0] + ring[next][0], 0, ring[side][1] + ring[next][1]];
    index.push(...fan([side, next, 4 + next, 4 + side], at, [out[0], 2, out[2]]));
    index.push(...fan([4 + side, 4 + next, 8 + next, 8 + side], at, out));
  });
  const normals = new Float32Array(36);
  ring.forEach(([x, z], id) => {
    normals.set([0, 1, 0], id * 3);
    normals.set([x / Math.sqrt(3), 1 / Math.sqrt(3), z / Math.sqrt(3)], (4 + id) * 3);
    normals.set([x / Math.SQRT2, 0, z / Math.SQRT2], (8 + id) * 3);
  });
  return {index, normals, ring};
})();

const boxGeometry = (w: number, h: number, d: number, radius: number, seat: boolean) => {
  const geometry = new BufferGeometry();
  if (seat) {
    const cut = Math.min(radius, Math.min(w, d) * 0.49, h * 0.98);
    const positions = new Float32Array(36);
    SEAT.ring.forEach(([x, z], id) => {
      positions.set([x * (w / 2 - cut), h, z * (d / 2 - cut)], id * 3);
      positions.set([(x * w) / 2, h - cut, (z * d) / 2], (4 + id) * 3);
      positions.set([(x * w) / 2, 0, (z * d) / 2], (8 + id) * 3);
    });
    geometry.setAttribute('position', new BufferAttribute(positions, 3));
    geometry.setAttribute('normal', new BufferAttribute(SEAT.normals.slice(), 3));
    geometry.setIndex(SEAT.index);
    return geometry;
  }
  const half: Vector = [w / 2, h / 2, d / 2];
  const cut = Math.max(0, Math.min(radius, Math.min(w, h, d) * 0.49));
  const positions = new Float32Array(72);
  SOFT.corners.forEach(([axis, sign, a, b], id) => {
    const point: Vector = [0, 0, 0];
    point[axis] = sign * half[axis];
    point[(axis + 1) % 3] = a * (half[(axis + 1) % 3] - cut);
    point[(axis + 2) % 3] = b * (half[(axis + 2) % 3] - cut);
    positions.set([point[0], point[1] + h / 2, point[2]], id * 3);
  });
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(SOFT.normals.slice(), 3));
  // With nothing cut back the edges and corners have no area: the six faces are the whole box
  geometry.setIndex(cut < 0.003 ? SOFT.index.slice(0, 36) : SOFT.index);
  return geometry;
};

export interface ChunkOptions {
  // How far the edges are cut back. Left out, it follows the block's thinnest side; 0 leaves the edges sharp.
  radius?: number;
  // A number that picks this part's tone; left out, it comes from where the part stands
  salt?: number;
  // For a block that sits on something and is never seen from below: half the triangles, no underside
  seat?: boolean;
  // A turn about the vertical axis, in radians
  turn?: number;
}

// A soft-edged block w wide (x), h tall and d deep (z), standing on (x, y, z)
export const chunk = (
  w: number,
  h: number,
  d: number,
  material: Surface,
  x: number,
  y: number,
  z: number,
  {radius, salt, seat = false, turn = 0}: ChunkOptions = {},
) => {
  const least = Math.min(w, h, d);
  const mesh = part(boxGeometry(w, h, d, radius ?? Math.min(least * 0.24, 0.03), seat), material, x, y, z, salt);
  mesh.rotation.y = turn;
  return mesh;
};

// A box w wide (x), h tall and d deep (z), standing on (x, y, z)
export const box = (w: number, h: number, d: number, material: Surface, x: number, y: number, z: number, turn = 0) =>
  chunk(w, h, d, material, x, y, z, {turn});

const cuts = (length: number) => Math.max(1, Math.round(length / 0.22));

// A plain block cut into panels so its paint can drift across it: plaster walls, lawns and other broad surfaces
export const slab = (w: number, h: number, d: number, material: Surface, x: number, y: number, z: number) => {
  const geometry = new BoxGeometry(w, h, d, cuts(w), cuts(h), cuts(d)).translate(0, h / 2, 0);
  geometry.deleteAttribute('uv');
  return part(geometry, material, x, y, z);
};

// An upright cylinder of the given radius and height standing on (x, y, z). `top` narrows its top to a fraction of
// the base, for tapering towers, chimneys and barrels.
export const cylinder = (
  radius: number,
  h: number,
  material: Surface,
  x: number,
  y: number,
  z: number,
  {segments = 10, top = 1}: {segments?: number; top?: number} = {},
) => {
  const geometry = new CylinderGeometry(radius * top, radius, h, segments).translate(0, h / 2, 0);
  geometry.deleteAttribute('uv');
  return part(geometry, material, x, y, z);
};

// A cylinder lying along x (axis 'x') or z (axis 'z') with its centre at (x, y, z): logs, axles, barrels and wheels
export const roller = (
  radius: number,
  length: number,
  material: Surface,
  x: number,
  y: number,
  z: number,
  axis: 'x' | 'z',
  segments = 10,
) => {
  const geometry = new CylinderGeometry(radius, radius, length, segments);
  geometry.deleteAttribute('uv');
  if (axis === 'x') geometry.rotateZ(Math.PI / 2);
  else geometry.rotateX(Math.PI / 2);
  return part(geometry, material, x, y, z);
};

export const cone = (radius: number, h: number, material: Surface, x: number, y: number, z: number, segments = 8) => {
  const geometry = new ConeGeometry(radius, h, segments).translate(0, h / 2, 0);
  geometry.deleteAttribute('uv');
  return part(geometry, material, x, y, z);
};

// A plain gable roof w wide, h tall and d deep standing on (x, y, z), its ridge running along x or z. Roofs of
// separate tiles, thatch and boards are in `parts.ts`.
export const roof = (
  w: number,
  h: number,
  d: number,
  material: Surface,
  x: number,
  y: number,
  z: number,
  ridge: 'x' | 'z' = 'x',
) => {
  const along = ridge === 'x' ? w : d;
  const across = ridge === 'x' ? d : w;
  const l = -across / 2;
  const r = across / 2;
  const f = along / 2;
  const b = -along / 2;
  // prettier-ignore
  const positions = [
    // front and back gables
    l, 0, f, r, 0, f, 0, h, f,
    r, 0, b, l, 0, b, 0, h, b,
    // roof slopes
    l, 0, b, l, 0, f, 0, h, f, l, 0, b, 0, h, f, 0, h, b,
    r, 0, f, r, 0, b, 0, h, b, r, 0, f, 0, h, b, 0, h, f,
    // underside
    l, 0, b, r, 0, b, r, 0, f, l, 0, b, r, 0, f, l, 0, f,
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(positions), 3));
  if (ridge === 'x') geometry.rotateY(Math.PI / 2);
  geometry.computeVertexNormals();
  return part(geometry, material, x, y, z);
};

// A ball with every corner shared, so it shades as round
const BALLS = new Map<number, {index: number[]; points: Float32Array}>();

const ballOf = (detail: number) => {
  let ball = BALLS.get(detail);
  if (!ball) {
    const source = new IcosahedronGeometry(1, detail).getAttribute('position');
    const seen = new Map<string, number>();
    const points: number[] = [];
    const index: number[] = [];
    for (let vertex = 0; vertex < source.count; vertex += 1) {
      const x = source.getX(vertex);
      const y = source.getY(vertex);
      const z = source.getZ(vertex);
      const key = `${Math.round(x * 1e4)}:${Math.round(y * 1e4)}:${Math.round(z * 1e4)}`;
      let id = seen.get(key);
      if (id === undefined) {
        id = points.length / 3;
        points.push(x, y, z);
        seen.set(key, id);
      }
      index.push(id);
    }
    ball = {index, points: new Float32Array(points)};
    BALLS.set(detail, ball);
  }
  return ball;
};

// A round blob centred on (x, y, z): foliage, boulders, ore, flowers and smoke. Small blobs are drawn coarser.
export const blob = (
  rx: number,
  ry: number,
  rz: number,
  material: Surface,
  x: number,
  y: number,
  z: number,
  detail = Math.max(rx, ry, rz) > 0.07 ? 1 : 0,
) => {
  const {index, points} = ballOf(detail);
  const positions = new Float32Array(points.length);
  const normals = new Float32Array(points.length);
  for (let at = 0; at < points.length; at += 3) {
    positions[at] = points[at] * rx;
    positions[at + 1] = points[at + 1] * ry;
    positions[at + 2] = points[at + 2] * rz;
    const nx = points[at] / rx;
    const ny = points[at + 1] / ry;
    const nz = points[at + 2] / rz;
    const length = Math.hypot(nx, ny, nz) || 1;
    normals[at] = nx / length;
    normals[at + 1] = ny / length;
    normals[at + 2] = nz / length;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new BufferAttribute(normals, 3));
  geometry.setIndex(index);
  return part(geometry, material, x, y, z);
};

// A straight beam between two points, for frames, braces, scaffolds and spokes. `thickness` is its height on the
// wall; `depth`, when it differs, is how far it stands off it.
export const beam = (
  thickness: number,
  material: Surface,
  from: [number, number, number],
  to: [number, number, number],
  {depth = thickness, radius}: {depth?: number; radius?: number} = {},
) => {
  const [ax, ay, az] = from;
  const [bx, by, bz] = to;
  const length = Math.hypot(bx - ax, by - ay, bz - az);
  const least = Math.min(thickness, depth);
  // The block is built standing, then laid along +z, which `lookAt` points at the far end
  const geometry = boxGeometry(depth, length, thickness, radius ?? Math.min(least * 0.24, 0.03), false).rotateX(
    Math.PI / 2,
  );
  const mesh = coat(geometry, material, saltOf(ax + bx, ay + by, az + bz));
  const pivot = new Group();
  pivot.position.set(ax, ay, az);
  pivot.lookAt(bx, by, bz);
  pivot.add(mesh);
  return pivot;
};

export const group = (...children: Object3D[]) => {
  const result = new Group();
  children.forEach((child) => result.add(child));
  return result;
};

// Parts built around the origin facing +z, moved to (x, y, z) and turned by quarter turns: 1 makes them face +x,
// 2 makes them face -z and 3 makes them face -x
export const facing = (x: number, y: number, z: number, quarter: number, ...children: Object3D[]) => {
  const pivot = group(...children);
  pivot.position.set(x, y, z);
  pivot.rotation.y = (quarter * Math.PI) / 2;
  return pivot;
};

// Gentle motion that explains what a building does. The parts are placed around a pivot at (x, y, z), in the pivot's
// own coordinates, and the map moves the pivot:
// - nod: rocks about the z axis by a few degrees, like a pump jack or a bellows
// - spin: turns about the x axis, like a water wheel or a winch
// - turn: turns slowly about the vertical axis, like a windmill cap
// - flicker: pulses in size, like fire in a furnace mouth
// - sway: leans a little back and forth, like a flag, a sail or a crop
// - bob: rises and falls a little, like a boat on the water
// - puff: rises and fades, like chimney smoke; parts should be small blobs near the pivot
export type Motion = 'bob' | 'flicker' | 'nod' | 'puff' | 'spin' | 'sway' | 'turn';

export const animated = (motion: Motion, x: number, y: number, z: number, ...children: Object3D[]) => {
  const pivot = group(...children);
  pivot.position.set(x, y, z);
  pivot.userData.motion = motion;
  return pivot;
};

// A simple pennant on a pole, for country markers on weapons, defenses and docks
export const pennant = (color: string, x: number, y: number, z: number, height = 0.55) =>
  group(
    cylinder(0.018, height, 'timber', x, y, z, {segments: 6}),
    chunk(0.008, height * 0.32, height * 0.42, dye(color, {double: true}), x, y + height * 0.62, z + height * 0.21, {
      radius: 0,
    }),
  );

export interface ModelOptions {
  // Country colour for flags, sails and pennants
  color: string;
  // Building level from 1 to 5; models may add small details as it rises
  level: number;
  // For a piece that joins its own kind on the next tile: the sides on which it carries on, as the letters n, e, s, w
  links?: string;
  // A stable number per object for small variations
  seed: number;
  size: number;
}

export type ModelBuilder = (options: ModelOptions) => Group;

// Gives every piece under `object` a shade of its own. A paint with several colours does this by itself; a roof laid
// in one colour needs it done afterwards.
export const mottled = <T extends Object3D>(object: T, seed: number, amount = 0.14) => {
  let index = 0;
  object.traverse((child) => {
    const colors = (child as Mesh).geometry?.getAttribute('color');
    if (!colors) return;
    const scale = 1 + (hash(seed, index, 17) - 0.5) * amount;
    index += 1;
    for (let at = 0; at < colors.count; at += 1) {
      colors.setXYZ(at, colors.getX(at) * scale, colors.getY(at) * scale, colors.getZ(at) * scale);
    }
  });
  return object;
};

// Deterministic 0..1 noise for small variations that stay put between renders
export const jitter = (seed: number, salt = 0) => {
  const value = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

export const releaseKit = () => {
  materials.forEach((material) => material.dispose());
  materials.clear();
};
