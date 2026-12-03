// Resource buildings: the camps, mines, quarry and well that gather raw materials. Each has one big shape that reads
// from far away (a log stack, a rocky mound, a headframe, a stepped cut, a lodge, a derrick) and a few honest details.

import {animated, beam, blob, box, cone, cylinder, group, jitter, ModelBuilder, Paint, roller, roof} from './kit';

// A log lying along z with pale cut ends: a slightly longer core pokes out of the bark at both ends
const log = (radius: number, length: number, x: number, y: number, z: number) =>
  group(
    roller(radius, length, 'trunk', x, y, z, 'z', 9),
    roller(radius * 0.74, length + 0.02, 'woodCut', x, y, z, 'z', 9),
  );

// A tapering timber tower: four legs, a ring of rails at each level and braces across the two faces the camera sees
const tower = (
  paint: Paint,
  cx: number,
  cz: number,
  foot: number,
  head: number,
  height: number,
  levels: number[],
  thickness = 0.05,
) => {
  const half = (y: number) => foot + ((head - foot) * y) / height;
  const corners = [
    [-1, -1],
    [1, -1],
    [-1, 1],
    [1, 1],
  ];
  const stops = [0.04, ...levels];
  return group(
    ...corners.map(([sx, sz]) =>
      beam(thickness, paint, [cx + sx * foot, 0.04, cz + sz * foot], [cx + sx * head, height, cz + sz * head]),
    ),
    ...levels.flatMap((y) => {
      const h = half(y);
      return [
        box(2 * h, thickness * 0.8, thickness * 0.8, paint, cx, y, cz + h),
        box(2 * h, thickness * 0.8, thickness * 0.8, paint, cx, y, cz - h),
        box(thickness * 0.8, thickness * 0.8, 2 * h, paint, cx + h, y, cz),
        box(thickness * 0.8, thickness * 0.8, 2 * h, paint, cx - h, y, cz),
      ];
    }),
    ...levels.flatMap((y, index) => {
      const a = half(stops[index]);
      const b = half(y);
      const flip = index % 2 === 0 ? 1 : -1;
      return [
        beam(thickness * 0.7, paint, [cx - flip * a, stops[index], cz + a], [cx + flip * b, y, cz + b]),
        beam(thickness * 0.7, paint, [cx + a, stops[index], cz + flip * a], [cx + b, y, cz - flip * b]),
      ];
    }),
  );
};

