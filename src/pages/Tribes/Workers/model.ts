// What the Work page works out before anything is sent: the viewer's work queue and what still fits in it, what
// a gather would bring into a pack with only so much room, what a recipe uses and where its goods go back to, and what
// finishing a building early costs. The server stays the authority on all of it.

import {Tribe, TribesAccount, TribesJob, TribesPlot, TribesSiteName, TribesState, TribesStore} from 'types/tribes';

import {count, isPlaced, label, memberName, plural, storeOf, whole} from '../common';
import {placeName} from '../places';

type Catalog = TribesState['catalog'];

const HOUR = 3600;
// Raw food is gathered at full speed even while the country is hungry
const HUNGER_PROOF = ['fish', 'wheat'];
const OPEN = ['queued', 'working'];
// How many gathers that stopped early are kept in view at once
const STOPS_SHOWN = 3;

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
  rearm: {doing: 'Re-arming', todo: 'Re-arm'},
  repair: {doing: 'Repairing', todo: 'Repair'},
  research: {doing: 'Researching', todo: 'Research'},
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

// What cancelling a job means for its player, worked out before they decide
export interface CancelPreview {
  // What the work leaves behind, such as a cleared site or an upgrade that stops
  ends: string | null;
  // What the job has brought in already, which stays where it is
  keeps: string | null;
  // The share of the work that is done and would be lost, from 0 to 1
  lost: number;
  // The goods and TNB that come back, or null when the server did not say, as an older one does not
  refund: {items: [string, number][]; tnb: number} | null;
  // The job that would move up the most, and when it would start instead
  sooner: {job: TribesJob; startsAt: number} | null;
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

// The goods made in one place: by hand, which needs no facility, or at the furnace or the workshop
export interface CraftGroup {
  facility: string | null;
  items: string[];
}

// The room in the place a craft's goods go back to, which is the place its materials come from
export interface CraftRoom {
  // The spaces each one made opens up there: the materials it uses up, less the space it takes itself
  each: number;
  // Free spaces there now
  now: number;
  store: Store;
  // Free spaces there once the whole batch is made, if nothing else changes
  then: number;
}

export interface GatherRate {
  boosted: boolean;
  halved: boolean;
  perHour: number;
  tool: string | null;
}

// What a gather of some hours comes to in a pack with only so much room
export interface Haul {
  // What the gather is likely to bring in
  amount: number;
  // The whole hours of gathering the pack has room for
  fitHours: number;
  // How long the gather runs: the hours asked for, or until the pack is full
  seconds: number;
  // The pack fills before the hours are up, which ends the gather early
  stops: boolean;
}

export interface Ingredient {
  each: number;
  have: number;
  item: string;
  need: number;
  short: boolean;
}

// The whole goods the viewer's pack has room for. Gathered goods go nowhere else.
export interface PackRoom {
  // When new work would start, after the work already queued
  ahead: number;
  now: number;
}

// Where goods are kept: a citizen's own pack, or one of the country's two stores
export type Store = 'pack' | TribesStore;

const clamp = (value: number) => Math.min(1, Math.max(0, value));

const unique = <T>(values: T[]) => values.filter((value, index) => values.indexOf(value) === index);

// A citizen's unfinished work, in the order it runs: the viewer's own unless another citizen is named
export const activeJobs = (state: TribesState, userId = state.viewer?.id) =>
  state.jobs
    .filter((job) => job.user_id === userId && OPEN.includes(job.status))
    .sort((a, b) => Date.parse(a.start_at) - Date.parse(b.start_at) || a.id - b.id);

// Whether a job can be finished at once for TNB. The server prices each job that can: whatever is built on a tile of
// the map, which is a building or its upgrade, a defense or a weapon.
export const canSpeedUp = (job: TribesJob) => job.speed_up_price !== undefined;

// What the country is putting up, claiming or mending: everything that ends in something on the map
const CONSTRUCTION: TribesJob['kind'][] = ['build', 'rearm', 'repair', 'settle', 'upgrade'];

// The country's unfinished construction, whoever queued it, the next to finish first
export const constructionJobs = (state: TribesState) =>
  state.jobs
    .filter((job) => CONSTRUCTION.includes(job.kind) && OPEN.includes(job.status))
    .sort((a, b) => Date.parse(a.end_at) - Date.parse(b.end_at) || a.id - b.id);

// A clock time, with the weekday once it falls on another day
export const clock = (at: number, now: number) => {
  const moment = new Date(at);
  const text = moment.toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
  return moment.toDateString() === new Date(now).toDateString()
    ? text
    : `${moment.toLocaleDateString([], {weekday: 'short'})} ${text}`;
};

// The goods and food a player can craft, in the catalog's order: every recipe for something that is not built on a
// tile. Given a facility, only what is made there.
export const craftItems = (catalog: Catalog, facility?: string) =>
  Object.keys(catalog.recipes).filter(
    (item) =>
      !isPlaced(catalog, item) &&
      (facility === undefined ||
        catalog.recipes[item].facility === facility ||
        (facility === 'factory' && catalog.recipes[item].facility === 'workshop')),
  );

// The same goods by where they are made: by hand first, then at each facility
export const craftGroups = (catalog: Catalog, facility?: string): CraftGroup[] => {
  const items = craftItems(catalog, facility);
  const madeAt = (item: string) => catalog.recipes[item].facility;
  return unique<string | null>([null, ...items.map(madeAt)])
    .map((place) => ({facility: place, items: items.filter((item) => madeAt(item) === place)}))
    .filter((group) => group.items.length > 0);
};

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
// it has to end within the queue's length and before the tournament does. Naming another citizen gives their queue,
// which is what the price of finishing their construction depends on.
export const workQueue = (state: TribesState, now: number, userId = state.viewer?.id): WorkQueue => {
  const jobs = activeJobs(state, userId);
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

// A list with one entry taken from where it is and put back at another place
export const moved = <T>(entries: T[], from: number, to: number) => {
  const next = [...entries];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
};

// What cancelling one of the viewer's jobs would do. The goods and TNB that come back are the server's own figures; the
// rest follows the same rules it cancels by: finished goods are kept, and the work behind the job moves up.
export const cancelPreview = (state: TribesState, queue: WorkQueue, job: TribesJob, now: number): CancelPreview => {
  const behind = queue.upcoming.filter((entry) => entry.id !== job.id);
  const next = behind.find((entry) => Date.parse(entry.start_at) >= Date.parse(job.end_at));
  const startsAt = next
    ? startTimes({...queue, current: queue.current?.id === job.id ? undefined : queue.current}, behind, now)[next.id]
    : null;
  const name = label(job.item).toLowerCase();
  const made = job.kind === 'gather' ? 'gathered' : 'made';
  const ends: Partial<Record<TribesJob['kind'], string>> = {
    build: 'Its site is cleared from the plot.',
    rearm: `The ${name} stays as it is.`,
    repair: `The ${name} stays as it is.`,
    settle: 'The plot can be claimed by any country next to it again.',
    upgrade: `The ${name} stays at the level it has.`,
  };
  return {
    ends: ends[job.kind] ?? null,
    keeps: job.completed > 0 ? `The ${count(job.completed)} ${name} already ${made}` : null,
    // Goods are kept as they are made, so only work that ends in one thing has progress to lose
    lost: job.kind === 'gather' || job.kind === 'craft' || isWaiting(job, now) ? 0 : jobProgress(job, now),
    refund: job.refund
      ? {items: Object.entries(job.refund.items).filter(([, amount]) => amount > 0), tnb: job.refund.tnb}
      : null,
    sooner: next && startsAt !== null && startsAt < Date.parse(next.start_at) - 59000 ? {job: next, startsAt} : null,
  };
};

// When each waiting job starts once the queue is put in a new order. As on the server, the work that has not started
// runs back to back behind the job being done, each keeping its length.
export const startTimes = (queue: WorkQueue, order: TribesJob[], now: number) => {
  let cursor = Math.max(now, ...(queue.current ? [Date.parse(queue.current.end_at)] : []));
  return Object.fromEntries(
    order.map((job) => {
      const start = cursor;
      cursor += jobSeconds(job) * 1000;
      return [job.id, start];
    }),
  ) as Record<number, number>;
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
  const time = Math.min(MAX_CRAFT, Math.floor(queue.freeSeconds / recipeSeconds(state.catalog, tribe, item)));
  return {materials, most: Math.max(0, Math.min(materials, time)), time};
};

// Where an account keeps a good: the pack, or the country's food store or warehouse
export const storeFor = (catalog: Catalog, account: TribesAccount, item: string): Store =>
  account === 'personal' ? 'pack' : storeOf(catalog, item);

// A store as a sentence names it: "your pack", "the warehouse", "the food store"
export const storeName = (store: Store) => (store === 'pack' ? 'your pack' : `the ${label(store).toLowerCase()}`);

// The spaces the materials of one of a recipe take in the place its goods are kept. A pack holds everything; the
// country keeps food in its food store and the rest in its warehouse.
const spaceUsed = (catalog: Catalog, account: TribesAccount, item: string) =>
  Object.entries(catalog.recipes[item]?.inputs ?? {})
    .filter(([good]) => storeFor(catalog, account, good) === storeFor(catalog, account, item))
    .reduce((total, [, each]) => total + each, 0);

// The room where a craft's goods go, which is where its materials come from: now, and once the batch is made. The
// materials keep their space until they are used, and each one made then takes the place of what it used up. A recipe
// uses at least as much as it makes, so a craft never runs out of room, and most leave more room than they found.
export const craftRoom = (
  state: TribesState,
  tribe: Tribe | undefined,
  item: string,
  source: TribesAccount,
  quantity: number,
): CraftRoom => {
  const store = storeFor(state.catalog, source, item);
  const held =
    store === 'pack' ? state.viewer?.storage : tribe?.storage?.[store === 'food_store' ? 'food' : 'materials'];
  const each = spaceUsed(state.catalog, source, item) - 1;
  const free = held ? held.capacity - held.used : 0;
  return {each, now: Math.max(0, free), store, then: Math.max(0, free + each * quantity)};
};

// Where a craft takes its materials from until the player chooses. Goods are made for the whole country, so its
// stores come first. The player's own pack takes their place when it alone holds enough for the amount being made.
// How long making one of a recipe takes. What needs a building whose level sets its pace takes the recipe's time
// divided by that building's level: a level 2 furnace smelts an ingot in half the time, and a level 2 workshop makes
// an axe, or lets a catapult be built, in half the time.
export const recipeSeconds = (catalog: Catalog, tribe: Tribe | undefined, item: string) => {
  const recipe = catalog.recipes[item];
  if (!recipe) return 0;
  return Math.ceil(recipe.seconds / paceLevel(catalog, tribe, recipe.facility));
};

export const defaultSource = (
  state: TribesState,
  tribe: Tribe | undefined,
  item: string,
  quantity: number,
): TribesAccount => {
  const enough = (source: TribesAccount) =>
    ingredients(state, tribe, item, source, quantity).every((entry) => !entry.short);
  return !enough('tribe') && enough('personal') ? 'personal' : 'tribe';
};

// The country's furnace or workshop, from the moment its construction is queued. A country has at most one of each,
// and only its own citizens are told where it stands.
export const facilitySite = (tribe: Tribe | undefined, facility: string) =>
  tribe?.sites?.[facility as TribesSiteName] ?? (facility === 'workshop' ? tribe?.sites?.factory : null) ?? null;

// A recipe's facility counts once it is finished. One that is being upgraded keeps working.
export const facilityReady = (tribe: Tribe | undefined, facility: string | null) => {
  if (!facility) return true;
  const site = facilitySite(tribe, facility);
  return !!site && site.status !== 'constructing';
};

// The level that sets how fast work at a facility goes: the facility's own when its level speeds it up, otherwise 1
export const paceLevel = (catalog: Catalog, tribe: Tribe | undefined, facility: string | null) =>
  facility && catalog.faster_by_level?.includes(facility) ? Math.max(1, facilitySite(tribe, facility)?.level ?? 1) : 1;

// Every resource that can be gathered by hand, in the catalog's order
export const gatherItems = (catalog: Catalog) => unique(Object.values(catalog.land).map((entry) => entry.resource));

export const gatherRate = (state: TribesState, tribe: Tribe | undefined, item: string): GatherRate => {
  if (item === 'uranium_ore') return {boosted: false, halved: false, perHour: 0.05, tool: null};
  const tool = GATHER_TOOLS[item] ?? null;
  const boosted = !!tool && (state.viewer?.inventory[tool] ?? 0) > 0;
  const halved = !!tribe?.hungry && !HUNGER_PROOF.includes(item);
  return {boosted, halved, perHour: state.catalog.gather_rate * (boosted ? 2 : 1) * (halved ? 0.5 : 1), tool};
};

// What a gather of some hours comes to at a rate, in a pack with room for only so much. Goods arrive as they are
// gathered, and the gather ends the moment the pack is full.
export const haul = (room: number, perHour: number, hours: number): Haul => {
  const stops = hours * perHour > room;
  return {
    amount: stops ? room : hours * perHour,
    fitHours: Math.floor(room / perHour),
    seconds: (stops ? room / perHour : hours) * HOUR,
    stops,
  };
};

// A meal is food that has been prepared. Citizens eat only meals: wheat and fish feed no one as they are.
export const isMeal = (catalog: Catalog, item: string) => catalog.food_items.includes(item) && !!catalog.recipes[item];

// The meals as a sentence lists them: "bread and smoked fish"
export const mealNames = (catalog: Catalog) =>
  catalog.food_items
    .filter((item) => isMeal(catalog, item))
    .map((item) => label(item).toLowerCase())
    .join(' and ');

// Where goods are made, as a heading or a job puts it: by hand, or at the country's one furnace or workshop
export const madeAt = (facility: string | null) => (facility ? `At the ${label(facility).toLowerCase()}` : 'By hand');

export const jobProgress = (job: TribesJob, now: number) => {
  const start = Date.parse(job.start_at);
  const end = Date.parse(job.end_at);
  return end > start ? clamp((now - start) / (end - start)) : 1;
};

// A job that has not reached its start yet. The server marks work as under way only when it next looks at the queue,
// so the clock decides.
export const isWaiting = (job: TribesJob, now: number) => Date.parse(job.start_at) > now;

// When a job starts, if it still waits, and when it is due: "done around 4:32 PM"
export const dueText = (job: TribesJob, now: number) => {
  const end = Date.parse(job.end_at);
  if (end <= now) return 'finishing any moment now';
  const done = `done around ${clock(end, now)}`;
  return isWaiting(job, now) ? `starts around ${clock(Date.parse(job.start_at), now)}, ${done}` : done;
};

// Who queued a piece of the country's work and when it is due, in one line
export const workText = (state: TribesState, job: TribesJob, now: number) =>
  `Queued by ${job.user_id === state.viewer?.id ? 'you' : memberName(state, job.user_id)} · ${dueText(job, now)}`;

export const jobSeconds = (job: TribesJob) => Math.max(0, (Date.parse(job.end_at) - Date.parse(job.start_at)) / 1000);

// The plot a job is tied to: the one gathered from, built on or claimed, or the one its furnace or workshop stands
// on. A craft done by hand happens nowhere in particular.
export const jobPlot = (state: TribesState, job: TribesJob) =>
  job.plot_id === null ? undefined : state.plots.find((plot) => plot.id === job.plot_id);

// A claim has no item of its own, so it is named and pictured by the plot being claimed: open water for a plot of
// sea, and a field for land
export const jobIcon = (state: TribesState, job: TribesJob) => {
  if (job.kind !== 'settle') return job.item;
  return jobPlot(state, job)?.terrain === 'sea' ? 'sea' : 'plains';
};

// Where the viewer's job happens and where what it makes ends up. A country has one furnace and one workshop, so work
// there is placed by the building and not by its plot. Gathered goods go to the gatherer's pack, and crafted goods go
// back to where their materials came from.
// Where a job is done and where its goods go. Another citizen's pack is theirs, not the viewer's.
export const jobFacts = (state: TribesState, job: TribesJob, own = true) => {
  if (job.kind === 'research') return ['At the school', 'Unlocks the recipe for the whole country'];
  const facility = job.facility_id === undefined ? null : state.catalog.recipes[job.item]?.facility;
  const plot = jobPlot(state, job);
  const kept = job.destination ? storeFor(state.catalog, job.destination, job.item) : null;
  const store = kept === 'pack' && !own ? 'their pack' : kept && storeName(kept);
  let where = plot && job.kind !== 'settle' ? `On ${placeName(state, plot)}` : null;
  if (facility) where = madeAt(facility);
  return [where, store ? `${job.kind === 'gather' ? 'Goes to' : 'Goes back to'} ${store}` : null].filter(
    (fact): fact is string => !!fact,
  );
};

export const jobTitle = (state: TribesState, job: TribesJob) => {
  if (job.kind === 'gather' && job.item === 'uranium_ore') return 'Search for uranium ore';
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

// "3m", "1m 30s", "36s": how long one item takes, to the second, since a faster furnace works in parts of a minute
export const itemSpan = (seconds: number) => {
  const minutes = Math.floor(seconds / 60);
  const rest = Math.round(seconds % 60);
  if (!rest) return span(seconds);
  return minutes ? `${minutes}m ${rest}s` : `${rest}s`;
};

// What a job has made so far, or will make, in a few words. Buildings, weapons, defenses and land have nothing to
// count.
export const jobOutput = (job: TribesJob, running: boolean) => {
  if (job.kind === 'gather') {
    if (job.chance_based || job.item === 'uranium_ore') {
      const hours = (job.planned_duration_seconds ?? jobSeconds(job)) / 3600;
      return `${running ? `${count(job.completed)} found · ` : ''}${count(hours)} hours of searching · finds are by chance`;
    }
    const expected = `about ${count(job.expected_amount ?? job.quantity)} expected`;
    return running ? `${count(job.completed)} gathered, ${expected}` : expected;
  }
  if (job.kind === 'craft')
    return running ? `${count(job.completed)} of ${count(job.quantity)} made` : `${count(job.quantity)} to make`;
  return null;
};

// The most hours of gathering that still fit in the queue
export const maxHours = (queue: WorkQueue) => Math.min(MAX_HOURS, Math.floor(queue.freeSeconds / HOUR));

// Whether the server said which resources the country's plots hold. An older server leaves that out.
export const knowsResources = (plots: TribesPlot[]) => plots.some((plot) => !!plot.resources);

// The room in the viewer's pack: now, and when new work would start. Work runs one job after another, so by then
// everything already queued is over. Each gather before it has filled the pack as far as it goes, at the rate it
// runs at now. Each item crafted from the pack's materials has taken the place of what it used, and what was built
// from the pack has used its materials up. The materials an upgrade holds are not known here, so their space counts
// as taken.
export const packRoom = (state: TribesState, tribe: Tribe | undefined, now: number): PackRoom => {
  const held = state.viewer?.storage;
  const free = held ? held.capacity - held.used : 0;
  const ahead = activeJobs(state).reduce((room, job) => {
    if (job.kind === 'gather') {
      const hours = Math.max(0, Date.parse(job.end_at) - Math.max(now, Date.parse(job.start_at))) / 1000 / HOUR;
      return room - Math.min(Math.max(0, room), hours * gatherRate(state, tribe, job.item).perHour);
    }
    if (job.source !== 'personal') return room;
    if (job.kind === 'craft')
      return room + (job.quantity - job.completed) * (spaceUsed(state.catalog, 'personal', job.item) - 1);
    return job.kind === 'build' ? room + spaceUsed(state.catalog, 'personal', job.item) : room;
  }, free);
  // Rounded before it is cut to whole goods, so the noise of the arithmetic never costs a space
  return {ahead: Math.max(0, Math.floor(Math.round(ahead * 1e6) / 1e6)), now: Math.max(0, free)};
};

// Compare the gather the player could start now, then remaining supply and competition. An estimate of zero is
// known, not missing. Older responses keep their terrain-based ordering.
export const plotsFor = (plots: TribesPlot[], item: string) =>
  plots
    .filter((plot) =>
      plot.resources ? (plot.resources[item] ?? 0) > 0 : (plot.terrain === 'sea') === (item === 'fish'),
    )
    .sort((a, b) => {
      const first = a.gathering?.[item];
      const second = b.gathering?.[item];
      if (first && second)
        return (
          second.estimated_hour_yield - first.estimated_hour_yield ||
          second.remaining - first.remaining ||
          first.workers + first.buildings - second.workers - second.buildings ||
          a.id - b.id
        );
      if (first || second) return first ? -1 : 1;
      return (b.resources?.[item] ?? 0) - (a.resources?.[item] ?? 0) || a.id - b.id;
    });

// How many shades the gathering form's map draws a resource's supply in
export const SUPPLY_SHADES = 5;

// How much of a resource each plot that holds it has, as a shade from 1 (least) to SUPPLY_SHADES (most), so the plots
// worth working stand out on the gathering form's map. Shades count up from nothing to the richest plot, so a plot with
// half of its supply is drawn halfway. The supply left is used when every plot sends it; older responses only say how
// many tiles hold the resource. Null when neither is known for every plot, as two measures cannot share one scale.
export const supplyShades = (plots: TribesPlot[], item: string): Record<number, number> | null => {
  const places = plotsFor(plots, item);
  const measure = [
    (plot: TribesPlot) => plot.gathering?.[item]?.remaining,
    (plot: TribesPlot) => plot.resources?.[item],
  ].find((read) => places.every((plot) => read(plot) !== undefined));
  if (!places.length || !measure) return null;
  const amounts = places.map((plot) => Math.max(0, measure(plot) ?? 0));
  const most = Math.max(...amounts);
  return Object.fromEntries(
    places.map((plot, index) => [
      plot.id,
      most > 0 ? Math.min(SUPPLY_SHADES, Math.max(1, Math.ceil((amounts[index] / most) * SUPPLY_SHADES))) : 1,
    ]),
  );
};

// The same concise comparison in the native picker and the map's hover labels.
export const gatheringDescription = (plot: TribesPlot, item: string) => {
  const detail = plot.gathering?.[item];
  if (!detail) return 'Supply and yield unavailable';
  if (detail.chance_based)
    return `${count((detail.chance_per_hour ?? 0.05) * 100)}% chance each hour · one ore on a find`;
  return `${whole(detail.remaining)} left · ${plural(detail.workers, 'other worker')} · ${plural(detail.buildings, 'building')} · ~${whole(detail.estimated_hour_yield)} next hour`;
};

// The viewer's own gathers that ended early because their pack was full, the latest first. A gather that has stopped
// has left the queue, so the last few are kept in view for as long as a queue is.
export const stoppedGathers = (state: TribesState, now: number) =>
  state.jobs
    .filter(
      (job) =>
        job.user_id === state.viewer?.id &&
        job.stopped === 'pack_full' &&
        now - Date.parse(job.end_at) < state.catalog.queue_seconds * 1000,
    )
    .sort((a, b) => Date.parse(b.end_at) - Date.parse(a.end_at) || b.id - a.id)
    .slice(0, STOPS_SHOWN);

// What a gather that stopped early came to, in the words the country's record uses for it: how much it brought in of
// what it set out for, when it ended and why
export const stoppedText = (job: TribesJob, now: number) => {
  const at = clock(Date.parse(job.end_at), now);
  const name = label(job.item).toLowerCase();
  if (!job.completed) return `You could not gather ${name} at ${at}: your pack was full.`;
  if (job.chance_based || job.item === 'uranium_ore')
    return `You found ${count(job.completed)} ${name} and stopped at ${at}: your pack was full.`;
  const expected = count(job.expected_amount ?? job.quantity);
  return `You gathered ${count(job.completed)} of about ${expected} ${name} and stopped at ${at}: your pack was full.`;
};

// The job that runs at a moment, or the empty stretch that moment falls in. New work always starts after the last
// job, so a gap between two jobs (left by cancelled work) stays empty until the queue is reordered.
export const timelineAt = (queue: WorkQueue, at: number, now: number): TimelineSpot => {
  const job = queue.jobs.find((entry) => Date.parse(entry.start_at) <= at && at < Date.parse(entry.end_at));
  const ends = queue.jobs.map((entry) => Date.parse(entry.end_at)).filter((end) => end <= at);
  const starts = queue.jobs.map((entry) => Date.parse(entry.start_at)).filter((start) => start > at);
  return {from: Math.max(now, ...ends), job, until: starts.length ? Math.min(...starts) : undefined};
};

// The live price of finishing construction at once, as the server charges it: one TNB for each minute until the work
// is due to end. Construction that still waits in the queue therefore pays for its wait as well. A started minute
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
