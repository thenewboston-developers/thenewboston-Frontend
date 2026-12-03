import {animated, beam, blob, box, cylinder, dye, group, jitter, ModelBuilder, pennant, roller, roof} from './kit';

// Sea models stand on open water: the surface is y = 0 and posts and hulls reach a little below it
const DECK = 0.24;
const BOLLARD = DECK + 0.12;
const SEABED = -0.3;

// A fishing dock: a plank quay on posts with a fisherman's smokehouse and two fish drying racks, a long jetty and a
// short pier around a slip where a rowboat lies moored, crates, barrels and the country's pennant on the jetty's end
export const dock: ModelBuilder = ({color, seed}) => {
  const posts = [
    [1.3, 1.18],
    [1.9, 1.18],
    [2.8, 0.2],
    [2.8, 0.7],
    [0.2, 0.2],
    [0.34, 1.9],
    [0.8, 1.9],
    [2.34, 1.9],
    [2.8, 1.9],
  ].map(([x, z]) => cylinder(0.06, DECK - 0.06 - SEABED, 'timber', x, SEABED, z, {segments: 8}));
  // The jetty's end posts stand proud of the deck as bollards
  const bollards = [0.34, 0.8].map((x) => cylinder(0.065, BOLLARD - SEABED, 'timber', x, SEABED, 2.62, {segments: 8}));
  const racks = [0.46, 0.9].flatMap((z, row) => [
    ...[1.62, 2.6].flatMap((x) => [
      beam(0.04, 'woodLight', [x, DECK, z - 0.13], [x, DECK + 0.5, z]),
      beam(0.04, 'woodLight', [x, DECK, z + 0.13], [x, DECK + 0.5, z]),
    ]),
    roller(0.022, 1.12, 'woodLight', 2.11, DECK + 0.48, z, 'x', 6),
    // Each fish hangs from the rail by its tail, its top tucked into the rail
    ...(row ? [1.86, 2.12, 2.38] : [1.98, 2.26]).map((x, index) => {
      const long = 0.085 + jitter(seed, row * 3 + index) * 0.015;
      return blob(0.038, long, 0.018, 'stoneLight', x, DECK + 0.48 - long * 0.7, z);
    }),
  ]);
  // Written around the boat's centre at the waterline, the pivot it bobs on; it is tied to the jetty's bollard
  const boat = animated(
    'bob',
    1.2,
    0,
    2.1,
    box(0.36, 0.14, 0.6, 'wood', 0, -0.06, -0.04),
    box(0.255, 0.14, 0.255, 'wood', 0, -0.06, 0.26, Math.PI / 4),
    box(0.27, 0.01, 0.5, 'timber', 0, 0.08, -0.04),
    box(0.34, 0.025, 0.07, 'plank', 0, 0.075, -0.06),
    beam(0.024, 'woodLight', [-0.07, 0.11, -0.38], [-0.05, 0.11, 0.22]),
    beam(0.024, 'woodLight', [0.07, 0.11, -0.38], [0.05, 0.11, 0.22]),
    beam(0.014, 'rope', [-0.05, 0.09, 0.42], [-0.4, BOLLARD - 0.02, 0.52]),
  );
  // Smoke from the smokehouse stovepipe
  const smoke = animated(
    'puff',
    1.04,
    DECK + 1.06,
    0.44,
    blob(0.06, 0.05, 0.06, 'stoneLight', 0, 0.03, 0, 1),
    blob(0.045, 0.04, 0.045, 'stoneLight', -0.03, 0.12, -0.02, 1),
  );
  return group(
    ...posts,
    ...bollards,
    // Quay, jetty and pier decks with a dark fascia where the camera sees an edge
    box(2.72, 0.06, 1.1, 'plank', 1.5, DECK - 0.06, 0.69),
    box(0.58, 0.06, 1.62, 'plank', 0.57, DECK - 0.06, 2.05),
    box(0.58, 0.06, 0.72, 'plank', 2.57, DECK - 0.06, 1.6),
    box(1.42, 0.05, 0.03, 'timber', 1.57, DECK - 0.07, 1.255),
    box(0.03, 0.05, 1.82, 'timber', 2.875, DECK - 0.07, 1.05),
    box(0.03, 0.05, 1.62, 'timber', 0.875, DECK - 0.07, 2.05),
    // Smokehouse: plaster walls in a timber frame, a tiled roof and a stovepipe
    box(1.0, 0.5, 0.76, 'plaster', 0.76, DECK, 0.62),
    ...[
      [0.26, 1.0],
      [1.26, 1.0],
      [1.26, 0.24],
      [0.26, 0.24],
    ].map(([x, z]) => box(0.06, 0.5, 0.06, 'timber', x, DECK, z)),
    box(1.04, 0.04, 0.8, 'timber', 0.76, DECK + 0.47, 0.62),
    roof(1.22, 0.42, 1.0, 'roofTile', 0.76, DECK + 0.51, 0.62, 'x'),
    box(0.22, 0.34, 0.03, 'timber', 0.52, DECK, 1.01),
    box(0.2, 0.14, 0.02, 'window', 0.98, DECK + 0.22, 1.01),
    box(0.02, 0.14, 0.22, 'window', 1.27, DECK + 0.22, 0.62),
    cylinder(0.045, 0.4, 'window', 1.04, DECK + 0.66, 0.44, {segments: 8}),
    smoke,
    // Drying racks hung with fish
    ...racks,
    // Crates on the quay, barrels on the pier and a coil of rope on the jetty
    box(0.24, 0.22, 0.24, 'wood', 1.42, DECK, 1.06),
    box(0.18, 0.16, 0.18, 'woodLight', 1.4, DECK + 0.22, 1.05),
    ...[
      [2.46, 1.74],
      [2.7, 1.5],
    ].flatMap(([x, z]) => [
      cylinder(0.09, 0.24, 'woodLight', x, DECK, z, {segments: 10}),
      cylinder(0.096, 0.035, 'timber', x, DECK + 0.1, z, {segments: 10}),
    ]),
    cylinder(0.1, 0.04, 'rope', 0.57, DECK, 2.3, {segments: 10}),
    boat,
    pennant(color, 0.34, BOLLARD, 2.62, 0.6),
  );
};

