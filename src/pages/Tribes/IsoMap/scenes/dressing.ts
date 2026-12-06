// Which of a plot's tiles carry dressing. A prop on every tile reads as a stamped pattern, not as land, so open
// ground and bare deposits are dressed on only a share of their tiles, picked by seed. Their colour names the terrain
// on the tiles left bare.

// The share of a terrain's tiles that are dressed. A terrain without an entry is dressed on every tile: a forest is
// its trees. The sea stays calm, with a rock or a reed bed only here and there.
export const DRESSING_SHARE: Record<string, number> = {
  coal_deposit: 0.4,
  frozen: 0.4,
  grass: 0.28,
  iron_deposit: 0.4,
  oil_field: 0.34,
  rock: 0.4,
  water: 0.2,
  wilderness: 0.55,
};

// A stable value from 0 up to 1 for three numbers
export const hash = (a: number, b: number, c = 0) => {
  const value = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453;
  return value - Math.floor(value);
};

// The same tile of the same plot always answers the same, so a plot looks the same on every visit
export const isDressed = (plotId: number, terrain: string, x: number, y: number) =>
  hash(x * 5 + 3, plotId, y * 11 + 4) < (DRESSING_SHARE[terrain] ?? 1);
