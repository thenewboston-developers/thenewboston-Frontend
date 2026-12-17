import {TribesContract, TribesContractLine, TribesState} from 'types/tribes';

import {testState} from '../testState';

import {
  canCancel,
  checkDelivery,
  checkPost,
  Draft,
  isManaged,
  least,
  limits,
  orders,
  payment,
  poster,
  progress,
  sortContracts,
  sources,
  total,
  unpaid,
} from './model';

let state: TribesState;

const line = (values: Partial<TribesContractLine> = {}): TribesContractLine => ({
  delivered: 0,
  item: 'timber',
  paid: 0,
  quantity: 500,
  reward: 250,
  ...values,
});

// sam of India asks for timber, for himself, unless a test says otherwise
const contract = (values: Partial<TribesContract> & {id: number}): TribesContract => {
  const lines = values.lines ?? [line()];
  return {
    account: 'personal',
    avatar: null,
    closed_at: null,
    created_at: '2026-12-10T10:00:00Z',
    paid: lines.reduce((sum, entry) => sum + entry.paid, 0),
    refunded: 0,
    reward: lines.reduce((sum, entry) => sum + entry.reward, 0),
    status: 'open',
    suppliers: [],
    title: 'Supply 500 timber',
    tribe_id: 2,
    user_id: 3,
    username: 'sam',
    ...values,
    lines,
  };
};

const draft = (values: Partial<Draft> = {}): Draft => ({item: 'timber', key: 0, quantity: '', reward: '', ...values});

beforeEach(() => {
  state = testState();
});

test('a citizen without shared access can still post and deliver personal jobs', () => {
  const tribe = state.tribes[0];
  state.viewer!.has_asset_access = false;
  const country = contract({account: 'tribe', id: 1, tribe_id: tribe.id});
  const personal = contract({id: 2, user_id: state.viewer!.id});
  expect(canCancel(state, tribe, country)).toBe(false);
  expect(canCancel(state, tribe, personal)).toBe(true);
  expect(sources(state, tribe, personal)).toEqual([]);
  expect(sources(state, tribe, country)).toEqual(['personal']);
  expect(sources(state, tribe, contract({id: 3}))).toEqual(['personal']);
});

test('pays each delivery its share of the reward, rounded down, and the last one the rest', () => {
  expect(payment(line(), 120)).toBe(60);
  expect(payment(line({quantity: 3, reward: 10}), 1)).toBe(3);
  expect(payment(line({delivered: 1, paid: 3, quantity: 3, reward: 10}), 1)).toBe(3);
  expect(payment(line({delivered: 2, paid: 6, quantity: 3, reward: 10}), 1)).toBe(4);
  // A reward smaller than the goods it buys pays nothing for a small delivery
  expect(payment(line({quantity: 10, reward: 4}), 2)).toBe(0);
  expect(least(line({quantity: 10, reward: 4}))).toBe(3);
  expect(least(line({delivered: 3, paid: 1, quantity: 10, reward: 4}))).toBe(2);
  expect(least(line())).toBe(2);
});

test('says what an open job still holds, and nothing for a closed one', () => {
  expect(unpaid(contract({id: 1, lines: [line({delivered: 120, paid: 60})]}))).toBe(190);
  expect(unpaid(contract({id: 1, lines: [line({delivered: 120, paid: 60})], status: 'cancelled'}))).toBe(0);
});

test('names a government or a player with the country they live in now', () => {
  expect(poster(state, contract({account: 'tribe', id: 1}))).toMatchObject({
    country: {name: 'India'},
    kind: 'country',
    name: 'India government',
  });
  expect(poster(state, contract({id: 2}))).toMatchObject({country: {name: 'India'}, kind: 'player', name: 'sam'});
  // sam posted it while he lived in India and has moved to the United States since
  state.tribes[0].members.push(state.tribes[1].members.pop()!);
  expect(poster(state, contract({id: 2})).country?.name).toBe('United States');
});

test('lets a player manage their own jobs and their country’s', () => {
  const tribe = state.tribes[0];
  const own = contract({id: 1, tribe_id: 1, user_id: 1, username: 'maya'});
  const shared = contract({account: 'tribe', id: 2, tribe_id: 1, user_id: 2, username: 'alex'});
  const foreign = contract({account: 'tribe', id: 3});
  expect([own, shared, foreign, contract({id: 4})].map((entry) => isManaged(state, tribe, entry))).toEqual([
    true,
    true,
    false,
    false,
  ]);
  expect(canCancel(state, tribe, shared)).toBe(true);
  expect(canCancel(state, tribe, {...shared, status: 'completed'})).toBe(false);
  // A job of one's own stays one's own without a country
  expect(isManaged(state, undefined, own)).toBe(true);
  expect(isManaged(state, undefined, shared)).toBe(false);
});

