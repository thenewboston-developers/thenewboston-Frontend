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
  // Houses nobody lives in, which is what lets another player join
  free: number;
  land: number;
  score: number | null;
}

export const MEASURES: {key: Measure; name: string; note: string}[] = [
  {key: 'score', name: 'Score', note: 'Damage dealt minus damage taken, excluding damage to defenses'},
  {key: 'attack', name: 'Attack', note: 'Total damage of finished weapons that are not for sale'},
  {key: 'defense', name: 'Defense', note: 'Combined strength of the country’s defenses at full health'},
  {key: 'land', name: 'Land', note: 'Plots the country holds'},
  {key: 'buildings', name: 'Buildings', note: 'Buildings standing or being built, besides houses and the town'},
  {key: 'citizens', name: 'Citizens', note: 'Citizens, out of the houses the country has'},
];

export const compareCountries = (state: TribesState): CountryRow[] => {
  const {catalog} = state;
  const scores = state.tournament.status === 'upcoming' ? [] : standingsFor(state);
  const standings = new Map(scores.map((row) => [row.tribe_id, row.score]));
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
      free: Math.max(0, country.shelter - country.members.length),
      land: plots.length,
      score: standings.get(country.id) ?? null,
    };
  });
};

export const measuresFor = (rows: CountryRow[]) =>
  MEASURES.filter(({key}) => key !== 'score' || rows.some((row) => row.score !== null));

// A country's place in one measure. Countries level with it share its place, as in "joint 2nd".
export const rankIn = (rows: CountryRow[], row: CountryRow, measure: Measure) =>
  1 + rows.filter((other) => (other[measure] ?? 0) > (row[measure] ?? 0)).length;

// The rows in order of one measure, highest first. Level countries follow the measures after it, then their names.
export const sortRows = (rows: CountryRow[], measure: Measure) => {
  const order = [measure, ...MEASURES.map(({key}) => key).filter((key) => key !== measure)];
  return [...rows].sort((a, b) => {
    const differs = order.find((key) => (a[key] ?? 0) !== (b[key] ?? 0));
    return differs ? (b[differs] ?? 0) - (a[differs] ?? 0) : a.country.name.localeCompare(b.country.name);
  });
};
