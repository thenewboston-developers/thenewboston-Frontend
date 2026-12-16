import {TribesBuilding, TribesJob, TribesState, TribesUnit} from 'types/tribes';

import {testState} from '../testState';

import {bulkLimit, canDemolish, canMove, mixesSeaAndLand, ownSites, refundText, workAt} from './model';

let state: TribesState;
const building = (id: number, item: string, values: Partial<TribesBuilding> = {}): TribesBuilding => ({
  capacity: 0,
  id,
  item,
  level: 1,
  rate: 0,
  size: 1,
  status: 'ready',
  x: 0,
  y: 0,
  ...values,
});
const job = (id: number, values: Partial<TribesJob>) =>
  ({
    building_id: null,
    end_at: '2026-09-09T12:00:00Z',
    id,
    item: 'stone_wall',
    kind: 'build',
    status: 'queued',
    user_id: state.viewer!.id,
    ...values,
  }) as TribesJob;
const weapon = (id: number, values: Partial<TribesUnit> = {}) =>
  ({id, item: 'catapult', plot_id: 1, size: 3, tribe_id: 1, x: 0, y: 0, ...values}) as TribesUnit;

beforeEach(() => {
  state = testState();
});

it('offers nothing in bulk where the server takes one order at a time', () => {
  expect(bulkLimit({...state.catalog, bulk_limit: undefined})).toBe(0);
  expect(bulkLimit({...state.catalog, bulk_limit: 100})).toBe(100);
});

it('finds only the viewer’s own unfinished constructions among what is selected', () => {
  state.jobs = [
    job(1, {building_id: 11}),
    job(2, {building_id: 12, user_id: 999}),
    job(3, {building_id: 13, status: 'completed'}),
    job(4, {building_id: 14, kind: 'upgrade'}),
    job(5, {building_id: 15}),
  ];
  const sites = [11, 12, 13, 14].map((id) => building(id, 'stone_wall', {status: 'constructing'}));
  expect(ownSites(state, sites).map((entry) => entry.id)).toEqual([1]);
});

it('keeps houses, the school, the town and anything held in place from being demolished', () => {
  expect(canDemolish(state, building(1, 'stone_wall'))).toBe(true);
  expect(canDemolish(state, building(1, 'house'))).toBe(false);
  expect(canDemolish(state, building(1, 'school'))).toBe(false);
  expect(canDemolish(state, building(1, 'stone_wall', {status: 'constructing'}))).toBe(false);
  expect(canDemolish(state, building(1, 'stone_wall', {targeted: true}))).toBe(false);
  state.units = [weapon(1, {listing_id: 5})];
  expect(canDemolish(state, building(1, 'catapult'))).toBe(false);
});

it('reads a weapon that is not for sale as one that can be demolished and moved', () => {
  state.units = [weapon(1, {listing_id: null as unknown as undefined})];
  expect(canDemolish(state, building(1, 'catapult'))).toBe(true);
  expect(canMove(state.units[0])).toBe(true);
  expect(canMove(weapon(2, {listing_id: 5}))).toBe(false);
  expect(canMove(weapon(2, {targeted: true}))).toBe(false);
});

it('lists the work at a place that makes things, the soonest done first', () => {
  state.jobs = [
    job(1, {end_at: '2026-09-09T14:00:00Z', facility_id: 7, kind: 'craft'}),
    job(2, {end_at: '2026-09-09T13:00:00Z', facility_id: 7, kind: 'craft', status: 'working'}),
    job(3, {facility_id: 7, kind: 'craft', status: 'completed'}),
  ];
  expect(workAt(state, 7).map((entry) => entry.id)).toEqual([2, 1]);
});

it('tells ships and land weapons apart', () => {
  expect(mixesSeaAndLand([{item: 'catapult'}, {item: 'battering_ram'}])).toBe(false);
  expect(mixesSeaAndLand([{item: 'catapult'}, {item: 'war_galley'}])).toBe(true);
});

it('adds up what several constructions give back, by the store it goes to', () => {
  const back = (items: Record<string, number>) => ({refund: {items, tnb: 0}});
  expect(
    refundText(state, [
      job(1, {source: 'tribe', ...back({stone: 10, timber: 15})}),
      job(2, {source: 'tribe', ...back({stone: 10})}),
      job(3, {source: 'personal', ...back({axe: 1})}),
    ]),
  ).toBe('20 stone and 15 timber to the warehouse and 1 axe to your pack');
  expect(refundText(state, [job(1, {source: 'tribe', ...back({})})])).toBe('');
  // A server that does not say what comes back is not guessed for
  expect(refundText(state, [job(1, {source: 'tribe', ...back({stone: 10})}), job(2, {source: 'tribe'})])).toBe('');
});
