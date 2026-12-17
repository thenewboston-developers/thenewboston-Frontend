// What the job board works out from the snapshot: who stands behind a job, what a delivery pays, which jobs a player
// manages, and every rule the server applies to posting, delivering and taking down that the page can already check.
// The server stays the judge of each of them.

import {Tribe, TribesAccount, TribesContract, TribesContractLine, TribesContractOrder, TribesState} from 'types/tribes';

import {count, goodsPlace, label, plural, sentenceStart} from '../common';
import {funds, holdings, homeCountry, PLACES} from '../Market/market';

export type View = 'closed' | 'mine' | 'open';

// A line of the form that posts a job. Its numbers are kept as typed, so a field can stand empty.
export interface Draft {
  item: string;
  key: number;
  quantity: string;
  reward: string;
}

// What the server allows when it does not say: kinds of goods in one job, open jobs per player, letters in a name
const LIMITS = {max_lines: 5, max_open: 20, title_length: 60};

export const limits = (state: TribesState) => state.catalog.contracts ?? LIMITS;

export const contracts = (state: TribesState) => state.contracts ?? [];

export const isOpen = (contract: TribesContract) => contract.status === 'open';

// How many of a job's goods have not arrived yet
export const left = (line: TribesContractLine) => line.quantity - line.delivered;

// The TNB a job still holds for goods that have not arrived
export const unpaid = (contract: TribesContract) => (isOpen(contract) ? contract.reward - contract.paid : 0);

// What delivering this many more of a job's goods pays. TNB has no fractions, so a job pays the earned share of its
// reward rounded down, less what it has paid already, and the delivery that completes the goods is paid the rest.
export const payment = (line: TribesContractLine, quantity: number) =>
  Math.floor((line.reward * (line.delivered + quantity)) / line.quantity) - line.paid;

// The smallest delivery of a job's goods that earns at least 1 TNB
export const least = (line: TribesContractLine) =>
  Math.ceil(((line.paid + 1) * line.quantity) / line.reward) - line.delivered;

// Who posted a job: a country's government, which pays from its treasury, or a player, who pays from their own
// wallet. A player's job shows the country they belong to now.
export const poster = (state: TribesState, contract: TribesContract) => {
  if (contract.account === 'tribe') {
    const country = state.tribes.find((tribe) => tribe.id === contract.tribe_id);
    return {country, kind: 'country' as const, name: `${country?.name ?? 'A country'} government`};
  }
  return {country: homeCountry(state, contract.user_id), kind: 'player' as const, name: contract.username};
};

// The jobs shown under "My jobs": the player's own, wherever they live now, and every job of their current country
export const isManaged = (state: TribesState, tribe: Tribe | undefined, contract: TribesContract) =>
  contract.account === 'personal'
    ? contract.user_id === state.viewer?.id
    : !!state.viewer && state.viewer.has_asset_access !== false && !!tribe && contract.tribe_id === tribe.id;

// A player takes down their own job, and shared access allows managing jobs of their country
export const canCancel = (state: TribesState, tribe: Tribe | undefined, contract: TribesContract) =>
  isOpen(contract) && isManaged(state, tribe, contract);

// The places a player may deliver from. Nobody fills their own job. A country's own stores cannot fill its own job,
// but its citizens may work for it from their packs.
export const sources = (state: TribesState, tribe: Tribe | undefined, contract: TribesContract): TribesAccount[] => {
  if (!state.viewer || !tribe) return [];
  if (contract.account === 'personal' && contract.user_id === state.viewer.id) return [];
  if (state.viewer.has_asset_access === false) return ['personal'];
  if (contract.account === 'personal') return ['personal', 'tribe'];
  return contract.tribe_id === tribe.id ? ['personal'] : ['personal', 'tribe'];
};

// The open jobs come newest first, and the closed ones in the order they closed, the latest first
export const sortContracts = (list: TribesContract[]) =>
  [...list].sort((a, b) => {
    if (isOpen(a) && isOpen(b)) return b.id - a.id;
    return (b.closed_at ?? '').localeCompare(a.closed_at ?? '') || b.id - a.id;
  });

// Why a delivery cannot be sent yet, in words the player can act on. Empty when it can.
export const checkDelivery = (
  state: TribesState,
  tribe: Tribe | undefined,
  line: TribesContractLine,
  account: TribesAccount,
  quantity: number,
) => {
  const held = holdings(state, tribe, account)[line.item] ?? 0;
  const name = label(line.item).toLowerCase();
  const place = goodsPlace(state.catalog, account, line.item);
  if (!left(line)) return `This job has all the ${name} it asked for.`;
  if (!held) return `There is no ${name} in ${place}.`;
  if (quantity > held) return `${sentenceStart(place)} holds only ${count(held)} ${name}.`;
  if (quantity > left(line)) return `This job needs only ${count(left(line))} more ${name}.`;
  if (quantity && payment(line, quantity) < 1)
    return `${count(quantity)} ${name} is too little to be paid for. Deliver at least ${count(least(line))}.`;
  return '';
};

// The lines of a new job that are filled in completely, as the server takes them
export const orders = (drafts: Draft[]): TribesContractOrder[] =>
  drafts
    .filter((draft) => Number(draft.quantity) > 0 && Number(draft.reward) > 0)
    .map((draft) => ({item: draft.item, quantity: Number(draft.quantity), reward: Number(draft.reward)}));

export const total = (drafts: Draft[]) => drafts.reduce((sum, draft) => sum + (Number(draft.reward) || 0), 0);

// How many jobs of their own a player has open. Jobs they posted for their country count as theirs.
export const openCount = (state: TribesState) =>
  contracts(state).filter((contract) => isOpen(contract) && contract.user_id === state.viewer?.id).length;

// Why a job cannot be posted yet. Empty when it can.
export const checkPost = (state: TribesState, tribe: Tribe | undefined, account: TribesAccount, drafts: Draft[]) => {
  const {max_open: most} = limits(state);
  if (openCount(state) >= most)
    return `You have ${plural(most, 'open job')}, the most allowed. Take one down to post another.`;
  const available = funds(state, tribe, account);
  const reward = total(drafts);
  if (reward > available) return `This needs ${count(reward - available)} TNB more than ${PLACES.tnb[account]} holds.`;
  return '';
};

// What a job says about how far along it is, in a few words
export const progress = (contract: TribesContract) => {
  const [first] = contract.lines;
  const started = contract.lines.some((line) => line.delivered > 0);
  if (contract.status === 'completed') return 'Completed';
  if (contract.status === 'cancelled') return 'Taken down';
  if (contract.status === 'ended') return 'Ended with the tournament';
  if (!started) return 'Open contract';
  if (contract.lines.length === 1) return `${count(first.delivered)}/${count(first.quantity)} delivered`;
  const done = contract.lines.filter((line) => !left(line)).length;
  return `${done} of ${contract.lines.length} goods delivered in full`;
};
