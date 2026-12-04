import {Tribe, TribesJob, TribesState} from 'types/tribes';

import {count, label, ownedPlots, plural} from '../common';
import {
  countryStore,
  daysText,
  fullness,
  goodsName,
  mealDays,
  Place,
  pluralName,
  storeSummaries,
} from '../Inventory/model';
import {placeName} from '../places';
import {clock, workQueue} from '../Workers/model';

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

const PLACES: Record<Place, string> = {pack: 'your pack', silo: 'the silo', warehouse: 'the warehouse'};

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

// One house holds one citizen, so a country takes a new citizen only while a house stands free
export const housesVital = (tribe: Tribe) => {
  const houses = Math.max(0, tribe.shelter);
  const citizens = tribe.members.length;
  const free = Math.max(0, houses - citizens);
  const note: Note = free
    ? {
        signal: 'good',
        text: free === 1 ? '1 house free for a new citizen.' : `${count(free)} houses free for new citizens.`,
      }
    : {signal: 'warn', text: 'Every house is taken. Build another to welcome a new citizen.'};
  return {citizens, free, houses, note};
};

// The meals in the silo against what the country eats before the final battle. `fill` and `mark` place the stock and
// the battle on one bar, as shares of its width.
export const mealsVital = (state: TribesState, tribe: Tribe, now: number) => {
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
    note = {signal: 'alert', text: 'No meals left. Gathering is halved, except wheat and fish.'};
  else if (days === null) note = {signal: 'plain', text: 'Nobody to feed yet.'};
  else if (left <= 0) note = {signal: 'plain', text: `Lasts ${daysText(days)} ${rate}.`};
  else if (days >= left) note = {signal: 'good', text: `Lasts ${daysText(days)} ${rate}, past the final battle.`};
  else if (days < 1) note = {signal: 'alert', text: `Under a day left ${rate}. Craft bread or smoked fish.`};
  else note = {signal: 'warn', text: `Lasts ${daysText(days)} ${rate}. Craft more before the final battle.`};
  return {daily, days, fill, left, mark: left > 0 && scale > 0 ? left / scale : null, note, stock};
};

export const landVital = (state: TribesState, tribe: Tribe) => {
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
  return {buildings, note, plots: plots.length, settling, standing};
};

// Weapons and defenses only fight once the leader has placed them, and a weapon only strikes the country it is aimed at
export const armyVital = (state: TribesState, tribe: Tribe) => {
  const units = state.units.filter((unit) => unit.tribe_id === tribe.id);
  const weapons = units.filter((unit) => state.catalog.units[unit.item]);
  const defenses = total(units.filter((unit) => state.catalog.defenses[unit.item] !== undefined));
  const unaimed = total(weapons.filter((unit) => unit.plot_id !== null && unit.target_id == null));
  const waiting = total(units.filter((unit) => unit.plot_id === null));
  const guard = defenses ? ` ${plural(defenses, 'defense')} ${defenses === 1 ? 'stands' : 'stand'} guard.` : '';
  let note: Note;
  if (!units.length) note = {signal: 'plain', text: 'No weapons or defenses yet.'};
  else if (waiting)
    note = {signal: 'warn', text: `${count(waiting)} ${waiting === 1 ? 'waits' : 'wait'} in the armory to be placed.`};
  else if (unaimed)
    note = {signal: 'warn', text: `${plural(unaimed, 'weapon')} ${unaimed === 1 ? 'has' : 'have'} no target.${guard}`};
  else if (weapons.length) note = {signal: 'good', text: `Every weapon is placed and aimed.${guard}`};
  else note = {signal: 'plain', text: `No weapons yet.${guard}`};
  return {
    defenses,
    // Weapons first: they are the figure the card leads with
    lineup: [weapons, units.filter((unit) => !weapons.includes(unit))].flatMap((group) =>
      tally(group.map(({item, quantity}) => ({item, quantity}))),
    ),
    note,
    unaimed,
    waiting,
    weapons: total(weapons),
  };
};

// "The warehouse is full.", "Your pack and the silo are full."
const fullHeadline = (places: Place[]) => {
  const text = listed(places.map((place) => PLACES[place]));
  return `${text.charAt(0).toUpperCase()}${text.slice(1)} ${places.length === 1 ? 'is' : 'are'} full.`;
};

