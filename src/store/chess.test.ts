import {ChessMatch} from 'types/chess';

import reducer, {upsertChessMatch} from './chess';

describe('chess state', () => {
  it('does not replace a move result with an older polling response', () => {
    const latest = {id: 7, version: 12, active_side: 'white'} as ChessMatch;
    const stale = {id: 7, version: 11, active_side: 'black'} as ChessMatch;
    const state = reducer(undefined, upsertChessMatch(latest));
    expect(reducer(state, upsertChessMatch(stale)).matchesById[7]).toEqual(latest);
  });

  it('refreshes server clock information at the same board version', () => {
    const initial = {id: 7, version: 12, server_time: '2026-11-23T12:00:00Z'} as ChessMatch;
    const refreshed = {...initial, server_time: '2026-11-23T12:00:02Z'};
    const state = reducer(undefined, upsertChessMatch(initial));
    expect(reducer(state, upsertChessMatch(refreshed)).matchesById[7]).toEqual(refreshed);
  });

  it('keeps matches apart by id', () => {
    const first = {id: 7, version: 3} as ChessMatch;
    const second = {id: 8, version: 1} as ChessMatch;
    const state = reducer(reducer(undefined, upsertChessMatch(first)), upsertChessMatch(second));
    expect(state.matchesById).toEqual({7: first, 8: second});
  });
});
