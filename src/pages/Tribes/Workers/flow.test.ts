import {TribesOutput, TribesStandingOrder} from 'types/tribes';

import {testState} from '../testState';

import {outputRows, outputStatus, productionFlow} from './flow';
import {standingProgress, standingStatus} from './Standing';

const state = testState();
const catalog = {
  ...state.catalog,
  items: ['timber', 'iron_ore', 'coal', 'iron_ingot'],
  recipes: {
    ...state.catalog.recipes,
    iron_ingot: {facility: 'furnace', inputs: {coal: 1, iron_ore: 2}, seconds: 600},
  },
};

const output = (overrides: Partial<TribesOutput>): TribesOutput => ({
  capacity: 100,
  id: 1,
  item: 'lumber_camp',
  level: 1,
  plot_id: 1,
  rate: 20,
  resource: 'timber',
  store: 'warehouse',
  stored: 10,
  ...overrides,
});

const order = (overrides: Partial<TribesStandingOrder>): TribesStandingOrder => ({
  building: 'furnace',
  building_id: 9,
  held: 4,
  item: 'iron_ingot',
  keep: 20,
  level: 1,
  made: 3,
  missing: {},
  plot_id: 1,
  progress: 150,
  seconds_each: 600,
  state: 'working',
  user_id: 1,
  ...overrides,
});

describe('what stands between a building and the store', () => {
  it('is nothing while wagons collect from it', () => {
    expect(outputStatus(output({hauled: true}))).toBe('wagons');
  });

  it('is a citizen where no wagons reach', () => {
    expect(outputStatus(output({}))).toBe('hand');
  });

  it('is a full building, which has stopped, wagons or not', () => {
    expect(outputStatus(output({hauled: true, rate: 0, stored: 100}))).toBe('full');
  });

  it('is a building that makes nothing without being full', () => {
    expect(outputStatus(output({rate: 0}))).toBe('idle');
    // A server that does not say how much a building makes is not taken to mean it makes nothing
    expect(outputStatus(output({rate: undefined}))).toBe('hand');
  });

  it('lists the buildings that need someone first', () => {
    const tribe = {
      ...state.tribes[0],
      output: [
        output({hauled: true, id: 1}),
        output({id: 2}),
        output({id: 3, rate: 0}),
        output({id: 4, rate: 0, stored: 100}),
      ],
    };
    expect(outputRows(catalog, tribe).map((entry) => entry.id)).toEqual([4, 3, 2, 1]);
    expect(outputRows(catalog, undefined)).toEqual([]);
  });
});

describe('what the country makes and uses in an hour', () => {
  it('adds up its buildings and takes off what its standing work uses', () => {
    const tribe = {
      ...state.tribes[0],
      orders: [order({})],
      output: [
        output({}),
        output({id: 2, rate: 15}),
        output({id: 3, item: 'iron_mine', rate: 8, resource: 'iron_ore'}),
      ],
    };
    expect(productionFlow(catalog, tribe)).toEqual([
      {item: 'timber', made: 35, trouble: null, used: 0},
      {item: 'iron_ore', made: 8, trouble: null, used: 12},
      {item: 'coal', made: 0, trouble: null, used: 6},
      {item: 'iron_ingot', made: 6, trouble: null, used: 0},
    ]);
  });

  it('counts standing work only while it is working', () => {
    const resting = productionFlow(catalog, {...state.tribes[0], orders: [order({state: 'kept'})]});
    expect(resting).toEqual([{item: 'iron_ingot', made: 0, trouble: null, used: 0}]);
  });

  it('says what holds a good back', () => {
    const tribe = {
      ...state.tribes[0],
      orders: [order({missing: {coal: 1, iron_ore: 2}, state: 'waiting'})],
      output: [output({rate: 0, stored: 100}), output({id: 2, rate: 0, stored: 100}), output({id: 3})],
    };
    const flow = productionFlow(catalog, tribe);
    expect(flow.find((row) => row.item === 'timber')!.trouble).toBe('2 buildings are full');
    expect(flow.find((row) => row.item === 'iron_ingot')!.trouble).toBe('Waiting for coal and iron ore');
  });

  it('is empty for a country that makes nothing by itself', () => {
    expect(productionFlow(catalog, state.tribes[0])).toEqual([]);
  });
});

describe('standing work in a few words', () => {
  it('says how far along the one under way is', () => {
    expect(standingProgress(order({}))).toBe(0.25);
    expect(standingStatus(order({}), 'warehouse')).toBe('Making one now · 25% · 10m each');
  });

  it('says when it rests and when it starts again', () => {
    const resting = order({held: 20, state: 'kept'});
    expect(standingProgress(resting)).toBe(0);
    expect(standingStatus(resting, 'warehouse')).toBe('Resting: the warehouse holds 20. It starts again below 20.');
  });

  it('says what it waits for', () => {
    expect(standingStatus(order({missing: {iron_ore: 2}, state: 'waiting'}), 'warehouse')).toBe(
      'Waiting for 2 iron ore in the warehouse.',
    );
    expect(standingStatus(order({state: 'waiting'}), 'warehouse')).toBe('Waiting for materials in the warehouse.');
  });
});
