import {TribesJob} from 'types/tribes';

import {testState} from '../testState';

import {
  canSpeedUp,
  cheaperFinish,
  craftItems,
  craftLimit,
  defaultPlace,
  delivery,
  facilityReady,
  finishQuote,
  gatherRate,
  jobFacts,
  jobOutput,
  jobPlot,
  jobTitle,
  maxHours,
  overflowNote,
  plotsFor,
  safeRoom,
  span,
  speedUpPrice,
  timelineAt,
  workQueue,
} from './model';

// The test tournament's server time. Its work queue is 24 hours long.
const NOW = Date.parse('2026-12-10T12:00:00Z');
// When a job queued for the next two hours would end
const LATER = Date.parse('2026-12-10T14:00:00Z');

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

describe('what a delivery would find', () => {
  const timber = {amount: 20, destination: 'tribe' as const, endsAt: LATER, item: 'timber'};

  it('counts what the store has no room for, and loses only what the pack behind it cannot take either', () => {
    const state = testState();
    const country = state.tribes[0];
    country.storage!.materials = {capacity: 100, used: 95};
    // The warehouse takes 5 and passes 15 on to the viewer's pack, which has room for them
    expect(delivery(state, country, timber)).toEqual({
      amount: 20,
      capacity: 100,
      lost: 0,
      over: 15,
      pack: {amount: 15, capacity: 100, lost: 0, over: 0, pack: undefined, queued: 0, room: 95, store: 'pack', used: 5},
      queued: 0,
      room: 5,
      store: 'warehouse',
      used: 95,
    });
    // A pack with room for 4 of the 15 leaves 11 with nowhere to go
    state.viewer!.storage = {capacity: 100, used: 96};
    expect(delivery(state, country, timber)).toMatchObject({lost: 11, over: 15, pack: {lost: 11, room: 4}, room: 5});
    expect(safeRoom(delivery(state, country, timber))).toBe(9);
    // Goods sent to the pack have no store behind them: the warehouse's 5 spaces do not help
    expect(delivery(state, country, {...timber, destination: 'personal'})).toMatchObject({
      lost: 16,
      over: 16,
      pack: undefined,
      room: 4,
      store: 'pack',
    });
    // Food goes to the silo, which is counted apart from the warehouse
    expect(delivery(state, country, {...timber, item: 'wheat'})).toMatchObject({
      lost: 0,
      over: 0,
      pack: undefined,
      room: 92,
      store: 'silo',
    });
    // A store filled past its capacity has no room, not less than none
    country.storage!.materials = {capacity: 100, used: 140};
    expect(delivery(state, country, timber)).toMatchObject({lost: 16, over: 20, room: 0});
  });

  it('leaves room for what the work already queued will bring to the same store', () => {
    const state = testState();
    const country = state.tribes[0];
    const gathering = {expected_amount: 30, item: 'timber', kind: 'gather' as const, quantity: 30};
    country.storage!.materials = {capacity: 100, used: 60};
    // The viewer's own gathering has brought in 10 of its 30 and ends before the new job does
    state.jobs = [job({...gathering, completed: 10, start_at: '2026-12-10T10:00:00Z'})];
    expect(delivery(state, country, {...timber, amount: 30})).toMatchObject({over: 10, queued: 20, room: 20});
    // Another citizen's gathering for the country counts for the part of it done by then: half of 40
    state.jobs.push(
      job({
        ...gathering,
        end_at: '2026-12-10T16:00:00Z',
        expected_amount: 40,
        id: 2,
        start_at: '2026-12-10T12:00:00Z',
        user_id: 2,
      }),
    );
    expect(delivery(state, country, {...timber, amount: 30})).toMatchObject({over: 30, queued: 40, room: 0});
    // None of it is headed for the viewer's pack
    expect(delivery(state, country, {...timber, destination: 'personal'})).toMatchObject({queued: 0, room: 95});
    // Work that is over, starts after the new job ends or goes to the silo takes no room in the warehouse
    state.jobs = [
      job({...gathering, status: 'completed'}),
      job({...gathering, end_at: '2026-12-10T16:00:00Z', id: 2, start_at: '2026-12-10T14:00:00Z', status: 'queued'}),
      job({...gathering, id: 3, item: 'wheat'}),
    ];
    expect(delivery(state, country, timber)).toMatchObject({queued: 0, room: 40});
  });

  it('counts the materials queued work uses up as space that opens', () => {
    const state = testState();
    const country = state.tribes[0];
    country.storage!.food = {capacity: 100, used: 100};
    // Four loaves made from the silo's wheat and sent back to it: each takes one space and frees four
    state.jobs = [job({end_at: '2026-12-10T12:12:00Z', quantity: 4, start_at: '2026-12-10T12:00:00Z'})];
    expect(delivery(state, country, {...timber, item: 'wheat'})).toMatchObject({over: 8, queued: -12, room: 12});
    // A house uses up its 20 timber and 20 stone when it is finished, not while it is being built
    country.storage!.materials = {capacity: 100, used: 100};
    state.jobs = [job({destination: null, item: 'house', kind: 'build'})];
    expect(delivery(state, country, timber)).toMatchObject({over: 0, queued: -40, room: 40});
    expect(delivery(state, country, {...timber, endsAt: NOW + 1800000})).toMatchObject({over: 20, queued: 0, room: 0});
  });

  it('counts the work already queued for the pack that takes what the warehouse cannot', () => {
    const state = testState();
    const country = state.tribes[0];
    country.storage!.materials = {capacity: 100, used: 100};
    state.viewer!.storage = {capacity: 100, used: 70};
    // The viewer's own gathering brings 20 more to the pack before the new job ends
    state.jobs = [
      job({
        destination: 'personal',
        expected_amount: 20,
        item: 'stone',
        kind: 'gather',
        quantity: 20,
        start_at: '2026-12-10T12:00:00Z',
      }),
    ];
    expect(delivery(state, country, timber)).toMatchObject({lost: 10, over: 20, pack: {queued: 20, room: 10}});
  });
});

