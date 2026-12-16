import {TribesGathering, TribesJob, TribesSite} from 'types/tribes';

import {ITEM_ICON_KEYS} from '../art/ItemIcon';
import {testState} from '../testState';

import {
  cancelPreview,
  canSpeedUp,
  cheaperFinish,
  clock,
  constructionJobs,
  craftGroups,
  craftItems,
  craftLimit,
  craftRoom,
  defaultSource,
  dueText,
  facilityReady,
  facilitySite,
  finishQuote,
  gatherRate,
  haul,
  isMeal,
  itemSpan,
  jobFacts,
  jobIcon,
  jobOutput,
  jobPlot,
  jobTitle,
  madeAt,
  maxHours,
  mealNames,
  packRoom,
  plotsFor,
  recipeSeconds,
  span,
  speedUpPrice,
  stoppedGathers,
  stoppedText,
  storeName,
  supplyShades,
  timelineAt,
  workQueue,
  workText,
} from './model';

// The test tournament's server time. Its work queue is 24 hours long.
const NOW = Date.parse('2026-12-10T12:00:00Z');

const NO_SITES = {
  food_store: null,
  furnace: null,
  shipping_depot: null,
  treasury: null,
  warehouse: null,
  workshop: null,
};

// A loaf of bread being made by hand from the country's wheat
const job = (values: Partial<TribesJob> = {}): TribesJob => ({
  completed: 0,
  destination: 'tribe',
  end_at: '2026-12-10T13:00:00Z',
  id: 1,
  item: 'bread',
  kind: 'craft',
  plot_id: null,
  quantity: 1,
  source: 'tribe',
  start_at: '2026-12-10T11:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
  ...values,
});

// Gathering for the viewer's own pack that has not started: four hours of timber unless told otherwise
const gathering = (values: Partial<TribesJob> = {}) =>
  job({
    destination: 'personal',
    end_at: '2026-12-10T17:00:00Z',
    expected_amount: 40,
    item: 'timber',
    kind: 'gather',
    plot_id: 1,
    quantity: 40,
    source: 'personal',
    start_at: '2026-12-10T13:00:00Z',
    status: 'queued',
    ...values,
  });

const site = (status = 'ready'): TribesSite => ({id: 7, level: 1, plot_id: 1, status, x: 0, y: 0});

// The test catalog with the goods of every place they are made in, and a defense that has a recipe as well
const workshops = () => {
  const state = testState();
  Object.assign(state.catalog.recipes, {
    axe: {facility: 'workshop', inputs: {iron_ingot: 2, lumber: 2}, seconds: 1800},
    iron_ingot: {facility: 'furnace', inputs: {coal: 1, iron_ore: 2}, seconds: 180},
    lumber: {facility: null, inputs: {timber: 2}, seconds: 120},
    smoked_fish: {facility: null, inputs: {fish: 4}, seconds: 180},
    stone_wall: {facility: null, inputs: {stone_block: 10}, seconds: 1800},
  });
  return state;
};

describe('workQueue', () => {
  it('offers the whole queue when nothing is queued', () => {
    const queue = workQueue(testState(), NOW);
    expect(queue.current).toBeUndefined();
    expect(queue.bookedSeconds).toBe(0);
    expect(queue.freeSeconds).toBe(86400);
    expect(maxHours(queue)).toBe(24);
  });

  it('runs the viewer’s own work in order and counts what is left of the queue', () => {
    const state = testState();
    state.jobs = [
      job({end_at: '2026-12-10T16:00:00Z', id: 3, start_at: '2026-12-10T13:00:00Z', status: 'queued'}),
      job({id: 2}),
      // Another citizen's work, and work that is over, are not in this queue
      job({id: 4, user_id: 2}),
      job({id: 5, status: 'completed'}),
    ];
    const queue = workQueue(state, NOW);
    expect(queue.jobs.map((entry) => entry.id)).toEqual([2, 3]);
    expect(queue.current?.id).toBe(2);
    expect(queue.upcoming.map((entry) => entry.id)).toEqual([3]);
    expect(queue.bookedSeconds).toBe(4 * 3600);
    expect(maxHours(queue)).toBe(20);
  });

  it('stops at the end of the tournament when that comes before a full queue', () => {
    const state = testState();
    state.tournament.ends_at = '2026-12-10T18:30:00Z';
    const queue = workQueue(state, NOW);
    expect(queue.cutShort).toBe(true);
    expect(queue.windowSeconds).toBe(6.5 * 3600);
    expect(maxHours(queue)).toBe(6);
  });
});

