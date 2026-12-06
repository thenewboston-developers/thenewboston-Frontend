// The catapult: a torsion engine on a low wheeled frame, built from the same timbers, wheels and shot as the other
// siege weapons. It points toward +x, its front.

import {Object3D} from 'three';

import {beam, chunk, dye, group, hash, ModelBuilder, pennant, roller, shade} from './kit';
import {tuft} from './parts';
import {balk, bucket, hoop, mallet, nail, Point, post, shot, shotPile, spar, trampled, wheel} from './siege';

// A catapult: a heavy frame on four spoked wheels, a thick skein of twisted rope across it, and a throwing arm
// cocked back by the windlass with a stone in its spoon, ready to fly up against the plum-padded crossbar
export const catapult: ModelBuilder = ({color, seed}) => {
  const cz = 1.5;
  const skein: Point = [1.72, 0.58, cz];
  const tip: Point = [0.52, 1.08, cz];
  const parts: Object3D[] = [trampled(1.5, 1.5, 1.36, 1.3, seed)];
  [
    [0.2, 0.6],
    [2.82, 0.4],
    [0.24, 2.8],
    [1.6, 2.86],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));

  // Frame: two heavy side timbers on axles between spoked wheels, joined by cross timbers at each end
  [0.72, 2.28].forEach((x, index) => {
    parts.push(roller(0.055, 1.44, 'timberDark', x, 0.27, cz, 'z', 6));
    [-1, 1].forEach((side) =>
      parts.push(
        wheel(0.27, x, cz + side * 0.72, side, {spoked: true, thick: 0.13, turn: hash(seed, index, side) * 2}),
      ),
    );
  });
  [-1, 1].forEach((side) => {
    const z = cz + side * 0.5;
    parts.push(balk(2.44, 0.2, 0.2, 'timber', 1.5, 0.3, z, 'x'));
    [0.36, 1.1, 2.64].forEach((x) => parts.push(nail(x, 0.42, z + side * 0.1, 0.028)));
  });
  [0.36, 2.64].forEach((x) => parts.push(balk(1.34, 0.17, 0.18, 'timberDark', x, 0.31, cz, 'z')));
  parts.push(balk(0.84, 0.12, 0.16, 'timberDark', 1.1, 0.34, cz, 'z', false));

  // The skein: twisted rope between two raised cheeks, held by a brass washer and an iron lever on each side
  parts.push(roller(0.14, 0.86, 'rope', skein[0], skein[1], cz, 'z', 10));
  [-0.3, -0.15, 0.15, 0.3].forEach((at) =>
    parts.push(roller(0.15, 0.04, shade('rope', -0.1), skein[0], skein[1], cz + at, 'z', 10)),
  );
  [-1, 1].forEach((side) => {
    const z = cz + side * 0.5;
    parts.push(chunk(0.56, 0.27, 0.215, 'timber', skein[0], 0.49, z, {radius: 0.03}));
    parts.push(roller(0.16, 0.05, 'brass', skein[0], skein[1], z + side * 0.115, 'z', 10));
    parts.push(
      beam(
        0.05,
        'ironDark',
        [skein[0] - 0.17, skein[1] - 0.1, z + side * 0.15],
        [skein[0] + 0.17, skein[1] + 0.1, z + side * 0.15],
        {
          depth: 0.03,
          radius: 0.008,
        },
      ),
    );
    parts.push(nail(skein[0], skein[1], z + side * 0.17, 0.035));
  });

  // Throwing arm, built along its length from the skein toward the tip: iron bands, a hook for the windlass rope and
  // a spoon with a stone in it
  const arm = group(
    chunk(0.15, 0.17, 0.82, 'woodLight', 0, -0.085, 0.27, {radius: 0.03}),
    chunk(0.12, 0.13, 0.66, 'woodLight', 0, -0.065, 0.98, {radius: 0.026}),
    chunk(0.1, 0.12, 0.012, 'woodCut', 0, -0.06, -0.142, {radius: 0}),
    ...[0.2, 0.66, 1.02].map((at) => {
      const thick = at > 0.67 ? 0.13 : 0.17;
      return chunk(thick, thick + 0.03, 0.07, 'ironDark', 0, -thick / 2 - 0.015, at, {radius: 0.012});
    }),
    chunk(0.05, 0.1, 0.05, 'ironDark', 0, -0.16, 1.02, {radius: 0.01}),
    chunk(0.34, 0.07, 0.34, 'timber', 0, 0.05, 1.3, {radius: 0.03}),
    hoop(0.11, 0.17, 0.07, 'timberDark', 0, 0.15, 1.3, 'y', 10),
    shot(0.125, 0, 0.1, 1.3, seed + 11),
  );
  arm.position.set(...skein);
  arm.lookAt(...tip);
  parts.push(arm);

  // Windlass at the back: a drum on two posts, wound with the rope that holds the arm down, handspikes through it
  [-1, 1].forEach((side) => {
    parts.push(post(0.15, 0.3, 'timber', 0.56, 0.5, cz + side * 0.5, 0.16));
    const z = cz + side * 0.28;
    parts.push(beam(0.05, 'woodLight', [0.56, 0.46, z], [0.56, 0.9, z], {radius: 0.01}));
    parts.push(beam(0.05, 'woodLight', [0.34, 0.68, z], [0.78, 0.68, z], {radius: 0.01}));
  });
  parts.push(roller(0.065, 1.2, 'timberDark', 0.56, 0.68, cz, 'z', 8));
  parts.push(roller(0.095, 0.3, 'rope', 0.56, 0.68, cz, 'z', 8));
  parts.push(beam(0.03, 'rope', [0.6, 0.76, cz], [0.76, 0.84, cz], {radius: 0}));

  // The crossbar the arm flies up against: two braced uprights, a bar and its pad of plum cloth tied on with rope.
  // Each upright carries a shield in the country's colour.
  [-1, 1].forEach((side) => {
    const z = cz + side * 0.5;
    parts.push(post(0.17, 1.04, 'timber', 2.06, 0.5, z, 0.16));
    parts.push(spar(0.11, 'timberDark', [2.14, 1.3, z], [2.66, 0.5, z], {ends: false}));
    parts.push(roller(0.15, 0.035, dye(color), 2.06, 0.98, z + side * 0.1, 'z', 10));
    parts.push(hoop(0.125, 0.16, 0.042, 'brass', 2.06, 0.98, z + side * 0.1, 'z', 10));
    parts.push(nail(2.06, 0.98, z + side * 0.125, 0.04, 'brass'));
  });
  parts.push(balk(1.36, 0.16, 0.16, 'timberDark', 2.06, 1.3, cz, 'z'));
  parts.push(roller(0.17, 0.64, {color: 'plum', mottle: 0.08}, 2.06, 1.38, cz, 'z', 10));
  [-0.24, 0, 0.24].forEach((at) => parts.push(roller(0.178, 0.035, 'rope', 2.06, 1.38, cz + at, 'z', 10)));

  // A stack of stones, a mallet for the trigger, a bucket and the country's pennant on an upright
  parts.push(shotPile(0.14, 2.56, 2.62, seed));
  parts.push(shot(0.12, 2.2, 0.01, 2.78, seed + 5));
  parts.push(mallet(0.5, 2.62, 0.6));
  parts.push(bucket(0.42, 0.012, 0.42));
  parts.push(pennant(color, 2.06, 1.52, cz - 0.5, 0.56));
  return group(...parts);
};
