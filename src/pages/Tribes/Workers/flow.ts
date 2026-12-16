// What the country makes and uses by itself in an hour, as things stand right now: what its farms, camps, mines and
// docks draw from the ground, and what its furnace, workshop and plants turn into other goods. It is worked out from
// the country's own snapshot, so it is only ever shown to the country's own citizens.

import {Tribe, TribesOutput, TribesStandingOrder, TribesState} from 'types/tribes';

import {label} from '../common';

type Catalog = TribesState['catalog'];

// What stands between a production building and its goods reaching the store, most pressing first
export type OutputStatus = 'full' | 'idle' | 'hand' | 'wagons';

export interface FlowRow {
  item: string;
  // Units an hour made by buildings and by standing work
  made: number;
  // Units an hour that standing work takes out of the stores
  used: number;
  // What is holding this good back, in a few words. Null when nothing is.
  trouble: string | null;
}

const ORDER: OutputStatus[] = ['full', 'idle', 'hand', 'wagons'];

const isFull = (entry: TribesOutput) => entry.capacity > 0 && entry.stored >= entry.capacity;

// A building that is full has stopped. One that makes nothing without being full is out of ground or knocked out. The
// rest make goods, which wagons bring in or a citizen collects.
export const outputStatus = (entry: TribesOutput): OutputStatus => {
  if (isFull(entry)) return 'full';
  if (entry.rate !== undefined && entry.rate <= 0) return 'idle';
  return entry.hauled ? 'wagons' : 'hand';
};

// The country's production buildings, the ones that need a citizen first
export const outputRows = (catalog: Catalog, tribe?: Tribe) => {
  const listed = (item: string) => (catalog.items.includes(item) ? catalog.items.indexOf(item) : catalog.items.length);
  return [...(tribe?.output ?? [])].sort(
    (a, b) =>
      ORDER.indexOf(outputStatus(a)) - ORDER.indexOf(outputStatus(b)) ||
      listed(a.resource) - listed(b.resource) ||
      a.plot_id - b.plot_id ||
      a.id - b.id,
  );
};

// How many of an item one building's standing work turns out in an hour while it is working
const pace = (order: TribesStandingOrder) => (order.seconds_each > 0 ? 3600 / order.seconds_each : 0);

// Every good the country makes or uses by itself, with how much an hour, in the catalog's order
export const productionFlow = (catalog: Catalog, tribe?: Tribe): FlowRow[] => {
  const rows = new Map<string, FlowRow>();
  const row = (item: string) => {
    if (!rows.has(item)) rows.set(item, {item, made: 0, trouble: null, used: 0});
    return rows.get(item)!;
  };
  const output = tribe?.output ?? [];
  output.forEach((entry) => {
    row(entry.resource).made += entry.rate ?? 0;
  });
  // What standing work makes and takes counts while it is working: a building that rests or waits does neither
  (tribe?.orders ?? []).forEach((order) => {
    const made = row(order.item);
    if (order.state === 'working') {
      made.made += pace(order);
      Object.entries(catalog.recipes[order.item]?.inputs ?? {}).forEach(([good, amount]) => {
        row(good).used += amount * pace(order);
      });
    }
    if (order.state === 'waiting') {
      const short = Object.keys(order.missing);
      made.trouble = short.length
        ? `Waiting for ${short.map((good) => label(good).toLowerCase()).join(' and ')}`
        : 'Waiting for materials';
    }
  });
  output.forEach((entry) => {
    const full = output.filter((other) => other.resource === entry.resource && isFull(other)).length;
    if (full) row(entry.resource).trouble = full === 1 ? '1 building is full' : `${full} buildings are full`;
  });
  const listed = (item: string) => (catalog.items.includes(item) ? catalog.items.indexOf(item) : catalog.items.length);
  return Array.from(rows.values()).sort((a, b) => listed(a.item) - listed(b.item) || a.item.localeCompare(b.item));
};
