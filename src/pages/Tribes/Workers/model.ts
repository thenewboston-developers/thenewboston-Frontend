import {Tribe, TribesAccount, TribesJob, TribesPlot, TribesState} from 'types/tribes';

import {ACCOUNTS, label, ownedPlots} from '../common';
import {placeName} from '../places';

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

// What finishing a building at once costs, split into the two things the price pays for
export interface FinishQuote {
  // The unfinished work that runs before the building, in the order it runs
  ahead: TribesJob[];
  // TNB for the construction itself, and how much of it is left
  buildPrice: number;
  buildSeconds: number;
  // When the building would be done without paying
  doneAt: number;
  total: number;
  // TNB for the time the building still waits in the queue before its work starts
  waitPrice: number;
  waitSeconds: number;
}

// The same finish with the building moved to the front of the waiting work
export interface CheaperFinish {
  // The job the building would be moved in front of
  before: TribesJob;
  saving: number;
  total: number;
}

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

export type Store = 'pack' | 'silo' | 'warehouse';

// What a job's output is likely to find in the store it is sent to
export interface Delivery {
  // What the job is expected to bring in
  amount: number;
  capacity: number;
  // How much of the amount is likely to be lost: what finds no room in the store nor, for goods sent to the country,
  // in the worker's own pack behind it
  lost: number;
  // How much of the amount the store itself is likely to have no room for
  over: number;
  // What the goods a full warehouse or silo passes on are likely to find in the worker's own pack. Only for goods
  // sent to the country, and only when its store is likely to run out of room.
  pack?: Delivery;
  // Space that work already queued is due to take in the store before this job ends. Negative when that work uses
  // up more of what the store holds than it brings in.
  queued: number;
  // The free spaces this job can count on
  room: number;
  store: Store;
  // What the store holds now, goods set aside for queued work included
  used: number;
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

// Whether two goods share a store there. A pack holds everything; a country keeps food in its silo and the rest in
// its warehouse.
const sharesStore = (catalog: Catalog, account: TribesAccount, a: string, b: string) =>
  account === 'personal' || isFood(catalog, a) === isFood(catalog, b);

// The space each one of a recipe's inputs frees in a store shared with another good
const spaceFreed = (catalog: Catalog, account: TribesAccount, recipe: string, beside: string) =>
  Object.entries(catalog.recipes[recipe]?.inputs ?? {})
    .filter(([good]) => sharesStore(catalog, account, good, beside))
    .reduce((total, [, each]) => total + each, 0);

// The space that work already queued is due to take in a store by a moment: what it brings there by then, less the
// materials set aside in that store that it uses up by then. This follows the estimate the server makes when a job is
// queued. The materials of upgrades and land claims are not known here, so their space counts as taken.
const queuedSpace = (state: TribesState, tribe: Tribe | undefined, account: TribesAccount, item: string, at: number) =>
  state.jobs.reduce((total, job) => {
    const begins = Date.parse(job.start_at);
    const finishes = Date.parse(job.end_at);
    const owns = account === 'personal' ? job.user_id === state.viewer?.id : job.tribe_id === tribe?.id;
    if (!owns || !OPEN.includes(job.status) || begins >= at || finishes <= begins) return total;
    const recipe = state.catalog.recipes[job.item];
    let made = 0;
    let used = 0;
    if (job.kind === 'gather') {
      made = Math.max(
        0,
        (job.expected_amount ?? job.quantity) * clamp((at - begins) / (finishes - begins)) - job.completed,
      );
    } else if (job.kind === 'craft' && recipe && state.catalog.trade_items.includes(job.item)) {
      const done = Math.min(job.quantity, Math.floor((Math.min(at, finishes) - begins) / 1000 / recipe.seconds));
      made = Math.max(0, done - job.completed);
      used = made;
    } else if (['build', 'craft'].includes(job.kind) && finishes <= at) {
      // A building, weapon or defense uses its materials up when it is finished
      used = job.quantity;
    }
    const brings = job.destination === account && sharesStore(state.catalog, account, job.item, item) ? made : 0;
    const frees = job.source === account ? used * spaceFreed(state.catalog, account, job.item, item) : 0;
    return total + brings - frees;
  }, 0);

// What a job's output is likely to find where it is delivered, by the time the job ends. Goods find their room when
// they arrive, so it is counted after the work already queued. Materials set aside for a job keep their space until
// they are used: goods crafted from the store they return to take the place of what they were made from, while goods
// sent to another store need a free space each. What a warehouse or silo has no room for goes into the worker's own
// pack, so goods sent to the country are lost only when they fit in neither. A pack has no store behind it.
export const delivery = (
  state: TribesState,
  tribe: Tribe | undefined,
  job: {amount: number; destination: TribesAccount; endsAt: number; item: string; source?: TribesAccount},
): Delivery => {
  const {catalog} = state;
  const {amount, destination, endsAt, item, source} = job;
  const store = storeFor(catalog, destination, item);
  const held =
    destination === 'personal' ? state.viewer?.storage : tribe?.storage?.[isFood(catalog, item) ? 'food' : 'materials'];
  if (!held) return {amount, capacity: 0, lost: 0, over: 0, queued: 0, room: 0, store, used: 0};
  // Whole spaces, rounded up. Rounding first keeps a fraction left over by the arithmetic from costing a space.
  const queued = Math.ceil(Math.round(queuedSpace(state, tribe, destination, item, endsAt) * 1e6) / 1e6);
  const space = held.capacity - held.used - queued;
  const freed = source === destination ? spaceFreed(catalog, destination, item, item) : 0;
  let over = Math.max(0, amount - Math.max(0, space));
  if (freed) {
    // Each one made frees the space of its own materials first, then takes one space if there is one
    let free = space;
    over = 0;
    for (let made = 0; made < amount; made += 1) {
      free += freed;
      if (free >= 1) free -= 1;
      else over += 1;
    }
  }
  const pack =
    destination === 'tribe' && over > 0
      ? delivery(state, tribe, {...job, amount: over, destination: 'personal'})
      : undefined;
  const lost = pack ? pack.lost : over;
  return {amount, capacity: held.capacity, lost, over, pack, queued, room: Math.max(0, space), store, used: held.used};
};

// The spaces a delivery can count on before anything is lost: the store's own and, for goods sent to the country, the
// pack's behind it
export const safeRoom = ({pack, room}: Delivery) => room + (pack?.room ?? 0);

// Where work delivers until the player chooses. Goods are made for the whole country, so its storage comes first. The
// player's own pack takes its place when the country's store has no room for any of them and the pack has. This goes
// by the room each place has now, which is what the choice shows, and leaves the work already queued to the forecast.
export const defaultPlace = (
  state: TribesState,
  tribe: Tribe | undefined,
  job: {item: string; source?: TribesAccount},
): TribesAccount => {
  const takes = (destination: TribesAccount) =>
    delivery(state, tribe, {...job, amount: 1, destination, endsAt: 0}).over === 0;
  return !takes('tribe') && takes('personal') ? 'personal' : 'tribe';
};

// What the queue says under a job whose goods may not all end up where they were sent: what has gone elsewhere or
// been lost so far, or else what the server expected when the job was queued. A job queued before the server said
// whether the pack would have room leaves that open.
export const overflowNote = (catalog: Catalog, job: TribesJob) => {
  if (!job.destination) return null;
  const amount = (value: number) => value.toLocaleString();
  const store = storeFor(catalog, job.destination, job.item);
  const {output_lost: lost, output_to_pack: kept} = job;
  if (store === 'pack') {
    if (lost) return `${amount(lost)} lost so far: your pack was full.`;
    return job.storage_warning ? 'Your pack may be full when this arrives. What does not fit is lost.' : null;
  }
  if (lost)
    return `${kept ? `${amount(kept)} put in your pack and ` : ''}${amount(lost)} lost so far: the ${store} and your pack were full.`;
  if (kept) return `${amount(kept)} put in your pack so far: the ${store} was full.`;
  if (!job.storage_warning) return null;
  if (job.storage_loss)
    return `The ${store} and your pack may both be full when this arrives. What fits in neither is lost.`;
  const rest = job.storage_loss === false ? '' : ', or is lost if that is full too';
  return `The ${store} may be full when this arrives. What does not fit goes to your pack${rest}.`;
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
    plot && job.kind !== 'settle' ? `On ${placeName(state, plot)}` : null,
    job.destination ? `Delivers to ${ACCOUNTS.goods[job.destination].text.toLowerCase()}` : null,
  ].filter((fact): fact is string => !!fact);
};

