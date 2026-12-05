import {Tribe, TribesState, TribesStore, TribesUnit} from 'types/tribes';

import {count, hallLink, label, marketLink, ownedPlots, plural, siteLink} from '../common';
import {
  daysText,
  fullness,
  goods,
  goodsName,
  mealDays,
  packMeals,
  packStep,
  storeLevel,
  storeSummaries,
  waitingOutput,
} from '../Inventory/model';
import {placeName} from '../places';
import {clock, isMeal, workQueue} from '../Workers/model';

const DAY = 86400000;
// How far past the final battle the meals bar still shows a surplus. Beyond this the bar is simply full.
const SURPLUS = 1.5;

// How a figure is doing: fine, worth a look, or costing the country something right now
export type Signal = 'alert' | 'good' | 'plain' | 'warn';

export interface Note {
  signal: Signal;
  text: string;
}

export interface Tally {
  item: string;
  quantity: number;
}

// The button under one of the four figures: the move its note calls for, or a way to look closer when it calls for
// none. `primary` marks a move that mends something, which is drawn stronger. `section` is the page that move is
// made on, opened at the spot it is made.
export interface VitalAction {
  primary: boolean;
  section: string;
  text: string;
}

// One line of the briefing. An alert or a warning is something that needs this player; a plain line is a good next
// move for when fewer than three things do.
export interface BriefingItem {
  action: {section: string; text: string};
  detail: string;
  headline: string;
  key: string;
  signal: Signal;
}

export interface Briefing {
  // Always three lines, so the card they sit in keeps its size as the country's state changes
  items: BriefingItem[];
  // Everything that needs this player now, which can be more than the lines shown
  needs: number;
}

// A first step for a new citizen, ticked off once it is done
export interface FirstStep extends Omit<BriefingItem, 'signal'> {
  done: boolean;
}

export const BRIEFING_LINES = 3;

const OPEN = ['queued', 'working'];
// Work that has begun, whether or not it has ended
const RAN = ['completed', 'working'];

const STORES: Record<TribesStore, string> = {food_store: 'the food store', warehouse: 'the warehouse'};

const capitalize = (text: string) => `${text.charAt(0).toUpperCase()}${text.slice(1)}`;

// "ana", "ana and ben", "ana, ben and 2 more"
const listed = (names: string[]) => {
  if (names.length <= 2) return names.join(' and ');
  return names.length === 3
    ? `${names[0]}, ${names[1]} and ${names[2]}`
    : `${names[0]}, ${names[1]} and ${count(names.length - 2)} more`;
};

// Counts each kind once, most numerous first. Kinds that tie keep the order they were met in.
const tally = (entries: Tally[]) => {
  const totals = new Map<string, number>();
  entries.forEach(({item, quantity}) => totals.set(item, (totals.get(item) ?? 0) + quantity));
  return Array.from(totals, ([item, quantity]) => ({item, quantity})).sort((a, b) => b.quantity - a.quantity);
};

const total = (entries: {quantity: number}[]) => entries.reduce((sum, entry) => sum + entry.quantity, 0);

// Days until the final battle. Nothing is eaten after it.
const daysToBattle = (state: TribesState, now: number) =>
  state.tournament.status === 'active' ? Math.max(0, Date.parse(state.tournament.ends_at) - now) / DAY : 0;

const leads = (state: TribesState, tribe: Tribe) => !!state.viewer && tribe.leader_id === state.viewer.id;

// One house holds one citizen, so a country takes a new citizen only while a house stands free
export const housesVital = (state: TribesState, tribe: Tribe, canPlay: boolean) => {
  const houses = Math.max(0, tribe.shelter);
  const citizens = tribe.members.length;
  const free = Math.max(0, houses - citizens);
  const note: Note = free
    ? {
        signal: 'good',
        text: free === 1 ? '1 house free for a new citizen.' : `${count(free)} houses free for new citizens.`,
      }
    : {signal: 'warn', text: 'Every house is taken. Build another to welcome a new citizen.'};
  // Any citizen can build a house, and the build menu opens on it. Only the leader invites a player to a free one,
  // at the town hall, where the citizens are listed too.
  let action: VitalAction = {primary: false, section: hallLink(tribe), text: 'See citizens'};
  if (canPlay && !free) action = {primary: true, section: 'world?build=housing', text: 'Build a house'};
  else if (canPlay && leads(state, tribe))
    action = {primary: false, section: hallLink(tribe, '&invite=1'), text: 'Invite a player'};
  return {action, citizens, free, houses, note};
};

