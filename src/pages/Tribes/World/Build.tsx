// The build menu: everything that can stand on the open plot, as cards in groups. Picking a card puts that building in
// the player's hand, and the plot map takes it from there. Every card says what the thing is for. What keeps most of
// them from being built, such as a store short of timber, is said once above the cards, with the button that helps.

import {MouseEvent, useId} from 'react';
import {CircleCheck, TriangleAlert} from 'lucide-react';

import {TribesAccount, TribesInventory, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, count, duration, label} from '../common';
import {goodsName, pluralName} from '../Inventory/model';
import {SEA_ITEMS} from '../IsoMap/placement';
import {footprintLabel, footprintSize} from '../PlotMap/model';
import {usePickInput} from '../PlotMap/usePickInput';
import * as S from '../Styles';

import * as W from './Styles';

type Catalog = TribesState['catalog'];

// The menu's groups, in the order a growing country comes to need them
const GROUPS = ['housing', 'food', 'materials', 'crafting', 'storage', 'defense'] as const;

export type BuildGroup = (typeof GROUPS)[number];

// Why something in the build menu cannot be built right now. `text` fits on a card.
export interface BuildProblem {
  kind: 'catalog' | 'end' | 'facility' | 'materials' | 'queue';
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
  storage: 'Storage',
};

const OTHER: Record<TribesAccount, TribesAccount> = {personal: 'tribe', tribe: 'personal'};

const PLACES: Record<TribesAccount, string> = {personal: 'Your pack', tribe: 'Country storage'};

// What the buildings that draw nothing from the ground are for
const PURPOSES: Record<string, string> = {
  furnace: 'Needed to make iron ingots.',
  house: 'A home for one more citizen.',
  silo: 'More room for food.',
  warehouse: 'More room for goods.',
  workshop: 'Needed for tools and heavy weapons.',
};

const STORES = ['silo', 'warehouse'];

// "stone", "timber and stone" or "timber, stone and bread"
export const listWords = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : (words[0] ?? '');

// Which of the menu's groups something belongs to: what it gives the country decides
export const buildGroup = (catalog: Catalog, item: string): BuildGroup => {
  if (catalog.defenses[item] !== undefined) return 'defense';
  if (item === 'house') return 'housing';
  const resource = catalog.buildings[item]?.resource;
  if (resource) return catalog.food_items.includes(resource) ? 'food' : 'materials';
  return STORES.includes(item) ? 'storage' : 'crafting';
};

// What can stand on a plot, the way the server places it: docks on the sea, every other building and defense on land.
// They come group by group, housing first, and in the catalog's order within a group.
export const buildChoices = (catalog: Catalog, terrain: string | undefined) =>
  [...Object.keys(catalog.buildings), ...Object.keys(catalog.defenses)]
    .filter((entry) => SEA_ITEMS.includes(entry) === (terrain === 'sea'))
    .sort((first, second) => GROUPS.indexOf(buildGroup(catalog, first)) - GROUPS.indexOf(buildGroup(catalog, second)));

// The goods in the place a job takes its materials from: the viewer's own pack or their country's storage. Goods set
// aside for queued work have already left them.
const stockOf = (state: TribesState, source: TribesAccount) =>
  source === 'personal'
    ? state.viewer?.inventory
    : state.tribes.find((entry) => entry.id === state.viewer?.tribe_id)?.inventory;

// What `stock` lacks for `needs`, as phrases such as "20 stone" or "40 stone blocks"
const shortfall = (needs: TribesInventory, stock: TribesInventory | null | undefined) =>
  Object.entries(needs).flatMap(([good, amount]) => {
    const missing = amount - (stock?.[good] ?? 0);
    return missing > 0 ? [goodsName(good, missing)] : [];
  });

// Whether the viewer's country has a finished facility, as crafting some things needs. The snapshot counts a
// country's buildings by plot, sites included, and lists the construction still under way.
const hasFacility = (state: TribesState, facility: string) => {
  const standing = state.plots
    .filter((plot) => plot.tribe_id !== null && plot.tribe_id === state.viewer?.tribe_id)
    .reduce((total, plot) => total + plot.buildings.filter((entry) => entry === facility).length, 0);
  const rising = state.jobs.filter(
    (job) => job.kind === 'build' && job.item === facility && (job.status === 'queued' || job.status === 'working'),
  ).length;
  return standing > rising;
};

