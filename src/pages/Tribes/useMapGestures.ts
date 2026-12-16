// Pointer, touch and wheel input shared by the Tribes maps. A press that stays put is a tap, one that moves past a
// small threshold pans, two fingers pinch, and Ctrl or ⌘ with the wheel (or a trackpad pinch) zooms while a plain
// wheel keeps scrolling the page. A map can have a drag draw over its ground instead, to choose many tiles at once.
// A trackpad pinch zooms further than the fingers spread, so one pinch crosses most of a map's range. Each map keeps
// its own view and turns these into moves of its own camera.

import {PointerEvent as ReactPointerEvent, RefObject, useEffect, useLayoutEffect, useRef, useState} from 'react';

import {FrameInset, FrameSize, NO_INSET, ScreenPoint} from './mapGeometry';

// How far a press may wander before it becomes a drag: a fingertip needs more room than a mouse
const DRAG_THRESHOLD: Record<string, number> = {mouse: 4, pen: 6, touch: 9};
// Presses anywhere on the page, so focus that follows one is not taken for keyboard focus
const PRESS_EVENTS = ['mousedown', 'pointerdown', 'touchstart'];

// How much further a trackpad pinch zooms than the fingers spread: twice the spread zooms in nearly three times
const PINCH_GAIN = 1.5;
// Browsers other than Safari report a trackpad pinch as wheel steps that add up to 100 each time the spread grows by
// a factor of e, so Math.exp(-deltaY / 100) is how far the fingers moved apart
const PINCH_RATE = PINCH_GAIN / 100;
// The most one step of a pinch counts for. A pinch arrives in steps far smaller than this, so it only holds back a
// notch of a mouse wheel that was taken for a pinch.
const PINCH_STEP_LIMIT = 40;
// Ctrl or ⌘ with the wheel: how far one line and one pixel of the wheel zoom
const WHEEL_LINE_RATE = 0.05;
const WHEEL_PIXEL_RATE = 0.0022;

export const ZOOM_STEP = 1.4;

interface Gesture<V> {
  // Shift, Ctrl or ⌘ was held as the press began
  adding: boolean;
  // The press began on something the map lets a finger carry, so a drag moves that instead of the view
  grabbed: boolean;
  kind: 'carry' | 'done' | 'draw' | 'pan' | 'pinch' | 'press';
  pointerType: string;
  start: ScreenPoint;
  startDistance: number;
  startView: V;
}

export type InputKind = 'key' | 'pointer';

export interface MapGestureOptions<V> {
  // Whether a drag from this point draws over the map instead of moving the view. Asked as the drag begins; `adding`
  // says Shift, Ctrl or ⌘ was held then.
  drawsAt?: (point: ScreenPoint, adding: boolean) => boolean;
  frameRef: RefObject<HTMLElement | null>;
  // A preview map neither pans nor zooms, so the page scrolls under the finger
  interactive: boolean;
  // A finger is dragging something the map marked with `data-map-handle`, such as a building being placed: where the
  // finger is now, and null once it lets go
  onCarry?: (point: ScreenPoint | null) => void;
  // Any press on the map, before anything else happens
  onDown?: () => void;
  // A drag that draws: where it began, where the pointer is now, and whether it was let go there. The end is null
  // when the drawing is given up, as when a second finger turns it into a pinch.
  onDraw?: (from: ScreenPoint, to: ScreenPoint | null, done: boolean) => void;
  // The mouse or a pen moved over the map without pressing, or left it (null). Pointing at one of the map's own
  // buttons counts as leaving it.
  onHover: (point: ScreenPoint | null, pointerType: string) => void;
  // A drag: the view it started from and how far the pointer has moved since
  onPan: (from: V, shift: ScreenPoint) => void;
  // A pinch: the view it started from, the point between the fingers then, how much further apart they are now and
  // how far that point has moved
  onPinch: (from: V, centre: ScreenPoint, ratio: number, shift: ScreenPoint) => void;
  // A press that stayed put, at the point where it began: the spot the pointer showed when it was pressed. `shift`
  // says Shift, Ctrl or ⌘ was held.
  onTap: (point: ScreenPoint, pointerType: string, shift: boolean) => void;
  // A plain wheel over the map, which scrolls the page instead
  onWheelHint: () => void;
  // Ctrl or ⌘ with the wheel, or a trackpad pinch: zoom by `factor` around `at`. `overButton` says the pointer is on
  // one of the map's own buttons, which counts as being off the map, as with onHover.
  onWheelZoom: (factor: number, at: ScreenPoint, overButton: boolean) => void;
  // Gestures start only once the map has a view
  view: V | null;
}

