import {TribesRemovalWork, TribesState} from 'types/tribes';

import {testState} from '../testState';

import {goodsList, removalEffects, removalSignature, removalTotals, workFate, workOutcome} from './removal';

let state: TribesState;

const work = (changes: Partial<TribesRemovalWork> = {}): TribesRemovalWork => ({
  id: 5,
  user_id: 2,
  tribe_id: 1,
  kind: 'craft',
  item: 'bread',
  quantity: 10,
  completed: 0,
  plot_id: null,
  start_at: '2026-12-10T12:00:00Z',
  end_at: '2026-12-10T12:30:00Z',
  status: 'working',
  source: 'tribe',
  destination: 'tribe',
  lost: {},
  outcome: 'stopped',
  returned: {},
  returned_tnb: 0,
  ...changes,
});

beforeEach(() => {
  state = testState();
});

test('goods are listed in the catalog order, without the ones there are none of', () => {
  expect(goodsList(state.catalog, {bread: 2, stone: 4, axe: 1, timber: 3, wheat: 0})).toEqual([
    {amount: 3, item: 'timber'},
    {amount: 2, item: 'bread'},
    {amount: 1, item: 'axe'},
    {amount: 4, item: 'stone'},
  ]);
});

test('one citizen fewer changes the free houses, the fee, the meals and the share of the treasury', () => {
  expect(removalEffects(state, state.tribes[0])).toEqual([
    {after: '1', before: '2', label: 'Citizens'},
    {after: '3', before: '2', label: 'Free houses'},
    {after: '20 TNB', before: '40 TNB', label: 'Fee to join'},
    {after: '3', before: '6', label: 'Meals eaten a day'},
    {after: 'All of it', before: '1/2 each', label: 'Share of the treasury at the end'},
  ]);
});

test('a crowded country has no free houses before and one after', () => {
  const country = {...state.tribes[0], shelter: 2};
  expect(removalEffects(state, country)[1]).toEqual({after: '1', before: '0', label: 'Free houses'});
});

test('the signature follows only the unfinished work of that citizen in that country', () => {
  const [country] = state.tribes;
  state.jobs = [
    work({id: 5, completed: 2}),
    work({id: 6, status: 'queued'}),
    work({id: 7, status: 'completed'}),
    work({id: 8, user_id: 1}),
    work({id: 9, tribe_id: 2}),
  ];
  expect(removalSignature(state, country, 2)).toBe('5:working:2,6:queued:0');
  state.jobs[0].completed = 3;
  expect(removalSignature(state, country, 2)).toBe('5:working:3,6:queued:0');
  expect(removalSignature(state, country, 3)).toBe('');
});

test('the totals count the TNB with what returns', () => {
  const totals = removalTotals({
    detail: null,
    lost: {timber: 20, stone: 20},
    member: {id: 2, username: 'alex'},
    ok: true,
    returned: {wheat: 32},
    returned_tnb: 30,
    work: [],
  });
  expect(totals).toEqual({lost: 40, returned: 62});
});

test('a job says whether its materials are lost or return', () => {
  expect(workFate(work({lost: {timber: 20}, returned_tnb: 30}))).toEqual({text: 'Materials lost', tone: 'ember'});
  expect(workFate(work({returned: {bread: 10}, returned_tnb: 30}))).toEqual({
    text: 'Materials and TNB return',
    tone: 'green',
  });
  expect(workFate(work({returned_tnb: 30}))).toEqual({text: 'TNB returns', tone: 'green'});
  expect(workFate(work({returned: {wheat: 32}}))).toEqual({text: 'Materials return', tone: 'green'});
  expect(workFate(work())).toBeNull();
});

test('each kind of unfinished work says what becomes of it', () => {
  expect(workOutcome(state, work({kind: 'settle', item: 'land', outcome: 'claim_dropped', plot_id: 2}))).toBe(
    'The claim is dropped. The plot stays unclaimed.',
  );
  expect(workOutcome(state, work({kind: 'build', item: 'house', outcome: 'site_cleared', plot_id: 1}))).toBe(
    'The unfinished house on Capital is cleared away.',
  );
  expect(workOutcome(state, work({kind: 'build', item: 'stone_wall', outcome: 'site_cleared', plot_id: 99}))).toBe(
    'The unfinished stone wall is cleared away.',
  );
  expect(workOutcome(state, work({kind: 'upgrade', item: 'farm', level: 2, outcome: 'upgrade_stopped'}))).toBe(
    'The upgrade stops. It stays at level 2.',
  );
  expect(workOutcome(state, work({kind: 'upgrade', item: 'farm', outcome: 'upgrade_stopped'}))).toBe(
    'The upgrade stops.',
  );
  expect(workOutcome(state, work({completed: 12, expected_amount: 40, item: 'timber', kind: 'gather'}))).toBe(
    'Gathering stops at 12 of about 40. What is gathered is kept.',
  );
  expect(workOutcome(state, work({item: 'timber', kind: 'gather'}))).toBe(
    'Gathering stops before anything is gathered.',
  );
  expect(workOutcome(state, work({completed: 1}))).toBe('Crafting stops at 1 of 10. What is made is kept.');
  expect(workOutcome(state, work())).toBe('Crafting stops before any of the 10 are made.');
  expect(workOutcome(state, work({item: 'catapult', quantity: 1}))).toBe('The catapult is not finished.');
});
