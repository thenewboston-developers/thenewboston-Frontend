import {Tribe, TribesAccount, TribesActionData, TribesCapacity, TribesState, TribesStore} from 'types/tribes';

import {count, itemKind, label, plural, siteLink, storeOf} from '../common';
import {availableRoom} from '../economy';

// Where goods can sit. A player's pack is theirs alone; the warehouse (materials) and the food store (food) belong
// to the player's country.
export type Place = TribesStore | 'pack';
// The two sides of every move the player starts: their own pack, or their country's warehouse or food store
export type Side = 'country' | 'pack';
// Where a move can send goods: the other side, or another country's warehouse or food store. Goods never go into
// another player's pack.
export type Destination = 'abroad' | 'country' | 'pack';
export type GoodKind = 'food' | 'material' | 'meal' | 'resource' | 'tool';

// What takes space in a store: goods free to use, goods in sell listings and goods set aside for work
export type StorePart = 'available' | 'listed' | 'reserved';

export interface StoreSummary {
  // Goods free to use or move
  available: number;
  capacity: number;
  // The goods in each part, the most of first. A server that only counts the reservations leaves theirs empty.
  contents: Record<StorePart, [string, number][]>;
  free: number;
  // Goods locked in sell listings. They still take space until they sell or the listing is cancelled.
  listed: number;
  place: Place;
  // Goods set aside for queued or running work. They have left the inventory but still take space.
  reserved: number;
  used: number;
}

// How a country store grows. It is never built or demolished: it stands on the capital and holds more with each level.
export interface StoreLevel {
  // What each level after the first holds
  each: number;
  // What the first level holds
  first: number;
  level: number;
  max: number;
  // The plot the store stands on
  plotId: number;
  upgrading: boolean;
}

// How a pack grows. Its owner makes it bigger with goods, one level at a time, and it is bigger at once.
export interface PackLevel {
  // What the next level costs. Empty at the highest level.
  cost: [string, number][];
  // What each level after the first adds
  each: number;
  level: number;
  max: number;
}

export interface PackOffer {
  // What the player has toward the price when it cannot be paid, or null when it can
  blocked: string | null;
  // Where the whole price comes from: the pack when it holds enough, otherwise the country's storage
  source: TribesAccount | null;
}

// What waits to be collected in the production buildings that feed a store
export interface Waiting {
  // The buildings with goods waiting
  buildings: number;
  // Every finished building that feeds the store, with or without goods waiting
  feeders: number;
  // The buildings that hold all they can
  full: number;
  goods: number;
}

export interface CollectOffer {
  // Why nothing can be collected right now, or null when something can
  blocked: string | null;
  // What waits in the buildings. Empty when nothing does.
  waiting: string;
}

export interface Good {
  // Available in the player's country (warehouse or food store)
  country: number;
  countryListed: number;
  countryReserved: number;
  item: string;
  kind: GoodKind;
  // Available in the player's own pack
  pack: number;
  packListed: number;
  packReserved: number;
  store: TribesStore;
}

export interface ItemFacts {
  // The weapons and defenses that use it
  arms: string[];
  buildings: {amount: number; every: boolean};
  gatheredOn: string[];
  madeFrom: {facility: string | null; inputs: [string, number][]} | null;
  makes: {amount: number; item: string}[];
  // The buildings that harvest it from the land
  producedBy: string[];
}

export interface Selection {
  from: Side;
  item: string;
}

// One good on one of the player's two sides, as it is drawn in the pack or on the country's shelves
export interface Stack {
  item: string;
  side: Side;
}

export const KIND_TITLES: Record<GoodKind, string> = {
  food: 'Raw food',
  material: 'Refined materials',
  meal: 'Meals',
  resource: 'Raw resources',
  tool: 'Tools',
};

export const PLACE_NAMES: Record<Place, string> = {pack: 'My pack', food_store: 'Food store', warehouse: 'Warehouse'};

