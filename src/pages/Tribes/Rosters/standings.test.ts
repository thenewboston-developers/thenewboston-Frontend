import {TribesState} from 'types/tribes';

import {compareCountries, measuresFor, rankIn, sharesPlace, sortRows} from './standings';

const country = (id: number, name: string, members: number, shelter: number) => ({
  id,
  members: Array.from({length: members}, (_, index) => ({id: id * 100 + index, username: `p${id}${index}`})),
  name,
  shelter,
});
const plot = (id: number, tribeId: number | null, buildings: string[]) => ({buildings, id, tribe_id: tribeId});
const unit = (id: number, tribeId: number, item: string, quantity: number, listingId?: number) => ({
  id,
  item,
  listing_id: listingId,
  quantity,
  tribe_id: tribeId,
});
const stateWith = (battle: TribesState['battle'] = null) =>
  ({
    battle,
    tournament: {status: battle ? 'finished' : 'active'},
    catalog: {
      buildings: {farm: {}, food_store: {}, house: {}, lumber_camp: {}, quarry: {}, treasury: {}, warehouse: {}},
      defenses: {barricade: 5, stone_wall: 20},
      town: ['warehouse', 'food_store', 'treasury'],
      units: {catapult: {damage: 10}, trebuchet: {damage: 25}},
    },
    plots: [
      plot(1, 1, ['warehouse', 'food_store', 'treasury', 'house', 'house', 'farm', 'catapult']),
      plot(2, 1, ['lumber_camp', 'quarry']),
      plot(3, 2, ['warehouse', 'food_store', 'treasury', 'house', 'farm']),
      plot(4, null, []),
    ],
    tribes: [country(1, 'Canada', 2, 3), country(2, 'Brazil', 1, 1)],
    units: [
      unit(1, 1, 'catapult', 3),
      unit(2, 1, 'barricade', 2),
      unit(3, 2, 'trebuchet', 2),
      // Listed for sale, so it fights for nobody
      unit(4, 2, 'trebuchet', 4, 9),
      unit(5, 2, 'stone_wall', 1),
    ],
  }) as unknown as TribesState;

test('sets every country’s public strength and size side by side', () => {
  const rows = compareCountries(stateWith());
  expect(rows.map(({country: _, ...row}) => row)).toEqual([
    {attack: 30, buildings: 3, citizens: 2, defense: 10, land: 2, rank: null, score: null},
    {attack: 50, buildings: 1, citizens: 1, defense: 20, land: 1, rank: null, score: null},
  ]);
  expect(measuresFor(rows).map(({key}) => key)).toEqual(['attack', 'defense', 'land', 'buildings', 'citizens']);
});

test('places countries by any measure, level ones sharing a place', () => {
  const rows = compareCountries(stateWith());
  const [canada, brazil] = rows;
  expect([rankIn(rows, canada, 'attack'), rankIn(rows, brazil, 'attack')]).toEqual([2, 1]);
  expect([rankIn(rows, canada, 'land'), rankIn(rows, brazil, 'land')]).toEqual([1, 2]);
  expect(sortRows(rows, 'buildings').map((row) => row.country.name)).toEqual(['Canada', 'Brazil']);
  expect(sortRows(rows, 'defense').map((row) => row.country.name)).toEqual(['Brazil', 'Canada']);
  const level = rows.map((row) => ({...row, land: 4}));
  expect(level.map((row) => rankIn(level, row, 'land'))).toEqual([1, 1]);
});

test('preserves scores from archived tournaments with only a battle report', () => {
  const battle = {
    attacks: [],
    standings: [
      {score: -12, tribe_id: 1},
      {score: 40, tribe_id: 2},
    ],
  } as unknown as TribesState['battle'];
  const rows = compareCountries(stateWith(battle));
  expect(rows.map((row) => row.score)).toEqual([-12, 40]);
  expect(measuresFor(rows)[0].key).toBe('score');
  expect(sortRows(rows, 'score').map((row) => row.country.name)).toEqual(['Brazil', 'Canada']);
});

test('uses the saved ranks of a tournament that counted all land held', () => {
  const battle = {
    attacks: [],
    standings: [
      {decided_by: 'territory', rank: 1, score: 0, territory: 4, tribe_id: 2},
      {decided_by: 'territory', rank: 2, score: 0, territory: 2, tribe_id: 1},
    ],
  } as unknown as TribesState['battle'];
  const rows = compareCountries(stateWith(battle));
  const [canada, brazil] = rows;
  expect([rankIn(rows, canada, 'score'), rankIn(rows, brazil, 'score')]).toEqual([2, 1]);
  expect([sharesPlace(rows, canada, 'score'), sharesPlace(rows, brazil, 'score')]).toEqual([false, false]);
  expect(sortRows(rows, 'score').map((row) => row.country.name)).toEqual(['Brazil', 'Canada']);
  // Any other measure still shares a place between countries level on it
  const level = rows.map((row) => ({...row, land: 4}));
  expect(level.map((row) => sharesPlace(level, row, 'land'))).toEqual([true, true]);
});
