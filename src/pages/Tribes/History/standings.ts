import {TribesStanding, TribesState} from 'types/tribes';

import {count, plural} from '../common';

export const signed = (score: number) => `${score > 0 ? '+' : ''}${score.toLocaleString()}`;

// Older tournament snapshots keep their final standings under battle.
export const standingsFor = (state: TribesState) => state.standings ?? state.battle?.standings ?? [];

// Countries level on score are placed by the land they hold, then by the goods they have produced.
// Results settled before those were counted carry neither.
export const hasTiebreaks = (standings: TribesStanding[]) => standings.some((row) => row.territory !== undefined);

// What placed a country among those level with it on score, said under its name. Nothing when no other country has
// its score.
export const placedBy = (row: TribesStanding) => {
  if (row.decided_by === 'territory') return 'Placed by land held';
  if (row.decided_by === 'production') return 'Placed by goods produced';
  if (row.decided_by === 'tied') return 'Level on score, land and goods';
  return null;
};

// The figure that placed a country among those level with it on score, for the podium
export const decidingFigure = (row: TribesStanding) => {
  if (row.decided_by === 'territory') return `${plural(row.territory ?? 0, 'plot')} held`;
  if (row.decided_by === 'production') return `${count(row.production ?? 0)} goods produced`;
  return null;
};