test('says where a delivery may come from', () => {
  const tribe = state.tribes[0];
  expect(sources(state, tribe, contract({id: 1}))).toEqual(['personal', 'tribe']);
  expect(sources(state, tribe, contract({id: 2, tribe_id: 1, user_id: 1}))).toEqual([]);
  // A country's citizens work for it from their packs. Its own stores cannot fill its job.
  expect(sources(state, tribe, contract({account: 'tribe', id: 3, tribe_id: 1, user_id: 2}))).toEqual(['personal']);
  expect(sources(state, tribe, contract({account: 'tribe', id: 4}))).toEqual(['personal', 'tribe']);
  expect(sources(state, undefined, contract({id: 5}))).toEqual([]);
});

test('lists open jobs newest first and closed ones by when they closed', () => {
  const open = [contract({id: 1}), contract({id: 3}), contract({id: 2})];
  expect(sortContracts(open).map((entry) => entry.id)).toEqual([3, 2, 1]);
  const closed = [
    contract({closed_at: '2026-12-10T11:00:00Z', id: 5, status: 'completed'}),
    contract({closed_at: '2026-12-10T12:00:00Z', id: 4, status: 'cancelled'}),
  ];
  expect(sortContracts(closed).map((entry) => entry.id)).toEqual([4, 5]);
});

test('checks a delivery the way the server does', () => {
  const tribe = state.tribes[0];
  // maya holds 5 timber and her country 20
  expect(checkDelivery(state, tribe, line(), 'personal', 5)).toBe('');
  expect(checkDelivery(state, tribe, line(), 'personal', 6)).toBe('Your pack holds only 5 timber.');
  expect(checkDelivery(state, tribe, line(), 'tribe', 20)).toBe('');
  expect(checkDelivery(state, tribe, line({item: 'wheat'}), 'tribe', 1)).toBe('There is no wheat in the food store.');
  expect(checkDelivery(state, tribe, line({delivered: 498, paid: 249}), 'personal', 3)).toBe(
    'This job needs only 2 more timber.',
  );
  expect(checkDelivery(state, tribe, line({delivered: 500, paid: 250}), 'personal', 1)).toBe(
    'This job has all the timber it asked for.',
  );
  expect(checkDelivery(state, tribe, line(), 'personal', 1)).toBe(
    '1 timber is too little to be paid for. Deliver at least 2.',
  );
  // Nothing typed yet is not a mistake
  expect(checkDelivery(state, tribe, line(), 'personal', 0)).toBe('');
});

test('turns the filled-in lines of a new job into what the server takes', () => {
  const drafts = [
    draft({quantity: '500', reward: '250'}),
    draft({item: 'wheat', key: 1, quantity: '40'}),
    draft({item: 'bread', key: 2, quantity: '10', reward: '30'}),
  ];
  expect(orders(drafts)).toEqual([
    {item: 'timber', quantity: 500, reward: 250},
    {item: 'bread', quantity: 10, reward: 30},
  ]);
  expect(total(drafts)).toBe(280);
});

test('refuses a job the wallet or the treasury cannot cover, and one past the limit', () => {
  const tribe = state.tribes[0];
  // maya's wallet holds 1,000 TNB and the treasury 200
  expect(checkPost(state, tribe, 'personal', [draft({quantity: '500', reward: '1000'})])).toBe('');
  expect(checkPost(state, tribe, 'personal', [draft({quantity: '500', reward: '1001'})])).toBe(
    'This needs 1 TNB more than your wallet holds.',
  );
  expect(checkPost(state, tribe, 'tribe', [draft({quantity: '500', reward: '250'})])).toBe(
    'This needs 50 TNB more than the treasury holds.',
  );
  expect(limits(state)).toEqual({max_lines: 5, max_open: 20, title_length: 60});
  state.catalog.contracts = {max_lines: 5, max_open: 1, title_length: 60};
  state.contracts = [contract({account: 'tribe', id: 1, tribe_id: 1, user_id: 1})];
  expect(checkPost(state, tribe, 'personal', [draft()])).toBe(
    'You have 1 open job, the most allowed. Take one down to post another.',
  );
});

test('says how far along a job is', () => {
  expect(progress(contract({id: 1}))).toBe('Open contract');
  expect(progress(contract({id: 1, lines: [line({delivered: 120, paid: 60})]}))).toBe('120/500 delivered');
  const mixed = [line({delivered: 500, paid: 250}), line({item: 'wheat'}), line({delivered: 5, item: 'bread'})];
  expect(progress(contract({id: 1, lines: mixed}))).toBe('1 of 3 goods delivered in full');
  expect(progress(contract({id: 1, status: 'completed'}))).toBe('Completed');
  expect(progress(contract({id: 1, status: 'cancelled'}))).toBe('Taken down');
  expect(progress(contract({id: 1, status: 'ended'}))).toBe('Ended with the tournament');
});