describe('timelineAt', () => {
  const at = (time: string) => Date.parse(`2026-12-10T${time}:00Z`);
  // Work until 13:00, nothing from 13:00 to 15:00 where a job was cancelled, then work until 16:00
  const gapped = () => {
    const state = testState();
    state.jobs = [
      job(),
      job({end_at: '2026-12-10T16:00:00Z', id: 2, start_at: '2026-12-10T15:00:00Z', status: 'queued'}),
    ];
    return workQueue(state, NOW);
  };

  it('finds the job that runs at a moment', () => {
    expect(timelineAt(gapped(), at('12:30'), NOW).job?.id).toBe(1);
    expect(timelineAt(gapped(), at('15:00'), NOW).job?.id).toBe(2);
  });

  it('gives the idle stretch between two jobs', () => {
    expect(timelineAt(gapped(), at('14:00'), NOW)).toEqual({from: at('13:00'), job: undefined, until: at('15:00')});
  });

  it('gives the free time after the last job, which has no end', () => {
    expect(timelineAt(gapped(), at('20:00'), NOW)).toEqual({from: at('16:00'), job: undefined, until: undefined});
    expect(timelineAt(workQueue(testState(), NOW), at('20:00'), NOW)).toEqual({
      from: NOW,
      job: undefined,
      until: undefined,
    });
  });
});

describe('gatherRate', () => {
  it('doubles with the right tool in the gatherer’s own pack', () => {
    const state = testState();
    expect(gatherRate(state, state.tribes[0], 'timber')).toMatchObject({boosted: false, perHour: 10, tool: 'axe'});
    state.viewer!.inventory = {axe: 1};
    expect(gatherRate(state, state.tribes[0], 'timber')).toMatchObject({boosted: true, perHour: 20});
    // An axe is no help with stone, and wheat has no tool
    expect(gatherRate(state, state.tribes[0], 'stone')).toMatchObject({boosted: false, perHour: 10});
    expect(gatherRate(state, state.tribes[0], 'wheat').tool).toBeNull();
  });

  it('halves while the country is hungry, except for raw food', () => {
    const state = testState();
    state.tribes[0].hungry = true;
    expect(gatherRate(state, state.tribes[0], 'timber')).toMatchObject({halved: true, perHour: 5});
    expect(gatherRate(state, state.tribes[0], 'wheat')).toMatchObject({halved: false, perHour: 10});
    expect(gatherRate(state, state.tribes[0], 'fish')).toMatchObject({halved: false, perHour: 10});
  });
});

describe('plotsFor', () => {
  const plot = (id: number, terrain: string, resources?: Record<string, number>) => ({
    buildings: [],
    id,
    price: 0,
    resources,
    terrain,
    tribe_id: 1,
    x: id,
    y: 0,
  });

  it('lists the plots that hold a resource, the richest first', () => {
    const plots = [
      plot(1, 'land', {timber: 40, wheat: 216}),
      plot(2, 'land', {stone: 256}),
      plot(3, 'land', {timber: 200, wheat: 56}),
      plot(4, 'sea', {fish: 256}),
    ];
    expect(plotsFor(plots, 'timber').map((entry) => entry.id)).toEqual([3, 1]);
    expect(plotsFor(plots, 'fish').map((entry) => entry.id)).toEqual([4]);
    expect(plotsFor(plots, 'coal')).toEqual([]);
  });

  it('falls back to land and sea when the server does not say what plots hold', () => {
    const plots = [plot(1, 'land'), plot(2, 'sea')];
    expect(plotsFor(plots, 'timber').map((entry) => entry.id)).toEqual([1]);
    expect(plotsFor(plots, 'fish').map((entry) => entry.id)).toEqual([2]);
  });

  it('ranks known estimates by yield, supply and competition with a stable final tie', () => {
    const surveyed = (id: number, detail: Partial<TribesGathering> = {}) => ({
      ...plot(id, 'land', {timber: 32}),
      gathering: {
        timber: {buildings: 0, estimated_hour_yield: 10, remaining: 100, renewable: true, workers: 0, ...detail},
      },
    });
    const plots = [
      surveyed(5, {estimated_hour_yield: 2, remaining: 10000}),
      surveyed(4, {remaining: 50}),
      surveyed(3, {workers: 1}),
      surveyed(7, {buildings: 2}),
      surveyed(2),
      surveyed(1),
      surveyed(6, {estimated_hour_yield: 0, remaining: 0}),
      // Missing data must not be presented as an empty deposit with an estimate of zero.
      plot(8, 'land', {timber: 256}),
    ];
    expect(plotsFor(plots, 'timber').map((entry) => entry.id)).toEqual([1, 2, 3, 7, 4, 5, 6, 8]);
    expect(plots.map((entry) => entry.id)).toEqual([5, 4, 3, 7, 2, 1, 6, 8]);
  });
});

