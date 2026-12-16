import {TribesPlot} from 'types/tribes';

import {testState} from '../testState';

import {findMatches, MapFilter, resourceShades, SHADES, siteGroup, siteGroups, worldResources} from './filters';

const plot = (id: number, values: Partial<TribesPlot> = {}): TribesPlot => ({
  buildings: [],
  id,
  price: 30,
  resources: {},
  terrain: 'land',
  tribe_id: null,
  x: id,
  y: 0,
  ...values,
});

// A row of plots: two of the viewer's country, an unclaimed one beside them, one being claimed below them, one far
// away and one of India's
const world = () => {
  const state = testState();
  state.catalog.buildings.workshop = {resource: null, size: 3};
  state.catalog.buildings.wagon_yard = {resource: null, size: 2};
  state.plots = [
    plot(0, {buildings: ['farm', 'house', 'stone_wall', 'farm'], resources: {wheat: 40}, tribe_id: 1}),
    plot(1, {resources: {timber: 10, wheat: 0}, tribe_id: 1}),
    plot(2, {resources: {wheat: 8}}),
    plot(3, {
      claim: {end_at: '2026-12-10T13:00:00Z', id: 1, start_at: '2026-12-10T11:00:00Z', tribe_id: 1, user_id: 1},
      resources: {wheat: 20},
      x: 0,
      y: 1,
    }),
    plot(8, {resources: {wheat: 3}}),
    plot(9, {buildings: ['catapult'], resources: {wheat: 21}, tribe_id: 2}),
  ];
  return state;
};
const wheat: MapFilter = {item: 'wheat', kind: 'resource'};

it('tells the kinds of building apart, and lists each kind on a plot once', () => {
  const state = world();
  const kinds = ['house', 'farm', 'wagon_yard', 'stone_wall', 'catapult'].map((item) => siteGroup(state.catalog, item));
  expect(kinds).toEqual(['town', 'production', 'production', 'defense', 'weapons']);
  expect(siteGroups(state.catalog, state.plots[0])).toEqual(['town', 'production', 'defense']);
  expect(siteGroups(state.catalog, state.plots[1])).toEqual([]);
});

it('offers the resources the world holds, and none where the server does not say what every plot holds', () => {
  const state = world();
  expect(worldResources(state)).toEqual(['timber', 'wheat']);
  delete state.plots[5].resources;
  expect(worldResources(state)).toEqual([]);
});

it('counts the plots a resource is on by who holds them, and which of the unclaimed ones can be claimed now', () => {
  const state = world();
  const found = findMatches(state, wheat, state.tribes[0]);
  expect([...found.ids]).toEqual([0, 2, 3, 8, 9]);
  // The plot being claimed is next to the country too, but nobody else can claim it meanwhile
  expect(found).toMatchObject({available: 1, others: 1, own: 1, unclaimed: 3});
  // A visitor without a country owns nothing and can claim nothing
  expect(findMatches(state, wheat)).toMatchObject({available: 0, others: 2, own: 0, unclaimed: 3});
  expect(findMatches(state, {group: 'weapons', kind: 'buildings'}, state.tribes[0])).toMatchObject({others: 1, own: 0});
});

it('shades a resource from the least to the most in the world', () => {
  const shades = resourceShades(world().plots, 'wheat');
  expect(shades.get(0)).toBe(SHADES);
  expect(shades.get(8)).toBe(1);
  expect(shades.get(9)).toBe(3);
  expect(shades.has(1)).toBe(false);
});
