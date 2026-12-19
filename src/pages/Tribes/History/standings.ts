import {TribesStanding, TribesState} from 'types/tribes';

import {count, plural} from '../common';

export const signed = (score: number) => `${score > 0 ? '+' : ''}${score.toLocaleString()}`;

// Older tournament snapshots keep their final standings under battle.
export const standingsFor = (state: TribesState) => state.standings ?? state.battle?.standings ?? [];

export type PlotTiebreak = 'new_plots' | 'territory' | null;

// The saved table identifies its own rules, even when no country needed a tiebreaker.
export const plotTiebreak = (standings: TribesStanding[]): PlotTiebreak => {
  if (standings.some((row) => row.new_plots !== undefined)) return 'new_plots';
  if (standings.some((row) => row.territory !== undefined)) return 'territory';
  return null;
};

export const tiebreakRule = (plots: PlotTiebreak) => {
  if (plots === 'new_plots')
    return 'For equal scores, compare new plots from completed claims, then total goods produced since kickoff. Starting plots don’t count. Countries tied on all three share a rank.';
  if (plots === 'territory')
    return 'Countries level on score are placed by the land they hold, then by the goods they have produced.';
  return 'Countries with equal scores share a rank.';
};

// What placed a country among those level with it on score, said under its name. Nothing when no other country has
// its score.
export const placedBy = (row: TribesStanding) => {
  if (row.decided_by === 'new_plots') return 'Placed by new plots';
  if (row.decided_by === 'territory') return 'Placed by land held';
  if (row.decided_by === 'production') return 'Placed by goods produced';
  if (row.decided_by === 'tied')
    return row.new_plots !== undefined ? 'Level on score, new plots and goods' : 'Level on score, land and goods';
  return null;
};

// The figure that placed a country among those level with it on score, for the podium
export const decidingFigure = (row: TribesStanding) => {
  if (row.decided_by === 'new_plots') return plural(row.new_plots ?? 0, 'new plot');
  if (row.decided_by === 'territory') return `${plural(row.territory ?? 0, 'plot')} held`;
  if (row.decided_by === 'production') return `${count(row.production ?? 0)} goods produced`;
  return null;
};
