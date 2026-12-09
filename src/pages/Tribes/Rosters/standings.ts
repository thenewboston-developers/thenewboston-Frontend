import {Tribe, TribesState} from 'types/tribes';

import {isTown} from '../common';

// What every player can see of every country, side by side. Treasuries and stores are private, so they are not here.
export type Measure = 'attack' | 'buildings' | 'citizens' | 'defense' | 'land' | 'score';
export interface CountryRow {
  // The damage the country's weapons deal in the battle, before the defenses of the country they hit
  attack: number;
  // Buildings standing or being built, not counting houses and the town every country starts with
  buildings: number;
  citizens: number;
  country: Tribe;
  // The damage the country's defenses block in the battle
  defense: number;
  // Houses nobody lives in, which is what lets another player join
  free: number;
  land: number;
  // The battle's result, once it has been fought: damage dealt minus damage taken
  score: number | null;
}

export const MEASURES: {key: Measure; name: string; note: string}[] = [
  {key: 'score', name: 'Battle score', note: 'Damage dealt in the battle minus damage taken'},
  {key: 'attack', name: 'Attack', note: 'Damage all of the country’s weapons deal, before the defenses they hit'},
  {key: 'defense', name: 'Defense', note: 'Damage the country’s defenses block in the battle'},
  {key: 'land', name: 'Land', note: 'Plots the country holds'},
  {key: 'buildings', name: 'Buildings', note: 'Buildings standing or being built, besides houses and the town'},
  {key: 'citizens', name: 'Citizens', note: 'Citizens, out of the houses the country has'},
];

export const compareCountries = (state: TribesState): CountryRow[] => {
  const {catalog} = state;
  const standings = new Map((state.battle?.standings ?? []).map((row) => [row.tribe_id, row.score]));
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

// The measures worth a column: the battle score only once there is one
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