// The quickest way to put meals in the food store. Meals in the viewer's pack feed no one, so storing them comes
// before making more: the food store opens on the map, beside the pack. Production opens on the form that makes a
// meal.
const feedStep = (state: TribesState, tribe: Tribe, stray: number) => {
  if (stray) return {section: siteLink(tribe, 'food_store'), text: 'Store your meals'};
  const meal = state.catalog.food_items.find((item) => isMeal(state.catalog, item));
  return {section: meal ? `production?craft=${meal}` : 'production', text: 'Craft food'};
};

// The meals in the food store against what the country eats before the final battle. Citizens eat only from the food
// store, so meals in packs are not counted. `fill` and `mark` place the stock and the battle on one bar, as shares of
// its width.
export const mealsVital = (state: TribesState, tribe: Tribe, now: number, canPlay: boolean) => {
  const daily = tribe.members.length * state.catalog.food_per_member_day;
  const days = mealDays(state, tribe);
  const left = daysToBattle(state, now);
  const stock = Math.max(0, tribe.food ?? 0);
  const rate = `at ${count(daily)} a day`;
  const scale = Math.max(left, Math.min(days ?? left, left * SURPLUS));
  let fill = stock > 0 ? 1 : 0;
  if (days !== null && scale > 0) fill = Math.min(days, scale) / scale;
  let note: Note;
  if (tribe.hungry || stock === 0)
    note = {signal: 'alert', text: 'No meals in the food store. Gathering is halved, except wheat and fish.'};
  else if (days === null) note = {signal: 'plain', text: 'Nobody to feed yet.'};
  else if (left <= 0) note = {signal: 'plain', text: `Lasts ${daysText(days)} ${rate}.`};
  else if (days >= left) note = {signal: 'good', text: `Lasts ${daysText(days)} ${rate}, past the final battle.`};
  else if (days < 1)
    note = {signal: 'alert', text: `Under a day left ${rate}. The food store needs bread or smoked fish.`};
  else note = {signal: 'warn', text: `Lasts ${daysText(days)} ${rate}. It needs more before the final battle.`};
  const short = note.signal === 'alert' || note.signal === 'warn';
  const action: VitalAction =
    canPlay && short
      ? {primary: true, ...feedStep(state, tribe, packMeals(goods(state, tribe)))}
      : {primary: false, section: siteLink(tribe, 'food_store'), text: 'See the food store'};
  return {action, daily, days, fill, left, mark: left > 0 && scale > 0 ? left / scale : null, note, stock};
};

export const landVital = (state: TribesState, tribe: Tribe, canPlay: boolean) => {
  const plots = ownedPlots(state, tribe);
  // A plot lists everything standing on it, weapons and defenses included
  const buildings = tally(
    plots
      .flatMap((plot) => plot.buildings)
      .filter((item) => state.catalog.buildings[item])
      .map((item) => ({item, quantity: 1})),
  );
  const settling = state.plots.filter((plot) => plot.claim?.tribe_id === tribe.id).length;
  const standing = total(buildings);
  let text = standing ? `${plural(standing, 'building')} on your land.` : 'No buildings yet. Place one on the map.';
  if (settling) text = `${text} ${plural(settling, 'plot')} being settled.`;
  const note: Note = {signal: 'plain', text};
  // The map opens on the capital, at the menu of everything that can be built there
  const action: VitalAction = canPlay
    ? {primary: false, section: 'world?build=any', text: 'Add a building'}
    : {primary: false, section: 'world', text: 'Open the map'};
  return {action, buildings, note, plots: plots.length, settling, standing};
};

// The country's own weapons that have no target and could be given one. A weapon listed for sale has none either,
// but that is the leader's choice, so it is left out.
const unaimedWeapons = (state: TribesState, tribe: Tribe) =>
  state.units.filter(
    (unit) =>
      unit.tribe_id === tribe.id &&
      !!state.catalog.units[unit.item] &&
      unit.target_id == null &&
      unit.listing_id == null,
  );

// Where the leader gives weapons their targets. One weapon opens the Military page on that weapon.
const aimStep = (unaimed: TribesUnit[]) => ({
  section: unaimed.length === 1 ? `military?weapon=${unaimed[0].id}` : 'military',
  text: total(unaimed) === 1 ? 'Aim it' : 'Aim them',
});

