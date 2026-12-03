import {animated, beam, blob, box, cone, cylinder, group, jitter, ModelBuilder, Paint, roller, roof} from './kit';

// A barrel standing on (x, y, z): two staved halves that bulge at the middle, bound with an iron hoop
const barrel = (x: number, y: number, z: number) => [
  cylinder(0.095, 0.13, 'wood', x, y, z, {segments: 10, top: 1.12}),
  cylinder(0.106, 0.13, 'wood', x, y + 0.13, z, {segments: 10, top: 0.9}),
  cylinder(0.11, 0.03, 'ironDark', x, y + 0.115, z, {segments: 10}),
];

// A plank crate with a dark strap round its middle
const crate = (size: number, x: number, y: number, z: number, turn = 0) => [
  box(size, size, size, 'plank', x, y, z, turn),
  box(size + 0.012, 0.035, size + 0.012, 'timber', x, y + size * 0.45, z, turn),
];

// A plump grain sack standing on (x, y, z), its neck tied off with a cord under a little tuft
const sack = (x: number, y: number, z: number, tie: Paint, size = 1) => [
  blob(0.084 * size, 0.1 * size, 0.08 * size, 'canvas', x, y + 0.068 * size, z, 1),
  cylinder(0.027 * size, 0.03 * size, tie, x, y + 0.158 * size, z, {segments: 6}),
  blob(0.042 * size, 0.03 * size, 0.042 * size, 'canvas', x, y + 0.196 * size, z, 1),
];

// A blast furnace: a tapering stone stack with a glowing mouth and a smoking throat, leather bellows, coal and ingots
export const furnace: ModelBuilder = () => {
  const x = 0.76;
  const z = 0.72;
  const top = 1.06;
  // Radius of the stack at height y
  const radius = (y: number) => 0.52 - (y - 0.16) * 0.25;
  return group(
    box(1.84, 0.04, 1.84, 'cobble', 1, 0, 1),
    // Stack on a heavy plinth, bound with iron bands, with a dark lip round a glowing throat and a puff of smoke
    cylinder(0.58, 0.12, 'stoneDark', x, 0.04, z, {segments: 8}),
    cylinder(radius(0.16), top - 0.16, 'stone', x, 0.16, z, {segments: 8, top: radius(top) / radius(0.16)}),
    ...[0.44, 0.78].map((y) => cylinder(radius(y) + 0.02, 0.045, 'iron', x, y, z, {segments: 8, top: 0.98})),
    cylinder(radius(top) + 0.05, 0.08, 'stoneDark', x, top - 0.02, z, {segments: 8}),
    cylinder(radius(top) - 0.03, 0.01, 'ember', x, top + 0.06, z, {segments: 8}),
    cylinder(radius(top) - 0.13, 0.016, 'fire', x, top + 0.06, z, {segments: 8}),
    animated(
      'puff',
      x,
      top + 0.13,
      z,
      blob(0.1, 0.065, 0.1, 'snow', 0, 0.04, 0, 1),
      blob(0.075, 0.055, 0.075, 'snow', 0.08, 0.08, -0.07, 1),
      blob(0.06, 0.045, 0.06, 'snow', -0.08, 0.07, 0.06, 1),
    ),
    // Casting arch on the sunny face: a gabled stone bay round a red-hot mouth with flames, and a runnel of iron
    box(0.52, 0.48, 0.36, 'stone', x, 0.04, z + 0.48),
    roof(0.6, 0.18, 0.42, 'stoneDark', x, 0.52, z + 0.5, 'z'),
    box(0.34, 0.22, 0.02, 'stoneDark', x, 0.04, z + 0.67),
    roller(0.17, 0.02, 'stoneDark', x, 0.26, z + 0.67, 'z', 12),
    box(0.24, 0.22, 0.02, 'ember', x, 0.04, z + 0.685),
    roller(0.12, 0.02, 'ember', x, 0.26, z + 0.685, 'z', 12),
    animated(
      'flicker',
      x,
      0.04,
      z + 0.71,
      cone(0.07, 0.2, 'fire', 0, 0, 0, 6),
      cone(0.05, 0.13, 'fire', -0.075, 0, 0, 6),
      cone(0.05, 0.14, 'fire', 0.075, 0, 0, 6),
    ),
    box(0.07, 0.006, 0.36, 'fire', x, 0.04, z + 0.88),
    // Bellows on stone blocks, blowing into the flank through an iron nozzle, and the rocking lever that works them
    box(0.1, 0.1, 0.24, 'stoneDark', 1.5, 0.04, 0.64),
    box(0.1, 0.1, 0.24, 'stoneDark', 1.76, 0.04, 0.64),
    box(0.3, 0.03, 0.26, 'plank', 1.56, 0.14, 0.64),
    cylinder(0.15, 0.03, 'plank', 1.72, 0.14, 0.64, {segments: 8}),
    blob(0.22, 0.09, 0.14, 'leather', 1.66, 0.22, 0.64, 1),
    box(0.3, 0.03, 0.26, 'plank', 1.56, 0.29, 0.64),
    cylinder(0.15, 0.03, 'plank', 1.72, 0.29, 0.64, {segments: 8}),
    roller(0.035, 0.22, 'iron', 1.32, 0.22, 0.64, 'x', 8),
    box(0.06, 0.46, 0.06, 'plank', 1.88, 0.04, 0.64),
    beam(0.035, 'plank', [1.58, 0.44, 0.64], [1.91, 0.52, 0.64]),
    beam(0.02, 'iron', [1.63, 0.31, 0.64], [1.63, 0.46, 0.64]),
    // A heap of coal with a shovel in it, and a stack of cast ingots
    blob(0.22, 0.13, 0.19, 'coal', 0.34, 0.04, 1.6),
    blob(0.14, 0.1, 0.13, 'coal', 0.54, 0.04, 1.74),
    blob(0.11, 0.08, 0.1, 'coal', 0.2, 0.04, 1.8),
    blob(0.05, 0.04, 0.05, 'coal', 0.62, 0.05, 1.5),
    beam(0.025, 'plank', [0.36, 0.1, 1.64], [0.46, 0.44, 1.74]),
    box(0.08, 0.025, 0.025, 'plank', 0.46, 0.43, 1.74),
    ...[1.49, 1.59, 1.69].map((row) => box(0.24, 0.05, 0.075, 'iron', 1.5, 0.04, row)),
    ...[1.44, 1.56].map((column) => box(0.075, 0.05, 0.24, 'iron', column, 0.09, 1.59)),
    box(0.24, 0.05, 0.075, 'iron', 1.5, 0.14, 1.59),
  );
};

