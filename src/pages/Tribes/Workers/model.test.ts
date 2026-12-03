import {TribesJob} from 'types/tribes';

import {testState} from '../testState';

import {
  canSpeedUp,
  craftItems,
  craftLimit,
  craftOverflows,
  facilityReady,
  gatherRate,
  jobFacts,
  jobOutput,
  jobPlot,
  jobTitle,
  maxHours,
  plotsFor,
  span,
  speedUpPrice,
  timelineAt,
  workQueue,
} from './model';

// The test tournament's server time. Its work queue is 24 hours long.
const NOW = Date.parse('2026-12-10T12:00:00Z');

const job = (values: Partial<TribesJob> = {}): TribesJob => ({
  completed: 0,
  destination: 'tribe',
  end_at: '2026-12-10T13:00:00Z',
  id: 1,
  item: 'bread',
  kind: 'craft',
  plot_id: 1,
  quantity: 1,
  source: 'tribe',
  start_at: '2026-12-10T11:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
  ...values,
});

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
});

describe('crafting', () => {
  it('offers goods and food, and leaves buildings and weapons to the map', () => {
    expect(craftItems(testState().catalog)).toEqual(['bread']);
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

  it('warns only when finished goods would find no room', () => {
    const state = testState();
    const country = state.tribes[0];
    country.storage!.food = {capacity: 100, used: 100};
    // Wheat and bread share the silo: each loaf takes the place of the wheat it was made from
    expect(craftOverflows(state, country, 'bread', 10, 'tribe', 'tribe')).toBe(false);
    // Bread made from a pack's wheat needs a free space in the silo for every loaf
    expect(craftOverflows(state, country, 'bread', 10, 'personal', 'tribe')).toBe(true);
    country.storage!.food = {capacity: 100, used: 95};
    expect(craftOverflows(state, country, 'bread', 5, 'personal', 'tribe')).toBe(false);
    expect(craftOverflows(state, country, 'bread', 6, 'personal', 'tribe')).toBe(true);
    // Materials from the warehouse free nothing in the silo
    state.catalog.recipes.bread = {facility: null, inputs: {timber: 1}, seconds: 180};
    country.storage!.food = {capacity: 100, used: 100};
    expect(craftOverflows(state, country, 'bread', 1, 'tribe', 'tribe')).toBe(true);
  });

  it('needs a facility that is finished, not one still being built', () => {
    const state = testState();
    const country = state.tribes[0];
    expect(facilityReady(state, country, null)).toBe(true);
    expect(facilityReady(state, country, 'furnace')).toBe(false);
    state.plots[0].buildings = ['furnace'];
    expect(facilityReady(state, country, 'furnace')).toBe(true);
    state.jobs = [job({item: 'furnace', kind: 'build'})];
    expect(facilityReady(state, country, 'furnace')).toBe(false);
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

  it('counts what gathering and crafting make, and nothing for buildings', () => {
    const {catalog} = testState();
    const gathering = job({completed: 12, expected_amount: 80, item: 'timber', kind: 'gather', quantity: 40});
    expect(jobOutput(catalog, gathering, true)).toBe('12 gathered, about 80 expected');
    expect(jobOutput(catalog, gathering, false)).toBe('about 80 expected');
    expect(jobOutput(catalog, job({completed: 2, quantity: 5}), true)).toBe('2 of 5 made');
    expect(jobOutput(catalog, job({quantity: 5}), false)).toBe('5 to make');
    expect(jobOutput(catalog, job({item: 'farm', kind: 'build'}), true)).toBeNull();
  });

  it('names a land claim after its plot and ties crafted goods to no plot', () => {
    const state = testState();
    expect(jobTitle(state, job({item: 'land', kind: 'settle', plot_id: 2}))).toBe('Sea (2, 1)');
    expect(jobTitle(state, job())).toBe('Bread');
    expect(jobPlot(state, job())).toBeUndefined();
    expect(jobPlot(state, job({item: 'farm', kind: 'build'}))?.id).toBe(1);
  });

  it('says where a job happens and where its goods go', () => {
    const state = testState();
    expect(jobFacts(state, job())).toEqual(['Delivers to country storage']);
    expect(jobFacts(state, job({destination: 'personal', item: 'timber', kind: 'gather'}))).toEqual([
      'On Land (1, 1)',
      'Delivers to my pack',
    ]);
    expect(jobFacts(state, job({destination: null, item: 'land', kind: 'settle', plot_id: 2}))).toEqual([]);
  });

  it('prices finishing a building at one TNB for each minute left', () => {
    const {catalog} = testState();
    const building = job({end_at: '2026-12-10T13:29:30Z', item: 'farm', kind: 'build'});
    expect(canSpeedUp(catalog, building)).toBe(true);
    expect(speedUpPrice(building, NOW)).toBe(90);
    expect(speedUpPrice(building, Date.parse(building.end_at))).toBe(1);
    expect(canSpeedUp(catalog, job())).toBe(false);
    expect(canSpeedUp(catalog, job({item: 'catapult', kind: 'craft'}))).toBe(false);
  });
});
