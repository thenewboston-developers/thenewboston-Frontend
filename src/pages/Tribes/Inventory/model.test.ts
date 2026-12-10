import {TribesState} from 'types/tribes';

import {testState} from '../testState';

import {
  buyOrderEscrow,
  closedReason,
  collectOffer,
  costStore,
  costText,
  daysText,
  firstSelection,
  goods,
  goodsName,
  holds,
  itemFacts,
  levelText,
  mealDays,
  moveAmount,
  otherSide,
  ownMove,
  packLevel,
  packLevelText,
  packMeals,
  packOffer,
  pocketCount,
  purpose,
  stackCounts,
  stackKey,
  storeLevel,
  storeSummaries,
  transferData,
  waitingOutput,
} from './model';

const stocked = (): TribesState => {
  const state = testState();
  state.viewer!.inventory = {timber: 5};
  state.viewer!.storage = {capacity: 100, used: 12};
  state.tribes[0].inventory = {bread: 8, timber: 20};
  state.tribes[0].storage = {food: {capacity: 100, used: 8}, materials: {capacity: 100, used: 25}};
  state.listings = [
    {account: 'personal', id: 1, item: 'timber', kind: 'sell', price: 4, quantity: 4, tribe_id: 1, user_id: 1},
    {account: 'tribe', id: 2, item: 'timber', kind: 'sell', price: 4, quantity: 3, tribe_id: 1, user_id: 2},
    {account: 'tribe', id: 3, item: 'timber', kind: 'sell', price: 4, quantity: 9, tribe_id: 2, user_id: 3},
    {account: 'personal', id: 4, item: 'wheat', kind: 'buy', price: 2, quantity: 10, tribe_id: 1, user_id: 1},
    {account: 'tribe', id: 5, item: 'wheat', kind: 'buy', price: 3, quantity: 5, tribe_id: 1, user_id: 2},
  ];
  return state;
};

// A country whose stores are buildings on its capital: the warehouse at level 2 and the food store at level 1. A full
// lumber camp and a quarry feed the warehouse, and an empty farm feeds the food store.
const town = (): TribesState => {
  const state = stocked();
  const site = {level: 1, plot_id: 4, status: 'ready', x: 0, y: 0};
  state.catalog.store_room = {food_store: 500, warehouse: 1000};
  state.tribes[0].output = [
    {capacity: 100, id: 21, item: 'lumber_camp', plot_id: 4, resource: 'timber', store: 'warehouse', stored: 100},
    {capacity: 100, id: 22, item: 'quarry', plot_id: 5, resource: 'stone', store: 'warehouse', stored: 40},
    {capacity: 100, id: 23, item: 'farm', plot_id: 5, resource: 'wheat', store: 'food_store', stored: 0},
  ];
  state.tribes[0].sites = {
    food_store: {...site, id: 12},
    furnace: null,
    shipping_depot: {...site, id: 14},
    treasury: {...site, id: 13},
    warehouse: {...site, id: 11, level: 2},
    workshop: null,
  };
  state.tribes[0].storage = {food: {capacity: 500, used: 8}, materials: {capacity: 2000, used: 25}};
  return state;
};

const fullCatalog = (): TribesState['catalog'] => ({
  ...testState().catalog,
  buildings: {farm: {resource: 'wheat', size: 2}, house: {resource: null, size: 2}},
  defenses: {barricade: 30},
  land: {forest: {price: 30, resource: 'timber'}, plains: {price: 30, resource: 'wheat'}},
  recipes: {
    axe: {facility: 'workshop', inputs: {iron_ingot: 2, lumber: 2}, seconds: 1800},
    barricade: {facility: null, inputs: {lumber: 5}, seconds: 900},
    bread: {facility: null, inputs: {wheat: 4}, seconds: 180},
    catapult: {facility: 'workshop', inputs: {iron_ingot: 10, lumber: 20}, seconds: 7200},
    farm: {facility: null, inputs: {stone: 20, timber: 20}, seconds: 3600},
    house: {facility: null, inputs: {stone: 20, timber: 20}, seconds: 3600},
    lumber: {facility: null, inputs: {timber: 2}, seconds: 120},
    scorpion: {facility: null, inputs: {leather: 2, lumber: 4}, seconds: 1200},
    trebuchet: {facility: 'workshop', inputs: {leather: 10, lumber: 40}, seconds: 14400},
  },
  trade_items: ['timber', 'lumber', 'axe', 'wheat', 'bread'],
  units: {
    catapult: {damage: 80, range: 2, sea: false, size: 3},
    scorpion: {damage: 12, range: 2, sea: false, size: 2},
    trebuchet: {damage: 200, range: 3, sea: false, size: 3},
  },
});