describe('supplyShades', () => {
  const plot = (id: number, resources?: Record<string, number>, remaining?: number) => ({
    buildings: [],
    gathering:
      remaining === undefined
        ? undefined
        : {timber: {buildings: 0, estimated_hour_yield: 10, remaining, renewable: true, workers: 0}},
    id,
    price: 0,
    resources,
    terrain: 'land',
    tribe_id: 1,
    x: id,
    y: 0,
  });

  it('shades each plot by its supply left, from nothing up to the richest plot', () => {
    const plots = [
      plot(1, {timber: 10}, 6000),
      plot(2, {timber: 90}, 3000),
      plot(3, {timber: 50}, 1100),
      plot(4, {timber: 50}, 1300),
      plot(5, {timber: 4}, 0),
      plot(6, {stone: 30}),
    ];
    // The supply left counts, not how many tiles hold it. A plot without the resource has no shade.
    expect(supplyShades(plots, 'timber')).toEqual({1: 5, 2: 3, 3: 1, 4: 2, 5: 1});
  });

  it('falls back to the tiles holding the resource while any plot’s supply is unknown', () => {
    const plots = [plot(1, {timber: 10}, 6000), plot(2, {timber: 100}), plot(3, {timber: 40})];
    expect(supplyShades(plots, 'timber')).toEqual({1: 1, 2: 5, 3: 2});
  });

  it('draws nothing when the plots do not say what they hold, and one shade when all are empty', () => {
    expect(supplyShades([plot(1), plot(2)], 'timber')).toBeNull();
    expect(supplyShades([plot(1, {timber: 0})], 'timber')).toBeNull();
    expect(supplyShades([plot(1, {timber: 5}, 0), plot(2, {timber: 9}, 0)], 'timber')).toEqual({1: 1, 2: 1});
  });
});

describe('the room a gather finds in the pack', () => {
  it('is the pack’s free space while nothing is queued', () => {
    const state = testState();
    expect(packRoom(state, state.tribes[0], NOW)).toEqual({ahead: 95, now: 95});
    // A pack filled past its capacity has no room, not less than none
    state.viewer!.storage = {capacity: 100, used: 104};
    expect(packRoom(state, state.tribes[0], NOW)).toEqual({ahead: 0, now: 0});
    state.viewer = null;
    expect(packRoom(state, state.tribes[0], NOW)).toEqual({ahead: 0, now: 0});
  });

  it('leaves out what the gathers already queued will bring in first', () => {
    const state = testState();
    const country = state.tribes[0];
    state.jobs = [gathering()];
    expect(packRoom(state, country, NOW)).toEqual({ahead: 55, now: 95});
    // A gather under way counts for the time it still has: one of its two hours
    state.jobs = [gathering({end_at: '2026-12-10T13:00:00Z', start_at: '2026-12-10T11:00:00Z', status: 'working'})];
    expect(packRoom(state, country, NOW).ahead).toBe(85);
    // Another citizen's gather fills their own pack, and work that is over brings nothing more
    state.jobs = [gathering({user_id: 2}), gathering({id: 2, status: 'completed'})];
    expect(packRoom(state, country, NOW).ahead).toBe(95);
  });

  it('counts queued gathers at the rate they run at now', () => {
    const state = testState();
    const country = state.tribes[0];
    state.jobs = [gathering()];
    // The axe in the pack doubles the timber, whatever the job expected when it was queued
    state.viewer!.inventory = {axe: 1};
    expect(packRoom(state, country, NOW).ahead).toBe(15);
    // Hunger halves it
    country.hungry = true;
    expect(packRoom(state, country, NOW).ahead).toBe(55);
  });

  it('never counts a gather for more than the pack takes, since it stops there', () => {
    const state = testState();
    state.viewer!.storage = {capacity: 100, used: 90};
    state.jobs = [gathering()];
    expect(packRoom(state, state.tribes[0], NOW)).toEqual({ahead: 0, now: 10});
  });

  it('counts the room that crafting and building from the pack’s materials open up', () => {
    const state = testState();
    const country = state.tribes[0];
    const later = {end_at: '2026-12-10T18:00:00Z', id: 2, start_at: '2026-12-10T17:00:00Z', status: 'queued' as const};
    state.viewer!.storage = {capacity: 100, used: 90};
    // Five loaves from the pack's wheat: each takes one space and frees four. Two are made already.
    state.jobs = [job({completed: 2, quantity: 5, source: 'personal'})];
    expect(packRoom(state, country, NOW)).toEqual({ahead: 19, now: 10});
    // A house built from the pack uses up its 20 timber and 20 stone
    state.jobs = [job({destination: null, item: 'house', kind: 'build', plot_id: 1, source: 'personal'})];
    expect(packRoom(state, country, NOW).ahead).toBe(50);
    // Work that takes its materials from the country's stores leaves the pack as it is, and so does an upgrade,
    // whose materials are not known
    state.jobs = [job({quantity: 5}), job({...later, destination: null, item: 'farm', kind: 'upgrade'})];
    expect(packRoom(state, country, NOW).ahead).toBe(10);
    // The order of the queue decides: a gather fills the pack before the bread behind it makes room
    state.jobs = [
      gathering({end_at: '2026-12-10T17:00:00Z', start_at: '2026-12-10T13:00:00Z'}),
      job({...later, quantity: 2, source: 'personal'}),
    ];
    expect(packRoom(state, country, NOW).ahead).toBe(6);
    state.jobs = [
      job({quantity: 2, source: 'personal'}),
      gathering({end_at: '2026-12-10T17:00:00Z', id: 2, start_at: '2026-12-10T13:00:00Z'}),
    ];
    expect(packRoom(state, country, NOW).ahead).toBe(0);
  });
});