// The keys that ask for more of the same: another piece placed, or another thing selected with the rest
const addsMore = (event: {ctrlKey?: boolean; metaKey?: boolean; shiftKey?: boolean}) =>
  !!(event.shiftKey || event.ctrlKey || event.metaKey);

const midpoint = (a: ScreenPoint, b: ScreenPoint) => ({x: (a.x + b.x) / 2, y: (a.y + b.y) / 2});

// The event happened on one of the map's own buttons, or on a panel that floats over the map
const onButton = (event: {target: EventTarget | null}) =>
  !!(event.target as Element | null)?.closest?.('button, [data-map-overlay]');

// The event happened on something a finger can carry across the map
const onHandle = (event: {target: EventTarget | null}) =>
  !!(event.target as Element | null)?.closest?.('[data-map-handle]');

// The strip along the right or the bottom of a map's frame that its buttons take: a column at the right, or a row
// along the bottom as on phones. Measured again whenever the frame changes size, as the buttons move with it. Buttons
// that are not laid out against the frame they sit in, as while hidden, take nothing.
export const useControlsInset = (controlsRef: RefObject<HTMLElement | null>, frame: FrameSize) => {
  const [inset, setInset] = useState<FrameInset>(NO_INSET);

  useLayoutEffect(() => {
    const controls = controlsRef.current;
    let next = NO_INSET;
    const placed = !!controls?.offsetParent && controls.offsetParent === controls.parentElement;
    if (controls && placed && controls.offsetWidth && frame.width && frame.height) {
      next =
        controls.offsetHeight > controls.offsetWidth
          ? {bottom: 0, right: Math.max(0, frame.width - controls.offsetLeft)}
          : {bottom: Math.max(0, frame.height - controls.offsetTop), right: 0};
    }
    setInset((current) => (current.bottom === next.bottom && current.right === next.right ? current : next));
  }, [controlsRef, frame]);

  return inset;
};

// The map frame's size in pixels, kept current as it changes
export const useFrameSize = (frameRef: RefObject<HTMLElement | null>) => {
  const [size, setSize] = useState<FrameSize>({height: 0, width: 0});

  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return undefined;
    const measure = () => {
      const rect = frame.getBoundingClientRect();
      const width = Math.round(rect.width || frame.clientWidth);
      const height = Math.round(rect.height || frame.clientHeight);
      setSize((current) => (current.width === width && current.height === height ? current : {height, width}));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    return () => observer.disconnect();
  }, [frameRef]);

  return size;
};