describe('storeSummaries', () => {
  it('splits what fills each place into available, listed and reserved goods', () => {
    const state = stocked();
    expect(storeSummaries(state, state.tribes[0])).toMatchObject({
      pack: {available: 5, capacity: 100, free: 88, listed: 4, place: 'pack', reserved: 3, used: 12},
      food_store: {available: 8, capacity: 100, free: 92, listed: 0, place: 'food_store', reserved: 0, used: 8},
      warehouse: {available: 20, capacity: 100, free: 75, listed: 3, place: 'warehouse', reserved: 2, used: 25},
    });
  });

  it('names the goods in each part, the most of first, and keeps food to the food store', () => {
    const state = stocked();
    state.tribes[0].inventory = {bread: 8, lumber: 30, stone: 0, timber: 20, wheat: 12};
    state.tribes[0].reserved = {timber: 1, wheat: 3};
    const {food_store, pack, warehouse} = storeSummaries(state, state.tribes[0]);
    expect(warehouse!.contents).toEqual({
      available: [
        ['lumber', 30],
        ['timber', 20],
      ],
      listed: [['timber', 3]],
      reserved: [['timber', 1]],
    });
    expect(food_store!.contents).toEqual({
      available: [
        ['wheat', 12],
        ['bread', 8],
      ],
      listed: [],
      reserved: [['wheat', 3]],
    });
    // The server did not list the pack's reservations by item, so they are counted but not named
    expect(pack!.contents).toEqual({available: [['timber', 5]], listed: [['timber', 4]], reserved: []});
    expect(pack!.reserved).toBe(3);
  });

  it('leaves out the country stores for a player without a country', () => {
    const state = stocked();
    expect(storeSummaries(state, undefined)).toMatchObject({food_store: null, warehouse: null});
  });

  it("counts reserved goods from the server's list by item when it sends one", () => {
    const state = stocked();
    state.viewer!.reserved = {timber: 3};
    state.tribes[0].reserved = {timber: 1, wheat: 3};
    expect(storeSummaries(state, state.tribes[0])).toMatchObject({
      pack: {reserved: 3},
      food_store: {reserved: 3},
      warehouse: {reserved: 1},
    });
  });
});