describe('what a gather comes to', () => {
  it('brings what it set out for while the pack has room', () => {
    expect(haul(40, 10, 4)).toEqual({amount: 40, fitHours: 4, seconds: 4 * 3600, stops: false});
    expect(haul(95, 10, 2)).toEqual({amount: 20, fitHours: 9, seconds: 2 * 3600, stops: false});
    // No hours chosen yet
    expect(haul(95, 10, 0)).toEqual({amount: 0, fitHours: 9, seconds: 0, stops: false});
  });

  it('stops when the pack is full, with what fitted', () => {
    // A two hour gather into a pack with ten free spaces stops after ten
    expect(haul(10, 10, 2)).toEqual({amount: 10, fitHours: 1, seconds: 3600, stops: true});
    expect(haul(45, 10, 8)).toEqual({amount: 45, fitHours: 4, seconds: 4.5 * 3600, stops: true});
    // A tool fills the pack in half the time
    expect(haul(45, 20, 8)).toMatchObject({fitHours: 2, seconds: 2.25 * 3600, stops: true});
    expect(haul(5, 10, 1)).toMatchObject({amount: 5, fitHours: 0, seconds: 1800, stops: true});
    // A gather into a full pack ends at once
    expect(haul(0, 10, 1)).toEqual({amount: 0, fitHours: 0, seconds: 0, stops: true});
  });
});

describe('gathers that a full pack stopped', () => {
  const stopped = (values: Partial<TribesJob> = {}) =>
    gathering({
      completed: 10,
      end_at: '2026-12-10T11:30:00Z',
      start_at: '2026-12-10T10:30:00Z',
      status: 'completed',
      stopped: 'pack_full',
      ...values,
    });

  it('are the viewer’s own, the latest first, for as long as a queue is', () => {
    const state = testState();
    state.jobs = [
      stopped(),
      stopped({end_at: '2026-12-10T11:45:00Z', id: 2}),
      // More than a day old, another citizen's, and a gather that ran its hours
      stopped({end_at: '2026-12-09T11:00:00Z', id: 3}),
      stopped({id: 4, user_id: 2}),
      stopped({id: 5, stopped: undefined}),
    ];
    expect(stoppedGathers(state, NOW).map((entry) => entry.id)).toEqual([2, 1]);
    // Only the last few are kept in view
    state.jobs = [6, 7, 8, 9].map((id) => stopped({end_at: `2026-12-10T11:0${id}:00Z`, id}));
    expect(stoppedGathers(state, NOW).map((entry) => entry.id)).toEqual([9, 8, 7]);
  });

  it('say how much was gathered of what the gather set out for, and why it stopped', () => {
    const at = clock(Date.parse('2026-12-10T11:30:00Z'), NOW);
    expect(stoppedText(stopped(), NOW)).toBe(
      `You gathered 10 of about 40 timber and stopped at ${at}: your pack was full.`,
    );
    // A gather that started with a full pack
    expect(stoppedText(stopped({completed: 0, item: 'iron_ore'}), NOW)).toBe(
      `You could not gather iron ore at ${at}: your pack was full.`,
    );
  });
});