// A lumber camp: an open shed with a plank roof over a saw bench, a big stack of logs showing pale cut ends, a
// chopping stump with an axe and two young pines at the back corner
export const lumberCamp: ModelBuilder = ({seed}) => {
  const radius = 0.1;
  const stack = [
    [0.3, 0],
    [0.5, 0],
    [0.7, 0],
    [0.4, 1],
    [0.6, 1],
    [0.5, 2],
  ].map(([x, row], index) =>
    log(radius, 0.76 + jitter(seed, index) * 0.1, x, 0.04 + radius + row * radius * Math.sqrt(3), 1.42),
  );
  return group(
    box(1.8, 0.04, 1.8, 'soil', 1, 0, 1),
    // Log stack held by stakes, cut ends toward the sunlit side
    ...stack,
    ...[
      [0.17, 1.12],
      [0.17, 1.72],
      [0.83, 1.12],
      [0.83, 1.72],
    ].map(([x, z]) => box(0.05, 0.42, 0.05, 'timber', x, 0.04, z)),
    // Shed: four posts, eave rails and a plank gable roof with battens
    ...[
      [1.02, 0.24],
      [1.8, 0.24],
      [1.02, 0.96],
      [1.8, 0.96],
    ].map(([x, z]) => box(0.08, 0.68, 0.08, 'timber', x, 0.04, z)),
    box(0.86, 0.06, 0.06, 'timber', 1.41, 0.66, 0.96),
    box(0.86, 0.06, 0.06, 'timber', 1.41, 0.66, 0.24),
    roof(1.04, 0.34, 0.96, 'plank', 1.41, 0.72, 0.6, 'x'),
    box(1.04, 0.05, 0.06, 'wood', 1.41, 1.03, 0.6),
    ...[1.04, 1.41, 1.78].map((x) => beam(0.035, 'wood', [x, 0.73, 1.07], [x, 1.06, 0.61])),
    // Saw bench: two trestles carrying a log, a long saw standing in the cut and sawdust beneath
    blob(0.26, 0.03, 0.2, 'woodCut', 1.62, 0.04, 0.72),
    ...[1.16, 1.62].flatMap((x) => [
      box(0.07, 0.05, 0.34, 'wood', x, 0.22, 0.7),
      beam(0.04, 'wood', [x, 0.04, 0.54], [x, 0.23, 0.64]),
      beam(0.04, 'wood', [x, 0.04, 0.86], [x, 0.23, 0.76]),
    ]),
    roller(0.085, 0.84, 'trunk', 1.45, 0.355, 0.7, 'x', 9),
    roller(0.065, 0.86, 'woodCut', 1.45, 0.355, 0.7, 'x', 9),
    box(0.014, 0.12, 0.46, 'iron', 1.74, 0.39, 0.7),
    box(0.03, 0.14, 0.03, 'wood', 1.74, 0.41, 0.46),
    box(0.03, 0.14, 0.03, 'wood', 1.74, 0.41, 0.94),
    // Sawn boards stacked by the shed
    box(0.62, 0.035, 0.15, 'woodLight', 1.42, 0.04, 1.22),
    box(0.6, 0.035, 0.15, 'woodLight', 1.45, 0.075, 1.24),
    box(0.58, 0.035, 0.15, 'woodLight', 1.4, 0.11, 1.21),
    // Chopping stump with an axe bitten into it, and split firewood
    cylinder(0.14, 0.2, 'trunk', 1.5, 0.04, 1.6, {segments: 9}),
    cylinder(0.115, 0.012, 'woodCut', 1.5, 0.24, 1.6, {segments: 9}),
    box(0.11, 0.07, 0.025, 'iron', 1.46, 0.21, 1.6),
    beam(0.03, 'wood', [1.49, 0.26, 1.6], [1.66, 0.46, 1.68]),
    box(0.06, 0.06, 0.16, 'woodCut', 1.78, 0.04, 1.45, 0.4),
    box(0.06, 0.06, 0.16, 'woodCut', 1.3, 0.04, 1.8, -0.6),
    // Two young pines at the back corner
    cylinder(0.035, 0.22, 'trunk', 0.32, 0.04, 0.31, {segments: 6}),
    cone(0.25, 0.52, 'pine', 0.32, 0.22, 0.31, 7),
    cone(0.18, 0.46, 'pine', 0.32, 0.54, 0.31, 7),
    cylinder(0.025, 0.16, 'trunk', 0.26, 0.04, 0.74, {segments: 6}),
    cone(0.17, 0.36, 'pine', 0.26, 0.16, 0.74, 7),
    cone(0.12, 0.3, 'pine', 0.26, 0.38, 0.74, 7),
  );
};