describe('goods', () => {
  it('lists every trade good by kind with what the pack and the country hold', () => {
    const state = stocked();
    expect(goods(state, state.tribes[0])).toEqual([
      {
        country: 20,
        countryListed: 3,
        countryReserved: 0,
        item: 'timber',
        kind: 'resource',
        pack: 5,
        packListed: 4,
        packReserved: 0,
        store: 'warehouse',
      },
      {
        country: 0,
        countryListed: 0,
        countryReserved: 0,
        item: 'wheat',
        kind: 'food',
        pack: 0,
        packListed: 0,
        packReserved: 0,
        store: 'food_store',
      },
      {
        country: 8,
        countryListed: 0,
        countryReserved: 0,
        item: 'bread',
        kind: 'meal',
        pack: 0,
        packListed: 0,
        packReserved: 0,
        store: 'food_store',
      },
    ]);
  });

  it('notes the goods set aside for work and counts them as held', () => {
    const state = stocked();
    state.viewer!.reserved = {timber: 3};
    state.tribes[0].reserved = {wheat: 4};
    const [timber, wheat] = goods(state, state.tribes[0]);
    expect(timber).toMatchObject({countryReserved: 0, pack: 5, packReserved: 3});
    expect(wheat).toMatchObject({country: 0, countryReserved: 4, pack: 0, packReserved: 0});
    expect([holds(wheat), holds(wheat, 'pack'), holds(wheat, 'country')]).toEqual([true, false, true]);
  });

  it('counts listed goods as held and starts the move form on the pack', () => {
    const state = stocked();
    const [timber, wheat, bread] = goods(state, state.tribes[0]);
    expect([holds(timber, 'pack'), holds(wheat), holds(bread, 'pack'), holds(bread, 'country')]).toEqual([
      true,
      false,
      false,
      true,
    ]);
    expect(firstSelection([wheat, bread])).toEqual({from: 'country', item: 'bread'});
    expect(firstSelection([wheat, bread, timber])).toEqual({from: 'pack', item: 'timber'});
    expect(firstSelection([wheat])).toEqual({from: 'pack', item: 'wheat'});
  });
});

describe('stacks', () => {
  test('splits a stack into goods free to move, listed for sale and set aside for work', () => {
    const state = stocked();
    state.viewer!.reserved = {timber: 1};
    state.tribes[0].reserved = {timber: 7};
    const timber = goods(state, state.tribes[0]).find((good) => good.item === 'timber')!;

    expect(stackCounts(timber, 'pack')).toEqual({free: 5, listed: 4, reserved: 1});
    expect(stackCounts(timber, 'country')).toEqual({free: 20, listed: 3, reserved: 7});
  });

  test('names a stack by its side and its good', () => {
    expect(stackKey({item: 'timber', side: 'pack'})).toBe('pack:timber');
    expect(otherSide('pack')).toBe('country');
    expect(otherSide('country')).toBe('pack');
  });

  test('moves a stack only as far as the other side has room', () => {
    const state = stocked();
    const tribe = state.tribes[0];
    const list = goods(state, tribe);
    const bread = list.find((good) => good.item === 'bread')!;
    const timber = list.find((good) => good.item === 'timber')!;

    // The warehouse has 75 spaces free, the pack 88 and the food store 92
    expect(ownMove(state, tribe, timber, 'pack')).toEqual({available: 5, limit: 5, room: 75});
    expect(ownMove(state, tribe, timber, 'country')).toEqual({available: 20, limit: 20, room: 88});
    expect(ownMove(state, tribe, bread, 'pack')).toEqual({available: 0, limit: 0, room: 92});

    state.viewer!.storage = {capacity: 100, used: 97};
    expect(ownMove(state, tribe, timber, 'country')).toEqual({available: 20, limit: 3, room: 3});
    // Without a country there is nowhere to store goods
    expect(ownMove(state, undefined, timber, 'pack')).toEqual({available: 5, limit: 0, room: 0});
  });

  test('says how much of a stack moves', () => {
    expect(moveAmount('timber', 5, 5)).toBe('all 5 timber');
    expect(moveAmount('axe', 1, 1)).toBe('1 axe');
    expect(moveAmount('timber', 3, 20)).toBe('3 of 20 timber');
    expect(moveAmount('iron_ingot', 29, 40)).toBe('29 of 40 iron ingots');
  });

  test('keeps the pack in full rows of pockets', () => {
    expect(pocketCount(0)).toBe(12);
    expect(pocketCount(7)).toBe(12);
    expect(pocketCount(12)).toBe(12);
    expect(pocketCount(13)).toBe(24);
  });

  test('draws a row of pockets more for each level of the pack', () => {
    expect(pocketCount(0, 1)).toBe(12);
    expect(pocketCount(0, 2)).toBe(16);
    expect(pocketCount(3, 5)).toBe(28);
    // A pack with more kinds of goods than its level draws still shows them all
    expect(pocketCount(17, 2)).toBe(24);
    expect(pocketCount(0, 0)).toBe(12);
  });
});

