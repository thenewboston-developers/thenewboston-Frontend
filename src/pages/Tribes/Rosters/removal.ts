import {Tribe, TribesInventory, TribesRemoval, TribesRemovalWork, TribesState} from 'types/tribes';

import {count, label, sum} from '../common';
import {placeName} from '../places';

// A fact about the country that changes when one citizen leaves
export interface RemovalEffect {
  after: string;
  before: string;
  label: string;
}

// What a job's materials come to: back to the country, or gone with the citizen's pack
export interface WorkFate {
  text: string;
  tone: 'ember' | 'green';
}

const OPEN = ['queued', 'working'];

// Goods in the catalog's order, so a list of them reads the same way every time
export const goodsList = (catalog: TribesState['catalog'], goods: TribesInventory) =>
  Object.entries(goods)
    .filter(([, amount]) => amount > 0)
    .map(([item, amount]) => ({amount, item}))
    .sort((a, b) => {
      const [first, second] = [catalog.items.indexOf(a.item), catalog.items.indexOf(b.item)];
      return (first < 0 ? Infinity : first) - (second < 0 ? Infinity : second) || a.item.localeCompare(b.item);
    });

// What changes for the country besides the work: one citizen fewer changes the free houses, the fee, the meals and how the
// treasury is shared out when the tournament ends
export const removalEffects = (state: TribesState, country: Tribe): RemovalEffect[] => {
  const {catalog} = state;
  const citizens = country.members.length;
  const left = Math.max(0, citizens - 1);
  const share = (value: number) => (value > 1 ? `1/${count(value)} each` : 'All of it');
  return [
    {after: count(left), before: count(citizens), label: 'Citizens'},
    {
      after: count(Math.max(0, country.shelter - left)),
      before: count(Math.max(0, country.shelter - citizens)),
      label: 'Free houses',
    },
    {
      after: `${count(left * catalog.immigration_per_member)} TNB`,
      before: `${count(citizens * catalog.immigration_per_member)} TNB`,
      label: 'Fee to join',
    },
    {
      after: count(left * catalog.food_per_member_day),
      before: count(citizens * catalog.food_per_member_day),
      label: 'Meals eaten a day',
    },
    {after: share(left), before: share(citizens), label: 'Share of the treasury at the end'},
  ];
};

// What identifies the answer to a removal check: the member's unfinished work as the page knows it. When it changes,
// the amounts that would return or be lost have changed too.
export const removalSignature = (state: TribesState, country: Tribe, memberId: number) =>
  state.jobs
    .filter((job) => job.user_id === memberId && job.tribe_id === country.id && OPEN.includes(job.status))
    .map((job) => `${job.id}:${job.status}:${job.completed}`)
    .sort()
    .join(',');

// Whether anything of the answer is a real loss or return, so the page can say plainly when there is none
export const removalTotals = (removal: TribesRemoval) => ({
  lost: sum(removal.lost),
  returned: sum(removal.returned) + removal.returned_tnb,
});

export const workFate = (job: TribesRemovalWork): WorkFate | null => {
  if (sum(job.lost) > 0) return {text: 'Materials lost', tone: 'ember'};
  if (sum(job.returned) > 0 && job.returned_tnb > 0) return {text: 'Materials and TNB return', tone: 'green'};
  if (job.returned_tnb > 0) return {text: 'TNB returns', tone: 'green'};
  if (sum(job.returned) > 0) return {text: 'Materials return', tone: 'green'};
  return null;
};

// What becomes of one piece of unfinished work, in a sentence
export const workOutcome = (state: TribesState, job: TribesRemovalWork) => {
  const plot = state.plots.find((entry) => entry.id === job.plot_id);
  if (job.outcome === 'claim_dropped') return 'The claim is dropped. The plot stays unclaimed.';
  if (job.outcome === 'site_cleared')
    return `The unfinished ${label(job.item).toLowerCase()}${plot ? ` on ${placeName(state, plot)}` : ''} is cleared away.`;
  if (job.kind === 'repair') return 'The repair stops. The thing stays where it stands with its current health.';
  if (job.kind === 'rearm') return 'Re-arming stops. The weapon stays where it stands and still needs ammunition.';
  if (job.outcome === 'upgrade_stopped')
    return job.level ? `The upgrade stops. It stays at level ${job.level}.` : 'The upgrade stops.';
  if (job.kind === 'gather')
    return job.completed > 0
      ? `Gathering stops at ${count(job.completed)} of about ${count(job.expected_amount ?? job.quantity)}. What is gathered is kept.`
      : 'Gathering stops before anything is gathered.';
  if (state.catalog.trade_items.includes(job.item))
    return job.completed > 0
      ? `Crafting stops at ${count(job.completed)} of ${count(job.quantity)}. What is made is kept.`
      : `Crafting stops before any of the ${count(job.quantity)} are made.`;
  return `The ${label(job.item).toLowerCase()} is not finished.`;
};
