// Turns a plot as the server sends it into what the plot map draws, and answers the questions the panels beside the
// map ask about it: what a thing is, how far its construction has come, and whether it fits where it is being put.

import {Tribe, TribesJob, TribesPlotDetail, TribesState} from 'types/tribes';

import {label} from '../common';
import {
  anchorAt,
  CellProblem,
  checkPlacement,
  PlacementCheck,
  PLOT_TILES,
  PROBLEM_SHORT,
  PROBLEM_TEXT,
} from '../IsoMap/placement';
import {EntityKind, PlotEntity, PlotSceneData, Rect} from '../IsoMap/scenes/types';
import {Cell} from '../mapGeometry';

import {workPlan} from './layout';

type Catalog = TribesState['catalog'];

// Unclaimed ground has no country colour: its few objects are drawn in plain timber tones
export const NEUTRAL = '#b59a6a';

// How many tiles a side something covers, counted the way the server counts it
export const footprintSize = (catalog: Catalog, item: string) =>
  catalog.buildings[item]?.size ?? catalog.units[item]?.size ?? catalog.defense_sizes?.[item] ?? 2;

// "1 tile" or "2 × 2", for a label with little room
export const footprintLabel = (size: number) => (size === 1 ? '1 tile' : `${size} × ${size}`);

// "1 tile" or "2 × 2 tiles"
export const footprintText = (size: number) => (size === 1 ? '1 tile' : `${footprintLabel(size)} tiles`);

export const entityKind = (catalog: Catalog, item: string): EntityKind => {
  if (catalog.units[item]) return 'weapon';
  if (catalog.defenses[item] !== undefined) return 'defense';
  return 'building';
};

// The work under way on a building, defense or weapon, from the viewer's own country's jobs: its construction, or a
// building's upgrade. Only these jobs name what they work on, so the kind does not matter. Other countries' jobs are
// private, so their sites show the work without saying how far along it is.
export const workOn = (jobs: TribesJob[], buildingId: number) =>
  jobs.find((job) => job.building_id === buildingId && (job.status === 'queued' || job.status === 'working'));

export const jobFraction = (job: TribesJob, now: number) => {
  const start = Date.parse(job.start_at);
  const end = Date.parse(job.end_at);
  if (!(end > start)) return job.status === 'working' ? 1 : 0;
  return Math.min(1, Math.max(0, (now - start) / (end - start)));
};

export const plotScene = (detail: TribesPlotDetail, catalog: Catalog, owner?: Tribe): PlotSceneData => ({
  entities: detail.buildings.map(
    (building): PlotEntity => ({
      color: owner?.color ?? NEUTRAL,
      id: building.id,
      item: building.item,
      kind: entityKind(catalog, building.item),
      level: building.level,
      size: building.size,
      status: building.status,
      x: building.x,
      y: building.y,
    }),
  ),
  plotId: detail.plot.id,
  sea: detail.plot.terrain === 'sea',
  tiles: detail.tiles,
});

// The thing standing on a tile, if any
export const entityAt = (detail: TribesPlotDetail, cell: Cell) =>
  detail.buildings.find(
    (building) =>
      cell.x >= building.x &&
      cell.x < building.x + building.size &&
      cell.y >= building.y &&
      cell.y < building.y + building.size,
  );

export const terrainAt = (detail: TribesPlotDetail, cell: Cell) =>
  detail.tiles.find((tile) => tile.x === cell.x && tile.y === cell.y)?.terrain;

// Where the keyboard cursor rests for what the map shows chosen, so that Enter there chooses the same again. It stays
// on the tile Enter was pressed on while that tile still accounts for the choice, which keeps it in place where a
// footprint was pushed back inside the plot; otherwise it goes to the tile a footprint is centred on, or to the
// selection's corner.
export const cursorFor = ({
  anchor,
  keyed,
  selected,
  size,
}: {
  // The spot chosen for something being placed
  anchor: Cell | null;
  // The tile Enter was last pressed on
  keyed: Cell | null;
  selected: Rect | null;
  size: number;
}): Cell | null => {
  if (anchor) {
    const again = keyed && anchorAt({x: keyed.x + 0.5, y: keyed.y + 0.5}, size);
    if (keyed && again && again.x === anchor.x && again.y === anchor.y) return keyed;
    const middle = Math.floor((size - 1) / 2);
    return {x: anchor.x + middle, y: anchor.y + middle};
  }
  if (!selected) return null;
  if (
    keyed &&
    keyed.x >= selected.x &&
    keyed.x < selected.x + selected.w &&
    keyed.y >= selected.y &&
    keyed.y < selected.y + selected.d
  ) {
    return keyed;
  }
  return {x: selected.x, y: selected.y};
};

// The kinds of ground a production building works: every kind that holds what it makes, such as the oil field for an
// oil well. Undefined for everything that makes nothing from the ground.
export const groundFor = (catalog: Catalog, item: string) => {
  const resource = catalog.buildings[item]?.resource;
  return resource
    ? Object.keys(catalog.land).filter((terrain) => catalog.land[terrain].resource === resource)
    : undefined;
};

// Ground named like water rather than like a field: "on rock", never "on a rock"
const UNCOUNTED = ['forest', 'rock', 'grass', 'wilderness', 'water'];

const withArticle = (name: string) => `${/^[aeiou]/.test(name) ? 'an' : 'a'} ${name}`;

// A kind of ground by its bare name: "forest", "oil field", "frozen ground"
const groundWord = (terrain: string) => (terrain === 'frozen' ? 'frozen ground' : label(terrain).toLowerCase());