// Every weapon and defense stands where it was built. A weapon only strikes the country it is aimed at, so one with
// no target does not fight.
export const armyVital = (state: TribesState, tribe: Tribe, canPlay: boolean) => {
  const units = state.units.filter((unit) => unit.tribe_id === tribe.id);
  const weapons = units.filter((unit) => state.catalog.units[unit.item]);
  const defenses = total(units.filter((unit) => state.catalog.defenses[unit.item] !== undefined));
  const forSale = total(weapons.filter((unit) => unit.listing_id != null));
  const loose = unaimedWeapons(state, tribe);
  const unaimed = total(loose);
  const guard = defenses ? ` ${plural(defenses, 'defense')} ${defenses === 1 ? 'stands' : 'stand'} guard.` : '';
  let note: Note;
  if (!units.length) note = {signal: 'plain', text: 'No weapons or defenses yet.'};
  else if (unaimed)
    note = {signal: 'warn', text: `${plural(unaimed, 'weapon')} ${unaimed === 1 ? 'has' : 'have'} no target.${guard}`};
  else if (forSale)
    note = {
      signal: 'plain',
      text: `${plural(forSale, 'weapon')} ${forSale === 1 ? 'is' : 'are'} for sale and will not fight.${guard}`,
    };
  else if (weapons.length) note = {signal: 'good', text: `Every weapon has a target.${guard}`};
  else note = {signal: 'plain', text: `No weapons yet.${guard}`};
  // Only the leader aims. Any citizen can build a weapon, and the build menu opens on them.
  let action: VitalAction = {primary: false, section: 'military', text: 'Open Military'};
  if (canPlay && unaimed && leads(state, tribe)) action = {primary: true, ...aimStep(loose)};
  else if (canPlay && !weapons.length)
    action = {primary: false, section: 'world?build=weapons', text: 'Build a weapon'};
  return {
    action,
    defenses,
    // Weapons first: they are the figure the card leads with
    lineup: [weapons, units.filter((unit) => !weapons.includes(unit))].flatMap((group) =>
      tally(group.map(({item, quantity}) => ({item, quantity}))),
    ),
    note,
    unaimed,
    weapons: total(weapons),
  };
};

// The viewer's own work that is queued or under way
const openJobs = (state: TribesState) =>
  state.jobs.filter((job) => job.user_id === state.viewer?.id && OPEN.includes(job.status));

// Only the leader aims weapons, and a weapon with no target sits out the battle. In the last day nothing else matters
// as much; before it, the army can wait for work that is losing hours now.
const armyNeed = (state: TribesState, tribe: Tribe, lastDay: boolean): BriefingItem | null => {
  const unaimed = unaimedWeapons(state, tribe);
  if (!unaimed.length) return null;
  const loose = total(unaimed);
  const headline = `${plural(loose, 'weapon')} ${loose === 1 ? 'has' : 'have'} no target.`;
  const [first] = unaimed;
  const plot = state.plots.find((entry) => entry.id === first.plot_id);
  const aim = aimStep(unaimed);
  if (lastDay)
    return {
      action: {section: aim.section, text: 'Ready the army'},
      detail: `${headline} A weapon with no target does not fight.`,
      headline: 'The final battle is hours away.',
      key: 'battle',
      signal: 'alert',
    };
  return {
    action: aim,
    detail:
      loose === 1 && plot
        ? `The ${label(first.item).toLowerCase()} on ${placeName(state, plot)} does not fight until it is aimed.`
        : 'A weapon only strikes the country it is aimed at.',
    headline,
    key: 'army',
    signal: 'warn',
  };
};

// The viewer's latest gather that ended early because their pack had no room, while it is still news. The server
// keeps finished work in its answer for a long time, so the stop only counts while it is younger than a full queue
// and the viewer has not gathered since: a later gather that ran means the pack was seen to.
const stoppedGather = (state: TribesState, now: number) => {
  const gathers = state.jobs.filter((job) => job.user_id === state.viewer?.id && job.kind === 'gather');
  const [latest] = gathers
    .filter((job) => job.stopped === 'pack_full')
    .sort((a, b) => Date.parse(b.end_at) - Date.parse(a.end_at) || b.id - a.id);
  if (!latest) return null;
  const at = Date.parse(latest.end_at);
  const since = gathers.some((job) => !job.stopped && RAN.includes(job.status) && Date.parse(job.start_at) >= at);
  return since || now - at > state.catalog.queue_seconds * 1000 ? null : latest;
};

