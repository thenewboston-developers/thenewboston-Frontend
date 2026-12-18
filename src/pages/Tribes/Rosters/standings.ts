import {Tribe, TribesState} from 'types/tribes';

import {isTown} from '../common';
import {standingsFor} from '../History/standings';

// What every player can see of every country, side by side. Treasuries and stores are private, so they are not here.
export type Measure = 'attack' | 'buildings' | 'citizens' | 'defense' | 'land' | 'score';
export interface CountryRow {
  attack: number;
  // Buildings standing or being built, not counting houses and the town every country starts with
  buildings: number;
  citizens: number;
  country: Tribe;
  defense: number;
  land: number;
  // The country's place in the tournament's standings, where countries level on score are placed by the land they
  // hold and then by the goods they have produced. Null before kickoff.
  rank: number | null;
  score: number | null;
}

export const MEASURES: {key: Measure; name: string; note: string}[] = [
  {
    key: 'score',
    name: 'Score',
    note: 'Damage dealt minus damage taken, excluding damage to defenses. Countries level on score are placed by land held, then by goods produced.',
  },
  {key: 'attack', name: 'Attack', note: 'Total damage of finished weapons that are not for sale'},
  {key: 'defense', name: 'Defense', note: 'Combined strength of the country’s defenses at full health'},
  {key: 'land', name: 'Land', note: 'Plots the country holds'},
  {key: 'buildings', name: 'Buildings', note: 'Buildings standing or being built, besides houses and the town'},
  {key: 'citizens', name: 'Citizens', note: 'Number of citizens'},
];

export const compareCountries = (state: TribesState): CountryRow[] => {
  const {catalog} = state;
  const scores = state.tournament.status === 'upcoming' ? [] : standingsFor(state);
  const standings = new Map(scores.map((row) => [row.tribe_id, row]));
  return state.tribes.map((country) => {
    const plots = state.plots.filter((plot) => plot.tribe_id === country.id);
    // A weapon listed for sale fights for nobody until it is bought
    const units = state.units.filter((unit) => unit.tribe_id === country.id && unit.listing_id == null);
    return {
      attack: units.reduce((total, unit) => total + (catalog.units[unit.item]?.damage ?? 0) * unit.quantity, 0),
      buildings: plots.reduce(
        (total, plot) =>
          total +
          plot.buildings.filter((item) => item in catalog.buildings && item !== 'house' && !isTown(catalog, item))
            .length,
        0,
      ),
      citizens: country.members.length,
      country,
      defense: units.reduce((total, unit) => total + (catalog.defenses[unit.item] ?? 0) * unit.quantity, 0),
      land: plots.length,
      rank: standings.get(country.id)?.rank ?? null,
      score: standings.get(country.id)?.score ?? null,
    };
  });
};

export const measuresFor = (rows: CountryRow[]) =>
  MEASURES.filter(({key}) => key !== 'score' || rows.some((row) => row.score !== null));

// A country's place in one measure. Countries level with it share its place, as in "joint 2nd". Its place by score is
// its place in the standings, which land held and goods produced settle between countries level on score.
export const rankIn = (rows: CountryRow[], row: CountryRow, measure: Measure) =>
  measure === 'score' && row.rank !== null
    ? row.rank
    : 1 + rows.filter((other) => (other[measure] ?? 0) > (row[measure] ?? 0)).length;

// Whether another country shares a country's place in one measure
export const sharesPlace = (rows: CountryRow[], row: CountryRow, measure: Measure) =>
  rows.some((other) => {
    if (other === row) return false;
    if (measure === 'score' && row.rank !== null) return other.rank === row.rank;
    return (other[measure] ?? 0) === (row[measure] ?? 0);
  });

// The rows in order of one measure, highest first. Level countries follow the measures after it, then their names.
// By score they follow the standings.
export const sortRows = (rows: CountryRow[], measure: Measure) => {
  const order = [measure, ...MEASURES.map(({key}) => key).filter((key) => key !== measure)];
  return [...rows].sort((a, b) => {
    if (measure === 'score' && a.rank !== null && b.rank !== null && a.rank !== b.rank) return a.rank - b.rank;
    const differs = order.find((key) => (a[key] ?? 0) !== (b[key] ?? 0));
    return differs ? (b[differs] ?? 0) - (a[differs] ?? 0) : a.country.name.localeCompare(b.country.name);
  });
};