// A war galley under sail, bow toward +x: a long low hull with a bronze ram, banks of oars on both sides under a row
// of shields, a square sail with a pale sun, and a raised stern castle with steering oars and a lantern. Sail, shields
// and pennant carry the country's colour. The whole ship rides the swell while the foam around its waterline stays put.
export const warGalley: ModelBuilder = ({color}) => {
  const country = dye(color, {double: true});
  // The bow narrows in two strakes, each running from the hull's side at x = 0.82 to the stem at x = 1.27, with
  // its middle 0.05 inside the outer face
  const strake = Math.atan2(0.33, 0.45);
  const bow = [1, -1].flatMap((side) => [
    box(
      0.558,
      0.4,
      0.1,
      'woodLight',
      1.045 - Math.sin(strake) * 0.05,
      -0.1,
      side * (0.165 - Math.cos(strake) * 0.05),
      side * strake,
    ),
    beam(0.04, 'timber', [0.82, 0.31, side * 0.31], [1.25, 0.31, side * 0.02]),
  ]);
  // Oars on both sides under a row of shields, which face across the ship and catch the sun when the sail does not
  const oars = [-1, 1].flatMap((side) => [
    ...[-0.5, -0.28, -0.06, 0.16, 0.38, 0.6].map((x) =>
      beam(0.032, 'woodLight', [x, 0.1, side * 0.34], [x - 0.14, -0.03, side * 1.04]),
    ),
    ...[-0.39, -0.13, 0.27, 0.53].map((x) => roller(0.068, 0.02, country, x, 0.25, side * 0.34, 'z', 10)),
  ]);
  // Written around the ship's centre at the waterline, the pivot it bobs on
  const ship = animated(
    'bob',
    1.5,
    0,
    1.5,
    // Hull: a dark keel course, the planked sides with a band of oar ports and a pale wale, and the raised bow
    box(1.9, 0.14, 0.48, 'timber', -0.14, -0.12, 0),
    box(2.02, 0.22, 0.66, 'wood', -0.19, -0.02, 0),
    box(1.34, 0.05, 0.665, 'window', 0.05, 0.07, 0),
    box(2.04, 0.05, 0.68, 'woodLight', -0.19, 0.14, 0),
    box(0.466, 0.38, 0.466, 'wood', 0.82, -0.1, 0, Math.PI / 4),
    box(0.34, 0.01, 0.34, 'plank', 0.84, 0.28, 0, Math.PI / 4),
    ...bow,
    // Stem curling up over the bronze ram
    beam(0.08, 'timber', [1.22, -0.06, 0], [1.3, 0.36, 0]),
    beam(0.06, 'timber', [1.3, 0.36, 0], [1.24, 0.46, 0]),
    beam(0.11, 'brass', [1.12, 0.0, 0], [1.36, 0.0, 0]),
    beam(0.07, 'brass', [1.36, 0.0, 0], [1.42, 0.0, 0]),
    // Deck with a raised gangway down the middle and rails along both sides
    box(1.6, 0.012, 0.58, 'plank', -0.02, 0.2, 0),
    box(1.36, 0.04, 0.12, 'woodLight', 0.06, 0.2, 0),
    box(2.02, 0.06, 0.04, 'timber', -0.19, 0.2, 0.31),
    box(2.02, 0.06, 0.04, 'timber', -0.19, 0.2, -0.31),
    // Stern castle: a railed fighting deck with a door to the main deck, a lantern and an upswept stern post
    box(0.56, 0.28, 0.62, 'woodLight', -0.9, 0.2, 0),
    box(0.62, 0.03, 0.66, 'plank', -0.9, 0.48, 0),
    box(0.04, 0.07, 0.66, 'timber', -0.6, 0.51, 0),
    box(0.62, 0.07, 0.04, 'timber', -0.9, 0.51, 0.31),
    box(0.62, 0.07, 0.04, 'timber', -0.9, 0.51, -0.31),
    box(0.02, 0.18, 0.14, 'window', -0.615, 0.2, 0),
    cylinder(0.014, 0.2, 'timber', -1.08, 0.51, 0.24, {segments: 6}),
    box(0.06, 0.07, 0.06, 'glow', -1.08, 0.66, 0.24),
    beam(0.08, 'timber', [-1.12, 0.2, 0], [-1.3, 0.62, 0]),
    beam(0.065, 'timber', [-1.3, 0.62, 0], [-1.26, 0.78, 0]),
    beam(0.05, 'timber', [-1.26, 0.78, 0], [-1.15, 0.84, 0]),
    beam(0.035, 'timber', [-0.95, 0.48, 0.33], [-1.2, -0.04, 0.5]),
    beam(0.035, 'timber', [-0.95, 0.48, -0.33], [-1.2, -0.04, -0.5]),
    // Mast, yard, sail with its pale sun, stays and the masthead pennant
    cylinder(0.05, 1.2, 'timber', 0, 0.2, 0, {segments: 8, top: 0.75}),
    roller(0.028, 1.26, 'timber', 0.04, 1.34, 0, 'z', 6),
    box(0.03, 0.66, 1.12, country, 0.055, 0.68, 0),
    roller(0.16, 0.05, 'cloth', 0.055, 1.01, 0, 'x', 12),
    beam(0.012, 'rope', [0, 1.36, 0], [1.27, 0.4, 0]),
    beam(0.012, 'rope', [0, 1.36, 0], [-1.0, 0.55, 0]),
    pennant(color, 0, 1.38, 0, 0.44),
    ...oars,
  );
  return group(
    ship,
    // Foam where the hull meets the water, which stays put while the ship rises and falls
    box(2.12, 0.008, 0.76, 'cloth', 1.31, -0.004, 1.5),
    box(0.54, 0.008, 0.54, 'cloth', 2.32, -0.004, 1.5, Math.PI / 4),
  );
};
