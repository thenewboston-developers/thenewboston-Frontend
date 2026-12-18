// The build menu: everything a citizen can build on the open plot, as cards in groups: buildings, defenses and weapons.
// Picking a card puts that thing in the player's hand, and the plot map takes it from there: it is built on the tile
// it is put on. Every card says what the thing is for. What keeps most of them from being built, such as a store
// short of timber, is said once above the cards, with the button that helps.

import {memo, useEffect, useId, useMemo} from 'react';
import {Check, CircleCheck, Lock, TriangleAlert} from 'lucide-react';

import {TribesAccount, TribesInventory, TribesSiteName, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {categoryText} from '../Combat/Category';
import {AccountField, count, duration, goodsPlace, isFacility, isTown, label, plural, sentenceStart} from '../common';
import {goodsName, pluralName} from '../Inventory/model';
import {SEA_ITEMS} from '../IsoMap/placement';
import {prefersReducedMotion} from '../IsoMap/support';
import {footprintLabel, footprintSize} from '../PlotMap/model';
import {usePickInput} from '../PlotMap/usePickInput';
import {knowsRecipe, researchLabel} from '../Research/model';
import * as S from '../Styles';
import useBarTip, {BarPointer} from '../useBarTip';
import useBlockerTracking, {BlockerReason} from '../useBlockerTracking';
import {recipeSeconds} from '../Workers/model';

import * as W from './Styles';

type Catalog = TribesState['catalog'];

// The menu's groups, in the order a growing country comes to need them
const GROUPS = ['housing', 'food', 'materials', 'crafting', 'defense', 'weapons'] as const;

export type BuildGroup = (typeof GROUPS)[number];

// Why something in the build menu cannot be built right now. `text` fits on a card.
export interface BuildProblem {
  kind: 'catalog' | 'end' | 'facility' | 'ground' | 'materials' | 'only' | 'queue' | 'research';
  text: string;
}

// What the menu says once, above its cards, so that the cards do not all repeat it
export interface ShelfNote {
  // The first missing material a citizen can go and get, and how: gathered by hand or crafted
  fetch?: {good: string; how: 'craft' | 'gather'};
  // What stands in the way of most cards, or 'ready' when no card is short of materials
  kind: 'end' | 'materials' | 'queue' | 'ready';
  // The other store, when it is short for fewer of the cards
  other?: TribesAccount;
  text: string;
}

const GROUP_NAMES: Record<BuildGroup, string> = {
  crafting: 'Crafting',
  defense: 'Defense',
  food: 'Food',
  housing: 'Housing',
  materials: 'Materials',
  weapons: 'Weapons',
};

const OTHER: Record<TribesAccount, TribesAccount> = {personal: 'tribe', tribe: 'personal'};

// Everything in the build menu is built from materials, which the country keeps in its warehouse
const PLACES: Record<TribesAccount, string> = {personal: 'Your pack', tribe: 'The warehouse'};

// What the buildings that draw nothing from the ground are for
const PURPOSES: Record<string, string> = {
  furnace: 'Where iron ingots are made.',
  school: 'Research new recipes for the whole country. Grows into a university.',
  factory: 'Upgrade your workshop to make modern goods and vehicles.',
  house: 'A permanent home. Citizenship does not require a house.',
  wagon_yard: 'Its wagons collect what nearby farms, camps and mines make, so nobody has to.',
  workshop: 'Where tools are made. Heavy weapons and the fortress need one.',
};

// "stone", "timber and stone" or "timber, stone and bread"
export const listWords = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : (words[0] ?? '');

// Which of the menu's groups something belongs to: what it gives the country decides
export const buildGroup = (catalog: Catalog, item: string): BuildGroup => {
  if (catalog.units[item]) return 'weapons';
  if (catalog.defenses[item] !== undefined) return 'defense';
  if (item === 'house') return 'housing';
  // A wagon yard serves the buildings that make materials and food, so it is found beside them
  if (item === 'wagon_yard') return 'materials';
  const resource = catalog.buildings[item]?.resource;
  if (resource) return catalog.food_items.includes(resource) ? 'food' : 'materials';
  return 'crafting';
};

// What a citizen can build on a plot, the way the server places it: docks and war galleys on the sea, every other
// building, defense and weapon on land. The warehouse, the food store and the treasury are left out: every country
// has one of each from kickoff and can never build another. They come group by group, housing first, and in the
// catalog's order within a group.
export const buildChoices = (catalog: Catalog, terrain: string | undefined) =>
  [...Object.keys(catalog.buildings), ...Object.keys(catalog.defenses), ...Object.keys(catalog.units)]
    .filter(
      (entry) =>
        !isTown(catalog, entry) &&
        !catalog.buildings[entry]?.upgrades_from &&
        SEA_ITEMS.includes(entry) === (terrain === 'sea'),
    )
    .sort((first, second) => GROUPS.indexOf(buildGroup(catalog, first)) - GROUPS.indexOf(buildGroup(catalog, second)));

// The viewer's country, which holds the stores the menu builds from and the furnace and workshop it has
const countryOf = (state: TribesState) => state.tribes.find((entry) => entry.id === state.viewer?.tribe_id);

// The goods in the place a job takes its materials from: the viewer's own pack or their country's warehouse. Goods set
// aside for queued work have already left them.
const stockOf = (state: TribesState, source: TribesAccount) =>
  source === 'personal' ? state.viewer?.inventory : countryOf(state)?.inventory;

// What `stock` lacks for `needs`, as phrases such as "20 stone" or "40 stone blocks"
const shortfall = (needs: TribesInventory, stock: TribesInventory | null | undefined) =>
  Object.entries(needs).flatMap(([good, amount]) => {
    const missing = amount - (stock?.[good] ?? 0);
    return missing > 0 ? [goodsName(good, missing)] : [];
  });

// The viewer's country's furnace or workshop, if it has one. A site still under construction counts as having one,
// as a country can have only one of each, but nothing can be made at it or built with it yet.
const facilityOf = (state: TribesState, facility: string) =>
  countryOf(state)?.sites?.[facility as TribesSiteName] ??
  (facility === 'workshop' ? countryOf(state)?.sites?.factory : null) ??
  null;

// Whether the viewer's country has a finished furnace or workshop, as heavy weapons and the fortress need. One that is
// being upgraded stays in use.
export const hasFacility = (state: TribesState, facility: string) => {
  const site = facilityOf(state, facility);
  return !!site && site.status !== 'constructing';
};

// New work waits for the viewer's own queued and running work.
const nextStart = (state: TribesState, now: number) => {
  const waiting = state.jobs.filter(
    (job) => job.user_id === state.viewer?.id && (job.status === 'queued' || job.status === 'working'),
  );
  return Math.max(now, ...waiting.map((job) => Date.parse(job.end_at)));
};

// The server refuses work that would end after the tournament or further ahead than one queue's length.
export const schedule = (state: TribesState, now: number, seconds: number, start = nextStart(state, now)) => {
  const finish = start + seconds * 1000;
  let problem: 'end' | 'queue' | null = null;
  if (finish > Date.parse(state.tournament.ends_at)) problem = 'end';
  else if (finish - now > state.catalog.queue_seconds * 1000) problem = 'queue';
  return {finish, problem};
};

// How many of the same thing can be built right now, and what keeps more from being built
export interface PlanRoom {
  most: number;
  text: string;
}

// How many of something could be built one after another, starting now: as many as the store has materials for, as
// fit in the viewer's work queue and before the end of the tournament, and as one order can name
export const planRoom = ({
  item,
  now,
  source,
  state,
}: {
  item: string;
  now: number;
  source: TribesAccount;
  state: TribesState;
}): PlanRoom => {
  const {catalog} = state;
  const stock = stockOf(state, source);
  const needs = Object.entries(catalog.recipes[item]?.inputs ?? {});
  const seconds = recipeSeconds(catalog, countryOf(state), item);
  const free = schedule(state, now, 0).finish;
  const until = (end: number) => (seconds > 0 ? Math.max(0, Math.floor((end - free) / (seconds * 1000))) : Infinity);
  const rooms = [
    {
      most: Math.min(Infinity, ...needs.map(([good, amount]) => Math.floor((stock?.[good] ?? 0) / amount))),
      say: (most: number) => `${PLACES[source]} has materials for ${count(most)}.`,
    },
    {
      most: until(now + catalog.queue_seconds * 1000),
      say: (most: number) => `Your work queue has room for ${count(most)}.`,
    },
    {
      most: until(Date.parse(state.tournament.ends_at)),
      say: (most: number) => `Only ${count(most)} can be finished before the tournament ends.`,
    },
    {most: catalog.bulk_limit ?? 1, say: (most: number) => `${count(most)} is the most at a time.`},
  ];
  const tightest = rooms.reduce((least, entry) => (entry.most < least.most ? entry : least));
  return {most: tightest.most, text: tightest.say(tightest.most)};
};

// Why the server would refuse a job right now, checked in the order it checks: whether the work fits before the
// tournament ends and within one queue's length, then the materials. Null when nothing stands in the way. The server
// stays the authority; this only says so before anything is sent.
export const workBlocker = ({
  needs,
  now,
  seconds,
  source,
  state,
  what,
}: {
  needs: TribesInventory;
  now: number;
  seconds: number;
  source: TribesAccount;
  state: TribesState;
  what: string;
}) => {
  const {problem} = schedule(state, now, seconds);
  if (problem === 'end') return `The ${what} would finish after the tournament ends.`;
  if (problem === 'queue') {
    const hours = Math.round(state.catalog.queue_seconds / 3600);
    return `Your queue is too full: the ${what} would end over ${hours} hours from now.`;
  }
  const stock = stockOf(state, source);
  const missing = shortfall(needs, stock);
  if (!missing.length) return null;
  // A claim costs bread as well as materials, and the country keeps food in its food store
  const place = goodsPlace(
    state.catalog,
    source,
    Object.keys(needs).filter((good) => needs[good] > (stock?.[good] ?? 0)),
  );
  return `${sentenceStart(place)} ${place.includes(' and ') ? 'are' : 'is'} short of ${listWords(missing)}.`;
};

// Why something in the build menu cannot be built right now: ground the open plot does not have, then in the order
// the server checks, a furnace or workshop the country already has, the facility it needs, the work queue, then the
// materials. Null when it can be. `ground` says why the open plot has no place for something, where the menu is for
// one plot: a building that draws a resource from the ground stands on free ground that holds it.
export const buildProblem = ({
  ground,
  item,
  now,
  source,
  start,
  state,
}: {
  ground?: Record<string, string>;
  item: string;
  now: number;
  source: TribesAccount;
  start?: number;
  state: TribesState;
}): BuildProblem | null => {
  const recipe = state.catalog.recipes[item];
  if (!recipe) return {kind: 'catalog', text: 'Not in the catalog.'};
  if (!knowsRecipe(state.catalog, countryOf(state), item))
    return {kind: 'research', text: `${researchLabel(state.catalog, countryOf(state), item)}.`};
  if (ground?.[item]) return {kind: 'ground', text: ground[item]};
  if (isFacility(state.catalog, item) && facilityOf(state, item))
    return {kind: 'only', text: 'Your country has one, and can have only one.'};
  if (recipe.facility && !hasFacility(state, recipe.facility))
    return {kind: 'facility', text: `Needs a finished ${label(recipe.facility).toLowerCase()}.`};
  // A weapon that needs the workshop is built faster at each of its levels
  const {problem} = schedule(state, now, recipeSeconds(state.catalog, countryOf(state), item), start);
  if (problem === 'end') return {kind: 'end', text: 'Would finish after the tournament.'};
  if (problem === 'queue') return {kind: 'queue', text: 'Your work queue is too full.'};
  const missing = shortfall(recipe.inputs, stockOf(state, source));
  return missing.length ? {kind: 'materials', text: `Short of ${listWords(missing)}.`} : null;
};

interface BuildOptions {
  choices: string[];
  ground?: Record<string, string>;
  now: number;
  source: TribesAccount;
  state: TribesState;
}

// The cards, the advice above them and the blocker tracker all need the same answers. Read the queue once
// for the entire menu and keep each card's reason in priority order, even when another blocker is hidden.
const assessOptions = ({choices, ground, now, source, state}: BuildOptions) => {
  const start = nextStart(state, now);
  const problems = new Map(choices.map((item) => [item, buildProblem({ground, item, now, source, start, state})]));
  const queueClear = choices.every((item) => {
    if (!state.catalog.recipes[item]) return true;
    const seconds = recipeSeconds(state.catalog, countryOf(state), item);
    return schedule(state, now, seconds, start).finish - now <= state.catalog.queue_seconds * 1000;
  });
  return {problems, queueClear};
};

// A hidden lower-priority reason is unknown, not cleared. Only explicit underlying clearance resolves it.
export const buildBlockerConditions = (
  options: BuildOptions,
  {problems, queueClear} = assessOptions(options),
): Partial<Record<BlockerReason, boolean>> => {
  const {choices, source, state} = options;
  const eligible = choices.filter((item) => state.catalog.recipes[item]);
  const shown = eligible.map((item) => problems.get(item)?.kind);
  const stock = stockOf(state, source);
  const materialsClear = eligible.every((item) =>
    Object.entries(state.catalog.recipes[item].inputs).every(([good, amount]) => (stock?.[good] ?? 0) >= amount),
  );
  const facilityClear = eligible.every((item) => {
    const {facility} = state.catalog.recipes[item];
    return !facility || hasFacility(state, facility);
  });
  const conditions: Partial<Record<BlockerReason, boolean>> = {};
  if (shown.includes('materials') || materialsClear) conditions.insufficient_materials = shown.includes('materials');
  if (shown.includes('facility') || facilityClear) conditions.missing_facility = shown.includes('facility');
  if (shown.includes('queue') || queueClear) conditions.queue_full = shown.includes('queue');
  return conditions;
};

// The same, as the words alone
export const buildBlocker = (args: {
  ground?: Record<string, string>;
  item: string;
  now: number;
  source: TribesAccount;
  state: TribesState;
}) => buildProblem(args)?.text ?? null;

// The materials of `needs` that `stock` holds too little of
const lacking = (needs: TribesInventory, stock: TribesInventory | null | undefined) =>
  Object.keys(needs).filter((good) => (stock?.[good] ?? 0) < needs[good]);

// "everything here", "the dock" or "12 of the 15 here"
const scope = (items: string[], choices: string[]) => {
  if (items.length === 1) return `the ${label(items[0]).toLowerCase()}`;
  if (items.length < choices.length) return `${count(items.length)} of the ${count(choices.length)} here`;
  return 'everything here';
};

// What the menu says once, above the cards. Most of what cannot be built is usually held back by one thing: the store
// is short of a material every building needs, or the viewer's queue is full. Saying so once leaves each card free to
// say what it is for, and gives room for the button that helps.
export const shelfNote = (options: BuildOptions, {problems} = assessOptions(options)): ShelfNote => {
  const {choices, source, state} = options;
  const {catalog} = state;
  const place = PLACES[source];
  const stock = stockOf(state, source);
  const inputsOf = (item: string) => catalog.recipes[item]?.inputs ?? {};
  const kindOf = (item: string) => problems.get(item)?.kind;
  // The work does not fit, which the server refuses before it looks at the materials
  const late = choices.filter((item) => kindOf(item) === 'end' || kindOf(item) === 'queue');
  // Count every visible option's materials, even when another requirement also prevents building it.
  const short = choices.filter((item) => lacking(inputsOf(item), stock).length > 0);
  const missingFacilities = choices.flatMap((item) => {
    const facility = catalog.recipes[item]?.facility;
    return facility && !hasFacility(state, facility) ? [facility] : [];
  });
  const requirements = Array.from(new Set(missingFacilities)).map((facility) => {
    const total = missingFacilities.filter((entry) => entry === facility).length;
    return `${plural(total, 'option')} ${total === 1 ? 'requires' : 'require'} a finished ${label(facility).toLowerCase()}.`;
  });
  const researchLocked = choices.filter((item) => kindOf(item) === 'research').length;
  if (researchLocked)
    requirements.push(
      `${plural(researchLocked, 'option')} ${researchLocked === 1 ? 'requires' : 'require'} research at your school.`,
    );
  const withRequirements = (text: string) => [text, ...requirements].join(' ');
  if (late.length && late.length >= choices.filter((item) => kindOf(item) === 'materials').length) {
    const ends = late.filter((item) => kindOf(item) === 'end');
    if (ends.length > late.length / 2)
      return {kind: 'end', text: `The tournament ends before ${scope(late, choices)} could be finished.`};
    return {kind: 'queue', text: `Your work queue is too full for ${scope(late, choices)}.`};
  }
  if (!short.length)
    return {kind: 'ready', text: withRequirements(`${place} has the materials for ${scope(choices, choices)}.`)};
  // Every material some card lacks, in the order the catalog lists goods
  const listed = (good: string) => (catalog.items.includes(good) ? catalog.items.indexOf(good) : catalog.items.length);
  const goods = Array.from(new Set(short.flatMap((item) => lacking(inputsOf(item), stock)))).sort(
    (a, b) => listed(a) - listed(b),
  );
  const gathered = Object.values(catalog.land).map((entry) => entry.resource);
  const good = goods.find((entry) => gathered.includes(entry)) ?? goods.find((entry) => catalog.recipes[entry]);
  const fetch: ShelfNote['fetch'] = good ? {good, how: gathered.includes(good) ? 'gather' : 'craft'} : undefined;
  const elsewhere = stockOf(state, OTHER[source]);
  const other =
    short.filter((item) => lacking(inputsOf(item), elsewhere).length > 0).length < short.length
      ? OTHER[source]
      : undefined;
  // Keep exact quantities when the options share one recipe, including a single option on a sea plot.
  const alike = short.every((item) => JSON.stringify(inputsOf(item)) === JSON.stringify(inputsOf(short[0])));
  if (short.length === choices.length && !alike)
    return {
      fetch,
      kind: 'materials',
      other,
      text: withRequirements(`${place} lacks materials for all ${count(choices.length)} options.`),
    };
  if (!alike) {
    // Weapons and defenses are each made of their own goods, and a long list of them says less than "materials"
    const names = goods.length > 4 ? 'materials' : listWords(goods.map((entry) => pluralName(catalog, entry)));
    return {
      fetch,
      kind: 'materials',
      other,
      text: withRequirements(`${place} is short of ${names} for ${scope(short, choices)}.`),
    };
  }
  const buildings = choices.filter((item) => catalog.buildings[item]);
  let subject = `${count(short.length)} of the ${count(choices.length)} here need`;
  if (short.length === 1) subject = `The ${label(short[0]).toLowerCase()} needs`;
  else if (short.length === buildings.length && short.every((item) => buildings.includes(item)))
    subject = 'Every building needs';
  else if (short.length === choices.length) subject = 'Everything here needs';
  const costs = listWords(Object.entries(inputsOf(short[0])).map(([entry, amount]) => goodsName(entry, amount)));
  const held = listWords(
    goods.map((entry) => (stock?.[entry] ? goodsName(entry, stock[entry]) : `no ${pluralName(catalog, entry)}`)),
  );
  return {fetch, kind: 'materials', other, text: withRequirements(`${subject} ${costs}. ${place} has ${held}.`)};
};

// What a card says the thing is for
const purposeOf = (catalog: Catalog, item: string) => {
  const resource = catalog.buildings[item]?.resource;
  const weapon = catalog.units[item];
  if (resource)
    return catalog.work_reach
      ? `Makes ${label(resource).toLowerCase()} on its own, from the ${label(resource).toLowerCase()} ground around it.`
      : `Makes ${label(resource).toLowerCase()} on its own.`;
  if (weapon)
    return `${count(weapon.damage)} damage, reaching ${weapon.unlimited_range ? 'anywhere' : plural(weapon.range, 'plot')}. ${categoryText(catalog, item)}`;
  if (catalog.defenses[item] !== undefined)
    return `${count(catalog.defenses[item])} health. ${categoryText(catalog, item) || 'Protecting only this plot.'}`;
  return PURPOSES[item] ?? '';
};

// Switching stores changes every cost check, but each recipe keeps the same artwork.
const BuildIcon = memo(ItemIcon);

// Clock ticks can change individual deadlines. Only redraw a card when its actual message or selection changes.
const BuildOption = memo(
  ({
    choices,
    index,
    onPick,
    picked,
    problem,
    ruled,
    showProblem,
    state,
    stock,
  }: {
    choices: string[];
    index: number;
    onPick: (item: string, input: string) => void;
    picked: boolean;
    problem?: string;
    ruled: boolean;
    showProblem: boolean;
    state: TribesState;
    stock?: TribesInventory | null;
  }) => {
    const {catalog} = state;
    const entry = choices[index];
    const pickInput = usePickInput();
    const group = buildGroup(catalog, entry);
    const recipe = catalog.recipes[entry];
    const needs = Object.entries(recipe?.inputs ?? {});
    const seconds = recipeSeconds(catalog, countryOf(state), entry);
    const size = footprintSize(catalog, entry);
    // A stone wall covers one tile, which is not "1 by 1 tiles"
    const spoken = size === 1 ? '1 tile' : `${size} by ${size} tiles`;
    const costs = listWords(needs.map(([good, amount]) => goodsName(good, amount)));
    // The first card of a group carries the group's name, and the group's line stops at its last card
    const first = index === 0 || buildGroup(catalog, choices[index - 1]) !== group;
    const last = index === choices.length - 1 || buildGroup(catalog, choices[index + 1]) !== group;
    return (
      <W.Slot>
        {ruled && (
          <W.Rail $last={last} aria-hidden>
            {first ? GROUP_NAMES[group] : ''}
          </W.Rail>
        )}
        <W.Option
          $blocked={!!problem}
          aria-disabled={!!problem}
          aria-label={`${label(entry)}: ${spoken}, ${duration(seconds)}${
            costs ? `, costs ${costs}` : ''
          }.${problem ? ` ${problem}` : ''}`}
          aria-pressed={picked}
          data-group={group}
          onClick={(event) => {
            if (!problem) onPick(entry, pickInput.inputOf(event));
          }}
          onPointerDownCapture={pickInput.onPointerDownCapture}
          type="button"
        >
          <W.OptionMark $ready={!problem} aria-hidden>
            {problem ? <Lock size={11} strokeWidth={2.5} /> : <Check size={12} strokeWidth={3} />}
          </W.OptionMark>
          <W.OptionTop>
            <BuildIcon item={entry} size={34} />
            <W.OptionName>
              <strong>{label(entry)}</strong>
              <small>
                {footprintLabel(size)} · {duration(seconds)}
              </small>
            </W.OptionName>
          </W.OptionTop>
          <W.OptionNote>
            {purposeOf(catalog, entry)}
            {catalog.recipes[entry]?.research_level ? (
              <small>{researchLabel(catalog, countryOf(state), entry)}</small>
            ) : null}
            {showProblem && <W.OptionProblem>{problem}</W.OptionProblem>}
          </W.OptionNote>
          <W.Costs>
            {needs.map(([good, amount]) => (
              <W.Cost $short={(stock?.[good] ?? 0) < amount} data-part={`${entry} ${good}`} key={good}>
                <BuildIcon item={good} size={16} />
                {count(amount)}
              </W.Cost>
            ))}
          </W.Costs>
        </W.Option>
      </W.Slot>
    );
  },
);

const Build = ({
  choices,
  go,
  ground,
  item,
  now,
  onPick,
  onSource,
  reveal = null,
  source,
  state,
}: {
  // What can stand on this plot
  choices: string[];
  // Opens another section of the game, such as Work with the gather form on a resource
  go?: (section: string) => void;
  // Why the open plot has no place for something, by what it is: a building that draws a resource from the ground
  // needs free ground that holds it. What has a place is left out.
  ground?: Record<string, string>;
  // What the player holds, ready to be placed on the plot map
  item: string | null;
  now: number;
  // A card was picked, with what picked it: 'key', 'mouse', 'pen' or 'touch'. Picking the card in hand puts it back.
  onPick: (item: string, input: string) => void;
  onSource: (source: TribesAccount) => void;
  // A group a link asked for, such as the weapons from the Military page: its first card comes into view. 'any' asks
  // for the menu itself, which opens on its first card.
  reveal?: BuildGroup | 'any' | null;
  source: TribesAccount;
  state: TribesState;
}) => {
  const {catalog} = state;
  const headingId = useId();
  // What the menu says above the cards is about what this plot has a place for
  const {conditions, note, problems} = useMemo(() => {
    const options = {choices, ground, now, source, state};
    const assessment = assessOptions(options);
    const placeable = choices.filter((entry) => !ground?.[entry]);
    return {
      conditions: buildBlockerConditions(options, assessment),
      note: shelfNote({...options, choices: placeable}, assessment),
      problems: assessment.problems,
    };
  }, [choices, ground, now, source, state]);
  // A menu with one group, as on the sea, needs no group names
  const ruled = new Set(choices.map((entry) => buildGroup(catalog, entry))).size > 1;
  const stock = stockOf(state, source);
  // A cost on a card is a small picture and a number. Pointing at it names the material.
  const tip = useBarTip({anchor: 'part'});
  const shelf = tip.bar.ref;
  // Every material something here is built from, in the order the catalog lists goods
  const materials = useMemo(
    () => catalog.items.filter((good) => choices.some((entry) => catalog.recipes[entry]?.inputs[good] !== undefined)),
    [catalog, choices],
  );

  const remedy = useBlockerTracking({
    action: 'queue_job',
    conditions,
    screen: 'world',
    scope: `${state.viewer?.id}:${choices.join(',')}:${Object.keys(ground ?? {})
      .sort()
      .join(',')}`,
    tournamentId: state.tournament.id,
    workKind: 'build',
  });

  const handleSource = (next: TribesAccount) => {
    remedy('insufficient_materials', 'switch_material_source');
    onSource(next);
  };

  // Opens Work with the form that gets the missing material
  const handleFetch = () => {
    if (note.fetch) {
      remedy('insufficient_materials', note.fetch.how === 'gather' ? 'gather_materials' : 'craft_materials');
      go?.(`work?${note.fetch.how}=${note.fetch.good}`);
    }
  };

  // The material a cost stands for, in full color even on a dimmed card, with what the store holds of it. A cost
  // names itself as the card's thing and the material, such as "house timber".
  const renderCostTip = ({part = ''}: BarPointer) => {
    const [entry, good] = part.split(' ');
    return (
      <>
        <S.TipTitle>
          <BuildIcon item={good} size={18} />
          {label(good)}
        </S.TipTitle>
        <S.TipLine>
          Costs {count(catalog.recipes[entry]?.inputs[good] ?? 0)} · {PLACES[source]} has {count(stock?.[good] ?? 0)}
        </S.TipLine>
      </>
    );
  };

  // The group a link asked for is shown once, when the menu opens
  useEffect(() => {
    const wanted = reveal === 'any' ? '[data-group]' : `[data-group="${reveal}"]`;
    const card = reveal && shelf.current?.querySelector<HTMLElement>(wanted);
    if (!card) return;
    card.scrollIntoView?.({behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'center'});
    card.focus({preventScroll: true});
  }, [reveal, shelf]);

  if (!choices.length) {
    return (
      <div>
        <h3>Build</h3>
        <S.Muted>Nothing in the catalog can stand on this plot.</S.Muted>
      </div>
    );
  }

  return (
    <W.Menu aria-labelledby={headingId}>
      <W.MenuHead>
        <div>
          <h3 id={headingId}>Build</h3>
          <S.Hint>
            Pick something, then choose its spot on the plot
            {catalog.work_reach ? ': the map shows what the spot is worth before you build' : ''}. It is built there and
            belongs to the country. Buildings and defenses never move.
          </S.Hint>
        </div>
        <W.MenuSource>
          <AccountField label="Materials from" mode="goods" name="source" onChange={handleSource} value={source} />
        </W.MenuSource>
      </W.MenuHead>
      <W.Stock aria-label={`In ${PLACES[source].toLowerCase()}`} role="group">
        {materials.map((good) => (
          <W.Cost $short={false} key={good}>
            <BuildIcon item={good} size={16} />
            <small>{label(good)}</small>
            {count(stock?.[good] ?? 0)}
          </W.Cost>
        ))}
      </W.Stock>
      <W.ShelfNote>
        <W.ShelfText $ready={note.kind === 'ready'} role="status">
          {note.kind === 'ready' ? <CircleCheck size={15} /> : <TriangleAlert size={15} />}
          {note.text}
        </W.ShelfText>
        <W.ShelfActions>
          {note.other && (
            <S.Button $secondary $size="small" onClick={() => handleSource(OTHER[source])} type="button">
              Use {PLACES[OTHER[source]].toLowerCase()}
            </S.Button>
          )}
          {note.fetch && go && (
            <S.Button $secondary $size="small" onClick={handleFetch} type="button">
              {note.fetch.how === 'gather' ? 'Gather' : 'Craft'} {pluralName(catalog, note.fetch.good)}
            </S.Button>
          )}
          {note.kind === 'queue' && go && (
            <S.Button
              $secondary
              $size="small"
              onClick={() => {
                remedy('queue_full', 'open_queue');
                go('work');
              }}
              type="button"
            >
              View your queue
            </S.Button>
          )}
        </W.ShelfActions>
      </W.ShelfNote>
      <W.Shelf {...tip.bar} aria-labelledby={headingId} role="group">
        {choices.map((entry, index) => {
          const problem = problems.get(entry);
          // The line above the cards already mentions the main problem. A late finish and a full queue are one matter there.
          const said = problem?.kind === 'end' ? 'queue' : problem?.kind;
          return (
            <BuildOption
              choices={choices}
              index={index}
              key={entry}
              onPick={onPick}
              picked={entry === item}
              problem={problem?.text}
              ruled={ruled}
              showProblem={!!problem && said !== (note.kind === 'end' ? 'queue' : note.kind)}
              state={state}
              stock={stock}
            />
          );
        })}
      </W.Shelf>
      {tip.renderTip(renderCostTip)}
    </W.Menu>
  );
};

export default Build;
