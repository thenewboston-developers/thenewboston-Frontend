// One plot as a miniature: its sixteen by sixteen tiles, and everything built or being built on them. The map is for
// looking (hover for details, select a building or a tile) and for placing, the way building games do it. A
// translucent model of what was picked follows the mouse or the keyboard cursor, green where the server will accept
// it and red where it will not, and one click or Enter builds it there. A touch screen has no pointer to follow, so
// there the model is pinned to a spot: a tap moves it, a finger drags it, and the buttons beside it build it or put it
// away. A finished weapon the leader moves is put down the same way. On the viewer's own country's plots the map also
// says where goods wait to be collected, which buildings are full, and where a furnace or workshop is in use. Under
// the map is its key, and with it the key to the plot's ground: which resources lie in it and, for the country that
// holds the plot, how much of each is left.

import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {Check, CircleAlert, Hammer, X} from 'lucide-react';

import {Tribe, TribesPlotDetail, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import Health from '../Combat/Health';
import {count, duration, hasLevels, label, memberAvatar, memberName, plural} from '../common';
import PlayerAvatar from '../components/PlayerAvatar';
import IsoViewport, {MapLabel, MapPick, MapPin} from '../IsoMap/IsoViewport';
import {PickGrid} from '../IsoMap/picking';
import {anchorAt, covers, PLOT_TILES} from '../IsoMap/placement';
import {Bounds, PlotViews} from '../IsoMap/projection';
import {PlotMarks, REACH_COLOR, Rect, WORK_COLOR} from '../IsoMap/scenes/types';
import * as M from '../IsoMap/Styles';
import {Cell, FrameSize} from '../mapGeometry';
import {palette} from '../theme';
import {workText} from '../Workers/model';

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
  // Whether Shift keeps placing: always while building, and for a finished thing while another like it waits
  repeat?: boolean;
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
};

// What the bar over the map says while placing: what a click, a key or a finger does next, or why the building cannot
// stand where it is
const guideFor = ({
  busy,
  input,
  pinned,
  problem,
  repeat,
  shown,
  words,
}: {
  busy: boolean;
  // What moves the footprint: the mouse, a pen or the keyboard cursor
  input?: MapPick['input'];
  pinned: boolean;
  // Why the footprint cannot stand where it is, as a sentence
  problem?: string | null;
  repeat: boolean;
  // The footprint follows the pointer or the keyboard cursor
  shown: boolean;
  words: (typeof WORDS)['build'];
}) => {
  if (busy) return 'Sending the order…';
  if (problem) return problem;
  if (pinned) return words.tap;
  if (shown) return `${input === 'key' ? words.enter : words.click}${repeat ? ` ${words.more}` : ''}`;
  return 'Choose a spot on the plot.';
};

// The half tile a pick falls in. A footprint of any size anchors the same anywhere inside one.
const halfTile = ({point}: MapPick) => `${Math.floor(point.x * 2)}:${Math.floor(point.y * 2)}`;