export const KIND_ORDER: GoodKind[] = ['resource', 'material', 'tool', 'food', 'meal'];
// A pack is drawn with at least this many pockets, and grows by as many when it holds more kinds of goods
export const POCKETS = 12;
// Each level of a pack adds a row of pockets to its drawing
export const POCKETS_PER_LEVEL = 4;
// Goods counted one by one read naturally in the plural ("3 axes"). The rest are bulk goods ("20 timber").
const PLURALS: Record<string, string> = {
  animal_hide: 'animal hides',
  axe: 'axes',
  iron_ingot: 'iron ingots',
  pickaxe: 'pickaxes',
  stone_block: 'stone blocks',
};

// Tools are the only goods that help while they sit in a pack: the server doubles gathering for a gatherer who carries
// the right one
const TOOL_USES: Record<string, string> = {
  axe: 'Doubles your timber gathering while in your pack',
  pickaxe: 'Doubles your ore, coal and stone gathering while in your pack',
};

// The goods a stock holds, the most of first
const entries = (values: Record<string, number> | null | undefined, keep: (item: string) => boolean) =>
  Object.entries(values ?? {})
    .filter(([item, value]) => keep(item) && value > 0)
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));

const total = (list: [string, number][]) => list.reduce((sum, [, value]) => sum + value, 0);

export const isFood = (catalog: TribesState['catalog'], item: string) => catalog.food_items.includes(item);

export const goodKind = (catalog: TribesState['catalog'], item: string): GoodKind => {
  if (isFood(catalog, item)) return catalog.recipes[item] ? 'meal' : 'food';
  const kind = itemKind(catalog, item);
  return kind === 'material' || kind === 'tool' ? kind : 'resource';
};

// "20 timber", "1 axe", "3 axes"
export const goodsName = (item: string, quantity?: number) => {
  const name = label(item).toLowerCase();
  if (quantity === undefined) return name;
  return `${count(quantity)} ${quantity === 1 ? name : (PLURALS[item] ?? name)}`;
};

// Weapons, defenses and buildings are counted one by one, so they always read in the plural
export const pluralName = (catalog: TribesState['catalog'], item: string) => {
  const name = label(item).toLowerCase();
  if (PLURALS[item]) return PLURALS[item];
  if (!catalog.units[item] && !catalog.defenses[item] && !catalog.buildings[item]) return name;
  return name.endsWith('s') ? `${name}es` : `${name}s`;
};

// "lumber", "lumber and buildings", "fire throwers, bombards and war galleys"
export const listText = (names: string[]) =>
  names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

// Sell listings hold goods out of their pack or country storage until they sell or are cancelled
export const listedGoods = (state: TribesState, tribe?: Tribe) => {
  const pack: Record<string, number> = {};
  const country: Record<string, number> = {};
  state.listings
    .filter(
      (listing) => listing.kind === 'sell' && listing.quantity > 0 && state.catalog.trade_items.includes(listing.item),
    )
    .forEach((listing) => {
      if (listing.account === 'personal' && state.viewer && listing.user_id === state.viewer.id)
        pack[listing.item] = (pack[listing.item] ?? 0) + listing.quantity;
      else if (listing.account === 'tribe' && tribe && listing.tribe_id === tribe.id)
        country[listing.item] = (country[listing.item] ?? 0) + listing.quantity;
    });
  return {country, pack};
};

const summary = (
  place: Place,
  capacity: TribesCapacity | null | undefined,
  stock: {available: Record<string, number>; listed: Record<string, number>; reserved?: Record<string, number> | null},
  keep: (item: string) => boolean = () => true,
): StoreSummary | null => {
  if (!capacity) return null;
  const contents = {
    available: entries(stock.available, keep),
    listed: entries(stock.listed, keep),
    reserved: entries(stock.reserved, keep),
  };
  const available = total(contents.available);
  const listed = total(contents.listed);
  return {
    available,
    capacity: capacity.capacity,
    contents,
    free: Math.max(0, capacity.capacity - capacity.used),
    listed,
    place,
    // Storage counts available goods, listed goods and reservations for work. A server that does not list the
    // reservations by item still counts them, so whatever is left over is reserved.
    reserved: stock.reserved ? total(contents.reserved) : Math.max(0, capacity.used - available - listed),
    used: capacity.used,
  };
};

