// The country's siege weapons. Each is built like the catapult (solid timber wheels with iron hubs, chunky frames)
// and points toward +x, its front.

import {animated, beam, blob, box, cone, cylinder, group, ModelBuilder, pennant, roller, roof} from './kit';

// A solid timber wheel with an iron hub on its outer face; `side` is -1 for a wheel on the -z side and 1 on the +z side
const wheel = (radius: number, x: number, z: number, side: number) => [
  roller(radius, 0.09, 'timber', x, radius, z, 'z', 12),
  roller(radius * 0.25, 0.04, 'iron', x, radius, z + side * 0.06, 'z', 8),
];

// The ram shed's plank roof climbs 1.3 for every unit in from its eaves (y 0.3 at z 0.4 and 1.6) to the ridge at z 1.
// A hide lying on one slope, from `top` down to its ragged lower `edge`, a hair above the planks.
const ramHide = (x: number, length: number, top: number, edge: number) => {
  const reach = Math.abs(edge - top);
  return roof(length, 1.3 * reach, 2 * reach, 'leather', x, 1.098 - 1.3 * Math.abs(edge - 1), top, 'x');
};

// Where the hides hang lowest on the +z slope: x, width and lower edge
const RAM_HIDES = [
  [0.38, 0.26, 1.5],
  [0.62, 0.2, 1.46],
  [0.86, 0.28, 1.53],
  [1.14, 0.24, 1.47],
];

// A battering ram: a wheeled shed with a steep plank roof under lashed hides, and a heavy log hung inside on ropes,
// its iron head jutting well out of the front
export const batteringRam: ModelBuilder = ({color}) =>
  group(
    ...[0.46, 1.14].flatMap((x) => [...wheel(0.17, x, 0.29, -1), ...wheel(0.17, x, 1.71, 1)]),
    // Chassis, its rails running out of the back as handles for the crew
    box(1.36, 0.1, 0.1, 'wood', 0.76, 0.2, 0.44),
    box(1.36, 0.1, 0.1, 'wood', 0.76, 0.2, 1.56),
    ...[0.22, 0.8, 1.38].map((x) => box(0.1, 0.08, 1.02, 'wood', x, 0.22, 1.0)),
    // Plank roof with a seam low on each side, a blanket of hides over the ridge with ragged edges, ropes lashing it
    // down and a ridge beam
    roof(1.2, 0.78, 1.2, 'plank', 0.8, 0.3, 1.0, 'x'),
    beam(0.015, 'timber', [0.21, 0.38, 1.54], [1.39, 0.38, 1.54]),
    beam(0.015, 'timber', [0.21, 0.38, 0.46], [1.39, 0.38, 0.46]),
    roof(1.08, 0.52, 0.8, 'leather', 0.8, 0.59, 1.0, 'x'),
    ...RAM_HIDES.flatMap(([x, width, edge]) => [ramHide(x, width, 1.3, edge), ramHide(x + 0.05, width, 0.7, 2 - edge)]),
    ...[0.44, 0.8, 1.16].flatMap((x) => [
      beam(0.02, 'rope', [x, 0.602, 1.4], [x, 1.122, 1.0]),
      beam(0.02, 'rope', [x, 0.602, 0.6], [x, 1.122, 1.0]),
    ]),
    box(1.28, 0.06, 0.08, 'timber', 0.8, 1.08, 1.0),
    // Dark openings at both ends, the ram log on its ropes and its iron head
    roof(0.02, 0.44, 0.56, 'window', 1.405, 0.3, 1.0, 'x'),
    roof(0.02, 0.44, 0.56, 'window', 0.195, 0.3, 1.0, 'x'),
    roller(0.1, 1.5, 'wood', 0.88, 0.44, 1.0, 'x'),
    roller(0.095, 0.01, 'plank', 0.125, 0.44, 1.0, 'x'),
    beam(0.02, 'rope', [1.44, 0.7, 0.9], [1.44, 0.52, 0.98]),
    beam(0.02, 'rope', [1.44, 0.7, 1.1], [1.44, 0.52, 1.02]),
    roller(0.115, 0.05, 'ironDark', 1.62, 0.44, 1.0, 'x'),
    roller(0.145, 0.14, 'iron', 1.73, 0.44, 1.0, 'x'),
    blob(0.1, 0.125, 0.125, 'iron', 1.82, 0.44, 1.0, 1),
    pennant(color, 0.13, 0.3, 1.56, 0.8),
  );