// When new work of `seconds` would finish: it waits for the viewer's own queued and running work. The server refuses
// work that would end after the tournament or further ahead than one queue's length.
export const schedule = (state: TribesState, now: number, seconds: number) => {
  const waiting = state.jobs.filter(
    (job) => job.user_id === state.viewer?.id && (job.status === 'queued' || job.status === 'working'),
  );
  const finish = Math.max(now, ...waiting.map((job) => Date.parse(job.end_at))) + seconds * 1000;
  let problem: 'end' | 'queue' | null = null;
  if (finish > Date.parse(state.tournament.ends_at)) problem = 'end';
  else if (finish - now > state.catalog.queue_seconds * 1000) problem = 'queue';
  return {finish, problem};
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
  const missing = shortfall(needs, stockOf(state, source));
  return missing.length ? `${PLACES[source]} is short of ${listWords(missing)}.` : null;
};

// Why something in the build menu cannot be built right now, in the order the server checks: the facility it needs,
// the work queue, then the materials. Null when it can be.
export const buildProblem = ({
  item,
  now,
  source,
  state,
}: {
  item: string;
  now: number;
  source: TribesAccount;
  state: TribesState;
}): BuildProblem | null => {
  const recipe = state.catalog.recipes[item];
  if (!recipe) return {kind: 'catalog', text: 'Not in the catalog.'};
  if (recipe.facility && !hasFacility(state, recipe.facility))
    return {kind: 'facility', text: `Needs a finished ${label(recipe.facility).toLowerCase()}.`};
  const {problem} = schedule(state, now, recipe.seconds);
  if (problem === 'end') return {kind: 'end', text: 'Would finish after the tournament.'};
  if (problem === 'queue') return {kind: 'queue', text: 'Your work queue is too full.'};
  const missing = shortfall(recipe.inputs, stockOf(state, source));
  return missing.length ? {kind: 'materials', text: `Short of ${listWords(missing)}.`} : null;
};

