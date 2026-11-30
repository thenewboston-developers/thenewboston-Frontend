import {Tribe, TribesInventory, TribesJob, TribesPlot, TribesState} from 'types/tribes';

import {count, distance, isFacility, label, ownedPlots} from '../common';

// These mirror the server's rules so the forms can say what an order will do before it is sent

const MINED = ['iron_ore', 'coal'];

// What each tool speeds up, in the words used on the page
export const TOOL_GOODS: Record<string, string> = {axe: 'timber', pickaxe: 'ore, coal and stone'};

// A building of the viewer's tribe: standing, on its way, or not there yet
export interface Structure {
  item: string;
  // The unfinished job, while it is on its way
  job?: TribesJob;
  // Where it stands or will stand
  plot?: TribesPlot;
  state: 'built' | 'none' | 'rising';
}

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

// When the viewer is free: now, or when the last thing they queued ends
export const queueEnd = (state: TribesState, now: number) =>
  Math.max(
    now,
    ...state.jobs
      .filter((job) => job.user_id === state.viewer?.id && open(job))
      .map((job) => new Date(job.end_at).getTime()),
  );

// What a store lacks for an order, in words: "3 timber", "10 stone"
export const shortage = (inputs: [string, number][], stock: TribesInventory, basis = 1) =>
  inputs
    .filter(([item, each]) => (stock[item] ?? 0) < each * basis)
    .map(([item, each]) => `${count(each * basis - (stock[item] ?? 0))} ${label(item).toLowerCase()}`);

// The facilities a tribe can have, in the order the game lists them
export const facilityItems = (catalog: TribesState['catalog']) =>
  Object.keys(catalog.buildings).filter((item) => isFacility(catalog, item));

// What a facility is for: the goods that can only be made by a tribe that has it
export const facilityGoods = (catalog: TribesState['catalog'], item: string) =>
  Object.keys(catalog.recipes).filter((recipe) => catalog.recipes[recipe].facility === item);

// The facilities this one waits for: what is made here is made of their goods. A workshop turns iron ingots into
// tools and weapons, and ingots come out of a furnace, so a workshop without a furnace has nothing to work with.
export const facilityNeeds = (catalog: TribesState['catalog'], item: string) => {
  const inputs = new Set(facilityGoods(catalog, item).flatMap((recipe) => Object.keys(catalog.recipes[recipe].inputs)));
  return facilityItems(catalog).filter(
    (other) => other !== item && facilityGoods(catalog, other).some((good) => inputs.has(good)),
  );
};

// The facilities in the order worth building them: one that another waits for comes first
export const facilityOrder = (catalog: TribesState['catalog']) =>
  [...facilityItems(catalog)].sort(
    (first, second) =>
      Number(facilityNeeds(catalog, first).includes(second)) - Number(facilityNeeds(catalog, second).includes(first)),
  );

// A facility counts for the whole tribe wherever it stands, so it is looked for on every plot
export const facilityStatus = (state: TribesState, tribe: Tribe | undefined, item: string): Structure => {
  const owned = ownedPlots(state, tribe);
  const plot = owned.find((entry) => entry.buildings.includes(item));
  if (plot) return {item, plot, state: 'built'};
  const job = underway(state, tribe, item);
  if (job) return {item, job, plot: owned.find((entry) => entry.id === job.plot_id), state: 'rising'};
  return {item, state: 'none'};
};

// Where a new facility goes. Its plot makes no difference to anyone, so the player is not asked: it stands on the
// home plot, or on the first plot that still has room.
export const facilitySite = (state: TribesState, tribe: Tribe | undefined, item: string) => {
  const {catalog} = state;
  const free = ownedPlots(state, tribe).filter((plot) => {
    if (!catalog.buildings[item]?.land.includes(plot.terrain) || plot.buildings.includes(item)) return false;
    const sites = state.jobs.filter((job) => job.plot_id === plot.id && job.kind === 'build' && open(job));
    return plot.buildings.length + sites.length < catalog.building_capacity;
  });
  return free.find((plot) => plot.price === 0) ?? free[0];
};

// The upgrade a kind of land can take: the building that speeds up gathering there. Some land has none.
export const upgradeFor = (catalog: TribesState['catalog'], terrain: string) =>
  Object.keys(catalog.buildings).find(
    (item) => !isFacility(catalog, item) && catalog.buildings[item].land.includes(terrain) && !!catalog.recipes[item],
  );

// The upgrade of one plot. It works only on the plot it stands on, so only that plot is looked at.
export const upgradeStatus = (state: TribesState, tribe: Tribe | undefined, plot: TribesPlot): Structure | null => {
  const item = upgradeFor(state.catalog, plot.terrain);
  if (!item) return null;
  if (plot.buildings.includes(item)) return {item, plot, state: 'built'};
  const job = state.jobs
    .filter((entry) => entry.tribe_id === tribe?.id && entry.plot_id === plot.id && entry.item === item && open(entry))
    .sort((a, b) => new Date(a.end_at).getTime() - new Date(b.end_at).getTime())[0];
  return job ? {item, job, plot, state: 'rising'} : {item, plot, state: 'none'};
};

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

// The plots a soldier or a defense can be made on, each with what choosing it means. Goods need no plot: they are
// made wherever the player is and go straight into a pack or the warehouse.
export const spotsFor = (state: TribesState, tribe: Tribe | undefined, recipe: string): Spot[] => {
  const {catalog} = state;
  const owned = ownedPlots(state, tribe);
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