// A scorpion: a big torsion crossbow on a braced timber stand, cocked with a bolt in the slide and aimed along +x,
// with a rack of spare bolts beside it
export const scorpion: ModelBuilder = ({color}) => {
  const rack = [0.38, 0.52, 0.66, 0.8].flatMap((x) => [
    cylinder(0.02, 0.5, 'wood', x, 0.05, 1.72, {segments: 6}),
    cone(0.04, 0.1, 'ironDark', x, 0.55, 1.72, 6),
    box(0.008, 0.08, 0.08, 'cloth', x, 0.08, 1.72),
  ]);
  const arms = [-1, 1].flatMap((side) => [
    beam(0.1, 'wood', [1.42, 0.92, 0.95 + side * 0.24], [1.3, 0.92, 0.95 + side * 0.55]),
    beam(0.085, 'wood', [1.3, 0.92, 0.95 + side * 0.55], [1.07, 0.92, 0.95 + side * 0.8]),
    box(0.1, 0.1, 0.1, 'ironDark', 1.07, 0.87, 0.95 + side * 0.8),
    beam(0.018, 'rope', [1.07, 0.92, 0.95 + side * 0.8], [0.5, 0.96, 0.95]),
  ]);
  return group(
    // Stand: crossed sills, a stout post with four braces and an iron swivel
    box(1.3, 0.1, 0.15, 'timber', 0.95, 0, 0.95),
    box(0.15, 0.1, 1.3, 'timber', 0.95, 0, 0.95),
    box(0.17, 0.56, 0.17, 'wood', 0.95, 0.1, 0.95),
    beam(0.065, 'wood', [0.37, 0.1, 0.95], [0.89, 0.52, 0.95]),
    beam(0.065, 'wood', [1.53, 0.1, 0.95], [1.01, 0.52, 0.95]),
    beam(0.065, 'wood', [0.95, 0.1, 0.37], [0.95, 0.52, 0.89]),
    beam(0.065, 'wood', [0.95, 0.1, 1.53], [0.95, 0.52, 1.01]),
    cylinder(0.15, 0.05, 'iron', 0.95, 0.66, 0.95, {segments: 10}),
    box(0.32, 0.12, 0.28, 'wood', 0.95, 0.71, 0.95),
    // Stock with its slide groove, the trigger claw and the windlass at the back
    box(1.4, 0.1, 0.19, 'woodLight', 0.98, 0.83, 0.95),
    box(1.3, 0.012, 0.06, 'timber', 0.98, 0.93, 0.95),
    box(0.09, 0.07, 0.09, 'ironDark', 0.5, 0.93, 0.95),
    roller(0.06, 0.5, 'wood', 0.36, 0.8, 0.95, 'z'),
    ...[0.69, 1.21].flatMap((z) => [
      beam(0.035, 'wood', [0.36, 0.65, z], [0.36, 0.95, z]),
      beam(0.035, 'wood', [0.21, 0.8, z], [0.51, 0.8, z]),
    ]),
    // Bow: a frame with two rope skeins, curved arms with iron tips and the drawn string
    box(0.14, 0.07, 0.7, 'wood', 1.42, 0.7, 0.95),
    box(0.14, 0.07, 0.7, 'wood', 1.42, 1.08, 0.95),
    cylinder(0.065, 0.31, 'rope', 1.42, 0.77, 0.71, {segments: 8}),
    cylinder(0.065, 0.31, 'rope', 1.42, 0.77, 1.19, {segments: 8}),
    ...arms,
    // The loaded bolt
    beam(0.045, 'plank', [0.52, 0.96, 0.95], [1.7, 0.96, 0.95]),
    blob(0.1, 0.045, 0.045, 'ironDark', 1.76, 0.96, 0.95),
    box(0.14, 0.06, 0.012, 'cloth', 0.62, 0.96, 0.95),
    // Rack of spare bolts and the country's pennant
    box(0.62, 0.05, 0.16, 'wood', 0.59, 0, 1.72),
    box(0.62, 0.04, 0.1, 'wood', 0.59, 0.36, 1.72),
    ...rack,
    pennant(color, 0.2, 0, 1.56, 0.85),
  );
};

