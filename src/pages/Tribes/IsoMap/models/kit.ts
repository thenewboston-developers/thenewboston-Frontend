// The miniature kit every map object is built from: a small paint box and a handful of unit shapes. Every shape is
// one shared geometry scaled into place and every paint one shared material, so a busy plot costs little memory and
// everything on the map reads as one set of painted models.
//
// Model space: x runs along columns, z along rows and y up, in tile units. A model for an n × n footprint stands in
// the box [0, n] × [0, n] with its base at y = 0. In the default view the camera looks from the +x/+z corner, the
// sun lights +z faces (left on screen) and +x faces (right on screen) sit in shade.

import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  FrontSide,
  Group,
  IcosahedronGeometry,
  Material,
  Mesh,
  MeshStandardMaterial,
  Object3D,
} from 'three';

export const PAINT = {
  // Walls and roofs
  plaster: '#efe3c8',
  plasterWarm: '#e6d2ac',
  timber: '#5e3a22',
  wood: '#8a5a34',
  woodLight: '#b27a48',
  plank: '#c38d57',
  woodCut: '#ddb07a',
  thatch: '#c9a35b',
  thatchDark: '#a57f3f',
  roofTile: '#b65a3a',
  roofTileDark: '#8f4329',
  roofSlate: '#56636b',
  roofSlateDark: '#424d54',
  roofGreen: '#3e6b55',
  // Stone and metal
  stone: '#a3aaa6',
  stoneLight: '#c8cec9',
  stoneDark: '#737d7c',
  cobble: '#aaa18e',
  iron: '#87959d',
  ironDark: '#4a535a',
  brass: '#c9a24a',
  gold: '#e6aa3c',
  // Cloth, rope and leather
  cloth: '#efe6d2',
  canvas: '#e2d7bc',
  rope: '#b99a6b',
  leather: '#8f5730',
  hide: '#b9794a',
  // Earth, crops and plants
  soil: '#7c5a39',
  soilDark: '#5a4029',
  furrow: '#6a4c2f',
  wheat: '#e3b341',
  wheatLight: '#f1d27c',
  crop: '#a9b957',
  foliage: '#4a8f5c',
  foliageDark: '#2f6b4f',
  foliageLight: '#7bb86a',
  pine: '#2c6650',
  trunk: '#6b4a2f',
  // Resources
  coal: '#2a2e32',
  coalLight: '#454b52',
  ore: '#c7773f',
  oreDark: '#9b5527',
  oil: '#1b1917',
  ice: '#d3e9f0',
  snow: '#f3f7f6',
  water: '#3c8ea8',
  // Light
  window: '#2b3936',
  glow: '#ffcf73',
  fire: '#ff9a3c',
  ember: '#d9573b',
};

export type Paint = keyof typeof PAINT;
export type Surface = Paint | Material;

const METALS = new Set<Paint>(['iron', 'ironDark', 'brass', 'gold']);
const GLOWS: Partial<Record<Paint, number>> = {fire: 1.6, glow: 1.1};

const materials = new Map<string, MeshStandardMaterial>();

const shared = <T extends {userData: Record<string, unknown>}>(value: T) => {
  value.userData.shared = true;
  return value;
};

// One matte, flat-shaded material per paint, like enamel on a miniature
export const paint = (name: Paint) => {
  let material = materials.get(name);
  if (!material) {
    const metal = METALS.has(name);
    const glow = GLOWS[name];
    material = shared(
      new MeshStandardMaterial({
        color: PAINT[name],
        emissive: glow ? new Color(PAINT[name]) : new Color('#000000'),
        emissiveIntensity: glow ?? 0,
        flatShading: true,
        metalness: metal ? 0.35 : 0,
        roughness: metal ? 0.42 : 0.84,
      }),
    );
    materials.set(name, material);
  }
  return material;
};

// A country colour or other one-off colour, such as a banner or a sail
export const dye = (hex: string, {double = false} = {}) => {
  const key = `dye:${hex}:${double}`;
  let material = materials.get(key);
  if (!material) {
    material = shared(
      new MeshStandardMaterial({
        color: hex,
        flatShading: true,
        roughness: 0.78,
        side: double ? DoubleSide : FrontSide,
      }),
    );
    materials.set(key, material);
  }
  return material;
};

const surface = (value: Surface) => (typeof value === 'string' ? paint(value) : value);

const geometries = new Map<string, BufferGeometry>();

const unitGeometry = (key: string, create: () => BufferGeometry) => {
  let geometry = geometries.get(key);
  if (!geometry) {
    geometry = shared(create());
    geometries.set(key, geometry);
  }
  return geometry;
};

