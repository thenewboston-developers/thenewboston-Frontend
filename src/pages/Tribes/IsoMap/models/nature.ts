// Terrain dressing: small, still props that make each kind of plot tile read at a glance. Each terrain has a few
// variants, nudged in size and placement by the seed. Every prop stays clear of the tile edges and leaves most of the
// ground showing, so the plot scene can turn any tile a quarter and a field of them still reads as texture rather than
// a pattern.

import {beam, blob, box, cone, cylinder, group, jitter, ModelBuilder, Paint, roller} from './kit';

// A stable value between `from` and `to` for this seed
const vary = (seed: number, salt: number, from: number, to: number) => from + jitter(seed, salt) * (to - from);

// The blades of a tuft as [angle, reach, rise]: the tallest leans a little, the other two splay out
const BLADES = [
  [0, 0.16, 1],
  [2.1, 0.42, 0.78],
  [4.2, 0.42, 0.78],
];

// A point on one blade of a tuft, `along` the way from its root to its end
const blade = (x: number, z: number, h: number, spin: number, index = 0, along = 1): [number, number, number] => {
  const [angle, reach, rise] = BLADES[index];
  return [
    x + Math.cos(angle + spin) * h * reach * along,
    h * rise * along,
    z + Math.sin(angle + spin) * h * reach * along,
  ];
};

// A fan of three blades springing from one root: grass, reeds or dry stems. Taller fans get thicker blades so tall
// grass and reeds stay chunky rather than wiry.
const tuft = (x: number, z: number, h: number, paint: Paint = 'foliage', spin = 0) =>
  group(...BLADES.map((_, index) => beam(0.017 + h * 0.065, paint, [x, 0, z], blade(x, z, h, spin, index))));

// Pine tiers from the bottom up as [radius, base, height], in fractions of the tree's height
const PINE_TIERS: Record<number, number[][]> = {
  2: [
    [0.36, 0.16, 0.5],
    [0.25, 0.46, 0.54],
  ],
  3: [
    [0.36, 0.14, 0.42],
    [0.29, 0.36, 0.38],
    [0.21, 0.58, 0.42],
  ],
};

// A pine: a short trunk under stacked cones, `h` tall
const pine = (x: number, z: number, h: number, tiers = 3, paint: Paint = 'pine') =>
  group(
    cylinder(h * 0.06, h * 0.22, 'trunk', x, 0, z, {segments: 6}),
    ...PINE_TIERS[tiers].map(([radius, base, tall]) => cone(h * radius, h * tall, paint, x, h * base, z, 7)),
  );

// A broadleaf tree: a trunk under a round crown with a sunlit top
const broadleaf = (x: number, z: number, h: number) =>
  group(
    cylinder(h * 0.07, h * 0.4, 'trunk', x, 0, z, {segments: 6}),
    blob(h * 0.39, h * 0.33, h * 0.39, 'foliage', x, h * 0.6, z),
    blob(h * 0.24, h * 0.17, h * 0.24, 'foliageLight', x - h * 0.09, h * 0.8, z + h * 0.09),
  );

// A low faceted stone, half sunk in the ground
const stone = (x: number, z: number, r: number, paint: Paint = 'stone') =>
  blob(r, r * 0.7, r * 0.9, paint, x, r * 0.2, z);

// A flower head, wider than it is tall
const flower = (x: number, y: number, z: number, paint: Paint, r = 0.032) => blob(r, r * 0.6, r, paint, x, y, z);

// Grass: two tufts and a lone daisy
const grassTufts: ModelBuilder = ({seed}) => {
  const x = vary(seed, 1, 0.2, 0.6);
  const z = vary(seed, 2, 0.2, 0.66);
  return group(
    tuft(x, z, vary(seed, 3, 0.13, 0.17), 'foliage', seed),
    tuft(x + 0.24, z - 0.04, 0.11, 'foliageLight', seed + 1),
    flower(x - 0.08, 0.015, z + 0.2, 'snow'),
  );
};

