// What one more level of a building is worth, for the card that offers the upgrade: the numbers it raises, from what
// they are now to what they would be, and the main one at every level, for the ladder that shows how far the building
// can still go. A production building makes and holds more at each level, in step with its level: level 3 makes three
// times what level 1 does. The furnace and the workshop work faster in the same step, the warehouse and the food
// store hold more, and a wagon yard's wagons go further.

import {Tribe, TribesBuilding, TribesInventory, TribesState} from 'types/tribes';

import {isPlaced, isStore, label} from '../common';
import {pluralName} from '../Inventory/model';
import {haulReach, WAGON_YARD} from '../PlotMap/layout';
import {itemSpan} from '../Workers/model';

type Catalog = TribesState['catalog'];

// What the work at a building whose level sets its pace is called in a headline
const PACE_VERBS: Record<string, string> = {furnace: 'Smelts', workshop: 'Makes tools and weapons'};

export interface UpgradeGain {
  // How the step up is shown: as a share of what there is now, or as the amount it adds. Room that is free can grow
  // many times over, which reads better as the spaces it gains.
  delta: 'amount' | 'percent';
  // How the number is shown: goods an hour can be fractions, spaces are whole, and the time one thing takes reads in
  // minutes and seconds
  kind: 'rate' | 'space' | 'time';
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

// "12", "12.5", "1m 30s": goods an hour are worked out to a tenth, spaces are whole, times are to the second
export const gainText = (gain: Pick<UpgradeGain, 'kind'>, value: number) => {
  if (gain.kind === 'time') return itemSpan(value);
  return value.toLocaleString(undefined, {maximumFractionDigits: gain.kind === 'rate' ? 1 : 0});
};

// "+50%", "+1,000" or "-50%": how much the next level adds, or how much of the time it takes away
export const gainDelta = (gain: UpgradeGain) => {
  if (gain.delta === 'amount') return `+${gainText(gain, gain.next - gain.now)}`;
  if (gain.now <= 0) return null;
  const change = Math.round(((gain.next - gain.now) / gain.now) * 100);
  return `${change > 0 ? '+' : ''}${change}%`;
};

const levels = (max: number, valueAt: (level: number) => number) =>
  Array.from({length: max}, (_, index) => valueAt(index + 1));

export const upgradePitch = (catalog: Catalog, building: TribesBuilding, tribe?: Tribe): UpgradePitch => {
  const {level} = building;
  const max = catalog.max_building_level;
  const resource = catalog.buildings[building.item]?.resource ?? null;
  if (building.chance_based && level > 0) {
    const base = (building.base_chance_per_hour ?? 0.05 + 0.05 * level) * 100;
    return {
      fill: null,
      gains: [
        {delta: 'amount', kind: 'rate', label: 'Base chance per hour (%)', now: base, next: Math.min(30, base + 5)},
      ],
      headline: '5 percentage points more chance each hour',
      ladder: levels(max, (step) => 10 + 5 * (step - 1)),
    };
  }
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
  // A wagon yard's wagons go a tile further at each level
  if (building.item === WAGON_YARD && level > 0) {
    return {
      fill: null,
      gains: [
        {
          delta: 'amount',
          kind: 'space',
          label: 'Tiles its wagons reach from its walls',
          next: haulReach(catalog, level + 1),
          now: haulReach(catalog, level),
        },
      ],
      headline: 'Its wagons reach a tile further',
      ladder: levels(max, (step) => haulReach(catalog, step)),
    };
  }
  // A building whose level sets its pace does the work that needs it in its level's share of the recipe's time
  const made = catalog.faster_by_level?.includes(building.item)
    ? Object.keys(catalog.recipes).filter((item) => catalog.recipes[item].facility === building.item)
    : [];
  if (made.length && level > 0) {
    const each = (item: string, step: number) => Math.ceil(catalog.recipes[item].seconds / step);
    const verb = PACE_VERBS[building.item] ?? 'Works';
    const headline = level === 1 ? `${verb} twice as fast` : `${verb} ${Math.round(100 / level)}% faster`;
    const pace = {item: made[0], next: each(made[0], level + 1), now: each(made[0], level), verb};
    // A furnace makes one good, which it turns out in a stream, so how many an hour says it best
    if (made.length === 1) {
      const hourly = (step: number) => 3600 / each(made[0], step);
      const rate: UpgradeGain = {
        delta: 'percent',
        kind: 'rate',
        label: `${label(pluralName(catalog, made[0]))} an hour`,
        next: hourly(level + 1),
        now: hourly(level),
      };
      return {fill: null, gains: [rate], headline, ladder: levels(max, hourly), pace};
    }
    // A workshop's tools and weapons are made one at a time and take long, so the time one takes says it best: its
    // first tool and the first weapon built with it
    const shown = [made.find((item) => !isPlaced(catalog, item)), made.find((item) => isPlaced(catalog, item))];
    const gains = shown.flatMap((item): UpgradeGain[] =>
      item
        ? [{delta: 'percent', kind: 'time', label: label(item), next: each(item, level + 1), now: each(item, level)}]
        : [],
    );
    // The times shrink as the level rises, so the ladder shows the speed: level 3 works three times as fast as level 1
    return {fill: null, gains, headline, ladder: levels(max, (step) => step), pace};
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
