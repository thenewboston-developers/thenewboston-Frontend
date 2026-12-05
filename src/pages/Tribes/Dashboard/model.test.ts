import {TribesJob, TribesState, TribesUnit} from 'types/tribes';

import {testState} from '../testState';

import {armyVital, briefing, firstSteps, housesVital, isNewcomer, landVital, mealsVital} from './model';

// The test tournament ends six and a half days after this moment, and its two citizens eat six meals a day
const NOW = Date.parse('2026-12-10T12:00:00Z');
const HOUR = 3600000;

const unit = (item: string, values: Partial<TribesUnit> = {}): TribesUnit => ({
  controller_id: 1,
  id: Math.floor(Math.random() * 1000000),
  item,
  plot_id: 1,
  quantity: 1,
  size: 1,
  target_id: null,
  tribe_id: 1,
  valid_target_ids: [],
  x: 0,
  y: 0,
  ...values,
});

// A country with nothing pressing: fed past the battle and its player at work
const settled = () => {
  const state = testState();
  state.tribes[0].food = 100;
  state.jobs = [
    {
      completed: 0,
      destination: 'tribe',
      end_at: '2026-12-10T13:00:00Z',
      id: 1,
      item: 'bread',
      kind: 'craft',
      plot_id: null,
      quantity: 1,
      source: 'tribe',
      start_at: '2026-12-10T12:00:00Z',
      status: 'working',
      tribe_id: 1,
      user_id: 1,
    },
  ];
  return state;
};

// Gives the country its stores as buildings on the capital, each at level 1 of what the catalog says a level holds
const withTown = (state: TribesState) => {
  const site = {level: 1, plot_id: 1, status: 'ready', x: 0, y: 0};
  state.catalog.store_room = {food_store: 500, warehouse: 1000};
  state.tribes[0].sites = {
    food_store: {...site, id: 12},
    furnace: null,
    shipping_depot: {...site, id: 14},
    treasury: {...site, id: 13},
    warehouse: {...site, id: 11},
    workshop: null,
  };
  state.tribes[0].storage = {food: {capacity: 500, used: 8}, materials: {capacity: 1000, used: 20}};
  return state;
};

// A timber gather of the viewer's that ended an hour ago with 10 of the 40 it was due
const gather = (values: Partial<TribesJob> = {}): TribesJob => ({
  completed: 10,
  destination: 'personal',
  end_at: '2026-12-10T11:00:00Z',
  expected_amount: 40,
  id: 2,
  item: 'timber',
  kind: 'gather',
  plot_id: 1,
  quantity: 4,
  source: 'personal',
  start_at: '2026-12-10T10:00:00Z',
  status: 'completed',
  tribe_id: 1,
  user_id: 1,
  ...values,
});

// One that ended early because the viewer's pack was full
const stoppedGather = () => gather({stopped: 'pack_full'});

// One that begins once the work under way is done
const laterGather = (values: Partial<TribesJob> = {}) =>
  gather({end_at: '2026-12-10T14:00:00Z', id: 3, start_at: '2026-12-10T13:00:00Z', status: 'queued', ...values});

const brief = (state: TribesState, now = NOW, canPlay = true) => briefing(state, state.tribes[0], now, canPlay);
const keys = (state: TribesState, now = NOW, canPlay = true) =>
  brief(state, now, canPlay).items.map((item) => item.key);
const line = (state: TribesState, key: string, now = NOW) => brief(state, now).items.find((item) => item.key === key);

