import {TribesPlot} from 'types/tribes';

import {placeName, placeNames, placeOnGrid, plotSpot} from './places';
import {testState} from './testState';

const plot = (id: number, x: number, y: number, values: Partial<TribesPlot> = {}): TribesPlot => ({
  buildings: [],
  country_code: 'US',
  id,
  price: 0,
  resources: {timber: 64, wheat: 192},
  terrain: 'land',
  tribe_id: 1,
  x,
  y,
  ...values,
});

// A country of three rows of land around plot 5, with a sea plot of its own to the east and India beyond it
const settled = () => {
  const state = testState();
  state.plots = [
    plot(1, 4, 4, {resources: {stone: 96, wheat: 160}}),
    plot(2, 5, 4),
    plot(3, 6, 4, {resources: {timber: 200, wheat: 56}}),
    plot(4, 4, 5),
    plot(5, 5, 5),
    plot(6, 6, 5, {resources: {timber: 180, wheat: 76}}),
    plot(7, 5, 6, {resources: {oil: 120, wheat: 136}}),
    plot(8, 7, 5, {country_code: undefined, resources: {fish: 256}, terrain: 'sea'}),
    plot(9, 9, 5, {country_code: 'IN', resources: undefined, tribe_id: 2}),
    plot(10, 9, 9, {country_code: undefined, resources: undefined, tribe_id: null}),
  ];
  return state;
};

describe('the names of a country’s plots', () => {
  it('calls the middle of the home land the capital, and the rest by direction and by what sets their ground apart', () => {
    const state = settled();
    expect(placeNames(state)).toEqual({
      1: 'Northwest stone hills',
      2: 'North plains',
      3: 'Northeast forest',
      4: 'West plains',
      5: 'Capital',
      6: 'East forest',
      7: 'South oil fields',
      8: 'East waters',
    });
  });

  it('numbers plots that would share a name outwards from the capital', () => {
    const state = settled();
    state.plots.push(plot(11, 3, 5), plot(12, 2, 5));
    const names = placeNames(state);
    // The home land now reaches further west, and its middle has moved one plot that way
    expect(names[4]).toBe('Capital');
    expect(names[11]).toBe('West plains');
    expect(names[12]).toBe('West plains 2');
  });

  it('keeps every name when the country claims land beyond its home', () => {
    const state = settled();
    const before = placeNames(state);
    const claimed = {...state, plots: [...state.plots, plot(11, 3, 5, {country_code: undefined})]};
    expect(placeNames(claimed)).toEqual({...before, 11: 'West plains 2'});
  });

  it('leaves other countries’ plots and unclaimed ones with their terrain and coordinates', () => {
    const state = settled();
    expect(placeName(state, state.plots[4])).toBe('Capital');
    expect(placeName(state, state.plots[8])).toBe('Land (10, 6)');
    expect(placeName(state, state.plots[9])).toBe('Land (10, 10)');
    expect(placeOnGrid(state, state.plots[4])).toBe('Capital (6, 6)');
    expect(placeOnGrid(state, state.plots[8])).toBe('Land (10, 6)');
    expect(plotSpot(state.plots[4])).toBe('6, 6');
  });

  it('names nothing for someone who is in no country, and falls back to land when the ground is not told', () => {
    const state = settled();
    state.viewer!.tribe_id = null;
    expect(placeNames(state)).toEqual({});
    const older = settled();
    older.plots = older.plots.map((entry) => ({...entry, resources: undefined}));
    expect(placeNames(older)[6]).toBe('East land');
    expect(placeNames(older)[8]).toBe('East waters');
  });
});