export const useMapGestures = <V>(options: MapGestureOptions<V>) => {
  const [dragging, setDragging] = useState(false);
  // The Ctrl key is down. A trackpad pinch arrives as a wheel with Ctrl set though no key is held, and that is all
  // that tells it from Ctrl with a real wheel.
  const controlHeld = useRef(false);
  const gesture = useRef<Gesture<V> | null>(null);
  // The last kind of input anywhere on the page. Focus is keyboard focus only when a key came last: after a tap on a
  // touch screen focus arrives well after the press, and in Safari a click on one of the map's buttons focuses the map
  const lastInput = useRef<InputKind>('key');
  const latest = useRef(options);
  const pointers = useRef(new Map<number, ScreenPoint>());
  const {drawsAt, frameRef, interactive, onCarry, onDown, onDraw, onHover, onPan, onPinch, onTap, view} = options;

  const end = () => {
    if (gesture.current?.kind === 'carry') onCarry?.(null);
    if (gesture.current?.kind === 'draw') onDraw?.(gesture.current.start, null, false);
    gesture.current = null;
    setDragging(false);
  };

  const local = (event: {clientX: number; clientY: number}) => {
    const rect = frameRef.current?.getBoundingClientRect();
    return {x: event.clientX - (rect?.left ?? 0), y: event.clientY - (rect?.top ?? 0)};
  };

  const handlePointerCancel = (event: ReactPointerEvent<HTMLElement>) => {
    pointers.current.delete(event.pointerId ?? 1);
    if (!pointers.current.size) end();
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLElement>) => {
    onDown?.();
    if (!view || (event.pointerType === 'mouse' && event.button !== 0)) return;
    const point = local(event);
    const id = event.pointerId ?? 1;
    const pointerType = event.pointerType || 'mouse';
    // Held even by a preview map, so a release outside the frame still ends the press
    frameRef.current?.setPointerCapture?.(id);
    pointers.current.set(id, point);
    if (pointers.current.size === 1) {
      // Only a finger carries: a mouse or a pen already moves what is being placed by hovering
      const grabbed = pointerType === 'touch' && !!onCarry && onHandle(event);
      gesture.current = {
        adding: addsMore(event),
        grabbed,
        kind: 'press',
        pointerType,
        start: point,
        startDistance: 0,
        startView: view,
      };
      // A tap lands where the press began, so what the map shows under the pointer now is what the tap will choose
      if (pointerType !== 'touch') onHover(point, pointerType);
    } else if (pointers.current.size === 2 && interactive) {
      const [a, b] = Array.from(pointers.current.values());
      // A second finger turns a carry or a drawing into a pinch
      if (gesture.current?.kind === 'carry') onCarry?.(null);
      if (gesture.current?.kind === 'draw') onDraw?.(gesture.current.start, null, false);
      gesture.current = {
        adding: false,
        grabbed: false,
        kind: 'pinch',
        pointerType: 'touch',
        start: midpoint(a, b),
        startDistance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        startView: view,
      };
      setDragging(true);
    }
  };

  const handlePointerLeave = (event: ReactPointerEvent<HTMLElement>) => {
    if (event.pointerType === 'touch' || pointers.current.size) return;
    onHover(null, event.pointerType || 'mouse');
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLElement>) => {
    if (!view) return;
    const point = local(event);
    const id = event.pointerId ?? 1;
    const {current} = gesture;
    if (!pointers.current.has(id) || !current) {
      if (event.pointerType === 'touch') return;
      onHover(onButton(event) ? null : point, event.pointerType || 'mouse');
      return;
    }
    pointers.current.set(id, point);
    if (current.kind === 'press') {
      const moved = Math.hypot(point.x - current.start.x, point.y - current.start.y);
      if (moved > (DRAG_THRESHOLD[current.pointerType] ?? 6)) {
        // Dragging a preview map moves nothing, and is not a tap either
        if (current.grabbed) current.kind = 'carry';
        else if (interactive && drawsAt?.(current.start, current.adding)) current.kind = 'draw';
        else current.kind = interactive ? 'pan' : 'done';
        setDragging(current.kind === 'pan');
        if (!current.grabbed) onHover(null, current.pointerType);
      }
    }
    if (current.kind === 'carry') {
      onCarry?.(point);
    } else if (current.kind === 'draw') {
      onDraw?.(current.start, point, false);
    } else if (current.kind === 'pan') {
      onPan(current.startView, {x: point.x - current.start.x, y: point.y - current.start.y});
    } else if (current.kind === 'pinch' && pointers.current.size >= 2) {
      const [a, b] = Array.from(pointers.current.values());
      const middle = midpoint(a, b);
      const ratio = Math.hypot(a.x - b.x, a.y - b.y) / current.startDistance;
      onPinch(current.startView, current.start, ratio, {x: middle.x - current.start.x, y: middle.y - current.start.y});
    }
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLElement>) => {
    const id = event.pointerId ?? 1;
    const {current} = gesture;
    if (!pointers.current.has(id)) return;
    pointers.current.delete(id);
    if (current?.kind === 'press') onTap(current.start, current.pointerType, addsMore(event));
    if (current?.kind === 'draw') {
      onDraw?.(current.start, local(event), true);
      current.kind = 'done';
    }
    // Lifting one finger of a pinch ends it: the other finger does not start a drag
    if (current && current.kind !== 'press' && pointers.current.size) current.kind = 'done';
    if (!pointers.current.size) end();
  };

  useEffect(() => {
    latest.current = options;
  });

  useEffect(() => {
    // A key released in another window is never heard, so Ctrl counts as let go once this one loses the keyboard
    const handleBlur = () => {
      controlHeld.current = false;
    };
    const handleKey = (event: KeyboardEvent) => {
      controlHeld.current = event.ctrlKey;
      lastInput.current = 'key';
    };
    const handleKeyUp = (event: KeyboardEvent) => {
      controlHeld.current = event.ctrlKey;
    };
    const handlePress = () => {
      lastInput.current = 'pointer';
    };
    document.addEventListener('keydown', handleKey, true);
    document.addEventListener('keyup', handleKeyUp, true);
    window.addEventListener('blur', handleBlur);
    PRESS_EVENTS.forEach((type) => document.addEventListener(type, handlePress, {capture: true, passive: true}));
    return () => {
      document.removeEventListener('keydown', handleKey, true);
      document.removeEventListener('keyup', handleKeyUp, true);
      window.removeEventListener('blur', handleBlur);
      PRESS_EVENTS.forEach((type) => document.removeEventListener(type, handlePress, true));
    };
  }, []);

  // Bound by hand: React's wheel listener is passive, and zooming must stop the page from scrolling
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame || !interactive) return undefined;
    // The trackpad pinch under way in Safari, as the spread it had reached
    let spread = 1;
    const at = (event: {clientX: number; clientY: number}) => {
      const rect = frame.getBoundingClientRect();
      return {x: event.clientX - rect.left, y: event.clientY - rect.top};
    };
    const handleWheel = (event: WheelEvent) => {
      if (!event.ctrlKey && !event.metaKey) {
        latest.current.onWheelHint();
        return;
      }
      event.preventDefault();
      // A pinch is always counted in pixels
      const pinch = event.ctrlKey && !controlHeld.current && event.deltaMode === 0;
      const step = pinch
        ? Math.max(-PINCH_STEP_LIMIT, Math.min(PINCH_STEP_LIMIT, event.deltaY)) * PINCH_RATE
        : event.deltaY * (event.deltaMode === 1 ? WHEEL_LINE_RATE : WHEEL_PIXEL_RATE);
      latest.current.onWheelZoom(Math.exp(-step), at(event), onButton(event));
    };
    // Safari reports a pinch on a trackpad as a gesture of its own, with the spread since the pinch began, and
    // magnifies the page unless it is stopped. On a touch screen the fingers are already followed as pointers, so
    // there the gesture is only stopped.
    const handleGestureStart = (event: Event) => {
      event.preventDefault();
      spread = 1;
    };
    const handleGestureChange = (event: Event) => {
      event.preventDefault();
      const {scale} = event as Event & {scale?: number};
      if (pointers.current.size || !scale) return;
      latest.current.onWheelZoom((scale / spread) ** PINCH_GAIN, at(event as MouseEvent), onButton(event));
      spread = scale;
    };
    frame.addEventListener('wheel', handleWheel, {passive: false});
    frame.addEventListener('gesturestart', handleGestureStart);
    frame.addEventListener('gesturechange', handleGestureChange);
    frame.addEventListener('gestureend', handleGestureStart);
    return () => {
      frame.removeEventListener('wheel', handleWheel);
      frame.removeEventListener('gesturestart', handleGestureStart);
      frame.removeEventListener('gesturechange', handleGestureChange);
      frame.removeEventListener('gestureend', handleGestureStart);
    };
  }, [frameRef, interactive]);

  return {
    dragging,
    handlers: {
      onPointerCancel: handlePointerCancel,
      onPointerDown: handlePointerDown,
      onPointerLeave: handlePointerLeave,
      onPointerMove: handlePointerMove,
      onPointerUp: handlePointerUp,
    },
    lastInput,
  };
};
