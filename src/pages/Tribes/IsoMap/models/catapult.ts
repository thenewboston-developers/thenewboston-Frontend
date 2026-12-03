import {beam, blob, box, group, ModelBuilder, pennant, roller} from './kit';

// A wheeled catapult: a heavy frame, an A-frame axle, a throwing arm cocked back with its bucket loaded, and a small
// pile of stones beside it
export const catapult: ModelBuilder = ({color}) => {
  const wheels = [
    [0.62, 0.92],
    [2.18, 0.92],
    [0.62, 2.08],
    [2.18, 2.08],
  ].map(([x, z]) => roller(0.24, 0.09, 'timber', x, 0.24, z, 'z', 12));
  const hubs = [
    [0.62, 0.86],
    [2.18, 0.86],
    [0.62, 2.14],
    [2.18, 2.14],
  ].map(([x, z]) => roller(0.06, 0.04, 'iron', x, 0.24, z, 'z', 8));
  return group(
    ...wheels,
    ...hubs,
    // Chassis: two rails and cross beams
    box(2.0, 0.12, 0.14, 'wood', 1.4, 0.3, 0.98),
    box(2.0, 0.12, 0.14, 'wood', 1.4, 0.3, 2.02),
    box(0.14, 0.1, 1.2, 'wood', 0.52, 0.32, 1.5),
    box(0.14, 0.1, 1.2, 'wood', 1.5, 0.32, 1.5),
    box(0.14, 0.1, 1.2, 'wood', 2.28, 0.32, 1.5),
    // A-frame uprights carrying the axle
    beam(0.09, 'woodLight', [1.15, 0.4, 0.98], [1.55, 1.05, 0.98]),
    beam(0.09, 'woodLight', [1.95, 0.4, 0.98], [1.55, 1.05, 0.98]),
    beam(0.09, 'woodLight', [1.15, 0.4, 2.02], [1.55, 1.05, 2.02]),
    beam(0.09, 'woodLight', [1.95, 0.4, 2.02], [1.55, 1.05, 2.02]),
    roller(0.05, 1.16, 'iron', 1.55, 1.02, 1.5, 'z', 8),
    // Throwing arm cocked back toward -x, with its bucket and a stone in it
    beam(0.11, 'wood', [1.75, 0.95, 1.5], [0.42, 1.3, 1.5]),
    box(0.3, 0.1, 0.3, 'timber', 0.4, 1.24, 1.5),
    blob(0.11, 0.1, 0.11, 'stone', 0.4, 1.4, 1.5),
    // Stop bar, rope winch and the country's pennant
    box(0.12, 0.12, 1.14, 'timber', 1.0, 0.74, 1.5),
    roller(0.08, 0.9, 'rope', 2.15, 0.52, 1.5, 'z', 8),
    pennant(color, 2.32, 0.42, 1.0, 0.7),
    // Ammunition
    blob(0.12, 0.1, 0.12, 'stoneDark', 2.62, 0.1, 2.55),
    blob(0.1, 0.09, 0.1, 'stone', 2.42, 0.09, 2.7),
    blob(0.09, 0.08, 0.09, 'stoneLight', 2.7, 0.08, 2.32),
  );
};
