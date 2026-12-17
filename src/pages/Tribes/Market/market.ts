// What the Marketplace works out from the snapshot: which listings a player sees and in what order, who stands behind
// each, what a weapon listing says about its weapon, and every rule the server applies to an order that the page can
// already check. The server stays the judge of every trade.

import {Tribe, TribesAccount, TribesListing, TribesState} from 'types/tribes';

import {count, goodsPlace, label, sentenceStart} from '../common';
import {availableRoom} from '../economy';
import {strength} from '../Military/model';
import {placeName} from '../places';

export type Category = 'all' | 'food' | 'raw' | 'refined' | 'tools' | 'weapons';
export type Sort = 'available' | 'item' | 'newest' | 'price-high' | 'price-low';
// The listing tabs, what every good last sold for, and the log of trades already made
export type View = 'log' | 'mine' | 'prices' | 'sale' | 'wanted';

export interface OrderLine {
  listing: TribesListing;
  quantity: number;
}

export const CATEGORIES: {id: Category; text: string}[] = [
  {id: 'all', text: 'All goods'},
  {id: 'raw', text: 'Raw'},
  {id: 'refined', text: 'Refined'},
  {id: 'food', text: 'Food'},
  {id: 'tools', text: 'Tools'},
  {id: 'weapons', text: 'Weapons'},
];

export const SORTS: {id: Sort; text: string}[] = [
  {id: 'item', text: 'Item'},
  {id: 'price-low', text: 'Lowest price'},
  {id: 'price-high', text: 'Highest price'},
  {id: 'available', text: 'Most available'},
  {id: 'newest', text: 'Newest'},
];

// Where TNB sits for each side of a trade, written the way players read it in a sentence. Goods sit in a pack or in
// the country building that keeps them, which `goodsPlace` names.
export const PLACES = {
  tnb: {personal: 'your wallet', tribe: 'the treasury'},
};

const STORES: Record<string, string> = {food: 'The food store', materials: 'The warehouse', pack: 'Your pack'};

// Weapons are the only things on the market that stand on a plot. Defenses are never sold.
export const isWeapon = (state: TribesState, item: string) => !!state.catalog.units[item];

export const inCategory = (state: TribesState, item: string, category: Category) => {
  const {catalog} = state;
  if (category === 'all') return true;
  if (category === 'weapons') return isWeapon(state, item);
  if (category === 'food') return catalog.food_items.includes(item);
  if (category === 'tools') return item === 'axe' || item === 'pickaxe';
  if (isWeapon(state, item) || item === 'axe' || item === 'pickaxe') return false;
  // Everything that is crafted from something else is refined; everything gathered from the land is raw
  return category === 'refined' ? !!catalog.recipes[item] : !catalog.recipes[item];
};

// The country a player belongs to right now. A personal listing keeps the country its owner had when they listed it,
// so the current membership is what tells a buyer where the seller lives today.
export const homeCountry = (state: TribesState, userId: number | null) =>
  userId === null ? undefined : state.tribes.find((tribe) => tribe.members.some((member) => member.id === userId));

export const playerName = (state: TribesState, userId: number) =>
  state.tribes.flatMap((tribe) => tribe.members).find((member) => member.id === userId)?.username ?? `Player ${userId}`;

// Who stands behind a listing: the world's opening stock, a country's shared stores or one player's own
export const party = (state: TribesState, listing: TribesListing) => {
  if (listing.user_id === null) return {country: undefined, kind: 'market' as const, name: 'Opening market'};
  if (listing.account === 'tribe') {
    const country = state.tribes.find((tribe) => tribe.id === listing.tribe_id);
    return {country, kind: 'country' as const, name: country?.name ?? 'A country'};
  }
  return {
    country: homeCountry(state, listing.user_id),
    kind: 'player' as const,
    name: playerName(state, listing.user_id),
  };
};