// Grass: a clump of daisies and buttercups
const grassDaisies: ModelBuilder = ({seed}) => {
  const x = vary(seed, 4, 0.24, 0.52);
  const z = vary(seed, 5, 0.26, 0.6);
  return group(
    blob(0.13, 0.05, 0.11, 'foliage', x, 0.015, z),
    flower(x - 0.06, 0.06, z + 0.03, 'snow'),
    flower(x + 0.05, 0.06, z - 0.03, 'wheatLight'),
    flower(x + 0.04, 0.055, z + 0.07, 'snow'),
    tuft(x + 0.24, z - 0.06, 0.12, 'foliageLight', seed),
  );
};

// Grass: a few red poppies in a leafy patch
const grassPoppies: ModelBuilder = ({seed}) => {
  const x = vary(seed, 6, 0.32, 0.62);
  const z = vary(seed, 7, 0.24, 0.5);
  return group(
    blob(0.12, 0.045, 0.1, 'foliage', x, 0.01, z),
    flower(x - 0.05, 0.055, z + 0.02, 'ember'),
    flower(x + 0.05, 0.06, z - 0.02, 'ember', 0.028),
    flower(x + 0.02, 0.05, z + 0.07, 'ember', 0.026),
    tuft(x - 0.08, z + 0.22, 0.13, 'foliage', seed),
  );
};

// Grass: a round bush, a tuft and a pebble
const grassBush: ModelBuilder = ({seed}) => {
  const x = vary(seed, 8, 0.3, 0.55);
  const z = vary(seed, 9, 0.3, 0.55);
  const r = vary(seed, 10, 0.13, 0.17);
  return group(
    blob(r, r * 0.85, r, 'foliage', x, r * 0.7, z),
    blob(r * 0.62, r * 0.5, r * 0.62, 'foliageLight', x - r * 0.25, r * 1.2, z + r * 0.3),
    tuft(x + 0.25, z - 0.05, 0.12, 'foliageLight', seed),
    stone(x - 0.13, z + 0.2, 0.05, 'stoneLight'),
  );
};

// Grass: a lone tuft and a pebble, leaving the ground mostly bare
const grassSparse: ModelBuilder = ({seed}) => {
  const x = vary(seed, 11, 0.18, 0.78);
  const z = vary(seed, 12, 0.18, 0.78);
  return group(
    tuft(x, z, vary(seed, 13, 0.11, 0.15), 'foliage', seed),
    stone(x + (x < 0.5 ? 0.18 : -0.16), z + (z < 0.5 ? 0.14 : -0.12), 0.045, 'stoneLight'),
  );
};

// Forest: a tall pine with a fern at its foot
const forestPine: ModelBuilder = ({seed}) => {
  const x = vary(seed, 20, 0.38, 0.58);
  const z = vary(seed, 21, 0.38, 0.58);
  return group(pine(x, z, vary(seed, 22, 0.6, 0.7)), tuft(x + 0.2, z + 0.2, 0.1, 'foliageDark', seed));
};

// Forest: a broadleaf tree with a round crown
const forestBroadleaf: ModelBuilder = ({seed}) => {
  const x = vary(seed, 23, 0.4, 0.6);
  const z = vary(seed, 24, 0.36, 0.56);
  return group(broadleaf(x, z, vary(seed, 25, 0.58, 0.68)), tuft(x - 0.18, z + 0.22, 0.1, 'foliageDark', seed));
};

// Forest: an old pine and a young one
const forestPines: ModelBuilder = ({seed}) => {
  const x = vary(seed, 26, 0.32, 0.4);
  const z = vary(seed, 27, 0.32, 0.4);
  return group(pine(x, z, vary(seed, 28, 0.6, 0.68), 2), pine(x + 0.32, z + 0.3, vary(seed, 29, 0.36, 0.44), 2));
};

