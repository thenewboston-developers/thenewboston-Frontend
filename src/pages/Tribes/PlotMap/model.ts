// Turns a plot as the server sends it into what the plot map draws, and answers the questions the panels beside the
// map ask about it: what a thing is, how far its construction has come, and whether it fits where it is being put.

import {Tribe, TribesJob, TribesPlotDetail, TribesState} from 'types/tribes';

import {anchorAt, checkPlacement, PlacementCheck, PLOT_TILES} from '../IsoMap/placement';
import {EntityKind, PlotEntity, PlotSceneData, Rect} from '../IsoMap/scenes/types';
import {Cell} from '../mapGeometry';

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

// The work under way on a building, from the viewer's own country's jobs: its construction or upgrade, or for a defense
// the crafting that raises it on its site. Only these jobs name a building, so the kind does not matter. Other
// countries' jobs are private, so their sites show the work without saying how far along it is.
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

const tileKey = ({x, y}: Cell) => `${x}:${y}`;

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

export const checkPlotPlacement = ({
  anchor,
  detail,
  item,
  size,
}: {
  anchor: Cell;
  detail: TribesPlotDetail;
  item: string;
  size: number;
}): PlacementCheck =>
  checkPlacement({
    entities: detail.buildings,
    footprint: {...anchor, size},
    grid: detail.tile_size || PLOT_TILES,
    item,
    plotTerrain: detail.plot.terrain,
    terrainAt: (x, y) => terrainAt(detail, {x, y}),
  });

// Where something picked from the build menu first stands on a touch screen, which has no pointer to follow: the free
// footprint nearest `near` (the middle of the plot unless told otherwise). A building that draws a resource from the
// ground prefers a spot on or beside that ground, where it produces the most. With no free spot at all it stands on
// `near`, where the map shows what is in the way.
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
  const resource = catalog.buildings[item]?.resource;
  const ground = new Set(
    detail.tiles.filter((tile) => resource && catalog.land[tile.terrain]?.resource === resource).map(tileKey),
  );
  // The building works the ground under it and one tile around it
  const works = (spot: Cell) => {
    for (let y = spot.y - 1; y <= spot.y + size; y += 1) {
      for (let x = spot.x - 1; x <= spot.x + size; x += 1) if (ground.has(tileKey({x, y}))) return true;
    }
    return false;
  };
  let best: {cost: number; spot: Cell} | null = null;
  for (let y = 0; y <= last; y += 1) {
    for (let x = 0; x <= last; x += 1) {
      const spot = {x, y};
      // Any spot on the right ground beats every spot off it
      const cost = Math.hypot(x - wanted.x, y - wanted.y) + (ground.size && !works(spot) ? grid * 2 : 0);
      if ((!best || cost < best.cost) && checkPlotPlacement({anchor: spot, detail, item, size}).valid) {
        best = {cost, spot};
      }
    }
  }
  return best?.spot ?? wanted;
};
