import {Tribe, TribesAccount, TribesListing, TribesState} from 'types/tribes';

export const availableRoom = (state: TribesState, tribe: Tribe | undefined, account: TribesAccount, item: string) => {
  const store =
    account === 'personal'
      ? state.viewer?.storage
      : tribe?.storage?.[state.catalog.food_items.includes(item) ? 'food' : 'materials'];
  return store ? Math.max(0, store.capacity - store.used) : 0;
};

export const canCancelListing = (state: TribesState, listing: TribesListing) => {
  if (!state.viewer) return false;
  if (listing.account === 'personal') return listing.user_id === state.viewer.id;
  if (state.viewer.has_asset_access === false) return false;
  const country = state.tribes.find((entry) => entry.id === state.viewer?.tribe_id);
  if (!country || country.id !== listing.tribe_id) return false;
  // A weapon belongs to the country and only its leader sells it, so only its leader takes it off the market
  return !state.catalog.units[listing.item] || country.leader_id === state.viewer.id;
};
