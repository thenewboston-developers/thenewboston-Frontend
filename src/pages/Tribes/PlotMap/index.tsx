// One plot as a miniature: its sixteen by sixteen tiles, and everything built, being built or deployed on them. The
// map is for looking (hover for details, select a building or a tile) and for placing (a translucent model follows
// the pointer or the keyboard cursor, showing the whole footprint and whether the server will accept it there).

import {useCallback, useEffect, useMemo, useState} from 'react';
import {Hammer} from 'lucide-react';

import {Tribe, TribesPlotDetail, TribesState} from 'types/tribes';

import {count, label} from '../common';
import IsoViewport, {MapLabel, MapPick} from '../IsoMap/IsoViewport';
import {PickGrid} from '../IsoMap/picking';
import {anchorAt, PLOT_TILES, PROBLEM_TEXT} from '../IsoMap/placement';
import {Bounds} from '../IsoMap/projection';
import {PlotMarks, Rect} from '../IsoMap/scenes/types';
import * as M from '../IsoMap/Styles';
import {Cell} from '../mapGeometry';
import {palette} from '../theme';

import {
  checkPlotPlacement,
  cursorFor,
  entityAt,
  footprintSize,
  jobFraction,
  NEUTRAL,
  plotScene,
  terrainAt,
  workOn,
} from './model';

export type PlotSelection = {id: number; kind: 'entity'} | (Cell & {kind: 'tile'});

export interface Placing {
  item: string;
}

// The ground is flat: every tile's top is at height zero, on land and on the sea's surface alike
const GRID: PickGrid = {columns: PLOT_TILES, heightAt: () => 0, maxHeight: 0, minHeight: 0, rows: PLOT_TILES};
const BOUNDS: Bounds = {maxH: 1.6, maxX: PLOT_TILES, maxY: PLOT_TILES, minH: -0.94, minX: 0, minY: 0};
// Work on another country's plot is private: its sites look a third of the way done
const UNKNOWN_PROGRESS = 0.34;
const STATUS: Record<string, string> = {constructing: 'under construction', upgrading: 'upgrading'};

// The half tile a pick falls in. A footprint of any size anchors the same anywhere inside one.
const halfTile = ({point}: MapPick) => `${Math.floor(point.x * 2)}:${Math.floor(point.y * 2)}`;

