// One plot as a miniature: its sixteen by sixteen tiles, and everything built or being built on them. The map is for
// looking (hover for details, select a building or a tile) and for placing, the way building games do it. A
// translucent model of what was picked follows the mouse or the keyboard cursor, green where the server will accept
// it and red where it will not, and one click or Enter builds it there. A touch screen has no pointer to follow, so
// there the model is pinned to a spot: a tap moves it, a finger drags it, and the buttons beside it build it or put it
// away. A finished weapon the leader moves is put down the same way, and weapons that move together keep their places
// beside one another. Several of the same thing can be chosen before any is built: a click adds a spot or takes it
// away, and a drag across the plot adds a whole row or block. Several things that stand there are selected together the
// same way, with Shift or with the button on the map. On the viewer's own country's plots the map also
// says where goods wait to be collected, which buildings are full, and where a furnace or workshop is in use. Under
// the map is its key, and with it the key to the plot's ground: which resources lie in it and, for the country that
// holds the plot, how much of each is left.

import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Check, CircleAlert, Copy, Hammer, SquareDashedMousePointer, X} from 'lucide-react';

import {Tribe, TribesPlotDetail, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import Health from '../Combat/Health';
import {count, duration, hasLevels, label, memberAvatar, memberName, plural} from '../common';
import PlayerAvatar from '../components/PlayerAvatar';
import {pluralName} from '../Inventory/model';
import IsoViewport, {MapDrawing, MapLabel, MapPick, MapPin} from '../IsoMap/IsoViewport';
import {PickGrid} from '../IsoMap/picking';
import {anchorAt, covers, footprintCells, PLOT_TILES} from '../IsoMap/placement';
import {Bounds, PlotViews} from '../IsoMap/projection';
import {PlotGhost, PlotMarks, REACH_COLOR, Rect, WORK_COLOR} from '../IsoMap/scenes/types';
import * as M from '../IsoMap/Styles';
import {Cell, FrameSize} from '../mapGeometry';
import {palette} from '../theme';
import {workText} from '../Workers/model';

import {
  boxBetween,
  Carried,
  cornerAt,
  extendPlan,
  extentOf,
  Landed,
  landing,
  roomFor,
  spotAt,
  spread,
  within,
} from './bulk';
import Ground from './Ground';
import {outlookAt, standingMarks, WAGON_YARD} from './layout';
import {
  bestWork,
  checkPlotPlacement,
  cursorFor,
  entityAt,
  footprintLabel,
  footprintSize,
  jobFraction,
  NEUTRAL,
  plotScene,
  problemShort,
  problemText,
  terrainAt,
  workOn,
} from './model';

export type PlotSelection = {id: number; kind: 'entity'} | (Cell & {kind: 'tile'});

export interface Placing {
  item: string;
  // Something worth knowing about the spot before it is chosen, such as which countries a weapon reaches from here
  note?: string;
  // Weapons that move together, each with its place beside the others. `item` is one of them.
  pieces?: Carried[];
  // Whether Shift keeps placing: always while building, and for a finished thing while another like it waits
  repeat?: boolean;
  // Several can be chosen before any is built: at most `most`, and those chosen so far, or null while one is placed at
  // a time. Left out for something a country has one of.
  several?: {most: number; plan: Cell[] | null};
  // Building raises something new on the spot. Placing puts down something finished, such as a weapon.
  verb?: 'build' | 'place';
}

// The ground is flat: every tile's top is at height zero, on land and on the sea's surface alike
const GRID: PickGrid = {columns: PLOT_TILES, heightAt: () => 0, maxHeight: 0, minHeight: 0, rows: PLOT_TILES};
const BOUNDS: Bounds = {maxH: 1.6, maxX: PLOT_TILES, maxY: PLOT_TILES, minH: -0.94, minX: 0, minY: 0};
// Work on another country's plot is private: its sites look a third of the way done
const UNKNOWN_PROGRESS = 0.34;
const STATUS: Record<string, string> = {constructing: 'under construction', upgrading: 'upgrading'};
const OPEN = ['queued', 'working'];
const NONE: never[] = [];
// What the map says while placing, by what placing does
const WORDS = {
  build: {
    button: 'Build',
    click: 'Click to build here.',
    enter: 'Enter builds here.',
    key: 'build',
    more: 'Hold Shift to place more.',
    refused: 'Cannot build here',
    tap: 'Drag it into place, then tap Build.',
  },
  place: {
    button: 'Place',
    click: 'Click to place it here.',
    enter: 'Enter places it here.',
    key: 'place',
    more: 'Hold Shift to place the next one.',
    refused: 'Cannot place it here',
    tap: 'Drag it into place, then tap Place.',
  },
  // Several weapons carried together
  placeGroup: {
    button: 'Place',
    click: 'Click to place them here.',
    enter: 'Enter places them here.',
    key: 'place',
    more: '',
    refused: 'Cannot place them here',
    tap: 'Drag them into place, then tap Place.',
  },
};

// What the bar over the map says while placing: what a click, a key or a finger does next, or why the building cannot
// stand where it is
const guideFor = ({
  busy,
  full,
  input,
  pinned,
  planning,
  problem,
  repeat,
  shown,
  words,
}: {
  busy: boolean;
  // As many spots are chosen as can be built on now
  full: boolean;
  // What moves the footprint: the mouse, a pen or the keyboard cursor
  input?: MapPick['input'];
  pinned: boolean;
  // Several spots are being chosen before any is built
  planning: boolean;
  // Why the footprint cannot stand where it is, as a sentence
  problem?: string | null;
  repeat: boolean;
  // The footprint follows the pointer or the keyboard cursor
  shown: boolean;
  words: (typeof WORDS)['build'];
}) => {
  if (busy) return 'Sending the order…';
  if (full) return 'No more can be built at once.';
  if (planning && input === 'key') return 'Enter adds a spot. Shift with Enter builds all.';
  if (planning) return 'Choose spots one by one, or drag.';
  if (problem) return problem;
  if (pinned) return words.tap;
  if (shown) return `${input === 'key' ? words.enter : words.click}${repeat ? ` ${words.more}` : ''}`;
  return 'Choose a spot on the plot.';
};

// The half tile a pick falls in. A footprint of any size anchors the same anywhere inside one.
const halfTileOf = (point: Cell) => `${Math.floor(point.x * 2)}:${Math.floor(point.y * 2)}`;
const halfTile = ({point}: MapPick) => halfTileOf(point);

const PlotMap = ({
  anchor = null,
  busy = false,
  detail,
  ground = true,
  group = null,
  groupMost = 0,
  height = 'clamp(320px, 58vh, 560px)',
  now,
  onAnchor,
  onBuild,
  onBuildPlan,
  onCancel,
  onGroup,
  onPlace,
  onPlan,
  onSelect,
  owner,
  phoneHeight = 'clamp(260px, min(75vw, 70vh), 420px)',
  placing = null,
  selection = null,
  state,
  views,
}: {
  // The top-left tile the thing being placed is pinned to: where a finger put it, or where an order on its way to the
  // server will build it
  anchor?: Cell | null;
  // An order to build is on its way, so what is being placed stays where it is
  busy?: boolean;
  detail: TribesPlotDetail;
  // Shows what lies in the plot's ground under the map. Left out where the map only serves to put something down,
  // and while a building on the plot is open under it.
  ground?: boolean;
  // Everything selected, while several things are selected together. Null selects one at a time. Some of it may stand
  // on other plots.
  group?: number[] | null;
  // The most that can be selected together
  groupMost?: number;
  height?: string;
  now: number;
  // A finger pinned what is being placed to this top-left tile
  onAnchor?: (cell: Cell) => void;
  // Build or put down what is being placed from this top-left tile. `more` keeps placing.
  onBuild?: (cell: Cell, more: boolean) => void;
  // Build on every spot chosen so far, for the keyboard
  onBuildPlan?: () => void;
  onCancel?: () => void;
  // Several things are selected together, or null once they no longer are. Left out where only one can be selected.
  onGroup?: (ids: number[] | null) => void;
  // Put down everything in a formation, each on the spot it landed on. `at` is the formation's top-left tile.
  onPlace?: (landed: Landed[], at: Cell) => void;
  // The spots chosen for several of the same thing changed. Null goes back to placing one at a time.
  onPlan?: (plan: Cell[] | null) => void;
  onSelect?: (selection: PlotSelection) => void;
  owner?: Tribe;
  // The height on phones, where the plot is drawn across the screen's width and needs far less room. On a short screen,
  // such as a phone turned sideways, the screen's height limits it too, so the map does not outgrow the screen.
  phoneHeight?: string;
  // What is being placed, while choosing a spot for it
  placing?: Placing | null;
  selection?: PlotSelection | null;
  state: TribesState;
  // Where the page keeps how each plot was last looked at
  views?: PlotViews;
}) => {
  // The corner of the map the placing bar covers
  const [avoid, setAvoid] = useState<FrameSize | null>(null);
  // The ground a drag has drawn over so far, which adds spots to the plan or things to the selection once it ends
  const [drawn, setDrawn] = useState<MapDrawing | null>(null);
  // The spot last taken out of the plan. It shows no piece until the pointer leaves it, so it is seen to be gone.
  const [dropped, setDropped] = useState<Cell | null>(null);
  const [hover, setHover] = useState<MapPick | null>(null);
  // The tile Enter was last pressed on, so the keyboard cursor can stay on it
  const [keyed, setKeyed] = useState<Cell | null>(null);
  // The tiles of the resource the key to the ground points at, which the map outlines
  const [shown, setShown] = useState<Rect[] | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const {catalog, jobs} = state;
  const color = owner?.color ?? NEUTRAL;
  const grid = detail.tile_size || PLOT_TILES;
  const data = useMemo(() => plotScene(detail, catalog, owner), [catalog, detail, owner]);
  // How far the middle of the pinned footprint was from the finger that took hold of it, so it does not jump under it
  const grip = useRef<Cell | null>(null);
  const item = placing?.item ?? null;
  const pieces = placing?.pieces ?? null;
  const several = placing?.several;
  // The spots chosen so far, while several are being chosen
  const plan = several?.plan ?? null;
  const repeat = placing?.repeat ?? placing?.verb !== 'place';
  const size = item ? footprintSize(catalog, item) : 1;
  // The most ground any free spot would give the building in hand, so the map can say when this spot is not the best
  const best = useMemo(() => (item ? bestWork(catalog, detail, item) : null), [catalog, detail, item]);
  const words = WORDS[pieces ? 'placeGroup' : (placing?.verb ?? 'build')];
  // How many tiles what is in hand covers each way
  const extent = useMemo(() => (pieces ? extentOf(pieces) : {d: size, w: size}), [pieces, size]);
  const rooms = useMemo(() => (pieces ? roomFor(catalog, detail, pieces) : null), [catalog, detail, pieces]);

  // The footprint follows the mouse or the keyboard cursor. Without either, as on a touch screen, and while an order is
  // on its way, it stays where it is pinned.
  const following = item && hover && !busy ? cornerAt(hover.point, extent, grid) : null;
  // A spot that is chosen already shows its own piece, not another over it
  const over = plan && hover && spotAt(plan, size, hover.cell);
  // No more can be chosen, so nothing follows the pointer
  const atMost = !!plan && !!several && plan.length >= several.most;
  const onDropped = !!dropped && !!hover && covers({...dropped, size}, hover.cell.x, hover.cell.y);
  const preview = over || atMost || onDropped ? null : following;
  const ghostX = preview?.x ?? anchor?.x;
  const ghostY = preview?.y ?? anchor?.y;
  const check = useMemo(
    () =>
      item && !pieces && ghostX !== undefined && ghostY !== undefined
        ? checkPlotPlacement({anchor: {x: ghostX, y: ghostY}, catalog, detail, item, size})
        : null,
    [catalog, detail, ghostX, ghostY, item, pieces, size],
  );
  // Where each of the weapons moving together would be put down
  const landed = useMemo(
    () =>
      pieces && rooms && ghostX !== undefined && ghostY !== undefined
        ? landing({at: {x: ghostX, y: ghostY}, pieces, rooms})
        : null,
    [ghostX, ghostY, pieces, rooms],
  );
  const stranded = landed?.filter((piece) => !piece.valid).length ?? 0;
  // What a drag under way would add: spots for more of what is in hand, or everything that stands in the box
  const drawing = useMemo((): {blocked: Cell[]; box: Rect | null; ids: number[]; plan: Cell[]} | null => {
    if (!drawn) return null;
    if (item) {
      const spots = spread({...drawn, grid, size});
      return {
        ...extendPlan({catalog, detail, item, most: several?.most ?? 0, plan: plan ?? NONE, size, spots}),
        box: null,
        ids: NONE,
      };
    }
    const box = boxBetween(drawn.from, drawn.to, grid);
    return {blocked: NONE, box, ids: within(detail.buildings, box).map((building) => building.id), plan: NONE};
  }, [catalog, detail, drawn, grid, item, plan, several?.most, size]);
  // Why what is being placed cannot stand where it is
  let problem = item && check?.problem ? problemText(catalog, detail, item, check.problem) : null;
  if (stranded && pieces) problem = `This plot has no room for ${plural(stranded, 'weapon')} of the ${pieces.length}.`;
  // What the spot is worth, where the building fits: the ground it would work and what that makes, or what a wagon
  // yard's wagons would reach from there
  const outlook = useMemo(
    () =>
      item && check?.valid && ghostX !== undefined && ghostY !== undefined
        ? outlookAt({best, catalog, detail, item, spot: {x: ghostX, y: ghostY}})
        : null,
    [best, catalog, check?.valid, detail, ghostX, ghostY, item],
  );

  // The footprint rests on its pin, where a finger can drag it and the buttons beside it build it or put it away
  const pinned = !!item && !!anchor && !preview && !busy;
  const guide = guideFor({
    busy,
    full: atMost,
    input: hover?.input,
    pinned,
    planning: !!plan,
    problem,
    repeat,
    shown: !!preview,
    words,
  });
  // Why the pinned footprint cannot be put down, in a few words
  let refusal = item && check?.problem ? problemShort(catalog, detail, item, check.problem) : null;
  if (stranded) refusal = `No room for ${count(stranded)}`;
  const inHand = pieces ? plural(pieces.length, 'weapon') : label(item ?? '').toLowerCase();
  const pin: MapPin | null =
    pinned && anchor && (check || landed)
      ? {
          content: (
            <>
              {refusal ? (
                <M.PinNote>{refusal}</M.PinNote>
              ) : (
                <M.PinButton
                  $tone="go"
                  onClick={() => (landed ? onPlace?.(landed, anchor) : onBuild?.(anchor, false))}
                  type="button"
                >
                  <Check aria-hidden size={17} strokeWidth={3} /> {words.button}
                </M.PinButton>
              )}
              <M.PinButton $tone="quiet" aria-label="Cancel" onClick={onCancel} type="button">
                <X aria-hidden size={18} />
              </M.PinButton>
            </>
          ),
          height: 0.5 + size * 0.3,
          label: pieces ? `Place the ${inHand} together` : `Place the ${inHand}`,
          rect: {...extent, x: anchor.x, y: anchor.y},
        }
      : null;

  const selectedEntity =
    selection?.kind === 'entity' ? detail.buildings.find((building) => building.id === selection.id) : undefined;
  // Nothing shows as selected while placing: the footprint itself shows where the building will stand
  let selected: Rect | null = null;
  if (!item && !group && selectedEntity)
    selected = {d: selectedEntity.size, w: selectedEntity.size, x: selectedEntity.x, y: selectedEntity.y};
  else if (!item && !group && selection?.kind === 'tile') selected = {d: 1, w: 1, x: selection.x, y: selection.y};
  // A selected production building shows the ground it works, and a wagon yard how far its wagons go
  const standing = useMemo(
    () => (!item && !group && selectedEntity ? standingMarks(catalog, selectedEntity, grid) : null),
    [catalog, grid, group, item, selectedEntity],
  );
  const wagons = outlook?.reach ?? standing?.reach;
  const worked = outlook?.work ?? standing?.work;

  const cursor = cursorFor({anchor: item && !pieces ? anchor : null, keyed, selected, size});

  // Everything in hand besides what follows the pointer: the spots chosen so far with those a drag would add, or the
  // weapons that move together
  const ghosts = useMemo(() => {
    const ghostOf = (piece: Cell & {item: string; size: number}, valid: boolean): PlotGhost => ({
      cells: footprintCells(piece).map((cell) => ({...cell, problem: valid ? null : 'occupied'})),
      color,
      item: piece.item,
      size: piece.size,
      valid,
      x: piece.x,
      y: piece.y,
    });
    if (landed) return landed.map((piece) => ghostOf(piece, piece.valid));
    if (!item) return NONE;
    return [
      ...(drawing?.plan ?? plan ?? NONE).map((spot) => ghostOf({...spot, item, size}, true)),
      ...(drawing?.blocked ?? NONE).map((spot) => ghostOf({...spot, item, size}, false)),
    ];
  }, [color, drawing, item, landed, plan, size]);
  // The footprints of everything selected together on this plot, with what a box under way would add
  const grouped = useMemo(
    () =>
      !item && (group || drawing)
        ? detail.buildings
            .filter(({id}) => group?.includes(id) || drawing?.ids.includes(id))
            .map((building) => ({d: building.size, w: building.size, x: building.x, y: building.y}))
        : NONE,
    [detail.buildings, drawing, group, item],
  );

  const marks: PlotMarks = useMemo(
    () => ({
      box: drawing?.box,
      ghost:
        item && check && ghostX !== undefined && ghostY !== undefined
          ? {cells: check.cells, color, item, size, valid: check.valid, x: ghostX, y: ghostY}
          : null,
      ghosts,
      group: grouped,
      mode: item ? 'place' : 'inspect',
      reach: wagons,
      selected,
      shown: shown ?? undefined,
      work: worked,
    }),
    // `selected` is rebuilt every render; its fields say whether it changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [
      check,
      color,
      drawing,
      ghosts,
      ghostX,
      ghostY,
      grouped,
      item,
      selected?.d,
      selected?.x,
      selected?.y,
      shown,
      size,
      wagons,
      worked,
    ],
  );

  // Construction and upgrades under way, in steps small enough to look continuous and few enough to draw cheaply
  const fractions = detail.buildings.map((building) => {
    if (building.status !== 'constructing' && building.status !== 'upgrading') return null;
    const job = workOn(jobs, building.id);
    return {
      builder: job?.user_id,
      fraction: job ? Math.round(jobFraction(job, now) * 500) / 500 : null,
      id: building.id,
      left: job ? duration(Math.max(0, Date.parse(job.end_at) - now) / 1000) : null,
    };
  });
  const progressKey = fractions
    .map((entry) => (entry ? `${entry.id}:${entry.fraction}:${entry.left}:${entry.builder}` : ''))
    .join(',');
  const progress = useMemo(() => {
    const result: Record<number, number> = {};
    fractions.forEach((entry) => {
      if (entry) result[entry.id] = entry.fraction ?? UNKNOWN_PROGRESS;
    });
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressKey]);

  // The furnaces and workshops where a citizen is crafting now. Only the viewer's own country's work is known.
  const inUse = jobs
    .filter((job) => job.facility_id !== undefined && job.status === 'working')
    .map((job) => job.facility_id)
    .sort()
    .join(',');

  const labels: MapLabel[] = useMemo(
    () =>
      detail.buildings
        .flatMap((building): MapLabel[] => {
          const at = {
            h: 0.7 + building.size * 0.32,
            x: building.x + building.size / 2,
            y: building.y + building.size / 2,
          };
          const entry = fractions.find((fraction) => fraction?.id === building.id);
          if (entry) {
            // Whose work it is and how long it has left. Another country's work is private, so its site only says that
            // it is under way.
            const known = entry.fraction !== null && entry.builder !== undefined;
            return [
              {
                ...at,
                content: known ? (
                  <>
                    <PlayerAvatar
                      avatar={memberAvatar(state, entry.builder!)}
                      name={memberName(state, entry.builder!)}
                      size={16}
                    />
                    {Math.floor(entry.fraction! * 100)}% · {entry.left}
                  </>
                ) : (
                  <>
                    <Hammer aria-hidden size={11} />
                    {label(building.status)}
                  </>
                ),
                id: `work-${building.id}`,
              },
            ];
          }
          // What a production building holds until someone collects it. A full one has stopped. Only the country that
          // owns the building is told.
          const resource = catalog.buildings[building.item]?.resource;
          if (resource && building.stored) {
            const full = building.stored >= building.capacity;
            return [
              {
                ...at,
                content: full ? (
                  <M.LabelAlert>
                    <CircleAlert aria-hidden size={11} />
                    Full
                  </M.LabelAlert>
                ) : (
                  <>
                    <ItemIcon item={resource} size={13} />
                    {count(building.stored)}
                  </>
                ),
                id: `output-${building.id}`,
              },
            ];
          }
          if (inUse.split(',').includes(String(building.id))) {
            return [
              {
                ...at,
                content: (
                  <>
                    <Hammer aria-hidden size={11} />
                    In use
                  </>
                ),
                id: `use-${building.id}`,
              },
            ];
          }
          return [];
        })
        .concat(
          detail.buildings
            .filter((building) => building.health != null)
            .map((building) => ({
              h: 1.35 + building.size * 0.32,
              x: building.x + building.size / 2,
              y: building.y + building.size / 2,
              id: `health-${building.id}`,
              content: <Health compact entity={building} name={label(building.item)} />,
            })),
        ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [catalog.buildings, detail.buildings, inUse, progressKey, state.tribes],
  );

  const describe = useCallback(
    (cell: Cell) => {
      const entity = entityAt(detail, cell);
      let text = `Tile ${cell.x + 1}, ${cell.y + 1}: ${label(terrainAt(detail, cell) ?? 'unknown')}`;
      if (entity) text += `, ${label(entity.item)}${STATUS[entity.status] ? ` ${STATUS[entity.status]}` : ''}`;
      if (group && entity) text += group.includes(entity.id) ? ', selected' : ', not selected';
      if (pieces && rooms) {
        const at = cornerAt({x: cell.x + 0.5, y: cell.y + 0.5}, extentOf(pieces), grid);
        const left = landing({at, pieces, rooms}).filter((piece) => !piece.valid).length;
        text += `. ${plural(pieces.length, 'weapon')} from tile ${at.x + 1}, ${at.y + 1}: ${
          left ? `no room for ${count(left)} of them` : 'all fit here'
        }`;
      } else if (item && plan && spotAt(plan, size, cell)) {
        text += `. ${label(item)} chosen here. Enter removes it`;
      } else if (item) {
        const at = anchorAt({x: cell.x + 0.5, y: cell.y + 0.5}, size);
        const result = checkPlotPlacement({anchor: at, catalog, detail, item, size});
        const worth = result.valid ? outlookAt({best, catalog, detail, item, spot: at})?.text : null;
        text += `. ${label(item)} from tile ${at.x + 1}, ${at.y + 1}: ${
          result.problem ? problemText(catalog, detail, item, result.problem) : `fits here${worth ? `. ${worth}` : ''}`
        }`;
      }
      return text;
    },
    [best, catalog, detail, grid, group, item, pieces, plan, rooms, size],
  );

  // A finger drags the pinned footprint, which keeps the hold the finger took of it
  const handleCarry = (pick: MapPick | null) => {
    if (!pick || !anchor) {
      grip.current = null;
      return;
    }
    if (!grip.current) {
      grip.current = {x: anchor.x + extent.w / 2 - pick.point.x, y: anchor.y + extent.d / 2 - pick.point.y};
    }
    const next = cornerAt({x: pick.point.x + grip.current.x, y: pick.point.y + grip.current.y}, extent, grid);
    if (next.x !== anchor.x || next.y !== anchor.y) onAnchor?.(next);
  };

  // A drag across the plot: spots for more of what is in hand, or a box round what stands there. What it adds shows as
  // it is drawn and counts once the pointer is let go.
  const handleDraw = (next: MapDrawing | null, done: boolean) => {
    if (!next || busy) {
      setDrawn(null);
      return;
    }
    if (!done) {
      setDrawn((current) => (current && halfTileOf(current.to) === halfTileOf(next.to) ? current : next));
      return;
    }
    setDrawn(null);
    if (item) {
      const spots = spread({...next, grid, size});
      onPlan?.(extendPlan({catalog, detail, item, most: several?.most ?? 0, plan: plan ?? [], size, spots}).plan);
      return;
    }
    const found = within(detail.buildings, boxBetween(next.from, next.to, grid)).map((building) => building.id);
    if (group || found.length) onGroup?.(Array.from(new Set([...(group ?? []), ...found])).slice(0, groupMost));
  };

  // Hover only moves the footprint being placed. A move inside the same half tile keeps the last pick, so nothing is
  // drawn again, and a footprint of another size still anchors where the pointer is.
  const handleHover = useCallback(
    (next: MapPick | null) =>
      setHover((previous) => (previous && next && halfTile(previous) === halfTile(next) ? previous : next)),
    [],
  );

  // While placing, a click or Enter builds where the footprint shows, and does nothing where it cannot stand. A tap
  // has shown no footprint first, so it only moves the pin there.
  const handlePick = (pick: MapPick) => {
    setKeyed(pick.source === 'keyboard' ? pick.cell : null);
    if (item && plan) {
      if (busy) return;
      if (pick.source === 'keyboard' && pick.shift) {
        onBuildPlan?.();
        return;
      }
      const chosen = spotAt(plan, size, pick.cell);
      const spots = [anchorAt(pick.point, size)];
      setDropped(chosen ?? null);
      onPlan?.(
        chosen
          ? plan.filter((spot) => spot !== chosen)
          : extendPlan({catalog, detail, item, most: several?.most ?? 0, plan, size, spots}).plan,
      );
      return;
    }
    if (pieces && rooms) {
      if (busy) return;
      const at = cornerAt(pick.point, extent, grid);
      const next = landing({at, pieces, rooms});
      if (pick.input === 'touch') {
        setHover(null);
        onAnchor?.(at);
      } else if (next.every((piece) => piece.valid)) onPlace?.(next, at);
      return;
    }
    if (item) {
      if (busy) return;
      const spot = anchorAt(pick.point, size);
      if (pick.input === 'touch') {
        setHover(null);
        if (!anchor || !covers({...anchor, size}, pick.cell.x, pick.cell.y)) onAnchor?.(spot);
      } else if (checkPlotPlacement({anchor: spot, catalog, detail, item, size}).valid)
        onBuild?.(spot, repeat && pick.shift);
      return;
    }
    const entity =
      (pick.objectId !== null && detail.buildings.find((building) => building.id === pick.objectId)) ||
      entityAt(detail, pick.cell);
    // While several things are selected together, choosing one adds it or takes it away, and bare ground changes
    // nothing. Shift starts that with the one selected so far.
    if (onGroup && (group || (pick.shift && entity))) {
      if (!entity) return;
      const before = group ?? (selectedEntity ? [selectedEntity.id] : []);
      onGroup(
        before.includes(entity.id)
          ? before.filter((id) => id !== entity.id)
          : [...before, entity.id].slice(0, groupMost),
      );
      return;
    }
    onSelect?.(entity ? {id: entity.id, kind: 'entity'} : {...pick.cell, kind: 'tile'});
  };

  // Selecting several starts with the one that is selected, and stops with none
  const handleGrouping = () => {
    if (group) onGroup?.(null);
    else onGroup?.(selectedEntity ? [selectedEntity.id] : []);
  };

  // Choosing several starts with the spot a finger has pinned, if what is in hand fits there
  const handleSeveral = () => {
    if (!item || !several) return;
    const {most} = several;
    const spots = anchor ? [anchor] : [];
    onPlan?.(plan ? null : extendPlan({catalog, detail, item, most, plan: [], size, spots}).plan);
  };

  // While placing, the footprint's colour says whether it fits; the tooltip only says why it does not
  const renderTooltip = (cell: Cell) => {
    if (item) {
      if (plan && spotAt(plan, size, cell)) return <strong>Choose again to remove it</strong>;
      if (!problem || busy) return null;
      return (
        <>
          <strong>{words.refused}</strong>
          {problem}
        </>
      );
    }
    const entity = entityAt(detail, cell);
    const terrain = label(terrainAt(detail, cell) ?? 'unknown');
    if (!entity) {
      return (
        <>
          <strong>{terrain}</strong>
          Tile {cell.x + 1}, {cell.y + 1}
        </>
      );
    }
    const job = workOn(jobs, entity.id);
    const full = entity.stored !== undefined && entity.capacity > 0 && entity.stored >= entity.capacity;
    const makes = !!catalog.buildings[entity.item]?.resource;
    const working = jobs.filter((work) => work.facility_id === entity.id && OPEN.includes(work.status)).length;
    // Only buildings have levels: a defense or a weapon is simply there, and so are the treasury and the shipping depot
    let status = hasLevels(catalog, entity.item) ? `Level ${entity.level}` : 'Ready';
    if (entity.status === 'constructing') status = 'Under construction';
    if (entity.status === 'upgrading') status = `Upgrading to level ${entity.level + 1}`;
    return (
      <>
        <strong>{label(entity.item)}</strong>
        {status}
        <Health entity={entity} name={label(entity.item)} />
        {job ? ` · ${Math.floor(jobFraction(job, now) * 100)}%` : ''}
        {job && <div>{workText(state, job, now)}</div>}
        {entity.rate > 0 && <div>{count(entity.rate)} per hour</div>}
        {entity.worked !== undefined && entity.work_area !== undefined && (
          <div>
            Works {count(entity.worked)} of {count(entity.work_area)} tiles
          </div>
        )}
        {entity.item === WAGON_YARD && entity.status !== 'constructing' && (
          <div>Its wagons collect what is in reach</div>
        )}
        {entity.stored !== undefined && makes && (
          <div>
            {count(entity.stored)} of {count(entity.capacity)} stored{full ? ': full, so it has stopped' : ''}
          </div>
        )}
        {working > 0 && <div>{plural(working, 'job')} queued or under way here</div>}
      </>
    );
  };

  // Hover is followed only while placing, so each placement starts from where the pointer is at the time
  useEffect(() => {
    if (!onDropped) setDropped(null);
  }, [dropped, onDropped]);

  useEffect(() => {
    if (!item) setHover(null);
    setDrawn(null);
  }, [item]);

  // Another plot has other ground, and the key can be put away, so nothing it pointed at stays outlined
  useEffect(() => setShown(null), [detail.plot.id, ground]);

  // The pin's buttons stay clear of the bar over the map, whose size follows what it says and how wide the map is
  useLayoutEffect(() => {
    const element = bar.current;
    const measure = () => {
      const next = element
        ? {height: element.offsetTop + element.offsetHeight, width: element.offsetLeft + element.offsetWidth}
        : null;
      setAvoid((current) => (current?.height === next?.height && current?.width === next?.width ? current : next));
    };
    measure();
    if (!element || typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [guide, item, outlook?.text]);

  let help =
    'Use the arrow keys to move between tiles and Enter to select one. Plus and minus zoom and the square brackets turn the view. Drag to pan; pinch or hold Ctrl and scroll to zoom.';
  if (onGroup) help += ' Shift with Enter or with a drag selects several.';
  if (item) {
    help = `Placing. Use the arrow keys to move the footprint and Enter to ${words.key} it there; ${
      repeat && !pieces ? 'Shift with Enter keeps placing, and Escape stops' : 'Escape stops'
    }. Plus and minus zoom and the square brackets turn the view.`;
  }
  if (plan) {
    help =
      'Choosing several spots. Use the arrow keys to move between tiles and Enter to add a spot or remove it. Shift with Enter builds them all, and Escape stops.';
  }
  let mapLabel = 'Plot map';
  if (pieces) mapLabel = `Plot map: choose where the ${inHand} stand`;
  else if (plan) mapLabel = `Plot map: choose spots for ${pluralName(catalog, item ?? '')}`;
  else if (item) mapLabel = `Plot map: choose where the ${inHand} stands`;
  else if (group) mapLabel = 'Plot map: select several things';

  return (
    <M.Stage>
      <IsoViewport
        avoid={avoid}
        bounds={BOUNDS}
        compass
        buttons={
          onGroup &&
          !item && (
            <M.ControlButton
              aria-label="Select several"
              aria-pressed={!!group}
              onClick={handleGrouping}
              title="Select several (hold Shift)"
              type="button"
            >
              <SquareDashedMousePointer size={17} />
            </M.ControlButton>
          )
        }
        cursor={cursor}
        data={data}
        describe={describe}
        drawing={!!plan || (!!group && !item)}
        grid={GRID}
        height={height}
        help={help}
        label={mapLabel}
        labels={labels}
        marks={marks}
        maxZoom={130}
        objectPicking={!item}
        onCancel={onCancel}
        onCarry={handleCarry}
        onDraw={(item ? several : onGroup) ? handleDraw : undefined}
        onHover={item ? handleHover : undefined}
        onPick={handlePick}
        phoneHeight={phoneHeight}
        pin={pin}
        progress={progress}
        tooltip={renderTooltip}
        viewKey={`plot:${detail.plot.id}`}
        views={views}
      />
      {item && (
        <M.Placing $wide={!!several} ref={bar}>
          <ItemIcon item={item} size={28} />
          <M.PlacingText>
            <strong>{pieces ? `Moving ${inHand}` : `${label(item)} · ${footprintLabel(size)}`}</strong>
            <span>{guide}</span>
            {placing?.note && <em>{placing.note}</em>}
            {outlook && <small>{outlook.text}</small>}
          </M.PlacingText>
          {several && (
            <M.PlacingSwitch
              aria-pressed={!!plan}
              disabled={busy}
              onClick={handleSeveral}
              title="Choose several spots, then build them together"
              type="button"
            >
              <Copy aria-hidden size={14} /> Several
            </M.PlacingSwitch>
          )}
          <M.ControlButton aria-label="Stop placing" onClick={onCancel} title="Stop placing (Esc)" type="button">
            <X size={16} />
          </M.ControlButton>
        </M.Placing>
      )}
      <M.Legend aria-label="Plot map key">
        {item ? (
          <>
            <M.Key>
              <M.Swatch $border="#4f9a6d" $fill="rgba(143, 227, 154, 0.55)" />
              Fits
            </M.Key>
            <M.Key>
              <M.Swatch $pattern="blocked" />
              Blocked
            </M.Key>
          </>
        ) : (
          <M.Key>
            <M.Swatch $border={palette.goldBright} $fill="transparent" />
            Selected
          </M.Key>
        )}
        {/* Short while placing, so the key stays on one line of a phone and nothing under the map moves */}
        <M.Key>
          <M.Swatch $pattern="reserved" />
          {item ? 'Reserved' : 'Reserved for construction'}
        </M.Key>
        {!!worked?.length && (
          <M.Key>
            <M.Swatch $border="#7fb56a" $fill={WORK_COLOR} />
            {item ? 'Works' : 'Ground it works'}
          </M.Key>
        )}
        {!!wagons?.length && (
          <M.Key>
            <M.Swatch $border={REACH_COLOR} $fill="transparent" />
            {item ? 'Wagons' : 'Wagon reach'}
          </M.Key>
        )}
      </M.Legend>
      {ground && <Ground detail={detail} key={detail.plot.id} onShow={setShown} owner={owner} state={state} />}
    </M.Stage>
  );
};

export default PlotMap;