// A triangular prism one unit wide, deep and tall, base at y = 0, with its ridge running along z
const prism = () => {
  const l = -0.5;
  const r = 0.5;
  const f = 0.5;
  const b = -0.5;
  // prettier-ignore
  const positions = [
    // front and back gables
    l, 0, f, r, 0, f, 0, 1, f,
    r, 0, b, l, 0, b, 0, 1, b,
    // roof slopes
    l, 0, b, l, 0, f, 0, 1, f, l, 0, b, 0, 1, f, 0, 1, b,
    r, 0, f, r, 0, b, 0, 1, b, r, 0, f, 0, 1, b, 0, 1, f,
    // underside
    l, 0, b, r, 0, b, r, 0, f, l, 0, b, r, 0, f, l, 0, f,
  ];
  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
  geometry.computeVertexNormals();
  return geometry;
};

const GEOMETRY = {
  box: () => unitGeometry('box', () => new BoxGeometry(1, 1, 1).translate(0, 0.5, 0)),
  cone: (segments: number) =>
    unitGeometry(`cone:${segments}`, () => new ConeGeometry(1, 1, segments).translate(0, 0.5, 0)),
  cylinder: (segments: number, top: number) =>
    unitGeometry(`cylinder:${segments}:${top}`, () => new CylinderGeometry(top, 1, 1, segments).translate(0, 0.5, 0)),
  prism: () => unitGeometry('prism', prism),
  sphere: (detail: number) => unitGeometry(`sphere:${detail}`, () => new IcosahedronGeometry(1, detail)),
};

const place = (mesh: Mesh, x: number, y: number, z: number, rotation = 0) => {
  mesh.position.set(x, y, z);
  mesh.rotation.y = rotation;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
};

// A box w wide (x), h tall and d deep (z), standing on (x, y, z)
export const box = (w: number, h: number, d: number, material: Surface, x: number, y: number, z: number, turn = 0) => {
  const mesh = new Mesh(GEOMETRY.box(), surface(material));
  mesh.scale.set(w, h, d);
  return place(mesh, x, y, z, turn);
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
  const mesh = new Mesh(GEOMETRY.cylinder(segments, top), surface(material));
  mesh.scale.set(radius, h, radius);
  return place(mesh, x, y, z);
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
  const mesh = new Mesh(GEOMETRY.cylinder(segments, 1), surface(material));
  mesh.scale.set(radius, length, radius);
  // The unit cylinder stands on its base; centre it before laying it down
  const pivot = new Group();
  mesh.position.set(0, -length / 2, 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  pivot.add(mesh);
  pivot.position.set(x, y, z);
  if (axis === 'x') pivot.rotation.z = Math.PI / 2;
  else pivot.rotation.x = Math.PI / 2;
  return pivot;
};

export const cone = (radius: number, h: number, material: Surface, x: number, y: number, z: number, segments = 8) => {
  const mesh = new Mesh(GEOMETRY.cone(segments), surface(material));
  mesh.scale.set(radius, h, radius);
  return place(mesh, x, y, z);
};

// A gable roof w wide, h tall and d deep standing on (x, y, z), its ridge running along x or z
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
  const mesh = new Mesh(GEOMETRY.prism(), surface(material));
  if (ridge === 'x') {
    mesh.scale.set(d, h, w);
    return place(mesh, x, y, z, Math.PI / 2);
  }
  mesh.scale.set(w, h, d);
  return place(mesh, x, y, z);
};

// A faceted blob centred on (x, y, z): foliage, boulders, ore and smoke
export const blob = (
  rx: number,
  ry: number,
  rz: number,
  material: Surface,
  x: number,
  y: number,
  z: number,
  detail = 0,
) => {
  const mesh = new Mesh(GEOMETRY.sphere(detail), surface(material));
  mesh.scale.set(rx, ry, rz);
  return place(mesh, x, y, z);
};

// A straight beam between two points, for frames, braces, scaffolds and spokes
export const beam = (
  thickness: number,
  material: Surface,
  from: [number, number, number],
  to: [number, number, number],
) => {
  const [ax, ay, az] = from;
  const [bx, by, bz] = to;
  const length = Math.hypot(bx - ax, by - ay, bz - az);
  const mesh = new Mesh(GEOMETRY.box(), surface(material));
  mesh.scale.set(thickness, length, thickness);
  mesh.position.set(0, 0, 0);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const pivot = new Group();
  pivot.position.set(ax, ay, az);
  pivot.lookAt(bx, by, bz);
  // lookAt points +z at the target; the unit box rises along +y
  mesh.rotation.x = Math.PI / 2;
  pivot.add(mesh);
  return pivot;
};

export const group = (...children: Object3D[]) => {
  const result = new Group();
  children.forEach((child) => result.add(child));
  return result;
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
    box(0.006, height * 0.32, height * 0.42, dye(color, {double: true}), x, y + height * 0.62, z + height * 0.21),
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

// Deterministic 0..1 noise for small variations that stay put between renders
export const jitter = (seed: number, salt = 0) => {
  const value = Math.sin(seed * 12.9898 + salt * 78.233) * 43758.5453;
  return value - Math.floor(value);
};

export const releaseKit = () => {
  materials.forEach((material) => material.dispose());
  materials.clear();
  geometries.forEach((geometry) => geometry.dispose());
  geometries.clear();
};
