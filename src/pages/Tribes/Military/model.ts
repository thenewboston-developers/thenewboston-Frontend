// What the Military page works out before anything is sent. For a weapon about to be made: whether it can be queued
// now, what stands in the way and what would clear it. For the leader's side: which of the armory's weapons are alike,
// which ground a weapon can stand on, which countries it would reach from a plot, and what a plot looks like with a
// weapon picked up from it or just put down on it. The server stays the authority on all of it.

import {Tribe, TribesAccount, TribesJob, TribesPlotDetail, TribesState, TribesUnit} from 'types/tribes';

import {distance} from '../common';
import {SEA_ITEMS} from '../IsoMap/placement';
import {Cell} from '../mapGeometry';
import {facilityReady, Ingredient, ingredients, MAX_CRAFT, workQueue} from '../Workers/model';

const OPEN = ['queued', 'working'];

// The armory's weapons or defenses of one kind. They are alike until they are placed, so the armory shows one card
// for all of them.
export interface ArmoryGroup {
  item: string;
  units: TribesUnit[];
}

// What keeps a weapon from being queued right now. Only the first thing in the way is named: a missing facility, then
// missing materials, then a queue without room.
export type WeaponBlocker =
  // The recipe's facility is not standing. `readyAt` is when one under construction will be.
  | {facility: string; kind: 'facility'; readyAt: number | null}
  // The chosen store is short. `fix` says what would help: the other store has it all ('switch'), the two stores have
  // it between them ('combine'), or the country has to get more ('none').
  | {fix: 'combine' | 'none' | 'switch'; kind: 'materials'; other: TribesAccount; short: string[]}
  // The work does not fit: the queue is booked ('full'), or the tournament ends before it would be finished ('ends')
  | {kind: 'queue'; reason: 'ends' | 'full'};

// A weapon as it would be queued now: what it uses against what the chosen store holds, and when it would be made
export interface WeaponPlan {
  blocker: WeaponBlocker | null;
  // When the viewer's work under way and waiting ends, which is when this would start
  bookedUntil: number;
  parts: Ingredient[];
  readyAt: number;
  seconds: number;
  startsAt: number;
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

// Why weapons cannot be made, for someone who can see the page but not play on it
export const closedReason = (state: TribesState, tribe: Tribe | undefined, canPlay: boolean, now: number) => {
  if (canPlay) return null;
  if (!state.viewer) return 'Sign in to make weapons.';
  if (state.tournament.status === 'finished') return 'This tournament is over. Weapons can no longer be made.';
  if (state.tournament.status === 'upcoming') return 'Weapons can be made once the tournament begins.';
  if (now >= Date.parse(state.tournament.ends_at))
    return 'The final battle cutoff has passed. Weapons can no longer be made.';
  if (!tribe) return 'Join a country to make weapons.';
  return 'Weapons cannot be made right now.';
};

// How many of a weapon a store's materials are enough for
export const enoughFor = (state: TribesState, tribe: Tribe | undefined, item: string, source: TribesAccount) =>
  Math.min(
    MAX_CRAFT,
    ...ingredients(state, tribe, item, source, 1).map((entry) => Math.floor(entry.have / entry.each)),
  );

// The country's weapons that are being made or wait in a citizen's queue, the first to be finished first
export const weaponsUnderWay = (state: TribesState, tribe?: Tribe): TribesJob[] =>
  state.jobs
    .filter(
      (job) =>
        job.tribe_id === tribe?.id &&
        job.kind === 'craft' &&
        !!state.catalog.units[job.item] &&
        OPEN.includes(job.status),
    )
    .sort((a, b) => Date.parse(a.end_at) - Date.parse(b.end_at) || a.id - b.id);

// The checks the server makes when a weapon is queued, made ahead of it so the form can say what is missing
export const weaponPlan = (
  state: TribesState,
  tribe: Tribe | undefined,
  item: string,
  source: TribesAccount,
  now: number,
): WeaponPlan => {
  const recipe = state.catalog.recipes[item];
  const seconds = recipe?.seconds ?? 0;
  const facility = recipe?.facility ?? null;
  const other: TribesAccount = source === 'personal' ? 'tribe' : 'personal';
  const parts = ingredients(state, tribe, item, source, 1);
  const queue = workQueue(state, now);
  const short = parts.filter((entry) => entry.short);
  let blocker: WeaponBlocker | null = null;
  if (facility && !facilityReady(state, tribe, facility)) {
    const rising = state.jobs
      .filter(
        (job) =>
          job.tribe_id === tribe?.id && job.kind === 'build' && job.item === facility && OPEN.includes(job.status),
      )
      .map((job) => Date.parse(job.end_at));
    blocker = {facility, kind: 'facility', readyAt: rising.length ? Math.min(...rising) : null};
  } else if (short.length) {
    const others = ingredients(state, tribe, item, other, 1);
    let fix: 'combine' | 'none' | 'switch' = 'none';
    if (others.every((entry) => !entry.short)) fix = 'switch';
    else if (parts.every((entry, index) => entry.have + others[index].have >= entry.need)) fix = 'combine';
    blocker = {fix, kind: 'materials', other, short: short.map((entry) => entry.item)};
  } else if (seconds > queue.freeSeconds) {
    // A full day of queue would hold it, so it is the tournament's end that cuts it off
    const fitsQueue = seconds <= state.catalog.queue_seconds - queue.bookedSeconds;
    blocker = {kind: 'queue', reason: fitsQueue ? 'ends' : 'full'};
  }
  return {
    blocker,
    bookedUntil: queue.endsAt,
    parts,
    readyAt: queue.endsAt + seconds * 1000,
    seconds,
    startsAt: queue.endsAt,
  };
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
