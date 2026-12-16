// What can be done with several things at once, and to which of them: the server takes an order for several things
// whole or not at all, so only those it would accept are named in one.

import {TribesBuilding, TribesJob, TribesState, TribesUnit} from 'types/tribes';

import {goodsPlace, isTown} from '../common';
import {goodsName, listText} from '../Inventory/model';
import {SEA_ITEMS} from '../IsoMap/placement';

const OPEN = ['queued', 'working'];

// How many things one order can name. A server that takes no such orders says nothing about it.
export const bulkLimit = (catalog: TribesState['catalog']) => catalog.bulk_limit ?? 0;

// The work queued or under way at a furnace, a workshop or another place that makes things, the soonest done first
export const workAt = (state: TribesState, buildingId: number) =>
  state.jobs
    .filter((job) => job.facility_id === buildingId && OPEN.includes(job.status))
    .sort((a, b) => Date.parse(a.end_at) - Date.parse(b.end_at));

// The viewer's own constructions among these, which they can cancel. An upgrade is cancelled on its building's card.
export const ownSites = (state: TribesState, buildings: TribesBuilding[]): TribesJob[] => {
  const ids = new Set(buildings.filter((entry) => entry.status === 'constructing').map((entry) => entry.id));
  return state.jobs.filter(
    (job) =>
      job.kind === 'build' &&
      job.user_id === state.viewer?.id &&
      job.building_id != null &&
      ids.has(job.building_id) &&
      OPEN.includes(job.status),
  );
};

// What calling these constructions off together gives back and where it goes, in the server's own figures: "40 timber and
// 20 stone to the warehouse". Empty where nothing comes back, or where the server does not say.
export const refundText = (state: TribesState, jobs: TribesJob[]) => {
  if (jobs.some((job) => !job.refund)) return '';
  const stores = new Map<TribesJob['source'], Map<string, number>>();
  jobs.forEach((job) => {
    const goods = stores.get(job.source) ?? new Map<string, number>();
    Object.entries(job.refund!.items).forEach(([item, amount]) => {
      if (amount > 0) goods.set(item, (goods.get(item) ?? 0) + amount);
    });
    if (goods.size) stores.set(job.source, goods);
  });
  return listText(
    Array.from(stores, ([source, goods]) => {
      const held = Array.from(goods).sort((a, b) => b[1] - a[1]);
      const names = held.map(([item, amount]) => goodsName(item, amount));
      const place = goodsPlace(
        state.catalog,
        source,
        held.map(([item]) => item),
      );
      return `${listText(names)} to ${place}`;
    }),
  );
};

// Whether the leader can have something demolished: never a house, a school, one of the country's own town buildings, a
// site still being worked on, or what is for sale, under attack or being repaired. Work at a place that makes things is
// another matter, as it ends: see `workAt`.
export const canDemolish = (state: TribesState, building: TribesBuilding) =>
  building.item !== 'house' &&
  building.item !== 'school' &&
  !isTown(state.catalog, building.item) &&
  building.status === 'ready' &&
  !building.targeted &&
  !building.recovery_job_id &&
  state.units.find((unit) => unit.id === building.id)?.listing_id == null;

// Whether the leader can have a weapon moved. One that is for sale, under attack or being repaired stays put.
export const canMove = (unit: TribesUnit) => unit.listing_id == null && !unit.targeted && !unit.recovery_job_id;

// Ships stand on sea plots and everything else on land, so a mix of both has no plot to move to together
export const mixesSeaAndLand = (units: {item: string}[]) =>
  units.some((unit) => SEA_ITEMS.includes(unit.item)) && units.some((unit) => !SEA_ITEMS.includes(unit.item));
