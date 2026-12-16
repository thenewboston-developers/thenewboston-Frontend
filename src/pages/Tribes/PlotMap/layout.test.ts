import {TribesBuilding, TribesPlotDetail, TribesSupply} from 'types/tribes';

import {testState} from '../testState';

import {
  haulReach,
  namesOf,
  outlookAt,
  reachRect,
  servedFrom,
  standingMarks,
  wagonReach,
  workArea,
  workLost,
  workPlan,
} from './layout';

const state = testState();
const catalog = {
  ...state.catalog,
  buildings: {
    ...state.catalog.buildings,
    lumber_camp: {resource: 'timber', size: 2},
    wagon_yard: {resource: null, size: 2},
  },
  haul_reach: 3,
  land: {forest: {price: 30, resource: 'timber'}, grass: {price: 30, resource: 'wheat'}},
  work_reach: 1,
};

const building = (overrides: Partial<TribesBuilding>): TribesBuilding => ({
  capacity: 100,
  id: 1,
  item: 'lumber_camp',
  level: 1,
  rate: 0,
  size: 2,
  status: 'ready',
  x: 0,
  y: 0,
  ...overrides,
});

// A plot with forest on its western half and grass on the rest
const plot = (buildings: TribesBuilding[] = [], extra: Partial<TribesPlotDetail> = {}): TribesPlotDetail => ({
  buildings,
  plot: state.plots[0],
  tile_size: 16,
  tiles: Array.from({length: 256}, (_, index) => {
    const x = index % 16;
    return {terrain: x < 8 ? 'forest' : 'grass', x, y: Math.floor(index / 16)};
  }),
  work_reach: 1,
  ...extra,
});

const timber = {resource: 'timber', tile_yield: 1.25} as TribesSupply;

describe('the ground a building works', () => {
  it('reaches a tile past its walls: 16 tiles for 2 × 2 and 25 for 3 × 3', () => {
    expect(workArea(2, 1)).toBe(16);
    expect(workArea(3, 1)).toBe(25);
    expect(reachRect({size: 2, x: 3, y: 3}, 1)).toEqual({d: 4, w: 4, x: 2, y: 2});
  });

  it('stops at the edge of the plot', () => {
    expect(reachRect({size: 2, x: 0, y: 14}, 1)).toEqual({d: 3, w: 3, x: 0, y: 13});
    expect(workPlan(catalog, plot(), 'lumber_camp')!.at({x: 0, y: 0})).toHaveLength(9);
  });

  it('counts only tiles of its own ground', () => {
    const plan = workPlan(catalog, plot(), 'lumber_camp')!;
    expect(plan.area).toBe(16);
    expect(plan.resource).toBe('timber');
    expect(plan.at({x: 3, y: 3})).toHaveLength(16);
    // Against the edge of the forest, half of its reach is grass
    expect(plan.at({x: 6, y: 3})).toHaveLength(12);
  });

  it('gets nothing from a tile something else stands on', () => {
    const house = building({id: 2, item: 'house', x: 5, y: 3});
    const plan = workPlan(catalog, plot([house]), 'lumber_camp')!;
    expect(plan.at({x: 3, y: 3})).toHaveLength(14);
  });

  it('leaves another building the tiles it already works, except the ones it would stand on', () => {
    const first = building({
      tiles: [
        [4, 2],
        [4, 3],
        [4, 4],
        [4, 5],
        [5, 2],
        [5, 3],
        [5, 4],
        [5, 5],
        [6, 2],
        [6, 3],
        [6, 4],
        [6, 5],
        [7, 2],
        [7, 3],
        [7, 4],
        [7, 5],
      ],
      x: 5,
      y: 3,
    });
    const plan = workPlan(catalog, plot([first]), 'lumber_camp')!;
    // Two tiles to its west: its reach is columns 2 to 5, and the first camp works columns 4 and 5
    expect(plan.at({x: 3, y: 3}).every((tile) => tile.x < 4 || (tile.x === 4 && tile.y >= 3 && tile.y <= 4))).toBe(
      true,
    );
    expect(plan.at({x: 3, y: 3})).toHaveLength(10);
    expect(workLost(plot([first]), {size: 2, x: 3, y: 3})).toEqual([{building: first, tiles: 2}]);
  });

  it('has no plan where buildings make the same from any spot, or for something that makes nothing', () => {
    expect(workPlan(catalog, plot([], {work_reach: null}), 'lumber_camp')).toBeNull();
    expect(workPlan(catalog, plot(), 'house')).toBeNull();
  });

  it('knows what a tile gives only where the country is told', () => {
    expect(workPlan(catalog, plot(), 'lumber_camp')!.yield).toBeNull();
    expect(workPlan(catalog, plot([], {supplies: [timber]}), 'lumber_camp')!.yield).toBe(1.25);
  });
});