export const matches = (state: TribesState, listing: TribesListing, query: string) => {
  const text = query.trim().toLowerCase();
  if (!text) return true;
  const who = party(state, listing);
  const words = [label(listing.item), who.name, who.country?.name ?? ''];
  if (listing.user_id !== null) words.push(playerName(state, listing.user_id));
  return words.some((word) => word.toLowerCase().includes(text));
};

// Listings of one item sit together in the order the game lists its items, with the best offer first: the cheapest
// to buy, or the best paid to supply. Ties fall back to the oldest listing so rows never jump between polls.
export const sortListings = (listings: TribesListing[], sort: Sort, items: string[]) => {
  const position = (listing: TribesListing) =>
    items.includes(listing.item) ? items.indexOf(listing.item) : items.length;
  const best = (a: TribesListing, b: TribesListing) => (a.kind === 'buy' ? b.price - a.price : a.price - b.price);
  return [...listings].sort((a, b) => {
    let order = 0;
    if (sort === 'item') order = position(a) - position(b) || best(a, b);
    if (sort === 'price-low') order = a.price - b.price;
    if (sort === 'price-high') order = b.price - a.price;
    if (sort === 'available') order = b.quantity - a.quantity;
    if (sort === 'newest') order = b.id - a.id;
    return order || a.id - b.id;
  });
};

// Listings a player may never fill: their own, and their country's
export const isOwn = (state: TribesState, tribe: Tribe | undefined, listing: TribesListing) =>
  (listing.user_id !== null && listing.user_id === state.viewer?.id) ||
  (listing.account === 'tribe' && listing.tribe_id !== null && listing.tribe_id === tribe?.id);

// Listings shown under "My listings": the player's personal ones, wherever they live now, and every listing that
// belongs to their current country, including the ones only the leader may cancel
export const isManaged = (state: TribesState, tribe: Tribe | undefined, listing: TribesListing) =>
  listing.account === 'personal'
    ? listing.user_id !== null && listing.user_id === state.viewer?.id
    : state.viewer?.has_asset_access !== false && listing.user_id !== null && !!tribe && listing.tribe_id === tribe.id;

export const holdings = (state: TribesState, tribe: Tribe | undefined, account: TribesAccount) =>
  (account === 'personal' ? state.viewer?.inventory : tribe?.inventory) ?? {};

export const funds = (state: TribesState, tribe: Tribe | undefined, account: TribesAccount) =>
  (account === 'personal' ? state.viewer?.wallet_balance : tribe?.treasury) ?? 0;

