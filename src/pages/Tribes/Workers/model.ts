import {Tribe, TribesAccount, TribesJob, TribesPlot, TribesState} from 'types/tribes';

import {ACCOUNTS, label, ownedPlots, plotName} from '../common';

type Catalog = TribesState['catalog'];

const HOUR = 3600;
// Raw food is gathered at full speed even while the country is hungry
const HUNGER_PROOF = ['fish', 'wheat'];
const OPEN = ['queued', 'working'];

// The most one crafting job may make, and the longest one gathering job may run
export const MAX_CRAFT = 1000;
export const MAX_HOURS = 24;

// A tool doubles what its owner gathers by hand, but only while it sits in their own pack
export const GATHER_TOOLS: Record<string, string> = {
  coal: 'pickaxe',
  iron_ore: 'pickaxe',
  stone: 'pickaxe',
  timber: 'axe',
};

export const KIND_WORDS: Record<TribesJob['kind'], {doing: string; todo: string}> = {
  build: {doing: 'Building', todo: 'Build'},
  craft: {doing: 'Crafting', todo: 'Craft'},
  gather: {doing: 'Gathering', todo: 'Gather'},
  settle: {doing: 'Claiming', todo: 'Claim'},
  upgrade: {doing: 'Upgrading', todo: 'Upgrade'},
};

// What a moment on the queue's timeline holds: the job that runs then, or the empty stretch around it
export interface TimelineSpot {
  // Where the empty stretch begins: now, or when the job before it ends
  from: number;
  job?: TribesJob;
  // When the next job starts. Left out after the last job, where new work goes.
  until?: number;
}

export interface WorkQueue {
  // Seconds from now until the last job ends: new work starts after it
  bookedSeconds: number;
  // The job being worked on now. A player does one job at a time.
  current?: TribesJob;
  // The tournament ends before a full queue would
  cutShort: boolean;
  // When the last job ends, which is when new work would start
  endsAt: number;
  // How much more work still fits
  freeSeconds: number;
  jobs: TribesJob[];
  // Jobs that have not started, in the order they will run
  upcoming: TribesJob[];
  // How far ahead work may reach: a full queue, or the rest of the tournament when that is shorter
  windowSeconds: number;
}

export interface GatherRate {
  boosted: boolean;
  halved: boolean;
  perHour: number;
  tool: string | null;
}

export interface Ingredient {
  each: number;
  have: number;
  item: string;
  need: number;
  short: boolean;
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const isFood = (catalog: Catalog, item: string) => catalog.food_items.includes(item);

const unique = (values: string[]) => values.filter((value, index) => values.indexOf(value) === index);

// The viewer's own unfinished work, in the order it runs
export const activeJobs = (state: TribesState) =>
  state.jobs
    .filter((job) => job.user_id === state.viewer?.id && OPEN.includes(job.status))
    .sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at) || a.id - b.id);

// Production buildings, facilities, storage and houses standing on the country's plots, in the catalog's order
export const buildingCounts = (state: TribesState, tribe?: Tribe) => {
  const standing = ownedPlots(state, tribe).flatMap((plot) => plot.buildings);
  return Object.keys(state.catalog.buildings)
    .map((item) => ({count: standing.filter((entry) => entry === item).length, item}))
    .filter((entry) => entry.count > 0);
};

// Only the construction and upgrade of buildings can be finished at once for TNB
export const canSpeedUp = (catalog: Catalog, job: TribesJob) =>
  ['build', 'upgrade'].includes(job.kind) && !!catalog.buildings[job.item];

// A clock time, with the weekday once it falls on another day
export const clock = (at: number, now: number) => {
  const moment = new Date(at);
  const text = moment.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
  return moment.toDateString() === new Date(now).toDateString()
    ? text
    : `${moment.toLocaleDateString([], {weekday: 'short'})} ${text}`;
};

// Goods and food a player can craft by hand. Buildings, weapons and defenses are placed on the map instead.
export const craftItems = (catalog: Catalog) =>
  Object.keys(catalog.recipes).filter(
    (item) => !catalog.buildings[item] && !catalog.units[item] && !catalog.defenses[item],
  );

export const stockOf = (state: TribesState, tribe: Tribe | undefined, account: TribesAccount) =>
  (account === 'personal' ? state.viewer?.inventory : tribe?.inventory) ?? {};