// The viewer's own work that is queued or under way
const openJobs = (state: TribesState) =>
  state.jobs.filter((job) => job.user_id === state.viewer?.id && OPEN.includes(job.status));

// Whether a job's goods are due in a store that has no room for them. Goods crafted from the store they return to take
// the place of what they were made from, so those only count when the server expected them to overflow.
const deliversTo = (state: TribesState, job: TribesJob, place: Place) => {
  if (!job.destination) return false;
  const store = job.destination === 'personal' ? 'pack' : countryStore(state.catalog, job.item);
  return store === place && (job.kind === 'gather' || job.source !== job.destination || !!job.storage_warning);
};

// "1 catapult", "3 stone walls", "4 weapons and defenses"
const unitsText = (state: TribesState, units: {item: string; quantity: number}[]) => {
  const {catalog} = state;
  const amount = total(units);
  const kinds = Array.from(new Set(units.map((unit) => unit.item)));
  if (kinds.length === 1)
    return amount === 1 ? `1 ${label(kinds[0]).toLowerCase()}` : `${count(amount)} ${pluralName(catalog, kinds[0])}`;
  if (kinds.every((item) => catalog.units[item])) return `${count(amount)} weapons`;
  if (kinds.every((item) => !catalog.units[item])) return `${count(amount)} defenses`;
  return `${count(amount)} weapons and defenses`;
};

// Only the leader places and aims. In the last day nothing else matters as much; before it, the army can wait for
// work that is losing hours or goods now.
const armyNeed = (state: TribesState, tribe: Tribe, lastDay: boolean): BriefingItem | null => {
  const units = state.units.filter((unit) => unit.tribe_id === tribe.id);
  const waiting = units.filter((unit) => unit.plot_id === null);
  const unaimed = units.filter(
    (unit) => state.catalog.units[unit.item] && unit.plot_id !== null && unit.target_id == null,
  );
  if (!waiting.length && !unaimed.length) return null;
  const loose = total(unaimed);
  const idle = total(waiting);
  const untargeted = `${plural(loose, 'placed weapon')} ${loose === 1 ? 'has' : 'have'} no target.`;
  if (lastDay)
    return {
      action: {section: 'military', text: 'Ready the army'},
      detail: [
        idle ? `${unitsText(state, waiting)} still ${idle === 1 ? 'waits' : 'wait'} in the armory.` : '',
        loose ? untargeted : '',
      ]
        .filter(Boolean)
        .join(' '),
      headline: 'The final battle is hours away.',
      key: 'battle',
      signal: 'alert',
    };
  if (idle)
    return {
      action: {section: 'military', text: idle === 1 ? 'Place it' : 'Place them'},
      detail: `Nothing fights until it stands on your land.${loose ? ` ${untargeted}` : ''}`,
      headline: `${unitsText(state, waiting)} ${idle === 1 ? 'waits' : 'wait'} in the armory.`,
      key: 'army',
      signal: 'warn',
    };
  const plot = state.plots.find((entry) => entry.id === unaimed[0].plot_id);
  return {
    action: {section: 'military', text: loose === 1 ? 'Aim it' : 'Aim them'},
    detail:
      loose === 1 && plot
        ? `${label(unaimed[0].item)} on ${placeName(state, plot)}.`
        : 'A weapon only strikes the country it is aimed at.',
    headline: `${plural(loose, 'weapon')} ${loose === 1 ? 'has' : 'have'} no target.`,
    key: 'army',
    signal: 'warn',
  };
};