// The same, as the words alone
export const buildBlocker = (args: {item: string; now: number; source: TribesAccount; state: TribesState}) =>
  buildProblem(args)?.text ?? null;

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
export const shelfNote = ({
  choices,
  now,
  source,
  state,
}: {
  choices: string[];
  now: number;
  source: TribesAccount;
  state: TribesState;
}): ShelfNote => {
  const {catalog} = state;
  const place = PLACES[source];
  const stock = stockOf(state, source);
  const inputsOf = (item: string) => catalog.recipes[item]?.inputs ?? {};
  const kindOf = (item: string) => buildProblem({item, now, source, state})?.kind;
  // The work does not fit, which the server refuses before it looks at the materials
  const late = choices.filter((item) => kindOf(item) === 'end' || kindOf(item) === 'queue');
  const short = choices.filter((item) => lacking(inputsOf(item), stock).length > 0);
  if (late.length && late.length >= choices.filter((item) => kindOf(item) === 'materials').length) {
    const ends = late.filter((item) => kindOf(item) === 'end');
    if (ends.length > late.length / 2)
      return {kind: 'end', text: `The tournament ends before ${scope(late, choices)} could be finished.`};
    return {kind: 'queue', text: `Your work queue is too full for ${scope(late, choices)}.`};
  }
  if (!short.length) return {kind: 'ready', text: `${place} has the materials for ${scope(choices, choices)}.`};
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
  // The cards that are short all cost the same, as every building does, so the cost is worth saying in full
  const alike = short.every((item) => JSON.stringify(inputsOf(item)) === JSON.stringify(inputsOf(short[0])));
  if (!alike) {
    const names = listWords(goods.map((entry) => pluralName(catalog, entry)));
    return {fetch, kind: 'materials', other, text: `${place} is short of ${names} for ${scope(short, choices)}.`};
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
  return {fetch, kind: 'materials', other, text: `${subject} ${costs}. ${place} has ${held}.`};
};

// What a card says the thing is for
const purposeOf = (catalog: Catalog, item: string) => {
  const resource = catalog.buildings[item]?.resource;
  if (resource) return `Makes ${label(resource).toLowerCase()} on its own.`;
  if (catalog.defenses[item] !== undefined) return `Adds ${count(catalog.defenses[item])} defense.`;
  return PURPOSES[item] ?? '';
};

const Build = ({
  choices,
  go,
  item,
  now,
  onPick,
  onSource,
  source,
  state,
}: {
  // What can stand on this plot
  choices: string[];
  // Opens another section of the game, such as Production with the gather form on a resource
  go?: (section: string) => void;
  // What the player holds, ready to be placed on the plot map
  item: string | null;
  now: number;
  // A card was picked, with what picked it: 'key', 'mouse', 'pen' or 'touch'. Picking the card in hand puts it back.
  onPick: (item: string, input: string) => void;
  onSource: (source: TribesAccount) => void;
  source: TribesAccount;
  state: TribesState;
}) => {
  const {catalog} = state;
  const headingId = useId();
  const note = shelfNote({choices, now, source, state});
  const pickInput = usePickInput();
  // A menu with one group, as on the sea, needs no group names
  const ruled = new Set(choices.map((entry) => buildGroup(catalog, entry))).size > 1;
  const stock = stockOf(state, source);
  // Every material something here is built from, in the order the catalog lists goods
  const materials = catalog.items.filter((good) =>
    choices.some((entry) => catalog.recipes[entry]?.inputs[good] !== undefined),
  );

  // Opens Production with the form that gets the missing material, set to deliver it to the store being built from
  const handleFetch = () => {
    if (!note.fetch) return;
    go?.(`production?${note.fetch.how}=${note.fetch.good}${source === 'personal' ? '&to=personal' : ''}`);
  };

  const handlePick = (event: MouseEvent<HTMLButtonElement>, entry: string, blocked: boolean) => {
    if (!blocked) onPick(entry, pickInput.inputOf(event));
  };

  const renderOption = (entry: string, index: number) => {
    const group = buildGroup(catalog, entry);
    const problem = buildProblem({item: entry, now, source, state});
    const recipe = catalog.recipes[entry];
    const needs = Object.entries(recipe?.inputs ?? {});
    const size = footprintSize(catalog, entry);
    // A stone wall covers one tile, which is not "1 by 1 tiles"
    const spoken = size === 1 ? '1 tile' : `${size} by ${size} tiles`;
    const costs = listWords(needs.map(([good, amount]) => goodsName(good, amount)));
    // The first card of a group carries the group's name, and the group's line stops at its last card
    const first = index === 0 || buildGroup(catalog, choices[index - 1]) !== group;
    const last = index === choices.length - 1 || buildGroup(catalog, choices[index + 1]) !== group;
    // What the line above the cards already says is not said again here. A late finish and a full queue are one
    // matter there.
    const said = problem?.kind === 'end' ? 'queue' : problem?.kind;
    const own = problem && said !== (note.kind === 'end' ? 'queue' : note.kind) ? problem.text : null;
    return (
      <W.Slot key={entry}>
        {ruled && (
          <W.Rail $last={last} aria-hidden>
            {first ? GROUP_NAMES[group] : ''}
          </W.Rail>
        )}
        <W.Option
          $blocked={!!problem}
          aria-disabled={!!problem}
          aria-label={`${label(entry)}: ${spoken}, ${duration(recipe?.seconds ?? 0)}${
            costs ? `, costs ${costs}` : ''
          }.${problem ? ` ${problem.text}` : ''}`}
          aria-pressed={entry === item}
          data-group={group}
          onClick={(event) => handlePick(event, entry, !!problem)}
          type="button"
        >
          <W.OptionTop>
            <ItemIcon item={entry} size={34} />
            <W.OptionName>
              <strong>{label(entry)}</strong>
              <small>
                {footprintLabel(size)} · {duration(recipe?.seconds ?? 0)}
              </small>
            </W.OptionName>
          </W.OptionTop>
          <W.OptionNote>
            {purposeOf(catalog, entry)}
            {own && <W.OptionProblem>{own}</W.OptionProblem>}
          </W.OptionNote>
          <W.Costs>
            {needs.map(([good, amount]) => (
              <W.Cost $short={(stock?.[good] ?? 0) < amount} key={good}>
                <ItemIcon item={good} size={16} />
                {count(amount)}
              </W.Cost>
            ))}
          </W.Costs>
        </W.Option>
      </W.Slot>
    );
  };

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
          <S.Hint>Pick a building, then choose its spot on the plot. Finished buildings cannot be moved.</S.Hint>
        </div>
        <W.MenuSource>
          <AccountField label="Materials from" mode="goods" name="source" onChange={onSource} value={source} />
        </W.MenuSource>
      </W.MenuHead>
      <W.Stock aria-label={`In ${PLACES[source].toLowerCase()}`} role="group">
        {materials.map((good) => (
          <W.Cost $short={false} key={good}>
            <ItemIcon item={good} size={16} />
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
            <S.Button $secondary $size="small" onClick={() => onSource(OTHER[source])} type="button">
              Use {PLACES[OTHER[source]].toLowerCase()}
            </S.Button>
          )}
          {note.fetch && go && (
            <S.Button $secondary $size="small" onClick={handleFetch} type="button">
              {note.fetch.how === 'gather' ? 'Gather' : 'Craft'} {pluralName(catalog, note.fetch.good)}
            </S.Button>
          )}
          {note.kind === 'queue' && go && (
            <S.Button $secondary $size="small" onClick={() => go('production')} type="button">
              View your queue
            </S.Button>
          )}
        </W.ShelfActions>
      </W.ShelfNote>
      <W.Shelf aria-labelledby={headingId} onPointerDownCapture={pickInput.onPointerDownCapture} role="group">
        {choices.map(renderOption)}
      </W.Shelf>
    </W.Menu>
  );
};

export default Build;