// A kind of ground as a sentence names it: "forest", "an oil field", "frozen ground"
const groundName = (terrain: string) =>
  UNCOUNTED.includes(terrain) || terrain === 'frozen' ? groundWord(terrain) : withArticle(groundWord(terrain));

// The kind of ground on this plot that a production building works. Hides lie in wilderness, and on frozen ground in
// a frozen country, so the plot's own tiles decide where there is a choice. Undefined where the plot has none of it.
const groundHere = (catalog: Catalog, detail: TribesPlotDetail, item: string) =>
  groundFor(catalog, item)?.find((terrain) => detail.tiles.some((tile) => tile.terrain === terrain));

// The ground a production building needs on this plot, as a sentence names it
const neededGround = (catalog: Catalog, detail: TribesPlotDetail, item: string) =>
  groundName(groundHere(catalog, detail, item) ?? groundFor(catalog, item)?.[0] ?? 'ground');

// Why something cannot stand where it is being put, as a sentence. The server says the same when it refuses.
export const problemText = (catalog: Catalog, detail: TribesPlotDetail, item: string, problem: CellProblem) =>
  problem === 'ground'
    ? `${withArticle(label(item).toLowerCase()).replace(/^a/, 'A')} must stand on ${neededGround(catalog, detail, item)}.`
    : PROBLEM_TEXT[problem];

// The same in a few words, for the bubble beside a footprint
export const problemShort = (catalog: Catalog, detail: TribesPlotDetail, item: string, problem: CellProblem) =>
  problem === 'ground' ? `Not on ${neededGround(catalog, detail, item)}` : PROBLEM_SHORT[problem];

export const checkPlotPlacement = ({
  anchor,
  catalog,
  detail,
  item,
  size,
}: {
  anchor: Cell;
  catalog: Catalog;
  detail: TribesPlotDetail;
  item: string;
  size: number;
}): PlacementCheck =>
  checkPlacement({
    entities: detail.buildings,
    footprint: {...anchor, size},
    grid: detail.tile_size || PLOT_TILES,
    ground: groundFor(catalog, item),
    item,
    plotTerrain: detail.plot.terrain,
    terrainAt: (x, y) => terrainAt(detail, {x, y}),
  });

// Why a plot has no place for each of `items`, whatever the country has in store. A building that draws a resource
// from the ground stands on ground that holds it, so the plot needs that ground, and room on it for the building. Only
// what has no place is listed.
export const groundProblems = (catalog: Catalog, detail: TribesPlotDetail, items: string[]) => {
  const grid = detail.tile_size || PLOT_TILES;
  const problems: Record<string, string> = {};
  items.forEach((item) => {
    const resource = catalog.buildings[item]?.resource;
    if (!resource) return;
    const here = groundHere(catalog, detail, item);
    if (!here) {
      problems[item] = `No ${label(resource).toLowerCase()} in this plot's ground.`;
      return;
    }
    const size = footprintSize(catalog, item);
    for (let y = 0; y + size <= grid; y += 1) {
      for (let x = 0; x + size <= grid; x += 1) {
        if (checkPlotPlacement({anchor: {x, y}, catalog, detail, item, size}).valid) return;
      }
    }
    problems[item] = `No free ${groundWord(here)} left on this plot.`;
  });
  return problems;
};

// The most tiles of ground a production building would work from any free spot on the plot, so the map can say when
// the spot under the pointer is not the best one left. Null for everything else.
export const bestWork = (catalog: Catalog, detail: TribesPlotDetail, item: string) => {
  const plan = workPlan(catalog, detail, item);
  if (!plan) return null;
  const size = footprintSize(catalog, item);
  const last = Math.max(0, (detail.tile_size || PLOT_TILES) - size);
  let best = 0;
  for (let y = 0; y <= last; y += 1) {
    for (let x = 0; x <= last; x += 1) {
      const tiles = plan.at({x, y}).length;
      if (tiles > best && checkPlotPlacement({anchor: {x, y}, catalog, detail, item, size}).valid) best = tiles;
    }
  }
  return best;
};

// Where something picked from the build menu first stands on a touch screen, which has no pointer to follow: the free
// footprint nearest `near` (the middle of the plot unless told otherwise). A building that draws a resource from the
// ground only fits on that ground, so that is where it goes, and where its ground is counted tile by tile it goes
// where it would work the most of it. With no free spot at all it stands on `near`, where the map shows what is in
// the way.
export const suggestSpot = ({
  catalog,
  detail,
  item,
  near,
  size,
}: {
  catalog: Catalog;
  detail: TribesPlotDetail;
  item: string;
  near?: Cell | null;
  size: number;
}): Cell => {
  const grid = detail.tile_size || PLOT_TILES;
  const last = Math.max(0, grid - size);
  const middle = Math.floor(last / 2);
  const wanted = {x: Math.min(last, near?.x ?? middle), y: Math.min(last, near?.y ?? middle)};
  const plan = workPlan(catalog, detail, item);
  let best: {cost: number; spot: Cell} | null = null;
  for (let y = 0; y <= last; y += 1) {
    for (let x = 0; x <= last; x += 1) {
      const spot = {x, y};
      // A tile of ground outweighs any distance across the plot
      const cost = Math.hypot(x - wanted.x, y - wanted.y) - (plan ? plan.at(spot).length * grid * 2 : 0);
      if ((!best || cost < best.cost) && checkPlotPlacement({anchor: spot, catalog, detail, item, size}).valid) {
        best = {cost, spot};
      }
    }
  }
  return best?.spot ?? wanted;
};