describe('pack levels', () => {
  // A server that lets packs grow: 50 spaces a level, up to level 5, for 10 leather for each level the pack has
  const levelled = (level?: number): TribesState => {
    const state = town();
    state.catalog.max_pack_level = 5;
    state.catalog.pack_level_room = 50;
    state.catalog.pack_upgrade = {leather: 10};
    if (level) state.viewer!.pack_level = level;
    return state;
  };

  it('reads the level of the pack and what the next one costs', () => {
    expect(packLevel(levelled())).toEqual({cost: [['leather', 10]], each: 50, level: 1, max: 5});
    expect(packLevel(levelled(3))).toEqual({cost: [['leather', 30]], each: 50, level: 3, max: 5});
    // Nothing is left to buy at the highest level
    expect(packLevel(levelled(5))).toEqual({cost: [], each: 50, level: 5, max: 5});
  });

  it('knows no level for a spectator or on a server without pack levels', () => {
    const spectator = levelled();
    spectator.viewer = null;

    expect(packLevel(spectator)).toBeNull();
    expect(packLevel(town())).toBeNull();
  });

  it('says the level and what each level adds', () => {
    expect(packLevelText(packLevel(levelled(2))!)).toBe('Level 2 of 5. Each level adds 50 spaces.');
    expect(packLevelText(packLevel(levelled(5))!)).toBe('Level 5 of 5. Your pack is as big as a pack gets.');
  });

  it('names a price and the store that keeps its goods', () => {
    const {catalog} = levelled();

    expect(costText([['leather', 10]])).toBe('10 leather');
    expect(
      costText([
        ['leather', 10],
        ['axe', 1],
      ]),
    ).toBe('10 leather and 1 axe');
    expect(costStore(catalog, [['leather', 10]])).toBe('warehouse');
    expect(costStore(catalog, [['bread', 2]])).toBe('food store');
    expect(
      costStore(catalog, [
        ['leather', 10],
        ['bread', 2],
      ]),
    ).toBe('warehouse and food store');
  });

  it('pays from the pack when it holds the whole price, and otherwise from the country', () => {
    const state = levelled();
    const pack = packLevel(state)!;
    state.viewer!.inventory = {leather: 10};
    state.tribes[0].inventory = {leather: 40};

    expect(packOffer(state, state.tribes[0], pack)).toEqual({blocked: null, source: 'personal'});

    state.viewer!.inventory = {leather: 9};

    expect(packOffer(state, state.tribes[0], pack)).toEqual({blocked: null, source: 'tribe'});
  });

  it('never adds the pack and the country together, and says what each has', () => {
    const state = levelled(2);
    const pack = packLevel(state)!;
    state.viewer!.inventory = {leather: 12};
    state.tribes[0].inventory = {leather: 15, timber: 300};

    expect(packOffer(state, state.tribes[0], pack)).toEqual({
      blocked: 'Your pack has 12 leather and the warehouse has 15 leather.',
      source: null,
    });

    state.viewer!.inventory = {};
    state.tribes[0].inventory = {};

    expect(packOffer(state, state.tribes[0], pack).blocked).toBe(
      'Your pack has 0 leather and the warehouse has 0 leather.',
    );
    // A player without a country has only their pack to pay from
    expect(packOffer(state, undefined, pack)).toEqual({blocked: 'Your pack has 0 leather.', source: null});
  });
});