describe('houses', () => {
  const houses = (change: (state: TribesState) => void = () => undefined, canPlay = true) => {
    const state = testState();
    change(state);
    return housesVital(state, state.tribes[0], canPlay);
  };

  test('counts the houses left for new citizens, one citizen to a house', () => {
    expect(houses()).toEqual({
      action: {primary: false, section: 'rosters?invite=1', text: 'Invite a player'},
      citizens: 2,
      free: 2,
      houses: 4,
      note: {signal: 'good', text: '2 houses free for new citizens.'},
    });
    const one = houses((state) => {
      state.tribes[0].shelter = 3;
    });
    expect(one.note).toEqual({signal: 'good', text: '1 house free for a new citizen.'});
  });

  test('says how to make room once every house is taken, and opens the build menu on the house', () => {
    const full = houses((state) => {
      state.tribes[0].shelter = 2;
    });
    expect(full.note).toEqual({
      signal: 'warn',
      text: 'Every house is taken. Build another to welcome a new citizen.',
    });
    expect(full.action).toEqual({primary: true, section: 'world?build=housing', text: 'Build a house'});
    const crowded = houses((state) => {
      state.tribes[0].shelter = 1;
    });
    expect(crowded.free).toBe(0);
  });

  test('lets any citizen build a house, and only the leader invite a player to a free one', () => {
    const citizen = (shelter: number) =>
      houses((state) => {
        state.tribes[0].leader_id = 2;
        state.tribes[0].shelter = shelter;
      }).action;
    expect(citizen(2)).toEqual({primary: true, section: 'world?build=housing', text: 'Build a house'});
    expect(citizen(4)).toEqual({primary: false, section: 'rosters', text: 'See citizens'});
  });

  test('only shows the citizens to someone who cannot play', () => {
    const watching = houses((state) => {
      state.tribes[0].shelter = 2;
    }, false);
    expect(watching.action).toEqual({primary: false, section: 'rosters', text: 'See citizens'});
  });
});

describe('meals', () => {
  const meals = (food: number, change: (state: TribesState) => void = () => undefined, now = NOW, canPlay = true) => {
    const state = testState();
    state.tribes[0].food = food;
    change(state);
    return mealsVital(state, state.tribes[0], now, canPlay);
  };

  test('warns when the food store empties within a day', () => {
    const vital = meals(3);
    expect(vital.note).toEqual({
      signal: 'alert',
      text: 'Under a day left at 6 a day. The food store needs bread or smoked fish.',
    });
    expect(vital.fill).toBeCloseTo(0.5 / 6.5);
    expect(vital.mark).toBe(1);
  });

  test('says when the meals run out before the final battle', () => {
    const vital = meals(24);
    expect(vital.note).toEqual({
      signal: 'warn',
      text: 'Lasts 4 days at 6 a day. It needs more before the final battle.',
    });
    expect(vital.fill).toBeCloseTo(4 / 6.5);
    expect(vital.mark).toBe(1);
  });

  test('marks the battle inside the bar once the meals outlast it', () => {
    const vital = meals(42);
    expect(vital.note).toEqual({signal: 'good', text: 'Lasts 7 days at 6 a day, past the final battle.'});
    expect(vital.fill).toBe(1);
    expect(vital.mark).toBeCloseTo(6.5 / 7);
  });

  test('keeps the battle mark readable however large the surplus', () => {
    const vital = meals(5000);
    expect(vital.fill).toBe(1);
    expect(vital.mark).toBeCloseTo(1 / 1.5);
  });

  test('reports a hungry country', () => {
    const vital = meals(0, (state) => {
      state.tribes[0].hungry = true;
    });
    expect(vital.note).toEqual({
      signal: 'alert',
      text: 'No meals in the food store. Gathering is halved, except wheat and fish.',
    });
    expect(vital.fill).toBe(0);
  });

  test('counts only the meals in the food store, not those in packs', () => {
    const vital = meals(0, (state) => {
      state.viewer!.inventory = {bread: 50};
    });
    expect(vital.stock).toBe(0);
    expect(vital.note.signal).toBe('alert');
  });

  test('drops the battle mark once the cutoff has passed', () => {
    const vital = meals(3, undefined, Date.parse('2026-12-17T00:00:01Z'));
    expect(vital.mark).toBeNull();
    expect(vital.note).toEqual({signal: 'plain', text: 'Lasts under a day at 6 a day.'});
  });

  test('opens the form that makes a meal while the food store runs short', () => {
    const craft = {primary: true, section: 'production?craft=bread', text: 'Craft food'};
    expect(meals(0).action).toEqual(craft);
    expect(meals(3).action).toEqual(craft);
    expect(meals(24).action).toEqual(craft);
  });

  test('sends meals that sit in the pack to the food store before making more', () => {
    const vital = meals(3, (state) => {
      withTown(state);
      state.viewer!.inventory = {bread: 50};
    });
    // The food store opens on the map, where the pack is drawn beside it
    expect(vital.action).toEqual({primary: true, section: 'world?plot=1&place=food_store', text: 'Store your meals'});
  });

  test('only shows the food store when it is stocked past the battle, or to someone who cannot play', () => {
    const look = {primary: false, section: 'world?plot=1&place=food_store', text: 'See the food store'};
    expect(meals(42, withTown).action).toEqual(look);
    expect(meals(0, withTown, NOW, false).action).toEqual(look);
  });
});