// "It brought in 10 of 40.", for a gather that stopped early
const broughtIn = (job: {completed: number; expected_amount?: number}) => {
  if (!job.completed) return 'It brought in nothing.';
  return job.expected_amount
    ? `It brought in ${count(job.completed)} of ${count(job.expected_amount)}.`
    : `It brought in ${count(job.completed)}.`;
};

// The viewer's own pack. Everything they gather goes into it, so a full pack stops their gathering. It presses when a
// gather of theirs has just stopped or is about to; with no gathering in sight it can wait. A gather that stopped is
// still said once the pack has room again, because it does not resume by itself.
const packNeed = (state: TribesState, tribe: Tribe, now: number): BriefingItem | null => {
  const {pack} = storeSummaries(state, tribe);
  const full = !!pack && fullness(pack) === 'full';
  const stopped = stoppedGather(state, now);
  const remedy = 'Move goods to the warehouse or food store, or use them.';
  if (full && stopped)
    return {
      action: packStep(state, tribe),
      detail: `${broughtIn(stopped)} ${remedy}`,
      headline: `Your pack is full and your ${goodsName(stopped.item)} gather stopped.`,
      key: 'pack',
      signal: 'alert',
    };
  if (full)
    return {
      action: packStep(state, tribe),
      detail: `A gather into a full pack ends at once. ${remedy}`,
      headline: 'Your pack is full.',
      key: 'pack',
      signal: openJobs(state).some((job) => job.kind === 'gather') ? 'alert' : 'warn',
    };
  if (stopped)
    return {
      action: {section: `production?gather=${stopped.item}`, text: 'Gather again'},
      detail: `${broughtIn(stopped)} Your pack was full then and has room now.`,
      headline: `Your ${goodsName(stopped.item)} gather stopped early.`,
      key: 'pack',
      signal: 'warn',
    };
  return null;
};

// A full warehouse or food store takes nothing more: buildings cannot be collected into it and goods cannot be moved
// in. Every citizen can use, sell or move goods and can upgrade the store, so every citizen is told.
const storesNeed = (state: TribesState, tribe: Tribe): BriefingItem | null => {
  const summaries = storeSummaries(state, tribe);
  const full = (['warehouse', 'food_store'] as const).filter((store) => {
    const summary = summaries[store];
    return !!summary && fullness(summary) === 'full';
  });
  if (!full.length) return null;
  const levels = full.map((store) => storeLevel(state, tribe, store));
  const grows = levels.some((level) => level && level.level < level.max);
  const one = full.length === 1;
  const [level] = levels;
  return {
    // A store is emptied and upgraded where it stands. One opens on the map; two stand together on the capital.
    action: one
      ? {section: siteLink(tribe, full[0]), text: 'Open it on the map'}
      : {section: level ? `world?plot=${level.plotId}` : 'world', text: 'Open the map'},
    detail: `Nothing can be collected or moved into ${one ? 'it' : 'them'}. ${
      grows ? `Upgrade ${one ? 'it' : 'them'} on the map, or use or sell goods.` : 'Use or sell goods to make room.'
    }`,
    headline: `${capitalize(listed(full.map((store) => STORES[store])))} ${one ? 'is' : 'are'} full.`,
    key: 'stores',
    signal: 'warn',
  };
};

// A production building that holds all it can has stopped, and makes nothing more until it is collected from. That
// costs the country goods by the hour, and any citizen can collect, so every citizen is told.
const outputNeed = (state: TribesState, tribe: Tribe): BriefingItem | null => {
  const full = (tribe.output ?? []).filter((entry) => entry.capacity > 0 && entry.stored >= entry.capacity);
  if (!full.length) return null;
  const summaries = storeSummaries(state, tribe);
  const stores = (['warehouse', 'food_store'] as const).filter((store) => full.some((entry) => entry.store === store));
  // The stores these buildings are collected into that have room for at least something
  const open = stores.filter((store) => (summaries[store]?.free ?? 0) > 0);
  const [first] = full;
  const one = full.length === 1;
  const plot = one ? state.plots.find((entry) => entry.id === first.plot_id) : undefined;
  const stopped = one ? 'It has stopped producing.' : 'They have stopped producing.';
  // One building is collected from where it stands. Several are collected from at the store they feed, which is also
  // where room is made when it has none.
  const [target = 'warehouse'] = open.length ? open : stores;
  let action = {section: siteLink(tribe, target), text: open.length ? 'Collect' : `Open ${STORES[target]}`};
  if (plot && open.length) action = {section: `world?plot=${plot.id}`, text: 'Collect'};
  return {
    action,
    detail: open.length
      ? `${stopped} Collect from ${one ? 'it' : 'them'} into ${listed(open.map((store) => STORES[store]))}.`
      : `${stopped} Make room in ${listed(stores.map((store) => STORES[store]))} to collect from ${one ? 'it' : 'them'}.`,
    headline: plot
      ? `The ${label(first.item).toLowerCase()} on ${placeName(state, plot)} is full.`
      : `${plural(full.length, 'building')} ${one ? 'is' : 'are'} full.`,
    key: 'output',
    signal: 'alert',
  };
};

