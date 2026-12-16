// The wagon yard: where a country keeps the wagons that bring in what its camps, mines, farms and docks make. It has
// no office and no walls, so it is never taken for the shipping depot with its plaster office under green tiles: an
// open cart shed under thatch, plain oiled wagons and a rutted yard.

import {Object3D} from 'three';

import {trough, wagon} from './depot';
import {beam, chunk, facing, group, Hex, jitter, ModelBuilder, pennant, shade, Surface, Wash} from './kit';
import {bargeBoards, barrel, crate, dropAt, lantern, pitch, sack, stone, tiledRoof, tuft, UNDER} from './parts';
import {cartWheel, post} from './works';

// The shed roof from ridge to eave: thatch, low and wide, its last row swinging out past the posts
const THATCH = pitch(0.52, 0.36, 4, 0.4);
// The wagons' boards are oiled timber, where the depot's are painted green
const OILED: Hex = '#a8713f';
// Packed earth, and the darker lines the wheels have worn into it
const EARTH: Wash = {color: '#bb9c70', mottle: 0.07};
const RUT: Wash = {color: '#94744d', drift: 0, mottle: 0.05};
const SACKING: Hex = '#dcc594';

// Where the loaded wagon stands in the yard
const WAGON_X = 0.95;
const WAGON_Z = 1.58;

