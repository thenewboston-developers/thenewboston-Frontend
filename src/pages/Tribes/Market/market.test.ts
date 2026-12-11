import {TribesListing, TribesState} from 'types/tribes';

import {testState} from '../testState';

import {
  checkOrder,
  describeGoods,
  inCategory,
  isManaged,
  isOwn,
  matches,
  OrderLine,
  party,
  priceGuide,
  sortListings,
  weaponFacts,
} from './market';

let state: TribesState;

// sam's personal timber unless a test says otherwise
const listing = (values: Partial<TribesListing> & {id: number}): TribesListing => ({
  account: 'personal',
  item: 'timber',
  kind: 'sell',
  price: 2,
  quantity: 5,
  tribe_id: 2,
  user_id: 3,
  ...values,
});
const line = (quantity: number, values: Partial<TribesListing> & {id: number}): OrderLine => ({
  listing: listing(values),
  quantity,
});
const ids = (listings: TribesListing[]) => listings.map((entry) => entry.id);

beforeEach(() => {
  state = testState();
});

test('sorts goods into raw, refined, food, tools and weapons', () => {
  const categories = (item: string) =>
    (['raw', 'refined', 'food', 'tools', 'weapons'] as const).filter((category) => inCategory(state, item, category));
  expect(categories('timber')).toEqual(['raw']);
  expect(categories('wheat')).toEqual(['raw', 'food']);
  expect(categories('bread')).toEqual(['refined', 'food']);
  expect(categories('axe')).toEqual(['tools']);
  expect(categories('catapult')).toEqual(['weapons']);
  expect(inCategory(state, 'catapult', 'all')).toBe(true);
});

test('names the opening market, a country, or a player with the country they belong to now', () => {
  expect(party(state, listing({id: 1, tribe_id: null, user_id: null, account: 'tribe'}))).toMatchObject({
    kind: 'market',
    name: 'Opening market',
  });
  expect(party(state, listing({id: 2, account: 'tribe'}))).toMatchObject({
    country: {name: 'India'},
    kind: 'country',
    name: 'India',
  });
  // A personal listing keeps the country its owner had when listing; the seller's current country is what counts
  expect(party(state, listing({id: 3, tribe_id: 1}))).toMatchObject({
    country: {name: 'India'},
    kind: 'player',
    name: 'sam',
  });
  expect(party(state, listing({id: 4, user_id: 99}))).toEqual({country: undefined, kind: 'player', name: 'Player 99'});
});

test('searches goods, players and countries without caring about case', () => {
  const offer = listing({id: 1});
  expect(matches(state, offer, 'TIMB')).toBe(true);
  expect(matches(state, offer, 'sam')).toBe(true);
  expect(matches(state, offer, ' india ')).toBe(true);
  expect(matches(state, offer, '   ')).toBe(true);
  expect(matches(state, offer, 'united')).toBe(false);
  expect(matches(state, listing({id: 2, account: 'tribe'}), 'sam')).toBe(true);
  expect(matches(state, listing({id: 3, user_id: null, tribe_id: null, account: 'tribe'}), 'opening')).toBe(true);
});

test('keeps each item together with the best price first, and sorts by price, stock or age', () => {
  const items = ['timber', 'wheat', 'bread'];
  const listings = [
    listing({id: 1, item: 'bread', price: 4, quantity: 2}),
    listing({id: 2, item: 'timber', price: 3, quantity: 9}),
    listing({id: 3, item: 'timber', price: 1, quantity: 4}),
    listing({id: 4, item: 'wheat', price: 2, quantity: 30}),
  ];
  expect(ids(sortListings(listings, 'item', items))).toEqual([3, 2, 4, 1]);
  expect(ids(sortListings(listings, 'price-low', items))).toEqual([3, 4, 2, 1]);
  expect(ids(sortListings(listings, 'price-high', items))).toEqual([1, 2, 4, 3]);
  expect(ids(sortListings(listings, 'available', items))).toEqual([4, 2, 3, 1]);
  expect(ids(sortListings(listings, 'newest', items))).toEqual([4, 3, 2, 1]);
  // Buy orders put the best paid request first
  const requests = [
    listing({id: 5, kind: 'buy', price: 2}),
    listing({id: 6, kind: 'buy', price: 5}),
    listing({id: 7, kind: 'buy', price: 5}),
  ];
  expect(ids(sortListings(requests, 'item', items))).toEqual([6, 7, 5]);
  expect(listings.map((entry) => entry.id)).toEqual([1, 2, 3, 4]);
});

