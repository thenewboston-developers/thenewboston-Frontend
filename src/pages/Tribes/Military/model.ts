// What the leader's side of the Military page works out before anything is sent: which of the armory's weapons are
// alike, which ground a weapon can stand on, which countries it would reach from a plot, and what a plot looks like
// with a weapon picked up from it or just put down on it. The server stays the authority on all of it.

import {Tribe, TribesPlotDetail, TribesState, TribesUnit} from 'types/tribes';

import {distance} from '../common';
import {SEA_ITEMS} from '../IsoMap/placement';
import {Cell} from '../mapGeometry';

// The armory's weapons or defenses of one kind. They are alike until they are placed, so the armory shows one card
// for all of them.
export interface ArmoryGroup {
  item: string;
  units: TribesUnit[];
}

// What waits in the armory, by kind, in the order the kinds first arrived
export const armoryGroups = (units: TribesUnit[]) =>
  units
    .filter((unit) => unit.plot_id === null)
    .reduce<ArmoryGroup[]>((groups, unit) => {
      const group = groups.find((entry) => entry.item === unit.item);
      if (group) group.units.push(unit);
      else groups.push({item: unit.item, units: [unit]});
      return groups;
    }, []);

// The countries a weapon standing on a plot could be aimed at: every other country with a plot within its range, which
// counts whole plots over land and sea. Defenses aim at nothing.
export const countriesInRange = (state: TribesState, plot: Cell, item: string, ownId: number): Tribe[] => {
  const range = state.catalog.units[item]?.range;
  if (range === undefined) return [];
  return state.tribes.filter(
    (country) =>
      country.id !== ownId &&
      state.plots.some((entry) => entry.tribe_id === country.id && distance(plot, entry) <= range),
  );
};

// Whether a plot's ground can hold the thing: sea for war galleys, land for every other weapon and defense
export const suits = (plot: {terrain: string}, item: string) => SEA_ITEMS.includes(item) === (plot.terrain === 'sea');

// The plot without a weapon the leader picked up from it, so the map shows it in hand and its own tiles as free
export const withoutUnit = (detail: TribesPlotDetail, unitId: number): TribesPlotDetail => ({
  ...detail,
  buildings: detail.buildings.filter((entry) => entry.id !== unitId),
});

// The plot with a weapon the server has just accepted on a tile, until the plot's next reading shows it there, so the
// weapon never blinks out between the two
export const withUnit = (detail: TribesPlotDetail, unit: TribesUnit, cell: Cell): TribesPlotDetail => ({
  ...detail,
  buildings: [
    ...detail.buildings.filter((entry) => entry.id !== unit.id),
    {capacity: 0, id: unit.id, item: unit.item, level: 1, rate: 0, size: unit.size, status: 'ready', ...cell},
  ],
});
