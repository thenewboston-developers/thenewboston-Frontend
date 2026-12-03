import {ChangeEvent, useEffect, useId, useRef, useState} from 'react';
import {Hammer, MapPin, X} from 'lucide-react';

import {TribesAccount, TribesInventory, TribesState} from 'types/tribes';

import {AccountField, count, date, duration, label} from '../common';
import {goodsName} from '../Inventory/model';
import {PlacementCheck, PLOT_TILES, PROBLEM_TEXT, SEA_ITEMS} from '../IsoMap/placement';
import {Cell} from '../mapGeometry';
import {footprintSize} from '../PlotMap/model';
import * as S from '../Styles';

import * as W from './Styles';

type Catalog = TribesState['catalog'];

const PLACES: Record<TribesAccount, string> = {personal: 'Your pack', tribe: 'Country storage'};

// "stone", "timber and stone" or "timber, stone and bread"
export const listWords = (words: string[]) =>
  words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words[words.length - 1]}` : (words[0] ?? '');

// What can stand on a plot, the way the server places it: docks on the sea, every other building and defense on land
export const buildChoices = (catalog: Catalog, terrain: string | undefined) =>
  [...Object.keys(catalog.buildings), ...Object.keys(catalog.defenses)].filter(
    (entry) => SEA_ITEMS.includes(entry) === (terrain === 'sea'),
  );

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

// Whether a footprint of `size` from this top-left tile stays inside the plot
const fits = (cell: Cell, size: number) => cell.x + size <= PLOT_TILES && cell.y + size <= PLOT_TILES;

// The tile a column or row field names, from 1 to 16, or null while it holds anything else
const tileNumber = (text: string) => {
  const value = Number(text);
  return text.trim() !== '' && Number.isInteger(value) && value >= 1 && value <= PLOT_TILES ? value : null;
};

// The top-left tile the two fields name, once both hold a tile of the plot
const typedSpot = (column: string, row: string) => {
  const x = tileNumber(column);
  const y = tileNumber(row);
  return x !== null && y !== null ? {x: x - 1, y: y - 1} : null;
};

// Choosing what to build and where. The spot is chosen on the plot map or by its top-left tile; this panel says what
// will be sent, and why it cannot be yet.
const Build = ({
  anchor,
  busy,
  check,
  choices,
  focusRequest,
  item,
  now,
  onAnchor,
  onCancel,
  onChoose,
  onItem,
  onQueue,
  onSource,
  placing,
  size,
  source,
  state,
}: {
  anchor: Cell | null;
  busy: boolean;
  check: PlacementCheck | null;
  // What can stand on this plot
  choices: string[];
  // Goes up when the panel should take the keyboard focus, as after "Build here" on a tile
  focusRequest: number;
  item: string;
  now: number;
  onAnchor: (cell: Cell) => void;
  onCancel: () => void;
  onChoose: () => void;
  onItem: (item: string) => void;
  onQueue: () => void;
  onSource: (source: TribesAccount) => void;
  placing: boolean;
  size: number;
  source: TribesAccount;
  state: TribesState;
}) => {
  const [column, setColumn] = useState(() => (anchor ? String(anchor.x + 1) : ''));
  // The chosen spot the fields last took their numbers from
  const [filledFrom, setFilledFrom] = useState(anchor);
  const [row, setRow] = useState(() => (anchor ? String(anchor.y + 1) : ''));
  // Each spot chosen is written into both fields during this render, so they never disagree with the plot map, not even
  // for a frame: a spot picked on the map, set by "Build here", typed here, or moved to keep a larger footprint inside
  // the plot. Every choice is a new spot, so choosing the same tile again also replaces a cleared or mistyped field.
  if (anchor !== filledFrom) {
    setFilledFrom(anchor);
    setColumn(anchor ? String(anchor.x + 1) : '');
    setRow(anchor ? String(anchor.y + 1) : '');
  }
  const blanks = [column, row].filter((text) => text.trim() === '').length;
  const {catalog} = state;
  // The last focus request this panel answered. The panel is mounted again when another plot opens, and that alone
  // must not take the focus from wherever the player is.
  const handled = useRef(focusRequest);
  const itemSelect = useRef<HTMLSelectElement>(null);
  const queueButton = useRef<HTMLButtonElement>(null);
  const reasonId = useId();
  const recipe = catalog.recipes[item];
  const needs = recipe?.inputs ?? {};
  const blocker = workBlocker({needs, now, seconds: recipe?.seconds ?? 0, source, state, what: 'construction'});
  const {finish} = schedule(state, now, recipe?.seconds ?? 0);
  const stock = stockOf(state, source);
  const typed = typedSpot(column, row);
  // A typed spot from which the footprint would reach past the plot's edge. It stays in the fields and never reaches
  // the plot map, whose keyboard cursor would otherwise stand on a tile the plot does not have.
  const outside = !!typed && !fits(typed, size);
  const typo = (column.trim() !== '' && tileNumber(column) === null) || (row.trim() !== '' && tileNumber(row) === null);
  // A spot half typed, or a chosen spot with one of its fields cleared, does not say where to build
  const unfinished = blanks === 1 || (blanks === 2 && !!anchor);

  // What will be sent, or what is missing. Room for two lines is kept, which every status fits on a phone 320px wide,
  // so a longer status never moves what follows.
  let status = 'Choose what to build and where: on the plot map, or by its top-left tile.';
  if (placing && !anchor) status = 'Select a spot on the plot map, or enter its top-left tile.';
  if (placing && anchor) {
    const spot = `Top-left tile: ${anchor.x + 1}, ${anchor.y + 1}.`;
    status = check?.problem ? `${spot} ${PROBLEM_TEXT[check.problem]}` : `${spot} The footprint is free.`;
  }
  if (typed && outside) status = `Top-left tile: ${typed.x + 1}, ${typed.y + 1}. ${PROBLEM_TEXT.outside}`;
  if (unfinished) status = 'Enter both a tile column and a tile row.';
  if (typo) status = `Tile columns and rows run from 1 to ${PLOT_TILES}.`;

  // A typed spot goes to the plot map, which then shows the same footprint, once the whole footprint fits there
  const chooseSpot = (spot: Cell | null, footprint: number) => {
    if (spot && fits(spot, footprint)) onAnchor(spot);
  };

  const handleColumnChange = (event: ChangeEvent<HTMLInputElement>) => {
    setColumn(event.target.value);
    chooseSpot(typedSpot(event.target.value, row), size);
  };

  // A spot typed for something too large to fit there is chosen once something that fits is picked instead
  const handleItemChange = (event: ChangeEvent<HTMLSelectElement>) => {
    const next = event.target.value;
    onItem(next);
    chooseSpot(typed, footprintSize(catalog, next));
  };

  const handleRowChange = (event: ChangeEvent<HTMLInputElement>) => {
    setRow(event.target.value);
    chooseSpot(typedSpot(column, event.target.value), size);
  };

  // "Build here" on a tile card removes the button that had the focus, so the focus comes here instead of falling back
  // to the top of the page: to the button that sends the order, or to the first control when that cannot be used yet
  useEffect(() => {
    if (focusRequest === handled.current) return;
    handled.current = focusRequest;
    const button = queueButton.current;
    if (button && !button.disabled) button.focus();
    else itemSelect.current?.focus();
  }, [focusRequest]);

  if (!choices.length) {
    return (
      <div>
        <h3>Build on this plot</h3>
        <S.Muted>Nothing in the catalog can stand on this plot.</S.Muted>
      </div>
    );
  }

  return (
    <div>
      <h3>Build on this plot</h3>
      <S.Field>
        Build
        <select onChange={handleItemChange} ref={itemSelect} value={item}>
          {choices.map((entry) => (
            <option key={entry} value={entry}>
              {label(entry)}
            </option>
          ))}
        </select>
      </S.Field>
      <S.Hint>
        {size} × {size} tiles · {duration(recipe?.seconds ?? 0)} ·{' '}
        {Object.entries(needs)
          .map(([good, quantity]) => goodsName(good, quantity))
          .join(', ')}
        {recipe?.facility ? ` · Requires a country ${label(recipe.facility).toLowerCase()}` : ''}
      </S.Hint>
      <S.InlineFields style={{marginTop: 12}}>
        <S.Field>
          Tile column (1–{PLOT_TILES})
          <input
            inputMode="numeric"
            max={PLOT_TILES}
            min={1}
            name="column"
            onChange={handleColumnChange}
            step={1}
            type="number"
            value={column}
          />
        </S.Field>
        <S.Field>
          Tile row (1–{PLOT_TILES})
          <input
            inputMode="numeric"
            max={PLOT_TILES}
            min={1}
            name="row"
            onChange={handleRowChange}
            step={1}
            type="number"
            value={row}
          />
        </S.Field>
      </S.InlineFields>
      <S.Muted aria-live="polite" style={{margin: '8px 0 12px', minHeight: '3.3em'}}>
        {status}
      </S.Muted>
      <AccountField label="Materials from" mode="goods" name="source" onChange={onSource} value={source} />
      {Object.keys(needs).length > 0 && (
        <S.Hint style={{marginTop: 8}}>
          In {PLACES[source].toLowerCase()}:{' '}
          {Object.keys(needs)
            .map((good) => `${label(good)} ${count(stock?.[good] ?? 0)}`)
            .join(' · ')}
        </S.Hint>
      )}
      <W.Outlook>
        <W.Problem aria-live="polite" id={reasonId}>
          {blocker}
        </W.Problem>
        {!blocker && Number.isFinite(finish) && `Done around ${date(new Date(finish).toISOString())} if queued now.`}
      </W.Outlook>
      <S.Actions>
        <S.Button
          aria-describedby={blocker ? reasonId : undefined}
          disabled={busy || !placing || !check?.valid || !!blocker || outside || typo || unfinished}
          onClick={onQueue}
          ref={queueButton}
        >
          <Hammer size={16} /> Queue construction
        </S.Button>
        {placing ? (
          <S.Button $secondary onClick={onCancel}>
            <X size={16} /> Stop placing
          </S.Button>
        ) : (
          <S.Button $secondary onClick={onChoose}>
            <MapPin size={16} /> Choose a spot
          </S.Button>
        )}
      </S.Actions>
    </div>
  );
};

export default Build;