test('knows which listings are the viewer’s to fill or to manage', () => {
  const tribe = state.tribes[0];
  const own = listing({id: 1, tribe_id: 2, user_id: 1});
  const country = listing({id: 2, account: 'tribe', tribe_id: 1, user_id: 2});
  const citizen = listing({id: 3, tribe_id: 1, user_id: 2});
  const opening = listing({id: 4, account: 'tribe', tribe_id: null, user_id: null});
  const foreign = listing({id: 5, account: 'tribe'});
  expect([own, country, citizen, opening, foreign].map((entry) => isOwn(state, tribe, entry))).toEqual([
    true,
    true,
    false,
    false,
    false,
  ]);
  // Personal listings follow the player from an earlier country; a fellow citizen's personal ones stay theirs
  expect([own, country, citizen, opening, foreign].map((entry) => isManaged(state, tribe, entry))).toEqual([
    true,
    true,
    false,
    false,
    false,
  ]);
  expect(isManaged(state, undefined, country)).toBe(false);
  expect(isManaged(state, undefined, own)).toBe(true);
});

test('describes an order in a short sentence', () => {
  expect(describeGoods([])).toBe('');
  expect(describeGoods([line(2, {id: 1})])).toBe('2 timber');
  expect(describeGoods([line(2, {id: 1}), line(3, {id: 2})])).toBe('5 timber');
  expect(describeGoods([line(1200, {id: 1}), line(3, {id: 2, item: 'wheat'})])).toBe('1,200 timber and 3 wheat');
  expect(
    describeGoods([
      line(1, {id: 1}),
      line(2, {id: 2, item: 'wheat'}),
      line(3, {id: 3, item: 'bread'}),
      line(4, {id: 4, item: 'iron_ore'}),
    ]),
  ).toBe('1 timber, 2 wheat and 2 more goods');
});

test('passes an order the accounts can pay for and store', () => {
  expect(checkOrder(state, state.tribes[0], 'personal', [line(2, {id: 1}), line(3, {id: 2, price: 4})])).toEqual({
    problem: '',
    short: 0,
    total: 16,
  });
});

test('stops an order for more than a listing still has', () => {
  expect(checkOrder(state, state.tribes[0], 'personal', [line(6, {id: 1})]).problem).toBe(
    'A listing in your order now has only 5 timber left. Lower that line to continue.',
  );
  expect(checkOrder(state, state.tribes[0], 'personal', [line(6, {id: 1, kind: 'buy'})]).problem).toBe(
    'A request in your order now wants only 5 timber. Lower that line to continue.',
  );
});

test('stops a sale of goods the seller does not hold, across every line of the same item', () => {
  const tribe = state.tribes[0];
  // The pack holds 5 timber; two requests together ask for 6
  expect(
    checkOrder(state, tribe, 'personal', [line(4, {id: 1, kind: 'buy'}), line(2, {id: 2, kind: 'buy'})]).problem,
  ).toBe('Your pack holds only 5 timber.');
  expect(checkOrder(state, tribe, 'personal', [line(1, {id: 1, item: 'bread', kind: 'buy'})]).problem).toBe(
    'There is no bread in your pack.',
  );
  expect(checkOrder(state, tribe, 'tribe', [line(9, {id: 1, item: 'bread', kind: 'buy', quantity: 9})]).problem).toBe(
    'The food store holds only 8 bread.',
  );
  expect(checkOrder(state, tribe, 'tribe', [line(8, {id: 1, item: 'bread', kind: 'buy', quantity: 9})])).toEqual({
    problem: '',
    short: 0,
    total: 16,
  });
});

