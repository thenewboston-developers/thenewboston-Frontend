import {Tribe, TribesState} from 'types/tribes';

import {readyToCollect} from './ready';

const output = (id: number, item: string, resource: string, store: string, stored: number) => ({
  capacity: 100,
  id,
  item,
  plot_id: 1,
  resource,
  store,
  stored,
});
const country = (free: {food: number; materials: number}) =>
  ({
    inventory: {},
    output: [
      output(1, 'lumber_camp', 'timber', 'warehouse', 100),
      output(2, 'lumber_camp', 'timber', 'warehouse', 20),
      output(3, 'quarry', 'stone', 'warehouse', 0),
      output(4, 'farm', 'wheat', 'food_store', 30),
    ],
    reserved: {},
    storage: {food: {capacity: 500, used: 500 - free.food}, materials: {capacity: 1000, used: 1000 - free.materials}},
  }) as unknown as Tribe;
const state = {
  catalog: {items: ['stone', 'timber', 'wheat'], recipes: {}, trade_items: []},
  listings: [],
  viewer: null,
} as unknown as TribesState;

test('adds up what waits by good, with its buildings, the full ones and the store it goes to', () => {
  const ready = readyToCollect(state, country({food: 200, materials: 50}));
  expect(ready.goods).toEqual([
    {building: 'lumber_camp', buildings: 2, full: 1, item: 'timber', quantity: 120, store: 'warehouse'},
    {building: 'farm', buildings: 1, full: 0, item: 'wheat', quantity: 30, store: 'food_store'},
  ]);
  expect(ready.total).toBe(150);
  expect(ready.full).toBe(1);
  expect(ready.stores).toEqual([
    {room: 50, store: 'warehouse', waiting: 120},
    {room: 200, store: 'food_store', waiting: 30},
  ]);
  expect(ready.blocked).toBe(false);
});

test('is blocked only when every store with goods waiting for it is full', () => {
  expect(readyToCollect(state, country({food: 10, materials: 0})).blocked).toBe(false);
  expect(readyToCollect(state, country({food: 0, materials: 0})).blocked).toBe(true);
  expect(readyToCollect(state, undefined)).toEqual({blocked: false, full: 0, goods: [], stores: [], total: 0});
});