export const ingredients = (
  state: TribesState,
  tribe: Tribe | undefined,
  item: string,
  source: TribesAccount,
  quantity: number,
): Ingredient[] => {
  const stock = stockOf(state, tribe, source);
  return Object.entries(state.catalog.recipes[item]?.inputs ?? {}).map(([good, each]) => {
    const have = stock[good] ?? 0;
    const need = each * Math.max(1, quantity);
    return {each, have, item: good, need, short: have < need};
  });
};

// The viewer's queue: what runs now, what waits, and how much more fits. Work runs one job after another, and all of
// it has to end within the queue's length and before the tournament does.
export const workQueue = (state: TribesState, now: number): WorkQueue => {
  const jobs = activeJobs(state);
  const endsAt = Math.max(now, ...jobs.map((job) => Date.parse(job.end_at)));
  const untilEnd = Math.max(0, (Date.parse(state.tournament.ends_at) - now) / 1000);
  const windowSeconds = Math.min(state.catalog.queue_seconds, untilEnd);
  const bookedSeconds = (endsAt - now) / 1000;
  return {
    bookedSeconds,
    current: jobs.find((job) => Date.parse(job.start_at) <= now),
    cutShort: untilEnd < state.catalog.queue_seconds,
    endsAt,
    freeSeconds: Math.max(0, windowSeconds - bookedSeconds),
    jobs,
    upcoming: jobs.filter((job) => Date.parse(job.start_at) > now),
    windowSeconds,
  };
};

// How many of a recipe one job can make: what the chosen store's materials allow, and what still fits in the queue
export const craftLimit = (
  state: TribesState,
  tribe: Tribe | undefined,
  item: string,
  source: TribesAccount,
  queue: WorkQueue,
) => {
  const recipe = state.catalog.recipes[item];
  if (!recipe) return {materials: 0, most: 0, time: 0};
  const materials = Math.min(
    MAX_CRAFT,
    ...ingredients(state, tribe, item, source, 1).map((entry) => Math.floor(entry.have / entry.each)),
  );
  const time = Math.min(MAX_CRAFT, Math.floor(queue.freeSeconds / recipe.seconds));
  return {materials, most: Math.max(0, Math.min(materials, time)), time};
};

// Whether some of a crafting job's output would find no room where it is delivered. Materials set aside for a job
// keep their space until they are used, so goods made from the store they return to take the place of what they were
// made from. Goods sent to another store need a free space each.
export const craftOverflows = (
  state: TribesState,
  tribe: Tribe | undefined,
  item: string,
  quantity: number,
  source: TribesAccount,
  destination: TribesAccount,
) => {
  const {catalog} = state;
  const store =
    destination === 'personal' ? state.viewer?.storage : tribe?.storage?.[isFood(catalog, item) ? 'food' : 'materials'];
  if (!store || quantity < 1) return false;
  const room = store.capacity - store.used;
  if (source !== destination) return quantity > room;
  const freed = Object.entries(catalog.recipes[item]?.inputs ?? {})
    .filter(([good]) => destination === 'personal' || isFood(catalog, good) === isFood(catalog, item))
    .reduce((total, [, each]) => total + each, 0);
  // The tightest moment is the first one made when each frees its own space, and the last one when none does
  return room + (freed - 1) * (freed >= 1 ? 1 : quantity) < 0;
};

// A recipe's facility counts once one has been finished: a furnace or workshop still being built does not
export const facilityReady = (state: TribesState, tribe: Tribe | undefined, facility: string | null) => {
  if (!facility) return true;
  const standing = ownedPlots(state, tribe)
    .flatMap((plot) => plot.buildings)
    .filter((entry) => entry === facility).length;
  const rising = state.jobs.filter(
    (job) => job.tribe_id === tribe?.id && job.kind === 'build' && job.item === facility && OPEN.includes(job.status),
  ).length;
  return standing > rising;
};

// Every resource that can be gathered by hand, in the catalog's order
export const gatherItems = (catalog: Catalog) => unique(Object.values(catalog.land).map((entry) => entry.resource));

export const gatherRate = (state: TribesState, tribe: Tribe | undefined, item: string): GatherRate => {
  const tool = GATHER_TOOLS[item] ?? null;
  const boosted = !!tool && (state.viewer?.inventory[tool] ?? 0) > 0;
  const halved = !!tribe?.hungry && !HUNGER_PROOF.includes(item);
  return {boosted, halved, perHour: state.catalog.gather_rate * (boosted ? 2 : 1) * (halved ? 0.5 : 1), tool};
};

export const jobProgress = (job: TribesJob, now: number) => {
  const start = Date.parse(job.start_at);
  const end = Date.parse(job.end_at);
  return end > start ? clamp((now - start) / (end - start)) : 1;
};