// A workshop: a tall timber-framed hall with open doors on a workbench, a lean-to over lumber, an anvil and a sign
export const workshop: ModelBuilder = () => {
  // Door leaves hinged on the jambs and swung out; `angle` 0 would close a leaf across +x
  const leaves = [
    {angle: (5 * Math.PI) / 6, hinge: 0.78},
    {angle: Math.PI / 15, hinge: 1.62},
  ].flatMap(({angle, hinge}) => {
    const width = 0.4;
    const [ax, az] = [Math.cos(angle), Math.sin(angle)];
    const [nx, nz] = ax > 0 ? [-az, ax] : [az, -ax];
    const at = (share: number, y: number): [number, number, number] => [
      hinge + ax * width * share + nx * 0.03,
      y,
      2.04 + az * width * share + nz * 0.03,
    ];
    const [mx, , mz] = at(0.5, 0);
    return [
      box(width, 0.66, 0.035, 'plank', hinge + (ax * width) / 2, 0.04, 2.04 + (az * width) / 2, -angle),
      box(width * 0.9, 0.05, 0.02, 'timber', mx, 0.1, mz, -angle),
      box(width * 0.9, 0.05, 0.02, 'timber', mx, 0.58, mz, -angle),
      beam(0.035, 'timber', at(0.12, 0.15), at(0.88, 0.58)),
    ];
  });
  return group(
    box(2.84, 0.04, 2.84, 'cobble', 1.5, 0, 1.5),
    // Plaster walls round an open bay behind the doors, with dark panelling and a workbench inside
    box(1.56, 0.8, 1.4, 'plaster', 1.2, 0.04, 1.02),
    box(0.36, 0.8, 0.3, 'plaster', 0.6, 0.04, 1.87),
    box(0.36, 0.8, 0.3, 'plaster', 1.8, 0.04, 1.87),
    box(0.84, 0.12, 0.3, 'plaster', 1.2, 0.72, 1.87),
    box(0.84, 0.68, 0.01, 'timber', 1.2, 0.04, 1.725),
    box(0.52, 0.04, 0.15, 'plank', 1.1, 0.28, 1.81),
    box(0.4, 0.24, 0.1, 'wood', 1.1, 0.04, 1.8),
    // Timber frame: wall plate, corner posts, door posts, a rail and windows on the sides
    box(1.6, 0.05, 1.74, 'timber', 1.2, 0.79, 1.17),
    ...[
      [0.42, 0.32],
      [1.98, 0.32],
      [0.42, 2.02],
      [1.98, 2.02],
    ].map(([px, pz]) => box(0.07, 0.8, 0.07, 'timber', px, 0.04, pz)),
    box(0.06, 0.72, 0.07, 'timber', 0.78, 0.04, 2.0),
    box(0.06, 0.72, 0.07, 'timber', 1.62, 0.04, 2.0),
    box(0.02, 0.05, 0.68, 'timber', 1.99, 0.42, 1.68),
    box(0.02, 0.17, 0.22, 'window', 1.99, 0.5, 1.76),
    box(0.02, 0.17, 0.22, 'window', 0.41, 0.5, 1.0),
    ...leaves,
    // Tall tiled roof with plastered gables, the front one jettied out on a beam and braced with timbers
    roof(1.8, 0.88, 1.92, 'roofTile', 1.2, 0.84, 1.17, 'z'),
    roof(1.5, 0.733, 0.02, 'plaster', 1.2, 0.84, 2.14, 'z'),
    roof(1.5, 0.733, 0.02, 'plaster', 1.2, 0.84, 0.2, 'z'),
    box(1.62, 0.06, 0.16, 'timber', 1.2, 0.8, 2.08),
    box(0.05, 0.58, 0.015, 'timber', 1.2, 0.86, 2.157),
    beam(0.04, 'timber', [0.66, 0.88, 2.157], [1.17, 1.38, 2.157]),
    beam(0.04, 'timber', [1.74, 0.88, 2.157], [1.23, 1.38, 2.157]),
    // Sign with a hammer, hanging from the jetty over the doors
    box(0.014, 0.06, 0.014, 'ironDark', 1.06, 0.74, 2.165),
    box(0.014, 0.06, 0.014, 'ironDark', 1.34, 0.74, 2.165),
    box(0.36, 0.13, 0.025, 'plank', 1.2, 0.61, 2.1725),
    box(0.14, 0.035, 0.012, 'ironDark', 1.2, 0.69, 2.19),
    box(0.025, 0.07, 0.012, 'ironDark', 1.2, 0.625, 2.19),
    // Lean-to on posts over a stack of sawn boards
    roof(1.5, 0.26, 1.0, 'plank', 1.98, 0.56, 0.84, 'z'),
    box(0.06, 0.5, 0.06, 'wood', 2.66, 0.04, 0.4),
    box(0.06, 0.5, 0.06, 'wood', 2.66, 0.04, 1.28),
    box(0.06, 0.05, 1.0, 'wood', 2.66, 0.53, 0.84),
    ...[2.18, 2.42].flatMap((column) => [
      box(0.22, 0.05, 0.86, 'woodCut', column, 0.04, 0.84),
      box(0.22, 0.05, 0.86, 'woodCut', column, 0.11, 0.84),
    ]),
    box(0.5, 0.02, 0.04, 'wood', 2.3, 0.09, 1.18),
    box(0.22, 0.05, 0.86, 'woodCut', 2.3, 0.16, 0.84),
    // Logs waiting for the saw
    roller(0.075, 0.56, 'wood', 2.42, 0.115, 2.42, 'x', 8),
    roller(0.075, 0.56, 'wood', 2.42, 0.115, 2.58, 'x', 8),
    roller(0.075, 0.56, 'wood', 2.45, 0.245, 2.5, 'x', 8),
    // Cart wheel against the wall: rim, four spokes and an iron hub
    roller(0.19, 0.04, 'wood', 2.05, 0.22, 1.62, 'x', 12),
    beam(0.03, 'timber', [2.075, 0.06, 1.62], [2.075, 0.38, 1.62]),
    beam(0.03, 'timber', [2.075, 0.22, 1.46], [2.075, 0.22, 1.78]),
    roller(0.045, 0.06, 'ironDark', 2.08, 0.22, 1.62, 'x', 8),
    // Anvil on a stump by the door
    cylinder(0.12, 0.18, 'wood', 0.55, 0.04, 2.5, {segments: 8}),
    box(0.14, 0.03, 0.1, 'ironDark', 0.55, 0.22, 2.5),
    box(0.07, 0.05, 0.06, 'ironDark', 0.55, 0.25, 2.5),
    box(0.22, 0.05, 0.09, 'ironDark', 0.56, 0.3, 2.5),
    roller(0.025, 0.08, 'ironDark', 0.7, 0.325, 2.5, 'x', 6),
  );
};