describe('land', () => {
  test('counts plots and buildings, leaving out the weapons that stand on a plot', () => {
    const state = testState();
    state.plots[0].buildings = ['farm', 'house', 'catapult', 'house', 'stone_wall'];
    expect(landVital(state, state.tribes[0], true)).toEqual({
      action: {primary: false, section: 'world?build=any', text: 'Add a building'},
      buildings: [
        {item: 'house', quantity: 2},
        {item: 'farm', quantity: 1},
      ],
      note: {signal: 'plain', text: '3 buildings on your land.'},
      plots: 1,
      settling: 0,
      standing: 3,
    });
  });

  test('mentions plots that are being settled and land with nothing on it', () => {
    const state = testState();
    state.plots[1].claim = {end_at: '', id: 1, start_at: '', tribe_id: 1, user_id: 1};
    expect(landVital(state, state.tribes[0], true).note.text).toBe(
      'No buildings yet. Place one on the map. 1 plot being settled.',
    );
  });

  test('only opens the map for someone who cannot play', () => {
    const state = testState();
    expect(landVital(state, state.tribes[0], false).action).toEqual({
      primary: false,
      section: 'world',
      text: 'Open the map',
    });
  });
});

describe('army', () => {
  const army = (units: TribesUnit[], change: (state: TribesState) => void = () => undefined, canPlay = true) => {
    const state = testState();
    state.units = units;
    change(state);
    return armyVital(state, state.tribes[0], canPlay);
  };
  const build = {primary: false, section: 'world?build=weapons', text: 'Build a weapon'};
  const look = {primary: false, section: 'military', text: 'Open Military'};

  test('says so when there is nothing to field, and opens the build menu on the weapons', () => {
    expect(army([unit('catapult', {tribe_id: 2})])).toMatchObject({
      action: build,
      defenses: 0,
      lineup: [],
      note: {signal: 'plain', text: 'No weapons or defenses yet.'},
      weapons: 0,
    });
  });

  test('is content once every weapon has a target', () => {
    expect(army([unit('catapult', {target_id: 2}), unit('stone_wall'), unit('stone_wall')])).toMatchObject({
      action: look,
      defenses: 2,
      lineup: [
        {item: 'catapult', quantity: 1},
        {item: 'stone_wall', quantity: 2},
      ],
      note: {signal: 'good', text: 'Every weapon has a target. 2 defenses stand guard.'},
      weapons: 1,
    });
  });

  test('points out weapons without a target', () => {
    expect(army([unit('catapult'), unit('catapult', {target_id: 2}), unit('stone_wall')]).note).toEqual({
      signal: 'warn',
      text: '1 weapon has no target. 1 defense stands guard.',
    });
  });

  test('takes a weapon listed for sale as one that will not fight, not as one to aim', () => {
    const vital = army([unit('catapult', {target_id: 2}), unit('catapult', {listing_id: 5})]);
    expect(vital.note).toEqual({signal: 'plain', text: '1 weapon is for sale and will not fight.'});
    expect(vital).toMatchObject({unaimed: 0, weapons: 2});
  });

  test('notes a country that has only defenses', () => {
    const vital = army([unit('stone_wall')]);
    expect(vital.note).toEqual({signal: 'plain', text: 'No weapons yet. 1 defense stands guard.'});
    expect(vital.action).toEqual(build);
  });

  test('sends the leader to aim: to the weapon itself when it is the only one without a target', () => {
    expect(army([unit('catapult', {id: 31}), unit('catapult', {target_id: 2})]).action).toEqual({
      primary: true,
      section: 'military?weapon=31',
      text: 'Aim it',
    });
    expect(army([unit('catapult'), unit('catapult')]).action).toEqual({
      primary: true,
      section: 'military',
      text: 'Aim them',
    });
  });

  test('only opens Military for a citizen who cannot aim, and for someone who cannot play', () => {
    const citizen = (state: TribesState) => {
      state.tribes[0].leader_id = 2;
    };
    expect(army([unit('catapult')], citizen).action).toEqual(look);
    expect(army([unit('catapult')], undefined, false).action).toEqual(look);
    expect(army([], undefined, false).action).toEqual(look);
  });
});

