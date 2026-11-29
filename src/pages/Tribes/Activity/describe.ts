import {TribesState} from 'types/tribes';

import {ITEM_ICON_KEYS} from '../art/ItemIcon';
import {count, itemKind, label, memberName, plotName, tribeName} from '../common';
import {a} from '../Workers/words';

export type Entry = TribesState['activity'][number];
export type Topic = 'land' | 'market' | 'stores' | 'tribe' | 'work';

// One entry of the record as it is shown: what follows the player's name (or a whole sentence when the game itself
// wrote the entry), what it is about, and the item it names when the game has a picture of it
export interface Line {
  icon?: string;
  text: string;
  topic?: Topic;
}

type Rule = [RegExp, (match: RegExpMatchArray, entry: Entry, state: TribesState) => Line | null];

const USING: Record<string, string> = {personal: 'their pack and wallet', tribe: 'the warehouse and treasury'};

// Entries recorded before the pack and warehouse had settled names carry the internal account codes ("personal",
// "tribe"), and the ones from when tribes had shared projects, at first called work orders, say so. They are
// reworded as they are shown, so the record reads the same from its first line to its last.
export const reword = (entry: Entry, state: TribesState) => {
  const {text} = entry;
  const transfer = text.match(/^Transferred (\d+) (\S+) to (.+) \((personal|tribe), player (\d+)\)\.$/);
  if (transfer) {
    const [, quantity, item, recipient, account, player] = transfer;
    const goods = `${quantity} ${item.replace(/_/g, ' ')}`;
    if (account === 'tribe')
      return recipient === tribeName(state, entry.tribe_id)
        ? `Stored ${goods} in the warehouse.`
        : `Sent ${goods} to ${recipient}.`;
    return Number(player) === entry.user_id
      ? `Took ${goods} into their pack.`
      : `Gave ${goods} to ${memberName(state, Number(player))}.`;
  }
  const treasury = text.match(/^treasury (deposit|withdraw): (\d+) TNB\.$/);
  if (treasury)
    return treasury[1] === 'deposit'
      ? `Deposited ${treasury[2]} TNB from their wallet into the treasury.`
      : `Withdrew ${treasury[2]} TNB from the treasury into their wallet.`;
  return text
    .replace(
      /^(Listed (?:sell|buy) order #\d+: .+ TNB each) from (personal|tribe)\.$/,
      (_, start, account) => `${start}, using ${USING[account]}.`,
    )
    .replace(/^(Cancelled order #\d+: .+); escrow returned to (?:personal|tribe)\.$/, '$1; escrow returned.')
    .replace(
      /^(Filled order #\d+ .+ TNB), (personal|tribe)\)\.$/,
      (_, start, account) => `${start}, using ${USING[account]}).`,
    )
    .replace(
      /^(Order #\d+ filled by .+ TNB) \((personal|tribe)\)\.$/,
      (_, start, account) => `${start} (using ${account === 'tribe' ? USING.tribe : 'the owner’s pack and wallet'}).`,
    )
    .replace(/^Created a tribal work order\.$/, 'Started a project.')
    .replace(/^Completed production work order: /, 'Completed a project: ');
};

// The record names items the way the server spells them ("iron ore", and "iron_ore" in its oldest entries)
const key = (name: string) => name.trim().replace(/ /g, '_');
const named = (name: string) => label(key(name)).toLowerCase();
const goods = (quantity: string, name: string) => `${count(Number(quantity))} ${named(name)}`;
const pictured = (name: string) => (ITEM_ICON_KEYS.includes(key(name)) ? key(name) : undefined);
const lower = (text: string) => text.replace(/^[A-Z](?=[a-z])/, (char) => char.toLowerCase());

// The server counts plots from zero and the rest of the game from one, so a place is named the way the map names it
const plotAt = (state: TribesState, x: string, y: string) =>
  (state.plots ?? []).find((plot) => plot.x === Number(x) && plot.y === Number(y));
const place = (state: TribesState, x: string, y: string) => {
  const plot = plotAt(state, x, y);
  return plot ? plotName(plot) : `plot ${Number(x) + 1}, ${Number(y) + 1}`;
};

// Whether the player an entry names belongs to the tribe whose record it is in
const teammate = (entry: Entry, state: TribesState) =>
  (state.tribes ?? []).some(
    (tribe) => tribe.id === entry.tribe_id && tribe.members.some((member) => member.id === entry.user_id),
  );

// What a queued job is, said the way a teammate would: "gathering 80 timber", "2 bread", "a lumber camp"
const work = (kind: string, quantity: string, name: string) => {
  if (kind === 'gather') return `gathering ${goods(quantity, name)}`;
  return kind === 'build' ? a(named(name)) : goods(quantity, name);
};

const RULES: Rule[] = [
  // Work
  [
    /^Queued (\d+) (.+?) \((gather|craft|build)\)(?: for (.+))?\.$/,
    ([, quantity, name, kind, store]) => ({
      icon: pictured(name),
      text: `queued ${work(kind, quantity, name)}${store ? ` for ${store}` : ''}.`,
      topic: 'work',
    }),
  ],
  [
    /^Completed (\d+) ([^:]+)\.$/,
    ([, quantity, name], _, state) => {
      const kind = state.catalog ? itemKind(state.catalog, key(name)) : 'material';
      let text = `completed ${goods(quantity, name)}.`;
      if (kind === 'resource') text = `finished gathering ${goods(quantity, name)}.`;
      if (kind === 'building') text = `finished building ${a(named(name))}.`;
      return {icon: pictured(name), text, topic: 'work'};
    },
  ],
  [
    /^Cancelled (\d+) (.+?) \((gather|craft|build)\); (.+)\.$/,
    ([, quantity, name, kind, rest]) => ({
      icon: pictured(name),
      text: `cancelled ${work(kind, quantity, name)}; ${rest}.`,
      topic: 'work',
    }),
  ],
  [
    /^Cancelled an assignment; completed work was kept(.*)\.$/,
    ([, rest]) => ({text: `cancelled queued work; finished work was kept${rest}.`, topic: 'work'}),
  ],
  // The market
  [
    /^Listed (sell|buy) order #\d+: (\d+) (.+?) at (\d+) TNB each, (.+)\.$/,
    ([, kind, quantity, name, price, terms]) => ({
      icon: pictured(name),
      text:
        kind === 'sell'
          ? `put ${goods(quantity, name)} up for sale at ${count(Number(price))} TNB each, ${terms}.`
          : `offered to buy ${goods(quantity, name)} at ${count(Number(price))} TNB each, ${terms}.`,
      topic: 'market',
    }),
  ],
  [
    /^Cancelled order #\d+: (\d+) (.+?) at (\d+) TNB each; (.+)\.$/,
    ([, quantity, name, price, returned]) => ({
      icon: pictured(name),
      text: `took ${goods(quantity, name)} at ${count(Number(price))} TNB each off the market; ${returned}.`,
      topic: 'market',
    }),
  ],
  [
    /^Filled order #\d+ with (.+?): (\d+) (.+?) at \d+ TNB each \((\d+) TNB,? (.+)\)\.$/,
    ([, trader, quantity, name, amount, terms]) => {
      const price = `for ${count(Number(amount))} TNB, ${terms}`;
      let text = `traded ${goods(quantity, name)} with ${trader} ${price}.`;
      if (terms.startsWith('paid from')) text = `bought ${goods(quantity, name)} from ${trader} ${price}.`;
      if (terms.startsWith('paid into')) text = `sold ${goods(quantity, name)} to ${trader} ${price}.`;
      return {icon: pictured(name), text, topic: 'market'};
    },
  ],
  // Written into the record of the tribe whose listing it was; the player named is from the other tribe
  [
    /^Order #\d+ filled by (.+?): (\d+) (.+?) for (\d+) TNB \((.+)\)\.$/,
    ([, trader, quantity, name, amount, terms], entry, state) => {
      // A teammate who fills a teammate's listing is already in the record once, as the one who filled it
      if (teammate(entry, state)) return null;
      const price = `for ${count(Number(amount))} TNB, ${terms}`;
      let text = `of ${trader} traded ${goods(quantity, name)} with your tribe ${price}.`;
      if (terms.startsWith('paid into'))
        text = `of ${trader} bought ${goods(quantity, name)} from your tribe ${price}.`;
      if (terms.startsWith('paid from')) text = `of ${trader} sold ${goods(quantity, name)} to your tribe ${price}.`;
      return {icon: pictured(name), text, topic: 'market'};
    },
  ],
  // Goods and TNB changing hands
  [
    /^(Stored|Took|Gave|Sent) (\d+) (.+?) ((?:from|in|into|to) .+)\.$/,
    ([, verb, quantity, name, rest]) => ({
      icon: pictured(name),
      text: `${verb.toLowerCase()} ${goods(quantity, name)} ${rest}.`,
      topic: 'stores',
    }),
  ],
  [
    /^(Deposited|Withdrew) (\d+) TNB (.+)\.$/,
    ([, verb, amount, rest]) => ({
      icon: 'treasury',
      text: `${verb.toLowerCase()} ${count(Number(amount))} TNB ${rest}.`,
      topic: 'stores',
    }),
  ],
  // Land and the army
  [
    /^Purchased land \((\d+), (\d+)\) for (\d+) TNB\.$/,
    ([, x, y, price], _, state) => ({
      icon: plotAt(state, x, y)?.terrain,
      text: `bought ${place(state, x, y)} for ${count(Number(price))} TNB from the treasury.`,
      topic: 'land',
    }),
  ],
  [
    /^Deployed (\d+) (\S+) at \((\d+), (\d+)\); target: (.+)\.$/,
    ([, quantity, name, x, y, target], _, state) => ({
      icon: pictured(name),
      text: `stationed ${goods(quantity, name)} at ${place(state, x, y)}, ${
        target === 'unassigned' ? 'with no target yet' : `aimed at ${target}`
      }.`,
      topic: 'land',
    }),
  ],
  [
    /^Transferred (\d+) (\S+) to (.+) of (.+) at \((\d+), (\d+)\); targets cleared\.$/,
    ([, quantity, name, recipient, team, x, y], entry, state) => ({
      icon: pictured(name),
      text: `handed ${goods(quantity, name)} to ${recipient}${
        team === tribeName(state, entry.tribe_id) ? '' : ` of ${team}`
      } at ${place(state, x, y)}; its target was cleared.`,
      topic: 'land',
    }),
  ],
  // The receiving tribe's side of a handover. Between teammates the entry above already says it, so this one is
  // left out.
  [
    /^Received (\d+) (\S+); targeting control transferred to player (\d+)\.$/,
    ([, quantity, name, player], entry, state) =>
      teammate(entry, state)
        ? null
        : {
            icon: pictured(name),
            text: `handed ${goods(quantity, name)} to ${memberName(state, Number(player))}, who now chooses its target.`,
            topic: 'land',
          },
  ],
  // The tribe itself
  [/^Created tribe and assigned its captain\.$/, () => ({text: 'created the tribe and named its captain.'})],
  [/^Assigned (.+) to the tribe\.$/, ([, name]) => ({text: `added ${name} to the tribe.`})],
];

/** How an entry of the record is shown, or null for one that only repeats the entry next to it. */
export const describe = (entry: Entry, state: TribesState): Line | null => {
  const text = reword(entry, state);
  // The game's own notices are whole sentences
  if (!entry.user_id) return {text, topic: 'tribe'};
  const rule = RULES.find(([pattern]) => pattern.test(text));
  if (rule) {
    const line = rule[1](text.match(rule[0])!, entry, state);
    return line && {topic: 'tribe', ...line};
  }
  // Anything else follows the player's name, so it does not start with a capital of its own
  return {text: lower(text), topic: 'tribe'};
};
