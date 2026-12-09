import {Tribe, TribesState, TribesStore} from 'types/tribes';

import {storeSummaries} from '../Inventory/model';

// One sort of goods waiting in the country's production buildings: how much, in how many buildings and which kind,
// how many of those are full and have stopped, and the store it is collected into
export interface ReadyGood {
  // The kind of building that made it, or null when several kinds did
  building: string | null;
  buildings: number;
  full: number;
  item: string;
  quantity: number;
  store: TribesStore;
}
// What one store can take of the goods waiting for it
export interface ReadyStore {
  room: number;
  store: TribesStore;
  waiting: number;
}
export interface Ready {
  // Nothing can be collected: every store with goods waiting for it is full
  blocked: boolean;
  full: number;
  goods: ReadyGood[];
  stores: ReadyStore[];
  total: number;
}

const STORES: TribesStore[] = ['warehouse', 'food_store'];

// Everything waiting to be collected, for the button that collects it all
export const readyToCollect = (state: TribesState, tribe?: Tribe): Ready => {
  const waiting = (tribe?.output ?? []).filter((entry) => entry.stored > 0);
  const byItem = new Map<string, ReadyGood>();
  waiting.forEach((entry) => {
    const full = entry.capacity > 0 && entry.stored >= entry.capacity ? 1 : 0;
    const good = byItem.get(entry.resource);
    if (!good) {
      byItem.set(entry.resource, {
        building: entry.item,
        buildings: 1,
        full,
        item: entry.resource,
        quantity: entry.stored,
        store: entry.store,
      });
      return;
    }
    good.building = good.building === entry.item ? good.building : null;
    good.buildings += 1;
    good.full += full;
    good.quantity += entry.stored;
  });
  const summaries = storeSummaries(state, tribe);
  const stores = STORES.map((store) => ({
    room: summaries[store]?.free ?? 0,
    store,
    waiting: waiting.filter((entry) => entry.store === store).reduce((total, entry) => total + entry.stored, 0),
  })).filter((entry) => entry.waiting > 0);
  const goods = Array.from(byItem.values()).sort((a, b) => b.quantity - a.quantity || a.item.localeCompare(b.item));
  return {
    blocked: !!stores.length && stores.every((entry) => entry.room <= 0),
    full: goods.reduce((total, good) => total + good.full, 0),
    goods,
    stores,
    total: goods.reduce((total, good) => total + good.quantity, 0),
  };
};
