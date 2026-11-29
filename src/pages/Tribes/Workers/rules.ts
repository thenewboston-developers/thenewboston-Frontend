import {Tribe, TribesJob, TribesPlot, TribesState} from 'types/tribes';

import {count, distance, label, ownedPlots} from '../common';

// These mirror the server's rules so the forms can say what an order will do before it is sent

const MINED = ['iron_ore', 'coal'];

// What each tool speeds up, in the words used on the page
export const TOOL_GOODS: Record<string, string> = {axe: 'timber', pickaxe: 'ore, coal and stone'};

export interface Spot {
  blocked?: string;
  note: string;
  plot: TribesPlot;
  // Higher is a better place for this order; equal scores mean the plots are as good as each other
  score: number;
}

const open = (job: TribesJob) => job.status === 'working' || job.status === 'queued';

export const toolFor = (item: string) => {
  if (item === 'timber') return 'axe';
  return [...MINED, 'stone'].includes(item) ? 'pickaxe' : null;
};

// A tool works for a player from their own pack or from the warehouse, and one is as good as many
export const hasTool = (state: TribesState, tribe: Tribe | undefined, tool: string) =>
  (state.viewer?.inventory?.[tool] ?? 0) > 0 || (tribe?.inventory?.[tool] ?? 0) > 0;

export const gatherRate = (state: TribesState, tribe: Tribe | undefined, plot: TribesPlot) => {
  const item = state.catalog.land[plot.terrain]?.resource ?? '';
  let rate = state.catalog.gather_rate + Math.min(5, Math.floor((state.viewer?.experience?.[item] ?? 0) / 100));
  const tool = toolFor(item);
  if (tool && hasTool(state, tribe, tool)) rate += 5;
  const boosted = plot.buildings.some((building) => {
    const resource = state.catalog.buildings[building]?.resource;
    return resource === item || (resource === 'mining' && MINED.includes(item));
  });
  return boosted ? rate + 10 : rate;
};

// The earliest unfinished order of the viewer's tribe for an item, if any
export const underway = (state: TribesState, tribe: Tribe | undefined, item: string, destination?: string) =>
  state.jobs
    .filter(
      (job) =>
        job.tribe_id === tribe?.id &&
        job.item === item &&
        open(job) &&
        (!destination || job.destination === destination),
    )
    .sort((a, b) => new Date(a.end_at).getTime() - new Date(b.end_at).getTime())[0];

// Soldiers and defenses share the space of the plot they stand on, including those still being made or up for sale
export const plotRoom = (state: TribesState, plotId: number) => {
  const military = (item: string) => !!state.catalog.units[item] || state.catalog.defenses[item] !== undefined;
  const standing = state.units.filter((unit) => unit.plot_id === plotId).reduce((sum, unit) => sum + unit.quantity, 0);
  const coming = state.jobs
    .filter((job) => job.plot_id === plotId && military(job.item) && open(job))
    .reduce((sum, job) => sum + job.quantity - job.completed, 0);
  const listed = state.listings
    .filter((listing) => listing.escrow_unit?.plot_id === plotId)
    .reduce((sum, listing) => sum + listing.quantity, 0);
  return Math.max(0, state.catalog.unit_capacity - standing - coming - listed);
};

// The other tribes that own land within a number of plots of this one
export const tribesInRange = (state: TribesState, tribe: Tribe | undefined, plot: TribesPlot, range: number) =>
  state.tribes.filter(
    (team) =>
      team.id !== tribe?.id &&
      state.plots.some((entry) => entry.tribe_id === team.id && distance(entry, plot) <= range),
  );

// The plots an order can use, each with what choosing it means. Goods need no plot: they are made wherever the
// worker is and go straight into a pack or the warehouse.
export const spotsFor = (state: TribesState, tribe: Tribe | undefined, recipe: string): Spot[] => {
  const {catalog} = state;
  const owned = ownedPlots(state, tribe);
  const building = catalog.buildings[recipe];
  const name = label(recipe).toLowerCase();
  if (building) {
    return owned
      .filter((plot) => building.land.includes(plot.terrain))
      .map((plot) => {
        const sites = state.jobs.filter((job) => job.plot_id === plot.id && job.kind === 'build' && open(job));
        let blocked: string | undefined;
        if (plot.buildings.includes(recipe)) blocked = `Already has a ${name}`;
        else if (sites.some((job) => job.item === recipe)) blocked = `A ${name} is being built here`;
        else if (plot.buildings.length + sites.length >= catalog.building_capacity) blocked = 'No room to build';
        const rate = gatherRate(state, tribe, plot);
        return {
          blocked,
          note: building.resource
            ? `${count(rate)} an hour now, ${count(rate + 10)} with it`
            : plot.buildings.map(label).join(', ') || 'No buildings yet',
          plot,
          // A facility is as good on one plot as on another; the home plot is simply the familiar place for it
          score: !building.resource && plot.price === 0 ? 1 : 0,
        };
      });
  }
  const unit = catalog.units[recipe];
  if (unit) {
    return owned.map((plot) => {
      const room = plotRoom(state, plot.id);
      const targets = tribesInRange(state, tribe, plot, unit.range);
      const reach = targets.length
        ? `Reaches ${targets.map((team) => team.name).join(', ')}`
        : 'No enemy land in range';
      return {
        blocked: room < 1 ? 'No room left' : undefined,
        note: `${reach} · room for ${count(room)}`,
        plot,
        score: targets.length * 1000 + room,
      };
    });
  }
  if (catalog.defenses[recipe] !== undefined) {
    const longest = Math.max(0, ...Object.values(catalog.units).map((entry) => entry.range));
    return owned.map((plot) => {
      const room = plotRoom(state, plot.id);
      const frontier = tribesInRange(state, tribe, plot, longest).length > 0;
      return {
        blocked: room < 1 ? 'No room left' : undefined,
        note: `Room for ${count(room)}${frontier ? ' · weapons can reach enemies from here' : ''}`,
        plot,
        score: (frontier ? 0 : 1000) + room,
      };
    });
  }
  return [];
};

// The best open plot, and whether it really is better than another one that could be chosen
export const suggestedSpot = (spots: Spot[]) => {
  const free = spots.filter((spot) => !spot.blocked);
  const best = free.reduce<Spot | undefined>((top, spot) => (!top || spot.score > top.score ? spot : top), undefined);
  return {best, better: !!best && free.some((spot) => spot.score < best.score)};
};