// A fire thrower: a wheeled cart carrying an iron-banded cask of oil on cradles, a bellows that pumps it and a long
// iron nozzle aimed along +x, a tongue of flame flickering at its mouth
export const fireThrower: ModelBuilder = ({color}) =>
  group(
    ...[0.48, 1.2].flatMap((x) => [...wheel(0.2, x, 0.4, -1), ...wheel(0.2, x, 1.6, 1)]),
    // Cart: rails, a plank bed and two cradles
    box(1.4, 0.1, 0.12, 'wood', 0.84, 0.24, 0.52),
    box(1.4, 0.1, 0.12, 'wood', 0.84, 0.24, 1.48),
    box(1.32, 0.05, 1.0, 'plank', 0.84, 0.34, 1.0),
    ...[0.66, 1.08].map((x) => box(0.1, 0.1, 0.56, 'wood', x, 0.39, 1.0)),
    // Oil tank: a big cask lying along the cart with iron hoops and a filler cap
    roller(0.27, 0.74, 'woodLight', 0.86, 0.68, 1.0, 'x', 12),
    ...[0.56, 0.86, 1.16].map((x) => roller(0.282, 0.045, 'ironDark', x, 0.68, 1.0, 'x', 12)),
    cylinder(0.06, 0.07, 'iron', 0.71, 0.93, 1.0, {segments: 8}),
    // Nozzle: a long iron pipe out of the cask's head on a rest, collared at the cask and flared at the mouth
    roller(0.06, 0.46, 'ironDark', 1.42, 0.68, 1.0, 'x'),
    roller(0.08, 0.05, 'iron', 1.24, 0.68, 1.0, 'x'),
    roller(0.095, 0.08, 'iron', 1.64, 0.68, 1.0, 'x'),
    box(0.07, 0.23, 0.16, 'wood', 1.48, 0.39, 1.0),
    // Flame: pale tongues licking forward and up from the mouth, red at the leading edge
    animated(
      'flicker',
      1.65,
      0.68,
      1.0,
      blob(0.12, 0.08, 0.085, 'fire', 0.12, 0, 0, 1),
      cone(0.085, 0.29, 'fire', 0.1, 0.02, 0, 6),
      cone(0.06, 0.19, 'fire', 0.2, 0.01, 0.04, 6),
      cone(0.055, 0.16, 'fire', 0.03, 0.01, -0.045, 6),
      blob(0.07, 0.05, 0.07, 'ember', 0.215, -0.03, 0, 1),
      cone(0.042, 0.13, 'ember', 0.24, -0.01, -0.03, 5),
    ),
    // Bellows behind the cask: dark folds between boards, the top board pumping on its hinge
    box(0.3, 0.03, 0.3, 'wood', 0.33, 0.39, 1.0),
    box(0.26, 0.06, 0.25, 'timber', 0.33, 0.42, 1.0),
    box(0.28, 0.02, 0.28, 'wood', 0.33, 0.48, 1.0),
    box(0.26, 0.06, 0.25, 'timber', 0.33, 0.5, 1.0),
    roller(0.035, 0.06, 'ironDark', 0.5, 0.47, 1.0, 'x'),
    animated(
      'nod',
      0.48,
      0.56,
      1.0,
      box(0.3, 0.03, 0.3, 'wood', -0.15, 0, 0),
      beam(0.035, 'wood', [-0.26, 0.03, 0], [-0.33, 0.28, 0]),
      box(0.04, 0.04, 0.24, 'wood', -0.33, 0.26, 0),
    ),
    // A spare cask of oil and the country's pennant
    roller(0.09, 0.2, 'woodLight', 1.36, 0.48, 1.36, 'x', 10),
    roller(0.095, 0.03, 'ironDark', 1.36, 0.48, 1.36, 'x', 10),
    pennant(color, 0.22, 0.39, 1.42, 0.7),
  );