describe('where work delivers until the player chooses', () => {
  const timber = {item: 'timber'};

  it('is the country, whose goods are for everyone, while its store has room', () => {
    const state = testState();
    expect(defaultPlace(state, state.tribes[0], timber)).toBe('tribe');
    // One free space is room
    state.tribes[0].storage!.materials = {capacity: 100, used: 99};
    expect(defaultPlace(state, state.tribes[0], timber)).toBe('tribe');
  });

  it('is the player’s own pack when the country’s store is full and the pack is not', () => {
    const state = testState();
    const country = state.tribes[0];
    country.storage!.materials = {capacity: 100, used: 100};
    expect(defaultPlace(state, country, timber)).toBe('personal');
    // Food goes to the silo, which still has room
    expect(defaultPlace(state, country, {...timber, item: 'wheat'})).toBe('tribe');
    // With nowhere to put it, the country stays the choice
    state.viewer!.storage = {capacity: 100, used: 100};
    expect(defaultPlace(state, country, timber)).toBe('tribe');
  });

  it('goes by the room there is now, as each choice shows it, not by the work already queued', () => {
    const state = testState();
    const country = state.tribes[0];
    country.storage!.materials = {capacity: 100, used: 80};
    state.jobs = [job({expected_amount: 20, item: 'timber', kind: 'gather', quantity: 20})];
    expect(defaultPlace(state, country, timber)).toBe('tribe');
  });

  it('keeps crafted goods in a full store that holds the materials they are made from', () => {
    const state = testState();
    const country = state.tribes[0];
    country.storage!.food = {capacity: 100, used: 100};
    // Each loaf takes the place of the wheat it was made from
    expect(defaultPlace(state, country, {item: 'bread', source: 'tribe'})).toBe('tribe');
    // Bread made from the pack's wheat finds no room in the silo, and room where its wheat was
    expect(defaultPlace(state, country, {item: 'bread', source: 'personal'})).toBe('personal');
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

  it('passes on to the pack only the finished goods the store would have no room for', () => {
    const state = testState();
    const country = state.tribes[0];
    const bread = (amount: number, source: 'personal' | 'tribe') =>
      delivery(state, country, {amount, destination: 'tribe', endsAt: LATER, item: 'bread', source});
    country.storage!.food = {capacity: 100, used: 100};
    // Wheat and bread share the silo: each loaf takes the place of the wheat it was made from
    expect(bread(10, 'tribe').over).toBe(0);
    // Bread made from a pack's wheat needs a free space in the silo for every loaf
    expect(bread(10, 'personal').over).toBe(10);
    country.storage!.food = {capacity: 100, used: 95};
    expect(bread(5, 'personal').over).toBe(0);
    expect(bread(6, 'personal').over).toBe(1);
    // A silo filled past its capacity passes loaves on until the wheat they use has made room
    country.storage!.food = {capacity: 100, used: 106};
    expect(bread(10, 'tribe').over).toBe(1);
    // Materials from the warehouse free nothing in the silo
    state.catalog.recipes.bread = {facility: null, inputs: {timber: 1}, seconds: 180};
    country.storage!.food = {capacity: 100, used: 100};
    expect(bread(1, 'tribe').over).toBe(1);
  });

  it('loses the goods a full store passes on only when the pack is full as well', () => {
    const state = testState();
    const country = state.tribes[0];
    const lumber = (source: 'personal' | 'tribe') =>
      delivery(state, country, {amount: 10, destination: 'tribe', endsAt: LATER, item: 'lumber', source});
    state.catalog.recipes.lumber = {facility: null, inputs: {timber: 2}, seconds: 120};
    country.storage!.materials = {capacity: 100, used: 100};
    country.storage!.food = {capacity: 100, used: 100};
    state.viewer!.storage = {capacity: 100, used: 100};
    // Lumber made from the pack's own timber takes the place of that timber in the pack
    expect(lumber('personal')).toMatchObject({lost: 0, over: 10});
    // Made from the silo's goods it frees nothing in the warehouse or in the pack
    state.catalog.recipes.lumber = {facility: null, inputs: {wheat: 2}, seconds: 120};
    expect(lumber('tribe')).toMatchObject({lost: 10, over: 10});
    state.viewer!.storage = {capacity: 100, used: 96};
    expect(lumber('tribe')).toMatchObject({lost: 6, over: 10});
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

describe('what the queue says about goods that may not fit', () => {
  const {catalog} = testState();
  const timber = {expected_amount: 20, item: 'timber', kind: 'gather' as const, quantity: 20};

  it('says nothing about work that is expected to fit, or that delivers nothing', () => {
    expect(overflowNote(catalog, job(timber))).toBeNull();
    expect(overflowNote(catalog, job({destination: null, item: 'house', kind: 'build', storage_warning: false}))).toBe(
      null,
    );
  });

  it('says where the goods go when the warehouse or silo may be full', () => {
    expect(overflowNote(catalog, job({...timber, storage_loss: false, storage_warning: true}))).toBe(
      'The warehouse may be full when this arrives. What does not fit goes to your pack.',
    );
    expect(overflowNote(catalog, job({...timber, item: 'wheat', storage_loss: true, storage_warning: true}))).toBe(
      'The silo and your pack may both be full when this arrives. What fits in neither is lost.',
    );
    // A job queued before the server said whether the pack would have room
    expect(overflowNote(catalog, job({...timber, storage_warning: true}))).toBe(
      'The warehouse may be full when this arrives. What does not fit goes to your pack, or is lost if that is full too.',
    );
  });

  it('warns that a full pack loses what does not fit', () => {
    expect(
      overflowNote(catalog, job({...timber, destination: 'personal', storage_loss: true, storage_warning: true})),
    ).toBe('Your pack may be full when this arrives. What does not fit is lost.');
  });

  it('counts what has gone to the pack or been lost so far', () => {
    expect(overflowNote(catalog, job({...timber, output_lost: 0, output_to_pack: 1200, storage_warning: true}))).toBe(
      '1,200 put in your pack so far: the warehouse was full.',
    );
    expect(overflowNote(catalog, job({...timber, output_lost: 3, output_to_pack: 4}))).toBe(
      '4 put in your pack and 3 lost so far: the warehouse and your pack were full.',
    );
    expect(overflowNote(catalog, job({...timber, item: 'wheat', output_lost: 10}))).toBe(
      '10 lost so far: the silo and your pack were full.',
    );
    expect(overflowNote(catalog, job({...timber, destination: 'personal', output_lost: 10}))).toBe(
      '10 lost so far: your pack was full.',
    );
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