describe('store levels', () => {
  it('reads the level of a store and what its levels hold', () => {
    const state = town();
    expect(storeLevel(state, state.tribes[0], 'warehouse')).toEqual({
      each: 1000,
      first: 1000,
      level: 2,
      max: 5,
      plotId: 4,
      upgrading: false,
    });
    expect(levelText(storeLevel(state, state.tribes[0], 'food_store')!)).toBe(
      'Level 1 of 5. Each level holds 500 spaces.',
    );
  });

  it('gives the first level of a food store whatever the other levels do not account for', () => {
    const state = town();
    state.tribes[0].sites!.food_store = {...state.tribes[0].sites!.food_store!, level: 3, status: 'upgrading'};
    state.tribes[0].storage!.food = {capacity: 1600, used: 8};
    const level = storeLevel(state, state.tribes[0], 'food_store')!;
    expect(level).toMatchObject({each: 500, first: 600, level: 3, upgrading: true});
    expect(levelText(level)).toBe(
      'Level 3 of 5, being upgraded. The first level holds 600 spaces and each further level 500.',
    );
  });

  it('knows no level for a country that is not the viewer’s own', () => {
    const state = town();
    expect(storeLevel(state, state.tribes[1], 'warehouse')).toBeNull();
    expect(storeLevel(state, undefined, 'warehouse')).toBeNull();
  });
});

describe('collecting from production buildings', () => {
  it('adds up what waits in the buildings that feed a store', () => {
    const state = town();
    expect(waitingOutput(state.tribes[0], 'warehouse')).toEqual({buildings: 2, feeders: 2, full: 1, goods: 140});
    expect(waitingOutput(state.tribes[0], 'food_store')).toEqual({buildings: 0, feeders: 1, full: 0, goods: 0});
    expect(waitingOutput(state.tribes[1], 'warehouse')).toEqual({buildings: 0, feeders: 0, full: 0, goods: 0});
  });

  it('says what waits and how many buildings have stopped', () => {
    const [tribe] = town().tribes;
    expect(collectOffer(tribe, 'warehouse', 1975)).toEqual({
      blocked: null,
      waiting: '140 goods wait in 2 buildings. 1 is full and has stopped.',
    });
    tribe.output![1].stored = 100;
    expect(collectOffer(tribe, 'warehouse', 1975).waiting).toBe(
      '200 goods wait in 2 buildings. 2 are full and have stopped.',
    );
    tribe.output = [{...tribe.output![2], stored: 1}];
    expect(collectOffer(tribe, 'food_store', 492).waiting).toBe('1 good waits in 1 building.');
    tribe.output[0].stored = 100;
    expect(collectOffer(tribe, 'food_store', 492).waiting).toBe(
      '100 goods wait in 1 building. It is full and has stopped.',
    );
  });

  it('says how much fits when the store has room for only part of what waits', () => {
    expect(collectOffer(town().tribes[0], 'warehouse', 50)).toEqual({
      blocked: null,
      waiting: '140 goods wait in 2 buildings. 1 is full and has stopped. The warehouse has room for 50.',
    });
  });

  it('says why nothing can be collected', () => {
    const [tribe] = town().tribes;
    expect(collectOffer(tribe, 'warehouse', 0)).toEqual({
      blocked: 'The warehouse has no room for them.',
      waiting: '140 goods wait in 2 buildings. 1 is full and has stopped.',
    });
    expect(collectOffer(tribe, 'food_store', 492)).toEqual({
      blocked: 'Nothing waits in its one building yet.',
      waiting: '',
    });
    tribe.output = tribe.output!.map((entry) => ({...entry, stored: 0}));
    expect(collectOffer(tribe, 'warehouse', 1975).blocked).toBe('Nothing waits in its 2 buildings yet.');
    tribe.output = [];
    expect(collectOffer(tribe, 'warehouse', 1975).blocked).toBe('No production building feeds the warehouse yet.');
    expect(collectOffer(tribe, 'food_store', 492).blocked).toBe('No farm or dock feeds the food store yet.');
  });
});

describe('transferData', () => {
  it.each([
    ['pack', 'country', undefined, {destination: 'tribe', source: 'personal'}],
    ['country', 'pack', undefined, {destination: 'personal', source: 'tribe'}],
    ['pack', 'abroad', 7, {destination: 'tribe', recipient_tribe_id: 7, source: 'personal'}],
    ['country', 'abroad', 7, {destination: 'tribe', recipient_tribe_id: 7, source: 'tribe'}],
  ] as const)('moves goods from the %s to %s', (from, to, recipient, expected) => {
    expect(transferData({from, item: 'timber', quantity: 3, recipient, to})).toEqual({
      item: 'timber',
      quantity: 3,
      ...expected,
    });
  });
});