// An iron mine: a timber-framed adit cut into a rocky mound streaked with rust-red ore, rails bringing a loaded cart
// out to an ore pile, and a lantern by the entrance
export const ironMine: ModelBuilder = () =>
  group(
    box(1.8, 0.04, 1.8, 'soil', 1, 0, 1),
    // Rocky mound
    blob(0.66, 0.62, 0.56, 'stone', 0.82, 0.24, 0.58),
    blob(0.42, 0.4, 0.4, 'stoneDark', 0.48, 0.2, 0.42),
    blob(0.5, 0.46, 0.48, 'stoneDark', 1.38, 0.16, 0.6),
    blob(0.4, 0.36, 0.42, 'stoneDark', 0.46, 0.1, 1.0),
    blob(0.38, 0.4, 0.34, 'stone', 0.92, 0.66, 0.46),
    // Ore showing through the rock
    blob(0.16, 0.1, 0.13, 'ore', 1.57, 0.26, 0.85),
    blob(0.08, 0.06, 0.07, 'oreDark', 1.7, 0.2, 0.74),
    blob(0.13, 0.09, 0.11, 'oreDark', 0.57, 0.47, 0.86),
    blob(0.14, 0.08, 0.12, 'ore', 0.97, 0.885, 0.57),
    blob(0.14, 0.09, 0.12, 'oreDark', 1.44, 0.46, 0.73),
    // Adit: a dark mouth in a heavy timber frame
    box(0.38, 0.46, 0.3, 'window', 0.9, 0.04, 1.02),
    box(0.09, 0.48, 0.09, 'timber', 0.67, 0.04, 1.19),
    box(0.09, 0.48, 0.09, 'timber', 1.13, 0.04, 1.19),
    box(0.64, 0.1, 0.14, 'timber', 0.9, 0.5, 1.19),
    beam(0.045, 'wood', [0.69, 0.36, 1.25], [0.8, 0.5, 1.25]),
    beam(0.045, 'wood', [1.11, 0.36, 1.25], [1.0, 0.5, 1.25]),
    // Pick leaning on the frame
    beam(0.025, 'wood', [0.55, 0.04, 1.34], [0.6, 0.4, 1.27]),
    box(0.18, 0.03, 0.03, 'ironDark', 0.6, 0.38, 1.27),
    // Rails on sleepers
    ...[1.32, 1.54, 1.76].map((z) => box(0.34, 0.025, 0.06, 'timber', 0.9, 0.04, z)),
    ...[0.8, 1.0].map((x) => box(0.025, 0.03, 0.7, 'ironDark', x, 0.065, 1.55)),
    // Mine cart heaped with ore
    roller(0.055, 0.24, 'ironDark', 0.9, 0.12, 1.52, 'x', 8),
    roller(0.055, 0.24, 'ironDark', 0.9, 0.12, 1.74, 'x', 8),
    box(0.34, 0.16, 0.4, 'wood', 0.9, 0.15, 1.63),
    box(0.35, 0.03, 0.41, 'ironDark', 0.9, 0.27, 1.63),
    blob(0.15, 0.09, 0.17, 'ore', 0.9, 0.31, 1.63),
    blob(0.09, 0.07, 0.09, 'oreDark', 0.84, 0.36, 1.57),
    blob(0.08, 0.06, 0.08, 'ore', 0.96, 0.36, 1.71),
    // Ore pile
    blob(0.26, 0.17, 0.24, 'oreDark', 1.52, 0.06, 1.44),
    blob(0.18, 0.14, 0.17, 'ore', 1.48, 0.17, 1.4),
    blob(0.13, 0.1, 0.12, 'ore', 1.68, 0.09, 1.64),
    blob(0.09, 0.07, 0.09, 'oreDark', 1.38, 0.06, 1.68),
    // Lantern hung from the frame
    beam(0.012, 'ironDark', [1.16, 0.5, 1.27], [1.16, 0.43, 1.27]),
    box(0.07, 0.02, 0.07, 'ironDark', 1.16, 0.42, 1.27),
    box(0.055, 0.08, 0.055, 'glow', 1.16, 0.34, 1.27),
  );

