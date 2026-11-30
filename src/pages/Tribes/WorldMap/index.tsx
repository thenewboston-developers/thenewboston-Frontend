import {
  CSSProperties,
  Fragment,
  KeyboardEvent,
  memo,
  PointerEvent as ReactPointerEvent,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {LocateFixed, Maximize, Minus, Plus} from 'lucide-react';

import {Tribe, TribesPlot, TribesState} from 'types/tribes';

import ItemIcon from '../art/ItemIcon';
import {count, distance, label, plotName, tribeLabel} from '../common';
import {palette} from '../theme';

import {BUILDINGS, Flag, FLAG_EMBLEM, FLAG_SPOT, QUARTERS, SCENERY, UNKNOWN_BUILDING} from './sprites';
import * as S from './Styles';

export interface MapRange {
  plotId: number;
  radius: number;
}

interface WorldMapProps {
  canExpand?: boolean;
  compact?: boolean;
  onSelect?: (plotId: number) => void;
  ranges?: MapRange[];
  selectedId?: number | null;
  state: TribesState;
  tribe?: Tribe;
}

type Gesture =
  | {kind: 'drag'; moved: boolean; originX: number; originY: number; x: number; y: number}
  | {distance: number; k: number; kind: 'pinch'; world: {x: number; y: number}};

interface View {
  k: number;
  x: number;
  y: number;
}

// Isometric tile: twice as wide as it is tall, with a slab of earth below the edge tiles. A plot is wide enough to
// hold its scenery, a flag and three buildings side by side without any of them overlapping.
const TILE_WIDTH = 128;
const TILE_HEIGHT = 64;
const DEPTH = 22;
const HEADROOM = 84;
const PADDING = 30;
// How wide a plot is drawn on screen: at most this when the whole world is in view, and this at the deepest zoom
const FIT_TILE_PIXELS = 160;
const ZOOM_TILE_PIXELS = 400;
const ZOOM_STEP = 1.6;
// Below this width a plot has no room for its work markers: only the armies standing on it are labeled
const DETAIL_TILE_PIXELS = 46;
const ANIMATED_TILE_LIMIT = 450;
const DIAMOND = `M0 ${-TILE_HEIGHT / 2}L${TILE_WIDTH / 2} 0 0 ${TILE_HEIGHT / 2} ${-TILE_WIDTH / 2} 0Z`;
// What stands on a plot and what is being done there is told by one label on its front corner, clear of what is
// built on it. The label is pinned by its lower edge, so when it is drawn larger it grows into its own plot.
const LABEL_SPOT: [number, number] = [0, TILE_HEIGHT / 2 - 2];

const GROUND: Record<string, [string, string]> = {
  coal_deposit: ['#7b887d', '#748176'],
  forest: ['#5f9c63', '#58945d'],
  iron_deposit: ['#9ba591', '#949e8a'],
  plains: ['#b9cf72', '#b1c86b'],
  quarry: ['#b5b9a8', '#adb2a1'],
  wilderness: ['#86b46c', '#7fad66'],
};

// The viewer's own land: sunlit ground inside a gold line on a dark edge, which reads on every kind of ground and
// whatever color the tribe was given
const OWN_LIGHT = 'rgba(255, 238, 160, 0.5)';
const OWN_EDGE = 'rgba(13, 31, 26, 0.92)';

const hex = (color: string | undefined) => (color && /^#[0-9a-f]{6}$/i.test(color) ? color : '#46634a');

// Which building stands on which quarter of a plot (back, left, right, front). The back is left to the land. A
// land upgrade takes the front, where it is seen whole; the tribe's facilities stand behind it.
const arrange = (buildings: string[], catalog: TribesState['catalog']['buildings'] | undefined) => {
  const placed: (string | undefined)[] = [undefined, undefined, undefined, undefined];
  const others: string[] = [];
  buildings.forEach((building) => {
    if (catalog?.[building]?.resource && !placed[3]) placed[3] = building;
    else others.push(building);
  });
  others.forEach((building) => {
    const free = [1, 2, 3].find((quarter) => !placed[quarter]);
    if (free) placed[free] = building;
  });
  return placed;
};

interface Geometry {
  height: number;
  position: (plot: {x: number; y: number}) => [number, number];
  width: number;
}

const Terrain = memo(
  ({
    geometry,
    ownId,
    owners,
    plots,
    size,
  }: {
    geometry: Geometry;
    // The viewer's tribe, whose land is lit instead of tinted
    ownId: number | undefined;
    owners: Map<number, Tribe>;
    plots: TribesPlot[];
    size: {columns: number; rows: number};
  }) => {
    const animate = plots.length <= ANIMATED_TILE_LIMIT;
    return (
      <g>
        {plots.map((plot) => {
          const [x, y] = geometry.position(plot);
          const owner = plot.tribe_id === null ? undefined : owners.get(plot.tribe_id);
          const [ground, alternate] = GROUND[plot.terrain] ?? GROUND.wilderness;
          return (
            <g key={plot.id} transform={`translate(${x} ${y})`}>
              <g
                className={animate ? 'tile' : undefined}
                style={animate ? {animationDelay: `${(plot.x + plot.y) * 24}ms`} : undefined}
              >
                {plot.y === size.rows - 1 && (
                  <>
                    <path
                      d={`M${-TILE_WIDTH / 2} 0 0 ${TILE_HEIGHT / 2}v${DEPTH}L${-TILE_WIDTH / 2} ${DEPTH}Z`}
                      fill="#8a6a45"
                    />
                    <path d={`M${-TILE_WIDTH / 2} 0 0 ${TILE_HEIGHT / 2}v6L${-TILE_WIDTH / 2} 6Z`} fill="#4c7f4f" />
                  </>
                )}
                {plot.x === size.columns - 1 && (
                  <>
                    <path
                      d={`M${TILE_WIDTH / 2} 0 0 ${TILE_HEIGHT / 2}v${DEPTH}L${TILE_WIDTH / 2} ${DEPTH}Z`}
                      fill="#6c5035"
                    />
                    <path d={`M${TILE_WIDTH / 2} 0 0 ${TILE_HEIGHT / 2}v6L${TILE_WIDTH / 2} 6Z`} fill="#3d6b44" />
                  </>
                )}
                <path
                  d={DIAMOND}
                  fill={(plot.x + plot.y) % 2 ? alternate : ground}
                  stroke="rgba(13, 31, 26, 0.16)"
                  strokeWidth="1"
                />
                {/* Land of another tribe takes that tribe's color. The viewer's own is lit up instead: a tint in the
                    tribe's color can be next to invisible on ground of nearly the same color. */}
                {owner && owner.id !== ownId && <path d={DIAMOND} fill={hex(owner.color)} opacity="0.3" />}
                {owner && owner.id === ownId && <path d={DIAMOND} data-own-land={plot.id} fill={OWN_LIGHT} />}
              </g>
            </g>
          );
        })}
      </g>
    );
  },
);

const Scenery = memo(
  ({
    catalog,
    clip,
    geometry,
    owners,
    plots,
  }: {
    catalog: TribesState['catalog']['buildings'] | undefined;
    clip: string;
    geometry: Geometry;
    owners: Map<number, Tribe>;
    plots: TribesPlot[];
  }) => {
    const animate = plots.length <= ANIMATED_TILE_LIMIT;
    return (
      <g>
        {/* One outline for every flag: a clip path is measured in the coordinates of the emblem that uses it */}
        <clipPath id={clip}>
          <circle cx={FLAG_EMBLEM.cx} cy={FLAG_EMBLEM.cy} r={FLAG_EMBLEM.r} />
        </clipPath>
        {plots.map((plot) => {
          const [x, y] = geometry.position(plot);
          const owner = plot.tribe_id === null ? undefined : owners.get(plot.tribe_id);
          const home = !!owner && plot.price === 0;
          const placed = arrange(plot.buildings, catalog);
          const scenery = SCENERY[plot.terrain] ?? SCENERY.wilderness;
          return (
            <g data-terrain={plot.terrain} key={plot.id} transform={`translate(${x} ${y})`}>
              <g
                className={animate ? 'tile' : undefined}
                style={animate ? {animationDelay: `${(plot.x + plot.y) * 24}ms`} : undefined}
              >
                {scenery.ground}
                {/* Back to front, so whatever stands nearer the viewer is drawn over what is behind it */}
                {QUARTERS.map(([left, top], quarter) => {
                  const building = placed[quarter];
                  return (
                    <Fragment key={`${left}:${top}`}>
                      {building ? (
                        <g data-building={building} transform={`translate(${left} ${top})`}>
                          {BUILDINGS[building] ?? UNKNOWN_BUILDING}
                        </g>
                      ) : (
                        scenery.quarters[quarter]
                      )}
                      {home && !quarter && (
                        <g data-flag={owner.id} transform={`translate(${FLAG_SPOT.join(' ')})`}>
                          <Flag clip={clip} color={hex(owner.color)} emblem={owner.emblem} image={owner.emblem_image} />
                        </g>
                      )}
                    </Fragment>
                  );
                })}
              </g>
            </g>
          );
        })}
      </g>
    );
  },
);

const WorldMap = ({canExpand, compact, onSelect, ranges, selectedId, state, tribe}: WorldMapProps) => {
  const [animating, setAnimating] = useState(false);
  const [focused, setFocused] = useState<number | null>(null);
  const [grabbing, setGrabbing] = useState(false);
  const [hovered, setHovered] = useState<number | null>(null);
  const [size, setSize] = useState({height: 0, width: 0});
  const [view, setView] = useState<View>({k: 1, x: 0, y: 0});
  const [zooming, setZooming] = useState(false);
  const framed = useRef<string | null>(null);
  const gesture = useRef<Gesture | null>(null);
  const latest = useRef(view);
  const pointers = useRef(new Map<number, {x: number; y: number}>());
  const revealed = useRef<number | null>(null);
  const suppressClick = useRef(false);
  const viewport = useRef<HTMLDivElement>(null);
  // Two maps can be on the page at once, so each names its own clip outline
  const clip = `tribes-flag-emblem-${useId().replace(/[^\w-]/g, '')}`;
  const {plots, tribes, units} = state;

  const grid = useMemo(
    () => ({
      columns: Math.max(...plots.map((plot) => plot.x), 0) + 1,
      rows: Math.max(...plots.map((plot) => plot.y), 0) + 1,
    }),
    [plots],
  );
  const geometry = useMemo<Geometry>(() => {
    const originX = (grid.rows * TILE_WIDTH) / 2 + PADDING;
    const originY = TILE_HEIGHT / 2 + HEADROOM + PADDING;
    return {
      height: ((grid.columns + grid.rows) * TILE_HEIGHT) / 2 + DEPTH + HEADROOM + PADDING * 2,
      position: (plot) => [
        originX + ((plot.x - plot.y) * TILE_WIDTH) / 2,
        originY + ((plot.x + plot.y) * TILE_HEIGHT) / 2,
      ],
      width: ((grid.columns + grid.rows) * TILE_WIDTH) / 2 + PADDING * 2,
    };
  }, [grid]);
  const orderedPlots = useMemo(() => [...plots].sort((a, b) => a.x + a.y - (b.x + b.y) || a.x - b.x), [plots]);
  const owners = useMemo(() => new Map(tribes.map((entry) => [entry.id, entry])), [tribes]);
  const lookup = useMemo(() => new Map(plots.map((plot) => [`${plot.x}:${plot.y}`, plot])), [plots]);
  const byId = useMemo(() => new Map(plots.map((plot) => [plot.id, plot])), [plots]);
  const home = useMemo(
    () =>
      plots.find((plot) => plot.tribe_id === tribe?.id && plot.price === 0) ??
      plots.find((plot) => plot.tribe_id === tribe?.id),
    [plots, tribe?.id],
  );

  // The frame takes the height the world needs at full width, within sensible limits for the page
  const frame = size.width
    ? Math.round(
        Math.min(
          compact ? 340 : 620,
          Math.max(
            compact ? 200 : 280,
            geometry.height * Math.min(size.width / geometry.width, FIT_TILE_PIXELS / TILE_WIDTH),
          ),
        ),
      )
    : undefined;
  const frameHeight = frame ?? size.height;
  const fit = size.width
    ? Math.min(size.width / geometry.width, frameHeight / geometry.height, FIT_TILE_PIXELS / TILE_WIDTH)
    : 1;
  const maxZoom = Math.max(1, ZOOM_TILE_PIXELS / (TILE_WIDTH * fit));
  const scale = fit * view.k;
  const zoomable = maxZoom > 1.08;
  const detailed = TILE_WIDTH * scale >= DETAIL_TILE_PIXELS;
  const left = (size.width - geometry.width * scale) / 2 + view.x;
  const top = (frameHeight - geometry.height * scale) / 2 + view.y;
  // Land grows and shrinks with the zoom. Labels, the flags and the borders are held to a readable size instead,
  // so they neither vanish when the whole world is in view nor swamp a plot that is looked at closely.
  const marks = {
    '--banner-scale': Math.max(1, 0.62 / scale),
    '--label-scale': Math.min(1.15, Math.max(0.78, scale * 1.3)) / scale,
    '--line-scale': Math.min(1.5, Math.max(0.55, scale)) / scale,
  } as CSSProperties;

  const clamp = useCallback(
    (next: View) => {
      const k = Math.min(maxZoom, Math.max(1, next.k));
      const limitX = Math.max(0, (geometry.width * fit * k - size.width) / 2 + 48);
      const limitY = Math.max(0, (geometry.height * fit * k - frameHeight) / 2 + 48);
      return {
        k,
        x: k === 1 ? 0 : Math.min(limitX, Math.max(-limitX, next.x)),
        y: k === 1 ? 0 : Math.min(limitY, Math.max(-limitY, next.y)),
      };
    },
    [fit, frameHeight, geometry, maxZoom, size.width],
  );

  // Which point of the world lies under a point of the frame
  const locate = useCallback(
    (value: View, pointX: number, pointY: number) => {
      const zoom = fit * value.k;
      return {
        x: (pointX - ((size.width - geometry.width * zoom) / 2 + value.x)) / zoom,
        y: (pointY - ((frameHeight - geometry.height * zoom) / 2 + value.y)) / zoom,
      };
    },
    [fit, frameHeight, geometry, size.width],
  );

  // The view that holds a point of the world under a point of the frame at a given zoom
  const pin = useCallback(
    (world: {x: number; y: number}, zoom: number, pointX: number, pointY: number) => {
      const k = Math.min(maxZoom, Math.max(1, zoom));
      return clamp({
        k,
        x: pointX - world.x * fit * k - (size.width - geometry.width * fit * k) / 2,
        y: pointY - world.y * fit * k - (frameHeight - geometry.height * fit * k) / 2,
      });
    },
    [clamp, fit, frameHeight, geometry, maxZoom, size.width],
  );

  const borders = useMemo(() => {
    const segments: {color: string; d: string; key: string; own: boolean}[] = [];
    plots.forEach((plot) => {
      if (plot.tribe_id === null) return;
      const [x, y] = geometry.position(plot);
      const color = hex(owners.get(plot.tribe_id)?.color);
      const corner = {
        bottom: `${x} ${y + TILE_HEIGHT / 2}`,
        left: `${x - TILE_WIDTH / 2} ${y}`,
        right: `${x + TILE_WIDTH / 2} ${y}`,
        top: `${x} ${y - TILE_HEIGHT / 2}`,
      };
      const edges: [number, number, string, string][] = [
        [1, 0, corner.right, corner.bottom],
        [0, 1, corner.left, corner.bottom],
        [-1, 0, corner.left, corner.top],
        [0, -1, corner.top, corner.right],
      ];
      edges.forEach(([dx, dy, from, to]) => {
        if (lookup.get(`${plot.x + dx}:${plot.y + dy}`)?.tribe_id === plot.tribe_id) return;
        segments.push({color, d: `M${from}L${to}`, key: `${plot.id}:${dx}:${dy}`, own: plot.tribe_id === tribe?.id});
      });
    });
    return segments;
  }, [geometry, lookup, owners, plots, tribe?.id]);
  const ownBorders = useMemo(() => borders.filter((segment) => segment.own), [borders]);
  const otherBorders = useMemo(() => borders.filter((segment) => !segment.own), [borders]);

  // One label a plot: the attack and defense standing on it, and one marker for each sort of work under way there,
  // however many members are at it
  const labels = useMemo(() => {
    const entries = new Map<number, {attack: number; defense: number; work: string[]}>();
    const entry = (plotId: number) => {
      const found = entries.get(plotId) ?? {attack: 0, defense: 0, work: []};
      entries.set(plotId, found);
      return found;
    };
    units.forEach((unit) => {
      const found = entry(unit.plot_id);
      found.attack += (state.catalog.units[unit.item]?.damage ?? 0) * unit.quantity;
      found.defense += (state.catalog.defenses[unit.item] ?? 0) * unit.quantity;
    });
    state.jobs.forEach((job) => {
      if (job.status !== 'working' || job.tribe_id !== tribe?.id || ['build', 'settle'].includes(job.kind)) return;
      let item = job.item === 'timber' ? 'axe' : 'pickaxe';
      if (job.kind !== 'gather') item = 'workshop';
      const found = entry(job.plot_id);
      if (!found.work.includes(item)) found.work.push(item);
    });
    return Array.from(entries.entries()).filter(
      ([plotId, found]) => byId.has(plotId) && (found.attack || found.defense || found.work.length),
    );
  }, [byId, state.catalog, state.jobs, tribe?.id, units]);

  const frontier = useMemo(
    () =>
      canExpand && tribe && !plots.some((plot) => plot.claim?.tribe_id === tribe.id)
        ? plots.filter(
            (plot) =>
              plot.tribe_id === null &&
              !plot.claim &&
              plots.some((entry) => entry.tribe_id === tribe.id && distance(entry, plot) === 1),
          )
        : [],
    [canExpand, plots, tribe],
  );

  const focusOn = useCallback(
    (plot: TribesPlot | undefined, zoom?: number) => {
      if (!plot) return;
      const k = Math.min(maxZoom, Math.max(1, zoom ?? view.k));
      const [x, y] = geometry.position(plot);
      setAnimating(true);
      setView(clamp({k, x: -(x - geometry.width / 2) * fit * k, y: -(y - geometry.height / 2) * fit * k}));
    },
    [clamp, fit, geometry, maxZoom, view.k],
  );

  // A plot chosen from outside the map, or reached with the keyboard, is brought into view when the zoom hides it
  const reveal = useCallback(
    (plot: TribesPlot | undefined) => {
      if (!plot || view.k === 1) return;
      const [x, y] = geometry.position(plot);
      const [pointX, pointY] = [left + x * scale, top + y * scale];
      if (pointX < 0 || pointX > size.width || pointY < 0 || pointY > frameHeight) focusOn(plot);
    },
    [focusOn, frameHeight, geometry, left, scale, size.width, top, view.k],
  );

  const finishGesture = (moved: boolean) => {
    gesture.current = null;
    suppressClick.current = moved;
    setGrabbing(false);
    window.setTimeout(() => {
      suppressClick.current = false;
    }, 0);
  };

  const handleFocus = (plot: TribesPlot) => {
    setFocused(plot.id);
    setHovered(plot.id);
    // A plot focused by pressing on it is already in view, and that press may be the start of a drag
    if (!pointers.current.size) reveal(plot);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>, plot: TribesPlot) => {
    const step = {ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1]}[event.key];
    if (!step) return;
    const next = lookup.get(`${plot.x + step[0]}:${plot.y + step[1]}`);
    if (!next) return;
    event.preventDefault();
    viewport.current?.querySelector<HTMLButtonElement>(`[data-plot="${next.id}"]`)?.focus({preventScroll: true});
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (!zoomable || (event.pointerType === 'mouse' && event.button !== 0)) return;
    pointers.current.set(event.pointerId, {x: event.clientX, y: event.clientY});
    const [first, second] = Array.from(pointers.current.values());
    if (second) {
      // Two fingers pinch: the land under the middle of them stays under it while the zoom follows their spread
      const bounds = event.currentTarget.getBoundingClientRect();
      gesture.current = {
        distance: Math.hypot(first.x - second.x, first.y - second.y) || 1,
        k: view.k,
        kind: 'pinch',
        world: locate(view, (first.x + second.x) / 2 - bounds.left, (first.y + second.y) / 2 - bounds.top),
      };
      setAnimating(false);
      return;
    }
    if (view.k === 1) return;
    gesture.current = {
      kind: 'drag',
      moved: false,
      originX: view.x,
      originY: view.y,
      x: event.clientX,
      y: event.clientY,
    };
  };

  const handlePointerEnd = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointers.current.delete(event.pointerId);
    const {current} = gesture;
    if (!current) return;
    if (current.kind === 'drag') {
      finishGesture(current.moved);
      return;
    }
    // The finger that stays down after a pinch carries on moving the map
    const [rest] = Array.from(pointers.current.values());
    if (!rest || view.k === 1) {
      finishGesture(true);
      return;
    }
    gesture.current = {kind: 'drag', moved: true, originX: view.x, originY: view.y, x: rest.x, y: rest.y};
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const {current} = gesture;
    if (!current || !pointers.current.has(event.pointerId)) return;
    pointers.current.set(event.pointerId, {x: event.clientX, y: event.clientY});
    if (current.kind === 'pinch') {
      const [first, second] = Array.from(pointers.current.values());
      if (!second) return;
      const bounds = event.currentTarget.getBoundingClientRect();
      const spread = Math.hypot(first.x - second.x, first.y - second.y);
      setZooming(true);
      setView(
        pin(
          current.world,
          (current.k * spread) / current.distance,
          (first.x + second.x) / 2 - bounds.left,
          (first.y + second.y) / 2 - bounds.top,
        ),
      );
      return;
    }
    const deltaX = event.clientX - current.x;
    const deltaY = event.clientY - current.y;
    if (!current.moved && Math.hypot(deltaX, deltaY) < 5) return;
    current.moved = true;
    setAnimating(false);
    setGrabbing(true);
    setView((value) => clamp({k: value.k, x: current.originX + deltaX, y: current.originY + deltaY}));
  };

  // Focusing a plot beyond the edge makes the browser scroll the frame itself; the map moves by its view instead
  const handleScroll = () => {
    const element = viewport.current;
    if (!element) return;
    element.scrollLeft = 0;
    element.scrollTop = 0;
  };

  const handleSelect = (plotId: number) => {
    if (suppressClick.current) return;
    onSelect?.(plotId);
  };

  const handleZoom = (factor: number) => {
    setAnimating(true);
    setView((value) => {
      const k = Math.min(maxZoom, Math.max(1, value.k * factor));
      return clamp({k, x: (value.x * k) / value.k, y: (value.y * k) / value.k});
    });
  };

  useEffect(() => {
    latest.current = view;
  }, [view]);

  useLayoutEffect(() => {
    const element = viewport.current;
    if (!element) return undefined;
    const measure = () => setSize({height: element.clientHeight, width: element.clientWidth});
    measure();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  // On a large world the whole map is too small to read, so the first view opens on the viewer's own land
  useEffect(() => {
    const key = `${state.tournament.id}:${tribe?.id ?? 0}:${plots.length}`;
    if (!size.width || !plots.length || framed.current === key) return;
    framed.current = key;
    if (!compact && home && TILE_WIDTH * fit < 40) focusOn(home, 80 / (TILE_WIDTH * fit));
    else setView({k: 1, x: 0, y: 0});
  }, [compact, fit, focusOn, home, plots.length, size.width, state.tournament.id, tribe?.id]);

  // A glide started by a button is over in half a second, and a zoom by wheel or pinch shortly after its last
  // step. The map then goes back to being drawn at rest, which keeps it sharp at whatever zoom it ended on.
  useEffect(() => {
    if (!animating) return undefined;
    const timer = window.setTimeout(() => setAnimating(false), 500);
    return () => window.clearTimeout(timer);
  }, [animating, view]);

  useEffect(() => {
    if (!zooming) return undefined;
    const timer = window.setTimeout(() => setZooming(false), 200);
    return () => window.clearTimeout(timer);
  }, [view, zooming]);

  // The frame changes size with the page: a view that was within bounds may no longer be
  useEffect(() => {
    setView((value) => {
      const next = clamp(value);
      return next.k === value.k && next.x === value.x && next.y === value.y ? value : next;
    });
  }, [clamp]);

  useEffect(() => {
    if (selectedId == null || revealed.current === selectedId) return;
    revealed.current = selectedId;
    reveal(byId.get(selectedId));
  }, [byId, reveal, selectedId]);

  useEffect(() => {
    const element = viewport.current;
    if (!element || !zoomable) return undefined;
    const pointOf = (event: {clientX: number; clientY: number}) => {
      const bounds = element.getBoundingClientRect();
      return [event.clientX - bounds.left, event.clientY - bounds.top];
    };
    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      event.preventDefault();
      setAnimating(false);
      setZooming(true);
      const [pointerX, pointerY] = pointOf(event);
      setView((value) =>
        pin(locate(value, pointerX, pointerY), value.k * Math.exp(-event.deltaY * 0.01), pointerX, pointerY),
      );
    };
    // Safari reports a pinch on a trackpad as a gesture of its own, with the spread since the pinch began. On a
    // touch screen the fingers are already followed as pointers, so the gesture is only kept from zooming the page.
    let pinch: {k: number; world: {x: number; y: number}} | null = null;
    const handleGestureStart = (event: Event) => {
      event.preventDefault();
      if (pointers.current.size) return;
      const [pointerX, pointerY] = pointOf(event as MouseEvent);
      setAnimating(false);
      pinch = {k: latest.current.k, world: locate(latest.current, pointerX, pointerY)};
    };
    const handleGestureChange = (event: Event) => {
      event.preventDefault();
      const spread = (event as Event & {scale?: number}).scale;
      if (!pinch || pointers.current.size || !spread) return;
      const [pointerX, pointerY] = pointOf(event as MouseEvent);
      const {k, world} = pinch;
      setZooming(true);
      setView(pin(world, k * spread, pointerX, pointerY));
    };
    const handleGestureEnd = () => {
      pinch = null;
    };
    element.addEventListener('wheel', handleWheel, {passive: false});
    element.addEventListener('gesturestart', handleGestureStart);
    element.addEventListener('gesturechange', handleGestureChange);
    element.addEventListener('gestureend', handleGestureEnd);
    return () => {
      element.removeEventListener('wheel', handleWheel);
      element.removeEventListener('gesturestart', handleGestureStart);
      element.removeEventListener('gesturechange', handleGestureChange);
      element.removeEventListener('gestureend', handleGestureEnd);
    };
  }, [locate, pin, zoomable]);

  const selected = selectedId == null ? undefined : byId.get(selectedId);
  const tip = hovered == null ? undefined : byId.get(hovered);
  const tipOwner = tip?.tribe_id == null ? undefined : owners.get(tip.tribe_id);
  const tabStop = focused ?? selected?.id ?? home?.id ?? plots[0]?.id;

  return (
    <S.Viewport
      $compact={compact}
      $grabbing={grabbing}
      $zoomed={view.k > 1}
      onPointerCancel={handlePointerEnd}
      onPointerDown={handlePointerDown}
      onPointerLeave={handlePointerEnd}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onScroll={handleScroll}
      ref={viewport}
      style={frame ? {height: frame} : undefined}
    >
      <S.Cloud $delay={-12} $top={4} />
      <S.Cloud $delay={-47} $top={52} />
      <S.Stage
        data-animate={animating}
        data-moving={animating || grabbing || zooming}
        style={{
          ...marks,
          height: geometry.height,
          transform: `translate(${left}px, ${top}px) scale(${scale})`,
          width: geometry.width,
        }}
      >
        <svg aria-hidden height={geometry.height} width={geometry.width}>
          <path
            d={`M${geometry.width / 2} ${HEADROOM + PADDING + 30}L${geometry.width - PADDING + 22} ${
              HEADROOM + PADDING + 30 + (grid.columns * TILE_HEIGHT) / 2
            } ${geometry.width / 2 + ((grid.columns - grid.rows) * TILE_WIDTH) / 2} ${geometry.height - PADDING + 26} ${
              PADDING - 22
            } ${HEADROOM + PADDING + 30 + (grid.rows * TILE_HEIGHT) / 2}Z`}
            fill="rgba(0, 0, 0, 0.3)"
          />
          {/* Ground markings sit beneath all scenery, including objects on neighboring tiles. */}
          <Terrain geometry={geometry} ownId={tribe?.id} owners={owners} plots={orderedPlots} size={grid} />
          <g fill="none" strokeLinecap="round">
            {otherBorders.map((segment) => (
              <path className="border-edge" d={segment.d} key={segment.key} stroke="rgba(255, 253, 246, 0.85)" />
            ))}
            {otherBorders.map((segment) => (
              <path className="border-line" d={segment.d} key={segment.key} stroke={segment.color} />
            ))}
          </g>
          {/* The viewer's own border is drawn last and heaviest, so no neighbor's line runs over it */}
          <g data-own-border fill="none" strokeLinecap="round">
            {ownBorders.map((segment) => (
              <path className="border-own-glow" d={segment.d} key={segment.key} stroke={palette.goldBright} />
            ))}
            {ownBorders.map((segment) => (
              <path className="border-own-edge" d={segment.d} key={segment.key} stroke={OWN_EDGE} />
            ))}
            {ownBorders.map((segment) => (
              <path className="border-own-line" d={segment.d} key={segment.key} stroke={palette.goldBright} />
            ))}
          </g>
          {(ranges ?? []).map((range) => {
            const origin = byId.get(range.plotId);
            if (!origin) return null;
            const x0 = Math.max(0, origin.x - range.radius);
            const x1 = Math.min(grid.columns - 1, origin.x + range.radius);
            const y0 = Math.max(0, origin.y - range.radius);
            const y1 = Math.min(grid.rows - 1, origin.y + range.radius);
            const north = geometry.position({x: x0, y: y0});
            const east = geometry.position({x: x1, y: y0});
            const south = geometry.position({x: x1, y: y1});
            const west = geometry.position({x: x0, y: y1});
            return (
              <path
                className="range"
                d={`M${north[0]} ${north[1] - TILE_HEIGHT / 2}L${east[0] + TILE_WIDTH / 2} ${east[1]} ${south[0]} ${south[1] + TILE_HEIGHT / 2} ${west[0] - TILE_WIDTH / 2} ${west[1]}Z`}
                fill="rgba(217, 87, 59, 0.16)"
                key={`${range.plotId}:${range.radius}`}
                stroke={palette.ember}
                strokeDasharray="9 7"
                strokeLinejoin="round"
              />
            );
          })}
          {frontier.map((plot) => {
            const [x, y] = geometry.position(plot);
            return (
              <g className="hint" key={plot.id} transform={`translate(${x} ${y})`}>
                <path
                  className="outline-hint"
                  d={DIAMOND}
                  fill="rgba(246, 200, 101, 0.16)"
                  stroke={palette.goldBright}
                  strokeDasharray="5 5"
                />
              </g>
            );
          })}
          {tip && tip.id !== selected?.id && (
            <path
              className="outline-hover"
              d={DIAMOND}
              fill="rgba(255, 255, 255, 0.16)"
              stroke="#ffffff"
              transform={`translate(${geometry.position(tip).join(' ')})`}
            />
          )}
          {plots
            .filter((plot) => plot.claim)
            .map((plot) => (
              <g
                data-settlement={plot.id}
                key={`settlement-${plot.id}`}
                transform={`translate(${geometry.position(plot).join(' ')})`}
              >
                <path d={DIAMOND} fill="rgba(230, 170, 60, 0.12)" stroke={palette.goldBright} strokeDasharray="3 4" />
                <circle cx="0" cy="0" fill={palette.goldBright} r="10" />
                <path d="M0 -6V0L4 3" fill="none" stroke={palette.ink} strokeLinecap="round" strokeWidth="2" />
              </g>
            ))}
          {selected && (
            <g transform={`translate(${geometry.position(selected).join(' ')})`}>
              <path
                className="outline-glow"
                d={DIAMOND}
                fill="none"
                opacity="0.55"
                stroke={palette.goldBright}
                strokeLinejoin="round"
              />
              <path
                className="selected"
                d={DIAMOND}
                fill="rgba(255, 255, 255, 0.2)"
                stroke="#ffffff"
                strokeLinejoin="round"
              />
            </g>
          )}
          <Scenery
            catalog={state.catalog.buildings}
            clip={clip}
            geometry={geometry}
            owners={owners}
            plots={orderedPlots}
          />
          {labels.map(([plotId, found]) => {
            const [x, y] = geometry.position(byId.get(plotId)!);
            const badges = [
              found.attack ? {color: '#b8432c', text: count(found.attack), type: 'attack'} : null,
              found.defense ? {color: '#2f6f9e', text: count(found.defense), type: 'defense'} : null,
            ].filter(Boolean) as {color: string; text: string; type: string}[];
            const widths = badges.map((badge) => 26 + badge.text.length * 6.6);
            const plate = widths.reduce((value, width) => value + width, 0);
            const tasks = detailed ? found.work : [];
            if (!plate && !tasks.length) return null;
            const markers = tasks.length * 25 - (tasks.length ? 3 : 0);
            const start = -(plate + markers + (plate && markers ? 4 : 0)) / 2;
            let offset = start;
            return (
              <g key={plotId} transform={`translate(${x + LABEL_SPOT[0]} ${y + LABEL_SPOT[1]})`}>
                <g className="label" data-label={plotId}>
                  {/* Attack and defense share one plate: red on the left, blue on the right */}
                  {badges.map((badge, index) => {
                    const from = offset;
                    const width = widths[index];
                    const [first, last] = [index === 0, index === badges.length - 1];
                    offset += width;
                    return (
                      <g key={badge.type} transform={`translate(${from} -20)`}>
                        <path
                          d={`M${first ? 9 : 0} 0H${last ? width - 9 : width}${last ? 'a9 9 0 0 1 0 18' : 'v18'}H${
                            first ? 9 : 0
                          }${first ? 'a9 9 0 0 1 0-18' : ''}Z`}
                          fill={badge.color}
                        />
                        {badge.type === 'attack' ? (
                          <path
                            d="M7 12.5 13 6.5M13 6.5V4.9h-1.6M7 6.5l6 6M7 6.5V4.9h1.6"
                            fill="none"
                            stroke="#fff"
                            strokeLinecap="round"
                            strokeWidth="1.5"
                          />
                        ) : (
                          <path d="M10 4.4 13.6 5.7v3c0 2.3-1.5 3.9-3.6 4.8-2.1-.9-3.6-2.5-3.6-4.8v-3Z" fill="#fff" />
                        )}
                        <text fill="#fff" fontSize="10.5" x="17.5" y="12.8">
                          {badge.text}
                        </text>
                      </g>
                    );
                  })}
                  {!!plate && (
                    <rect
                      fill="none"
                      height="18"
                      rx="9"
                      stroke="rgba(255, 253, 246, 0.92)"
                      strokeWidth="1.4"
                      width={plate}
                      x={start}
                      y="-20"
                    />
                  )}
                  {tasks.map((item, index) => (
                    <g
                      data-work={item}
                      key={item}
                      transform={`translate(${start + plate + (plate ? 4 : 0) + 11 + index * 25} -11)`}
                    >
                      <circle fill="rgba(13, 31, 26, 0.86)" r="11" stroke={palette.goldBright} strokeWidth="1.5" />
                      <g className="work">
                        <g transform="translate(-8.5 -8.5)">
                          <ItemIcon item={item} size={17} />
                        </g>
                      </g>
                    </g>
                  ))}
                </g>
              </g>
            );
          })}
        </svg>
        <div aria-label="World map" role="group">
          {plots.map((plot) => {
            const [x, y] = geometry.position(plot);
            const owner = plot.tribe_id === null ? undefined : owners.get(plot.tribe_id);
            return (
              <S.Hit
                aria-label={`${plotName(plot)} · ${owner?.name ?? (plot.claim ? 'Settlement reserved' : 'Unowned')} · ${plot.price} TNB`}
                aria-pressed={plot.id === selected?.id}
                data-plot={plot.id}
                key={plot.id}
                onBlur={() => setHovered((value) => (value === plot.id ? null : value))}
                onClick={() => handleSelect(plot.id)}
                onFocus={() => handleFocus(plot)}
                onKeyDown={(event) => handleKeyDown(event, plot)}
                onPointerEnter={() => setHovered(plot.id)}
                onPointerLeave={() => setHovered((value) => (value === plot.id ? null : value))}
                style={{
                  height: TILE_HEIGHT,
                  left: x - TILE_WIDTH / 2,
                  top: y - TILE_HEIGHT / 2,
                  width: TILE_WIDTH,
                }}
                tabIndex={plot.id === tabStop ? 0 : -1}
                type="button"
              />
            );
          })}
        </div>
      </S.Stage>
      {tip && !grabbing && (
        <S.Tooltip
          style={{
            left: left + geometry.position(tip)[0] * scale,
            top: Math.max(64, top + (geometry.position(tip)[1] - TILE_HEIGHT / 2) * scale),
          }}
        >
          <strong>
            {label(tip.terrain)} · {tip.x + 1}, {tip.y + 1}
          </strong>
          <span>
            {tipOwner && tipOwner.id === tribe?.id && 'Your land · '}
            {tipOwner && tribeLabel(tipOwner)}
            {!tipOwner && tip.claim && `Settlement reserved by ${owners.get(tip.claim.tribe_id)?.name ?? 'a tribe'}`}
            {!tipOwner && !tip.claim && 'Unclaimed land'}
            {tip.buildings.length ? ` · ${tip.buildings.map(label).join(', ')}` : ''}
          </span>
          {!tipOwner && (
            <em>{tip.claim ? 'Not usable until settlement finishes' : `${count(tip.price)} TNB + materials`}</em>
          )}
        </S.Tooltip>
      )}
      {zoomable && (
        <S.Controls $compact={compact}>
          {home && (
            <S.Control
              aria-label="Center on our land"
              onClick={() => focusOn(home, Math.max(view.k, Math.min(maxZoom, 150 / (TILE_WIDTH * fit))))}
              title="Center on our land"
              type="button"
            >
              <LocateFixed size={16} />
            </S.Control>
          )}
          <S.Control
            aria-label="Zoom out"
            disabled={view.k <= 1}
            onClick={() => handleZoom(1 / ZOOM_STEP)}
            title="Zoom out"
            type="button"
          >
            <Minus size={16} />
          </S.Control>
          <S.Control
            aria-label="Zoom in"
            disabled={view.k >= maxZoom}
            onClick={() => handleZoom(ZOOM_STEP)}
            title="Zoom in"
            type="button"
          >
            <Plus size={16} />
          </S.Control>
          <S.Control
            aria-label="Show the whole world"
            disabled={view.k === 1}
            onClick={() => {
              setAnimating(true);
              setView({k: 1, x: 0, y: 0});
            }}
            title="Show the whole world"
            type="button"
          >
            <Maximize size={16} />
          </S.Control>
        </S.Controls>
      )}
    </S.Viewport>
  );
};

// The page ticks once a second for its countdowns; the map only redraws when the world or the selection changes
export default memo(WorldMap);