describe('briefing', () => {
  const applicant = (id: number, username: string, values = {}) => ({
    id,
    kind: 'application' as const,
    payer: 'personal' as const,
    status: 'pending',
    tribe_id: 1,
    user_id: id,
    username,
    ...values,
  });

  test('fills its three lines with next moves while nothing is pressing', () => {
    const calm = brief(settled());
    expect(calm.needs).toBe(0);
    expect(calm.items.map((item) => [item.key, item.signal, item.action.section])).toEqual([
      ['queue', 'plain', 'production'],
      ['buildings', 'plain', 'world'],
      ['country', 'plain', 'rosters'],
    ]);
    expect(calm.items[0].detail).toContain('23 more hours fit.');
    expect(calm.items[1].headline).toBe('Raise your first production building.');
  });

  test('offers what waits in the production buildings as a next move', () => {
    const state = withTown(settled());
    state.tribes[0].output = [
      {capacity: 100, id: 21, item: 'farm', plot_id: 1, resource: 'wheat', store: 'food_store', stored: 0},
      {capacity: 100, id: 22, item: 'quarry', plot_id: 1, resource: 'stone', store: 'warehouse', stored: 0},
    ];
    expect(line(state, 'buildings')).toMatchObject({
      action: {section: 'world', text: 'Manage buildings'},
      detail: 'They make goods while you are away, and stop when they are full.',
      headline: 'Look after your buildings.',
    });

    state.tribes[0].output[0].stored = 30;
    // Goods are collected at the store their buildings feed
    expect(line(state, 'buildings')).toEqual({
      action: {section: 'world?plot=1&place=food_store', text: 'Collect'},
      detail: '30 goods wait in 1 building. It stops when it is full.',
      headline: 'Collect from your buildings.',
      key: 'buildings',
      signal: 'plain',
    });
    state.tribes[0].output[1].stored = 12;
    expect(line(state, 'buildings')!.detail).toBe('42 goods wait in 2 buildings. They stop when they are full.');
    // The store with the most waiting opens
    state.tribes[0].output[1].stored = 60;
    expect(line(state, 'buildings')!.action).toEqual({section: 'world?plot=1&place=warehouse', text: 'Collect'});
  });

  test('offers only next moves to someone who cannot play', () => {
    const state = settled();
    state.tribes[0].hungry = true;
    expect(brief(state, NOW, false).needs).toBe(0);
    expect(keys(state, NOW, false)).toEqual(['buildings', 'country', 'market']);
  });

  test('sends its next moves to the town hall and the marketplace once they stand', () => {
    const state = withTown(settled());
    const site = {level: 1, plot_id: 1, status: 'ready', x: 0, y: 0};
    // A game without them keeps the Countries page and the market's own page
    expect(brief(state, NOW, false).items.map((item) => item.action)).toEqual([
      {section: 'world', text: 'Open the map'},
      {section: 'rosters', text: 'Country and elections'},
      {section: 'market', text: 'Open the marketplace'},
    ]);

    state.plots[0].buildings = ['marketplace', 'town_hall'];
    state.tribes[0].sites = {...state.tribes[0].sites, marketplace: {...site, id: 15}, town_hall: {...site, id: 16}};
    expect(brief(state, NOW, false).items.map((item) => item.action)).toEqual([
      {section: 'world', text: 'Open the map'},
      {section: 'world?plot=1&place=town_hall', text: 'Open the town hall'},
      {section: 'world?plot=1&place=marketplace', text: 'Open the marketplace'},
    ]);
    // The leader invites a player at the town hall, which opens on the card for it
    expect(housesVital(state, state.tribes[0], true).action).toEqual({
      primary: false,
      section: 'world?plot=1&place=town_hall&invite=1',
      text: 'Invite a player',
    });
  });

  test('puts what costs the country now ahead of what can wait', () => {
    const state = withTown(settled());
    state.tribes[0].hungry = true;
    state.tribes[0].storage!.materials = {capacity: 100, used: 100};
    expect(brief(state).needs).toBe(2);
    expect(brief(state).items.slice(0, 2)).toMatchObject([
      {
        action: {section: 'production?craft=bread', text: 'Craft food'},
        headline: 'Your citizens are hungry.',
        signal: 'alert',
      },
      {
        action: {section: 'world?plot=1&place=warehouse', text: 'Open it on the map'},
        headline: 'The warehouse is full.',
        signal: 'warn',
      },
    ]);
    expect(keys(state)[2]).toBe('queue');
  });

  test('tells every citizen when a country store is full and how it gets room', () => {
    const state = withTown(settled());
    state.tribes[0].sites!.food_store!.plot_id = 7;
    state.tribes[0].storage!.food = {capacity: 500, used: 500};
    expect(line(state, 'stores')).toEqual({
      action: {section: 'world?plot=7&place=food_store', text: 'Open it on the map'},
      detail: 'Nothing can be collected or moved into it. Upgrade it on the map, or use or sell goods.',
      headline: 'The food store is full.',
      key: 'stores',
      signal: 'warn',
    });

    state.tribes[0].storage!.materials = {capacity: 1000, used: 1000};
    // Two full stores stand together on the capital
    expect(line(state, 'stores')).toMatchObject({
      action: {section: 'world?plot=1', text: 'Open the map'},
      detail: 'Nothing can be collected or moved into them. Upgrade them on the map, or use or sell goods.',
      headline: 'The warehouse and the food store are full.',
    });

    // A store at its last level cannot grow
    state.tribes[0].sites!.food_store!.level = 5;
    state.tribes[0].sites!.warehouse!.level = 5;
    expect(line(state, 'stores')!.detail).toBe(
      'Nothing can be collected or moved into them. Use or sell goods to make room.',
    );

    state.tribes[0].leader_id = 2;
    expect(keys(state)[0]).toBe('stores');
  });

  test('says a full pack stops gathering, and presses once a gather is on its way', () => {
    const state = settled();
    state.viewer!.storage = {capacity: 100, used: 100};
    expect(brief(state).items[0]).toEqual({
      action: {section: 'inventory', text: 'Open inventory'},
      detail: 'A gather into a full pack ends at once. Move goods to the warehouse or food store, or use them.',
      headline: 'Your pack is full.',
      key: 'pack',
      signal: 'warn',
    });

    state.jobs.push(laterGather());
    expect(line(state, 'pack')!.signal).toBe('alert');

    // Room is made at the country's store that takes the most of what the pack holds
    withTown(state);
    state.viewer!.inventory = {bread: 10, timber: 90};
    expect(line(state, 'pack')!.action).toEqual({section: 'world?plot=1&place=warehouse', text: 'Open the warehouse'});
    state.viewer!.inventory = {bread: 60, timber: 40};
    expect(line(state, 'pack')!.action).toEqual({
      section: 'world?plot=1&place=food_store',
      text: 'Open the food store',
    });
  });

  test('says when a gather stopped early because the pack was full', () => {
    const state = settled();
    state.viewer!.storage = {capacity: 100, used: 100};
    state.jobs.push(stoppedGather());
    expect(brief(state).items[0]).toEqual({
      action: {section: 'inventory', text: 'Open inventory'},
      detail: 'It brought in 10 of 40. Move goods to the warehouse or food store, or use them.',
      headline: 'Your pack is full and your timber gather stopped.',
      key: 'pack',
      signal: 'alert',
    });

    // A stopped gather does not resume, so it is still said once the pack has room
    state.viewer!.storage = {capacity: 100, used: 60};
    expect(line(state, 'pack')).toEqual({
      action: {section: 'production?gather=timber', text: 'Gather again'},
      detail: 'It brought in 10 of 40. Your pack was full then and has room now.',
      headline: 'Your timber gather stopped early.',
      key: 'pack',
      signal: 'warn',
    });
    state.jobs[1].completed = 0;
    expect(line(state, 'pack')!.detail).toBe('It brought in nothing. Your pack was full then and has room now.');
  });

  test('stops mentioning a stopped gather once it is old news', () => {
    const state = settled();
    state.jobs.push(stoppedGather());
    expect(keys(state)).toContain('pack');
    // A gather still waiting in the queue says nothing about the pack having been seen to
    state.jobs.push(laterGather());
    expect(keys(state)).toContain('pack');
    // One that has run since does
    state.jobs[2] = laterGather({start_at: '2026-12-10T11:30:00Z', status: 'working'});
    expect(keys(state)).not.toContain('pack');

    state.jobs.pop();
    expect(keys(state, NOW + 22 * HOUR)).toContain('pack');
    expect(keys(state, NOW + 24 * HOUR)).not.toContain('pack');

    // Another citizen's stopped gather is theirs to hear about
    state.jobs[1].user_id = 2;
    expect(keys(state)).not.toContain('pack');
  });

  test('says when production buildings are full and have stopped', () => {
    const state = withTown(settled());
    state.tribes[0].output = [
      {capacity: 100, id: 21, item: 'lumber_camp', plot_id: 1, resource: 'timber', store: 'warehouse', stored: 100},
      {capacity: 100, id: 22, item: 'farm', plot_id: 1, resource: 'wheat', store: 'food_store', stored: 40},
    ];
    expect(brief(state).items[0]).toEqual({
      action: {section: 'world?plot=1', text: 'Collect'},
      detail: 'It has stopped producing. Collect from it into the warehouse.',
      headline: 'The lumber camp on Capital is full.',
      key: 'output',
      signal: 'alert',
    });

    state.tribes[0].output[1].stored = 100;
    // Several are collected from at the store they feed
    expect(line(state, 'output')).toMatchObject({
      action: {section: 'world?plot=1&place=warehouse', text: 'Collect'},
      detail: 'They have stopped producing. Collect from them into the warehouse and the food store.',
      headline: '2 buildings are full.',
    });

    // Nothing can be collected into a full store, so making room comes first
    state.tribes[0].storage = {food: {capacity: 500, used: 500}, materials: {capacity: 1000, used: 1000}};
    expect(line(state, 'output')).toMatchObject({
      action: {section: 'world?plot=1&place=warehouse', text: 'Open the warehouse'},
      detail: 'They have stopped producing. Make room in the warehouse and the food store to collect from them.',
    });
    expect(keys(state).slice(0, 2)).toEqual(['output', 'stores']);

    // Any citizen can collect, so every citizen is told
    state.tribes[0].leader_id = 2;
    expect(keys(state)[0]).toBe('output');
  });

  test('warns a day before the meals run out, unless the battle comes first', () => {
    const state = settled();
    state.tribes[0].food = 3;
    expect(brief(state).items[0]).toMatchObject({
      action: {section: 'production?craft=bread', text: 'Craft food'},
      headline: 'Meals run out in under a day.',
      signal: 'warn',
    });
    expect(brief(state).items[0].detail).toBe(
      'Citizens eat 6 a day, only from the food store. An empty food store halves gathering.',
    );
    expect(brief(state, Date.parse(state.tournament.ends_at) - HOUR).needs).toBe(0);
  });

  test('points to the meals in the player’s own pack when the country runs short', () => {
    const state = withTown(settled());
    state.tribes[0].hungry = true;
    expect(line(state, 'hungry')!.detail).toBe(
      'The food store has no meals, so gathering runs at half speed, except for wheat and fish.',
    );

    state.viewer!.inventory = {bread: 4};
    expect(line(state, 'hungry')).toMatchObject({
      action: {section: 'world?plot=1&place=food_store', text: 'Store your meals'},
      detail:
        'The food store has no meals, so gathering runs at half speed, except for wheat and fish. The 4 meals in ' +
        'your pack feed no one.',
    });

    state.tribes[0].food = 3;
    state.tribes[0].hungry = false;
    state.viewer!.inventory = {bread: 1};
    expect(line(state, 'meals')).toMatchObject({
      action: {section: 'world?plot=1&place=food_store', text: 'Store your meals'},
      detail: 'Citizens eat 6 a day, only from the food store. The 1 meal in your pack feeds no one.',
    });
  });

  test('shows the leader a player waiting to join ahead of a full store', () => {
    const state = settled();
    state.tribes[0].storage!.materials = {capacity: 100, used: 100};
    state.applications = [
      applicant(9, 'ana'),
      applicant(8, 'ben', {kind: 'invitation', payer: 'tribe'}),
      applicant(7, 'cy', {tribe_id: 2}),
    ];
    expect(keys(state).slice(0, 2)).toEqual(['applicants', 'stores']);
    expect(brief(state).items[0]).toMatchObject({
      action: {section: 'rosters', text: 'Review'},
      detail: '1 request waiting.',
      headline: 'ana wants to join.',
      signal: 'alert',
    });

    state.applications.push(applicant(6, 'bo'), applicant(5, 'di'), applicant(4, 'ed'));
    expect(line(state, 'applicants')).toMatchObject({
      detail: 'ana, bo and 2 more.',
      headline: '4 players want to join.',
    });

    // Nobody can be welcomed without a free house, so the request can wait behind the store
    state.tribes[0].shelter = 2;
    expect(keys(state).slice(0, 2)).toEqual(['stores', 'applicants']);
    expect(line(state, 'applicants')).toMatchObject({
      detail: 'Every house is taken. Build another first.',
      signal: 'warn',
    });

    state.tribes[0].leader_id = 2;
    expect(keys(state)).not.toContain('applicants');
  });

  test('nudges a player whose queue is empty', () => {
    const state = settled();
    state.jobs[0].status = 'completed';
    expect(brief(state).items[0]).toMatchObject({
      action: {section: 'production', text: 'Queue work'},
      headline: 'You have no work queued.',
      signal: 'warn',
    });
    expect(keys(state)).toEqual(['idle', 'buildings', 'country']);
    state.jobs[0] = {...state.jobs[0], status: 'queued', user_id: 2};
    expect(keys(state)[0]).toBe('idle');
    state.jobs[0].user_id = 1;
    expect(brief(state).needs).toBe(0);
  });

  test('sends the leader to the army in the last day, ahead of everything else', () => {
    const state = settled();
    state.tribes[0].hungry = true;
    state.units = [unit('catapult'), unit('catapult'), unit('catapult', {target_id: 2})];
    const lastDay = Date.parse(state.tournament.ends_at) - HOUR;
    expect(brief(state, lastDay).items[0]).toEqual({
      action: {section: 'military', text: 'Ready the army'},
      detail: '2 weapons have no target. A weapon with no target does not fight.',
      headline: 'The final battle is hours away.',
      key: 'battle',
      signal: 'alert',
    });
    // Before the last day the army comes after what is losing goods or hours now
    expect(keys(state)).toEqual(['hungry', 'army', 'queue']);
    expect(line(state, 'army')).toMatchObject({
      action: {section: 'military', text: 'Aim them'},
      detail: 'A weapon only strikes the country it is aimed at.',
      headline: '2 weapons have no target.',
      signal: 'warn',
    });
    state.tribes[0].leader_id = 2;
    expect(keys(state, lastDay)[0]).toBe('hungry');
    expect(keys(state)).not.toContain('army');
  });

  test('names the one weapon that has no target and opens the army on it', () => {
    const state = settled();
    state.units = [unit('catapult', {id: 31}), unit('stone_wall')];
    expect(line(state, 'army')).toMatchObject({
      action: {section: 'military?weapon=31', text: 'Aim it'},
      detail: 'The catapult on Capital does not fight until it is aimed.',
      headline: '1 weapon has no target.',
    });

    // A weapon listed for sale has no target by the leader's choice
    state.units = [unit('catapult', {listing_id: 4}), unit('catapult', {target_id: 2})];
    expect(keys(state)).not.toContain('army');
  });

  test('shows the three most pressing things and counts the rest', () => {
    const state = settled();
    state.jobs[0].status = 'completed';
    state.tribes[0].hungry = true;
    state.tribes[0].storage!.materials = {capacity: 100, used: 100};
    state.applications = [applicant(9, 'ana')];
    state.units = [unit('catapult')];
    expect(brief(state).needs).toBe(5);
    expect(keys(state)).toEqual(['hungry', 'applicants', 'stores']);
  });
});