// A warehouse: a long storehouse under a wide slate roof with a hoist on its gable, goods out front and a hand cart
export const warehouse: ModelBuilder = ({seed}) =>
  group(
    box(2.84, 0.04, 2.84, 'cobble', 1.5, 0, 1.5),
    // Stone plinth, warm plaster walls and a timber frame
    box(1.98, 0.12, 1.44, 'stone', 1.17, 0.04, 1.02),
    box(1.94, 0.62, 1.4, 'plasterWarm', 1.17, 0.16, 1.02),
    box(1.98, 0.05, 1.44, 'timber', 1.17, 0.74, 1.02),
    ...[
      [0.2, 0.32],
      [2.14, 0.32],
      [0.2, 1.72],
      [2.14, 1.72],
    ].map(([px, pz]) => box(0.07, 0.62, 0.07, 'timber', px, 0.16, pz)),
    ...[0.85, 1.5].map((px) => box(0.06, 0.6, 1.46, 'timber', px, 0.16, 1.02)),
    beam(0.035, 'timber', [0.27, 0.18, 1.735], [0.82, 0.72, 1.735]),
    beam(0.035, 'timber', [2.07, 0.18, 1.735], [1.53, 0.72, 1.735]),
    box(0.14, 0.1, 0.02, 'timber', 1.17, 0.54, 1.725),
    // Wide slate roof with plastered gables, jettied out on a beam over the loading doors
    roof(2.14, 0.72, 1.74, 'roofSlate', 1.17, 0.79, 1.02, 'x'),
    roof(0.02, 0.596, 1.44, 'plasterWarm', 2.245, 0.79, 1.02, 'x'),
    roof(0.02, 0.596, 1.44, 'plasterWarm', 0.095, 0.79, 1.02, 'x'),
    box(0.12, 0.06, 1.48, 'timber', 2.2, 0.74, 1.02),
    // Loading doors below, an open loft door above and a hoist beam with a sack on its rope
    box(0.03, 0.56, 0.6, 'wood', 2.15, 0.04, 1.02),
    box(0.012, 0.56, 0.02, 'timber', 2.168, 0.04, 1.02),
    beam(0.025, 'timber', [2.17, 0.1, 0.76], [2.17, 0.54, 0.99]),
    beam(0.025, 'timber', [2.17, 0.1, 1.28], [2.17, 0.54, 1.05]),
    box(0.04, 0.6, 0.05, 'timber', 2.155, 0.04, 0.7),
    box(0.04, 0.6, 0.05, 'timber', 2.155, 0.04, 1.34),
    box(0.05, 0.06, 0.7, 'timber', 2.16, 0.6, 1.02),
    box(0.02, 0.28, 0.26, 'timber', 2.255, 0.84, 1.02),
    box(0.14, 0.28, 0.02, 'wood', 2.32, 0.84, 1.16),
    box(0.48, 0.07, 0.07, 'timber', 2.42, 1.2, 1.02),
    roof(0.5, 0.1, 0.16, 'roofSlate', 2.42, 1.27, 1.02, 'x'),
    roller(0.05, 0.025, 'ironDark', 2.6, 1.15, 1.02, 'z', 8),
    box(0.012, 0.3, 0.012, 'rope', 2.65, 0.85, 1.02),
    ...sack(2.65, 0.66, 1.02, 'rope'),
    // Crates, barrels and sacks along the front
    ...crate(0.26, 0.42, 0.04, 2.04),
    ...crate(0.26, 0.7, 0.04, 2.0),
    ...crate(0.22, 0.56, 0.3, 2.02, 0.3),
    ...barrel(1.14, 0.04, 1.98),
    ...barrel(1.37, 0.04, 2.03),
    ...[
      [1.66, 2.0],
      [1.86, 2.06],
    ].flatMap(([sx, sz], index) => sack(sx, 0.04, sz, 'rope', 1.2 + jitter(seed, index) * 0.15)),
    // Hand cart with a crate aboard
    box(0.32, 0.05, 0.4, 'wood', 2.55, 0.2, 1.6),
    roller(0.13, 0.04, 'timber', 2.35, 0.13, 1.55, 'x', 10),
    roller(0.13, 0.04, 'timber', 2.75, 0.13, 1.55, 'x', 10),
    beam(0.03, 'wood', [2.43, 0.24, 1.8], [2.43, 0.12, 2.15]),
    beam(0.03, 'wood', [2.67, 0.24, 1.8], [2.67, 0.12, 2.15]),
    ...crate(0.2, 2.55, 0.25, 1.56, 0.2),
  );

