import {testState} from '../testState';

import {decidingFigure, placedBy, plotTiebreak, signed, standingsFor} from './standings';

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

test('counts zero new plots and identifies shared ranks even when no claim has finished', () => {
  const row = {...saved.standings[0], new_plots: 0, production: 0};
  expect(plotTiebreak([row])).toBe('new_plots');
  expect(placedBy({...row, decided_by: 'tied'})).toBe('Level on score, new plots and goods');
  expect(decidingFigure({...row, decided_by: 'new_plots', new_plots: 1})).toBe('1 new plot');
});

test('preserves what placed countries in older results', () => {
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
  expect(plotTiebreak(level)).toBe('territory');
  // Results settled before land and goods were counted carry neither
  expect(plotTiebreak(saved.standings)).toBeNull();
  expect(placedBy(row)).toBeNull();
});

test('writes a score with its sign', () => {
  expect([194, 0, -274, 1240].map(signed)).toEqual(['+194', '0', '-274', '+1,240']);
});
