import {Tribe, TribesState} from 'types/tribes';

import {count, ownedPlots, plural} from '../common';
import {daysText, fullness, mealDays, Place, storeSummaries} from '../Inventory/model';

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

export interface Briefing {
  action: {section: string; text: string};
  headline: string;
  // Set when something needs the player now, as opposed to the standing advice
  signal: Signal;
  text: string;
}

const FULL_HEADLINES: Record<Place, string> = {
  pack: 'Your pack is full.',
  silo: 'The silo is full.',
  warehouse: 'The warehouse is full.',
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

// A country takes a new citizen only while a bed is free
export const shelterVital = (tribe: Tribe) => {
  const beds = Math.max(0, tribe.shelter);
  const citizens = tribe.members.length;
  const free = Math.max(0, beds - citizens);
  const note: Note = free
    ? {signal: 'good', text: `${plural(free, 'bed')} free for new citizens.`}
    : {signal: 'warn', text: 'Every bed is taken. Build a house to welcome more.'};
  return {beds, citizens, free, note};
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

// The one thing most worth the player's next move. Only the most pressing is shown, so the card it sits in never
// changes size as the country's state changes.
export const briefing = (state: TribesState, tribe: Tribe, now: number, canPlay: boolean): Briefing => {
  const standing: Briefing = {
    action: {section: 'world', text: 'Manage buildings'},
    headline: 'Feed your citizens. Build your country.',
    signal: 'plain',
    text: 'Autonomous buildings make goods while you are away. Keep their stores collected, your silo supplied and enough shelter for the next citizen.',
  };
  if (!canPlay) return standing;
  const leader = !!state.viewer && tribe.leader_id === state.viewer.id;
  const army = armyVital(state, tribe);
  const left = daysToBattle(state, now);
  // Only the leader places and aims. Once the battle is a day away, nothing else matters as much.
  if (leader && left > 0 && left < 1 && (army.waiting || army.unaimed)) {
    const parts = [];
    if (army.waiting)
      parts.push(
        `${count(army.waiting)} of your weapons and defenses still ${army.waiting === 1 ? 'waits' : 'wait'} in the armory and will not fight until placed.`,
      );
    if (army.unaimed)
      parts.push(`${plural(army.unaimed, 'placed weapon')} ${army.unaimed === 1 ? 'has' : 'have'} no target.`);
    return {
      action: {section: 'military', text: 'Ready the army'},
      headline: 'The final battle is hours away.',
      signal: 'alert',
      text: parts.join(' '),
    };
  }
  const craft = {section: 'production', text: 'Craft food'};
  if (tribe.hungry)
    return {
      action: craft,
      headline: 'Your citizens are hungry.',
      signal: 'alert',
      text: 'With no meals in the silo, gathering runs at half speed for everything but wheat and fish. Craft bread or smoked fish to recover.',
    };
  const stores = storeSummaries(state, tribe);
  const full = (['warehouse', 'silo', 'pack'] as const).find((place) => {
    const store = stores[place];
    return !!store && fullness(store) === 'full';
  });
  if (full)
    return {
      action: {section: 'inventory', text: 'Open inventory'},
      headline: FULL_HEADLINES[full],
      signal: 'alert',
      text: 'Work that delivers there loses whatever does not fit. Use, sell or move goods to make room before your next job finishes.',
    };
  const meals = mealsVital(state, tribe, now);
  if (meals.days !== null && meals.days < 1 && meals.days < meals.left)
    return {
      action: craft,
      headline: 'Meals run out in under a day.',
      signal: 'warn',
      text: `Your citizens eat ${count(meals.daily)} meals a day. Once the silo is empty, gathering runs at half speed for everything but wheat and fish.`,
    };
  const applicants = (state.applications ?? []).filter(
    (entry) => entry.kind === 'application' && entry.status === 'pending' && entry.tribe_id === tribe.id,
  ).length;
  if (applicants && leader)
    return {
      action: {section: 'rosters', text: applicants === 1 ? 'Review application' : 'Review applications'},
      headline: `${plural(applicants, 'player')} ${applicants === 1 ? 'wants' : 'want'} to join ${tribe.name}.`,
      signal: 'warn',
      text:
        tribe.members.length < tribe.shelter
          ? 'As leader, you decide who becomes a citizen. Each new citizen takes a bed and eats from the silo.'
          : 'Every bed is taken, so nobody can be welcomed yet. Build a house first.',
    };
  const working = state.jobs.some(
    (job) => job.user_id === state.viewer?.id && (job.status === 'queued' || job.status === 'working'),
  );
  if (!working)
    return {
      action: {section: 'production', text: 'Queue work'},
      headline: 'You have no work queued.',
      signal: 'warn',
      text: 'You do one job at a time. Gather, craft or build so your hours are never idle.',
    };
  return standing;
};