const PlotMap = ({
  anchor = null,
  detail,
  height = 'clamp(320px, 58vh, 560px)',
  now,
  onAnchor,
  onCancel,
  onSelect,
  owner,
  phoneHeight = 'clamp(260px, min(75vw, 70vh), 420px)',
  placing = null,
  selection = null,
  state,
}: {
  // Where the thing being placed will stand: the top-left tile that will be sent
  anchor?: Cell | null;
  detail: TribesPlotDetail;
  height?: string;
  now: number;
  onAnchor?: (cell: Cell) => void;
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
}) => {
  const [hover, setHover] = useState<MapPick | null>(null);
  // The tile Enter was last pressed on, so the keyboard cursor can stay on it
  const [keyed, setKeyed] = useState<Cell | null>(null);
  const {catalog, jobs} = state;
  const color = owner?.color ?? NEUTRAL;
  const data = useMemo(() => plotScene(detail, catalog, owner), [catalog, detail, owner]);
  const item = placing?.item ?? null;
  const size = item ? footprintSize(catalog, item) : 1;

  // While choosing a spot, the footprint under the pointer or the keyboard cursor; otherwise the chosen one
  const preview = item && hover ? anchorAt(hover.point, size) : null;
  const ghostX = preview?.x ?? anchor?.x;
  const ghostY = preview?.y ?? anchor?.y;
  const check = useMemo(
    () =>
      item && ghostX !== undefined && ghostY !== undefined
        ? checkPlotPlacement({anchor: {x: ghostX, y: ghostY}, detail, item, size})
        : null,
    [detail, ghostX, ghostY, item, size],
  );

  const selectedEntity =
    selection?.kind === 'entity' ? detail.buildings.find((building) => building.id === selection.id) : undefined;
  let selected: Rect | null = null;
  if (item) selected = anchor ? {d: size, w: size, x: anchor.x, y: anchor.y} : null;
  else if (selectedEntity)
    selected = {d: selectedEntity.size, w: selectedEntity.size, x: selectedEntity.x, y: selectedEntity.y};
  else if (selection?.kind === 'tile') selected = {d: 1, w: 1, x: selection.x, y: selection.y};

  const cursor = cursorFor({anchor: item ? anchor : null, keyed, selected, size});

  const marks: PlotMarks = useMemo(
    () => ({
      ghost:
        item && check && ghostX !== undefined && ghostY !== undefined
          ? {cells: check.cells, color, item, size, valid: check.valid, x: ghostX, y: ghostY}
          : null,
      mode: item ? 'place' : 'inspect',
      selected,
    }),
    // `selected` is rebuilt every render; its fields say whether it changed
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [check, color, ghostX, ghostY, item, selected?.d, selected?.x, selected?.y, size],
  );

  // Construction and upgrades under way, in steps small enough to look continuous and few enough to draw cheaply
  const fractions = detail.buildings.map((building) => {
    if (building.status !== 'constructing' && building.status !== 'upgrading') return null;
    const job = workOn(jobs, building.id);
    return {fraction: job ? Math.round(jobFraction(job, now) * 500) / 500 : null, id: building.id};
  });
  const progressKey = fractions.map((entry) => (entry ? `${entry.id}:${entry.fraction}` : '')).join(',');
  const progress = useMemo(() => {
    const result: Record<number, number> = {};
    fractions.forEach((entry) => {
      if (entry) result[entry.id] = entry.fraction ?? UNKNOWN_PROGRESS;
    });
    return result;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progressKey]);

  const labels: MapLabel[] = useMemo(
    () =>
      detail.buildings.flatMap((building) => {
        const entry = fractions.find((fraction) => fraction?.id === building.id);
        if (!entry) return [];
        const text = entry.fraction === null ? label(building.status) : `${Math.floor(entry.fraction * 100)}%`;
        return [
          {
            content: (
              <>
                <Hammer aria-hidden size={11} />
                {text}
              </>
            ),
            h: 0.7 + building.size * 0.32,
            id: `work-${building.id}`,
            x: building.x + building.size / 2,
            y: building.y + building.size / 2,
          },
        ];
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [detail.buildings, progressKey],
  );

  const describe = useCallback(
    (cell: Cell) => {
      const entity = entityAt(detail, cell);
      let text = `Tile ${cell.x + 1}, ${cell.y + 1}: ${label(terrainAt(detail, cell) ?? 'unknown')}`;
      if (entity) text += `, ${label(entity.item)}${STATUS[entity.status] ? ` ${STATUS[entity.status]}` : ''}`;
      if (item) {
        const at = anchorAt({x: cell.x + 0.5, y: cell.y + 0.5}, size);
        const result = checkPlotPlacement({anchor: at, detail, item, size});
        text += `. ${label(item)} from tile ${at.x + 1}, ${at.y + 1}: ${
          result.problem ? PROBLEM_TEXT[result.problem] : 'fits here'
        }`;
      }
      return text;
    },
    [detail, item, size],
  );

  // Hover only moves the footprint being placed. A move inside the same half tile keeps the last pick, so nothing is
  // drawn again, and a footprint of another size still anchors where the pointer is.
  const handleHover = useCallback(
    (next: MapPick | null) =>
      setHover((previous) => (previous && next && halfTile(previous) === halfTile(next) ? previous : next)),
    [],
  );

  const handlePick = (pick: MapPick) => {
    setKeyed(pick.source === 'keyboard' ? pick.cell : null);
    if (item) {
      onAnchor?.(anchorAt(pick.point, size));
      return;
    }
    const entity =
      (pick.objectId !== null && detail.buildings.find((building) => building.id === pick.objectId)) ||
      entityAt(detail, pick.cell);
    onSelect?.(entity ? {id: entity.id, kind: 'entity'} : {...pick.cell, kind: 'tile'});
  };

  const renderTooltip = (cell: Cell) => {
    if (item) {
      if (!check) return null;
      return (
        <>
          <strong>
            {label(item)} · {size} × {size}
          </strong>
          {check.problem ? PROBLEM_TEXT[check.problem] : 'Fits here. Select to choose this spot.'}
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
    let status = `Level ${entity.level}`;
    if (entity.status === 'constructing') status = 'Under construction';
    if (entity.status === 'upgrading') status = `Upgrading to level ${entity.level + 1}`;
    return (
      <>
        <strong>{label(entity.item)}</strong>
        {status}
        {job ? ` · ${Math.floor(jobFraction(job, now) * 100)}%` : ''}
        {entity.rate > 0 && <div>{count(entity.rate)} per hour</div>}
        {entity.stored !== undefined && entity.rate > 0 && (
          <div>
            {count(entity.stored)} of {count(entity.capacity)} stored
          </div>
        )}
      </>
    );
  };

  // Hover is followed only while placing, so each placement starts from where the pointer is at the time
  useEffect(() => {
    if (!item) setHover(null);
  }, [item]);

  return (
    <div>
      <IsoViewport
        bounds={BOUNDS}
        compass
        cursor={cursor}
        data={data}
        describe={describe}
        grid={GRID}
        height={height}
        help={
          item
            ? 'Choosing a spot. Use the arrow keys to move the footprint and Enter to choose it; Escape stops placing. Plus and minus zoom and the square brackets turn the view.'
            : 'Use the arrow keys to move between tiles and Enter to select one. Plus and minus zoom and the square brackets turn the view. Drag to pan; pinch or hold Ctrl and scroll to zoom.'
        }
        label={item ? `Plot map: choose where the ${label(item).toLowerCase()} stands` : 'Plot map'}
        labels={labels}
        marks={marks}
        maxZoom={130}
        objectPicking={!item}
        onCancel={onCancel}
        onHover={item ? handleHover : undefined}
        onPick={handlePick}
        phoneHeight={phoneHeight}
        progress={progress}
        tooltip={renderTooltip}
        viewKey={`plot:${detail.plot.id}`}
      />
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
            <M.Key>
              <M.Swatch $border={palette.goldBright} $fill="transparent" />
              Chosen spot
            </M.Key>
          </>
        ) : (
          <M.Key>
            <M.Swatch $border={palette.goldBright} $fill="transparent" />
            Selected
          </M.Key>
        )}
        <M.Key>
          <M.Swatch $pattern="reserved" />
          Reserved for construction
        </M.Key>
      </M.Legend>
    </div>
  );
};

export default PlotMap;