// A coal mine: a stout timber headframe over the shaft with a big winding wheel turning on top, backstays braced
// toward the rope drum, a heap of coal and a loaded cart on rails
export const coalMine: ModelBuilder = () => {
  // The shaft sits under the frame; the wheel rides forward of it so the hoist rope drops straight into the shaft
  const [cx, cz] = [0.62, 0.56];
  const [wheelY, wheelZ, radius] = [1.1, 0.76, 0.24];
  const drumZ = 1.58;
  return group(
    box(1.8, 0.04, 1.8, 'soil', 1, 0, 1),
    // Shaft collar
    box(0.44, 0.07, 0.44, 'timber', cx, 0.04, cz),
    box(0.3, 0.075, 0.3, 'coal', cx, 0.04, cz),
    // Headframe: four stout legs, sheave beams on top carrying the wheel's bearings, and backstays leaning toward the
    // drum against the pull of the rope
    tower('wood', cx, cz, 0.25, 0.1, 0.9, [0.46, 0.8], 0.075),
    ...[-1, 1].flatMap((side) => [
      box(0.06, 0.06, 0.42, 'timber', cx + side * 0.1, 0.9, cz + 0.09),
      box(0.05, 0.14, 0.09, 'timber', cx + side * 0.1, 0.96, wheelZ),
      beam(0.07, 'wood', [cx + side * 0.1, 0.92, cz + 0.27], [cx + side * 0.17, 0.04, cz + 0.76]),
    ]),
    animated(
      'spin',
      cx,
      wheelY,
      wheelZ,
      roller(radius, 0.04, 'iron', 0, 0, 0, 'x', 16),
      roller(radius - 0.05, 0.046, 'ironDark', 0, 0, 0, 'x', 16),
      box(0.05, 2 * radius - 0.08, 0.035, 'iron', 0, 0.04 - radius, 0),
      box(0.05, 0.035, 2 * radius - 0.08, 'iron', 0, -0.0175, 0),
      roller(0.04, 0.26, 'ironDark', 0, 0, 0, 'x', 8),
    ),
    // Hoist rope off the back of the wheel down the shaft, and the drum rope leaving the wheel 35° above its front
    beam(0.018, 'rope', [cx, wheelY, wheelZ - radius], [cx, 0.44, wheelZ - radius]),
    cylinder(0.07, 0.1, 'ironDark', cx, 0.34, wheelZ - radius, {segments: 8}),
    beam(0.018, 'rope', [cx, wheelY + radius * 0.574, wheelZ + radius * 0.819], [cx, 0.35, drumZ]),
    // Rope drum on a timber frame
    box(0.05, 0.3, 0.1, 'timber', cx - 0.16, 0.04, drumZ),
    box(0.05, 0.3, 0.1, 'timber', cx + 0.16, 0.04, drumZ),
    roller(0.08, 0.27, 'rope', cx, 0.27, drumZ, 'x', 10),
    roller(0.1, 0.02, 'timber', cx - 0.125, 0.27, drumZ, 'x', 10),
    roller(0.1, 0.02, 'timber', cx + 0.125, 0.27, drumZ, 'x', 10),
    // Rails out of the headframe with a loaded cart
    ...[1.12, 1.42, 1.72].map((x) => box(0.06, 0.025, 0.34, 'timber', x, 0.04, cz)),
    ...[cz - 0.1, cz + 0.1].map((z) => box(1.02, 0.03, 0.025, 'ironDark', 1.37, 0.065, z)),
    roller(0.055, 0.24, 'ironDark', 1.34, 0.12, cz, 'z', 8),
    roller(0.055, 0.24, 'ironDark', 1.58, 0.12, cz, 'z', 8),
    box(0.42, 0.16, 0.34, 'wood', 1.46, 0.15, cz),
    box(0.43, 0.03, 0.35, 'ironDark', 1.46, 0.27, cz),
    blob(0.18, 0.09, 0.14, 'coal', 1.46, 0.31, cz),
    blob(0.09, 0.06, 0.08, 'coalLight', 1.4, 0.36, cz - 0.04),
    // Coal heap with a shovel stuck in it
    cone(0.44, 0.4, 'coal', 1.42, 0.04, 1.42, 8),
    blob(0.11, 0.07, 0.11, 'coalLight', 1.4, 0.2, 1.66),
    blob(0.1, 0.07, 0.1, 'coalLight', 1.64, 0.21, 1.36),
    blob(0.08, 0.06, 0.08, 'coalLight', 1.45, 0.37, 1.45),
    blob(0.1, 0.07, 0.1, 'coal', 1.76, 0.06, 1.68),
    blob(0.08, 0.05, 0.08, 'coalLight', 1.12, 0.05, 1.74),
    beam(0.03, 'wood', [1.52, 0.26, 1.58], [1.64, 0.58, 1.68]),
    box(0.1, 0.12, 0.02, 'ironDark', 1.5, 0.18, 1.57, -0.7),
  );
};