test('says how much TNB the paying account lacks', () => {
  expect(checkOrder(state, state.tribes[0], 'personal', [line(5, {id: 1, price: 240})])).toEqual({
    problem: 'This order costs 200 TNB more than your wallet holds.',
    short: 200,
    total: 1200,
  });
  expect(checkOrder(state, state.tribes[0], 'tribe', [line(5, {id: 1, price: 50})]).problem).toBe(
    'This order costs 50 TNB more than the treasury holds.',
  );
});

test('checks the pack, warehouse and food store for room, leaving weapons out', () => {
  const tribe = state.tribes[0];
  state.viewer!.storage = {used: 5, capacity: 100};
  expect(checkOrder(state, tribe, 'personal', [line(96, {id: 1, price: 1, quantity: 96})]).problem).toBe(
    'Your pack has room for 95 more goods; this order brings 96.',
  );
  // Timber goes to the warehouse (80 free) and wheat to the food store (92 free)
  expect(
    checkOrder(state, tribe, 'tribe', [
      line(50, {id: 1, price: 1, quantity: 90}),
      line(31, {id: 2, price: 1, quantity: 90}),
    ]).problem,
  ).toBe('The warehouse has room for 80 more goods; this order brings 81.');
  expect(checkOrder(state, tribe, 'tribe', [line(93, {id: 1, item: 'wheat', price: 1, quantity: 93})]).problem).toBe(
    'The food store has room for 92 more goods; this order brings 93.',
  );
  expect(
    checkOrder(state, tribe, 'tribe', [
      line(80, {id: 1, price: 1, quantity: 80}),
      line(92, {id: 2, item: 'wheat', price: 1, quantity: 92}),
      line(1, {id: 3, item: 'catapult', price: 1, quantity: 1}),
    ]).problem,
  ).toBe('');
  state.viewer!.storage = {used: 100, capacity: 100};
  expect(checkOrder(state, tribe, 'personal', [line(1, {id: 1})]).problem).toBe('Your pack is full.');
  tribe.storage!.materials = {used: 99, capacity: 100};
  expect(checkOrder(state, tribe, 'tribe', [line(2, {id: 1})]).problem).toBe(
    'The warehouse has room for 1 more good; this order brings 2.',
  );
});

test('finds the lowest offer and the best paid request for an item', () => {
  state.listings = [
    listing({id: 1, price: 4}),
    listing({id: 2, price: 3}),
    listing({id: 3, price: 1, quantity: 0}),
    listing({id: 4, kind: 'buy', price: 2}),
    listing({id: 5, kind: 'buy', price: 1}),
    listing({id: 6, item: 'wheat', price: 1}),
  ];
  expect(priceGuide(state, 'timber')).toEqual({offer: 3, request: 2});
  expect(priceGuide(state, 'bread')).toEqual({offer: null, request: null});
});

test('says what a listed weapon does, and where it stands only to its own country', () => {
  const sold = {controller_id: null, item: 'catapult', quantity: 1, size: 3, valid_target_ids: []};
  state.units = [
    {...sold, id: 9, listing_id: 23, plot_id: 1, tribe_id: 1, x: 4, y: 6},
    {...sold, id: 10, listing_id: 24, plot_id: 3, tribe_id: 2, x: 1, y: 1},
  ];
  const [own, other] = [
    listing({account: 'tribe', id: 23, item: 'catapult', tribe_id: 1, unit_id: 9, user_id: 1}),
    listing({account: 'tribe', id: 24, item: 'catapult', unit_id: 10}),
  ];
  expect(weaponFacts(state, state.tribes[0], own)).toBe(
    '80 damage, range 2 plots · 80/80 health · Armed · Capital, tile 5, 7',
  );
  expect(weaponFacts(state, state.tribes[0], other)).toBe('80 damage, range 2 plots · 80/80 health · Armed');
  // India is not told where the United States' catapult stands
  expect(weaponFacts(state, state.tribes[1], own)).toBe('80 damage, range 2 plots · 80/80 health · Armed');
  expect(weaponFacts(state, undefined, own)).toBe('80 damage, range 2 plots · 80/80 health · Armed');
});