// The leader decides who becomes a citizen. Someone waiting on that answer is pressing while there is a house to
// give them, and can wait while there is none.
const applicantsNeed = (state: TribesState, tribe: Tribe): BriefingItem | null => {
  const names = (state.applications ?? [])
    .filter((entry) => entry.kind === 'application' && entry.status === 'pending' && entry.tribe_id === tribe.id)
    .map((entry) => entry.username);
  if (!names.length) return null;
  const house = tribe.members.length < tribe.shelter;
  let detail = 'Every house is taken. Build another first.';
  if (house) detail = names.length === 1 ? '1 request waiting.' : `${listed(names)}.`;
  return {
    action: {section: hallLink(tribe), text: 'Review'},
    detail,
    headline: names.length === 1 ? `${names[0]} wants to join.` : `${plural(names.length, 'player')} want to join.`,
    key: 'applicants',
    signal: house ? 'alert' : 'warn',
  };
};

// Everything that needs this player now, the most pressing first. A line only appears for someone who can act on it.
const needs = (state: TribesState, tribe: Tribe, now: number): BriefingItem[] => {
  const leader = leads(state, tribe);
  const left = daysToBattle(state, now);
  const army = leader ? armyNeed(state, tribe, left > 0 && left < 1) : null;
  const applicants = leader ? applicantsNeed(state, tribe) : null;
  const meals = mealsVital(state, tribe, now, true);
  const pack = packNeed(state, tribe, now);
  const stray = packMeals(goods(state, tribe));
  const feed = feedStep(state, tribe, stray);
  const carried = `The ${plural(stray, 'meal')} in your pack ${stray === 1 ? 'feeds' : 'feed'} no one.`;
  const hungry: BriefingItem | null = tribe.hungry
    ? {
        action: feed,
        detail: `The food store has no meals, so gathering runs at half speed, except for wheat and fish.${
          stray ? ` ${carried}` : ''
        }`,
        headline: 'Your citizens are hungry.',
        key: 'hungry',
        signal: 'alert',
      }
    : null;
  const lowMeals: BriefingItem | null =
    !tribe.hungry && meals.days !== null && meals.days < 1 && meals.days < meals.left
      ? {
          action: feed,
          detail: `Citizens eat ${count(meals.daily)} a day, only from the food store. ${
            stray ? carried : 'An empty food store halves gathering.'
          }`,
          headline: 'Meals run out in under a day.',
          key: 'meals',
          signal: 'warn',
        }
      : null;
  const idle: BriefingItem | null = openJobs(state).length
    ? null
    : {
        action: {section: 'production', text: 'Queue work'},
        detail: 'You do one job at a time. Idle hours never come back.',
        headline: 'You have no work queued.',
        key: 'idle',
        signal: 'warn',
      };
  const when = (item: BriefingItem | null, signal: Signal) => (item?.signal === signal ? item : null);
  return [
    // What costs the country or keeps someone waiting right now
    when(army, 'alert'),
    hungry,
    when(applicants, 'alert'),
    when(pack, 'alert'),
    outputNeed(state, tribe),
    // What is worth a look soon
    lowMeals,
    storesNeed(state, tribe),
    when(pack, 'warn'),
    idle,
    when(army, 'warn'),
    when(applicants, 'warn'),
  ].filter((entry): entry is BriefingItem => !!entry);
};

