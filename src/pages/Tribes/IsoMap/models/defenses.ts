import {beam, blob, box, cylinder, dye, group, jitter, ModelBuilder, pennant, roller, roof} from './kit';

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

// A stone wall along the +x and +z edges: a dark footing, a dressed cap and merlons along the top, squared piers at
// the open ends, steps up to the wall walk inside and a round corner tower flying the country's pennant
export const stoneWall: ModelBuilder = ({color, seed}) => {
  const centre = 1.7;
  const thick = 0.26;
  const top = 0.42;
  const tower = 1.58;
  // One arm of the wall from its open end into the tower; `along` is the axis it runs on
  const arm = (along: 'x' | 'z') => {
    const part = (
      width: number,
      h: number,
      length: number,
      paint: 'stone' | 'stoneDark' | 'stoneLight',
      y: number,
      position: number,
      across = centre,
    ) =>
      along === 'z'
        ? box(width, h, length, paint, across, y, position)
        : box(length, h, width, paint, position, y, across);
    return [
      part(thick + 0.06, 0.08, 1.36, 'stoneDark', 0.03, 0.8),
      part(thick, top - 0.03, 1.36, 'stone', 0.03, 0.8),
      part(thick + 0.04, 0.05, 1.36, 'stoneLight', top, 0.8),
      ...[0.46, 0.74, 1.02, 1.3].map((position) => part(thick - 0.02, 0.11, 0.15, 'stone', top + 0.05, position)),
      // A squared pier closing the open end
      part(thick + 0.08, top + 0.14, 0.22, 'stone', 0.03, 0.2),
      part(thick + 0.12, 0.05, 0.26, 'stoneLight', top + 0.17, 0.2),
      // A few proud stones on the outer face
      ...[0, 1, 2].map((index) => {
        const position = 0.5 + index * 0.3 + jitter(seed, index + (along === 'z' ? 0 : 5)) * 0.12;
        const y = 0.1 + jitter(seed, index + 11) * 0.2;
        const paint = index === 1 ? 'stoneDark' : 'stoneLight';
        return along === 'z'
          ? box(0.012, 0.07, 0.15, paint, centre + thick / 2 + 0.004, y, position)
          : box(0.15, 0.07, 0.012, paint, position, y, centre + thick / 2 + 0.004);
      }),
    ];
  };
  // A point around the tower, `angle` from +z; the slits and the door sit on the cylinder's flats
  const around = (angle: number, radius: number) => [
    tower + Math.sin(angle) * radius,
    tower + Math.cos(angle) * radius,
  ];
  // A tidy crown of merlons flush with the rim, one facing the camera and one at each side of the silhouette
  const merlons = Array.from({length: 8}, (_, index) => {
    const angle = (index * Math.PI) / 4;
    const [x, z] = around(angle, 0.29);
    return box(0.11, 0.1, 0.09, 'stone', x, 0.64, z, angle);
  });
  const slits = [Math.PI / 4, (17 * Math.PI) / 12].map((angle) => {
    const [x, z] = around(angle, 0.312);
    return box(0.05, 0.16, 0.02, 'window', x, 0.26, z, angle);
  });
  const [doorX, doorZ] = around((5 * Math.PI) / 4, 0.312);
  return group(
    box(1.86, 0.03, 1.86, 'cobble', 1, 0, 1),
    ...arm('z'),
    ...arm('x'),
    // Steps up to the wall walk on the inside of the +x arm
    ...[0, 1, 2].map((step) =>
      box(0.16, 0.14 * (step + 1), 0.2, 'stone', centre - thick / 2 - 0.08, 0.03, 0.62 + step * 0.2),
    ),
    // Corner tower
    cylinder(0.35, 0.08, 'stoneDark', tower, 0.03, tower, {segments: 12}),
    cylinder(0.32, 0.55, 'stone', tower, 0.03, tower, {segments: 12}),
    cylinder(0.35, 0.06, 'stoneLight', tower, 0.58, tower, {segments: 12}),
    ...merlons,
    ...slits,
    box(0.16, 0.26, 0.03, 'timber', doorX, 0.03, doorZ, (5 * Math.PI) / 4),
    pennant(color, tower, 0.28, 1.44, 0.6),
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