// A counterweight trebuchet: a wheeled base, tall braced A-frames, a long throwing arm cocked down at the back with its
// sling laid in the trough, and a heavy box of stones raised at the front
export const trebuchet: ModelBuilder = ({color}) =>
  group(
    ...[0.6, 2.4].flatMap((x) => [...wheel(0.24, x, 0.82, -1), ...wheel(0.24, x, 2.18, 1)]),
    // Base frame and the trough the sling lies in
    box(2.4, 0.14, 0.16, 'wood', 1.5, 0.3, 0.95),
    box(2.4, 0.14, 0.16, 'wood', 1.5, 0.3, 2.05),
    ...[0.42, 1.5, 2.58].map((x) => box(0.16, 0.12, 1.26, 'wood', x, 0.32, 1.5)),
    box(1.3, 0.03, 0.34, 'plank', 1.1, 0.44, 1.5),
    // Tall A-frames with braces, joined at the top by the iron axle
    ...[0.95, 2.05].flatMap((z) => [
      beam(0.12, 'wood', [0.86, 0.44, z], [1.5, 1.76, z]),
      beam(0.12, 'wood', [2.14, 0.44, z], [1.5, 1.76, z]),
      beam(0.08, 'wood', [0.36, 0.44, z], [1.13, 1.0, z]),
      beam(0.08, 'wood', [2.64, 0.44, z], [1.87, 1.0, z]),
    ]),
    roller(0.065, 1.34, 'iron', 1.5, 1.74, 1.5, 'z', 8),
    // Windlass on the rear braces that winds the arm down, with spoked handles at both ends
    roller(0.07, 1.3, 'wood', 0.78, 0.745, 1.5, 'z'),
    roller(0.085, 0.3, 'rope', 0.78, 0.745, 1.5, 'z'),
    beam(0.02, 'rope', [0.72, 0.73, 1.5], [0.4, 0.55, 1.5]),
    ...[0.85, 2.15].flatMap((z) => [
      beam(0.035, 'wood', [0.78, 0.585, z], [0.78, 0.905, z]),
      beam(0.035, 'wood', [0.62, 0.745, z], [0.94, 0.745, z]),
    ]),
    // Throwing arm cocked down at the back, its sling and stone laid in the trough
    beam(0.15, 'woodLight', [1.76, 2.018, 1.5], [0.36, 0.52, 1.5]),
    beam(0.02, 'rope', [0.4, 0.5, 1.46], [0.98, 0.48, 1.46]),
    beam(0.02, 'rope', [0.4, 0.5, 1.54], [0.98, 0.48, 1.54]),
    box(0.14, 0.04, 0.14, 'rope', 1.02, 0.47, 1.5),
    blob(0.09, 0.08, 0.09, 'stone', 1.02, 0.56, 1.5),
    // Counterweight: an iron-strapped box of stones hung high from the short end
    beam(0.04, 'ironDark', [1.76, 1.98, 1.34], [1.76, 1.6, 1.34]),
    beam(0.04, 'ironDark', [1.76, 1.98, 1.66], [1.76, 1.6, 1.66]),
    box(0.56, 0.5, 0.6, 'timber', 1.76, 1.1, 1.5),
    box(0.58, 0.05, 0.62, 'ironDark', 1.76, 1.16, 1.5),
    box(0.58, 0.05, 0.62, 'ironDark', 1.76, 1.48, 1.5),
    blob(0.12, 0.07, 0.12, 'stoneDark', 1.68, 1.6, 1.42),
    blob(0.1, 0.06, 0.1, 'stone', 1.86, 1.6, 1.6),
    pennant(color, 0.33, 0.44, 2.06, 0.8),
    // Ammunition
    blob(0.13, 0.12, 0.13, 'stone', 2.62, 0.12, 2.62),
    blob(0.11, 0.1, 0.11, 'stoneDark', 2.38, 0.1, 2.72),
    blob(0.1, 0.09, 0.1, 'stone', 2.74, 0.09, 2.38),
  );