// A quarry: three steps cut into a rock ridge with pale freshly cut faces, a stack of cut blocks and a timber derrick
// crane with a block swinging gently from its rope
export const quarry: ModelBuilder = () =>
  group(
    box(1.82, 0.04, 1.82, 'soil', 1, 0, 1),
    // Steps cut into the ridge: weathered stone with pale fresh faces toward the camera
    ...[
      [1.42, 0.92, 0.3],
      [1.12, 0.64, 0.56],
      [0.8, 0.36, 0.82],
    ].flatMap(([w, d, top]) => [
      box(w, top - 0.04, d, 'stone', 0.1 + w / 2, 0.04, 0.1 + d / 2),
      box(w - 0.02, top - 0.07, 0.02, 'stoneLight', 0.1 + w / 2, 0.04, 0.1 + d),
      box(0.02, top - 0.07, d - 0.02, 'stoneLight', 0.1 + w, 0.04, 0.1 + d / 2),
    ]),
    // Seams where the next blocks will be split off
    ...[0.5, 0.92].map((x) => box(0.016, 0.23, 0.012, 'stone', x, 0.04, 1.031)),
    box(0.016, 0.23, 0.012, 'stone', 0.86, 0.31, 0.751),
    box(0.012, 0.23, 0.016, 'stone', 1.531, 0.04, 0.56),
    // Rough rock crowning the ridge
    blob(0.3, 0.22, 0.22, 'stoneDark', 0.36, 0.82, 0.26),
    blob(0.24, 0.18, 0.2, 'stoneDark', 0.78, 0.82, 0.24),
    blob(0.22, 0.18, 0.2, 'stone', 1.1, 0.56, 0.26),
    blob(0.18, 0.2, 0.18, 'stone', 0.22, 0.56, 0.6),
    blob(0.2, 0.15, 0.2, 'stoneDark', 1.4, 0.3, 0.26),
    // Ladder up the steps
    beam(0.025, 'wood', [0.4, 0.3, 0.92], [0.4, 0.64, 0.72]),
    beam(0.025, 'wood', [0.56, 0.3, 0.92], [0.56, 0.64, 0.72]),
    ...[0.4, 0.5, 0.6].map((y) => box(0.16, 0.02, 0.02, 'wood', 0.48, y, 0.92 - (y - 0.3) * 0.59)),
    // A block split off the lowest step
    box(0.24, 0.16, 0.2, 'stoneLight', 1.18, 0.3, 0.86),
    // Cut blocks stacked on a sledge
    box(0.62, 0.05, 0.3, 'plank', 0.48, 0.04, 1.62),
    box(0.28, 0.18, 0.26, 'stoneLight', 0.33, 0.09, 1.62),
    box(0.28, 0.18, 0.26, 'stoneLight', 0.63, 0.09, 1.62),
    box(0.28, 0.16, 0.24, 'stoneLight', 0.48, 0.27, 1.62),
    // Derrick crane: mast with a winch, guy ropes and a raised boom swung out over open ground, lowering a block
    box(0.24, 0.06, 0.24, 'timber', 1.74, 0.04, 0.6),
    box(0.085, 1.24, 0.085, 'wood', 1.74, 0.04, 0.6),
    roller(0.055, 0.17, 'rope', 1.74, 0.42, 0.68, 'x', 8),
    beam(0.075, 'wood', [1.7, 0.2, 0.66], [1.5, 1.02, 1.45]),
    beam(0.016, 'rope', [1.74, 1.26, 0.6], [1.5, 1.02, 1.45]),
    beam(0.012, 'rope', [1.74, 1.26, 0.6], [1.92, 0.04, 0.1]),
    beam(0.012, 'rope', [1.74, 1.26, 0.6], [1.92, 0.04, 1.4]),
    animated(
      'sway',
      1.5,
      1.02,
      1.45,
      beam(0.018, 'rope', [0, 0, 0], [0, -0.6, 0]),
      box(0.045, 0.05, 0.045, 'iron', 0, -0.64, 0),
      box(0.26, 0.15, 0.22, 'stoneLight', 0, -0.79, 0),
    ),
    // Rubble
    blob(0.07, 0.05, 0.07, 'stone', 1.0, 0.05, 1.72),
    blob(0.05, 0.04, 0.05, 'stoneDark', 1.5, 0.05, 1.62),
  );

