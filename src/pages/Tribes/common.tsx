import {FormEvent, ReactNode} from 'react';

import {
  Tribe,
  TribesAccount,
  TribesAction,
  TribesActionData,
  TribesPlot,
  TribesSiteName,
  TribesState,
  TribesStore,
} from 'types/tribes';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import ItemIcon from './art/ItemIcon';
import * as S from './Styles';

export const label = (value: string) =>
  value === 'quarry_building' ? 'Quarry' : value.replace(/_/g, ' ').replace(/^./, (char) => char.toUpperCase());
export const count = (value: number | null | undefined) => (value ?? 0).toLocaleString();
// Whole units, as goods are counted everywhere else. The server keeps what is in the ground, and what a gather is
// expected to bring, to a fraction of a unit; what is left of a unit is not shown.
export const whole = (value: number | null | undefined) => count(Math.floor((value ?? 0) + 1e-6));
// "1 tribe" but "2 tribes": counts are shown all over the game and a lone item reads wrong in the plural
export const plural = (value: number, noun: string) => `${count(value)} ${noun}${value === 1 ? '' : 's'}`;
export const date = (value: string) => new Date(value).toLocaleString([], {dateStyle: 'medium', timeStyle: 'short'});
export const time = (value: string) => new Date(value).toLocaleTimeString([], {hour: 'numeric', minute: '2-digit'});
export const day = (value: string) => new Date(value).toLocaleDateString([], {day: 'numeric', month: 'short'});
const midnight = (value: number | string) => new Date(value).setHours(0, 0, 0, 0);
// The heading over one day of a log: "Today", "Yesterday", or the date
export const dayName = (value: string, now: number) => {
  const days = Math.round((midnight(now) - midnight(value)) / 86400000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return new Date(value).toLocaleDateString([], {day: 'numeric', month: 'short', weekday: 'short'});
};
export const duration = (seconds: number, showSeconds = false) => {
  if (showSeconds) {
    const total = Math.max(0, Math.ceil(seconds));
    const days = Math.floor(total / 86400);
    const hours = Math.floor((total % 86400) / 3600);
    return [
      days ? `${days}d` : '',
      days || hours ? `${hours}h` : '',
      `${Math.floor((total % 3600) / 60)}m`,
      `${total % 60}s`,
    ]
      .filter(Boolean)
      .join(' ');
  }
  const minutes = Math.max(0, Math.ceil(seconds / 60));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d ${hours % 24}h`;
};
// A plot by its terrain and coordinates. The viewer's own country's plots have names: see `placeName` in places.ts.
export const plotName = (plot: Pick<TribesPlot, 'terrain' | 'x' | 'y'>) =>
  `${label(plot.terrain)} (${plot.x + 1}, ${plot.y + 1})`;
export const tribeName = (state: TribesState, id: number | null | undefined) =>
  state.tribes.find((tribe) => tribe.id === id)?.name ?? 'Unassigned';
// Only citizens with access to shared assets eat from the food store and share the final treasury.
export const participatingCitizens = (tribe: Tribe) =>
  tribe.members.filter((member) => member.has_asset_access !== false).length;
export const memberName = (state: TribesState, id: number) =>
  state.tribes.flatMap((tribe) => tribe.members).find((member) => member.id === id)?.username ?? `Player ${id}`;
// A citizen's own picture. The viewer's comes with the viewer, so it is found for a player with no country too.
export const memberAvatar = (state: TribesState, id: number) =>
  state.tribes.flatMap((tribe) => tribe.members).find((member) => member.id === id)?.avatar ??
  (state.viewer?.id === id ? state.viewer.avatar : undefined);
export const sum = (inventory: Record<string, number> | null | undefined) =>
  Object.values(inventory ?? {}).reduce((total, value) => total + value, 0);
// Chebyshev distance: diagonals count as one step, exactly like the server's range and adjacency rules
export const distance = (a: {x: number; y: number}, b: {x: number; y: number}) =>
  Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// What a whole-number field holds while it is being typed in: nothing at all, or a number from 1 up to the most
// allowed. Returning an empty string for an empty field is what lets a player clear it and type a new amount.
export const wholeNumber = (text: string, max = 1000000000) => {
  const value = Math.floor(Number(text));
  return text === '' || !(value >= 1) ? '' : String(Math.min(max, value));
};

// The furnace and the workshop: a country has at most one of each, and their recipes are worked at them
export const isFacility = (catalog: TribesState['catalog'], item: string) =>
  (catalog.facilities ?? ['furnace', 'workshop']).includes(item) && !!catalog.buildings[item];

// The warehouse, the food store, the treasury, the shipping depot, the marketplace and the town hall: every country
// has one of each on its capital from kickoff. They cannot be built or demolished.
export const isTown = (catalog: TribesState['catalog'], item: string) =>
  (catalog.town ?? ['warehouse', 'food_store', 'treasury']).includes(item);

// Whether a building has levels to show and to upgrade through. The treasury, the shipping depot, the marketplace and
// the town hall stay as they were founded.
export const hasLevels = (catalog: TribesState['catalog'], item: string) =>
  !!catalog.buildings[item] && !(catalog.unlevelled ?? ['treasury']).includes(item);

// The warehouse and the food store: the two town buildings that keep goods
export const isStore = (item: string): item is TribesStore => item === 'food_store' || item === 'warehouse';

// The way to one of the country's own buildings from another page: the map on the plot it stands on, with the building
// open under it. `query` adds what the building should open with. A country without that building gets the map.
export const siteLink = (tribe: Tribe | undefined, name: TribesSiteName, query = '') => {
  const site = tribe?.sites?.[name];
  return site ? `world?plot=${site.plot_id}&place=${name}${query}` : 'world';
};

// The way to the town hall, where a country votes, sees its citizens and invites others. `query` adds what it
// should open with. A country without one, as before kickoff, has all of that on the Countries page.
export const hallLink = (tribe: Tribe | undefined, query = '') => {
  if (tribe?.sites?.town_hall) return siteLink(tribe, 'town_hall', query);
  return query ? `rosters?${query.slice(1)}` : 'rosters';
};

// The way to the market: the marketplace of the player's own country, or of any country for someone without one,
// since every marketplace opens the same market. A game with no marketplace standing, as one that ended before they
// were founded, keeps the market on a page of its own.
export const marketLink = (state: TribesState, tribe: Tribe | undefined) => {
  if (tribe?.sites?.marketplace) return siteLink(tribe, 'marketplace');
  const plot = state.plots.find((entry) => entry.buildings.includes('marketplace'));
  return plot ? `world?plot=${plot.id}&place=marketplace` : 'market';
};

// Whether something is built on a tile, as buildings, defenses and weapons are, rather than crafted into a pack or
// a country store
export const isPlaced = (catalog: TribesState['catalog'], item: string) =>
  !!catalog.buildings[item] || !!catalog.units[item] || catalog.defenses[item] !== undefined;

// The country store that keeps a good: food goes to the food store and everything else to the warehouse
export const storeOf = (catalog: TribesState['catalog'], item: string): TribesStore =>
  catalog.food_items.includes(item) ? 'food_store' : 'warehouse';

// "The warehouse", to start a sentence with a place
export const sentenceStart = (text: string) => text.replace(/^./, (char) => char.toUpperCase());

// The country building, or buildings, that keep the listed goods, as a sentence names them after "the": "warehouse",
// "food store", or "warehouse and food store" for a mix of food and other goods
export const storesOf = (catalog: TribesState['catalog'], items: string[]) => {
  const food = items.map((item) => storeOf(catalog, item) === 'food_store');
  if (food.length && food.every(Boolean)) return 'food store';
  return food.some(Boolean) ? 'warehouse and food store' : 'warehouse';
};

// Where goods are kept, as a sentence names it: "your pack", or the country's "the warehouse" or "the food store"
export const goodsPlace = (catalog: TribesState['catalog'], account: TribesAccount, items: string | string[]) =>
  account === 'personal' ? 'your pack' : `the ${storesOf(catalog, [items].flat())}`;

// The country's side of a choice between places for goods: the building that keeps them, named and pictured. The
// player's own side is always their pack.
export const countryStore = (catalog: TribesState['catalog'], items: string[]) => {
  const name = storesOf(catalog, items);
  return {icon: name === 'food store' ? 'food_store' : 'warehouse', text: sentenceStart(name)};
};

export const ITEM_NOTES: Record<string, string> = {
  axe: 'Speeds up timber gathering while carried in your pack. Listed tools do not help.',
  pickaxe: 'Speeds up ore, coal and stone gathering while carried in your pack.',
  bread: 'A meal, made by hand from four wheat. Citizens eat only the meals kept in the food store.',
  smoked_fish: 'A meal, made by hand from four fish. Citizens eat only the meals kept in the food store.',
  house: 'A permanent home. Houses do not limit citizenship and cannot be demolished.',
  oil: 'A finite resource for fire throwers, bombards and war galleys.',
};

const NUMBER_FIELDS = new Set(['hours', 'keep', 'plot_id', 'price', 'quantity', 'unit_id']);

export const ActionForm = ({
  act,
  action,
  children,
  disabled,
  fixed = {},
  onSuccess,
  submit,
  submitDisabled,
  transform,
}: {
  act: TribesAction;
  action: string;
  children: ReactNode;
  disabled: boolean;
  fixed?: TribesActionData;
  onSuccess: () => void;
  submit: string;
  // Keep form controls usable when a choice can resolve the blocker, such as choosing another materials source.
  submitDisabled?: boolean;
  transform?: (data: TribesActionData) => TribesActionData;
}) => {
  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disabled) {
      captureGameplayEvent('game_action_blocked', 'tribes', {action, reason: 'permission_denied'});
      return;
    }
    if (submitDisabled) {
      captureGameplayEvent('game_action_blocked', 'tribes', {action, reason: 'validation'});
      return;
    }
    const form = event.currentTarget;
    // Fields start empty, so a submit that slipped past the browser's own check must not send a blank amount
    if (!form.checkValidity()) {
      captureGameplayEvent('game_action_blocked', 'tribes', {action, reason: 'validation'});
      form.reportValidity();
      return;
    }
    const data: TribesActionData = {};
    new FormData(form).forEach((value, key) => {
      if (typeof value !== 'string') return;
      if (NUMBER_FIELDS.has(key)) data[key] = value === '' ? null : Number(value);
      else data[key] = value;
    });
    const success = await act(action, {...(transform ? transform(data) : data), ...fixed});
    if (success) onSuccess();
  };
  return (
    <S.Form onSubmit={handleSubmit}>
      <S.Fieldset disabled={disabled}>
        {children}
        <S.Button $block disabled={disabled || submitDisabled} type="submit">
          {submit}
        </S.Button>
      </S.Fieldset>
    </S.Form>
  );
};

// Goods go in the pack or the country's stores. TNB goes in the wallet or treasury.
export const ACCOUNTS = {
  goods: {personal: {icon: 'pack', text: 'My pack'}, tribe: {icon: 'warehouse', text: 'Warehouse'}},
  tnb: {personal: {icon: 'tnb', text: 'My wallet'}, tribe: {icon: 'treasury', text: 'Treasury'}},
};

// Every economic action names the place it uses. The player's own is always on the left, the tribe's on the right.
export const AccountField = ({
  country,
  label: text,
  mode,
  name = 'account',
  onChange,
  value,
}: {
  // The country's place when it is not the usual one, such as the food store
  country?: {icon: string; text: string};
  label: string;
  mode: keyof typeof ACCOUNTS;
  name?: string;
  onChange: (account: TribesAccount) => void;
  value: TribesAccount;
}) => (
  <S.FieldGroup aria-label={text} role="radiogroup">
    {text}
    <S.Segmented $adaptive>
      {(['personal', 'tribe'] as const).map((account) => {
        const place = account === 'tribe' && country ? country : ACCOUNTS[mode][account];
        return (
          <S.Segment key={account}>
            <input
              checked={value === account}
              name={name}
              onChange={() => onChange(account)}
              type="radio"
              value={account}
            />
            <span>
              <ItemIcon item={place.icon} size={18} />
              {place.text}
            </span>
          </S.Segment>
        );
      })}
    </S.Segmented>
  </S.FieldGroup>
);

export const ownedPlots = (state: TribesState, tribe?: Tribe) =>
  tribe ? state.plots.filter((plot) => plot.tribe_id === tribe.id) : [];