const PlotMap = ({
  anchor = null,
  busy = false,
  detail,
  ground = true,
  height = 'clamp(320px, 58vh, 560px)',
  now,
  onAnchor,
  onBuild,
  onCancel,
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
  height?: string;
  now: number;
  // A finger pinned what is being placed to this top-left tile
  onAnchor?: (cell: Cell) => void;
  // Build or put down what is being placed from this top-left tile. `more` keeps placing.
  onBuild?: (cell: Cell, more: boolean) => void;
  onCancel?: () => void;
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
  const [hover, setHover] = useState<MapPick | null>(null);
  // The tile Enter was last pressed on, so the keyboard cursor can stay on it
  const [keyed, setKeyed] = useState<Cell | null>(null);
  // The tiles of the resource the key to the ground points at, which the map outlines
  const [shown, setShown] = useState<Rect[] | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const {catalog, jobs} = state;
  const color = owner?.color ?? NEUTRAL;
  const data = useMemo(() => plotScene(detail, catalog, owner), [catalog, detail, owner]);
  // How far the middle of the pinned footprint was from the finger that took hold of it, so it does not jump under it
  const grip = useRef<Cell | null>(null);
  const item = placing?.item ?? null;
  const repeat = placing?.repeat ?? placing?.verb !== 'place';
  const size = item ? footprintSize(catalog, item) : 1;
  // The most ground any free spot would give the building in hand, so the map can say when this spot is not the best
  const best = useMemo(() => (item ? bestWork(catalog, detail, item) : null), [catalog, detail, item]);
  const words = WORDS[placing?.verb ?? 'build'];

  // The footprint follows the mouse or the keyboard cursor. Without either, as on a touch screen, and while an order is
  // on its way, it stays where it is pinned.
  const preview = item && hover && !busy ? anchorAt(hover.point, size) : null;
  const ghostX = preview?.x ?? anchor?.x;
  const ghostY = preview?.y ?? anchor?.y;
  const check = useMemo(
    () =>
      item && ghostX !== undefined && ghostY !== undefined
        ? checkPlotPlacement({anchor: {x: ghostX, y: ghostY}, catalog, detail, item, size})
        : null,
    [catalog, detail, ghostX, ghostY, item, size],
  );
  // Why what is being placed cannot stand where it is
  const problem = item && check?.problem ? problemText(catalog, detail, item, check.problem) : null;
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
    input: hover?.input,
    pinned,
    problem,
    repeat,
    shown: !!preview,
    words,
  });
  const pin: MapPin | null =
    pinned && anchor && check
      ? {
          content: (
            <>
              {check.problem ? (
                <M.PinNote>{problemShort(catalog, detail, item, check.problem)}</M.PinNote>
              ) : (
                <M.PinButton $tone="go" onClick={() => onBuild?.(anchor, false)} type="button">
                  <Check aria-hidden size={17} strokeWidth={3} /> {words.button}
                </M.PinButton>
              )}
              <M.PinButton $tone="quiet" aria-label="Cancel" onClick={onCancel} type="button">
                <X aria-hidden size={18} />
              </M.PinButton>
            </>
          ),
          height: 0.5 + size * 0.3,
          label: `Place the ${label(item).toLowerCase()}`,
          rect: {d: size, w: size, x: anchor.x, y: anchor.y},
        }
      : null;

  const selectedEntity =
    selection?.kind === 'entity' ? detail.buildings.find((building) => building.id === selection.id) : undefined;
  // Nothing shows as selected while placing: the footprint itself shows where the building will stand
  let selected: Rect | null = null;
  if (!item && selectedEntity)
    selected = {d: selectedEntity.size, w: selectedEntity.size, x: selectedEntity.x, y: selectedEntity.y};
  else if (!item && selection?.kind === 'tile') selected = {d: 1, w: 1, x: selection.x, y: selection.y};
  // A selected production building shows the ground it works, and a wagon yard how far its wagons go
  const standing = useMemo(
    () => (!item && selectedEntity ? standingMarks(catalog, selectedEntity, detail.tile_size || PLOT_TILES) : null),
    [catalog, detail.tile_size, item, selectedEntity],
  );
  const wagons = outlook?.reach ?? standing?.reach;
  const worked = outlook?.work ?? standing?.work;

  const cursor = cursorFor({anchor: item ? anchor : null, keyed, selected, size});

  const marks: PlotMarks = useMemo(
    () => ({
      ghost:
        item && check && ghostX !== undefined && ghostY !== undefined
          ? {cells: check.cells, color, item, size, valid: check.valid, x: ghostX, y: ghostY}
          : null,
      mode: item ? 'place' : 'inspect',
      reach: wagons,
      selected,
      shown: shown ?? undefined,
      work: worked,
    }),
    // `selected` is rebuilt every render; its fields say whether it changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [check, color, ghostX, ghostY, item, selected?.d, selected?.x, selected?.y, shown, size, wagons, worked],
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
      if (item) {
        const at = anchorAt({x: cell.x + 0.5, y: cell.y + 0.5}, size);
        const result = checkPlotPlacement({anchor: at, catalog, detail, item, size});
        const worth = result.valid ? outlookAt({best, catalog, detail, item, spot: at})?.text : null;
        text += `. ${label(item)} from tile ${at.x + 1}, ${at.y + 1}: ${
          result.problem ? problemText(catalog, detail, item, result.problem) : `fits here${worth ? `. ${worth}` : ''}`
        }`;
      }
      return text;
    },
    [best, catalog, detail, item, size],
  );

  // A finger drags the pinned footprint, which keeps the hold the finger took of it
  const handleCarry = (pick: MapPick | null) => {
    if (!pick || !anchor) {
      grip.current = null;
      return;
    }
    if (!grip.current) grip.current = {x: anchor.x + size / 2 - pick.point.x, y: anchor.y + size / 2 - pick.point.y};
    const next = anchorAt({x: pick.point.x + grip.current.x, y: pick.point.y + grip.current.y}, size);
    if (next.x !== anchor.x || next.y !== anchor.y) onAnchor?.(next);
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
    onSelect?.(entity ? {id: entity.id, kind: 'entity'} : {...pick.cell, kind: 'tile'});
  };

  // While placing, the footprint's colour says whether it fits; the tooltip only says why it does not
  const renderTooltip = (cell: Cell) => {
    if (item) {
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
    if (!item) setHover(null);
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

  return (
    <M.Stage>
      <IsoViewport
        avoid={avoid}
        bounds={BOUNDS}
        compass
        cursor={cursor}
        data={data}
        describe={describe}
        grid={GRID}
        height={height}
        help={
          item
            ? `Placing. Use the arrow keys to move the footprint and Enter to ${words.key} it there; ${
                repeat ? 'Shift with Enter keeps placing, and Escape stops' : 'Escape stops'
              }. Plus and minus zoom and the square brackets turn the view.`
            : 'Use the arrow keys to move between tiles and Enter to select one. Plus and minus zoom and the square brackets turn the view. Drag to pan; pinch or hold Ctrl and scroll to zoom.'
        }
        label={item ? `Plot map: choose where the ${label(item).toLowerCase()} stands` : 'Plot map'}
        labels={labels}
        marks={marks}
        maxZoom={130}
        objectPicking={!item}
        onCancel={onCancel}
        onCarry={handleCarry}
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
        <M.Placing ref={bar}>
          <ItemIcon item={item} size={28} />
          <M.PlacingText>
            <strong>
              {label(item)} · {footprintLabel(size)}
            </strong>
            <span>{guide}</span>
            {placing?.note && <em>{placing.note}</em>}
            {outlook && <small>{outlook.text}</small>}
          </M.PlacingText>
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