describe('what a spot is worth', () => {
  it('says how much of its reach a building would work and what that makes', () => {
    const outlook = outlookAt({
      catalog,
      detail: plot([], {supplies: [timber]}),
      item: 'lumber_camp',
      spot: {x: 3, y: 3},
    });
    expect(outlook!.text).toBe('Works 16 of 16 tiles here: about 20 timber an hour.');
    expect(outlook!.work).toHaveLength(16);
    expect(outlook!.reach).toEqual([]);
  });

  it('points to a better spot when there is one', () => {
    const outlook = outlookAt({best: 16, catalog, detail: plot(), item: 'lumber_camp', spot: {x: 6, y: 3}});
    expect(outlook!.text).toBe('Works 12 of 16 tiles here. The best free spot works 16.');
  });

  it('says whether the country’s wagons reach the spot', () => {
    const hauling = [{height: 8, width: 8, x: 0, y: 0}];
    const detail = plot([], {hauling});
    expect(wagonReach(detail)).toEqual([{d: 8, w: 8, x: 0, y: 0}]);
    expect(outlookAt({catalog, detail, item: 'lumber_camp', spot: {x: 3, y: 3}})!.text).toBe(
      'Works 16 of 16 tiles here. Wagons collect from this spot.',
    );
    expect(outlookAt({catalog, detail, item: 'lumber_camp', spot: {x: 3, y: 12}})!.text).toBe(
      'Works 16 of 16 tiles here. Out of reach of your wagons.',
    );
  });

  it('warns about the ground it would take from a building beside it', () => {
    const camp = building({
      tiles: [
        [2, 2],
        [3, 2],
      ],
      x: 2,
      y: 3,
    });
    const outlook = outlookAt({catalog, detail: plot([camp]), item: 'house', spot: {x: 2, y: 1}});
    expect(outlook).toEqual({reach: [], text: 'Covers 2 tiles the lumber camp works.', work: []});
    expect(outlookAt({catalog, detail: plot([camp]), item: 'house', spot: {x: 10, y: 10}})).toBeNull();
  });

  it('names what a wagon yard would collect from', () => {
    const camp = building({x: 2, y: 3});
    const farm = building({id: 2, item: 'farm', x: 10, y: 3});
    const far = building({id: 3, x: 2, y: 13});
    const detail = plot([camp, farm, far]);
    expect(servedFrom(catalog, detail, {size: 2, x: 6, y: 3}).map((entry) => entry.id)).toEqual([1, 2]);
    const outlook = outlookAt({catalog, detail, item: 'wagon_yard', spot: {x: 6, y: 3}});
    expect(outlook!.text).toBe('Its wagons would collect from the lumber camp and the farm.');
    expect(outlook!.reach).toEqual([{d: 8, w: 8, x: 3, y: 0}]);
    expect(outlookAt({catalog, detail: plot(), item: 'wagon_yard', spot: {x: 6, y: 3}})!.text).toBe(
      'Its wagons reach 3 tiles from its walls. Nothing here makes goods within that yet.',
    );
  });
});

describe('wagons', () => {
  it('reach a tile further for each level of their yard', () => {
    expect(haulReach(catalog)).toBe(3);
    expect(haulReach(catalog, 3)).toBe(5);
    expect(haulReach({...catalog, haul_reach: undefined}, 2)).toBe(4);
  });

  it('serve every production building with a tile in reach, and nothing else', () => {
    const house = building({id: 2, item: 'house', x: 4, y: 3});
    const camp = building({id: 3, x: 11, y: 3});
    const detail = plot([house, camp]);
    // Three tiles east of the yard's walls end at column 10, one short of the camp
    expect(servedFrom(catalog, detail, {size: 2, x: 6, y: 3})).toEqual([]);
    expect(servedFrom(catalog, detail, {size: 2, x: 6, y: 3}, 2)).toEqual([camp]);
  });
});

describe('a building that stands on the plot', () => {
  it('shows the tiles it works', () => {
    const camp = building({
      tiles: [
        [2, 2],
        [3, 2],
      ],
    });
    expect(standingMarks(catalog, camp)).toEqual({
      reach: [],
      work: [
        {x: 2, y: 2},
        {x: 3, y: 2},
      ],
    });
  });

  it('shows a wagon yard’s reach once it is built', () => {
    const yard = building({item: 'wagon_yard', level: 2, x: 6, y: 6});
    expect(standingMarks(catalog, yard)).toEqual({reach: [{d: 10, w: 10, x: 2, y: 2}], work: []});
    expect(standingMarks(catalog, {...yard, status: 'constructing'}).reach).toEqual([]);
  });
});

describe('naming buildings', () => {
  it('counts the ones that repeat', () => {
    expect(namesOf(['lumber_camp'])).toBe('the lumber camp');
    expect(namesOf(['lumber_camp', 'quarry'])).toBe('the lumber camp and the quarry');
    expect(namesOf(['lumber_camp', 'farm', 'lumber_camp', 'quarry'])).toBe(
      'the 2 lumber camps, the farm and the quarry',
    );
    expect(namesOf([])).toBe('');
  });
});