// "12 iron ingot and 5 stone", or "12 iron ingot, 5 stone and 2 more" for a longer order
export const describeGoods = (lines: OrderLine[]) => {
  const totals = new Map<string, number>();
  lines.forEach(({listing, quantity}) => totals.set(listing.item, (totals.get(listing.item) ?? 0) + quantity));
  const parts = Array.from(totals, ([item, quantity]) => `${count(quantity)} ${label(item).toLowerCase()}`);
  if (parts.length > 3) return `${parts.slice(0, 2).join(', ')} and ${parts.length - 2} more goods`;
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}` : (parts[0] ?? '');
};

export interface OrderCheck {
  blockerReason?: 'insufficient_materials' | 'pack_full';
  // The reason the order cannot be sent yet, in words the player can act on
  problem: string;
  // TNB the paying account lacks, which another account might cover
  short: number;
  total: number;
}

// Every rule the server applies to a whole order that the page can already see: listings that shrank, goods the
// seller does not hold, TNB the payer lacks and storage the goods will need. The server stays the judge.
export const checkOrder = (
  state: TribesState,
  tribe: Tribe | undefined,
  account: TribesAccount,
  lines: OrderLine[],
): OrderCheck => {
  const total = lines.reduce((sum, {listing, quantity}) => sum + listing.price * quantity, 0);
  const result = {problem: '', short: 0, total};
  // Another player can fill part of a listing between two looks at the market
  const shrunk = lines.find(({listing, quantity}) => quantity > listing.quantity);
  if (shrunk) {
    const left = `${count(shrunk.listing.quantity)} ${label(shrunk.listing.item).toLowerCase()}`;
    return {
      ...result,
      problem:
        shrunk.listing.kind === 'sell'
          ? `A listing in your order now has only ${left} left. Lower that line to continue.`
          : `A request in your order now wants only ${left}. Lower that line to continue.`,
    };
  }
  const selling = lines.some(({listing}) => listing.kind === 'buy');
  if (selling) {
    const needed = new Map<string, number>();
    lines.forEach(({listing, quantity}) => needed.set(listing.item, (needed.get(listing.item) ?? 0) + quantity));
    const held = holdings(state, tribe, account);
    const lacking = Array.from(needed).find(([item, quantity]) => quantity > (held[item] ?? 0));
    if (lacking) {
      const [item] = lacking;
      const name = label(item).toLowerCase();
      return {
        ...result,
        blockerReason: 'insufficient_materials',
        problem: held[item]
          ? `${sentenceStart(goodsPlace(state.catalog, account, item))} holds only ${count(held[item])} ${name}.`
          : `There is no ${name} in ${goodsPlace(state.catalog, account, item)}.`,
      };
    }
    return result;
  }
  const available = funds(state, tribe, account);
  if (total > available)
    return {
      ...result,
      problem: `This order costs ${count(total - available)} TNB more than ${PLACES.tnb[account]} holds.`,
      short: total - available,
    };
  // Bought goods land in the pack, or in the warehouse or food store by what they are. A weapon goes on a plot.
  const needed = new Map<string, {item: string; quantity: number}>();
  lines
    .filter(({listing}) => !isWeapon(state, listing.item))
    .forEach(({listing, quantity}) => {
      const food = state.catalog.food_items.includes(listing.item);
      let store = food ? 'food' : 'materials';
      if (account === 'personal') store = 'pack';
      needed.set(store, {item: listing.item, quantity: quantity + (needed.get(store)?.quantity ?? 0)});
    });
  const full = Array.from(needed).find(([, {item, quantity}]) => quantity > availableRoom(state, tribe, account, item));
  if (full) {
    const [store, {item, quantity}] = full;
    const room = availableRoom(state, tribe, account, item);
    return {
      ...result,
      ...(store === 'pack' ? {blockerReason: 'pack_full' as const} : {}),
      problem: room
        ? `${STORES[store]} has room for ${count(room)} more ${room === 1 ? 'good' : 'goods'}; this order brings ${count(quantity)}.`
        : `${STORES[store]} is full.`,
    };
  }
  return result;
};

// The cheapest offer and the best paid request for an item, to help a player price their own listing
export const priceGuide = (state: TribesState, item: string) => {
  const open = state.listings.filter((listing) => listing.quantity > 0 && listing.item === item);
  const offers = open.filter((listing) => listing.kind === 'sell').map((listing) => listing.price);
  const requests = open.filter((listing) => listing.kind === 'buy').map((listing) => listing.price);
  return {
    offer: offers.length ? Math.min(...offers) : null,
    request: requests.length ? Math.max(...requests) : null,
  };
};

// Health and ammunition remain with a weapon through a trade.
export const weaponFacts = (state: TribesState, tribe: Tribe | undefined, listing: TribesListing) => {
  const unit = state.units.find((entry) => entry.id === listing.unit_id);
  const plot = unit && state.plots.find((entry) => entry.id === unit.plot_id);
  const maximum = unit?.max_health ?? state.catalog.units[listing.item]?.damage;
  const health = unit
    ? `${unit.health ?? maximum}/${maximum} health · ${unit.armed === false ? 'Needs ammunition' : 'Armed'}`
    : '';
  const worth = [
    strength(state.catalog, listing.item),
    health,
    unit?.targeted ? 'Under attack: cannot be bought yet' : '',
  ]
    .filter(Boolean)
    .join(' · ');
  return unit && plot && unit.tribe_id === tribe?.id
    ? `${worth} · ${placeName(state, plot)}, tile ${unit.x + 1}, ${unit.y + 1}`
    : worth;
};