export const storeSummaries = (state: TribesState, tribe?: Tribe) => {
  const listed = listedGoods(state, tribe);
  const food = (item: string) => isFood(state.catalog, item);
  const materials = (item: string) => !food(item);
  const country = {available: tribe?.inventory ?? {}, listed: listed.country, reserved: tribe?.reserved};
  return {
    pack: state.viewer
      ? summary('pack', state.viewer.storage, {
          available: state.viewer.inventory,
          listed: listed.pack,
          reserved: state.viewer.reserved,
        })
      : null,
    food_store: tribe?.inventory ? summary('food_store', tribe.storage?.food, country, food) : null,
    warehouse: tribe?.inventory ? summary('warehouse', tribe.storage?.materials, country, materials) : null,
  };
};

export const goods = (state: TribesState, tribe?: Tribe): Good[] => {
  const listed = listedGoods(state, tribe);
  const {catalog} = state;
  const reserved = {country: tribe?.reserved ?? {}, pack: state.viewer?.reserved ?? {}};
  return catalog.trade_items
    .map((item, index) => ({
      good: {
        country: Math.max(0, tribe?.inventory?.[item] ?? 0),
        countryListed: listed.country[item] ?? 0,
        countryReserved: Math.max(0, reserved.country[item] ?? 0),
        item,
        kind: goodKind(catalog, item),
        pack: Math.max(0, state.viewer?.inventory[item] ?? 0),
        packListed: listed.pack[item] ?? 0,
        packReserved: Math.max(0, reserved.pack[item] ?? 0),
        store: storeOf(catalog, item),
      },
      index,
    }))
    .sort((a, b) => KIND_ORDER.indexOf(a.good.kind) - KIND_ORDER.indexOf(b.good.kind) || a.index - b.index)
    .map(({good}) => good);
};

// What the move form starts on: the first good in the player's pack, otherwise the first in their country's storage
export const firstSelection = (list: Good[]): Selection => {
  const packed = list.find((good) => good.pack > 0);
  if (packed) return {from: 'pack', item: packed.item};
  const stored = list.find((good) => good.country > 0);
  return {from: stored ? 'country' : 'pack', item: (stored ?? list[0])?.item ?? ''};
};

// What one side holds of a good: free to use or move, in sell listings, and set aside for work
export const stackCounts = (good: Good, side: Side) =>
  side === 'pack'
    ? {free: good.pack, listed: good.packListed, reserved: good.packReserved}
    : {free: good.country, listed: good.countryListed, reserved: good.countryReserved};

// Whether any of a good is in storage, counting goods in sell listings and goods set aside for work
export const holds = (good: Good, side?: Side) => {
  const pack = good.pack + good.packListed + good.packReserved > 0;
  const country = good.country + good.countryListed + good.countryReserved > 0;
  if (side === 'pack') return pack;
  if (side === 'country') return country;
  return pack || country;
};

// What a good comes from and what it goes into, read from the catalog the server sends
export const itemFacts = (catalog: TribesState['catalog'], item: string): ItemFacts => {
  const buildingNames = Object.keys(catalog.buildings);
  const buildingUses = buildingNames
    .map((name) => catalog.recipes[name]?.inputs[item] ?? 0)
    .filter((amount) => amount > 0);
  const arms = Object.entries(catalog.recipes)
    .filter(([name, recipe]) => (catalog.units[name] || catalog.defenses[name]) && recipe.inputs[item])
    .map(([name]) => name);
  const makes = Object.entries(catalog.recipes)
    .filter(
      ([name, recipe]) =>
        recipe.inputs[item] &&
        !catalog.buildings[name] &&
        !catalog.units[name] &&
        !catalog.defenses[name] &&
        catalog.trade_items.includes(name),
    )
    .map(([name, recipe]) => ({amount: recipe.inputs[item], item: name}));
  const recipe = catalog.trade_items.includes(item) ? catalog.recipes[item] : undefined;
  return {
    arms,
    buildings: {
      amount: buildingUses[0] ?? 0,
      every: buildingUses.length > 0 && buildingUses.length === buildingNames.length,
    },
    gatheredOn: Object.entries(catalog.land)
      .filter(([, land]) => land.resource === item)
      .map(([terrain]) => terrain),
    madeFrom: recipe ? {facility: recipe.facility, inputs: Object.entries(recipe.inputs)} : null,
    makes,
    producedBy: Object.entries(catalog.buildings)
      .filter(([, building]) => building.resource === item)
      .map(([name]) => name),
  };
};

