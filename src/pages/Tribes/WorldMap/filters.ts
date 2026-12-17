// What the world map can be asked to light up: the plots whose ground holds a resource, or the plots with a kind of
// building on them. Everything here is public, so it works for every country's plots and for unclaimed ones.

import {Tribe, TribesPlot, TribesState} from 'types/tribes';

import {isFacility} from '../common';

type Catalog = TribesState['catalog'];

// The kinds of building a marker tells apart, in the order the map draws and lists them
export const SITE_GROUPS = ['town', 'production', 'crafting', 'defense', 'weapons'] as const;

export type SiteGroup = (typeof SITE_GROUPS)[number];

export type MapFilter = {group: SiteGroup; kind: 'buildings'} | {item: string; kind: 'resource'};

// The plots a filter lights up, split by who holds them
export interface MapMatches {
  // Unclaimed plots next to the viewer's country, which it could claim now
  available: number;
  ids: Set<number>;
  others: number;
  own: number;
  // Every unclaimed plot, those that could be claimed now included
  unclaimed: number;
}

export const GROUP_LABELS: Record<SiteGroup, string> = {
  crafting: 'Crafting',
  defense: 'Defenses',
  production: 'Production',
  town: 'Homes and town',
  weapons: 'Weapons',
};

// How many shades the map draws a resource in
export const SHADES = 5;

export const siteGroup = (catalog: Catalog, item: string): SiteGroup => {
  if (catalog.units[item]) return 'weapons';
  if (catalog.defenses[item] !== undefined) return 'defense';
  // A wagon yard serves the buildings that make goods, so it counts as one of them
  if (catalog.buildings[item]?.resource || item === 'wagon_yard') return 'production';
  return isFacility(catalog, item) ? 'crafting' : 'town';
};

// The kinds of building that stand on a plot, each once
export const siteGroups = (catalog: Catalog, plot: TribesPlot): SiteGroup[] => {
  const found = new Set((plot.buildings ?? []).map((item) => siteGroup(catalog, item)));
  return SITE_GROUPS.filter((group) => found.has(group));
};

// The resources some plot of the world holds, in the catalog's order. A server that does not say what plots hold
// leaves the map without resource filters, and so does one that says it only for the viewer's own plots: a map that
// left out the rest of the world would look as if there were none there.
export const worldResources = (state: TribesState) => {
  const found = new Set<string>();
  for (const plot of state.plots) {
    if (!plot.resources) return [];
    Object.entries(plot.resources).forEach(([item, tiles]) => {
      if (tiles > 0) found.add(item);
    });
  }
  return state.catalog.items.filter((item) => found.has(item));
};

// Index the eight neighbours of each owned plot once, instead of scanning the entire
// country for every unclaimed square on the map and again for each resource filter.
export const claimablePlots = (plots: TribesPlot[], tribe?: Tribe) => {
  if (!tribe) return [];
  const neighbours = new Set<string>();
  plots.forEach((plot) => {
    if (plot.tribe_id !== tribe.id) return;
    for (let x = plot.x - 1; x <= plot.x + 1; x += 1) {
      for (let y = plot.y - 1; y <= plot.y + 1; y += 1) neighbours.add(`${x}:${y}`);
    }
  });
  return plots.filter((plot) => plot.tribe_id === null && !plot.claim && neighbours.has(`${plot.x}:${plot.y}`));
};

export const matchesFilter = (catalog: Catalog, filter: MapFilter, plot: TribesPlot) =>
  filter.kind === 'resource'
    ? (plot.resources?.[filter.item] ?? 0) > 0
    : (plot.buildings ?? []).some((item) => siteGroup(catalog, item) === filter.group);

export const findMatches = (state: TribesState, filter: MapFilter, tribe?: Tribe): MapMatches => {
  const found = state.plots.filter((plot) => matchesFilter(state.catalog, filter, plot));
  const ids = new Set(found.map((plot) => plot.id));
  const open = found.filter((plot) => plot.tribe_id === null);
  const own = tribe ? found.filter((plot) => plot.tribe_id === tribe.id).length : 0;
  return {
    available: claimablePlots(state.plots, tribe).filter((plot) => ids.has(plot.id)).length,
    ids,
    others: found.length - open.length - own,
    own,
    unclaimed: open.length,
  };
};

// How much of a resource each plot that holds it has, from 1 (least) to SHADES (most). Shades count up from nothing to
// the richest plot in the world, as they do on the gathering form's map.
export const resourceShades = (plots: TribesPlot[], item: string): Map<number, number> => {
  const holding = plots.filter((plot) => (plot.resources?.[item] ?? 0) > 0);
  const most = Math.max(0, ...holding.map((plot) => plot.resources?.[item] ?? 0));
  return new Map(
    holding.map((plot) => [
      plot.id,
      Math.min(SHADES, Math.max(1, Math.ceil(((plot.resources?.[item] ?? 0) / most) * SHADES))),
    ]),
  );
};