describe('crafting', () => {
  it('offers goods and food only: buildings, weapons and defenses are built on the map', () => {
    expect(craftItems(testState().catalog)).toEqual(['bread']);
    const {catalog} = workshops();
    expect(craftItems(catalog)).toEqual(['bread', 'axe', 'iron_ingot', 'lumber', 'smoked_fish']);
    expect(craftItems(catalog, 'workshop')).toEqual(['axe']);
    // The furnace and the workshop of the plain test catalog make no goods
    expect(craftItems(testState().catalog, 'workshop')).toEqual([]);
  });

  it('groups the goods by where the catalog says they are made, by hand first', () => {
    const {catalog} = workshops();
    // The axe comes before the lumber in the catalog, and still the goods made by hand lead
    expect(craftGroups(catalog)).toEqual([
      {facility: null, items: ['bread', 'lumber', 'smoked_fish']},
      {facility: 'workshop', items: ['axe']},
      {facility: 'furnace', items: ['iron_ingot']},
    ]);
    expect(craftGroups(catalog, 'furnace')).toEqual([{facility: 'furnace', items: ['iron_ingot']}]);
    expect(craftGroups(testState().catalog, 'furnace')).toEqual([]);
    expect(madeAt(null)).toBe('By hand');
    expect(madeAt('furnace')).toBe('At the furnace');
  });

  it('is limited by the materials in the chosen store and by the room left in the queue', () => {
    const state = testState();
    state.tribes[0].inventory = {wheat: 50};
    state.viewer!.inventory = {wheat: 9};
    const empty = workQueue(state, NOW);
    expect(craftLimit(state, state.tribes[0], 'bread', 'tribe', empty)).toEqual({materials: 12, most: 12, time: 480});
    expect(craftLimit(state, state.tribes[0], 'bread', 'personal', empty).most).toBe(2);
    // A queue with six minutes left has time for two loaves of three minutes each
    state.jobs = [job({end_at: '2026-12-11T11:54:00Z'})];
    expect(craftLimit(state, state.tribes[0], 'bread', 'tribe', workQueue(state, NOW))).toEqual({
      materials: 12,
      most: 2,
      time: 2,
    });
  });

  it('goes faster at a furnace of a higher level, and leaves other work at its own pace', () => {
    const state = workshops();
    state.catalog.faster_by_level = ['furnace'];
    const country = state.tribes[0];
    country.inventory = {coal: 50, iron_ore: 100};
    country.sites = {...NO_SITES, furnace: {...site(), level: 3}};
    expect(recipeSeconds(state.catalog, country, 'iron_ingot')).toBe(60);
    // The workshop of this catalog does not set its pace, and bread needs no building
    expect(recipeSeconds(state.catalog, country, 'axe')).toBe(1800);
    expect(recipeSeconds(state.catalog, country, 'bread')).toBe(180);
    // A level 2 workshop halves its tools and the weapons built with it
    state.catalog.faster_by_level = ['furnace', 'workshop'];
    state.catalog.recipes.catapult = {facility: 'workshop', inputs: {iron_ingot: 10, lumber: 20}, seconds: 7200};
    country.sites = {...country.sites, workshop: {...site(), level: 2}};
    expect(recipeSeconds(state.catalog, country, 'axe')).toBe(900);
    expect(recipeSeconds(state.catalog, country, 'catapult')).toBe(3600);
    state.catalog.faster_by_level = ['furnace'];
    // A queue with six minutes left has time for six ingots of a minute each
    state.jobs = [job({end_at: '2026-12-11T11:54:00Z'})];
    expect(craftLimit(state, country, 'iron_ingot', 'tribe', workQueue(state, NOW)).time).toBe(6);
    // A server that does not say which buildings speed up keeps every recipe at its own time
    delete state.catalog.faster_by_level;
    expect(recipeSeconds(state.catalog, country, 'iron_ingot')).toBe(180);
    expect([180, 90, 60, 45, 36].map(itemSpan)).toEqual(['3m', '1m 30s', '1m', '45s', '36s']);
  });

  it('takes its materials from the country’s stores unless only the pack holds enough', () => {
    const state = testState();
    const country = state.tribes[0];
    // Wheat for two loaves in the food store and for ten in the pack
    country.inventory = {wheat: 8};
    state.viewer!.inventory = {wheat: 40};
    // Before an amount is chosen, one loaf is what has to be covered
    expect(defaultSource(state, country, 'bread', 0)).toBe('tribe');
    expect(defaultSource(state, country, 'bread', 2)).toBe('tribe');
    expect(defaultSource(state, country, 'bread', 3)).toBe('personal');
    expect(defaultSource(state, country, 'bread', 10)).toBe('personal');
    // With enough in neither place the country stays the choice
    expect(defaultSource(state, country, 'bread', 11)).toBe('tribe');
    country.inventory = {};
    expect(defaultSource(state, country, 'bread', 0)).toBe('personal');
    state.viewer!.inventory = {};
    expect(defaultSource(state, country, 'bread', 0)).toBe('tribe');
  });

  it('returns its goods to where the materials came from, where they take the place of what they used', () => {
    const state = workshops();
    const country = state.tribes[0];
    country.storage = {food: {capacity: 500, used: 460}, materials: {capacity: 1000, used: 990}};
    // Four wheat become one loaf, so the food store gains three spaces with each loaf
    expect(craftRoom(state, country, 'bread', 'tribe', 10)).toEqual({each: 3, now: 40, store: 'food_store', then: 70});
    // Two timber become one lumber in the warehouse
    expect(craftRoom(state, country, 'lumber', 'tribe', 4)).toEqual({each: 1, now: 10, store: 'warehouse', then: 14});
    // From the pack, everything comes back to the pack
    expect(craftRoom(state, country, 'bread', 'personal', 2)).toEqual({each: 3, now: 95, store: 'pack', then: 101});
    expect(craftRoom(state, country, 'axe', 'personal', 1)).toEqual({each: 3, now: 95, store: 'pack', then: 98});
    // Before an amount is chosen there is only the room there is now
    expect(craftRoom(state, country, 'iron_ingot', 'tribe', 0)).toEqual({
      each: 2,
      now: 10,
      store: 'warehouse',
      then: 10,
    });
  });

  it('never runs out of room: a full store has the space its own materials hold', () => {
    const state = workshops();
    const country = state.tribes[0];
    country.storage = {food: {capacity: 500, used: 500}, materials: {capacity: 1000, used: 1000}};
    state.viewer!.storage = {capacity: 100, used: 100};
    expect(craftRoom(state, country, 'iron_ingot', 'tribe', 5)).toMatchObject({now: 0, then: 10});
    expect(craftRoom(state, country, 'bread', 'personal', 5)).toMatchObject({now: 0, store: 'pack', then: 15});
    // A store filled past its capacity has no room until enough is made
    country.storage.food = {capacity: 500, used: 506};
    expect(craftRoom(state, country, 'bread', 'tribe', 1)).toMatchObject({now: 0, then: 0});
    expect(craftRoom(state, country, 'bread', 'tribe', 3)).toMatchObject({now: 0, then: 3});
    // A recipe that makes one from one of the same store leaves the room as it was
    state.catalog.recipes.lumber = {facility: null, inputs: {timber: 1}, seconds: 120};
    expect(craftRoom(state, country, 'lumber', 'tribe', 9)).toMatchObject({each: 0, now: 0, then: 0});
  });

  it('knows a meal from raw food', () => {
    const {catalog} = workshops();
    expect(isMeal(catalog, 'bread')).toBe(true);
    expect(isMeal(catalog, 'smoked_fish')).toBe(true);
    expect(isMeal(catalog, 'wheat')).toBe(false);
    expect(isMeal(catalog, 'lumber')).toBe(false);
    expect(mealNames(catalog)).toBe('bread and smoked fish');
  });

  it('needs its facility finished: one being upgraded still works, one being built does not', () => {
    const state = testState();
    const country = state.tribes[0];
    expect(facilityReady(country, null)).toBe(true);
    // A server that says nothing of the country's sites, and a country with no furnace
    expect(facilityReady(country, 'furnace')).toBe(false);
    country.sites = NO_SITES;
    expect(facilityReady(country, 'furnace')).toBe(false);
    expect(facilitySite(country, 'furnace')).toBeNull();
    country.sites = {...NO_SITES, furnace: site('constructing')};
    expect(facilityReady(country, 'furnace')).toBe(false);
    expect(facilitySite(country, 'furnace')?.id).toBe(7);
    expect(facilityReady(country, 'workshop')).toBe(false);
    country.sites = {...NO_SITES, furnace: site()};
    expect(facilityReady(country, 'furnace')).toBe(true);
    country.sites = {...NO_SITES, furnace: site('upgrading')};
    expect(facilityReady(country, 'furnace')).toBe(true);
    expect(facilityReady(undefined, 'furnace')).toBe(false);
  });
});