// Forest: a broadleaf tree beside a small pine
const forestMixed: ModelBuilder = ({seed}) => {
  const x = vary(seed, 30, 0.3, 0.38);
  const z = vary(seed, 31, 0.32, 0.4);
  return group(broadleaf(x, z, vary(seed, 32, 0.56, 0.64)), pine(x + 0.33, z + 0.3, vary(seed, 33, 0.38, 0.46), 2));
};

// Forest: a felled stump in a clearing, with a sapling and a fern
const forestStump: ModelBuilder = ({seed}) => {
  const x = vary(seed, 34, 0.3, 0.45);
  const z = vary(seed, 35, 0.42, 0.55);
  return group(
    cylinder(0.075, 0.09, 'trunk', x, 0, z, {segments: 8, top: 0.9}),
    cylinder(0.064, 0.012, 'woodCut', x, 0.09, z, {segments: 8}),
    pine(x + 0.3, z - 0.2, vary(seed, 36, 0.32, 0.4), 2),
    tuft(x + 0.14, z + 0.2, 0.1, 'foliageDark', seed),
  );
};

// Rock: a big boulder, a smaller one and a pebble
const rockBoulders: ModelBuilder = ({seed}) => {
  const x = vary(seed, 40, 0.32, 0.52);
  const z = vary(seed, 41, 0.32, 0.52);
  const r = vary(seed, 42, 0.15, 0.19);
  return group(
    blob(r, r * 0.8, r * 0.9, 'stone', x, r * 0.35, z),
    blob(r * 0.6, r * 0.5, r * 0.55, 'stoneDark', x + r + 0.06, r * 0.15, z + r * 0.5),
    stone(x - 0.05, z + r + 0.1, 0.05, 'stoneLight'),
  );
};

// Rock: a boulder split in two, its halves leaning apart
const rockCracked: ModelBuilder = ({seed}) => {
  const x = vary(seed, 43, 0.36, 0.56);
  const z = vary(seed, 44, 0.36, 0.56);
  return group(
    blob(0.11, 0.2, 0.19, 'stone', x - 0.11, 0.06, z),
    blob(0.1, 0.17, 0.17, 'stoneLight', x + 0.1, 0.05, z + 0.02),
    stone(x + 0.06, z + 0.25, 0.05, 'stoneDark'),
    stone(x + 0.24, z + 0.18, 0.035, 'stone'),
  );
};

// Rock: a tor, one boulder balanced on another
const rockTor: ModelBuilder = ({seed}) => {
  const x = vary(seed, 45, 0.34, 0.52);
  const z = vary(seed, 46, 0.34, 0.52);
  return group(
    blob(0.18, 0.12, 0.16, 'stone', x, 0.07, z),
    blob(0.12, 0.08, 0.1, 'stoneLight', x - 0.02, 0.21, z + 0.01),
    blob(0.08, 0.06, 0.07, 'stoneDark', x + 0.2, 0.03, z + 0.14),
    stone(x + 0.04, z + 0.25, 0.045, 'stone'),
  );
};

// Rock: loose scree with a hardy tuft
const rockScree: ModelBuilder = ({seed}) => {
  const x = vary(seed, 48, 0.28, 0.48);
  const z = vary(seed, 49, 0.28, 0.48);
  return group(
    stone(x, z, 0.09, 'stone'),
    stone(x + 0.19, z + 0.07, 0.07, 'stoneDark'),
    stone(x + 0.06, z + 0.21, 0.065, 'stoneLight'),
    stone(x + 0.28, z + 0.27, 0.05, 'stone'),
    tuft(x + 0.32, z - 0.02, 0.1, 'foliageDark', seed),
  );
};

// Rock: a mossy boulder
const rockMossy: ModelBuilder = ({seed}) => {
  const x = vary(seed, 50, 0.35, 0.56);
  const z = vary(seed, 51, 0.35, 0.56);
  return group(
    blob(0.2, 0.15, 0.17, 'stoneDark', x, 0.06, z),
    blob(0.13, 0.05, 0.11, 'foliageDark', x - 0.03, 0.17, z + 0.02),
    stone(x + 0.2, z + 0.17, 0.05, 'stone'),
  );
};