// One line on what a good is for, short enough to sit under its name
export const purpose = (catalog: TribesState['catalog'], item: string) => {
  if (TOOL_USES[item]) return TOOL_USES[item];
  if (goodKind(catalog, item) === 'meal') return `Feeds citizens, ${catalog.food_per_member_day} each a day`;
  const facts = itemFacts(catalog, item);
  const uses = facts.makes.map((entry) => pluralName(catalog, entry.item));
  if (facts.buildings.amount) uses.push('buildings');
  // A long list of weapons would crowd out the rest, so it is summed up. The details list every one.
  if (facts.arms.length > 3) {
    if (facts.arms.some((name) => catalog.units[name])) uses.push('weapons');
    if (facts.arms.some((name) => catalog.defenses[name])) uses.push('defenses');
  } else uses.push(...facts.arms.map((name) => pluralName(catalog, name)));
  return uses.length ? `Used for ${listText(uses)}` : 'Traded in the Marketplace';
};

// How long the meals in the food store feed every citizen, in days
export const mealDays = (state: TribesState, tribe: Tribe) => {
  const daily = tribe.members.length * state.catalog.food_per_member_day;
  return daily > 0 ? Math.max(0, tribe.food ?? 0) / daily : null;
};

export const daysText = (days: number) => {
  if (days <= 0) return 'none left';
  if (days < 1) return 'under a day';
  const whole = Math.floor(days);
  return `${whole === days ? '' : 'about '}${whole} ${whole === 1 ? 'day' : 'days'}`;
};

// TNB held in open buy orders. Buy orders reserve TNB, never storage.
export const buyOrderEscrow = (state: TribesState, tribe?: Tribe) =>
  state.listings
    .filter((listing) => listing.kind === 'buy' && listing.quantity > 0)
    .reduce(
      (held, listing) => {
        const amount = listing.quantity * listing.price;
        if (listing.account === 'personal' && state.viewer && listing.user_id === state.viewer.id)
          return {...held, wallet: held.wallet + amount};
        if (listing.account === 'tribe' && tribe && listing.tribe_id === tribe.id)
          return {...held, treasury: held.treasury + amount};
        return held;
      },
      {treasury: 0, wallet: 0},
    );

export const fullness = (store: StoreSummary) => {
  if (store.capacity > 0 && store.used >= store.capacity) return 'full';
  return store.capacity > 0 && store.used / store.capacity >= 0.85 ? 'high' : 'ok';
};

// The meals a pack holds free to move. Citizens eat only from the food store, so these feed no one.
export const packMeals = (list: Good[]) =>
  list.filter((good) => good.kind === 'meal').reduce((sum, good) => sum + good.pack, 0);

// Where a player makes room in their pack: the country's store that takes the most of what the pack holds, opened on
// the map beside the pack. A player with no country, or with nothing in their pack a store takes, gets the Inventory
// page, which shows the pack.
export const packStep = (state: TribesState, tribe?: Tribe) => {
  const held: Record<TribesStore, number> = {food_store: 0, warehouse: 0};
  goods(state, tribe).forEach((good) => {
    held[good.store] += good.pack;
  });
  const store: TribesStore = held.food_store > held.warehouse ? 'food_store' : 'warehouse';
  return held[store] && tribe?.sites?.[store]
    ? {section: siteLink(tribe, store), text: `Open the ${PLACE_NAMES[store].toLowerCase()}`}
    : {section: 'inventory', text: 'Open inventory'};
};

