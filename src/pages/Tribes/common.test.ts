import {countryStore, goodsPlace, memberAvatar, sentenceStart, storesOf, whole} from './common';
import {testState} from './testState';

const {catalog} = testState();

test('goods are counted in whole units, and what is left of a unit is not shown', () => {
  expect(whole(1702.495)).toBe((1702).toLocaleString());
  expect(whole(0.999)).toBe('0');
  // The noise of the arithmetic never costs a unit
  expect(whole(2.9999999)).toBe('3');
  expect(whole(12)).toBe('12');
  expect(whole(null)).toBe('0');
});

test('the country keeps food in its food store and everything else in its warehouse', () => {
  expect(storesOf(catalog, ['timber', 'stone'])).toBe('warehouse');
  expect(storesOf(catalog, ['wheat', 'bread'])).toBe('food store');
  expect(storesOf(catalog, ['lumber', 'bread'])).toBe('warehouse and food store');
  expect(storesOf(catalog, [])).toBe('warehouse');
});

test('a place for goods is named by the building that keeps them, or the player’s own pack', () => {
  expect(goodsPlace(catalog, 'personal', 'bread')).toBe('your pack');
  expect(goodsPlace(catalog, 'tribe', 'timber')).toBe('the warehouse');
  expect(goodsPlace(catalog, 'tribe', 'fish')).toBe('the food store');
  expect(goodsPlace(catalog, 'tribe', ['stone', 'bread'])).toBe('the warehouse and food store');
  expect(sentenceStart(goodsPlace(catalog, 'tribe', 'timber'))).toBe('The warehouse');
  expect(countryStore(catalog, ['iron_ore', 'coal'])).toEqual({icon: 'warehouse', text: 'Warehouse'});
  expect(countryStore(catalog, ['wheat'])).toEqual({icon: 'food_store', text: 'Food store'});
  expect(countryStore(catalog, ['wheat', 'timber'])).toEqual({icon: 'warehouse', text: 'Warehouse and food store'});
});

test('a player’s picture is found among the citizens, and the viewer’s own even without a country', () => {
  const state = testState();
  state.tribes[0].members[1].avatar = 'https://media.example/alex.png';
  expect(memberAvatar(state, 2)).toBe('https://media.example/alex.png');
  expect(memberAvatar(state, 1)).toBeUndefined();
  state.tribes[0].members = state.tribes[0].members.filter((member) => member.id !== 1);
  state.viewer = {...state.viewer!, avatar: 'https://media.example/maya.png', tribe_id: null};
  expect(memberAvatar(state, 1)).toBe('https://media.example/maya.png');
  expect(memberAvatar(state, 99)).toBeUndefined();
});