// Iron: a grey boulder studded with rust-red ore
const ironBoulder: ModelBuilder = ({seed}) => {
  const x = vary(seed, 60, 0.35, 0.55);
  const z = vary(seed, 61, 0.35, 0.55);
  return group(
    blob(0.19, 0.15, 0.17, 'stoneDark', x, 0.07, z),
    blob(0.07, 0.06, 0.06, 'ore', x + 0.13, 0.08, z + 0.08),
    blob(0.06, 0.05, 0.06, 'ore', x - 0.04, 0.17, z + 0.1),
    blob(0.05, 0.04, 0.05, 'oreDark', x + 0.05, 0.05, z + 0.17),
    blob(0.06, 0.045, 0.055, 'ore', x + 0.24, 0.025, z + 0.24),
  );
};

// Iron: a heap of rust ore lumps
const ironHeap: ModelBuilder = ({seed}) => {
  const x = vary(seed, 62, 0.32, 0.55);
  const z = vary(seed, 63, 0.32, 0.55);
  return group(
    blob(0.09, 0.07, 0.08, 'oreDark', x, 0.03, z),
    blob(0.08, 0.065, 0.075, 'ore', x + 0.12, 0.03, z + 0.04),
    blob(0.07, 0.06, 0.07, 'ore', x + 0.04, 0.03, z + 0.13),
    blob(0.055, 0.05, 0.05, 'oreDark', x + 0.07, 0.1, z + 0.06),
    stone(x + 0.25, z + 0.2, 0.06, 'stone'),
    stone(x - 0.1, z + 0.22, 0.04, 'stoneDark'),
  );
};

// Iron: a cracked rock with ore showing in the split
const ironVein: ModelBuilder = ({seed}) => {
  const x = vary(seed, 64, 0.38, 0.56);
  const z = vary(seed, 65, 0.38, 0.56);
  return group(
    blob(0.11, 0.18, 0.17, 'stone', x - 0.1, 0.05, z),
    blob(0.1, 0.15, 0.15, 'stoneDark', x + 0.1, 0.04, z + 0.02),
    blob(0.05, 0.08, 0.1, 'ore', x, 0.06, z + 0.05),
    blob(0.05, 0.04, 0.045, 'ore', x + 0.08, 0.02, z + 0.25),
    blob(0.04, 0.035, 0.04, 'oreDark', x - 0.08, 0.02, z + 0.24),
  );
};

// Iron: rust nuggets scattered around a small rock
const ironNuggets: ModelBuilder = ({seed}) => {
  const x = vary(seed, 66, 0.3, 0.5);
  const z = vary(seed, 67, 0.3, 0.5);
  return group(
    stone(x, z, 0.09, 'stoneDark'),
    blob(0.05, 0.04, 0.045, 'ore', x + 0.15, 0.02, z + 0.05),
    blob(0.045, 0.035, 0.04, 'oreDark', x + 0.05, 0.02, z + 0.17),
    blob(0.055, 0.045, 0.05, 'ore', x + 0.27, 0.02, z + 0.24),
    blob(0.04, 0.035, 0.04, 'ore', x - 0.06, 0.015, z + 0.3),
  );
};

// Coal: a heap of black coal lumps
const coalHeap: ModelBuilder = ({seed}) => {
  const x = vary(seed, 70, 0.32, 0.55);
  const z = vary(seed, 71, 0.32, 0.55);
  return group(
    blob(0.09, 0.07, 0.08, 'coal', x, 0.03, z),
    blob(0.08, 0.065, 0.075, 'coalLight', x + 0.12, 0.03, z + 0.04),
    blob(0.07, 0.06, 0.07, 'coal', x + 0.04, 0.03, z + 0.13),
    blob(0.055, 0.05, 0.05, 'coalLight', x + 0.06, 0.1, z + 0.06),
    blob(0.045, 0.04, 0.04, 'coal', x + 0.23, 0.02, z + 0.2),
  );
};