// A grain silo: a tall whitewashed silo and a small one under tiled cones, a granary on staddles, sacks and a cart
export const silo: ModelBuilder = ({seed}) =>
  group(
    box(2.84, 0.04, 2.84, 'cobble', 1.5, 0, 1.5),
    // The tall silo: stone footing, a timber band and eaves ring, a tiled cone, a ladder up its sunny side and a hatch
    cylinder(0.5, 0.12, 'stone', 0.98, 0.04, 0.95, {segments: 12}),
    cylinder(0.42, 1.2, 'plasterWarm', 0.98, 0.16, 0.95, {segments: 12}),
    ...[0.5, 1.3].map((y) => cylinder(0.434, 0.05, 'timber', 0.98, y, 0.95, {segments: 12})),
    cone(0.55, 0.46, 'roofTile', 0.98, 1.34, 0.95, 12),
    cylinder(0.035, 0.08, 'timber', 0.98, 1.79, 0.95, {segments: 6, top: 0.4}),
    box(0.03, 1.24, 0.03, 'timber', 0.9, 0.04, 1.39),
    box(0.03, 1.24, 0.03, 'timber', 1.06, 0.04, 1.39),
    ...[0.26, 0.46, 0.66, 0.86, 1.06].map((y) => box(0.16, 0.02, 0.02, 'timber', 0.98, y, 1.39)),
    box(0.03, 0.3, 0.22, 'timber', 1.41, 0.16, 0.95),
    // The small silo with a spout over the cart
    cylinder(0.36, 0.1, 'stone', 2.18, 0.04, 0.8, {segments: 12}),
    cylinder(0.29, 0.78, 'plasterWarm', 2.18, 0.14, 0.8, {segments: 12}),
    ...[0.42, 0.86].map((y) => cylinder(0.302, 0.045, 'timber', 2.18, y, 0.8, {segments: 12})),
    cone(0.4, 0.36, 'roofTile', 2.18, 0.9, 0.8, 12),
    beam(0.07, 'wood', [2.18, 0.7, 1.02], [2.18, 0.5, 1.5]),
    // Two-wheeled cart heaped with wheat under the spout
    box(0.6, 0.08, 0.38, 'wood', 2.2, 0.24, 1.66),
    roller(0.17, 0.05, 'timber', 2.2, 0.17, 1.44, 'z', 10),
    roller(0.17, 0.05, 'timber', 2.2, 0.17, 1.88, 'z', 10),
    roller(0.04, 0.54, 'timber', 2.2, 0.17, 1.66, 'z', 6),
    beam(0.035, 'wood', [2.48, 0.28, 1.56], [2.88, 0.08, 1.56]),
    beam(0.035, 'wood', [2.48, 0.28, 1.76], [2.88, 0.08, 1.76]),
    blob(0.3, 0.16, 0.19, 'wheat', 2.2, 0.32, 1.66),
    // Granary shed raised on staddle stones
    ...[
      [0.32, 1.98],
      [0.92, 1.98],
      [0.32, 2.46],
      [0.92, 2.46],
    ].flatMap(([px, pz]) => [
      cylinder(0.045, 0.14, 'stone', px, 0.04, pz, {segments: 6, top: 0.65}),
      cylinder(0.08, 0.035, 'stone', px, 0.18, pz, {segments: 8}),
    ]),
    box(0.84, 0.04, 0.66, 'timber', 0.62, 0.215, 2.22),
    box(0.78, 0.36, 0.6, 'plank', 0.62, 0.255, 2.22),
    ...[
      [1.01, 1.92],
      [0.23, 2.52],
      [1.01, 2.52],
    ].map(([px, pz]) => box(0.05, 0.36, 0.05, 'timber', px, 0.255, pz)),
    roof(0.96, 0.34, 0.8, 'thatch', 0.62, 0.615, 2.22, 'x'),
    box(0.2, 0.28, 0.02, 'timber', 0.62, 0.255, 2.53),
    // Sacks of grain
    ...[
      [1.42, 1.86],
      [1.64, 1.84],
      [1.52, 2.06],
      [2.3, 2.46],
      [2.52, 2.54],
    ].flatMap(([sx, sz], index) => sack(sx, 0.04, sz, 'timber', 1.15 + jitter(seed, index) * 0.15)),
  );