// What the country's production buildings offer when nothing presses: goods to collect, or a first one to raise.
// The town on the capital makes nothing, so it does not count here.
const buildingsMove = (tribe: Tribe): BriefingItem => {
  const waiting = (['warehouse', 'food_store'] as const).map((store) => waitingOutput(tribe, store));
  const buildings = waiting.reduce((sum, entry) => sum + entry.buildings, 0);
  const amount = waiting.reduce((sum, entry) => sum + entry.goods, 0);
  if (!waiting.some((entry) => entry.feeders))
    return {
      action: {section: 'world', text: 'Open the map'},
      detail: 'Farms, mines and docks make goods while you are away.',
      headline: 'Raise your first production building.',
      key: 'buildings',
      signal: 'plain',
    };
  if (!amount)
    return {
      action: {section: 'world', text: 'Manage buildings'},
      detail: 'They make goods while you are away, and stop when they are full.',
      headline: 'Look after your buildings.',
      key: 'buildings',
      signal: 'plain',
    };
  // Goods are collected at the store their buildings feed, so the one with the most waiting opens
  const [warehouse, foodStore] = waiting;
  return {
    action: {section: siteLink(tribe, foodStore.goods > warehouse.goods ? 'food_store' : 'warehouse'), text: 'Collect'},
    detail: `${plural(amount, 'good')} ${amount === 1 ? 'waits' : 'wait'} in ${plural(buildings, 'building')}. ${
      buildings === 1 ? 'It stops when it is' : 'They stop when they are'
    } full.`,
    headline: 'Collect from your buildings.',
    key: 'buildings',
    signal: 'plain',
  };
};

// What is worth doing when nothing presses. These fill the briefing up to its three lines.
const nextMoves = (state: TribesState, tribe: Tribe, now: number, canPlay: boolean): BriefingItem[] => {
  const moves: BriefingItem[] = [];
  const queue = workQueue(state, now);
  const hours = Math.floor(queue.freeSeconds / 3600);
  if (canPlay && queue.jobs.length && hours >= 1)
    moves.push({
      action: {section: 'production', text: 'Add work'},
      detail: `It runs until ${clock(queue.endsAt, now)}, and ${plural(hours, 'more hour')} ${
        hours === 1 ? 'fits' : 'fit'
      }.`,
      headline: 'Keep your queue full.',
      key: 'queue',
      signal: 'plain',
    });
  moves.push(
    buildingsMove(tribe),
    {
      // Without a town hall, as before kickoff, the Countries page holds what it would
      action: {section: hallLink(tribe), text: tribe.sites?.town_hall ? 'Open the town hall' : 'Country and elections'},
      detail: 'See its citizens, its leader and how the votes stand.',
      headline: 'Know your country.',
      key: 'country',
      signal: 'plain',
    },
    {
      action: {section: marketLink(state, tribe), text: 'Open the marketplace'},
      detail: `Sell goods for ${state.catalog.currency}, or buy what the country lacks.`,
      headline: 'Trade what you can spare.',
      key: 'market',
      signal: 'plain',
    },
  );
  return moves;
};

// The three lines at the top of the overview: what needs this player now, the most pressing first, then good next
// moves when fewer than three things do. A newcomer's first steps that are still open lead the next moves. It is
// always three lines, so the card never changes size as the country's state changes.
export const briefing = (
  state: TribesState,
  tribe: Tribe,
  now: number,
  canPlay: boolean,
  steps: FirstStep[] = [],
): Briefing => {
  const pressing = canPlay ? needs(state, tribe, now) : [];
  const open = steps.map(
    ({action, detail, headline, key}): BriefingItem => ({action, detail, headline, key, signal: 'plain'}),
  );
  return {
    items: [...pressing, ...open, ...nextMoves(state, tribe, now, canPlay)].slice(0, BRIEFING_LINES),
    needs: pressing.length,
  };
};

// What a new citizen does first. Work and a message show in the country's own record; the guide leaves no trace
// there, so the browser remembers it.
export const firstSteps = (state: TribesState, guideRead: boolean): FirstStep[] => {
  const id = state.viewer?.id;
  return [
    {
      action: {section: 'production', text: 'Queue work'},
      detail: 'Gather, craft or build. You do one job at a time.',
      done: state.jobs.some((job) => job.user_id === id),
      headline: 'Queue some work.',
      key: 'work',
    },
    {
      action: {section: 'messages', text: 'Open the chat'},
      detail: 'Ask what the country needs most.',
      done: state.messages.some((message) => message.user_id === id),
      headline: 'Say hello in the chat.',
      key: 'hello',
    },
    {
      action: {section: 'guide', text: 'Read the guide'},
      detail: 'How the days and the final battle work.',
      done: guideRead,
      headline: 'Skim the guide.',
      key: 'guide',
    },
  ];
};

// Someone who has already worked or spoken here is no newcomer, whatever the browser remembers
export const isNewcomer = (state: TribesState) =>
  !firstSteps(state, false).some((step) => step.done && step.key !== 'guide');
