// What one more level of a building is worth, for the card that offers the upgrade: the numbers it raises, from what
// they are now to what they would be, and the main one at every level, for the ladder that shows how far the building
// can still go. A production building makes and holds more at each level, in step with its level: level 3 makes three
// times what level 1 does. The furnace smelts faster in the same step, and the warehouse and the food store hold more.
// A level of the workshop changes nothing it does, so it has nothing to show.

import {Tribe, TribesBuilding, TribesInventory, TribesState} from 'types/tribes';

import {isStore, label} from '../common';
import {pluralName} from '../Inventory/model';

type Catalog = TribesState['catalog'];

export interface UpgradeGain {
  // How the step up is shown: as a share of what there is now, or as the amount it adds. Room that is free can grow
  // many times over, which reads better as the spaces it gains.
  delta: 'amount' | 'percent';
  // How the number is shown: goods an hour can be fractions, spaces are whole
  kind: 'rate' | 'space';
  label: string;
  next: number;
  now: number;
}

export interface UpgradePitch {
  // How full the store is, from 0 to 1, for a warehouse or food store. A store that is filling up needs the room most.
  fill: number | null;
  // The numbers the next level raises, the one it is built for first
  gains: UpgradeGain[];
  // What the next level is worth, in a few words. Null when it changes nothing.
  headline: string | null;
  // The first gain at every level, from the first to the top one, for the ladder. Empty without gains.
  ladder: number[];
  // At a building whose level sets its pace: what it makes, how long one takes now and at the next level, and the verb
  // for its work
  pace?: {item: string; next: number; now: number; verb: string};
}

// "12", "12.5": goods an hour are worked out to a tenth, spaces are whole
export const gainText = (gain: Pick<UpgradeGain, 'kind'>, value: number) =>
  value.toLocaleString(undefined, {maximumFractionDigits: gain.kind === 'rate' ? 1 : 0});

// "+50%" or "+1,000": how much more the next level gives
export const gainDelta = (gain: UpgradeGain) => {
  if (gain.delta === 'amount') return `+${gainText(gain, gain.next - gain.now)}`;
  return gain.now > 0 ? `+${Math.round(((gain.next - gain.now) / gain.now) * 100)}%` : null;
};

const levels = (max: number, valueAt: (level: number) => number) =>
  Array.from({length: max}, (_, index) => valueAt(index + 1));

export const upgradePitch = (catalog: Catalog, building: TribesBuilding, tribe?: Tribe): UpgradePitch => {
  const {level} = building;
  const max = catalog.max_building_level;
  const resource = catalog.buildings[building.item]?.resource ?? null;
  if (resource && level > 0) {
    const name = label(resource).toLowerCase();
    // What one level makes and holds. Hunger halves what every level makes alike, so the step stays in proportion.
    const rate = building.rate / level;
    const holds = building.capacity / level;
    const gains: UpgradeGain[] = [
      {
        delta: 'amount',
        kind: 'space',
        label: 'Holds until collected',
        next: holds * (level + 1),
        now: building.capacity,
      },
    ];
    // A building whose ground holds nothing more makes nothing at any level, so only what it can hold is shown
    if (rate > 0)
      gains.unshift({
        delta: 'percent',
        kind: 'rate',
        label: `${label(resource)} an hour`,
        next: rate * (level + 1),
        now: building.rate,
      });
    return {
      fill: null,
      gains,
      headline: level === 1 ? `Makes twice as much ${name}` : `Makes ${Math.round(100 / level)}% more ${name}`,
      ladder: levels(max, (step) => (rate > 0 ? rate : holds) * step),
    };
  }
  // A building whose level sets its pace, as the furnace, does its work in its level's share of the recipe's time
  const made = catalog.faster_by_level?.includes(building.item)
    ? Object.keys(catalog.recipes).find((item) => catalog.recipes[item].facility === building.item)
    : undefined;
  if (made && level > 0) {
    const each = (step: number) => Math.ceil(catalog.recipes[made].seconds / step);
    const hourly = (step: number) => 3600 / each(step);
    const verb = building.item === 'furnace' ? 'Smelts' : 'Works';
    return {
      fill: null,
      gains: [
        {
          delta: 'percent',
          kind: 'rate',
          label: `${label(pluralName(catalog, made))} an hour`,
          next: hourly(level + 1),
          now: hourly(level),
        },
      ],
      headline: level === 1 ? `${verb} twice as fast` : `${verb} ${Math.round(100 / level)}% faster`,
      ladder: levels(max, hourly),
      pace: {item: made, next: each(level + 1), now: each(level), verb},
    };
  }
  const room = isStore(building.item) ? tribe?.storage?.[building.item === 'food_store' ? 'food' : 'materials'] : null;
  const each = isStore(building.item) ? catalog.store_room?.[building.item] : undefined;
  if (room && each) {
    // A food store's first level can hold more than the others, in a country that began with many citizens
    const first = room.capacity - each * (level - 1);
    const goods = building.item === 'food_store' ? 'food' : 'goods';
    return {
      fill: room.capacity > 0 ? Math.min(1, room.used / room.capacity) : null,
      gains: [
        {delta: 'percent', kind: 'space', label: 'Spaces', next: room.capacity + each, now: room.capacity},
        {
          delta: 'amount',
          kind: 'space',
          label: 'Free',
          next: Math.max(0, room.capacity - room.used) + each,
          now: Math.max(0, room.capacity - room.used),
        },
      ],
      headline: `Room for ${each.toLocaleString()} more ${goods}`,
      ladder: levels(max, (step) => first + each * (step - 1)),
    };
  }
  return {fill: null, gains: [], headline: null, ladder: []};
};

// What going up from the building's level costs: its recipe once for each level it already has, and an hour of work
// for each
export const upgradeCost = (catalog: Catalog, building: TribesBuilding) => ({
  needs: Object.fromEntries(
    Object.entries(catalog.recipes[building.item]?.inputs ?? {}).map(([good, amount]) => [
      good,
      amount * building.level,
    ]),
  ) as TribesInventory,
  seconds: 3600 * building.level,
});

// The first of the goods a store lacks that a citizen can go and get, and how: gathered from the land or crafted
export const fetchFor = (catalog: Catalog, needs: TribesInventory, stock: TribesInventory | null | undefined) => {
  const missing = Object.entries(needs)
    .filter(([good, amount]) => amount > (stock?.[good] ?? 0))
    .map(([good]) => good);
  const gathered = Object.values(catalog.land).map((entry) => entry.resource);
  const good = missing.find((entry) => gathered.includes(entry)) ?? missing.find((entry) => catalog.recipes[entry]);
  return good ? {good, how: gathered.includes(good) ? ('gather' as const) : ('craft' as const)} : null;
};