// Coal: a dark boulder with black coal breaking through its face
const coalBoulder: ModelBuilder = ({seed}) => {
  const x = vary(seed, 72, 0.35, 0.55);
  const z = vary(seed, 73, 0.35, 0.55);
  return group(
    blob(0.19, 0.15, 0.17, 'stoneDark', x, 0.07, z),
    blob(0.08, 0.06, 0.06, 'coal', x + 0.12, 0.09, z + 0.09),
    blob(0.06, 0.05, 0.06, 'coal', x - 0.05, 0.17, z + 0.08),
    blob(0.05, 0.04, 0.05, 'coalLight', x + 0.05, 0.05, z + 0.17),
    blob(0.055, 0.045, 0.05, 'coal', x + 0.25, 0.02, z + 0.22),
  );
};

// Coal: dark boulders with loose lumps around them
const coalRocks: ModelBuilder = ({seed}) => {
  const x = vary(seed, 74, 0.32, 0.5);
  const z = vary(seed, 75, 0.32, 0.5);
  return group(
    blob(0.15, 0.12, 0.13, 'coalLight', x, 0.05, z),
    stone(x + 0.2, z + 0.06, 0.08, 'stoneDark'),
    blob(0.05, 0.045, 0.05, 'coal', x + 0.1, 0.02, z + 0.17),
    blob(0.045, 0.04, 0.04, 'coal', x + 0.26, 0.015, z + 0.24),
    blob(0.04, 0.035, 0.04, 'coal', x - 0.06, 0.015, z + 0.25),
  );
};

// Coal: a split rock with a black seam in the crack
const coalVein: ModelBuilder = ({seed}) => {
  const x = vary(seed, 76, 0.38, 0.56);
  const z = vary(seed, 77, 0.38, 0.56);
  return group(
    blob(0.11, 0.18, 0.17, 'stoneDark', x - 0.1, 0.05, z),
    blob(0.1, 0.15, 0.15, 'coalLight', x + 0.1, 0.04, z + 0.02),
    blob(0.05, 0.08, 0.1, 'coal', x, 0.06, z + 0.05),
    blob(0.05, 0.04, 0.045, 'coal', x + 0.08, 0.02, z + 0.25),
    blob(0.04, 0.035, 0.04, 'coal', x - 0.08, 0.02, z + 0.24),
  );
};

// A glint of sky on oil, so the pool reads as liquid rather than a hole
const glint = (x: number, z: number, size = 1) => box(0.075 * size, 0.003, 0.018 * size, 'ice', x, 0.013, z, -0.75);

// Oil: a black seep spreading in lobes, a bubble rising
const oilSeep: ModelBuilder = ({seed}) => {
  const x = vary(seed, 80, 0.3, 0.48);
  const z = vary(seed, 81, 0.28, 0.46);
  return group(
    cylinder(0.15, 0.012, 'oil', x, 0, z, {segments: 11}),
    cylinder(0.1, 0.012, 'oil', x + 0.14, 0, z + 0.1, {segments: 9}),
    cylinder(0.07, 0.012, 'oil', x - 0.06, 0, z + 0.15, {segments: 8}),
    glint(x - 0.04, z - 0.04),
    blob(0.035, 0.03, 0.035, 'oil', x + 0.12, 0.01, z + 0.08, 1),
    tuft(x + 0.06, z + 0.3, 0.12, 'thatch', seed),
  );
};

// A dead bush: bare twigs fanning up out of a low clump of dry straw
const deadBush = (x: number, z: number, h: number, spin: number) => [
  tuft(x, z, h, 'wood', spin),
  blob(h * 0.4, h * 0.22, h * 0.37, 'rope', x, h * 0.06, z),
];

