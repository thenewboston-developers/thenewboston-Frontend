// Reference models for the kit's style: chunky, readable silhouettes with a few honest details, matte paint and
// slightly exaggerated proportions, like painted tabletop miniatures.

import {beam, blob, box, cone, cylinder, group, jitter, ModelBuilder, roof} from './kit';

// A cottage: plaster walls in a timber frame, a tiled gable roof, a chimney and a small garden
export const house: ModelBuilder = ({seed}) => {
  const tall = 0.6 + jitter(seed) * 0.08;
  return group(
    box(1.78, 0.04, 1.78, 'cobble', 1, 0, 1),
    // Walls
    box(1.24, tall, 0.96, 'plaster', 0.92, 0.04, 0.86),
    // Timber frame: corner posts, sill and a mid rail on the faces the camera sees
    ...[
      [0.31, 0.39],
      [1.53, 0.39],
      [0.31, 1.33],
      [1.53, 1.33],
    ].map(([x, z]) => box(0.07, tall, 0.07, 'timber', x, 0.04, z)),
    box(1.26, 0.05, 0.03, 'timber', 0.92, 0.04 + tall * 0.52, 1.345),
    box(0.03, 0.05, 0.98, 'timber', 1.545, 0.04 + tall * 0.52, 0.86),
    box(1.28, 0.05, 1.0, 'timber', 0.92, 0.04 + tall - 0.04, 0.86),
    // Door and windows
    box(0.24, 0.38, 0.03, 'timber', 0.7, 0.04, 1.35),
    box(0.03, 0.03, 0.03, 'brass', 0.79, 0.24, 1.37),
    box(0.22, 0.17, 0.02, 'window', 1.2, 0.3, 1.35),
    box(0.25, 0.03, 0.04, 'plank', 1.2, 0.28, 1.36),
    box(0.02, 0.17, 0.22, 'window', 1.555, 0.3, 0.86),
    // Roof with overhang and a stone chimney through it
    roof(1.48, 0.52, 1.22, 'roofTile', 0.92, 0.04 + tall, 0.86, 'x'),
    box(0.2, 0.62, 0.2, 'stone', 1.3, 0.04 + tall - 0.05, 0.62),
    box(0.25, 0.06, 0.25, 'stoneDark', 1.3, 0.04 + tall + 0.57, 0.62),
    // Garden: a hedge, a bush and a rain barrel
    blob(0.2, 0.16, 0.2, 'foliage', 1.68, 0.18, 1.58),
    blob(0.14, 0.12, 0.14, 'foliageLight', 1.42, 0.14, 1.66),
    box(0.62, 0.16, 0.12, 'foliageDark', 0.48, 0.04, 1.66),
    cylinder(0.09, 0.2, 'wood', 0.22, 0.04, 1.32, {segments: 8}),
  );
};

// A wheat farm: a red barn, a haystack and rows of ripening grain
export const farm: ModelBuilder = ({seed}) => {
  const rows = Array.from({length: 6}, (_, index) => {
    const z = 1.32 + index * 0.27;
    const ripe = jitter(seed, index) > 0.25;
    return box(1.72, 0.1 + jitter(seed, index + 9) * 0.05, 0.15, ripe ? 'wheat' : 'crop', 1.9, 0.05, z);
  });
  return group(
    // Ploughed field
    box(2.0, 0.05, 1.76, 'soil', 1.9, 0, 2.02),
    ...Array.from({length: 7}, (_, index) => box(1.94, 0.055, 0.06, 'furrow', 1.9, 0, 1.18 + index * 0.27)),
    ...rows,
    // Fence along the field's near edges
    ...Array.from({length: 6}, (_, index) => box(0.05, 0.2, 0.05, 'woodLight', 0.86 + index * 0.4, 0, 2.94)),
    box(2.04, 0.04, 0.03, 'woodLight', 1.88, 0.14, 2.94),
    ...Array.from({length: 5}, (_, index) => box(0.05, 0.2, 0.05, 'woodLight', 2.94, 0, 1.12 + index * 0.4)),
    box(0.03, 0.04, 1.66, 'woodLight', 2.94, 0.14, 1.95),
    // Barn with a slate roof, white trim and a big double door
    box(1.05, 0.05, 0.92, 'cobble', 0.66, 0, 0.62),
    box(0.94, 0.62, 0.78, 'roofTileDark', 0.66, 0.05, 0.62),
    roof(1.1, 0.46, 0.96, 'roofSlate', 0.66, 0.67, 0.62, 'x'),
    box(0.4, 0.44, 0.03, 'plank', 0.66, 0.05, 1.02),
    beam(0.03, 'cloth', [0.48, 0.07, 1.04], [0.84, 0.47, 1.04]),
    beam(0.03, 'cloth', [0.84, 0.07, 1.04], [0.48, 0.47, 1.04]),
    box(0.16, 0.12, 0.02, 'cloth', 0.66, 0.66, 1.03),
    // Haystack and a cart
    cylinder(0.3, 0.26, 'wheatLight', 2.15, 0, 0.58, {segments: 10}),
    cone(0.32, 0.3, 'wheat', 2.15, 0.26, 0.58, 10),
    box(0.4, 0.12, 0.26, 'wood', 1.55, 0.1, 0.32),
    cylinder(0.08, 0.04, 'timber', 1.42, 0.0, 0.47, {segments: 8}),
  );
};