export const jobTitle = (state: TribesState, job: TribesJob) => {
  if (job.kind !== 'settle') return label(job.item);
  const plot = jobPlot(state, job);
  return plot ? placeName(state, plot) : 'New plot';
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

// The live price of finishing a building at once, as the server charges it: one TNB for each minute until the work
// is due to end. A building that still waits in the queue therefore pays for its wait as well. A started minute
// counts as a whole one and the least is 1 TNB.
export const speedUpPrice = (job: TribesJob, now: number) =>
  Math.max(1, Math.ceil((Date.parse(job.end_at) - now) / 60000));

// The price of finishing a building at once, split into its wait in the queue and its construction. The construction's
// minutes are counted first and the wait takes the rest, so the two parts always add up to the price.
export const finishQuote = (queue: WorkQueue, job: TribesJob, now: number): FinishQuote => {
  const doneAt = Date.parse(job.end_at);
  const startsAt = Math.max(now, Date.parse(job.start_at));
  const total = speedUpPrice(job, now);
  const buildSeconds = Math.max(0, Math.round((doneAt - startsAt) / 1000));
  const waitSeconds = (startsAt - now) / 1000;
  const buildPrice = waitSeconds > 0 ? Math.min(total, Math.ceil(buildSeconds / 60)) : total;
  return {
    ahead: queue.jobs.slice(0, Math.max(0, queue.jobs.indexOf(job))),
    buildPrice,
    buildSeconds,
    doneAt,
    total,
    waitPrice: total - buildPrice,
    waitSeconds,
  };
};

// What the same finish would cost with the building moved to the front of the waiting work, when that is less. It then
// waits only for the job under way, which cannot be passed. The work it passes moves up as soon as the building is
// paid for, so the rest of the queue ends up the same either way and the difference is all saving.
export const cheaperFinish = (queue: WorkQueue, job: TribesJob, now: number): CheaperFinish | undefined => {
  const before = queue.upcoming[0];
  if (!before || before === job || !queue.upcoming.includes(job)) return undefined;
  const startsAt = Math.max(now, queue.current ? Date.parse(queue.current.end_at) : now);
  const total = Math.max(1, Math.ceil((startsAt - now + jobSeconds(job) * 1000) / 60000));
  const saving = speedUpPrice(job, now) - total;
  return saving > 0 ? {before, saving, total} : undefined;
};

// The store a delivery to an account ends up in: the pack, or the country's silo or warehouse
export const storeFor = (catalog: Catalog, account: TribesAccount, item: string): Store => {
  if (account === 'personal') return 'pack';
  return isFood(catalog, item) ? 'silo' : 'warehouse';
};