// A wagon yard: an open cart shed of four timber posts under a thatched roof, with a freight wagon backed in under
// it and its shafts out in the yard. A second wagon stands loaded in the ruts in front, ready to go round the
// country's buildings. A trough for the horses, a spare wheel against a post, hay under the roof and goods just
// brought in fill the rest of the yard, and the country's flag flies in the corner. Yards differ in which half of
// each wagon's load is under canvas, and a yard of a higher level has more goods waiting in it.
export const wagonYard: ModelBuilder = ({color, level, seed}) => {
  const side = jitter(seed, 3) > 0.5 ? 1 : -1;
  const timber: Surface = 'timber';
  const cx = 0.75;
  const cz = 0.56;
  const long = 1.1;
  const deep = 0.72;
  const x0 = cx - long / 2;
  const x1 = cx + long / 2;
  const z0 = cz - deep / 2;
  const z1 = cz + deep / 2;
  const top = 0.74;
  const ridge = top + dropAt(THATCH, deep / 2) + UNDER;
  const length = long + 0.24;
  const parts: Object3D[] = [];

  // The yard: packed earth with the ruts of the wagons across it, and grass and a stone or two at the edges
  parts.push(chunk(1.9, 0.014, 1.9, EARTH, 1, 0, 1, {radius: 0.012, seat: true}));
  [-1, 1].forEach((hand) => {
    const z = WAGON_Z + hand * 0.21;
    const line = [
      [0.08, z + 0.035],
      [0.6, z],
      [1.4, z + 0.005],
      [1.95, z - 0.03],
    ];
    line.slice(1).forEach(([toX, toZ], index) => {
      const [fromX, fromZ] = line[index];
      parts.push(beam(0.01, RUT, [fromX, 0.014, fromZ], [toX, 0.014, toZ], {depth: 0.07, radius: 0}));
    });
    // The shed's wagon was backed in along its own pair
    parts.push(
      beam(0.01, RUT, [x1 - 0.1, 0.014, cz + hand * 0.21], [1.95, 0.014, cz + hand * 0.2], {depth: 0.07, radius: 0}),
    );
  });
  [
    [0.07, 1.04],
    [1.92, 0.57],
    [1.91, 1.93],
    [1.56, 0.08],
    [0.08, 0.07],
    [1.62, 1.16],
  ].forEach(([x, z], index) => parts.push(tuft(x, z, seed + index)));
  parts.push(stone(0.09, 0.05, 0.07, 1.6, 0.012, 1.94, seed + 80, {turn: 0.4}));
  parts.push(stone(0.07, 0.04, 0.06, 0.06, 0.012, 1.02, seed + 81, {turn: 0.2}));

  // The shed's frame: four posts on stone pads, a plate along each side, a tie beam and a king post at each end,
  // braces under the plates and a ridge pole that runs on past the thatch
  [
    [x0, z0],
    [x1, z0],
    [x0, z1],
    [x1, z1],
  ].forEach(([x, z], index) => parts.push(...post(x, z, top - 0.06, seed + 10 + index)));
  [z0, z1].forEach((z) => {
    parts.push(beam(0.08, timber, [x0 - 0.07, top - 0.04, z], [x1 + 0.07, top - 0.04, z], {radius: 0.02}));
    [
      [x0, 1],
      [x1, -1],
    ].forEach(([x, lean]) =>
      parts.push(beam(0.045, timber, [x, top - 0.32, z], [x + lean * 0.22, top - 0.08, z], {radius: 0.012})),
    );
  });
  [x0, x1].forEach((x) => {
    parts.push(beam(0.08, timber, [x, top - 0.02, z0 - 0.06], [x, top - 0.02, z1 + 0.06], {radius: 0.02}));
    parts.push(chunk(0.07, ridge - UNDER - top - 0.03, 0.07, timber, x, top, cz, {radius: 0.018}));
    [-1, 1].forEach((hand) =>
      parts.push(
        beam(0.045, timber, [x, top - 0.32, cz + hand * (deep / 2)], [x, top - 0.06, cz + hand * (deep / 2 - 0.2)], {
          radius: 0.012,
        }),
      ),
    );
  });
  parts.push(
    beam(0.06, 'timberDark', [x0 - 0.1, ridge - UNDER - 0.04, cz], [x1 + 0.2, ridge - UNDER - 0.04, cz], {
      radius: 0.016,
    }),
  );

  // Thatch and the boards under its ends, and a lantern on the ridge pole over the way out
  parts.push(
    tiledRoof(
      {
        gap: 0.006,
        length,
        paint: 'thatch',
        profile: THATCH,
        seed,
        thick: 0.075,
        under: shade('thatch', -0.22),
        width: 0.125,
      },
      cx,
      ridge,
      cz,
      'x',
    ),
  );
  [-1, 1].forEach((end) =>
    parts.push(facing(cx, ridge, cz, 0, bargeBoards(THATCH, 0.085, 0.055, timber, end * (length / 2 - 0.02), 0.085))),
  );
  parts.push(...lantern(x1 + 0.17, ridge - UNDER - 0.06, cz));

  // Under the roof: a wagon backed in with its shafts out in the yard, and hay for the horses behind it
  const stabled = wagon(seed + 7, -side, OILED);
  stabled.position.set(cx + 0.11, 0.012, cz);
  parts.push(stabled);
  [
    [x0 + 0.1, cz - 0.14, 0.05],
    [x0 + 0.11, cz + 0.1, -0.08],
  ].forEach(([x, z, turn], index) =>
    parts.push(
      chunk(0.14, 0.13, 0.22, 'wheatLight', x, 0.012, z, {radius: 0.03, salt: seed + index, seat: true, turn}),
    ),
  );
  parts.push(chunk(0.13, 0.12, 0.2, 'wheat', x0 + 0.1, 0.14, cz - 0.03, {radius: 0.03, seat: true, turn: 0.12}));

  // A spare wheel leaning on the post by the way out
  const spare = cartWheel(0.15, seed + 50);
  spare.position.set(x1, 0.012, z1 + 0.12);
  spare.rotation.x = -0.22;
  parts.push(spare);

  // The wagon in the yard, loaded and ready, and the trough its horse drinks from
  const loaded = wagon(seed, side, OILED);
  loaded.position.set(WAGON_X, 0.012, WAGON_Z);
  parts.push(loaded);
  parts.push(...trough(1.84, 1.06, seed + 90));

  // Goods just brought in, waiting by the wagon: a yard of a higher level has more of them
  const goods: Object3D[][] = [
    [crate(0.24, 0.27, 0.012, 1.22, 0.06, seed + 30)],
    barrel(0.3, 0.012, 1.52, {size: 1.05}),
    sack(0.2, 0.012, 1.8, {size: 1.1}),
    [crate(0.18, 0.26, 0.252, 1.22, -0.14, seed + 31)],
    sack(0.37, 0.012, 1.88, {cloth: SACKING, size: 1, tie: 'red'}),
    [crate(0.2, 0.53, 0.012, 1.2, 0.3, seed + 32)],
  ];
  goods.slice(0, 2 + Math.max(1, level)).forEach((pile) => parts.push(...pile));

  parts.push(pennant(color, 1.86, 0.012, 0.14, 1));
  return group(...parts);
};