// Oil: a small pool beside a dead bush
const oilScrub: ModelBuilder = ({seed}) => {
  const x = vary(seed, 82, 0.3, 0.48);
  const z = vary(seed, 83, 0.3, 0.48);
  return group(
    cylinder(0.11, 0.012, 'oil', x, 0, z, {segments: 10}),
    glint(x - 0.02, z - 0.02, 0.8),
    ...deadBush(x + 0.25, z + 0.14, vary(seed, 88, 0.17, 0.2), seed),
  );
};

// Oil: a dark rock with oil bubbling up in pools at its foot
const oilBubbles: ModelBuilder = ({seed}) => {
  const x = vary(seed, 84, 0.32, 0.48);
  const z = vary(seed, 85, 0.32, 0.48);
  return group(
    stone(x - 0.08, z - 0.04, 0.1, 'stoneDark'),
    cylinder(0.13, 0.012, 'oil', x + 0.1, 0, z + 0.12, {segments: 11}),
    cylinder(0.07, 0.012, 'oil', x, 0, z + 0.06, {segments: 8}),
    blob(0.04, 0.034, 0.04, 'oil', x + 0.13, 0.01, z + 0.1, 1),
    blob(0.026, 0.022, 0.026, 'oil', x + 0.06, 0.01, z + 0.18, 1),
    glint(x + 0.1, z + 0.18, 0.8),
  );
};

// Oil: a dead bush on soaked ground, a small puddle at the edge of the stain
const oilStain: ModelBuilder = ({seed}) => {
  const x = vary(seed, 86, 0.3, 0.48);
  const z = vary(seed, 87, 0.3, 0.48);
  return group(
    cylinder(0.15, 0.005, 'soilDark', x + 0.14, 0, z + 0.12, {segments: 9}),
    cylinder(0.06, 0.012, 'oil', x + 0.25, 0, z + 0.05, {segments: 8}),
    ...deadBush(x, z, vary(seed, 89, 0.16, 0.19), seed),
  );
};

// Wilderness: two shrubs and a stand of tall grass
const wildShrubs: ModelBuilder = ({seed}) => {
  const x = vary(seed, 90, 0.3, 0.48);
  const z = vary(seed, 91, 0.3, 0.48);
  return group(
    blob(0.14, 0.12, 0.13, 'foliageDark', x, 0.1, z),
    blob(0.1, 0.09, 0.1, 'foliage', x + 0.2, 0.07, z + 0.12),
    tuft(x + 0.04, z + 0.25, 0.2, 'crop', seed),
  );
};

// Wilderness: a patch of tall, seeding grass
const wildGrass: ModelBuilder = ({seed}) => {
  const x = vary(seed, 92, 0.28, 0.48);
  const z = vary(seed, 93, 0.28, 0.48);
  const tall = vary(seed, 94, 0.22, 0.27);
  const [ax, ay, az] = blade(x, z, tall, seed);
  const [bx, by, bz] = blade(x + 0.22, z - 0.02, tall * 0.82, seed + 1);
  return group(
    tuft(x, z, tall, 'crop', seed),
    tuft(x + 0.22, z - 0.02, tall * 0.82, 'thatch', seed + 1),
    blob(0.02, 0.038, 0.02, 'wheatLight', ax, ay, az),
    blob(0.018, 0.034, 0.018, 'wheatLight', bx, by, bz),
  );
};

// Wilderness: a fallen, mossy log
const wildLog: ModelBuilder = ({seed}) => {
  const alongX = jitter(seed, 95) > 0.5;
  const x = vary(seed, 96, 0.4, 0.55);
  const z = vary(seed, 97, 0.4, 0.55);
  const length = vary(seed, 98, 0.4, 0.5);
  const end = length / 2 + 0.006;
  const axis = alongX ? 'x' : 'z';
  return group(
    roller(0.065, length, 'trunk', x, 0.06, z, axis, 8),
    roller(0.052, 0.014, 'woodCut', alongX ? x + end : x, 0.06, alongX ? z : z + end, axis, 8),
    roller(0.052, 0.014, 'woodCut', alongX ? x - end : x, 0.06, alongX ? z : z - end, axis, 8),
    blob(0.07, 0.03, 0.06, 'foliageDark', x - 0.04, 0.12, z + 0.03),
    tuft(alongX ? x + 0.08 : x + 0.14, alongX ? z + 0.15 : z + 0.06, 0.14, 'crop', seed),
  );
};

