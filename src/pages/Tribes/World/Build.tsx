// The build menu: everything that can stand on the open plot, as cards. Picking a card puts that building in the
// player's hand, and the plot map takes it from there. A card that cannot be built right now says why on its face, so
// nothing is picked up only to be refused.

import {MouseEvent, useId, useRef} from 'react';

import {TribesAccount, TribesInventory, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {AccountField, count, duration, label} from '../common';
import {goodsName} from '../Inventory/model';
import {SEA_ITEMS} from '../IsoMap/placement';
import {footprintLabel, footprintSize} from '../PlotMap/model';
import * as S from '../Styles';

import * as W from './Styles';

type Catalog = TribesState['catalog'];

const PLACES: Record<TribesAccount, string> = {personal: 'Your pack', tribe: 'Country storage'};

// What the buildings that draw nothing from the ground are for
const PURPOSES: Record<string, string> = {
  furnace: 'Smelts iron ingots.',
  house: 'Four permanent beds.',
  silo: 'More room for food.',
  warehouse: 'More room for goods.',
  workshop: 'Crafts tools and heavy weapons.',
};

// "stone", "timber and stone" or "timber, stone and bread"
export const listWords = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : (words[0] ?? '');

// What can stand on a plot, the way the server places it: docks on the sea, every other building and defense on land.
// Houses come first, as the thing built most.
export const buildChoices = (catalog: Catalog, terrain: string | undefined) =>
  [...Object.keys(catalog.buildings), ...Object.keys(catalog.defenses)]
    .filter((entry) => SEA_ITEMS.includes(entry) === (terrain === 'sea'))
    .sort((first, second) => Number(second === 'house') - Number(first === 'house'));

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

// Why something in the build menu cannot be built right now, in the few words a card has room for and in the order
// the server checks: the facility it needs, the work queue, then the materials. Null when it can be.
export const buildBlocker = ({
  item,
  now,
  source,
  state,
}: {
  item: string;
  now: number;
  source: TribesAccount;
  state: TribesState;
}) => {
  const recipe = state.catalog.recipes[item];
  if (!recipe) return 'Not in the catalog.';
  if (recipe.facility && !hasFacility(state, recipe.facility))
    return `Needs a finished ${label(recipe.facility).toLowerCase()}.`;
  const {problem} = schedule(state, now, recipe.seconds);
  if (problem === 'end') return 'Would finish after the tournament.';
  if (problem === 'queue') return 'Your work queue is too full.';
  const missing = shortfall(recipe.inputs, stockOf(state, source));
  return missing.length ? `Short of ${listWords(missing)}.` : null;
};

// What a card says the thing is for
const purposeOf = (catalog: Catalog, item: string) => {
  const resource = catalog.buildings[item]?.resource;
  if (resource) return `Produces ${label(resource).toLowerCase()}.`;
  if (catalog.defenses[item] !== undefined) return `Adds ${count(catalog.defenses[item])} defense.`;
  return PURPOSES[item] ?? '';
};

const Build = ({
  choices,
  item,
  now,
  onPick,
  onSource,
  source,
  state,
}: {
  // What can stand on this plot
  choices: string[];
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
  // The kind of pointer that last pressed in the menu. A press by a finger is followed by a click that does not say so.
  const pressedWith = useRef('mouse');
  const stock = stockOf(state, source);
  // Every material something here is built from, in the order the catalog lists goods
  const materials = catalog.items.filter((good) =>
    choices.some((entry) => catalog.recipes[entry]?.inputs[good] !== undefined),
  );

  // A click that no press came before was made with the keyboard
  const handlePick = (event: MouseEvent<HTMLButtonElement>, entry: string, blocked: boolean) => {
    if (blocked) return;
    onPick(entry, event.detail === 0 ? 'key' : pressedWith.current);
  };

  const renderOption = (entry: string) => {
    const blocker = buildBlocker({item: entry, now, source, state});
    const recipe = catalog.recipes[entry];
    const needs = Object.entries(recipe?.inputs ?? {});
    const size = footprintSize(catalog, entry);
    // A stone wall covers one tile, which is not "1 by 1 tiles"
    const spoken = size === 1 ? '1 tile' : `${size} by ${size} tiles`;
    const costs = listWords(needs.map(([good, amount]) => goodsName(good, amount)));
    return (
      <W.Option
        $blocked={!!blocker}
        aria-disabled={!!blocker}
        aria-label={`${label(entry)}: ${spoken}, ${duration(recipe?.seconds ?? 0)}${
          costs ? `, costs ${costs}` : ''
        }.${blocker ? ` ${blocker}` : ''}`}
        aria-pressed={entry === item}
        key={entry}
        onClick={(event) => handlePick(event, entry, !!blocker)}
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
        <W.OptionNote $warning={!!blocker}>{blocker ?? purposeOf(catalog, entry)}</W.OptionNote>
        <W.Costs>
          {needs.map(([good, amount]) => (
            <W.Cost $short={(stock?.[good] ?? 0) < amount} key={good}>
              <ItemIcon item={good} size={16} />
              {count(amount)}
            </W.Cost>
          ))}
        </W.Costs>
      </W.Option>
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
      <W.Shelf
        aria-labelledby={headingId}
        onPointerDownCapture={(event) => {
          pressedWith.current = event.pointerType || 'mouse';
        }}
        role="group"
      >
        {choices.map(renderOption)}
      </W.Shelf>
    </W.Menu>
  );
};

export default Build;