describe('first steps', () => {
  test('ticks off the work and the message a new citizen has left in the record', () => {
    const state = testState();
    expect(isNewcomer(state)).toBe(true);
    expect(firstSteps(state, false).map((step) => [step.key, step.done, step.action.section])).toEqual([
      ['work', false, 'production'],
      ['hello', false, 'messages'],
      ['guide', false, 'guide'],
    ]);

    const worked = settled();
    worked.jobs[0].status = 'completed';
    expect(isNewcomer(worked)).toBe(false);
    expect(firstSteps(worked, true).map((step) => step.done)).toEqual([true, false, true]);
  });

  test('carry on as next moves once the player is at work, behind anything that needs them', () => {
    const state = settled();
    state.tribes[0].hungry = true;
    const open = firstSteps(state, false).filter((step) => !step.done);
    const {items, needs} = briefing(state, state.tribes[0], NOW, true, open);
    expect(needs).toBe(1);
    expect(items.map((item) => [item.key, item.signal, item.action.section])).toEqual([
      ['hungry', 'alert', 'production?craft=bread'],
      ['hello', 'plain', 'messages'],
      ['guide', 'plain', 'guide'],
    ]);
  });

  test('does not take a read guide or another citizen’s work for the player’s own', () => {
    const state = settled();
    state.jobs[0].user_id = 2;
    expect(isNewcomer(state)).toBe(true);
    expect(firstSteps(state, true).map((step) => step.done)).toEqual([false, false, true]);
  });
});