// Wilderness: a mossy rock in a thicket
const wildThicket: ModelBuilder = ({seed}) => {
  const x = vary(seed, 99, 0.32, 0.5);
  const z = vary(seed, 100, 0.32, 0.5);
  return group(
    blob(0.16, 0.14, 0.15, 'foliageDark', x, 0.11, z),
    blob(0.11, 0.1, 0.11, 'foliage', x + 0.15, 0.09, z + 0.13),
    stone(x + 0.28, z - 0.04, 0.07, 'stone'),
    tuft(x - 0.06, z + 0.25, 0.17, 'crop', seed),
  );
};

// Wilderness: a bramble hung with red berries
const wildBramble: ModelBuilder = ({seed}) => {
  const x = vary(seed, 101, 0.34, 0.52);
  const z = vary(seed, 102, 0.34, 0.52);
  return group(
    blob(0.16, 0.11, 0.14, 'foliageDark', x, 0.08, z),
    blob(0.1, 0.07, 0.09, 'foliage', x + 0.05, 0.15, z + 0.05),
    flower(x + 0.1, 0.12, z + 0.1, 'ember', 0.03),
    flower(x - 0.04, 0.14, z + 0.11, 'ember', 0.028),
    flower(x + 0.15, 0.07, z + 0.02, 'ember', 0.028),
    tuft(x + 0.24, z + 0.24, 0.14, 'crop', seed),
  );
};

// Frozen: wind-packed snow drifts and a shard of ice
const frozenDrifts: ModelBuilder = ({seed}) => {
  const x = vary(seed, 110, 0.32, 0.5);
  const z = vary(seed, 111, 0.32, 0.5);
  return group(
    blob(0.22, 0.08, 0.12, 'snow', x, 0.01, z),
    blob(0.14, 0.07, 0.09, 'snow', x + 0.14, 0.01, z + 0.2),
    cone(0.05, 0.16, 'ice', x + 0.27, 0, z + 0.04, 4),
    cone(0.035, 0.1, 'ice', x + 0.31, 0, z + 0.11, 4),
  );
};

// Frozen: a cluster of ice shards in a drift
const frozenShards: ModelBuilder = ({seed}) => {
  const x = vary(seed, 112, 0.35, 0.55);
  const z = vary(seed, 113, 0.35, 0.55);
  return group(
    blob(0.2, 0.05, 0.16, 'snow', x + 0.04, 0, z + 0.04),
    cone(0.07, vary(seed, 114, 0.28, 0.34), 'ice', x, 0, z, 4),
    cone(0.055, 0.2, 'ice', x + 0.1, 0, z + 0.06, 4),
    cone(0.045, 0.14, 'ice', x - 0.02, 0, z + 0.12, 4),
    cone(0.035, 0.1, 'ice', x + 0.16, 0, z - 0.05, 4),
  );
};

// Frozen: a small pine draped in snow. Each tier wears a snow cone that shares its tip and stops short of its rim,
// so a fringe of green shows under the white.
const frozenPine: ModelBuilder = ({seed}) => {
  const x = vary(seed, 115, 0.38, 0.56);
  const z = vary(seed, 116, 0.38, 0.56);
  const h = vary(seed, 117, 0.29, 0.34);
  return group(
    cylinder(0.025, h * 0.2, 'trunk', x, 0, z, {segments: 6}),
    cone(h * 0.46, h * 0.5, 'pine', x, h * 0.12, z, 7),
    cone(h * 0.4, h * 0.42, 'snow', x, h * 0.22, z, 7),
    cone(h * 0.3, h * 0.5, 'pine', x, h * 0.5, z, 7),
    cone(h * 0.2, h * 0.34, 'snow', x, h * 0.68, z, 7),
    blob(0.12, 0.04, 0.09, 'snow', x + 0.17, 0, z + 0.17),
  );
};