// The level of the country's warehouse or food store, and what its levels hold. All of a store's room comes from its
// level, so the first level holds whatever the levels above it do not account for: more than the others in a food
// store whose country began with many citizens.
export const storeLevel = (state: TribesState, tribe: Tribe | undefined, store: TribesStore): StoreLevel | null => {
  const each = state.catalog.store_room?.[store];
  const room = tribe?.storage?.[store === 'food_store' ? 'food' : 'materials'];
  const site = tribe?.sites?.[store];
  if (!each || !room || !site) return null;
  return {
    each,
    first: Math.max(each, room.capacity - each * (site.level - 1)),
    level: site.level,
    max: state.catalog.max_building_level,
    plotId: site.plot_id,
    upgrading: site.status === 'upgrading',
  };
};

// "Level 2 of 5. Each level holds 1,000 spaces."
export const levelText = ({each, first, level, max, upgrading}: StoreLevel) => {
  const reached = `Level ${count(level)} of ${count(max)}${upgrading ? ', being upgraded' : ''}.`;
  return first > each
    ? `${reached} The first level holds ${count(first)} spaces and each further level ${count(each)}.`
    : `${reached} Each level holds ${count(each)} spaces.`;
};

// What waits in the finished production buildings that feed a store. A building that holds all it can has stopped.
export const waitingOutput = (tribe: Tribe | undefined, store: TribesStore): Waiting => {
  const feeders = (tribe?.output ?? []).filter((entry) => entry.store === store);
  const waiting = feeders.filter((entry) => entry.stored > 0);
  return {
    buildings: waiting.length,
    feeders: feeders.length,
    full: waiting.filter((entry) => entry.stored >= entry.capacity).length,
    goods: waiting.reduce((sum, entry) => sum + entry.stored, 0),
  };
};

// What collecting from every building that feeds a store would find: what waits there, and why nothing can be
// collected when that is so. Collecting takes what fits, the fullest building first, and leaves the rest.
export const collectOffer = (tribe: Tribe | undefined, store: TribesStore, free: number): CollectOffer => {
  const name = PLACE_NAMES[store].toLowerCase();
  const {buildings, feeders, full, goods: amount} = waitingOutput(tribe, store);
  if (!feeders)
    return {
      blocked: `No ${store === 'food_store' ? 'farm or dock' : 'production building'} feeds the ${name} yet.`,
      waiting: '',
    };
  if (!amount)
    return {
      blocked: `Nothing waits in ${feeders === 1 ? 'its one building' : `its ${count(feeders)} buildings`} yet.`,
      waiting: '',
    };
  let stopped = '';
  if (full) stopped = ` ${count(full)} ${full === 1 ? 'is full and has' : 'are full and have'} stopped.`;
  if (full && buildings === 1) stopped = ' It is full and has stopped.';
  const places = plural(buildings, 'building');
  const waiting = `${plural(amount, 'good')} ${amount === 1 ? 'waits' : 'wait'} in ${places}.${stopped}`;
  if (!free) return {blocked: `The ${name} has no room for them.`, waiting};
  return {blocked: null, waiting: amount > free ? `${waiting} The ${name} has room for ${count(free)}.` : waiting};
};

// The other side of the player's own storage: goods in the pack go to the country, and the country's go to the pack
export const otherSide = (side: Side): Side => (side === 'pack' ? 'country' : 'pack');

// How much of a stack moves, as a button says it: "all 5 timber", "1 axe", or "3 of 5 timber" when only part fits
export const moveAmount = (item: string, quantity: number, available: number) => {
  if (quantity < available) return `${count(quantity)} of ${goodsName(item, available)}`;
  return quantity === 1 ? goodsName(item, 1) : `all ${goodsName(item, quantity)}`;
};

// A move between the player's pack and their country's storage: how many are free to move, how much room the other
// side has, and the most that can move now
export const ownMove = (state: TribesState, tribe: Tribe | undefined, good: Good, from: Side) => {
  const available = stackCounts(good, from).free;
  const room = availableRoom(state, tribe, from === 'pack' ? 'tribe' : 'personal', good.item);
  return {available, limit: Math.min(available, room), room};
};

// The level of the player's pack and what the next one costs: the catalog's price once for each level the pack
// already has. Null for a spectator, and when the server has no pack levels.
export const packLevel = (state: TribesState): PackLevel | null => {
  const {max_pack_level: max, pack_level_room: each, pack_upgrade: price} = state.catalog;
  if (!state.viewer || !max || !each || !price) return null;
  const level = state.viewer.pack_level ?? 1;
  const cost = Object.entries(price).map(([item, amount]): [string, number] => [item, amount * level]);
  return {cost: level < max ? cost : [], each, level, max};
};

