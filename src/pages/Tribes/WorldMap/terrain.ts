// How the world map's ground looks from above: climate bands by latitude, rough deserts where the Earth has them,
// uplands away from the coast and shallows along it. It is decoration only and never changes what a plot is in the
// game.

import {TribesPlot} from 'types/tribes';

import {Cell} from '../mapGeometry';

export type Biome = 'arid' | 'boreal' | 'hills' | 'polar' | 'temperate' | 'tropical';

// The world is 5 degree plots: the first row is centred on 87.5° N and the first column on 177.5° W
export const latitude = (y: number) => 87.5 - 5 * y;
export const longitude = (x: number) => -177.5 + 5 * x;

// [south, north, west, east] in degrees
const DESERTS = [
  [14, 33, -17, 60],
  [24, 37, 44, 68],
  [-31, -18, 117, 146],
  [23, 37, -118, -103],
  [37, 47, 88, 112],
  [-29, -17, 12, 26],
];

// Ground colours: lowland, then the higher steps a little darker
export const LAND: Record<Biome, string[]> = {
  arid: ['#e3cf98', '#d8c288', '#ccb477'],
  boreal: ['#8fb07a', '#83a46f', '#779764'],
  hills: ['#b2a57a', '#a5986e', '#988b63'],
  polar: ['#eef3f3', '#e4ebec', '#d9e2e4'],
  temperate: ['#abcb85', '#9fbf7a', '#93b370'],
  tropical: ['#86bd6f', '#7ab164', '#6ea55a'],
};

// Open sea, then the shallows within two plots of land
export const SEA = ['#1d5a70', '#24697f', '#2f7d93'];
export const COAST = '#f2e6c3';

export const hash = (x: number, y: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return value - Math.floor(value);
};

// Smooth value noise, so uplands roll across several plots instead of speckling
const smoothNoise = (x: number, y: number, scale = 4) => {
  const gx = Math.floor(x / scale);
  const gy = Math.floor(y / scale);
  const fx = x / scale - gx;
  const fy = y / scale - gy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const top = hash(gx, gy) * (1 - sx) + hash(gx + 1, gy) * sx;
  const bottom = hash(gx, gy + 1) * (1 - sx) + hash(gx + 1, gy + 1) * sx;
  return top * (1 - sy) + bottom * sy;
};

export const biomeAt = (x: number, y: number, level: number): Biome => {
  const lat = latitude(y);
  const lon = longitude(x);
  const band = Math.abs(lat);
  // Greenland's ice reaches further south than the polar band
  if (band >= 62.5 || (lat >= 57 && lon >= -75 && lon <= -12)) return 'polar';
  if (DESERTS.some(([south, north, west, east]) => lat >= south && lat <= north && lon >= west && lon <= east))
    return 'arid';
  if (level >= 2) return 'hills';
  if (band >= 47.5) return 'boreal';
  if (band >= 27.5) return 'temperate';
  return 'tropical';
};

export const worldSize = (plots: TribesPlot[]) => ({
  columns: Math.max(1, ...plots.map((plot) => plot.x + 1)),
  rows: Math.max(1, ...plots.map((plot) => plot.y + 1)),
});

// How many plots each plot is from the other kind of ground, up to `limit`: land from the sea and sea from land.
// Plots at the edge of the world count as coast.
const distances = (plots: TribesPlot[], columns: number, rows: number, limit: number) => {
  const sea = new Map(plots.map((plot) => [plot.y * columns + plot.x, plot.terrain === 'sea']));
  const result = new Map<number, number>();
  let frontier: Cell[] = [];
  plots.forEach((plot) => {
    const key = plot.y * columns + plot.x;
    const edge = plot.x === 0 || plot.y === 0 || plot.x === columns - 1 || plot.y === rows - 1;
    const shore = [-1, 0, 1].some((dy) =>
      [-1, 0, 1].some((dx) => {
        const nx = plot.x + dx;
        const ny = plot.y + dy;
        if (nx < 0 || ny < 0 || nx >= columns || ny >= rows) return false;
        const neighbour = sea.get(ny * columns + nx);
        return neighbour !== undefined && neighbour !== sea.get(key);
      }),
    );
    if (shore || (edge && !sea.get(key))) {
      result.set(key, 1);
      frontier.push(plot);
    }
  });
  for (let step = 2; frontier.length && step <= limit; step += 1) {
    const next: Cell[] = [];
    frontier.forEach(({x, y}) => {
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          const ny = y + dy;
          const key = ny * columns + nx;
          const inside = nx >= 0 && ny >= 0 && nx < columns && ny < rows;
          if (inside && !result.has(key) && sea.get(key) === sea.get(y * columns + x)) {
            result.set(key, step);
            next.push({x: nx, y: ny});
          }
        }
      }
    });
    frontier = next;
  }
  return result;
};