// A hunting lodge: a log cabin under a thatched roof with a big pair of antlers over the door on its gable, a hide
// stretched on a frame, a rack of drying meat and a small campfire
export const huntingLodge: ModelBuilder = () => {
  // Four courses of chunky logs on every wall; the gable walls' logs sit half a course higher so the corners cross
  const courses = [0, 1, 2, 3];
  const thick = 0.068;
  return group(
    box(1.8, 0.04, 1.8, 'soil', 1, 0, 1),
    // Log walls with crossed corners
    box(1.08, 0.54, 0.78, 'timber', 0.76, 0.04, 0.58),
    ...courses.flatMap((i) =>
      [0.19, 0.97].map((z) => roller(thick, 1.26, 'wood', 0.76, 0.04 + thick + i * 0.13, z, 'x', 8)),
    ),
    ...courses.flatMap((i) =>
      [0.22, 1.3].map((x) => roller(thick, 0.96, 'wood', x, 0.04 + thick + 0.065 + i * 0.13, 0.58, 'z', 8)),
    ),
    // Thick thatched roof, a log gable under it and a stone chimney with a wider cap
    box(1.36, 0.06, 1.02, 'thatch', 0.76, 0.56, 0.58),
    roof(1.36, 0.46, 1.02, 'thatch', 0.76, 0.62, 0.58, 'x'),
    roof(1.38, 0.34, 0.76, 'wood', 0.765, 0.62, 0.58, 'x'),
    box(0.2, 0.86, 0.2, 'stone', 0.38, 0.3, 0.4),
    box(0.25, 0.07, 0.25, 'stone', 0.38, 1.16, 0.4),
    // Door set into the gable wall with a big pair of antlers mounted above it, a lit window on the long side
    box(0.09, 0.36, 0.24, 'timber', 1.335, 0.04, 0.58),
    box(0.14, 0.03, 0.3, 'stone', 1.45, 0.04, 0.58),
    box(0.04, 0.08, 0.08, 'cloth', 1.475, 0.66, 0.58),
    ...[-1, 1].flatMap((side) => [
      beam(0.034, 'cloth', [1.485, 0.71, 0.58 + side * 0.03], [1.49, 0.87, 0.58 + side * 0.24]),
      beam(0.026, 'cloth', [1.488, 0.78, 0.58 + side * 0.12], [1.49, 0.95, 0.58 + side * 0.1]),
    ]),
    box(0.18, 0.14, 0.1, 'glow', 0.95, 0.22, 0.995),
    box(0.06, 0.17, 0.1, 'timber', 0.83, 0.205, 1.0),
    box(0.06, 0.17, 0.1, 'timber', 1.07, 0.205, 1.0),
    // Hide stretched on a frame, its legs lashed to the corners
    box(0.05, 0.64, 0.05, 'timber', 0.26, 0.04, 1.45),
    box(0.05, 0.64, 0.05, 'timber', 0.8, 0.04, 1.45),
    box(0.6, 0.05, 0.05, 'timber', 0.53, 0.6, 1.45),
    box(0.6, 0.05, 0.05, 'timber', 0.53, 0.1, 1.45),
    blob(0.16, 0.18, 0.018, 'hide', 0.53, 0.375, 1.46, 1),
    beam(0.036, 'hide', [0.3, 0.59, 1.46], [0.76, 0.16, 1.46]),
    beam(0.036, 'hide', [0.76, 0.59, 1.46], [0.3, 0.16, 1.46]),
    // Drying rack hung with strips of meat
    box(0.04, 0.48, 0.04, 'wood', 1.46, 0.04, 1.62),
    box(0.04, 0.48, 0.04, 'wood', 1.86, 0.04, 1.62),
    roller(0.018, 0.46, 'wood', 1.66, 0.49, 1.62, 'x', 6),
    ...[1.54, 1.62, 1.7, 1.78].map((x, index) =>
      box(0.045, 0.18 + (index % 2) * 0.06, 0.02, 'roofTileDark', x, 0.3 - (index % 2) * 0.06, 1.62),
    ),
    // Campfire in a ring of stones
    ...[0, 1, 2, 3, 4, 5].map((index) => {
      const angle = (index / 6) * Math.PI * 2;
      return blob(0.05, 0.035, 0.05, 'stone', 1.1 + Math.cos(angle) * 0.13, 0.06, 1.5 + Math.sin(angle) * 0.13);
    }),
    roller(0.025, 0.22, 'timber', 1.1, 0.07, 1.5, 'x', 6),
    roller(0.025, 0.22, 'timber', 1.1, 0.09, 1.5, 'z', 6),
    animated(
      'flicker',
      1.1,
      0.08,
      1.5,
      cone(0.07, 0.2, 'fire', 0, 0, 0, 6),
      cone(0.045, 0.13, 'glow', 0.04, 0, 0.03, 5),
    ),
  );
};