describe('jobs in words', () => {
  it('writes lengths of time in hours and minutes', () => {
    expect(span(45)).toBe('1m');
    expect(span(1800)).toBe('30m');
    expect(span(3600)).toBe('1h');
    expect(span(5400)).toBe('1h 30m');
    expect(span(86400)).toBe('24h');
  });

  it('counts what gathering and crafting make, and nothing for what is built', () => {
    const gather = gathering({completed: 12, expected_amount: 80});
    expect(jobOutput(gather, true)).toBe('12 gathered, about 80 expected');
    expect(jobOutput(gather, false)).toBe('about 80 expected');
    expect(jobOutput(job({completed: 2, quantity: 5}), true)).toBe('2 of 5 made');
    expect(jobOutput(job({quantity: 5}), false)).toBe('5 to make');
    expect(jobOutput(job({item: 'farm', kind: 'build'}), true)).toBeNull();
    expect(jobOutput(job({item: 'catapult', kind: 'build'}), true)).toBeNull();
  });

  it('names a land claim after its plot and ties a craft done by hand to no plot', () => {
    const state = testState();
    expect(jobTitle(state, job({item: 'land', kind: 'settle', plot_id: 2}))).toBe('Sea (2, 1)');
    expect(jobTitle(state, job())).toBe('Bread');
    expect(jobPlot(state, job())).toBeUndefined();
    expect(jobPlot(state, job({item: 'farm', kind: 'build', plot_id: 1}))?.id).toBe(1);
  });

  it('pictures a claim by its plot: open water for the sea and a field for land', () => {
    const state = testState();
    expect(jobIcon(state, job({item: 'land', kind: 'settle', plot_id: 2}))).toBe('sea');
    expect(jobIcon(state, job({item: 'land', kind: 'settle', plot_id: 1}))).toBe('plains');
    // A plot the viewer is not shown yet is drawn as land
    expect(jobIcon(state, job({item: 'land', kind: 'settle', plot_id: 99}))).toBe('plains');
    expect(jobIcon(state, job())).toBe('bread');
    expect(ITEM_ICON_KEYS).toContain('sea');
  });

  it('names the stores as a sentence does', () => {
    expect(storeName('pack')).toBe('your pack');
    expect(storeName('warehouse')).toBe('the warehouse');
    expect(storeName('food_store')).toBe('the food store');
  });

  it('says where a job happens and where its goods go', () => {
    const state = workshops();
    // Gathered goods go to the gatherer's own pack
    expect(jobFacts(state, gathering())).toEqual(['On Capital', 'Goes to your pack']);
    // A craft done by hand has no place, and its goods go back to where the materials came from
    expect(jobFacts(state, job())).toEqual(['Goes back to the food store']);
    expect(jobFacts(state, job({item: 'lumber'}))).toEqual(['Goes back to the warehouse']);
    expect(jobFacts(state, job({destination: 'personal', source: 'personal'}))).toEqual(['Goes back to your pack']);
    // Work at the furnace is placed by the building, not by the plot it stands on
    expect(jobFacts(state, job({facility_id: 7, item: 'iron_ingot', plot_id: 1}))).toEqual([
      'At the furnace',
      'Goes back to the warehouse',
    ]);
    // What is built stands on its plot and goes nowhere
    expect(
      jobFacts(state, job({building_id: 9, destination: null, item: 'catapult', kind: 'build', plot_id: 1})),
    ).toEqual(['On Capital']);
    expect(jobFacts(state, job({destination: null, item: 'land', kind: 'settle', plot_id: 2}))).toEqual([]);
  });

  it('finishes early only the work the server has priced', () => {
    const building = job({
      destination: null,
      end_at: '2026-12-10T13:29:30Z',
      item: 'farm',
      kind: 'build',
      speed_up_price: 90,
    });
    expect(canSpeedUp(building)).toBe(true);
    expect(speedUpPrice(building, NOW)).toBe(90);
    expect(speedUpPrice(building, Date.parse(building.end_at))).toBe(1);
    expect(canSpeedUp(job({destination: null, item: 'farm', kind: 'upgrade', speed_up_price: 30}))).toBe(true);
    // A weapon or a defense is built on the map like a building, so the server prices it too
    const catapult = job({building_id: 9, destination: null, item: 'catapult', kind: 'build', plot_id: 1});
    expect(canSpeedUp({...catapult, speed_up_price: 120})).toBe(true);
    expect(canSpeedUp({...catapult, item: 'stone_wall', speed_up_price: 30})).toBe(true);
    // Gathering and crafting carry no price
    expect(canSpeedUp(job())).toBe(false);
  });

  it('reads the queue of the citizen who is named, which is the viewer unless another is', () => {
    const state = testState();
    const mine = job({end_at: '2026-12-10T13:00:00Z', id: 1, start_at: '2026-12-10T12:00:00Z'});
    const theirs = job({
      end_at: '2026-12-10T14:00:00Z',
      id: 2,
      start_at: '2026-12-10T12:00:00Z',
      user_id: state.viewer!.id + 1,
    });
    state.jobs = [mine, theirs];
    expect(workQueue(state, NOW).jobs).toEqual([mine]);
    expect(workQueue(state, NOW, theirs.user_id).jobs).toEqual([theirs]);
  });

  it('splits the price of finishing a building into its wait in the queue and its construction', () => {
    const state = testState();
    const gather = job({item: 'timber', kind: 'gather'});
    const house = job({
      end_at: '2026-12-10T14:00:00Z',
      id: 2,
      item: 'house',
      kind: 'build',
      start_at: '2026-12-10T13:00:00Z',
      status: 'queued',
    });
    state.jobs = [gather, house];
    // Ten seconds into the hour: the started minute is charged, and it is the wait that carries it
    const later = NOW + 10000;
    expect(finishQuote(workQueue(state, later), house, later)).toEqual({
      ahead: [gather],
      buildPrice: 60,
      buildSeconds: 3600,
      doneAt: Date.parse(house.end_at),
      total: 120,
      waitPrice: 60,
      waitSeconds: 3590,
    });
    const early = NOW - 10000;
    expect(finishQuote(workQueue(state, early), house, early)).toMatchObject({
      buildPrice: 60,
      total: 121,
      waitPrice: 61,
    });
    // Once the house is being built there is no wait, and the price is the construction that is left
    const started = Date.parse(house.start_at) + 15 * 60000;
    state.jobs = [house];
    expect(finishQuote(workQueue(state, started), house, started)).toMatchObject({
      ahead: [],
      buildPrice: 45,
      buildSeconds: 2700,
      total: 45,
      waitPrice: 0,
      waitSeconds: 0,
    });
    // The parts add up to the price even when the work is not a whole number of minutes long
    const odd = {...house, end_at: '2026-12-10T13:59:01Z', start_at: '2026-12-10T13:01:01Z'};
    state.jobs = [gather, odd];
    const quote = finishQuote(workQueue(state, NOW), odd, NOW);
    expect([quote.waitPrice, quote.buildPrice, quote.total]).toEqual([62, 58, 120]);
  });

  it('prices the same finish at the front of the waiting work when that is cheaper', () => {
    const state = testState();
    const waiting = {start_at: '2026-12-10T13:00:00Z', status: 'queued' as const};
    const gather = job({item: 'timber', kind: 'gather'});
    const bread = job({...waiting, end_at: '2026-12-10T14:00:00Z', id: 2});
    const house = job({
      end_at: '2026-12-10T15:00:00Z',
      id: 3,
      item: 'house',
      kind: 'build',
      start_at: '2026-12-10T14:00:00Z',
      status: 'queued',
    });
    state.jobs = [gather, bread, house];
    // The job under way cannot be passed, so its hour is still waited for
    expect(cheaperFinish(workQueue(state, NOW), house, NOW)).toEqual({before: bread, saving: 60, total: 120});
    // Nothing is saved by a building that is already first in line, or already being built
    state.jobs = [gather, {...house, end_at: bread.end_at, start_at: bread.start_at}, bread];
    expect(cheaperFinish(workQueue(state, NOW), state.jobs[1], NOW)).toBeUndefined();
    state.jobs = [{...house, start_at: gather.start_at, status: 'working'}, bread];
    expect(cheaperFinish(workQueue(state, NOW), state.jobs[0], NOW)).toBeUndefined();
    // With no job under way, the building could start at once
    state.jobs = [bread, house];
    const idle = Date.parse(bread.start_at) - 30 * 60000;
    expect(cheaperFinish(workQueue(state, idle), house, idle)).toEqual({before: bread, saving: 90, total: 60});
  });
});

