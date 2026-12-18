import {TribesJob} from 'types/tribes';

import {testState} from '../testState';

import {buildBlockerConditions, buildChoices, buildGroup, buildProblem, shelfNote} from './Build';

const NOW = Date.parse('2026-12-10T12:00:00Z');
const NO_SITES = {
  food_store: null,
  furnace: null,
  shipping_depot: null,
  treasury: null,
  warehouse: null,
  workshop: null,
};

// A country with the server's kind of catalog: every building costs 20 timber and 20 stone, and each defense and
// weapon is made of crafted materials of its own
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
  catalog.units = {
    catapult: {damage: 80, range: 2, sea: false, size: 3},
    scorpion: {damage: 12, range: 2, sea: false, size: 2},
    war_galley: {damage: 60, range: 2, sea: true, size: 3},
  };
  catalog.recipes.scorpion = {facility: null, inputs: {lumber: 4}, seconds: 1200};
  catalog.recipes.war_galley = {facility: 'workshop', inputs: {lumber: 30}, seconds: 7200};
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

// The land menu's 19 choices, including the five defenses and weapons that need a finished workshop.
const fullCountry = () => {
  const state = country();
  const {catalog} = state;
  Object.assign(catalog.buildings, {
    coal_mine: {resource: 'coal', size: 2},
    furnace: {resource: null, size: 2},
    hunting_lodge: {resource: 'animal_hide', size: 2},
    iron_mine: {resource: 'iron_ore', size: 2},
    oil_well: {resource: 'oil', size: 2},
    quarry: {resource: 'stone', size: 2},
  });
  Object.keys(catalog.buildings).forEach((item) => {
    catalog.recipes[item] = {facility: null, inputs: {timber: 20, stone: 20}, seconds: 3600};
  });
  catalog.defenses.fortress = 400;
  Object.assign(catalog.units, {
    battering_ram: {damage: 8, range: 1, sea: false, size: 2},
    bombard: {damage: 400, range: 3, sea: false, size: 3},
    fire_thrower: {damage: 120, range: 1, sea: false, size: 2},
    trebuchet: {damage: 200, range: 3, sea: false, size: 3},
  });
  Object.assign(catalog.recipes, {
    battering_ram: {facility: null, inputs: {lumber: 6, iron_ingot: 1}, seconds: 600},
    bombard: {facility: 'workshop', inputs: {iron_ingot: 40, coal: 20, oil: 10}, seconds: 21600},
    fire_thrower: {facility: 'workshop', inputs: {lumber: 10, iron_ingot: 5, oil: 10}, seconds: 5400},
    fortress: {facility: 'workshop', inputs: {stone_block: 40, iron_ingot: 10}, seconds: 28800},
    trebuchet: {facility: 'workshop', inputs: {lumber: 40, iron_ingot: 20, leather: 10}, seconds: 14400},
  });
  state.tribes[0].inventory = {};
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

it('checks the queue once for the entire build menu', () => {
  const state = fullCountry();
  state.jobs = [working];
  const scan = jest.spyOn(state.jobs, 'filter');
  note(state);
  expect(scan).toHaveBeenCalledTimes(1);
  scan.mockRestore();
});

describe('the build menu’s groups', () => {
  it('puts each building with what it gives the country', () => {
    const {catalog} = country();
    expect(buildGroup(catalog, 'house')).toBe('housing');
    expect(buildGroup(catalog, 'farm')).toBe('food');
    expect(buildGroup(catalog, 'sawmill')).toBe('materials');
    // A wagon yard makes nothing itself: it is found beside the buildings it serves
    expect(buildGroup(catalog, 'wagon_yard')).toBe('materials');
    expect(buildGroup(catalog, 'workshop')).toBe('crafting');
    expect(buildGroup(catalog, 'stone_wall')).toBe('defense');
    expect(buildGroup(catalog, 'scorpion')).toBe('weapons');
  });

  it('offers the groups in the order a country comes to need them, housing first and weapons beside the defenses', () => {
    const {catalog} = country();
    expect(buildChoices(catalog, 'land')).toEqual([
      'house',
      'farm',
      'sawmill',
      'workshop',
      'barricade',
      'stone_wall',
      'catapult',
      'scorpion',
    ]);
    // Only what floats is built on the sea
    expect(buildChoices(catalog, 'sea')).toEqual(['war_galley']);
  });

  it('leaves out the warehouse, the food store and the treasury, which every country has one of from kickoff', () => {
    const {catalog} = country();
    catalog.buildings.food_store = {resource: null, size: 3};
    catalog.buildings.treasury = {resource: null, size: 2};
    const choices = buildChoices(catalog, 'land');
    expect(choices).not.toContain('warehouse');
    expect(choices).not.toContain('food_store');
    expect(choices).not.toContain('treasury');
  });
});

describe('what keeps one thing from being built', () => {
  const problem = (state: ReturnType<typeof country>, item: string) =>
    buildProblem({item, now: NOW, source: 'tribe', state});

  it('lets a country build its one workshop, and refuses a second while the first stands or is being built', () => {
    const state = country();
    expect(problem(state, 'workshop')).toBeNull();
    state.tribes[0].sites = {...NO_SITES, workshop: {id: 7, level: 1, plot_id: 1, status: 'constructing', x: 0, y: 0}};
    expect(problem(state, 'workshop')).toEqual({kind: 'only', text: 'Your country has one, and can have only one.'});
  });

  it('builds a heavy weapon on its own tile once the workshop is finished', () => {
    const state = country();
    state.tribes[0].inventory = {lumber: 40};
    expect(problem(state, 'catapult')).toEqual({kind: 'facility', text: 'Needs a finished workshop.'});
    state.tribes[0].sites = {...NO_SITES, workshop: {id: 7, level: 1, plot_id: 1, status: 'constructing', x: 0, y: 0}};
    expect(problem(state, 'catapult')?.kind).toBe('facility');
    // An upgrade does not take the workshop out of use
    state.tribes[0].sites.workshop!.status = 'upgrading';
    expect(problem(state, 'catapult')).toBeNull();
    // A light weapon needs none
    expect(problem(country(), 'scorpion')).toBeNull();
  });
});

describe('what the build menu says once above its cards', () => {
  it('says so when the store has the materials for everything', () => {
    const state = country();
    state.tribes[0].sites = {...NO_SITES, workshop: {id: 7, level: 1, plot_id: 1, status: 'ready', x: 0, y: 0}};
    state.tribes[0].inventory!.lumber = 40;
    expect(note(state)).toEqual({kind: 'ready', text: 'The warehouse has the materials for everything here.'});
  });

  it('reports both missing materials and the workshop needed by the same weapon', () => {
    expect(note(country())).toMatchObject({
      fetch: {good: 'lumber', how: 'craft'},
      kind: 'materials',
      text: 'The catapult needs 20 lumber. The warehouse has 10 lumber. 1 option requires a finished workshop.',
    });
  });

  it('reports material, facility, and research requirements together until the recipe is known', () => {
    const state = country();
    state.catalog.recipes.catapult.research_level = 1;
    state.tribes[0].known_recipes = [];
    expect(note(state)).toMatchObject({
      fetch: {good: 'lumber', how: 'craft'},
      kind: 'materials',
      text: 'The catapult needs 20 lumber. The warehouse has 10 lumber. 1 option requires a finished workshop. 1 option requires research at your school.',
    });
    state.tribes[0].known_recipes = ['catapult'];
    expect(note(state).text).toBe(
      'The catapult needs 20 lumber. The warehouse has 10 lumber. 1 option requires a finished workshop.',
    );
  });

  it('reports a missing workshop even when all materials are available', () => {
    const state = country();
    state.tribes[0].inventory!.lumber = 40;
    expect(note(state)).toEqual({
      kind: 'ready',
      text: 'The warehouse has the materials for everything here. 1 option requires a finished workshop.',
    });
  });

  it('counts all 19 material shortages, including the five options that also need a workshop', () => {
    const state = fullCountry();
    expect(buildChoices(state.catalog, 'land')).toHaveLength(19);
    expect(note(state)).toMatchObject({
      fetch: {good: 'timber', how: 'gather'},
      kind: 'materials',
      text: 'The warehouse lacks materials for all 19 options. 5 options require a finished workshop.',
    });
  });

  it('keeps counting materials for facilities already standing or under construction', () => {
    const state = fullCountry();
    state.tribes[0].sites = {
      ...NO_SITES,
      furnace: {id: 6, level: 1, plot_id: 1, status: 'ready', x: 0, y: 0},
      workshop: {id: 7, level: 1, plot_id: 1, status: 'constructing', x: 3, y: 0},
    };
    expect(note(state).text).toBe(
      'The warehouse lacks materials for all 19 options. 5 options require a finished workshop.',
    );
    state.tribes[0].sites.workshop!.status = 'ready';
    expect(note(state).text).toBe('The warehouse lacks materials for all 19 options.');
  });

  it('counts the same shortages when building from the player’s pack', () => {
    expect(note(fullCountry(), 'personal')).toMatchObject({
      kind: 'materials',
      text: 'Your pack lacks materials for all 19 options. 5 options require a finished workshop.',
    });
  });

  it('says what every building costs and what the store holds of it, with the material to go and gather', () => {
    const state = country();
    state.tribes[0].inventory = {lumber: 40, stone: 40, stone_block: 20, timber: 8};
    expect(note(state)).toEqual({
      fetch: {good: 'timber', how: 'gather'},
      kind: 'materials',
      other: undefined,
      text: 'Every building needs 20 timber and 20 stone. The warehouse has 8 timber. 1 option requires a finished workshop.',
    });
    // With neither material at all
    state.tribes[0].inventory = {lumber: 40, stone_block: 20};
    expect(note(state).text).toBe(
      'Every building needs 20 timber and 20 stone. The warehouse has no timber and no stone. 1 option requires a finished workshop.',
    );
  });

  it('offers the other store when it is short for fewer of the cards', () => {
    const state = country();
    state.tribes[0].inventory = {lumber: 10, stone: 40, stone_block: 20, timber: 8};
    state.viewer!.inventory = {stone: 20, timber: 20};
    expect(note(state).other).toBe('personal');
    // The pack lacks lumber and stone blocks for both defenses and both weapons, including the catapult.
    expect(note(state, 'personal')).toMatchObject({
      fetch: {good: 'lumber', how: 'craft'},
      other: 'tribe',
      text: 'Your pack is short of lumber and stone blocks for 4 of the 8 here. 1 option requires a finished workshop.',
    });
  });

  it('names a single card that is short, and a material that has to be crafted', () => {
    const state = country();
    state.tribes[0].inventory = {lumber: 40, stone: 40, stone_block: 4, timber: 40};
    expect(note(state)).toMatchObject({
      fetch: {good: 'stone_block', how: 'craft'},
      text: 'The stone wall needs 10 stone blocks. The warehouse has 4 stone blocks. 1 option requires a finished workshop.',
    });
  });

  it('puts a full queue or the end of the tournament before the materials, as the server does', () => {
    const state = country();
    state.tribes[0].inventory = {};
    // Ten minutes are left in the viewer's queue, which no building, defense or weapon fits in. The catapult waits
    // for a workshop first.
    state.jobs = [working];
    expect(note(state)).toEqual({kind: 'queue', text: 'Your work queue is too full for 7 of the 8 here.'});
    // Twenty minutes before the end, only the barricade's quarter of an hour and the scorpion's twenty minutes fit
    state.jobs = [];
    state.tournament.ends_at = '2026-12-10T12:20:00Z';
    expect(note(state)).toEqual({
      kind: 'end',
      text: 'The tournament ends before 5 of the 8 here could be finished.',
    });
  });
});

describe('a plot whose ground has no place for a building', () => {
  it('says so before anything else that holds the building back', () => {
    const state = country();
    const ground = {farm: "No wheat in this plot's ground."};
    const check = (item: string, told?: Record<string, string>) =>
      buildProblem({ground: told, item, now: NOW, source: 'tribe', state});
    expect(check('farm', ground)).toEqual({kind: 'ground', text: "No wheat in this plot's ground."});
    // What the plot has a place for is judged as ever
    expect(check('sawmill', ground)).toBeNull();
    expect(check('house', ground)).toBeNull();
    // A menu that is for no plot in particular does not ask
    expect(check('farm')).toBeNull();
    // The ground comes first: nothing the country gathers or queues would change it
    state.tribes[0].inventory = {};
    expect(check('farm', ground)?.kind).toBe('ground');
    expect(check('farm', {})?.kind).toBe('materials');
    expect(check('sawmill', ground)?.kind).toBe('materials');
  });
});

it('does not call hidden material shortages resolved when the queue becomes full', () => {
  const state = testState();
  const now = Date.parse(state.server_time);
  const context = {choices: ['house'], now, source: 'tribe' as const, state};
  expect(buildBlockerConditions(context).insufficient_materials).toBe(true);
  state.catalog.queue_seconds = 1;
  expect(buildBlockerConditions(context)).toMatchObject({queue_full: true});
  expect(buildBlockerConditions(context).insufficient_materials).toBeUndefined();
  state.tribes[0].inventory = {timber: 20, stone: 20};
  expect(buildBlockerConditions(context).insufficient_materials).toBe(false);
});