// A full store is the business of whoever can lose by it or mend it: a player whose own work is about to deliver
// there, and the leader for the country's stores. Nobody else is shown it here; the storage card still marks it full.
const storeNeeds = (state: TribesState, tribe: Tribe, leader: boolean) => {
  const stores = storeSummaries(state, tribe);
  const jobs = openJobs(state);
  const full = (['warehouse', 'silo', 'pack'] as const).filter((place) => {
    const store = stores[place];
    return !!store && fullness(store) === 'full';
  });
  const bound = (place: Place) => jobs.filter((job) => deliversTo(state, job, place));
  const mine = full.filter((place) => bound(place).length);
  const coming = mine.flatMap(bound);
  const others = leader ? full.filter((place) => place !== 'pack' && !mine.includes(place)) : [];
  const action = {section: 'inventory', text: 'Open inventory'};
  // What a full warehouse or silo cannot take goes to the worker's own pack, so it is lost only when that is full too
  const rest = full.includes('pack') ? 'What does not fit is lost.' : 'What does not fit goes to your pack instead.';
  const own: BriefingItem | null = mine.length
    ? {
        action,
        detail: `${
          coming.length === 1
            ? `Your ${goodsName(coming[0].item)} job delivers there.`
            : `${count(coming.length)} of your jobs deliver there.`
        } ${rest}`,
        headline: fullHeadline(mine),
        key: 'store-mine',
        signal: 'alert',
      }
    : null;
  const country: BriefingItem | null = others.length
    ? {
        action,
        detail:
          'Work delivered there goes to the worker’s own pack instead, or is lost if that is full. Use, sell or move goods to make room.',
        headline: fullHeadline(others),
        key: 'store-country',
        signal: 'warn',
      }
    : null;
  return {country, own};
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
    action: {section: 'rosters', text: 'Review'},
    detail,
    headline: names.length === 1 ? `${names[0]} wants to join.` : `${plural(names.length, 'player')} want to join.`,
    key: 'applicants',
    signal: house ? 'alert' : 'warn',
  };
};

// Everything that needs this player now, the most pressing first. A line only appears for someone who can act on it.
const needs = (state: TribesState, tribe: Tribe, now: number): BriefingItem[] => {
  const leader = !!state.viewer && tribe.leader_id === state.viewer.id;
  const left = daysToBattle(state, now);
  const army = leader ? armyNeed(state, tribe, left > 0 && left < 1) : null;
  const applicants = leader ? applicantsNeed(state, tribe) : null;
  const stores = storeNeeds(state, tribe, leader);
  const craft = {section: 'production', text: 'Craft food'};
  const meals = mealsVital(state, tribe, now);
  const hungry: BriefingItem | null = tribe.hungry
    ? {
        action: craft,
        detail: 'Gathering runs at half speed, except for wheat and fish.',
        headline: 'Your citizens are hungry.',
        key: 'hungry',
        signal: 'alert',
      }
    : null;
  const lowMeals: BriefingItem | null =
    !tribe.hungry && meals.days !== null && meals.days < 1 && meals.days < meals.left
      ? {
          action: craft,
          detail: `Citizens eat ${count(meals.daily)} a day. An empty silo halves gathering.`,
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
    stores.own,
    // What is worth a look soon
    lowMeals,
    stores.country,
    idle,
    when(army, 'warn'),
    when(applicants, 'warn'),
  ].filter((entry): entry is BriefingItem => !!entry);
};

// What is worth doing when nothing presses. These fill the briefing up to its three lines.
const nextMoves = (state: TribesState, tribe: Tribe, now: number, canPlay: boolean): BriefingItem[] => {
  const moves: BriefingItem[] = [];
  const queue = workQueue(state, now);
  const hours = Math.floor(queue.freeSeconds / 3600);
  if (canPlay && queue.jobs.length && hours >= 1)
    moves.push({
      action: {section: 'production', text: 'Add work'},
      detail: `It runs until ${clock(queue.endsAt, now)}, and ${plural(hours, 'more hour')} ${hours === 1 ? 'fits' : 'fit'}.`,
      headline: 'Keep your queue full.',
      key: 'queue',
      signal: 'plain',
    });
  const {standing} = landVital(state, tribe);
  moves.push(
    {
      action: {section: 'world', text: 'Manage buildings'},
      detail: standing
        ? 'They make goods while you are away, until their stores fill.'
        : 'Farms, mines and docks make goods while you are away.',
      headline: standing ? 'Collect from your buildings.' : 'Raise your first building.',
      key: 'buildings',
      signal: 'plain',
    },
    {
      action: {section: 'rosters', text: 'Country and elections'},
      detail: 'See its citizens, its leader and how the votes stand.',
      headline: 'Know your country.',
      key: 'country',
      signal: 'plain',
    },
    {
      action: {section: 'market', text: 'Open marketplace'},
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