describe('construction', () => {
  const build = (values: Partial<TribesJob> = {}) =>
    job({building_id: 4, destination: null, item: 'farm', kind: 'build', plot_id: 1, ...values});

  it('lists what every citizen has under way on the map, the next to finish first', () => {
    const state = testState();
    state.jobs = [
      build({end_at: '2026-12-10T16:00:00Z', id: 1}),
      job({id: 2}),
      build({end_at: '2026-12-10T14:00:00Z', id: 3, kind: 'upgrade', user_id: 2}),
      build({id: 4, status: 'completed'}),
      build({end_at: '2026-12-10T15:00:00Z', id: 5, kind: 'settle', status: 'queued'}),
    ];
    expect(constructionJobs(state).map((entry) => entry.id)).toEqual([3, 5, 1]);
  });

  it('says who queued it, when it starts if it still waits, and when it is done', () => {
    const state = testState();
    const at = (time: string) => clock(Date.parse(time), NOW);
    expect(workText(state, build(), NOW)).toBe(`Queued by you · done around ${at('2026-12-10T13:00:00Z')}`);
    const later = build({end_at: '2026-12-10T15:00:00Z', start_at: '2026-12-10T14:00:00Z', user_id: 2});
    expect(workText(state, later, NOW)).toBe(
      `Queued by alex · starts around ${at('2026-12-10T14:00:00Z')}, done around ${at('2026-12-10T15:00:00Z')}`,
    );
    expect(dueText(build(), Date.parse('2026-12-10T13:00:00Z'))).toBe('finishing any moment now');
  });
});

