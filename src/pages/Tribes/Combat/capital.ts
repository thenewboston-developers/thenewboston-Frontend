// Every country has a capital to defend from kickoff, whatever else it builds. It stands or falls with the country's
// town hall, which has health for the whole tournament. A rival's attack takes that health down behind the defenses
// on its plot, what it loses counts in the score, and it is never repaired. At zero the capital has fallen: it cannot
// be hit again, and nothing else changes for its country.

import {Tribe, TribesCapital, TribesState} from 'types/tribes';

import {label} from '../common';

export const CAPITAL = 'town_hall';

// Whether this building is a capital that can be attacked. A server whose capitals have no health names none.
export const isCapital = (catalog: TribesState['catalog'], item: string) => catalog.capital?.item === item;

// What an attack is aimed at, by name. Only a capital is ever attacked at a town hall.
export const targetName = (item: string) => (item === CAPITAL ? 'Capital' : label(item));

// What a target is once its health is gone
export const downText = (item: string) => (item === CAPITAL ? 'fallen' : 'knocked out');

export interface CapitalRow {
  capital: TribesCapital;
  country: Tribe;
  own: boolean;
}

// Every country's capital, the viewer's own first and then the others by name
export const capitalRows = (state: TribesState, own?: Tribe): CapitalRow[] =>
  state.tribes
    .flatMap((country) => (country.capital ? [{capital: country.capital, country, own: country.id === own?.id}] : []))
    .sort((a, b) => Number(b.own) - Number(a.own) || a.country.name.localeCompare(b.country.name));