// "Level 2 of 5. Each level adds 50 spaces."
export const packLevelText = ({each, level, max}: PackLevel) =>
  level < max
    ? `Level ${count(level)} of ${count(max)}. Each level adds ${count(each)} spaces.`
    : `Level ${count(level)} of ${count(max)}. Your pack is as big as a pack gets.`;

// "10 leather", "10 leather and 5 lumber"
export const costText = (cost: [string, number][]) => listText(cost.map(([item, amount]) => goodsName(item, amount)));

// The country store, or stores, that keep the goods a price is paid in
export const costStore = (catalog: TribesState['catalog'], cost: [string, number][]) => {
  const food = cost.map(([item]) => isFood(catalog, item));
  if (food.every(Boolean)) return 'food store';
  return food.some(Boolean) ? 'warehouse and food store' : 'warehouse';
};

// Whether the next level of the pack can be paid for now, and from where. The whole price comes from one place, as
// the materials of all work do: the player's own pack when it holds enough, otherwise their country's storage. When
// neither holds enough, the offer says what each has toward the price.
export const packOffer = (state: TribesState, tribe: Tribe | undefined, pack: PackLevel): PackOffer => {
  const held = (inventory?: Record<string, number> | null) =>
    !!inventory && pack.cost.every(([item, amount]) => (inventory[item] ?? 0) >= amount);
  if (held(state.viewer?.inventory)) return {blocked: null, source: 'personal'};
  if (held(tribe?.inventory)) return {blocked: null, source: 'tribe'};
  const have = (inventory?: Record<string, number> | null) =>
    listText(pack.cost.map(([item]) => goodsName(item, Math.max(0, inventory?.[item] ?? 0))));
  const pocket = `Your pack has ${have(state.viewer?.inventory)}`;
  return {
    blocked: tribe?.inventory
      ? `${pocket} and the ${costStore(state.catalog, pack.cost)} has ${have(tribe.inventory)}.`
      : `${pocket}.`,
    source: null,
  };
};

// How many pockets a pack shows for the goods it holds: always full rows, with spare pockets left over. A pack that
// was upgraded shows a row more for each level, so a bigger pack looks bigger.
export const pocketCount = (stacks: number, level = 1) => {
  const pockets = POCKETS + POCKETS_PER_LEVEL * (Math.max(1, level) - 1);
  return Math.max(pockets, Math.ceil(stacks / POCKETS) * POCKETS);
};

export const stackKey = (stack: Stack) => `${stack.side}:${stack.item}`;

// The server's transfer_items action: a pack is "personal" storage and a warehouse or food store is "tribe" storage
export const transferData = ({
  from,
  item,
  quantity,
  recipient,
  to,
}: {
  from: Side;
  item: string;
  quantity: number;
  recipient?: number | null;
  to: Destination;
}): TribesActionData => {
  const data: TribesActionData = {
    destination: to === 'pack' ? 'personal' : 'tribe',
    item,
    quantity,
    source: from === 'pack' ? 'personal' : 'tribe',
  };
  if (to === 'abroad') data.recipient_tribe_id = recipient ?? null;
  return data;
};

// Why the player cannot move goods or TNB right now, or null when they can
export const closedReason = (state: TribesState, tribe: Tribe | undefined, canPlay: boolean, now: number) => {
  if (canPlay) return null;
  if (!state.viewer) return 'Sign in to see your pack and move goods.';
  if (state.tournament.status === 'finished') return 'This tournament is over. Goods are shown as it ended.';
  if (state.tournament.status === 'upcoming') return 'Goods and TNB start moving when the tournament begins.';
  if (now >= Date.parse(state.tournament.ends_at))
    return 'The final battle cutoff has passed. Goods and TNB can no longer move.';
  if (!tribe) return 'Join a country to move goods or TNB. Your pack stays with you.';
  return 'Moving goods is closed right now.';
};