export interface Ground extends Cell {
  color: string;
  id: number;
  sea: boolean;
}

// The colour of every plot's ground
export const groundOf = (plots: TribesPlot[]): Ground[] => {
  const {columns, rows} = worldSize(plots);
  const reach = distances(plots, columns, rows, 4);
  return plots.map((plot) => {
    const away = reach.get(plot.y * columns + plot.x) ?? 5;
    if (plot.terrain === 'sea') {
      return {color: SEA[Math.max(0, 3 - away)] ?? SEA[0], id: plot.id, sea: true, x: plot.x, y: plot.y};
    }
    const noise = smoothNoise(plot.x, plot.y);
    // Coasts stay low; inland plots can rise one or two steps
    const level = Math.min(Math.max(0, away - 1), Number(noise > 0.4) + Number(noise > 0.64));
    return {color: LAND[biomeAt(plot.x, plot.y, level)][level], id: plot.id, sea: false, x: plot.x, y: plot.y};
  });
};

// Where a country's marker and label stand: its own plot nearest the middle of its territory, preferring land. Given
// the country's code, it is the middle of the land the country started with, so the capital stays where it is while
// the country claims more.
export const capitalOf = (plots: TribesPlot[], tribeId: number, home?: string | null, capitalId?: number | null) => {
  // The server names the capital once the tournament has kicked off: the plot the country's town stands on
  const named = capitalId ? plots.find((plot) => plot.id === capitalId && plot.tribe_id === tribeId) : undefined;
  if (named) return named;
  const held = plots.filter((plot) => plot.tribe_id === tribeId);
  const started = home ? held.filter((plot) => plot.country_code === home) : [];
  const owned = started.length ? started : held;
  const land = owned.filter((plot) => plot.terrain !== 'sea');
  const pool = land.length ? land : owned;
  if (!pool.length) return null;
  const cx = pool.reduce((total, plot) => total + plot.x, 0) / pool.length;
  const cy = pool.reduce((total, plot) => total + plot.y, 0) / pool.length;
  return pool.reduce((best, plot) =>
    Math.hypot(plot.x - cx, plot.y - cy) < Math.hypot(best.x - cx, best.y - cy) ? plot : best,
  );
};

// Whole numbers merged into [start, end) runs of consecutive values: 1, 2, 3 and 7 give [1, 4] and [7, 8]
const runs = (values: number[]) => {
  const result: [number, number][] = [];
  Array.from(new Set(values))
    .sort((a, b) => a - b)
    .forEach((value) => {
      const last = result[result.length - 1];
      if (last && last[1] === value) last[1] = value + 1;
      else result.push([value, value + 1]);
    });
  return result;
};

const collect = (map: Map<number, number[]>, line: number, start: number) => {
  const list = map.get(line);
  if (list) list.push(start);
  else map.set(line, [start]);
};

// The outline of a set of cells as one SVG path: every cell edge whose neighbour across it is not `inside`, with
// edges along the same line joined so dashes run on unbroken
export const outline = (cells: Cell[], inside: (x: number, y: number) => boolean) => {
  // Edges across, keyed by the y of their line, and edges down, keyed by the x of theirs
  const across = new Map<number, number[]>();
  const down = new Map<number, number[]>();
  cells.forEach(({x, y}) => {
    if (!inside(x, y - 1)) collect(across, y, x);
    if (!inside(x, y + 1)) collect(across, y + 1, x);
    if (!inside(x - 1, y)) collect(down, x, y);
    if (!inside(x + 1, y)) collect(down, x + 1, y);
  });
  const draw = (map: Map<number, number[]>, edge: (line: number, from: number, to: number) => string) =>
    Array.from(map)
      .map(([line, starts]) =>
        runs(starts)
          .map(([from, to]) => edge(line, from, to))
          .join(''),
      )
      .join('');
  return draw(across, (y, from, to) => `M${from} ${y}H${to}`) + draw(down, (x, from, to) => `M${x} ${from}V${to}`);
};

// A set of whole cells as one filled SVG path, each row's neighbouring cells drawn as one strip
export const squares = (cells: Cell[]) => {
  const rows = new Map<number, number[]>();
  cells.forEach(({x, y}) => collect(rows, y, x));
  return Array.from(rows)
    .map(([y, columns]) =>
      runs(columns)
        .map(([from, to]) => `M${from} ${y}h${to - from}v1h${from - to}z`)
        .join(''),
    )
    .join('');
};