export const jobSeconds = (job: TribesJob) => Math.max(0, (Date.parse(job.end_at) - Date.parse(job.start_at)) / 1000);

// A land claim has no item of its own, so it is named and pictured by the plot being claimed
export const jobIcon = (job: TribesJob) => (job.kind === 'settle' ? 'plains' : job.item);

// The plot a job is tied to. Crafted goods are made at a plot only in name, so it is left out for them.
export const jobPlot = (state: TribesState, job: TribesJob) =>
  job.plot_id === null || (job.kind === 'craft' && state.catalog.trade_items.includes(job.item))
    ? undefined
    : state.plots.find((plot) => plot.id === job.plot_id);

// Where a job happens and where what it makes ends up
export const jobFacts = (state: TribesState, job: TribesJob) => {
  const plot = jobPlot(state, job);
  return [
    plot && job.kind !== 'settle' ? `On ${plotName(plot)}` : null,
    job.destination ? `Delivers to ${ACCOUNTS.goods[job.destination].text.toLowerCase()}` : null,
  ].filter((fact): fact is string => !!fact);
};

export const jobTitle = (state: TribesState, job: TribesJob) => {
  if (job.kind !== 'settle') return label(job.item);
  const plot = jobPlot(state, job);
  return plot ? plotName(plot) : 'New plot';
};

// A length of time in hours and minutes. Work never runs longer than the queue, so days are not needed.
export const span = (seconds: number) => {
  const minutes = Math.max(0, Math.ceil(seconds / 60));
  if (minutes < 60) return `${minutes}m`;
  return minutes % 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes / 60}h`;
};

// What a job has made so far, or will make, in a few words. Buildings, weapons and land have nothing to count.
export const jobOutput = (catalog: Catalog, job: TribesJob, running: boolean) => {
  const amount = (value: number) => value.toLocaleString();
  if (job.kind === 'gather') {
    const expected = `about ${amount(job.expected_amount ?? job.quantity)} expected`;
    return running ? `${amount(job.completed)} gathered, ${expected}` : expected;
  }
  if (job.kind === 'craft' && catalog.trade_items.includes(job.item))
    return running ? `${amount(job.completed)} of ${amount(job.quantity)} made` : `${amount(job.quantity)} to make`;
  return null;
};

// The most hours of gathering that still fit in the queue
export const maxHours = (queue: WorkQueue) => Math.min(MAX_HOURS, Math.floor(queue.freeSeconds / HOUR));

// Whether the server said which resources the country's plots hold. An older server leaves that out.
export const knowsResources = (plots: TribesPlot[]) => plots.some((plot) => !!plot.resources);

// The plots a resource can be gathered on, the ones with the most of it first. Without the server's word on what a
// plot holds, only the plain rule is applied: fish come from the sea and everything else from land.
export const plotsFor = (plots: TribesPlot[], item: string) =>
  plots
    .filter((plot) =>
      plot.resources ? (plot.resources[item] ?? 0) > 0 : (plot.terrain === 'sea') === (item === 'fish'),
    )
    .sort((a, b) => (b.resources?.[item] ?? 0) - (a.resources?.[item] ?? 0) || a.id - b.id);

// The job that runs at a moment, or the empty stretch that moment falls in. New work always starts after the last
// job, so a gap between two jobs (left by cancelled work) stays empty until the queue is reordered.
export const timelineAt = (queue: WorkQueue, at: number, now: number): TimelineSpot => {
  const job = queue.jobs.find((entry) => Date.parse(entry.start_at) <= at && at < Date.parse(entry.end_at));
  const ends = queue.jobs.map((entry) => Date.parse(entry.end_at)).filter((end) => end <= at);
  const starts = queue.jobs.map((entry) => Date.parse(entry.start_at)).filter((start) => start > at);
  return {from: Math.max(now, ...ends), job, until: starts.length ? Math.min(...starts) : undefined};
};

// The live price of finishing a building at once: one TNB for each minute left, as the server charges it
export const speedUpPrice = (job: TribesJob, now: number) =>
  Math.max(1, Math.ceil((Date.parse(job.end_at) - now) / 60000));

// The store a delivery to an account ends up in: the pack, or the country's silo or warehouse
export const storeFor = (catalog: Catalog, account: TribesAccount, item: string) => {
  if (account === 'personal') return 'pack';
  return isFood(catalog, item) ? 'silo' : 'warehouse';
};
