// The world map, seen from straight above with north up: one square per plot. Countries tint the land in their own
// colours with their borders drawn over it, and the map pans and zooms like a chart on the table. A click, a tap or the
// keyboard picks the plot drawn under it, through the same view math that draws it.

import {
  createContext,
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  memo,
  useCallback,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {Maximize, Minus, Plus} from 'lucide-react';

import {Tribe, TribesJob, TribesPlot, TribesState} from 'types/tribes';

import {date, distance, duration, label as itemLabel, memberName, plotName, plural, tribeName} from '../common';
import Flag from '../components/Flag';
import * as M from '../IsoMap/Styles';
import {Cell, clamp, nudge, openPart, ScreenPoint} from '../mapGeometry';
import {placeName, placeOnGrid, plotSpot} from '../places';
import * as S from '../Styles';
import {palette} from '../theme';
import {useControlsInset, useFrameSize, useMapGestures, ZOOM_STEP} from '../useMapGestures';
import {constructionJobs, dueText, jobTitle} from '../Workers/model';
import {supplyColors} from '../Workers/Styles';

import {
  BoardMarks,
  Borders,
  Capitals,
  CapitalSample,
  Grid,
  Houses,
  INK,
  Land,
  Marks,
  PatternIds,
  Patterns,
  Sites,
  Spotlight,
  starReach,
  tint,
  WeaponKind,
  Weapons,
  WeaponSample,
  Works,
  WorkSample,
} from './Board';
import {claimablePlots, GROUP_LABELS, MapFilter, matchesFilter, resourceShades, siteGroups} from './filters';
import * as W from './Styles';
import {capitalOf, groundOf, worldSize} from './terrain';
import {
  ARROWS,
  cellAt,
  clampView,
  fitView,
  FlatView,
  Framing,
  isBrowserShortcut,
  panBy,
  toScreen,
  touchActionFor,
  WorldView,
  zoomAround,
} from './view';

export interface MapRange {
  plotId: number;
  radius: number;
}

// A plot to mark as holding weapons, and whose they are
export interface MapWeapon {
  kind: WeaponKind;
  plotId: number;
}

// Pixels per plot: the closest view, how close a linked plot opens, and from where plot lines, sea ripples, buildings
// and country names show, and from where each kind of building has a marker of its own
const MAX_ZOOM = 64;
const FOCUS_ZOOM = 26;
const GRID_ZOOM = 14;
const DETAIL_ZOOM = 9;
const SITES_ZOOM = 20;
// How many of a plot's resources the tooltip names
const RESOURCES_NAMED = 4;
// How strongly the dark line under each light outline shows. It keeps the selection, the mouse outline and the keyboard
// cursor at 3:1 contrast or more on pale land, and with the light line on darker ground and on land or sea washed in a
// country's colour too.
const EDGE_OPACITY = 0.85;
// A country's name, in pixels: how tall it is at most, how far it stands from its capital's plot and star, and how
// close to the frame's top edge it may come before it moves below the capital instead. `LABEL_FADED` is how much of
// it still shows while the plot the player points at or has open lies under it.
const LABEL_HEIGHT = 23;
const LABEL_GAP = 5;
const LABEL_MARGIN = 4;
const LABEL_FADED = 0.25;
// One empty list for every render, so the marks only change when something on the map does
const NONE: never[] = [];
// The key's sample of the viewer's country takes a little more of its colour than the wash on the map, as the page
// behind the key is paler than the ground
const OWN_SWATCH_OPACITY = 0.6;
// What each weapon marker stands for, in the order the map key lists them. A plot says the same when it is read out
// or pointed at.
const WEAPON_KEYS: {kind: WeaponKind; note: string; text: string}[] = [
  {kind: 'aimed', note: 'your weapons stand here', text: 'Your weapons'},
  {
    kind: 'idle',
    note: 'a weapon of yours here needs ammunition, repair or is for sale',
    text: 'Your weapon unavailable',
  },
  {kind: 'threat', note: 'weapons here could reach your country', text: 'Could reach you'},
];

// A rectangle on screen, in pixels
interface Box {
  bottom: number;
  left: number;
  right: number;
  top: number;
}

const cellOf = (item?: Cell | null) => (item ? {x: item.x, y: item.y} : null);

const overlap = (a: Box, b: Box) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top;

const sameCell = (a: Cell | null, b: Cell | null) => a === b || (!!a && !!b && a.x === b.x && a.y === b.y);

const sameView = (a: FlatView, b: FlatView) =>
  Math.abs(a.x - b.x) < 1e-9 && Math.abs(a.y - b.y) < 1e-9 && Math.abs(a.zoom - b.zoom) < 1e-9;

// Only a construction tooltip and incoming attacks need the clock. Keep each tick out of
// the map's geometry, labels, gesture handlers and accessibility tree.
const MapTime = createContext(0);
const LandingTime = ({at}: {at: string}) => {
  const now = useContext(MapTime);
  return <>{duration(Math.max(0, Date.parse(at) - now) / 1000)}</>;
};
const WorkTime = ({job}: {job: TribesJob}) => {
  const now = useContext(MapTime);
  return <>{dueText(job, now)}</>;
};

const MapContent = ({
  available = false,
  compact = false,
  countries = true,
  filter = null,
  focusId,
  memory,
  onSelect,
  ranges = NONE,
  selectedId,
  sites = false,
  state,
  targets = NONE,
  tribe,
  weapons = NONE,
}: {
  // Mark the unclaimed plots next to the viewer's country
  available?: boolean;
  // A small preview that neither pans nor zooms, so the page scrolls under the finger
  compact?: boolean;
  // List every country with its colour under the map. A map with one task to serve can go without.
  countries?: boolean;
  // What to light up: the plots with a resource or with a kind of building. The rest of the map turns pale.
  filter?: MapFilter | null;
  // A plot to look at first, such as one opened from a link
  focusId?: number | null;
  // Where the page keeps the view, so the map opens again the way the player left it
  memory?: {current: WorldView | null};
  onSelect?: (id: number) => void;
  ranges?: MapRange[];
  selectedId?: number | null;
  // Mark what stands on each plot by kind, and where the viewer's country has work under way, rather than one house
  // for anything at all
  sites?: boolean;
  state: TribesState;
  // Countries the shown weapons are aimed at
  targets?: number[];
  tribe?: Tribe;
  // Plots to mark as holding weapons
  weapons?: MapWeapon[];
}) => {
  const [announcement, setAnnouncement] = useState('');
  const [cursor, setCursor] = useState<Cell | null>(null);
  const [hint, setHint] = useState('');
  const [hovered, setHovered] = useState<Cell | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const [view, setView] = useState<FlatView | null>(null);
  const {plots, tribes} = state;
  const flights = (state.attacks ?? []).filter((attack) => attack.status === 'in_flight');
  const {columns, rows} = useMemo(() => worldSize(plots), [plots]);
  const byPosition = useMemo(() => new Map(plots.map((plot) => [plot.y * columns + plot.x, plot])), [columns, plots]);
  const capitals = useMemo(
    () =>
      tribes.flatMap((country) => {
        const plot = capitalOf(plots, country.id, country.country_code, country.capital_id);
        return plot ? [{tribeId: country.id, x: plot.x, y: plot.y}] : [];
      }),
    [plots, tribes],
  );
  const capitalIds = useMemo(
    () => new Set(capitals.map(({x, y}) => byPosition.get(y * columns + x)?.id)),
    [byPosition, capitals, columns],
  );
  const controlsRef = useRef<HTMLDivElement>(null);
  const fittedKey = useRef('');
  const focusPlot = plots.find((plot) => plot.id === focusId);
  // Plain numbers rather than the plot, which is a new object in every snapshot, so the view is fitted again only when
  // the linked plot or the viewer's country really moves
  const focusX = focusPlot?.x;
  const focusY = focusPlot?.y;
  const frameRef = useRef<HTMLDivElement>(null);
  const frame = useFrameSize(frameRef);
  // The selection the view has already made room for
  const followed = useRef(selectedId);
  const framing = useRef<Framing>('auto');
  const ground = useMemo(() => groundOf(plots), [plots]);
  const helpId = useId();
  const hintTimer = useRef(0);
  const home = capitals.find((capital) => capital.tribeId === tribe?.id);
  const homeX = home?.x;
  const inset = useControlsInset(controlsRef, frame);
  const interactive = !compact;
  const owners = useMemo(() => new Map(tribes.map((country) => [country.id, country])), [tribes]);
  const minZoom = frame.width && frame.height ? fitView(frame, columns, rows, 0, inset).zoom : 1;
  const patternPrefix = useId().replace(/[^\w-]/g, '');
  const patterns: PatternIds = useMemo(
    () => ({claim: `${patternPrefix}claim`, ripples: `${patternPrefix}ripples`, target: `${patternPrefix}target`}),
    [patternPrefix],
  );
  const pointerAt = useRef<ScreenPoint | null>(null);
  const selected = plots.find((plot) => plot.id === selectedId);
  const selectedX = selected?.x;
  const selectedY = selected?.y;
  const stars = useMemo(
    () => capitals.map(({tribeId, x, y}) => ({own: tribeId === tribe?.id, x, y})),
    [capitals, tribe?.id],
  );
  const tooltipRef = useRef<HTMLDivElement>(null);
  // A preview map leaves every touch to the page, and the full map leaves it vertical swipes while the whole height of
  // the world is in view
  const touchAction = interactive ? touchActionFor(view, frame, rows, inset) : undefined;
  const transform = view
    ? `translate(${frame.width / 2 - view.x * view.zoom} ${frame.height / 2 - view.y * view.zoom}) scale(${view.zoom})`
    : undefined;

  const labels = useMemo(
    () =>
      capitals
        .flatMap((capital) => {
          const owner = owners.get(capital.tribeId);
          return owner ? [{capital, owner}] : [];
        })
        // The viewer's own country first, so its name wins any overlap
        .sort((a, b) => Number(b.owner.id === tribe?.id) - Number(a.owner.id === tribe?.id)),
    [capitals, owners, tribe?.id],
  );

  const adjacent = useMemo(() => (available ? claimablePlots(plots, tribe) : []), [available, plots, tribe]);
  const marks: BoardMarks = useMemo(() => {
    const origins = ranges.flatMap(({plotId, radius}) => {
      const origin = plots.find((plot) => plot.id === plotId);
      return origin ? [{radius, x: origin.x, y: origin.y}] : [];
    });
    return {
      available: adjacent,
      claims: plots.flatMap((plot) => {
        const claimant = plot.claim ? owners.get(plot.claim.tribe_id) : undefined;
        return claimant ? [{color: claimant.color, x: plot.x, y: plot.y}] : [];
      }),
      ranges: origins,
      targets: plots.filter(
        (plot) =>
          plot.tribe_id !== null &&
          (targets.includes(plot.tribe_id) ||
            (state.attacks ?? []).some(
              (attack) => attack.status === 'in_flight' && attack.target_plot_id === plot.id,
            )) &&
          origins.some((origin) => distance(origin, plot) <= origin.radius),
      ),
    };
  }, [adjacent, owners, plots, ranges, targets, state.attacks]);

  const pins = useMemo(
    () =>
      weapons.flatMap(({kind, plotId}) => {
        const plot = plots.find((entry) => entry.id === plotId);
        return plot ? [{kind, x: plot.x, y: plot.y}] : [];
      }),
    [plots, weapons],
  );

  // The plots the filter lights up, with how much of the resource each one holds
  const lit = useMemo(() => {
    if (!filter) return null;
    const shades = filter.kind === 'resource' ? resourceShades(plots, filter.item) : null;
    return plots
      .filter((plot) => matchesFilter(state.catalog, filter, plot))
      .map((plot) => ({id: plot.id, shade: shades?.get(plot.id), x: plot.x, y: plot.y}));
  }, [filter, plots, state.catalog]);

  const standing = useMemo(
    () =>
      sites
        ? plots.flatMap((plot) => {
            const groups = siteGroups(state.catalog, plot);
            return groups.length ? [{groups, x: plot.x, y: plot.y}] : [];
          })
        : NONE,
    [plots, sites, state.catalog],
  );

  // The country's work on the map, by plot. A claim has stripes of its own.
  const works = useMemo(() => {
    const found = new Map<number, TribesJob[]>();
    if (sites)
      constructionJobs(state).forEach((job) => {
        if (job.plot_id === null || job.kind === 'settle') return;
        found.set(job.plot_id, [...(found.get(job.plot_id) ?? []), job]);
      });
    return found;
  }, [sites, state]);
  const workPlots = useMemo(() => plots.filter((plot) => works.has(plot.id)).map(({x, y}) => ({x, y})), [plots, works]);
  const onlyGroup = filter?.kind === 'buildings' ? filter.group : undefined;
  // A capital's star makes room for the marker of what is being looked for
  const crowded = useMemo(
    () => (onlyGroup && lit ? [...pins, ...lit.map(({x, y}) => ({x, y}))] : pins),
    [lit, onlyGroup, pins],
  );

  // The world's edge stops at the edge of the frame's open part: only open sea lies past it
  const settle = useCallback(
    (next: FlatView) => clampView(next, frame, columns, rows, minZoom, MAX_ZOOM, 0, inset),
    [columns, frame, inset, minZoom, rows],
  );

  const describe = (cell: Cell) => {
    const plot = plotAt(cell);
    if (!plot) return 'Outside the world';
    const owner = plot.tribe_id === null ? undefined : owners.get(plot.tribe_id);
    const own = !!tribe && plot.tribe_id === tribe.id;
    const notes = [
      capitalIds.has(plot.id) && !own ? 'its capital' : '',
      plot.claim ? `being claimed by ${owners.get(plot.claim.tribe_id)?.name ?? 'a country'}` : '',
      plot.buildings?.length ? `${plot.buildings.length} built` : '',
      works.has(plot.id) ? `${plural(works.get(plot.id)!.length, 'site')} under construction` : '',
      filterNote(plot),
      weaponNote(plot),
    ].filter(Boolean);
    return `${placeOnGrid(state, plot)}: ${owner?.name ?? 'Unclaimed'}${own ? ', your country' : ''}${notes.length ? `, ${notes.join(', ')}` : ''}`;
  };

  // What the filter found on a plot, or that it found nothing
  const filterNote = (plot: TribesPlot) => {
    if (!filter) return '';
    if (filter.kind === 'resource') {
      const tiles = plot.resources?.[filter.item] ?? 0;
      const name = itemLabel(filter.item).toLowerCase();
      return tiles ? `${name} on ${plural(tiles, 'tile')}` : `no ${name}`;
    }
    const kind = GROUP_LABELS[filter.group].toLowerCase();
    return matchesFilter(state.catalog, filter, plot) ? `has ${kind}` : `no ${kind}`;
  };

  const fit = () => {
    if (!frame.width || !frame.height) return;
    framing.current = 'world';
    setView(settle(fitView(frame, columns, rows, 0, inset)));
  };

  // Whether a plot's middle is drawn in the part of the frame the map's buttons leave open. Without a view nothing is
  // drawn, and nothing could show it either.
  const inView = (cell: Cell, shown: FlatView | null = view) => {
    if (!shown) return true;
    const open = openPart(frame, inset);
    const at = toScreen(shown, frame, cell.x + 0.5, cell.y + 0.5);
    return at.x >= 0 && at.y >= 0 && at.x <= open.width && at.y <= open.height;
  };

  // Moves a view just enough to keep the keyboard cursor clear of the edges of the part of the frame the map's buttons
  // leave open, along an axis where the world runs past that part. Along one where all of it shows, the view stays, so a
  // view of the whole world stays fitted and a resize fits it again. The world's edge can hold the view where it is.
  const keepInView = (current: FlatView, cell: Cell) => {
    const open = openPart(frame, inset);
    const at = toScreen(current, frame, cell.x + 0.5, cell.y + 0.5);
    const first = toScreen(current, frame, 0, 0);
    const last = toScreen(current, frame, columns, rows);
    const margin = Math.min(60, open.width / 4, open.height / 4);
    const dx = first.x < 0 || last.x > open.width ? nudge(at.x, margin, open.width - margin) : 0;
    const dy = first.y < 0 || last.y > open.height ? nudge(at.y, margin, open.height - margin) : 0;
    return dx || dy ? settle(panBy(current, dx, dy)) : current;
  };

  // Puts the tooltip below and to the right of a spot, or above it near the bottom, and always inside the frame. The
  // spot is the mouse, or the keyboard cursor's plot from its top edge to its bottom edge.
  const moveTooltip = (x: number, top: number, bottom = top) => {
    const element = tooltipRef.current;
    if (!element) return;
    const height = element.offsetHeight;
    const left = clamp(x + 16, 8, Math.max(8, frame.width - element.offsetWidth - 8));
    const below = bottom + 18;
    const y = below + height > frame.height - 8 ? top - height - 14 : below;
    element.style.transform = `translate(${left}px, ${clamp(y, 8, Math.max(8, frame.height - height - 8))}px)`;
  };

  // Shows a view the player moved to. One that the world's edge or the zoom limits leave where it was keeps the
  // framing, so the map still fits itself to the frame again after a drag or a zoom that went nowhere.
  const moveView = (move: (current: FlatView) => FlatView) =>
    setView((current) => {
      if (!current) return current;
      const next = move(current);
      if (sameView(next, current)) return current;
      framing.current = 'moved';
      return next;
    });

  const plotAt = (cell: Cell): TribesPlot | undefined => byPosition.get(cell.y * columns + cell.x);

  // Shows the keyboard cursor on a plot, inside the frame, and reads the plot out. A preview never moves: it shows every
  // plot.
  const showCursor = (cell: Cell) => {
    setKeyboard(true);
    setCursor(cell);
    setAnnouncement(describe(cell));
    if (interactive) moveView((current) => keepInView(current, cell));
  };

  const showHint = (text: string) => {
    setHint(text);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(''), 1600);
  };

  // Where the keyboard cursor starts: where it was last, else the selected plot, a linked plot, the viewer's country or
  // the middle of the world
  const startCell = () =>
    cursor ??
    cellOf(selected) ??
    cellOf(focusPlot) ??
    cellOf(home) ?? {x: Math.floor(columns / 2), y: Math.floor(rows / 2)};

  // What a plot's weapon marker stands for, or nothing for a plot without one
  const weaponNote = (plot: TribesPlot) => {
    const marked = weapons.find((weapon) => weapon.plotId === plot.id);
    return WEAPON_KEYS.find((key) => key.kind === marked?.kind)?.note ?? '';
  };

  // Each step builds on the latest view, so wheel steps that arrive before the map has redrawn add up rather than replace
  // each other. The keys and the buttons zoom around the middle of the open part of the frame and, while the keyboard
  // leads, keep its cursor in view, so Enter never opens a plot the map does not show. A wheel or a pinch zooms around
  // the pointer and keeps the world point under it.
  const zoomBy = (factor: number, at?: ScreenPoint) => {
    if (!view) return;
    const open = openPart(frame, inset);
    const point = at ?? {x: open.width / 2, y: open.height / 2};
    moveView((current) => {
      const next = settle(
        zoomAround(current, frame, point.x, point.y, clamp(current.zoom * factor, minZoom, MAX_ZOOM)),
      );
      return keyboard && cursor && !at ? keepInView(next, cursor) : next;
    });
  };

  const {dragging, handlers, lastInput} = useMapGestures<FlatView>({
    frameRef,
    interactive,
    onDown: () => setKeyboard(false),
    onHover: (point) => {
      pointerAt.current = point;
      const cell = point && view ? cellAt(view, frame, point.x, point.y, columns, rows) : null;
      setHovered((current) => (sameCell(current, cell) ? current : cell));
      if (point) {
        setKeyboard(false);
        moveTooltip(point.x, point.y);
      }
    },
    onPan: (from, shift) => moveView(() => settle(panBy(from, shift.x, shift.y))),
    onPinch: (from, middle, ratio, shift) => {
      const zoomed = zoomAround(from, frame, middle.x, middle.y, clamp(from.zoom * ratio, minZoom, MAX_ZOOM));
      moveView(() => settle(panBy(zoomed, shift.x, shift.y)));
    },
    onTap: (point) => {
      const cell = view ? cellAt(view, frame, point.x, point.y, columns, rows) : null;
      const plot = cell ? plotAt(cell) : undefined;
      if (!cell || !plot) return;
      setCursor(cell);
      onSelect?.(plot.id);
    },
    onWheelHint: () => showHint('Hold Ctrl or ⌘ and scroll to zoom'),
    // Ctrl or ⌘ with the wheel, or a trackpad pinch, takes the map back from the keyboard, as a mouse that moves does,
    // and zooms around the pointer. On one of the map's buttons the pointer is off the map, so nothing is outlined
    // under it.
    onWheelZoom: (factor, at, overButton) => {
      pointerAt.current = overButton ? null : at;
      if (overButton) setHovered(null);
      setKeyboard(false);
      zoomBy(factor, at);
    },
    view,
  });

  const handleBlur = () => setKeyboard(false);

  // Only focus on the map itself starts the keyboard cursor: a press is not keyboard focus, and neither is focus on
  // one of the map's buttons
  const handleFocus = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || lastInput.current !== 'key') return;
    showCursor(startCell());
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || isBrowserShortcut(event)) return;
    const step = ARROWS[event.key];
    if (step) {
      event.preventDefault();
      const from = startCell();
      showCursor({x: clamp(from.x + step.x, 0, columns - 1), y: clamp(from.y + step.y, 0, rows - 1)});
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      // The keys act only on a cursor the map shows: after the mouse, or once a resize has left the cursor out of view,
      // the first press shows it where it is
      if (!keyboard || !cursor || !inView(cursor)) {
        showCursor(startCell());
        return;
      }
      const plot = plotAt(cursor);
      if (plot) onSelect?.(plot.id);
    } else if (interactive && (event.key === '+' || event.key === '=')) {
      event.preventDefault();
      zoomBy(ZOOM_STEP);
    } else if (interactive && (event.key === '-' || event.key === '_')) {
      event.preventDefault();
      zoomBy(1 / ZOOM_STEP);
    } else if (interactive && event.key === 'Home') {
      event.preventDefault();
      fit();
    }
  };

  // Country names, or just their flags from further out, each above its capital: clear of the capital's star and of
  // the whole plot, so the capital and whatever outlines it stay in sight. A name stands below its capital instead
  // where the frame's top edge would cut it, or where it would lie over a name shown already or another capital's
  // star, and is left out where neither place is free. A name fades while the plot the player points at or has open
  // lies under it.
  const renderLabels = () => {
    if (!view || !frame.width) return null;
    const named = view.zoom >= DETAIL_ZOOM;
    const pointed = keyboard ? cursor : hovered;
    // Each capital's middle and the square its plot and star take up around it
    const spots = labels.map(({capital, owner}) => {
      const at = toScreen(view, frame, capital.x + 0.5, capital.y + 0.5);
      const reach = Math.max(starReach(view.zoom, owner.id === tribe?.id), 0.5) * view.zoom;
      const star = {bottom: at.y + reach, left: at.x - reach, right: at.x + reach, top: at.y - reach};
      return {at, owner, reach, star};
    });
    const taken: Box[] = [];
    const watched = [dragging ? null : pointed, cellOf(selected)].flatMap((cell) => {
      const corner = cell && toScreen(view, frame, cell.x, cell.y);
      return corner ? [{bottom: corner.y + view.zoom, left: corner.x, right: corner.x + view.zoom, top: corner.y}] : [];
    });
    return spots.map(({at, owner, reach}) => {
      if (at.x < -80 || at.x > frame.width + 80) return null;
      const lift = reach + LABEL_GAP;
      const width = named ? 34 + owner.name.length * 7 : 30;
      const place = [false, true]
        .map((below) => {
          const top = below ? at.y + lift : at.y - lift - LABEL_HEIGHT;
          return {below, box: {bottom: top + LABEL_HEIGHT, left: at.x - width / 2, right: at.x + width / 2, top}};
        })
        .find(
          ({below, box}) =>
            (below || box.top >= LABEL_MARGIN) &&
            !taken.some((other) => overlap(box, other)) &&
            !spots.some((spot) => spot.owner !== owner && overlap(box, spot.star)),
        );
      if (!place || place.box.bottom < -7 || place.box.top > frame.height + 7) return null;
      const {below, box} = place;
      taken.push(box);
      return (
        <M.Label
          $own={owner.id === tribe?.id}
          $tone="country"
          key={owner.id}
          style={{
            opacity: watched.some((plot) => overlap(box, plot)) ? LABEL_FADED : undefined,
            padding: named ? undefined : 3,
            // Held by the edge that faces the capital, so the gap between them is the same however tall the name is
            transform: `translate(${Math.round(at.x)}px, ${Math.round(below ? box.top : box.bottom)}px) translate(-50%, ${below ? 0 : '-100%'})`,
            transition: 'opacity 0.15s ease',
          }}
        >
          <Flag code={owner.country_code} decorative name={owner.name} size={18} />
          {named && owner.name}
        </M.Label>
      );
    });
  };

  // The selected plot, the plot under the mouse and the keyboard cursor, each a light outline on a dark one. Both dark
  // lines go under both light ones, so the selection's light line still shows where the cursor or the mouse outline
  // meets it, as on the selected plot itself.
  const renderPointers = () => {
    const pointed = keyboard ? cursor : hovered;
    const target = dragging ? null : pointed;
    return (
      <g fill="none" pointerEvents="none">
        {selected && (
          <rect
            height={1}
            stroke={INK}
            strokeOpacity={EDGE_OPACITY}
            strokeWidth={5}
            vectorEffect="non-scaling-stroke"
            width={1}
            x={selected.x}
            y={selected.y}
          />
        )}
        {target && (
          <rect
            height={1}
            stroke={INK}
            strokeOpacity={EDGE_OPACITY}
            strokeWidth={keyboard ? 4.6 : 3.6}
            vectorEffect="non-scaling-stroke"
            width={1}
            x={target.x}
            y={target.y}
          />
        )}
        {selected && (
          <rect
            height={1}
            stroke="#ffffff"
            strokeWidth={2.4}
            vectorEffect="non-scaling-stroke"
            width={1}
            x={selected.x}
            y={selected.y}
          />
        )}
        {target && (
          <rect
            fill="#ffffff"
            fillOpacity={keyboard ? 0 : 0.16}
            height={1}
            stroke={keyboard ? palette.goldBright : '#ffffff'}
            strokeDasharray={keyboard ? '4 3' : undefined}
            strokeWidth={keyboard ? 2.2 : 1.4}
            vectorEffect="non-scaling-stroke"
            width={1}
            x={target.x}
            y={target.y}
          />
        )}
      </g>
    );
  };

  // What stands on the plots. While a resource is being looked for, the markers make way for it.
  const renderSites = (zoom: number) => {
    if (onlyGroup) return <Sites capitals={capitals} only={onlyGroup} plots={standing} zoom={zoom} />;
    if (filter || zoom < DETAIL_ZOOM) return null;
    if (sites && zoom >= SITES_ZOOM) return <Sites capitals={capitals} plots={standing} zoom={zoom} />;
    return <Houses capitals={capitals} plots={plots} />;
  };

  const renderTooltip = () => {
    const target = keyboard ? cursor : hovered;
    const plot = target ? plotAt(target) : undefined;
    if (!target || !plot || dragging) return null;
    const owner = plot.tribe_id === null ? undefined : owners.get(plot.tribe_id);
    const claimant = plot.claim ? owners.get(plot.claim.tribe_id) : undefined;
    const built = Array.from(new Set(plot.buildings ?? []));
    const own = !!tribe && plot.tribe_id === tribe.id;
    const weaponry = weaponNote(plot);
    const building = works.get(plot.id) ?? NONE;
    let title = plot.terrain === 'sea' ? 'Open sea' : 'Unclaimed land';
    if (owner) title = owner.name;
    return (
      <M.Tooltip aria-hidden ref={tooltipRef}>
        <strong>{title}</strong>
        {own ? `${placeName(state, plot)} · plot ${plotSpot(plot)}` : plotName(plot)}
        {capitalIds.has(plot.id) && !own && <div>Capital</div>}
        {claimant && <div>Being claimed by {claimant.name}</div>}
        {built.length > 0 && (
          <div>
            {built
              .slice(0, 3)
              .map((item) => itemLabel(item))
              .join(', ')}
            {built.length > 3 ? ` and ${built.length - 3} more` : ''}
          </div>
        )}
        {weaponry && <div>{weaponry.charAt(0).toUpperCase() + weaponry.slice(1)}</div>}
        {building.slice(0, 2).map((job: TribesJob) => (
          <W.TipWork key={job.id}>
            <WorkSample />
            {jobTitle(state, job)}, {memberName(state, job.user_id)}
            <br />
            <WorkTime job={job} />
          </W.TipWork>
        ))}
        {building.length > 2 && <div>and {plural(building.length - 2, 'more site')}</div>}
        {sites && renderTipResources(plot)}
      </M.Tooltip>
    );
  };

  // What lies in a plot's ground: how much of the resource being looked for, or else the names of what it holds
  const renderTipResources = (plot: TribesPlot) => {
    const held = Object.entries(plot.resources ?? {})
      .filter(([, tiles]) => tiles > 0)
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([item]) => itemLabel(item).toLowerCase());
    const note = filterNote(plot);
    if (filter?.kind === 'resource') return <div>{note.charAt(0).toUpperCase() + note.slice(1)}</div>;
    if (!held.length) return null;
    return (
      <div>
        Holds {held.slice(0, RESOURCES_NAMED).join(', ')}
        {held.length > RESOURCES_NAMED ? ` and ${held.length - RESOURCES_NAMED} more` : ''}
      </div>
    );
  };

  // Fit the view for a new world or a linked plot, and again when the frame resizes or the viewer's country moves,
  // until the player moves it. Phones get the world's full height, centred on the viewer's country, rather than a thin
  // strip. Once the player asks for the whole world, it stays in view. A page that shows the map again gets it back the
  // way the player left it, unless a link leads to a plot that view would not show.
  useEffect(() => {
    if (!frame.width || !frame.height) return;
    const key = `${focusX ?? ''}:${focusY ?? ''}|${columns}:${rows}`;
    if (fittedKey.current !== key) {
      const left = fittedKey.current ? null : memory?.current;
      fittedKey.current = key;
      framing.current = 'auto';
      if (left && (focusX === undefined || focusY === undefined || inView({x: focusX, y: focusY}, left.view))) {
        framing.current = left.framing;
        if (left.framing === 'moved') {
          setView(settle(left.view));
          return;
        }
      }
    }
    if (framing.current === 'moved') {
      setView((current) => (current ? settle(current) : current));
      return;
    }
    const fitted = fitView(frame, columns, rows, 0, inset);
    if (framing.current === 'world') {
      setView(settle(fitted));
      return;
    }
    const tall = openPart(frame, inset).height / rows;
    let next = fitted;
    if (focusX !== undefined && focusY !== undefined) {
      next = {x: focusX + 0.5, y: focusY + 0.5, zoom: Math.max(fitted.zoom, FOCUS_ZOOM)};
    } else if (interactive && fitted.zoom < tall * 0.75) {
      next = {x: homeX === undefined ? columns / 2 : homeX + 0.5, y: rows / 2, zoom: tall};
    }
    setView(settle(next));
    // `inView` only reads the frame and its inset, which are listed
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [columns, focusX, focusY, frame, homeX, inset, interactive, memory, rows, settle]);

  useEffect(() => {
    if (memory && view) memory.current = {framing: framing.current, view};
  }, [memory, view]);

  // A plot that was opened from somewhere other than the map, such as a list of what is being built, comes into view.
  // The map moves no further than that, and not at all for a plot it shows already.
  useEffect(() => {
    if (followed.current === selectedId) return;
    followed.current = selectedId;
    const cell = cellOf(selected);
    if (interactive && cell && !inView(cell)) moveView((current) => keepInView(current, cell));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedId]);

  // Follow the selection with the keyboard cursor, compared by value so a new snapshot does not move it back
  useEffect(() => {
    if (selectedX !== undefined && selectedY !== undefined) setCursor({x: selectedX, y: selectedY});
  }, [selectedX, selectedY]);

  // A view that moves under a resting mouse, as with the keys, slides another plot under it: outline that one, which is
  // the plot a click would open
  useEffect(() => {
    const point = pointerAt.current;
    if (!point || !view) return;
    const cell = cellAt(view, frame, point.x, point.y, columns, rows);
    setHovered((current) => (sameCell(current, cell) ? current : cell));
  }, [columns, frame, rows, view]);

  useEffect(() => () => window.clearTimeout(hintTimer.current), []);

  // Keep the tooltip beside the mouse or the keyboard cursor and inside the frame, including one that just appeared
  useLayoutEffect(() => {
    if (keyboard && cursor && view) {
      const top = toScreen(view, frame, cursor.x + 0.5, cursor.y);
      moveTooltip(top.x, top.y, top.y + view.zoom);
    } else if (!keyboard && pointerAt.current) {
      moveTooltip(pointerAt.current.x, pointerAt.current.y);
    }
  });

  return (
    <div>
      <W.Frame
        $compact={compact}
        $cursor={dragging ? 'grabbing' : 'pointer'}
        $height="auto"
        $interactive={interactive}
        $ratio={columns / rows}
        $touchAction={touchAction}
        aria-describedby={helpId}
        aria-label="World map"
        aria-roledescription="map"
        onBlur={handleBlur}
        onFocus={handleFocus}
        onKeyDown={handleKeyDown}
        ref={frameRef}
        role="application"
        tabIndex={0}
        {...handlers}
      >
        <W.Board aria-hidden>
          <Patterns ids={patterns} />
          {view && (
            <g transform={transform}>
              <Land
                columns={columns}
                ground={ground}
                owners={owners}
                plots={plots}
                ripples={view.zoom >= DETAIL_ZOOM ? patterns.ripples : undefined}
                rows={rows}
                viewerId={tribe?.id}
              />
              {lit && (
                <Spotlight
                  cells={lit}
                  columns={columns}
                  rows={rows}
                  shades={filter?.kind === 'resource' ? supplyColors(filter.item) : undefined}
                />
              )}
              {view.zoom >= GRID_ZOOM && <Grid columns={columns} rows={rows} />}
              <Borders columns={columns} owners={owners} plots={plots} rows={rows} viewerId={tribe?.id} />
              <Marks columns={columns} ids={patterns} marks={marks} rows={rows} />
              {renderSites(view.zoom)}
              {workPlots.length > 0 && view.zoom >= DETAIL_ZOOM && <Works plots={workPlots} zoom={view.zoom} />}
              <Weapons weapons={pins} />
              {flights.map((attack) => {
                const targetPlot = plots.find((entry) => entry.id === attack.target_plot_id);
                return (
                  targetPlot && (
                    <g key={attack.id}>
                      <rect
                        fill="none"
                        height={0.9}
                        stroke="#b7442e"
                        strokeWidth={0.13}
                        width={0.9}
                        x={targetPlot.x + 0.05}
                        y={targetPlot.y + 0.05}
                      />
                      <path
                        d={`M${targetPlot.x + 0.5} ${targetPlot.y + 0.2}v0.35m0 0.1v0.06`}
                        stroke="#b7442e"
                        strokeWidth={0.12}
                      />
                      <title>{`Incoming attack #${attack.id} on ${itemLabel(attack.target_item)}, lands ${date(attack.lands_at)}`}</title>
                    </g>
                  )
                );
              })}
              {renderPointers()}
              <Capitals capitals={stars} crowded={crowded} zoom={view.zoom} />
            </g>
          )}
        </W.Board>
        <M.Labels aria-hidden>{renderLabels()}</M.Labels>
        {renderTooltip()}
        {interactive && (
          <M.Controls onPointerDown={(event) => event.stopPropagation()} ref={controlsRef}>
            <M.ControlButton
              aria-label="Zoom in"
              disabled={!view || view.zoom >= MAX_ZOOM - 1e-6}
              onClick={() => zoomBy(ZOOM_STEP)}
              title="Zoom in (+)"
              type="button"
            >
              <Plus size={18} />
            </M.ControlButton>
            <M.ControlButton
              aria-label="Zoom out"
              disabled={!view || view.zoom <= minZoom + 1e-6}
              onClick={() => zoomBy(1 / ZOOM_STEP)}
              title="Zoom out (−)"
              type="button"
            >
              <Minus size={18} />
            </M.ControlButton>
            <M.ControlButton aria-label="Show the whole world" onClick={fit} title="Whole world (Home)" type="button">
              <Maximize size={16} />
            </M.ControlButton>
          </M.Controls>
        )}
        {hint && <M.Hint role="status">{hint}</M.Hint>}
        <M.Live id={helpId}>
          {compact
            ? 'Use the arrow keys to move between plots and Enter to open one on the world map.'
            : 'Use the arrow keys to move between plots and Enter to open one. Plus and minus zoom and Home shows the whole world. Drag to pan; pinch or hold Ctrl and scroll to zoom.'}
        </M.Live>
        <M.Live aria-live="polite">{keyboard ? announcement : ''}</M.Live>
      </W.Frame>
      {!compact && (
        <M.Legend aria-label="Map key">
          {tribe && (
            <M.Key>
              <M.Swatch $border={palette.goldBright} $fill={tint(tribe.color, OWN_SWATCH_OPACITY)} />
              Your country
            </M.Key>
          )}
          {capitals.length > 0 && (
            <M.Key>
              <CapitalSample own={!!tribe} />
              Capital
            </M.Key>
          )}
          {available && tribe && (
            <M.Key>
              <M.Swatch $border={palette.goldBright} $dashed $fill="rgba(246, 200, 101, 0.2)" />
              Can be claimed
            </M.Key>
          )}
          <M.Key>
            <M.Swatch $pattern="reserved" />
            Settlement in progress
          </M.Key>
          {sites && tribe && (
            <M.Key>
              <WorkSample />
              Under construction
            </M.Key>
          )}
          {ranges.length > 0 && (
            <M.Key>
              <M.Swatch $border="#fff3c9" $dashed $fill="rgba(255, 243, 201, 0.35)" />
              Weapon range
            </M.Key>
          )}
          {targets.length > 0 && ranges.length > 0 && (
            <M.Key>
              <M.Swatch $pattern="target" />
              Target in range
            </M.Key>
          )}
          {flights.length > 0 && <span>Red target: attack in flight</span>}
          {WEAPON_KEYS.filter(({kind}) => weapons.some((weapon) => weapon.kind === kind)).map(({kind, text}) => (
            <M.Key key={kind}>
              <WeaponSample kind={kind} />
              {text}
            </M.Key>
          ))}
        </M.Legend>
      )}
      {countries && (
        <S.Actions style={{marginTop: 12}}>
          {tribes.map((country) => (
            <S.Badge key={country.id}>
              <span aria-hidden style={{background: country.color, borderRadius: 3, height: 10, width: 10}} />
              <Flag code={country.country_code} decorative name={country.name} size={18} />
              {country.name}
            </S.Badge>
          ))}
        </S.Actions>
      )}
      {flights.length > 0 && (
        <S.Card aria-label="Attacks on the map">
          {flights.map((attack) => (
            <S.Row key={attack.id}>
              <span>
                {tribeName(state, attack.attacker_id)} → {tribeName(state, attack.target_tribe_id)} ·{' '}
                {itemLabel(attack.target_item)} · <LandingTime at={attack.lands_at} /> until landing
              </span>
              {onSelect && (
                <S.Button $secondary $size="small" onClick={() => onSelect(attack.target_plot_id)} type="button">
                  Open target plot
                </S.Button>
              )}
            </S.Row>
          ))}
        </S.Card>
      )}
    </div>
  );
};

const Board = memo(MapContent);
const WorldMap = ({now, ...props}: Parameters<typeof MapContent>[0] & {now?: number}) => (
  <MapTime.Provider value={now ?? Date.parse(props.state.server_time)}>
    <Board {...props} />
  </MapTime.Provider>
);

export default WorldMap;
