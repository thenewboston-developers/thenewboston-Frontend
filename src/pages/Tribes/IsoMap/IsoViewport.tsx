// The frame the 3D plot map lives in: it loads the renderer when the browser can draw it, keeps the camera, and turns
// pointer, touch, wheel and keyboard input into hovering, picking, panning, zooming and turning the view.
//
// Picking never asks the renderer. It uses the same projection math the camera uses, so a click lands on the cell
// drawn under it even before the 3D scene has loaded, and the keyboard reaches every cell without one.

import {
  FocusEvent as ReactFocusEvent,
  KeyboardEvent as ReactKeyboardEvent,
  MouseEvent as ReactMouseEvent,
  ReactNode,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {Maximize, Minus, Plus, RotateCcw, RotateCw} from 'lucide-react';

import {Cell, clamp, FrameSize, nudge, openPart, ScreenPoint} from '../mapGeometry';
import {useControlsInset, useFrameSize, useMapGestures, ZOOM_STEP} from '../useMapGestures';

import type {IsoEngine} from './engine/IsoEngine';
import type {PlotScene} from './scenes/plot';
import {PlotMarks, PlotSceneData, Rect} from './scenes/types';
import {SIDE_LETTERS, sideLabels} from './compass';
import CompassRose from './CompassRose';
import {PickGrid, pickTarget} from './picking';
import {
  arrowStep,
  Bounds,
  clampView,
  fitBounds,
  GroundPoint,
  IsoView,
  panBy,
  PlotViews,
  project,
  Rotation,
  screenBox,
  unproject,
  zoomAt,
} from './projection';
import * as S from './Styles';
import {prefersReducedMotion, webglAvailable} from './support';

type Runtime = typeof import('./runtime');
// 'failed' is 3D code that did not arrive, which another try may fetch; 'unsupported' is a browser that cannot draw
type Status = 'failed' | 'loading' | 'lost' | 'ready' | 'unsupported';

// The least a pin's handle measures each way, so a fingertip can take hold of a footprint drawn small
const HANDLE_SIZE = 64;
// A label's width, estimated to leave out labels that would overlap
const LABEL_WIDTH = 90;

export interface MapLabel {
  content: ReactNode;
  h: number;
  id: string;
  x: number;
  y: number;
}

export interface MapPick {
  cell: Cell;
  // What chose it: the keyboard, or the kind of pointer
  input: 'key' | 'mouse' | 'pen' | 'touch';
  // The exact ground point under the pointer, or the middle of the cell for the keyboard
  point: {h: number; x: number; y: number};
  // An object picked directly, for taps on tall objects
  objectId: number | null;
  // Shift, Ctrl or ⌘ was held, which asks for more of the same
  shift: boolean;
  source: 'keyboard' | 'pointer';
}

// Something pinned to the ground that a finger can drag, such as a building being placed, with buttons beside it
export interface MapPin {
  content: ReactNode;
  // How tall the pinned thing stands, so the buttons clear it
  height: number;
  label: string;
  rect: Rect;
}

// The ground a drag has drawn over: where it began, always on the plot, and where the pointer is, which may lie past
// the plot's edge
export interface MapDrawing {
  from: GroundPoint;
  to: GroundPoint;
}

export interface IsoViewportProps {
  // A box at the frame's top left that something floats over; the pin's buttons stay clear of it
  avoid?: FrameSize | null;
  bounds: Bounds;
  // More buttons for the map, below its own
  buttons?: ReactNode;
  // Shows a compass and marks the map's four sides with its letters, where rows count south and columns count east
  compass?: boolean;
  // Moves the keyboard cursor here, such as to the selection
  cursor?: Cell | null;
  data: PlotSceneData;
  describe: (cell: Cell) => string;
  // Every drag that begins on the plot draws, a finger's too. Otherwise only one that begins with Shift, Ctrl or ⌘
  // held does, and the rest move the view. Two fingers always move it.
  drawing?: boolean;
  grid: PickGrid;
  height: string;
  // Read out by screen readers, together with the label
  help: string;
  label: string;
  // Notes pinned to points on the map; earlier ones win where two would overlap
  labels?: MapLabel[];
  marks: PlotMarks;
  maxZoom: number;
  // Taps on a tall object choose the object rather than the ground behind it
  objectPicking?: boolean;
  onCancel?: () => void;
  // A finger is dragging the pin: the ground under the finger, which may lie past the plot's edge, and null once it
  // lets go
  onCarry?: (pick: MapPick | null) => void;
  // A drag is drawing over the ground. `done` says the pointer was let go there; null says the drawing was given up.
  onDraw?: (drawing: MapDrawing | null, done: boolean) => void;
  // What a resting mouse or pen is over, or the keyboard cursor while the keyboard leads; null when neither is
  onHover?: (pick: MapPick | null) => void;
  onPick?: (pick: MapPick) => void;
  // The height on phones, where the map is only as wide as the screen
  phoneHeight?: string;
  pin?: MapPin | null;
  // How far along each site under construction is, by entity id
  progress?: Record<number, number>;
  // Shown next to the pointer or the keyboard cursor
  tooltip?: (cell: Cell) => ReactNode;
  // A new key starts the map afresh and fits the view again, such as opening another plot
  viewKey: string;
  // Where the page keeps how each map was last looked at. A map it knows opens the way the player left it.
  views?: PlotViews;
}

// Keys the browser keeps for itself: ⌘ or Ctrl with + or - zooms the page, ⌘ with [, ] or an arrow goes back or
// forward, Alt with an arrow does too, and Alt with Home goes home. Ctrl with Alt is AltGr on Windows, and AltGr or
// Option is how some layouts type [, ], + and -, so those still reach the map. Shift types + itself.
const browserShortcut = (event: ReactKeyboardEvent, arrow: boolean) =>
  event.metaKey ||
  (event.ctrlKey && !event.getModifierState?.('AltGraph')) ||
  (event.altKey && (arrow || event.key === 'Home'));

const centre = (cell: Cell) => ({h: 0, x: cell.x + 0.5, y: cell.y + 0.5});

const keyboardPick = (cell: Cell, shift = false): MapPick => ({
  cell,
  input: 'key',
  objectId: null,
  point: centre(cell),
  shift,
  source: 'keyboard',
});

const pointerInput = (pointerType: string): MapPick['input'] =>
  pointerType === 'touch' || pointerType === 'pen' ? pointerType : 'mouse';

const IsoViewport = (props: IsoViewportProps) => {
  const {
    avoid = null,
    bounds,
    buttons,
    compass = false,
    cursor: cursorHint,
    data,
    describe,
    drawing = false,
    grid,
    height,
    help,
    label,
    labels = [],
    marks,
    maxZoom,
    objectPicking = false,
    onCancel,
    onCarry,
    onDraw,
    onHover,
    onPick,
    phoneHeight,
    pin = null,
    progress,
    tooltip,
    viewKey,
    views,
  } = props;
  const [announcement, setAnnouncement] = useState('');
  const [cursor, setCursor] = useState<Cell | null>(null);
  const [generation, setGeneration] = useState(0);
  const [hint, setHint] = useState('');
  const [hovered, setHovered] = useState<Cell | null>(null);
  const [keyboard, setKeyboard] = useState(false);
  const [runtime, setRuntime] = useState<Runtime | null>(null);
  const [sceneVersion, setSceneVersion] = useState(0);
  const [status, setStatus] = useState<Status>(() => (webglAvailable() ? 'loading' : 'unsupported'));
  const [view, setView] = useState<IsoView | null>(null);
  const boundsKey = `${bounds.minX}:${bounds.minY}:${bounds.maxX}:${bounds.maxY}:${bounds.minH}:${bounds.maxH}`;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const controlsRef = useRef<HTMLDivElement>(null);
  // Where the keyboard cursor appears: where it last was, on the selection, or in the middle
  const cursorStart = cursor ?? cursorHint ?? {x: Math.floor(grid.columns / 2), y: Math.floor(grid.rows / 2)};
  const engineRef = useRef<IsoEngine | null>(null);
  const fittedKey = useRef('');
  const frameRef = useRef<HTMLDivElement>(null);
  const helpId = useId();
  const hintTimer = useRef<number>(0);
  // Compared by value: callers build a new cell on every render
  const hintX = cursorHint?.x;
  const hintY = cursorHint?.y;
  const listening = !!onHover;
  // The map on show, so the next one (such as another plot) starts afresh
  const mapKey = useRef(viewKey);
  const viewport = useFrameSize(frameRef);
  const inset = useControlsInset(controlsRef, viewport);
  // The furthest out the player can zoom: a little past the fit to the part of the frame the buttons leave open, so a
  // fitted view is never clamped
  const minZoomFor = useCallback(
    (size: FrameSize, rotation: Rotation) => fitBounds(size, bounds, 16, rotation, inset).zoom * 0.8,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [boundsKey, inset],
  );
  // The screen box the pinned thing is drawn in
  const pinBox = useMemo(() => {
    if (!pin || !view || !viewport.width) return null;
    const {d, w, x, y} = pin.rect;
    return screenBox(view, viewport, {maxH: pin.height, maxX: x + w, maxY: y + d, minH: 0, minX: x, minY: y});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin?.height, pin?.rect.d, pin?.rect.w, pin?.rect.x, pin?.rect.y, view, viewport]);
  // Where a finger takes hold of the pin: the box it is drawn in, widened where that is small
  const handleBox = useMemo(() => {
    if (!pinBox) return null;
    const tall = Math.max(HANDLE_SIZE, pinBox.bottom - pinBox.top);
    const wide = Math.max(HANDLE_SIZE, pinBox.right - pinBox.left);
    return {
      height: Math.round(tall),
      left: Math.round((pinBox.left + pinBox.right - wide) / 2),
      top: Math.round((pinBox.top + pinBox.bottom - tall) / 2),
      width: Math.round(wide),
    };
  }, [pinBox]);
  const pinRef = useRef<HTMLDivElement>(null);
  // Where a mouse or pen rests over the map, for placing the tooltip beside it; null once it has left the map
  const pointerAt = useRef<ScreenPoint | null>(null);
  // The kind of pointer that last pressed on the map
  const pressedWith = useRef('mouse');
  // The view is moving without the pointer moving, so what lies under a resting pointer must be picked again
  const repick = useRef(false);
  const sceneRef = useRef<PlotScene | null>(null);
  // Canvases whose drawing context a disposed engine has released
  const spent = useRef(new WeakSet<HTMLCanvasElement>());
  const tooltipRef = useRef<HTMLDivElement>(null);
  // The view has not been moved by the player, so a resize may fit it again
  const untouched = useRef(true);

  const pick = useCallback(
    (x: number, y: number, pointerType: string): MapPick | null => {
      if (!view) return null;
      const scene = sceneRef.current;
      const boxes = objectPicking && pointerType === 'touch' && scene ? scene.pickBoxes() : [];
      const target = pickTarget(view, viewport, x, y, grid, boxes);
      return target ? {...target, input: pointerInput(pointerType), shift: false, source: 'pointer'} : null;
    },
    [grid, objectPicking, view, viewport],
  );

  const settle = useCallback(
    (next: IsoView, size: FrameSize = viewport) => clampView(next, bounds, minZoomFor(size, next.rotation), maxZoom),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [boundsKey, maxZoom, minZoomFor, viewport],
  );

  // Vertical swipes scroll the page while the map shows everything from top to bottom, as it does at the fitted zoom,
  // and pan the map once part of it lies above the frame or below it, which includes under a row of buttons. And
  // while its drags draw, every finger on it is the map's.
  const touchAction = useMemo(() => {
    if (!view || !viewport.height || drawing) return 'none';
    const box = screenBox(view, viewport, bounds);
    return box.top >= -1 && box.bottom <= openPart(viewport, inset).height + 1 ? 'pan-y' : 'none';
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundsKey, drawing, inset, view, viewport]);

  const zoomLimits = useMemo(() => {
    if (!view || !viewport.width) return {canIn: false, canOut: false};
    return {canIn: view.zoom < maxZoom - 1e-6, canOut: view.zoom > minZoomFor(viewport, view.rotation) + 1e-6};
  }, [maxZoom, minZoomFor, view, viewport]);

  const fit = () => {
    if (!viewport.width || !view) return;
    untouched.current = true;
    repick.current = true;
    setView((current) => current && settle(fitBounds(viewport, bounds, 28, current.rotation, inset)));
  };

  // Pans a view just enough to keep the keyboard cursor clear of the edges of the part of the frame the map's buttons
  // leave open, so Enter never chooses a cell the screen does not show. The margin at each edge is no more than the
  // plot reaches past the cursor on that side, plus how much the plot outgrows the open part along that axis. So a
  // fitted view stays fitted and a resize fits it again, the margin grows from nothing as the plot starts to outgrow the
  // frame, and a pan, which changes neither amount, never takes itself back.
  const keepInView = (next: IsoView, cell: Cell) => {
    const h = grid.heightAt(cell.x, cell.y) ?? 0;
    const open = openPart(viewport, inset);
    const margin = Math.min(80, open.width / 4, open.height / 4);
    const middle = {x: cell.x + 0.5, y: cell.y + 0.5};
    // Where the cursor is drawn, and how far it must move to clear the edges
    const shortfall = (shown: IsoView) => {
      const at = project(shown, viewport, middle.x, middle.y, h);
      const box = screenBox(shown, viewport, bounds);
      const extraX = Math.max(0, box.right - box.left - open.width);
      const extraY = Math.max(0, box.bottom - box.top - open.height);
      const room = (beyond: number, extra: number) => Math.min(margin, beyond + extra);
      return {
        at,
        x: nudge(at.x, room(at.x - box.left, extraX), open.width - room(box.right - at.x, extraX)),
        y: nudge(at.y, room(at.y - box.top, extraY), open.height - room(box.bottom - at.y, extraY)),
      };
    };
    const first = shortfall(next);
    if (!first.x && !first.y) return next;
    untouched.current = false;
    const panned = settle(panBy(next, first.x, first.y));
    const rest = shortfall(panned);
    if (!rest.x && !rest.y) return panned;
    // The plot's edge held back part of the pan. A move of the view's middle straight toward the cursor stays over the
    // plot and carries the cursor straight toward the middle of the frame, so the view goes along that line as far as
    // the cursor still needs.
    const goal = project({...panned, centerX: middle.x, centerY: middle.y}, viewport, middle.x, middle.y, h);
    const share = (need: number, room: number) => (need * room > 0 ? Math.min(1, need / room) : 0);
    const along = Math.max(share(rest.x, goal.x - rest.at.x), share(rest.y, goal.y - rest.at.y));
    return {
      ...panned,
      centerX: panned.centerX + along * (middle.x - panned.centerX),
      centerY: panned.centerY + along * (middle.y - panned.centerY),
    };
  };

  // Beside the point and inside the frame, above the row of buttons phones get along its bottom: below the point, or
  // above it where there is no room below
  const moveTooltip = (x: number, y: number) => {
    const element = tooltipRef.current;
    if (!element) return;
    const controls = controlsRef.current;
    const floor = (controls && controls.offsetTop > viewport.height / 2 ? controls.offsetTop : viewport.height) - 8;
    const tall = element.offsetHeight;
    const below = y + 18 + tall <= floor;
    const left = clamp(x + 16, 8, Math.max(8, viewport.width - element.offsetWidth - 8));
    const top = clamp(below ? y + 18 : y - tall - 14, 8, Math.max(8, floor - tall));
    element.style.transform = `translate(${left}px, ${top}px)`;
  };

  // The pin's buttons sit above what is pinned, or below it where there is no room above, inside the part of the frame
  // the map's buttons leave open and clear of whatever floats over the frame's top left
  const movePin = () => {
    const element = pinRef.current;
    if (!element || !pinBox) return;
    const open = openPart(viewport, inset);
    const tall = element.offsetHeight;
    const wide = element.offsetWidth;
    const left = clamp((pinBox.left + pinBox.right) / 2 - wide / 2, 8, Math.max(8, open.width - wide - 8));
    const ceiling = avoid && left < avoid.width + 8 ? avoid.height + 8 : 8;
    const floor = Math.max(ceiling, open.height - tall - 8);
    const above = pinBox.top - tall - 10;
    const below = pinBox.bottom + 10;
    let top = above;
    if (above < ceiling) top = below <= floor ? below : ceiling;
    element.style.transform = `translate(${Math.round(left)}px, ${Math.round(clamp(top, ceiling, floor))}px)`;
  };

  // Turns the view about its middle. A fitted view is fitted again, so the whole plot still shows in the middle of the
  // part of the frame the buttons leave open.
  const rotate = (turn: 1 | -1) => {
    if (!view) return;
    repick.current = true;
    setView((current) => {
      if (!current) return current;
      const rotation = ((((current.rotation + turn) % 4) + 4) % 4) as Rotation;
      const next = settle(
        untouched.current ? fitBounds(viewport, bounds, 28, rotation, inset) : {...current, rotation},
      );
      return keyboard && cursor ? keepInView(next, cursor) : next;
    });
  };

  // Hands the map to the keyboard: the cursor appears inside the frame, and the screen reader hears what is under it
  const showCursor = () => {
    setKeyboard(true);
    setCursor(cursorStart);
    setAnnouncement(describe(cursorStart));
    setView((current) => current && keepInView(current, cursorStart));
  };

  const showHint = (text: string) => {
    setHint(text);
    window.clearTimeout(hintTimer.current);
    hintTimer.current = window.setTimeout(() => setHint(''), 1600);
  };

  const updateHover = (next: MapPick | null) => {
    const same = next && hovered && next.cell.x === hovered.x && next.cell.y === hovered.y;
    if (!same) setHovered(next ? next.cell : null);
    onHover?.(next);
  };

  // Each step builds on the latest view, even one not drawn yet, so a burst of wheel events loses no step. Zooming
  // toward a pointer keeps the ground under it unless the plot's edge stops the view, so what lies under a resting
  // mouse is picked again after every zoom. The keys and the buttons zoom around the middle of the open part of the
  // frame and, while the keyboard leads, keep its cursor in view. A zoom the limits stop leaves the view as it was.
  const zoomBy = (factor: number, at?: ScreenPoint) => {
    if (!view) return;
    repick.current = true;
    const open = openPart(viewport, inset);
    const point = at ?? {x: open.width / 2, y: open.height / 2};
    setView((current) => {
      if (!current) return current;
      const zoom = Math.min(maxZoom, Math.max(minZoomFor(viewport, current.rotation), current.zoom * factor));
      if (zoom === current.zoom) return current;
      untouched.current = false;
      const next = settle(zoomAt(current, viewport, point.x, point.y, zoom));
      return keyboard && cursor && !at ? keepInView(next, cursor) : next;
    });
  };

  const {dragging, handlers, lastInput} = useMapGestures<IsoView>({
    // Only a drag that begins on the plot draws, so one that begins beside it still moves the view
    drawsAt: (point, adding) => {
      if (!onDraw || !view || !(drawing || adding)) return false;
      const ground = unproject(view, viewport, point.x, point.y);
      return ground.x >= 0 && ground.y >= 0 && ground.x < grid.columns && ground.y < grid.rows;
    },
    frameRef,
    interactive: true,
    // The ground under the finger, on the plot or past its edge: what is carried stops at the edge by itself
    onCarry:
      pin && onCarry
        ? (point) => {
            if (!point) onCarry(null);
            else if (view) {
              const ground = unproject(view, viewport, point.x, point.y);
              const cell = {
                x: clamp(Math.floor(ground.x), 0, grid.columns - 1),
                y: clamp(Math.floor(ground.y), 0, grid.rows - 1),
              };
              onCarry({
                cell,
                input: 'touch',
                objectId: null,
                point: {h: 0, ...ground},
                shift: false,
                source: 'pointer',
              });
            }
          }
        : undefined,
    // A press hands the map back to the pointer. A touch never hovers, so the keyboard cursor's hover is dropped rather
    // than left behind; a mouse or pen reports what it is over straight after.
    onDown: () => {
      if (!keyboard) return;
      setKeyboard(false);
      onHover?.(null);
    },
    onDraw: (from, to, done) => {
      if (!view) return;
      onDraw?.(
        to && {from: unproject(view, viewport, from.x, from.y), to: unproject(view, viewport, to.x, to.y)},
        done,
      );
    },
    onHover: (point, pointerType) => {
      if (!point) {
        pointerAt.current = null;
        setHovered(null);
        // While the keyboard leads, the hover the caller hears is the keyboard cursor's
        if (!keyboard && hovered) onHover?.(null);
        return;
      }
      setKeyboard(false);
      pointerAt.current = point;
      updateHover(pick(point.x, point.y, pointerType));
      moveTooltip(point.x, point.y);
    },
    onPan: (from, shift) => {
      untouched.current = false;
      setView(settle(panBy(from, shift.x, shift.y)));
    },
    onPinch: (from, middle, ratio, shift) => {
      const zoom = Math.min(maxZoom, Math.max(minZoomFor(viewport, from.rotation), from.zoom * ratio));
      untouched.current = false;
      setView(settle(panBy(zoomAt(from, viewport, middle.x, middle.y, zoom), shift.x, shift.y)));
    },
    onTap: (point, pointerType, shift) => {
      const hit = pick(point.x, point.y, pointerType);
      if (!hit) return;
      setCursor(hit.cell);
      onPick?.({...hit, shift});
    },
    onWheelHint: () => showHint('Hold Ctrl or ⌘ and scroll to zoom'),
    // Ctrl or ⌘ with the wheel, or a trackpad pinch, takes the map back from the keyboard, as a mouse that moves does,
    // and zooms around the pointer. What the pointer is over is what the caller hears from then on: nothing while it
    // is on one of the map's buttons, which a click there would press.
    onWheelZoom: (factor, at, overButton) => {
      pointerAt.current = overButton ? null : at;
      if (keyboard) {
        setKeyboard(false);
        updateHover(overButton ? null : pick(at.x, at.y, 'mouse'));
      } else if (overButton && hovered) {
        updateHover(null);
      }
      zoomBy(factor, at);
    },
    view,
  });

  // Leaving the map hands the hover back to a resting mouse, or clears it so a footprint goes back to the chosen spot
  const handleBlur = () => {
    if (!keyboard) return;
    setKeyboard(false);
    const at = pointerAt.current;
    updateHover(at ? pick(at.x, at.y, 'mouse') : null);
  };

  // While something is being placed, the right mouse button puts it down again, as in most building games. A long press
  // on a touch screen, which asks for the same menu, does not.
  const handleContextMenu = (event: ReactMouseEvent<HTMLDivElement>) => {
    if (marks.mode !== 'place' || !onCancel || pressedWith.current !== 'mouse') return;
    event.preventDefault();
    onCancel();
  };

  // Only focus on the map itself starts the keyboard cursor: a press is not keyboard focus, and neither is focus on
  // one of the map's buttons
  const handleFocus = (event: ReactFocusEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || lastInput.current !== 'key') return;
    showCursor();
  };

  const handleKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget) return;
    const step = arrowStep(event.key, view?.rotation ?? 0);
    if (browserShortcut(event, !!step)) return;
    if (step) {
      event.preventDefault();
      const next = {
        x: Math.min(grid.columns - 1, Math.max(0, cursorStart.x + step.x)),
        y: Math.min(grid.rows - 1, Math.max(0, cursorStart.y + step.y)),
      };
      setKeyboard(true);
      setCursor(next);
      setAnnouncement(describe(next));
      setView((current) => current && keepInView(current, next));
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      // Enter first brings out the keyboard cursor, so it never chooses a tile the screen does not show
      if (keyboard && cursor) onPick?.(keyboardPick(cursor, event.shiftKey));
      else showCursor();
    } else if (event.key === 'Escape') {
      onCancel?.();
    } else if (event.key === '+' || event.key === '=') {
      event.preventDefault();
      zoomBy(ZOOM_STEP);
    } else if (event.key === '-' || event.key === '_') {
      event.preventDefault();
      zoomBy(1 / ZOOM_STEP);
    } else if (event.key === '[' || event.key === ']') {
      event.preventDefault();
      rotate(event.key === ']' ? 1 : -1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      fit();
    }
  };

  // Draws the map again on a new canvas, after its drawing context was lost
  const handleRedraw = () => {
    handleRetry();
    setGeneration((value) => value + 1);
  };

  // Loads the map again. The notice goes away and takes its button with it, so focus moves to the map instead of
  // falling back to the page. A keyboard user finds the keyboard cursor there, as on any keyboard focus.
  const handleRetry = () => {
    frameRef.current?.focus({preventScroll: true});
    setStatus('loading');
  };

  // Picks again under a resting mouse, so the hover (and a footprint following it) shows what a click would choose
  const hoverAgain = () => {
    const at = pointerAt.current;
    if (at && !keyboard && !dragging) updateHover(pick(at.x, at.y, 'mouse'));
  };

  const renderLabels = () => {
    if (!view || !viewport.width) return null;
    const placed: {bottom: number; left: number; right: number; top: number}[] = [];
    return labels.map((entry) => {
      const at = project(view, viewport, entry.x, entry.y, entry.h);
      if (at.x < -40 || at.y < -20 || at.x > viewport.width + 40 || at.y > viewport.height + 40) return null;
      const box = {bottom: at.y + 2, left: at.x - LABEL_WIDTH / 2, right: at.x + LABEL_WIDTH / 2, top: at.y - 26};
      const overlaps = placed.some(
        (other) => box.left < other.right && box.right > other.left && box.top < other.bottom && box.bottom > other.top,
      );
      if (overlaps) return null;
      placed.push(box);
      return (
        <S.Label
          $tone="entity"
          key={entry.id}
          style={{transform: `translate(${Math.round(at.x)}px, ${Math.round(at.y)}px) translate(-50%, -100%)`}}
        >
          {entry.content}
        </S.Label>
      );
    });
  };

  // The compass's letters beside the map's sides, once there is a map to mark. They help the eye only: the tiles a
  // screen reader hears are numbered, which says where each one lies.
  const renderSides = () => {
    if (!compass || status !== 'ready' || !view || !viewport.width) return null;
    return sideLabels(view, viewport, bounds, openPart(viewport, inset)).map(({side, x, y}) => (
      <S.SideLetter
        $north={side === 'north'}
        aria-hidden
        key={side}
        style={{transform: `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -50%)`}}
      >
        {SIDE_LETTERS[side]}
      </S.SideLetter>
    ));
  };

  // Placed by moveTooltip, which keeps it inside the frame
  const renderTooltip = () => {
    const target = keyboard ? cursor : hovered;
    if (!target || !tooltip || dragging) return null;
    const content = tooltip(target);
    if (!content) return null;
    return (
      <S.Tooltip aria-hidden ref={tooltipRef}>
        {content}
      </S.Tooltip>
    );
  };

  let cursorStyle = drawing ? 'crosshair' : 'pointer';
  if (dragging) cursorStyle = 'grabbing';

  // Fit the view for a new map, and again on resize until the player moves it; a moved view keeps the keyboard cursor in
  // the frame. Either way the ground under a resting mouse changes. The map's buttons can move to another edge as the
  // frame changes size, so a new strip for them fits the view again too.
  useEffect(() => {
    if (!viewport.width || !viewport.height) return;
    const key = `${viewKey}|${boundsKey}`;
    const fresh = fittedKey.current !== key;
    repick.current = true;
    if (!fresh && !untouched.current) {
      setView((current) => current && (keyboard && cursor ? keepInView(settle(current), cursor) : settle(current)));
      return;
    }
    fittedKey.current = key;
    const known = fresh ? views?.get(viewKey) : undefined;
    untouched.current = !known?.moved;
    if (known?.moved) setView(settle(known.view));
    else
      setView((current) =>
        settle(fitBounds(viewport, bounds, 28, known?.view.rotation ?? current?.rotation ?? 0, inset)),
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [boundsKey, inset, viewKey, viewport]);

  // Remember how the map is looked at. Only a new view is remembered: while another plot opens, the view on hand is
  // still the last plot's until the fit above has replaced it.
  useEffect(() => {
    if (view) views?.set(viewKey, {moved: !untouched.current, view});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  // Another map in the same frame, such as the next plot, starts with nothing hovered and the keyboard cursor put
  // away. The renderer and the turn of the view stay.
  useEffect(() => {
    if (mapKey.current === viewKey) return;
    mapKey.current = viewKey;
    setAnnouncement('');
    setCursor(hintX !== undefined && hintY !== undefined ? {x: hintX, y: hintY} : null);
    setHovered(null);
    setKeyboard(false);
    onHover?.(null);
    repick.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [viewKey]);

  // Load three.js and the scenes only for a browser that can draw them. A load that failed waits for the player to try
  // again.
  useEffect(() => {
    if (status !== 'loading' || runtime) return undefined;
    let cancelled = false;
    import('./runtime')
      .then((module) => {
        if (!cancelled) setRuntime(module);
      })
      .catch(() => {
        if (!cancelled) setStatus('failed');
      });
    return () => {
      cancelled = true;
    };
  }, [runtime, status]);

  // One renderer and one scene per map, rebuilt after a lost drawing context
  useEffect(() => {
    const canvas = canvasRef.current;
    const released = spent.current;
    if (!runtime || !canvas) return undefined;
    // A canvas cannot get its released context back, so drawing again on one (as after a hot reload) needs a new
    // canvas
    if (released.has(canvas)) {
      setGeneration((value) => value + 1);
      return undefined;
    }
    let engine: IsoEngine;
    try {
      engine = new runtime.IsoEngine(canvas, {
        reducedMotion: prefersReducedMotion(),
        shadowMapSize: window.innerWidth < 700 ? 1024 : 2048,
      });
    } catch {
      setStatus('unsupported');
      return undefined;
    }
    const scene = new runtime.PlotScene(engine);
    engineRef.current = engine;
    sceneRef.current = scene;
    setStatus('ready');
    setSceneVersion((value) => value + 1);
    let lostTimer = 0;
    const handleLost = () => {
      lostTimer = window.setTimeout(() => setStatus('lost'), 2500);
    };
    const handleRestored = () => {
      window.clearTimeout(lostTimer);
      setStatus('ready');
    };
    canvas.addEventListener('webglcontextlost', handleLost);
    canvas.addEventListener('webglcontextrestored', handleRestored);
    return () => {
      window.clearTimeout(lostTimer);
      canvas.removeEventListener('webglcontextlost', handleLost);
      canvas.removeEventListener('webglcontextrestored', handleRestored);
      scene.dispose();
      engine.dispose();
      released.add(canvas);
      engineRef.current = null;
      sceneRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generation, runtime]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine || !viewport.width) return;
    engine.setSize(viewport.width, viewport.height, Math.min(window.devicePixelRatio || 1, 2));
  }, [sceneVersion, viewport]);

  useEffect(() => {
    if (view) engineRef.current?.setView(view);
  }, [sceneVersion, view]);

  useEffect(() => {
    sceneRef.current?.setData(data);
  }, [data, sceneVersion]);

  useEffect(() => {
    sceneRef.current?.setMarks(marks);
  }, [marks, sceneVersion]);

  useEffect(() => {
    if (progress) sceneRef.current?.setProgress(progress);
  }, [progress, sceneVersion]);

  useEffect(() => {
    sceneRef.current?.setHover(keyboard ? cursor : hovered);
  }, [cursor, hovered, keyboard, sceneVersion]);

  // What lies under the keyboard cursor reads differently once something is being placed there, or once what stands
  // there changes, so it is read out again. The same words are not. A cursor that the effect below moves is read out
  // there instead.
  useEffect(() => {
    if (keyboard && cursor) setAnnouncement(describe(cursor));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [describe]);

  // Follow the selection with the keyboard cursor, without jumping back while the player is moving it. While the
  // keyboard leads, as when Escape stops placing, a cursor that moves stays in the frame and is read out.
  useEffect(() => {
    if (hintX === undefined || hintY === undefined || (cursor?.x === hintX && cursor.y === hintY)) return;
    const next = {x: hintX, y: hintY};
    setCursor(next);
    if (!keyboard) return;
    setAnnouncement(describe(next));
    setView((current) => current && keepInView(current, next));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintX, hintY]);

  // While the keyboard leads, the hover the caller hears is the keyboard cursor, so a footprint being placed stands
  // where Enter would choose it from the moment the cursor appears
  useEffect(() => {
    if (keyboard && cursor) onHover?.(keyboardPick(cursor));
  }, [cursor, keyboard, onHover]);

  // A caller that starts listening, as when placing begins, hears what a resting mouse is already over
  useEffect(() => {
    if (listening) hoverAgain();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [listening]);

  // The view moved under a resting mouse without the mouse moving, as after a keyboard zoom, a turn or a fit
  useEffect(() => {
    if (!repick.current) return;
    repick.current = false;
    hoverAgain();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  // Pause drawing while the map is scrolled away or the tab is hidden
  useEffect(() => {
    const frame = frameRef.current;
    const engine = engineRef.current;
    if (!frame || !engine) return undefined;
    let visible = true;
    const apply = () => engine.setActive(visible && document.visibilityState !== 'hidden');
    const observer =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => {
            visible = entry.isIntersecting;
            apply();
          });
    observer?.observe(frame);
    document.addEventListener('visibilitychange', apply);
    return () => {
      observer?.disconnect();
      document.removeEventListener('visibilitychange', apply);
    };
  }, [sceneVersion]);

  useEffect(() => () => window.clearTimeout(hintTimer.current), []);

  // Keep the tooltip beside the mouse or the keyboard cursor and inside the frame, also when its content or the view
  // changes under it
  useLayoutEffect(() => {
    if (!keyboard) {
      if (pointerAt.current) moveTooltip(pointerAt.current.x, pointerAt.current.y);
    } else if (cursor && view) {
      const at = project(view, viewport, cursor.x + 0.5, cursor.y + 0.5, grid.heightAt(cursor.x, cursor.y) ?? 0);
      moveTooltip(at.x, at.y);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cursor, dragging, hovered, keyboard, tooltip, view, viewport]);

  // Keep the pin's buttons beside the pin as it or the view moves, and as what they say changes their size
  useLayoutEffect(movePin);

  return (
    <S.Frame
      $cursor={cursorStyle}
      $height={height}
      $interactive
      $phoneHeight={phoneHeight}
      $touchAction={touchAction}
      aria-describedby={helpId}
      aria-label={label}
      aria-roledescription="map"
      onBlur={handleBlur}
      onContextMenu={handleContextMenu}
      onFocus={handleFocus}
      onKeyDown={handleKeyDown}
      onPointerDownCapture={(event) => {
        pressedWith.current = event.pointerType || 'mouse';
      }}
      ref={frameRef}
      role="application"
      tabIndex={0}
      {...handlers}
    >
      {status !== 'unsupported' && <S.Canvas aria-hidden key={generation} ref={canvasRef} />}
      {status === 'loading' && <S.Loading>Setting out the map…</S.Loading>}
      {status === 'unsupported' && (
        <S.Notice>
          <p>
            This browser cannot draw the 3D map. Focus the map and use the arrow keys to move between cells; the details
            appear beside it.
          </p>
        </S.Notice>
      )}
      {status === 'failed' && (
        <S.Notice>
          <p>The map could not load. Check your connection and try again.</p>
          <S.NoticeButton onClick={handleRetry} onPointerDown={(event) => event.stopPropagation()} type="button">
            Try again
          </S.NoticeButton>
        </S.Notice>
      )}
      {status === 'lost' && (
        <S.Notice>
          <p>The map stopped drawing.</p>
          <S.NoticeButton
            aria-label="Draw the map again"
            onClick={handleRedraw}
            onPointerDown={(event) => event.stopPropagation()}
            type="button"
          >
            Draw again
          </S.NoticeButton>
        </S.Notice>
      )}
      <S.Labels>
        {renderSides()}
        {renderLabels()}
      </S.Labels>
      {pin && handleBox && (
        <>
          <S.PinHandle data-map-handle style={handleBox} />
          <S.Pin
            aria-label={pin.label}
            data-map-overlay
            onPointerDown={(event) => event.stopPropagation()}
            ref={pinRef}
            role="group"
          >
            {pin.content}
          </S.Pin>
        </>
      )}
      {renderTooltip()}
      {compass && status === 'ready' && view && <CompassRose rotation={view.rotation} />}
      <S.Controls $rowOnPhones onPointerDown={(event) => event.stopPropagation()} ref={controlsRef}>
        <S.ControlButton
          aria-label="Zoom in"
          disabled={!zoomLimits.canIn}
          onClick={() => zoomBy(ZOOM_STEP)}
          title="Zoom in (+)"
          type="button"
        >
          <Plus size={18} />
        </S.ControlButton>
        <S.ControlButton
          aria-label="Zoom out"
          disabled={!zoomLimits.canOut}
          onClick={() => zoomBy(1 / ZOOM_STEP)}
          title="Zoom out (−)"
          type="button"
        >
          <Minus size={18} />
        </S.ControlButton>
        <S.ControlButton aria-label="Turn the view left" onClick={() => rotate(-1)} title="Turn left ([)" type="button">
          <RotateCcw size={17} />
        </S.ControlButton>
        <S.ControlButton
          aria-label="Turn the view right"
          onClick={() => rotate(1)}
          title="Turn right (])"
          type="button"
        >
          <RotateCw size={17} />
        </S.ControlButton>
        <S.ControlButton aria-label="Show the whole map" onClick={fit} title="Show everything (Home)" type="button">
          <Maximize size={16} />
        </S.ControlButton>
        {buttons}
      </S.Controls>
      {hint && (
        <S.Hint $raisedOnPhones role="status">
          {hint}
        </S.Hint>
      )}
      <S.Live id={helpId}>{help}</S.Live>
      <S.Live aria-live="polite">{keyboard ? announcement : ''}</S.Live>
    </S.Frame>
  );
};

export default IsoViewport;