// Frozen: a rock wearing a cap of snow
const frozenRock: ModelBuilder = ({seed}) => {
  const x = vary(seed, 118, 0.35, 0.55);
  const z = vary(seed, 119, 0.35, 0.55);
  return group(
    blob(0.16, 0.13, 0.14, 'stoneDark', x, 0.05, z),
    blob(0.14, 0.05, 0.12, 'snow', x - 0.01, 0.14, z + 0.01),
    cone(0.04, 0.13, 'ice', x + 0.22, 0, z + 0.14, 4),
    blob(0.1, 0.035, 0.08, 'snow', x + 0.06, 0, z + 0.22),
  );
};

// Water: a rock breaking the surface in a ring of foam, and a pebble beside it
const waterRocks: ModelBuilder = ({seed}) => {
  const x = vary(seed, 120, 0.25, 0.62);
  const z = vary(seed, 121, 0.25, 0.62);
  const r = vary(seed, 127, 0.08, 0.11);
  return group(
    cylinder(r + 0.016, 0.005, 'ice', x, -0.002, z, {segments: 10}),
    blob(r, r * 0.72, r * 0.9, 'stone', x, -0.01, z),
    blob(0.045, 0.035, 0.04, 'stoneDark', x + 0.17, -0.01, z - 0.05),
  );
};

// Water: reeds topped with cattails, beside two lily pads and one white flower
const waterReeds: ModelBuilder = ({seed}) => {
  const x = vary(seed, 122, 0.3, 0.5);
  const z = vary(seed, 123, 0.3, 0.5);
  const tall = vary(seed, 126, 0.22, 0.26);
  const [ax, ay, az] = blade(x, z, tall, seed, 0, 0.86);
  const [bx, by, bz] = blade(x, z, tall, seed, 1, 0.8);
  return group(
    tuft(x, z, tall, 'crop', seed),
    blob(0.02, 0.042, 0.02, 'timber', ax, ay, az),
    blob(0.018, 0.036, 0.018, 'timber', bx, by, bz),
    cylinder(0.075, 0.01, 'foliageLight', x + 0.24, 0, z - 0.05, {segments: 9}),
    cylinder(0.05, 0.01, 'foliageLight', x + 0.13, 0, z + 0.17, {segments: 8}),
    blob(0.035, 0.028, 0.035, 'cloth', x + 0.25, 0.02, z - 0.045),
  );
};

// Water: open water with nothing breaking it
const waterOpen: ModelBuilder = () => group();

// Water only covers sea plots, every tile of them. Open water takes eight of every ten picks so the sea stays calm,
// with a rock or a reed bed here and there rather than a marsh.
const WATER = [
  waterRocks,
  ...Array<ModelBuilder>(4).fill(waterOpen),
  waterReeds,
  ...Array<ModelBuilder>(4).fill(waterOpen),
];

// One tile's dressing per terrain, several variants each, chosen by seed
export const TILE_DECOR: Record<string, ModelBuilder[]> = {
  coal_deposit: [coalHeap, coalBoulder, coalRocks, coalVein],
  forest: [forestPine, forestBroadleaf, forestPines, forestMixed, forestStump],
  frozen: [frozenDrifts, frozenShards, frozenPine, frozenRock],
  grass: [grassTufts, grassDaisies, grassPoppies, grassBush, grassSparse],
  iron_deposit: [ironBoulder, ironHeap, ironVein, ironNuggets],
  oil_field: [oilSeep, oilScrub, oilBubbles, oilStain],
  rock: [rockBoulders, rockCracked, rockTor, rockScree, rockMossy],
  water: WATER,
  wilderness: [wildShrubs, wildGrass, wildLog, wildThicket, wildBramble],
};
