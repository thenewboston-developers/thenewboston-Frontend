import {TribesJob} from 'types/tribes';

import {testState} from '../testState';

import {buildChoices, buildGroup, shelfNote} from './Build';

const NOW = Date.parse('2026-12-10T12:00:00Z');

// A country with the server's kind of catalog: every building costs 20 timber and 20 stone, and each defense is made
// of a crafted material of its own
const country = () => {
  const state = testState();
  const {catalog} = state;
  catalog.items = ['timber', 'stone', 'wheat', 'lumber', 'stone_block', 'bread'];
  catalog.land = {
    forest: {price: 30, resource: 'timber'},
    hills: {price: 30, resource: 'stone'},
    plains: {price: 30, resource: 'wheat'},
  };
  catalog.buildings = {
    farm: {resource: 'wheat', size: 2},
    house: {resource: null, size: 2},
    sawmill: {resource: 'timber', size: 2},
    warehouse: {resource: null, size: 2},
    workshop: {resource: null, size: 2},
  };
  catalog.defenses = {barricade: 30, stone_wall: 100};
  Object.keys(catalog.buildings).forEach((item) => {
    catalog.recipes[item] = {facility: null, inputs: {timber: 20, stone: 20}, seconds: 3600};
  });
  catalog.recipes.barricade = {facility: null, inputs: {lumber: 5}, seconds: 900};
  catalog.recipes.stone_wall = {facility: null, inputs: {stone_block: 10}, seconds: 1800};
  catalog.recipes.lumber = {facility: null, inputs: {timber: 2}, seconds: 60};
  catalog.recipes.stone_block = {facility: null, inputs: {stone: 2}, seconds: 60};
  state.tribes[0].inventory = {lumber: 10, stone: 40, stone_block: 20, timber: 40};
  state.viewer!.inventory = {};
  return state;
};

const note = (state: ReturnType<typeof country>, source: 'personal' | 'tribe' = 'tribe') =>
  shelfNote({choices: buildChoices(state.catalog, 'land'), now: NOW, source, state});

const working: TribesJob = {
  completed: 0,
  destination: 'tribe',
  end_at: '2026-12-11T11:50:00Z',
  id: 9,
  item: 'bread',
  kind: 'craft',
  plot_id: null,
  quantity: 1,
  source: 'tribe',
  start_at: '2026-12-10T12:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
};

describe('the build menu’s groups', () => {
  it('puts each building with what it gives the country', () => {
    const {catalog} = country();
    expect(buildGroup(catalog, 'house')).toBe('housing');
    expect(buildGroup(catalog, 'farm')).toBe('food');
    expect(buildGroup(catalog, 'sawmill')).toBe('materials');
    expect(buildGroup(catalog, 'workshop')).toBe('crafting');
    expect(buildGroup(catalog, 'warehouse')).toBe('storage');
    expect(buildGroup(catalog, 'stone_wall')).toBe('defense');
  });

  it('offers the groups in the order a country comes to need them, housing first', () => {
    const {catalog} = country();
    expect(buildChoices(catalog, 'land')).toEqual([
      'house',
      'farm',
      'sawmill',
      'workshop',
      'warehouse',
      'barricade',
      'stone_wall',
    ]);
    expect(buildChoices(catalog, 'sea')).toEqual([]);
  });
});

describe('what the build menu says once above its cards', () => {
  it('says so when the store has the materials for everything', () => {
    expect(note(country())).toEqual({kind: 'ready', text: 'Country storage has the materials for everything here.'});
  });

  it('says what every building costs and what the store holds of it, with the material to go and gather', () => {
    const state = country();
    state.tribes[0].inventory = {lumber: 10, stone: 40, stone_block: 20, timber: 8};
    expect(note(state)).toEqual({
      fetch: {good: 'timber', how: 'gather'},
      kind: 'materials',
      other: undefined,
      text: 'Every building needs 20 timber and 20 stone. Country storage has 8 timber.',
    });
    // With neither material at all
    state.tribes[0].inventory = {lumber: 10, stone_block: 20};
    expect(note(state).text).toBe(
      'Every building needs 20 timber and 20 stone. Country storage has no timber and no stone.',
    );
  });

  it('offers the other store when it is short for fewer of the cards', () => {
    const state = country();
    state.tribes[0].inventory = {lumber: 10, stone: 40, stone_block: 20, timber: 8};
    state.viewer!.inventory = {stone: 20, timber: 20};
    expect(note(state).other).toBe('personal');
    // The pack is the one that is short: it has no lumber or stone blocks for the defenses
    expect(note(state, 'personal')).toMatchObject({
      fetch: {good: 'lumber', how: 'craft'},
      other: 'tribe',
      text: 'Your pack is short of lumber and stone blocks for 2 of the 7 here.',
    });
  });

  it('names a single card that is short, and a material that has to be crafted', () => {
    const state = country();
    state.tribes[0].inventory = {lumber: 10, stone: 40, stone_block: 4, timber: 40};
    expect(note(state)).toMatchObject({
      fetch: {good: 'stone_block', how: 'craft'},
      text: 'The stone wall needs 10 stone blocks. Country storage has 4 stone blocks.',
    });
  });

  it('puts a full queue or the end of the tournament before the materials, as the server does', () => {
    const state = country();
    state.tribes[0].inventory = {};
    // Ten minutes are left in the viewer's queue, which no building or defense fits in
    state.jobs = [working];
    expect(note(state)).toEqual({kind: 'queue', text: 'Your work queue is too full for everything here.'});
    // Half an hour before the end, only the barricade's quarter of an hour still fits
    state.jobs = [];
    state.tournament.ends_at = '2026-12-10T12:20:00Z';
    expect(note(state)).toEqual({
      kind: 'end',
      text: 'The tournament ends before 6 of the 7 here could be finished.',
    });
  });
});