// An oil well: a small lattice derrick, a wooden pump jack nodding over the wellhead, a black pool of spilt oil and
// a few barrels
export const oilWell: ModelBuilder = () => {
  const barrel = (x: number, z: number) =>
    group(
      cylinder(0.1, 0.26, 'wood', x, 0.04, z, {segments: 10}),
      cylinder(0.104, 0.025, 'ironDark', x, 0.08, z, {segments: 10}),
      cylinder(0.104, 0.025, 'ironDark', x, 0.23, z, {segments: 10}),
      cylinder(0.085, 0.01, 'oil', x, 0.3, z, {segments: 10}),
    );
  return group(
    box(1.8, 0.04, 1.8, 'soil', 1, 0, 1),
    // Lattice derrick on a plank floor with a crown block on top
    box(0.7, 0.05, 0.7, 'plank', 0.58, 0.04, 0.58),
    tower('timber', 0.58, 0.58, 0.3, 0.07, 1.22, [0.42, 0.8], 0.06),
    box(0.22, 0.08, 0.22, 'wood', 0.58, 1.2, 0.58),
    // Spilt oil
    cylinder(0.26, 0.012, 'oil', 1.26, 0.04, 0.66, {segments: 9}),
    cylinder(0.18, 0.012, 'oil', 1.5, 0.04, 0.86, {segments: 8}),
    cylinder(0.13, 0.012, 'oil', 1.08, 0.04, 0.94, {segments: 8}),
    // Pump jack: a skid, an A-frame, a crank wheel and the walking beam nodding over the wellhead
    box(0.96, 0.06, 0.22, 'timber', 1.3, 0.04, 1.5),
    beam(0.06, 'wood', [1.26, 0.1, 1.35], [1.26, 0.7, 1.5]),
    beam(0.06, 'wood', [1.26, 0.1, 1.65], [1.26, 0.7, 1.5]),
    box(0.12, 0.12, 0.12, 'timber', 0.98, 0.1, 1.5),
    roller(0.11, 0.035, 'iron', 0.98, 0.24, 1.58, 'z', 12),
    roller(0.03, 0.05, 'ironDark', 0.98, 0.24, 1.6, 'z', 8),
    beam(0.035, 'wood', [0.98, 0.32, 1.62], [0.9, 0.62, 1.6]),
    animated(
      'nod',
      1.26,
      0.72,
      1.5,
      box(0.8, 0.09, 0.09, 'wood', -0.1, -0.045, 0),
      // The horsehead: flat toward the pivot, curved where the bridle hangs from it
      box(0.17, 0.34, 0.15, 'timber', 0.3, -0.26, 0),
      roller(0.17, 0.15, 'timber', 0.385, -0.09, 0, 'z', 12),
      box(0.16, 0.14, 0.18, 'ironDark', -0.42, -0.18, 0),
      beam(0.014, 'ironDark', [0.555, -0.09, 0], [0.555, -0.44, 0]),
    ),
    // Wellhead
    cylinder(0.05, 0.18, 'ironDark', 1.815, 0.04, 1.5, {segments: 8}),
    cylinder(0.075, 0.03, 'iron', 1.815, 0.16, 1.5, {segments: 8}),
    // Barrels
    barrel(0.3, 1.66),
    barrel(0.54, 1.76),
    barrel(0.36, 1.42),
  );
};