describe('closedReason', () => {
  it('says why goods and TNB cannot move', () => {
    const state = stocked();
    const tribe = state.tribes[0];
    const now = Date.parse(state.server_time);
    expect(closedReason(state, tribe, true, now)).toBeNull();
    expect(closedReason({...state, viewer: null}, tribe, false, now)).toBe('Sign in to see your pack and move goods.');
    expect(closedReason({...state, tournament: {...state.tournament, status: 'finished'}}, tribe, false, now)).toMatch(
      /tournament is over/,
    );
    expect(closedReason({...state, tournament: {...state.tournament, status: 'upcoming'}}, tribe, false, now)).toMatch(
      /when the tournament begins/,
    );
    expect(closedReason(state, tribe, false, Date.parse(state.tournament.ends_at))).toMatch(/tournament has ended/);
    expect(closedReason(state, undefined, false, now)).toBe(
      'Join a country to move goods or TNB. Your pack stays with you.',
    );
  });
});

describe('item descriptions', () => {
  it('sums up what each good is for', () => {
    const catalog = fullCatalog();
    expect(purpose(catalog, 'timber')).toBe('Used for lumber and buildings');
    expect(purpose(catalog, 'lumber')).toBe('Used for axes, weapons and defenses');
    expect(purpose(catalog, 'axe')).toBe('Doubles your timber gathering while in your pack');
    expect(purpose(catalog, 'wheat')).toBe('Used for bread');
    expect(purpose(catalog, 'bread')).toBe('Feeds citizens, 3 each a day');
  });

  it('reads where a good comes from and what it goes into from the catalog', () => {
    const catalog = fullCatalog();
    expect(itemFacts(catalog, 'wheat')).toEqual({
      arms: [],
      buildings: {amount: 0, every: false},
      gatheredOn: ['plains'],
      madeFrom: null,
      makes: [{amount: 4, item: 'bread'}],
      producedBy: ['farm'],
    });
    expect(itemFacts(catalog, 'lumber')).toMatchObject({
      arms: ['barricade', 'catapult', 'scorpion', 'trebuchet'],
      madeFrom: {facility: null, inputs: [['timber', 2]]},
      makes: [{amount: 2, item: 'axe'}],
    });
    expect(itemFacts(catalog, 'timber').buildings).toEqual({amount: 20, every: true});
  });

  it('names amounts of goods the way people say them', () => {
    expect(goodsName('timber', 20)).toBe('20 timber');
    expect(goodsName('axe', 1)).toBe('1 axe');
    expect(goodsName('axe', 3)).toBe('3 axes');
    expect(goodsName('smoked_fish')).toBe('smoked fish');
  });
});

describe('food and money', () => {
  it('turns the meals in the food store into days of food', () => {
    const state = stocked();
    const tribe = state.tribes[0];
    expect(daysText(mealDays(state, {...tribe, food: 3})!)).toBe('under a day');
    expect(daysText(mealDays(state, {...tribe, food: 12})!)).toBe('2 days');
    expect(daysText(mealDays(state, {...tribe, food: 15})!)).toBe('about 2 days');
    expect(daysText(mealDays(state, {...tribe, food: 0})!)).toBe('none left');
  });

  it('counts the meals in the pack, which feed no one', () => {
    const state = stocked();
    expect(packMeals(goods(state, state.tribes[0]))).toBe(0);
    state.viewer!.inventory = {bread: 3, timber: 5, wheat: 9};
    expect(packMeals(goods(state, state.tribes[0]))).toBe(3);
  });

  it('adds up the TNB held in open buy orders', () => {
    const state = stocked();
    expect(buyOrderEscrow(state, state.tribes[0])).toEqual({treasury: 15, wallet: 20});
  });
});