// A bombard: a huge iron-banded barrel on a heavy timber bed, braced against a backstop and aimed along +x, with a pile
// of stone shot, powder barrels and a rammer
export const bombard: ModelBuilder = ({color}) =>
  group(
    // Gun platform and the bed
    box(2.76, 0.04, 2.3, 'plank', 1.5, 0, 1.6),
    ...[0.84, 2.0, 2.38].map((z) => box(2.76, 0.004, 0.02, 'timber', 1.5, 0.04, z)),
    box(2.1, 0.16, 0.86, 'timber', 1.42, 0.04, 1.4),
    box(1.9, 0.2, 0.12, 'wood', 1.46, 0.2, 1.03),
    box(1.9, 0.2, 0.12, 'wood', 1.46, 0.2, 1.77),
    box(0.22, 0.5, 0.96, 'timber', 0.3, 0.04, 1.4),
    // Barrel: a wide bore with iron hoops, a narrower powder chamber behind
    roller(0.34, 1.5, 'ironDark', 1.86, 0.54, 1.4, 'x', 12),
    roller(0.25, 0.76, 'ironDark', 0.8, 0.54, 1.4, 'x', 12),
    ...[1.18, 1.52, 1.86, 2.2, 2.54].map((x) => roller(0.37, 0.07, 'iron', x, 0.54, 1.4, 'x', 12)),
    roller(0.28, 0.06, 'iron', 0.5, 0.54, 1.4, 'x', 12),
    roller(0.24, 0.02, 'oil', 2.615, 0.54, 1.4, 'x', 12),
    // Stone shot, powder barrels and the rammer
    blob(0.2, 0.19, 0.2, 'stone', 2.2, 0.23, 2.42, 1),
    blob(0.2, 0.19, 0.2, 'stoneDark', 2.6, 0.23, 2.42, 1),
    blob(0.2, 0.19, 0.2, 'stone', 2.4, 0.23, 2.1, 1),
    blob(0.2, 0.19, 0.2, 'stone', 2.4, 0.55, 2.3, 1),
    cylinder(0.12, 0.28, 'wood', 0.44, 0.04, 2.24, {segments: 10}),
    cylinder(0.125, 0.035, 'ironDark', 0.44, 0.09, 2.24, {segments: 10}),
    cylinder(0.125, 0.035, 'ironDark', 0.44, 0.23, 2.24, {segments: 10}),
    cylinder(0.11, 0.25, 'wood', 0.66, 0.04, 2.5, {segments: 10}),
    cylinder(0.115, 0.035, 'ironDark', 0.66, 0.2, 2.5, {segments: 10}),
    beam(0.05, 'timber', [0.92, 0.07, 2.6], [1.8, 0.07, 2.6]),
    roller(0.075, 0.16, 'wood', 1.86, 0.08, 2.6, 'x'),
    pennant(color, 0.22, 0.04, 0.5, 0.85),
  );
