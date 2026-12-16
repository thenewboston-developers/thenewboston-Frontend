import {testState} from '../testState';

import {signed, standingsFor} from './standings';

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

test('writes a score with its sign', () => {
  expect([194, 0, -274, 1240].map(signed)).toEqual(['+194', '0', '-274', '+1,240']);
});
