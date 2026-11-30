import {TribesState} from 'types/tribes';

import {buildOrder, costOf, facilityGains, facilityReason} from './opening';
import {facilityNeeds, facilityOrder} from './rules';

// The rules of the game as the server sends them, cut down to what the opening looks at
const catalog = {
  buildings: {
    farm: {land: ['plains'], resource: 'wheat'},
    furnace: {land: ['plains', 'forest'], resource: null},
    lumber_camp: {land: ['forest'], resource: 'timber'},
    workshop: {land: ['plains', 'forest'], resource: null},
  },
  defenses: {barricade: 30},
  land: {forest: {price: 40, resource: 'timber'}, plains: {price: 30, resource: 'wheat'}},
  recipes: {
    axe: {facility: 'workshop', inputs: {iron_ingot: 2, lumber: 2}, seconds: 1800},
    barricade: {facility: null, inputs: {lumber: 5}, seconds: 900},
    catapult: {facility: 'workshop', inputs: {iron_ingot: 10, lumber: 20}, seconds: 7200},
    farm: {facility: null, inputs: {stone: 10, timber: 15}, seconds: 3600},
    furnace: {facility: null, inputs: {stone: 30, timber: 15}, seconds: 3600},
    infantry: {facility: 'workshop', inputs: {iron_ingot: 2}, seconds: 900},
    iron_ingot: {facility: 'furnace', inputs: {coal: 1, iron_ore: 2}, seconds: 180},
    lumber: {facility: null, inputs: {timber: 2}, seconds: 120},
    lumber_camp: {facility: null, inputs: {stone: 10, timber: 20}, seconds: 3600},
    pickaxe: {facility: 'workshop', inputs: {iron_ingot: 3, lumber: 2}, seconds: 1800},
    trebuchet: {facility: 'workshop', inputs: {iron_ingot: 20, lumber: 40}, seconds: 14400},
    workshop: {facility: null, inputs: {stone: 20, timber: 30}, seconds: 3600},
  },
  units: {catapult: {damage: 80, range: 2}, infantry: {damage: 10, range: 1}, trebuchet: {damage: 200, range: 3}},
} as unknown as TribesState['catalog'];

const makeState = () =>
  ({
    catalog,
    jobs: [],
    plots: [
      {buildings: [], id: 1, price: 0, terrain: 'plains', tribe_id: 1, x: 0, y: 0},
      {buildings: [], id: 2, price: 40, terrain: 'forest', tribe_id: 1, x: 1, y: 0},
    ],
    tribes: [{id: 1, inventory: {}, members: [{id: 7, username: 'maya'}], name: 'Iron Wolves'}],
    units: [],
    viewer: {id: 7, inventory: {}, tribe_id: 1},
  }) as unknown as TribesState;

const stages = (state: TribesState) => buildOrder(state, state.tribes[0]).map((step) => [step.id, step.stage]);

it('puts the furnace before the workshop because the workshop works with what the furnace makes', () => {
  expect(facilityNeeds(catalog, 'workshop')).toEqual(['furnace']);
  expect(facilityNeeds(catalog, 'furnace')).toEqual([]);
  expect(facilityOrder(catalog)).toEqual(['furnace', 'workshop']);
  // Whatever order the rules list them in
  const reversed = {...catalog, buildings: {workshop: catalog.buildings.workshop, furnace: catalog.buildings.furnace}};
  expect(facilityOrder(reversed)).toEqual(['furnace', 'workshop']);
});

it('walks a new tribe through its opening one step at a time', () => {
  const state = makeState();
  expect(stages(state)).toEqual([
    ['furnace', 'now'],
    ['workshop', 'later'],
    ['tools', 'later'],
    ['upgrade', 'later'],
    ['army', 'later'],
  ]);
  const [furnace, workshop, tools, upgrade, army] = buildOrder(state, state.tribes[0]);
  expect(furnace.headline).toBe('Build the furnace first.');
  expect(furnace.why).toBe(
    'It smelts iron ore and coal into iron ingots. Every tool, soldier and siege weapon is made of ingots, so little else can be made without it. It costs 30 stone and 15 timber.',
  );
  expect(furnace.action).toEqual({item: 'furnace', text: 'Build the furnace'});
  expect(workshop.headline).toBe('Next, build the workshop.');
  expect(tools.title).toBe('Axe and pickaxe');
  expect(tools.headline).toBe('Make an axe and a pickaxe for the warehouse.');
  expect(upgrade.why).toBe(
    'A farm or lumber camp adds +10 an hour on its plot for every member. Choose one of your plots on the map to add it.',
  );
  expect(upgrade.action).toEqual({section: 'world', text: 'Open the map'});
  expect(army.action).toEqual({item: 'catapult', text: 'See the recipes'});
});

it('reads each step from what the tribe has, in whatever order it got there', () => {
  const state = makeState();
  // A furnace a teammate is building is on its way, so the workshop is what there is to do
  state.jobs = [
    {end_at: '2026-11-26T13:00:00Z', id: 1, item: 'furnace', kind: 'build', plot_id: 1, status: 'working', tribe_id: 1},
  ] as unknown as TribesState['jobs'];
  expect(stages(state).slice(0, 2)).toEqual([
    ['furnace', 'rising'],
    ['workshop', 'now'],
  ]);
  // A tribe that armed itself from the market before building anything is still sent to its furnace
  state.jobs = [];
  state.units = [{id: 5, item: 'infantry', plot_id: 1, quantity: 3, tribe_id: 1}] as unknown as TribesState['units'];
  state.plots[1].buildings = ['lumber_camp'];
  expect(stages(state)).toEqual([
    ['furnace', 'now'],
    ['workshop', 'later'],
    ['tools', 'later'],
    ['upgrade', 'done'],
    ['army', 'done'],
  ]);
  // A tool counts from the warehouse or from the viewer's own pack; the one still missing is the one asked for
  state.plots[0].buildings = ['furnace', 'workshop'];
  state.viewer!.inventory = {axe: 1};
  const tools = buildOrder(state, state.tribes[0])[2];
  expect([tools.stage, tools.headline, tools.action.item]).toEqual([
    'now',
    'Make a pickaxe for the warehouse.',
    'pickaxe',
  ]);
  state.tribes[0].inventory = {pickaxe: 1};
  expect(stages(state).every(([, stage]) => stage === 'done')).toBe(true);
});

it('has nothing to say to a player without a tribe', () => {
  expect(buildOrder(makeState(), undefined)).toEqual([]);
});

it('describes a facility by what it makes when the rules give it other recipes than the ones it is known for', () => {
  expect(costOf(catalog, 'workshop')).toBe('20 stone and 30 timber');
  expect(facilityGains(catalog, 'furnace')).toEqual([
    'Smelts iron ore and coal into iron ingots.',
    'Every tool, soldier and siege weapon is made of ingots.',
  ]);
  const other = {
    ...catalog,
    recipes: {
      furnace: catalog.recipes.furnace,
      glass: {facility: 'furnace', inputs: {sand: 2}, seconds: 60},
      workshop: catalog.recipes.workshop,
    },
  } as unknown as TribesState['catalog'];
  expect(facilityGains(other, 'furnace')).toEqual(['Lets every member make glass.']);
  expect(facilityReason(other, 'furnace')).toBe('It lets every member make glass.');
  // A facility nothing is made in has no gain to name
  expect(facilityGains(other, 'workshop')).toEqual([]);
  expect(facilityReason(other, 'workshop')).toBe('');
});