describe('cancelPreview', () => {
  const preview = (jobs: TribesJob[], id: number) => {
    const state = {...testState(), jobs};
    return cancelPreview(state, workQueue(state, NOW), jobs.find((entry) => entry.id === id)!, NOW);
  };

  it('names what comes back from the work under way, what is lost, and the work that moves up', () => {
    const jobs = [
      job({
        building_id: 4,
        item: 'farm',
        kind: 'build',
        plot_id: 1,
        refund: {items: {bread: 0, timber: 15}, tnb: 0},
      }),
      gathering({id: 2}),
    ];
    const {ends, keeps, lost, refund, sooner} = preview(jobs, 1);
    expect(refund).toEqual({items: [['timber', 15]], tnb: 0});
    expect(ends).toBe('Its site is cleared from the plot.');
    expect(keeps).toBeNull();
    expect(lost).toBeCloseTo(0.5);
    // With the farm gone, the gathering behind it starts right away
    expect(sooner).toEqual({job: jobs[1], startsAt: NOW});
  });

  it('keeps what a craft has made already, and moves nothing when no work waits behind it', () => {
    const {keeps, lost, sooner} = preview([job({completed: 2, quantity: 4})], 1);
    expect(keeps).toBe('The 2 bread already made');
    expect(lost).toBe(0);
    expect(sooner).toBeNull();
  });

  it('loses nothing on work that has not started, and knows no refund from a server that sends none', () => {
    const upgrade = job({
      end_at: '2026-12-10T18:00:00Z',
      id: 2,
      item: 'farm',
      kind: 'upgrade',
      start_at: '2026-12-10T17:00:00Z',
      status: 'queued',
    });
    expect(preview([gathering(), upgrade], 2)).toEqual({
      ends: 'The farm stays at the level it has.',
      keeps: null,
      lost: 0,
      refund: null,
      sooner: null,
    });
  });
});
