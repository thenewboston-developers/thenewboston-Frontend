import {testState} from '../testState';

import {decidingFigure, hasTiebreaks, placedBy, signed, standingsFor} from './standings';

const saved = {
  attacks: [],
  standings: [
    {
      attacks: [],
      blocked: 0,
      defense: 0,
      incoming: 4,
      name: 'Canada',
      outgoing: 9,
      rank: 1,
      raw_incoming: 4,
      score: 5,
      tribe_id: 1,
    },
  ],
};

test('uses current standings even when the table is empty', () => {
  const state = {...testState(), battle: saved};
  expect(standingsFor({...state, standings: []})).toEqual([]);
});

test('falls back to the saved result for older tournaments', () => {
  expect(standingsFor({...testState(), battle: saved})).toEqual(saved.standings);
});

test('shows an empty table before standings exist', () => {
  expect(standingsFor(testState())).toEqual([]);
});

test('says what placed countries that are level on score', () => {
  const row = saved.standings[0];
  const level = [
    {...row, decided_by: 'territory' as const, production: 40, territory: 3},
    {...row, decided_by: 'production' as const, production: 1250, territory: 1},
    {...row, decided_by: 'tied' as const, production: 0, territory: 0},
    {...row, decided_by: null, production: 9, territory: 1},
  ];
  expect(level.map(placedBy)).toEqual([
    'Placed by land held',
    'Placed by goods produced',
    'Level on score, land and goods',
    null,
  ]);
  expect(level.map(decidingFigure)).toEqual(['3 plots held', '1,250 goods produced', null, null]);
  expect(hasTiebreaks(level)).toBe(true);
  // Results settled before land and goods were counted carry neither
  expect(hasTiebreaks(saved.standings)).toBe(false);
  expect(placedBy(row)).toBeNull();
});

test('writes a score with its sign', () => {
  expect([194, 0, -274, 1240].map(signed)).toEqual(['+194', '0', '-274', '+1,240']);
});
