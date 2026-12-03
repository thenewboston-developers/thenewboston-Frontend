import {availableRoom, canCancelListing} from './economy';
import {testState} from './testState';

test('storage uses server occupancy including listings and reserved work, and food has its own store', () => {
  const state = testState();
  state.viewer!.storage.used = 99;
  expect(availableRoom(state, state.tribes[0], 'personal', 'bread')).toBe(1);
  expect(availableRoom(state, state.tribes[0], 'tribe', 'bread')).toBe(92);
  expect(availableRoom(state, state.tribes[0], 'tribe', 'timber')).toBe(80);
});
test('personal cancellation is owner-only and country weapons follow current leadership', () => {
  const state = testState();
  const listing = {
    id: 1,
    kind: 'sell' as const,
    item: 'timber',
    quantity: 2,
    price: 1,
    account: 'personal' as const,
    user_id: 2,
    tribe_id: 1,
  };
  expect(canCancelListing(state, listing)).toBe(false);
  expect(canCancelListing(state, {...listing, account: 'tribe'})).toBe(true);
  state.tribes[0].leader_id = 2;
  expect(canCancelListing(state, {...listing, account: 'tribe', item: 'catapult'})).toBe(false);
  state.viewer!.tribe_id = null;
  expect(canCancelListing(state, {...listing, account: 'tribe'})).toBe(false);
  expect(canCancelListing(state, {...listing, user_id: 1})).toBe(true);
});
