import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {Cell, FrameSize, NO_INSET, openPart, ScreenPoint} from '../mapGeometry';
import {ZOOM_STEP} from '../useMapGestures';

import {PlotMarks, PlotSceneData} from './scenes/types';
import {Side, SIDE_LETTERS, SideLabel, sideLabels, SIDES} from './compass';
import IsoViewport, {IsoViewportProps, MapPick} from './IsoViewport';
import {PickBox, PickGrid, pickTarget} from './picking';
import {arrowStep, Bounds, fitBounds, IsoView, project, screenBox, unproject} from './projection';

// What the stand-in renderer was asked to do, read by the tests
const mockRuntime = {
  boxes: [] as PickBox[],
  data: [] as PlotSceneData[],
  engines: 0,
  // How many loads of the 3D code fail before one arrives
  failures: 0,
  views: [] as IsoView[],
};

jest.mock('./support', () => ({prefersReducedMotion: () => true, webglAvailable: () => true}));
jest.mock('./runtime', () => {
  if (mockRuntime.failures > 0) {
    mockRuntime.failures -= 1;
    throw new Error('The 3D code did not arrive');
  }
  return {
    IsoEngine: function IsoEngine() {
      mockRuntime.engines += 1;
      return {
        dispose: () => undefined,
        setActive: () => undefined,
        setSize: () => undefined,
        setView: (view: IsoView) => mockRuntime.views.push(view),
      };
    },
    PlotScene: function PlotScene() {
      return {
        dispose: () => undefined,
        pickBoxes: () => mockRuntime.boxes,
        setData: (data: PlotSceneData) => mockRuntime.data.push(data),
        setHover: () => undefined,
        setMarks: () => undefined,
        setProgress: () => undefined,
      };
    },
  };
});
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const BOUNDS: Bounds = {maxH: 1.6, maxX: 16, maxY: 16, minH: -0.94, minX: 0, minY: 0};
const GRID: PickGrid = {columns: 16, heightAt: () => 0, maxHeight: 0, minHeight: 0, rows: 16};
const MARKS: PlotMarks = {ghost: null, mode: 'inspect', selected: null};
const SIZE = {height: 450, width: 600};
// A column of buttons at the top right, as on desktops: five 36px buttons 6px apart, 12px in from the frame's edges
const COLUMN = {height: 204, left: SIZE.width - 48, top: 12, width: 36};
// The middle of the last button in that column, the one that shows the whole map
const LAST_BUTTON = {x: COLUMN.left + 18, y: COLUMN.top + COLUMN.height - 18};
const plot = (plotId: number): PlotSceneData => ({entities: [], plotId, sea: false, tiles: []});
const FIRST = plot(1);

let container: HTMLDivElement;
let root: Root;
const onHover = jest.fn();
const onPick = jest.fn();

// A property the element's own rules give it. jsdom computes few properties, so the rules styled-components wrote for
// the element's classes are read instead.
const cssOf = (element: Element, property: string) => {
  const classes = Array.from(element.classList, (name) => `.${name}`);
  return Array.from(document.styleSheets)
    .flatMap((sheet) => Array.from(sheet.cssRules) as CSSStyleRule[])
    .filter((rule) => classes.includes(rule.selectorText))
    .map((rule) => rule.style.getPropertyValue(property))
    .filter(Boolean)
    .pop();
};
const frame = () => container.querySelector('[role="application"]') as HTMLElement;
// What a touch on the map leaves to the page
const touchAction = () => cssOf(frame(), 'touch-action');
const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text)!;
// One of the map's own buttons, which show an icon and carry their name as a label
const control = (label: string) => container.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
const tooltip = () =>
  Array.from(container.querySelectorAll<HTMLElement>('[aria-hidden="true"]')).find((element) =>
    element.textContent?.startsWith('About tile'),
  );
// The view the renderer was last asked to draw
const lastView = () => mockRuntime.views[mockRuntime.views.length - 1];
// The compass's letter beside one side of the map, if the side is marked
const sideLetter = (side: Side) =>
  Array.from(frame().querySelectorAll<HTMLElement>('div')).find(
    (element) => element.textContent === SIDE_LETTERS[side] && !!element.style.transform,
  );
const sidesMarked = () => SIDES.filter((side) => sideLetter(side));
// Where a side's letter belongs in the view drawn last, and the place that gives its element
const sidePlace = (side: Side, open: FrameSize) =>
  sideLabels(lastView(), SIZE, BOUNDS, open).find((label) => label.side === side)!;
const placedAt = ({x, y}: SideLabel) => `translate(${Math.round(x)}px, ${Math.round(y)}px) translate(-50%, -50%)`;
// The compass, if the map shows one: its plate, where each of its letters stands from the plate's middle, and the
// point of the needle's gold half
const compassPlate = () => frame().querySelector('svg text')?.closest('svg') ?? null;
const compassLetter = (side: Side) => {
  const letter = Array.from(compassPlate()!.querySelectorAll('text')).find(
    (text) => text.textContent === SIDE_LETTERS[side],
  )!;
  return {x: Number(letter.getAttribute('x')), y: Number(letter.getAttribute('y'))};
};
const needlePoint = () => {
  const [x, y] = compassPlate()!.querySelectorAll('polygon')[1].getAttribute('points')!.split(' ')[0].split(',');
  return {x: Number(x), y: Number(y)};
};
// The middle of a tile lies clear of the frame's edges, as the keyboard cursor must
const inside = ({x, y}: Cell, size: FrameSize = SIZE) => {
  const at = project(lastView(), size, x + 0.5, y + 0.5);
  const margin = Math.min(80, size.width / 4, size.height / 4) - 1;
  return at.x >= margin && at.x <= size.width - margin && at.y >= margin && at.y <= size.height - margin;
};
// What the map reports for the keyboard cursor on a tile
const keyed = (x: number, y: number, shift = false): MapPick => ({
  cell: {x, y},
  input: 'key',
  objectId: null,
  point: {h: 0, x: x + 0.5, y: y + 0.5},
  shift,
  source: 'keyboard',
});
// What a pointer at a pixel is over in the view drawn last
const pointed = (x: number, y: number, input = 'mouse') => ({
  ...pickTarget(lastView(), SIZE, x, y, GRID)!,
  input,
  shift: false,
  source: 'pointer',
});

const render = async (overrides: Partial<IsoViewportProps> = {}) => {
  const props: IsoViewportProps = {
    bounds: BOUNDS,
    data: FIRST,
    describe: (cell) => `Tile ${cell.x + 1}, ${cell.y + 1}`,
    grid: GRID,
    height: '450px',
    help: 'Use the arrow keys to move between tiles.',
    label: 'Plot map',
    marks: MARKS,
    maxZoom: 130,
    onHover,
    onPick,
    tooltip: (cell) => `About tile ${cell.x}, ${cell.y}`,
    viewKey: 'plot:1',
    ...overrides,
  };
  await act(async () => root.render(<IsoViewport {...props} />));
  // The 3D code arrives a moment later, as it would over the network
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
};

// Presses keys on the map one at a time, and says which ones the map took for itself
const keys = async (inits: KeyboardEventInit[]) => {
  const taken: boolean[] = [];
  await inits.reduce(
    (previous, init) =>
      previous.then(() =>
        act(async () => {
          const event = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ...init});
          frame().dispatchEvent(event);
          taken.push(event.defaultPrevented);
        }),
      ),
    Promise.resolve(),
  );
  return taken;
};

// A pointer event as jsdom can make one: a mouse event carrying the pointer's id and type. Each finger of a touch has
// an id of its own.
const pointer = (
  type: string,
  x: number,
  y: number,
  pointerType = 'mouse',
  pointerId = 1,
  init: MouseEventInit = {},
) => {
  const event = new MouseEvent(type, {bubbles: true, button: 0, cancelable: true, clientX: x, clientY: y, ...init});
  Object.defineProperties(event, {pointerId: {value: pointerId}, pointerType: {value: pointerType}});
  return event;
};

// The size jsdom reports for the frame, which lays nothing out itself
const measure = (size: FrameSize) =>
  jest.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue({
    bottom: size.height,
    height: size.height,
    left: 0,
    right: size.width,
    toJSON: () => ({}),
    top: 0,
    width: size.width,
    x: 0,
    y: 0,
  });

// Where a browser lays out the map's buttons, measured from the top left of the frame they sit in. jsdom lays nothing
// out, so every other element still reports nothing.
const layOutButtons = (box: {height: number; left: number; top: number; width: number}) => {
  const isButtons = (element: HTMLElement) => element.firstElementChild?.getAttribute('aria-label') === 'Zoom in';
  const offsets = {offsetHeight: box.height, offsetLeft: box.left, offsetTop: box.top, offsetWidth: box.width};
  (Object.keys(offsets) as (keyof typeof offsets)[]).forEach((key) => {
    const real = Object.getOwnPropertyDescriptor(HTMLElement.prototype, key)!.get!;
    jest.spyOn(HTMLElement.prototype, key, 'get').mockImplementation(function offset(this: HTMLElement) {
      return isButtons(this) ? offsets[key] : real.call(this);
    });
  });
  const realParent = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetParent')!.get!;
  jest.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockImplementation(function offsetParent(this: HTMLElement) {
    return isButtons(this) ? this.parentElement : realParent.call(this);
  });
};

// Events on an element inside the frame, such as one of the map's buttons, which bubble up to the frame from there
const sendTo = async (target: Element, ...events: Event[]) =>
  act(async () => {
    events.forEach((event) => target.dispatchEvent(event));
  });
const send = (...events: Event[]) => sendTo(frame(), ...events);

// A trackpad pinch everywhere but in Safari: wheel steps with Ctrl set though no key is down, which add up to 100 each
// time the fingers spread by a factor of e. A negative step spreads them, to zoom in.
const trackpadPinch = (x: number, y: number, deltaY: number) =>
  new WheelEvent('wheel', {bubbles: true, cancelable: true, clientX: x, clientY: y, ctrlKey: true, deltaY});

// Ctrl and the wheel over a point of the frame, toward the screen (a negative step) to zoom in. The key goes down
// first, which is what tells the wheel from a trackpad pinch.
const wheel = (x: number, y: number, deltaY: number) => {
  document.dispatchEvent(new KeyboardEvent('keydown', {ctrlKey: true, key: 'Control'}));
  return trackpadPinch(x, y, deltaY);
};

// Safari reports a pinch on a trackpad as gesture events of its own, with the spread since the pinch began as `scale`.
// jsdom has none, so a mouse event at the pointer carries the spread.
const gesture = (type: string, x: number, y: number, scale: number) => {
  const event = new MouseEvent(type, {bubbles: true, cancelable: true, clientX: x, clientY: y});
  Object.defineProperty(event, 'scale', {value: scale});
  return event;
};

beforeEach(() => {
  Object.assign(mockRuntime, {boxes: [], data: [], engines: 0, failures: 0, views: []});
  measure(SIZE);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  jest.useRealTimers();
  await act(async () => root.unmount());
  container.remove();
  jest.restoreAllMocks();
});

test('leaves browser shortcuts to the browser and takes the map’s keys typed with AltGr, Option or Shift', async () => {
  await render();
  const fitted = lastView();
  // Page zoom, back and forward, word jumps and the home page
  const shortcuts = await keys([
    {ctrlKey: true, key: '='},
    {key: '-', metaKey: true},
    {key: ']', metaKey: true},
    {altKey: true, key: 'ArrowLeft'},
    {altKey: true, key: 'Home'},
    {ctrlKey: true, key: 'ArrowRight'},
  ]);
  expect(shortcuts).toEqual([false, false, false, false, false, false]);
  expect(lastView()).toEqual(fitted);
  expect(onHover).not.toHaveBeenCalled();
  // AltGr, which Windows reports as Ctrl with Alt, and Option type brackets on some layouts; Shift types the plus sign
  const typed = await keys([
    {altKey: true, ctrlKey: true, key: '[', modifierAltGraph: true},
    {altKey: true, key: '['},
    {key: '+', shiftKey: true},
    {key: 'ArrowRight', shiftKey: true},
  ]);
  expect(typed).toEqual([true, true, true, true]);
  expect(lastView().rotation).toBe(2);
  expect(lastView().zoom).toBeCloseTo(fitted.zoom * ZOOM_STEP);
  const step = arrowStep('ArrowRight', 2)!;
  expect(onHover).toHaveBeenLastCalledWith(keyed(8 + step.x, 8 + step.y));
});

test('shows the keyboard cursor as soon as the map gets keyboard focus, with its tooltip inside the frame', async () => {
  jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
  jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(60);
  await render();
  await act(async () => frame().focus());
  // Whatever follows the hover, such as a footprint being placed, already stands where Enter would choose
  expect(onHover).toHaveBeenLastCalledWith(keyed(8, 8));
  expect(tooltip()).toHaveTextContent('About tile 8, 8');
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Tile 9, 9');
  // Beside a cursor near the right edge, the tooltip moves left rather than running out of the frame
  await keys(Array.from({length: 7}, () => ({key: 'ArrowRight'})));
  expect(onHover).toHaveBeenLastCalledWith(keyed(15, 8));
  const [left, top] = tooltip()!
    .style.transform.match(/-?[\d.]+(?=px)/g)!
    .map(Number);
  expect(project(lastView(), SIZE, 15.5, 8.5).x + 16 + 200).toBeGreaterThan(SIZE.width - 8);
  expect(left).toBeCloseTo(SIZE.width - 200 - 8);
  expect(top).toBeGreaterThanOrEqual(8);
  expect(top + 60).toBeLessThanOrEqual(SIZE.height - 8);
  // Enter chooses the tile the cursor shows
  await keys([{key: 'Enter'}]);
  expect(onPick).toHaveBeenCalledWith(keyed(15, 8));
});

test('keeps the tooltip above a row of buttons along the bottom of the frame, as phones have', async () => {
  jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
  jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(60);
  // jsdom lays nothing out, so every element reports the top of the row of buttons
  jest.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockReturnValue(400);
  // The keyboard cursor starts on the bottom corner of the plot
  await render({cursor: {x: 15, y: 15}});
  await act(async () => frame().focus());
  expect(onHover).toHaveBeenLastCalledWith(keyed(15, 15));
  const cursor = project(lastView(), SIZE, 15.5, 15.5);
  // Below the cursor, the tooltip would run into the buttons
  expect(cursor.y + 18 + 60).toBeGreaterThan(400 - 8);
  const top = Number(tooltip()!.style.transform.match(/-?[\d.]+(?=px\))/)![0]);
  expect(top).toBeCloseTo(cursor.y - 60 - 14);
  expect(top + 60).toBeLessThanOrEqual(400 - 8);
});

test('brings out the keyboard cursor before Enter chooses anything when a press focused the map', async () => {
  await render();
  await act(async () => {
    frame().dispatchEvent(new MouseEvent('mousedown', {bubbles: true}));
    frame().focus();
  });
  expect(onHover).not.toHaveBeenCalled();
  await keys([{key: 'Enter'}]);
  expect(onPick).not.toHaveBeenCalled();
  expect(onHover).toHaveBeenLastCalledWith(keyed(8, 8));
  await keys([{key: 'Enter'}]);
  expect(onPick).toHaveBeenCalledWith(keyed(8, 8));
});

test('picks again under a resting mouse when the keyboard turns, zooms or fits the view', async () => {
  await render();
  await send(pointer('pointermove', 360, 250));
  const before = pointed(360, 250);
  expect(onHover).toHaveBeenLastCalledWith(before);
  await keys([{key: ']'}]);
  expect(lastView().rotation).toBe(1);
  expect(pointed(360, 250).cell).not.toEqual(before.cell);
  expect(onHover).toHaveBeenLastCalledWith(pointed(360, 250));
  await keys([{key: '+'}]);
  expect(onHover).toHaveBeenLastCalledWith(pointed(360, 250));
  onHover.mockClear();
  await keys([{key: 'Home'}]);
  expect(onHover).toHaveBeenCalledTimes(1);
  expect(onHover).toHaveBeenLastCalledWith(pointed(360, 250));
});

test('picks again under a resting mouse after a wheel zoom that the plot’s edge holds back', async () => {
  await render();
  // Dragged as far as it goes, the plot's corner holds the middle of the view
  await send(pointer('pointerdown', 300, 225), pointer('pointermove', -1700, 225), pointer('pointerup', -1700, 225));
  await send(pointer('pointermove', 120, 225));
  const before = pointed(120, 225);
  expect(onHover).toHaveBeenLastCalledWith(before);
  await send(wheel(120, 225, 60));
  // Zooming out around the mouse would carry the view past the corner, so other ground slides under the mouse
  expect(pointed(120, 225).point).not.toEqual(before.point);
  expect(onHover).toHaveBeenLastCalledWith(pointed(120, 225));
});

test('zooms around the mouse when Ctrl and the wheel take the map back from the keyboard', async () => {
  // The mouse rests over the map, and keyboard focus brings out the cursor on the selection near the plot's top corner
  await render({cursor: {x: 2, y: 2}});
  await send(pointer('pointermove', 520, 225));
  expect(onHover).toHaveBeenLastCalledWith(pointed(520, 225));
  await act(async () => frame().focus());
  expect(onHover).toHaveBeenLastCalledWith(keyed(2, 2));
  // Zoomed in with the keys, the plot outgrows the frame and the view follows the cursor
  await keys([{key: '+'}, {key: '+'}]);
  expect(screenBox(lastView(), SIZE, BOUNDS).top).toBeLessThan(0);
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Tile 3, 3');
  const zoomed = lastView();
  const under = unproject(zoomed, SIZE, 520, 225);
  // Ctrl and the wheel zoom in around the mouse, which keeps the ground under it, and the view no longer follows the
  // cursor, which is left near the top of the frame
  await send(wheel(520, 225, -120));
  expect(lastView().zoom).toBeCloseTo(zoomed.zoom * Math.exp(120 * 0.0022));
  expect(unproject(lastView(), SIZE, 520, 225).x).toBeCloseTo(under.x, 6);
  expect(unproject(lastView(), SIZE, 520, 225).y).toBeCloseTo(under.y, 6);
  expect(inside({x: 2, y: 2})).toBe(false);
  // The mouse leads again: the caller hears what it is over, and the cursor is no longer read out
  expect(onHover).toHaveBeenLastCalledWith(pointed(520, 225));
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('');
  // Enter brings the cursor back into the frame before it chooses that tile
  await keys([{key: 'Enter'}]);
  expect(onPick).not.toHaveBeenCalled();
  expect(onHover).toHaveBeenLastCalledWith(keyed(2, 2));
  expect(inside({x: 2, y: 2})).toBe(true);
  await keys([{key: 'Enter'}]);
  expect(onPick).toHaveBeenCalledWith(keyed(2, 2));
});

test('hands the map back to the mouse when Ctrl and the wheel cannot zoom in further, and leaves a fitted view fitted', async () => {
  // The fitted view is as close as this map zooms
  await render({cursor: {x: 2, y: 2}, maxZoom: fitBounds(SIZE, BOUNDS, 28, 0).zoom});
  const fitted = lastView();
  expect(control('Zoom in')).toBeDisabled();
  await act(async () => frame().focus());
  expect(onHover).toHaveBeenLastCalledWith(keyed(2, 2));
  // The mouse has not moved over the map, as when the page scrolled under it, when Ctrl and the wheel try to zoom in
  await send(wheel(520, 225, -120));
  expect(lastView()).toEqual(fitted);
  // The view did not move, yet the caller hears what the mouse is over, the tooltip moves beside the mouse, and the
  // cursor is no longer read out
  const hovered = pointed(520, 225);
  expect(onHover).toHaveBeenLastCalledWith(hovered);
  expect(tooltip()).toHaveTextContent(`About tile ${hovered.cell.x}, ${hovered.cell.y}`);
  const [left, top] = tooltip()!
    .style.transform.match(/-?[\d.]+(?=px)/g)!
    .map(Number);
  expect(left).toBeCloseTo(520 + 16);
  expect(top).toBeCloseTo(225 + 18);
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('');
  // The view still counts as fitted, so a resize fits it again
  measure({height: 450, width: 450});
  await act(async () => {
    window.dispatchEvent(new Event('resize'));
  });
  expect(lastView()).toEqual(fitBounds({height: 450, width: 450}, BOUNDS, 28, 0));
});

test('zooms around the mouse on one of the map’s buttons when Ctrl and the wheel take the map back from the keyboard, and hovers nothing', async () => {
  layOutButtons(COLUMN);
  await render();
  // Keyboard focus brings out the cursor, and the keys zoom in until the plot runs on under the buttons
  await act(async () => frame().focus());
  await keys([{key: '+'}, {key: '+'}]);
  expect(pickTarget(lastView(), SIZE, LAST_BUTTON.x, LAST_BUTTON.y, GRID)).not.toBeNull();
  // The mouse moves onto the last button, which counts as leaving the map, so the keyboard still leads
  await sendTo(control('Show the whole map'), pointer('pointermove', LAST_BUTTON.x, LAST_BUTTON.y));
  expect(onHover).toHaveBeenLastCalledWith(keyed(8, 8));
  expect(tooltip()).toHaveTextContent('About tile 8, 8');
  // Ctrl and the wheel there zoom in around the mouse and take the map back, so the cursor is no longer read out
  const zoomed = lastView();
  const under = unproject(zoomed, SIZE, LAST_BUTTON.x, LAST_BUTTON.y);
  onHover.mockClear();
  await sendTo(control('Show the whole map'), wheel(LAST_BUTTON.x, LAST_BUTTON.y, -120));
  expect(lastView().zoom).toBeCloseTo(zoomed.zoom * Math.exp(120 * 0.0022));
  expect(unproject(lastView(), SIZE, LAST_BUTTON.x, LAST_BUTTON.y).x).toBeCloseTo(under.x, 6);
  expect(unproject(lastView(), SIZE, LAST_BUTTON.x, LAST_BUTTON.y).y).toBeCloseTo(under.y, 6);
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('');
  // The mouse is over the button rather than the map, so the caller hears once that nothing is hovered, and not the
  // tile under the button, neither before the view moves nor after. No tooltip shows.
  expect(onHover.mock.calls).toEqual([[null]]);
  expect(tooltip()).toBeUndefined();
});

test('drops the hover when Ctrl and the wheel turn over one of the map’s buttons before the mouse is heard moving there', async () => {
  layOutButtons(COLUMN);
  await render();
  // Zoomed in with the keys, the plot runs on under the buttons, and the mouse rests over a tile left of them
  await keys([{key: '+'}, {key: '+'}]);
  expect(pickTarget(lastView(), SIZE, LAST_BUTTON.x, LAST_BUTTON.y, GRID)).not.toBeNull();
  await send(pointer('pointermove', 300, 225));
  expect(onHover).toHaveBeenLastCalledWith(pointed(300, 225));
  expect(tooltip()).toHaveTextContent('About tile');
  // The wheel turns over the last button before the map hears the mouse move onto it
  const zoomed = lastView();
  onHover.mockClear();
  await sendTo(control('Show the whole map'), wheel(LAST_BUTTON.x, LAST_BUTTON.y, -120));
  expect(lastView().zoom).toBeCloseTo(zoomed.zoom * Math.exp(120 * 0.0022));
  // The caller hears once that nothing is hovered, and the tooltip goes. Another turn there tells it nothing new.
  expect(onHover.mock.calls).toEqual([[null]]);
  expect(tooltip()).toBeUndefined();
  await sendTo(control('Show the whole map'), wheel(LAST_BUTTON.x, LAST_BUTTON.y, -120));
  expect(onHover.mock.calls).toEqual([[null]]);
});

test('zooms with a trackpad pinch in Safari over one of the map’s buttons, and hovers nothing under it', async () => {
  layOutButtons(COLUMN);
  await render();
  await keys([{key: '+'}, {key: '+'}]);
  expect(pickTarget(lastView(), SIZE, LAST_BUTTON.x, LAST_BUTTON.y, GRID)).not.toBeNull();
  // The mouse moves over a tile and on onto the last button, which counts as leaving the map
  await send(pointer('pointermove', 300, 225));
  await sendTo(control('Show the whole map'), pointer('pointermove', LAST_BUTTON.x, LAST_BUTTON.y));
  expect(onHover).toHaveBeenLastCalledWith(null);
  // The fingers spread a quarter further apart over the icon drawn on the button
  const zoomed = lastView();
  const under = unproject(zoomed, SIZE, LAST_BUTTON.x, LAST_BUTTON.y);
  onHover.mockClear();
  const pinch = [
    gesture('gesturestart', LAST_BUTTON.x, LAST_BUTTON.y, 1),
    gesture('gesturechange', LAST_BUTTON.x, LAST_BUTTON.y, 1.25),
  ];
  await sendTo(control('Show the whole map').querySelector('svg')!, ...pinch);
  // The map zooms around the pointer, and Safari leaves the page as it is
  expect(pinch.map((event) => event.defaultPrevented)).toEqual([true, true]);
  // The map zooms further than the fingers spread
  expect(lastView().zoom).toBeCloseTo(zoomed.zoom * 1.25 ** 1.5);
  expect(unproject(lastView(), SIZE, LAST_BUTTON.x, LAST_BUTTON.y).x).toBeCloseTo(under.x, 6);
  expect(unproject(lastView(), SIZE, LAST_BUTTON.x, LAST_BUTTON.y).y).toBeCloseTo(under.y, 6);
  // The caller hears nothing new: the tile under the button is not hovered, neither before the view moves nor after
  expect(onHover).not.toHaveBeenCalled();
  expect(tooltip()).toBeUndefined();
});

test('keeps the keyboard cursor in the frame when focus, a zoom or a turn would leave it outside', async () => {
  // The selection, where the keyboard cursor starts, is near the bottom corner of the plot
  await render({cursor: {x: 13, y: 13}});
  // Zoomed in on the top of the plot with the mouse, the frame no longer shows the selection
  await send(wheel(300, 40, -120), wheel(300, 40, -120), wheel(300, 40, -120));
  expect(inside({x: 13, y: 13})).toBe(false);
  await act(async () => frame().focus());
  expect(onHover).toHaveBeenLastCalledWith(keyed(13, 13));
  expect(inside({x: 13, y: 13})).toBe(true);
  // Zooming in on the middle of the view keeps the cursor in the frame too, and so does a turn, which swings a cursor
  // near the bottom of the frame out to the side
  await keys([{key: '+'}, {key: '+'}]);
  expect(inside({x: 13, y: 13})).toBe(true);
  await keys([{key: ']'}]);
  expect(inside({x: 13, y: 13})).toBe(true);
  // Enter chooses the tile the frame shows
  await keys([{key: 'Enter'}]);
  expect(onPick).toHaveBeenCalledWith(keyed(13, 13));
});

test('keeps a fitted view fitted when the keyboard cursor appears or the view turns, so a resize fits it again', async () => {
  // The selection, where the keyboard cursor starts, is the plot's left corner, close to the frame's edge
  await render({cursor: {x: 0, y: 15}});
  const fitted = lastView();
  await act(async () => frame().focus());
  expect(onHover).toHaveBeenLastCalledWith(keyed(0, 15));
  expect(lastView()).toEqual(fitted);
  // Two turns carry the cursor round to the plot's right corner, just as close to the frame's right edge. The view is
  // fitted for the new turn rather than turned about its middle, as raised and sunken tiles draw the plot off its middle.
  await keys([{key: ']'}, {key: ']'}]);
  expect(project(lastView(), SIZE, 0.5, 15.5).x).toBeGreaterThan(SIZE.width - 80);
  expect(lastView()).toEqual(fitBounds(SIZE, BOUNDS, 28, 2));
  expect(lastView()).not.toEqual({...fitted, rotation: 2});
  measure({height: 450, width: 450});
  await act(async () => {
    window.dispatchEvent(new Event('resize'));
  });
  expect(lastView()).toEqual(fitBounds({height: 450, width: 450}, BOUNDS, 28, 2));
});

test('fits the plot clear of the column of buttons, where the keyboard cursor reaches its right corner in place', async () => {
  layOutButtons(COLUMN);
  await render();
  const fitted = lastView();
  expect(fitted).toEqual(fitBounds(SIZE, BOUNDS, 28, 0, {bottom: 0, right: 48}));
  expect(screenBox(fitted, SIZE, BOUNDS).right).toBeLessThanOrEqual(SIZE.width - 48 - 28 + 1e-6);
  // The cursor starts in the middle and walks to the plot's right corner, next to the buttons
  await act(async () => frame().focus());
  await keys([
    ...Array.from({length: 7}, () => ({key: 'ArrowRight'})),
    ...Array.from({length: 8}, () => ({key: 'ArrowUp'})),
  ]);
  expect(onHover).toHaveBeenLastCalledWith(keyed(15, 0));
  // The whole plot already shows, so the view stays put, and the cursor's tile is drawn whole left of the buttons
  expect(lastView()).toEqual(fitted);
  expect(project(fitted, SIZE, 15.5, 0.5).x).toBeLessThanOrEqual(SIZE.width - 48 - fitted.zoom * Math.SQRT1_2);
  // Home after a zoom, and then a turn, fit the plot beside the buttons again
  await keys([{key: '+'}, {key: 'Home'}]);
  expect(lastView()).toEqual(fitted);
  await keys([{key: ']'}]);
  expect(lastView()).toEqual(fitBounds(SIZE, BOUNDS, 28, 1, {bottom: 0, right: 48}));
});

test('fits the plot above the row of buttons phones have, and keeps the keyboard cursor above them', async () => {
  const phone = {height: 292, width: 343};
  measure(phone);
  // A row along the bottom, as on phones: five 36px buttons 6px apart, 12px in from the frame's edges
  layOutButtons({height: 36, left: phone.width - 216, top: phone.height - 48, width: 204});
  await render();
  expect(lastView()).toEqual(fitBounds(phone, BOUNDS, 28, 0, {bottom: 48, right: 0}));
  // The keys zoom out around the middle of the part of the frame the buttons leave open, as far as the map goes
  const open = {x: phone.width / 2, y: (phone.height - 48) / 2};
  const middle = unproject(lastView(), phone, open.x, open.y);
  await keys([{key: '-'}, {key: '-'}, {key: '-'}]);
  expect(control('Zoom out')).toBeDisabled();
  expect(unproject(lastView(), phone, open.x, open.y).x).toBeCloseTo(middle.x);
  expect(unproject(lastView(), phone, open.x, open.y).y).toBeCloseTo(middle.y);
  // Dragged as far down as it goes, the plot's top corner holds the middle of the view, and its bottom corner lies
  // behind the buttons
  await send(pointer('pointerdown', 171, 146), pointer('pointermove', 171, 3000), pointer('pointerup', 171, 3000));
  expect(lastView()).toMatchObject({centerX: 0, centerY: 0});
  expect(project(lastView(), phone, 15.5, 15.5).y).toBeGreaterThan(phone.height - 48);
  // Enter brings out the keyboard cursor, which walks to the bottom corner
  await keys([
    {key: 'Enter'},
    ...Array.from({length: 7}, () => ({key: 'ArrowRight'})),
    ...Array.from({length: 7}, () => ({key: 'ArrowDown'})),
  ]);
  expect(onHover).toHaveBeenLastCalledWith(keyed(15, 15));
  // Its tile is drawn whole above the buttons, inside the frame
  const view = lastView();
  const at = project(view, phone, 15.5, 15.5);
  expect(at.y).toBeLessThanOrEqual(phone.height - 48 - (view.zoom * Math.SQRT1_2) / 2);
  expect(at.y).toBeGreaterThanOrEqual(0);
  expect(at.x).toBeGreaterThanOrEqual(0);
  expect(at.x).toBeLessThanOrEqual(phone.width);
});

test.each([
  {buttons: null, inset: NO_INSET, layout: 'in a frame whose buttons take none of it', size: SIZE},
  {buttons: COLUMN, inset: {bottom: 0, right: 48}, layout: 'clear of the column of buttons desktops have', size: SIZE},
  // A phone held sideways, 568 by 320, leaves a frame only 260 tall with the row of buttons along its bottom
  {
    buttons: {height: 36, left: 294, top: 212, width: 204},
    inset: {bottom: 48, right: 0},
    layout: 'above the row of buttons in the short frame of a phone held sideways',
    size: {height: 260, width: 510},
  },
])(
  'fits the plot $layout, lets the player zoom out a little further, and fits it there again after a turn or Home',
  async ({buttons, inset, size}) => {
    measure(size);
    if (buttons) layOutButtons(buttons);
    await render();
    // The limit on zooming out leaves the fit as it is, so Zoom out is on offer from the start
    expect(lastView()).toEqual(fitBounds(size, BOUNDS, 28, 0, inset));
    expect(control('Zoom out')).toBeEnabled();
    await keys([{key: ']'}]);
    expect(lastView()).toEqual(fitBounds(size, BOUNDS, 28, 1, inset));
    // The keys zoom out around the middle of the part of the frame the buttons leave open, and stop a little past the
    // fit to it
    const open = openPart(size, inset);
    const middle = unproject(lastView(), size, open.width / 2, open.height / 2);
    await keys([{key: '-'}, {key: '-'}]);
    expect(lastView().zoom).toBeLessThan(fitBounds(size, BOUNDS, 28, 1, inset).zoom);
    expect(lastView().zoom).toBeCloseTo(fitBounds(size, BOUNDS, 16, 1, inset).zoom * 0.8);
    expect(control('Zoom out')).toBeDisabled();
    expect(unproject(lastView(), size, open.width / 2, open.height / 2).x).toBeCloseTo(middle.x);
    expect(unproject(lastView(), size, open.width / 2, open.height / 2).y).toBeCloseTo(middle.y);
    await keys([{key: 'Home'}]);
    expect(lastView()).toEqual(fitBounds(size, BOUNDS, 28, 1, inset));
    expect(control('Zoom out')).toBeEnabled();
  },
);

test('takes vertical swipes from the page once part of the plot lies under the row of buttons phones have', async () => {
  const phone = {height: 292, width: 343};
  measure(phone);
  layOutButtons({height: 36, left: phone.width - 216, top: phone.height - 48, width: 204});
  await render();
  const open = openPart(phone, {bottom: 48, right: 0});
  // Fitted above the buttons, the whole plot shows, so a vertical swipe scrolls the page
  expect(screenBox(lastView(), phone, BOUNDS).bottom).toBeLessThanOrEqual(open.height);
  expect(touchAction()).toBe('pan-y');
  // Two fingers spread apart near the top of the frame. The top of the plot stays in view and its bottom corner slides
  // under the buttons, though not past the bottom of the frame.
  await send(
    pointer('pointerdown', 151, 40, 'touch', 1),
    pointer('pointerdown', 191, 40, 'touch', 2),
    pointer('pointermove', 143, 40, 'touch', 1),
    pointer('pointermove', 199, 40, 'touch', 2),
    pointer('pointerup', 143, 40, 'touch', 1),
    pointer('pointerup', 199, 40, 'touch', 2),
  );
  const box = screenBox(lastView(), phone, BOUNDS);
  expect(box.top).toBeGreaterThanOrEqual(0);
  expect(box.bottom).toBeGreaterThan(open.height + 1);
  expect(box.bottom).toBeLessThan(phone.height);
  // The map takes vertical swipes then, so one can bring the plot back out from under the buttons
  expect(touchAction()).toBe('none');
  // Once the whole plot shows above the buttons again, vertical swipes go back to the page
  await act(async () => control('Show the whole map').click());
  expect(touchAction()).toBe('pan-y');
});

test('moves the keyboard cursor smoothly while the frame narrows under a view the player zoomed', async () => {
  const wide = {height: 450, width: 900};
  measure(wide);
  // The selection, where the keyboard cursor starts, is the plot's left corner
  await render({cursor: {x: 0, y: 15}});
  // Ctrl and the wheel zoom out a little in the middle of the frame, so a resize no longer fits the view
  await send(wheel(450, 225, 23));
  await act(async () => frame().focus());
  expect(onHover).toHaveBeenLastCalledWith(keyed(0, 15));
  // The frame narrows a pixel at a time, as when the window is dragged narrower, until the plot no longer fits in it
  const widths = Array.from({length: 301}, (_, index) => wide.width - index);
  const drawn: ScreenPoint[] = [];
  await widths.reduce(
    (previous, width) =>
      previous.then(async () => {
        measure({height: wide.height, width});
        await act(async () => {
          window.dispatchEvent(new Event('resize'));
        });
        drawn.push(project(lastView(), {height: wide.height, width}, 0.5, 15.5));
      }),
    Promise.resolve(),
  );
  const box = screenBox(lastView(), {height: wide.height, width: 600}, BOUNDS);
  expect(box.right - box.left).toBeGreaterThan(600);
  // The cursor never jumps, and never leaves the frame
  const steps = drawn.slice(1).map((at, index) => Math.abs(at.x - drawn[index].x));
  expect(Math.max(...steps)).toBeLessThanOrEqual(3);
  const outside = drawn.filter((at, index) => at.x < 0 || at.x > widths[index] || at.y < 0 || at.y > wide.height);
  expect(outside).toEqual([]);
});

test('brings out the keyboard cursor inside a frame taller than wide, where the plot’s edge holds back a pan', async () => {
  const tall = {height: 560, width: 506};
  measure(tall);
  await render({cursor: {x: 0, y: 14}});
  // Dragged as far down as it goes, the plot's top corner holds the middle of the view, and the mouse zooms in there
  await send(pointer('pointerdown', 253, 280), pointer('pointermove', 253, 3000), pointer('pointerup', 253, 3000));
  await send(wheel(253, 280, -120), wheel(253, 280, -120), wheel(253, 280, -120));
  expect(lastView()).toMatchObject({centerX: 0, centerY: 0});
  expect(inside({x: 0, y: 14}, tall)).toBe(false);
  // Enter brings out the cursor where the frame shows it, and then chooses that tile
  await keys([{key: 'Enter'}]);
  expect(onPick).not.toHaveBeenCalled();
  expect(inside({x: 0, y: 14}, tall)).toBe(true);
  await keys([{key: 'Enter'}]);
  expect(onPick).toHaveBeenCalledWith(keyed(0, 14));
});

test('brings the keyboard cursor into the frame and reads it out when the selection moves it, as Escape does', async () => {
  // The cursor starts on the selection, and stays where it is when placing begins and the map stops following one
  await render({cursor: {x: 2, y: 2}});
  await act(async () => frame().focus());
  await render({cursor: undefined});
  // Zoomed in, the player moves the cursor well away from the selection, and the view follows it
  await keys([
    ...Array.from({length: 4}, () => ({key: '+'})),
    ...Array.from({length: 10}, () => ({key: 'ArrowRight'})),
  ]);
  expect(onHover).toHaveBeenLastCalledWith(keyed(12, 2));
  expect(inside({x: 2, y: 2})).toBe(false);
  // Escape stops placing, and the map follows the selection again
  await render({cursor: {x: 2, y: 2}});
  expect(onHover).toHaveBeenLastCalledWith(keyed(2, 2));
  expect(inside({x: 2, y: 2})).toBe(true);
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Tile 3, 3');
});

test('zooms by every step of a burst of wheel events', async () => {
  await render();
  const before = lastView();
  await send(wheel(300, 225, -50), wheel(300, 225, -50));
  expect(lastView().zoom).toBeCloseTo(before.zoom * Math.exp(50 * 0.0022) ** 2);
});

test('zooms further than the fingers spread on a trackpad pinch, around the pointer', async () => {
  await render();
  const before = lastView();
  const under = unproject(before, SIZE, 300, 225);
  // The fingers spread by a fifth: e to the power of 0.2
  await send(trackpadPinch(300, 225, -12), trackpadPinch(300, 225, -8));
  expect(lastView().zoom).toBeCloseTo(before.zoom * Math.exp(0.2 * 1.5));
  expect(unproject(lastView(), SIZE, 300, 225).x).toBeCloseTo(under.x, 6);
  expect(unproject(lastView(), SIZE, 300, 225).y).toBeCloseTo(under.y, 6);
});

test('chooses a tall building in the back row from a tap on its wall drawn over the background', async () => {
  mockRuntime.boxes = [{base: 0, id: 41, size: 2, top: 1.4, x: 7, y: 0}];
  await render({objectPicking: true});
  const wall = project(lastView(), SIZE, 8, 0.2, 1.3);
  // No tile lies under that part of the building
  expect(pickTarget(lastView(), SIZE, wall.x, wall.y, GRID)).toBeNull();
  await send(pointer('pointerdown', wall.x, wall.y, 'touch'), pointer('pointerup', wall.x, wall.y, 'touch'));
  expect(onPick).toHaveBeenCalledWith({
    cell: {x: 7, y: 0},
    input: 'touch',
    objectId: 41,
    point: {h: 0, x: 8, y: 1},
    shift: false,
    source: 'pointer',
  });
});

test('offers another try when the 3D code fails to load, and keeps keyboard focus on the map', async () => {
  // Loaded afresh, the 3D code fails the first time as it would on a dropped connection
  jest.resetModules();
  mockRuntime.failures = 1;
  await render();
  expect(container).toHaveTextContent('The map could not load. Check your connection and try again.');
  expect(container).not.toHaveTextContent('This browser cannot draw the 3D map');
  expect(mockRuntime.engines).toBe(0);
  // A keyboard user presses Enter on the button, which the browser turns into a click
  const retry = button('Try again');
  await act(async () => {
    retry.focus();
    retry.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key: 'Enter'}));
    retry.click();
  });
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
  expect(container).not.toHaveTextContent('The map could not load');
  expect(mockRuntime.engines).toBe(1);
  expect(mockRuntime.data).toEqual([FIRST]);
  // The button went away with the notice, and focus went to the map rather than to the page, with the keyboard cursor
  expect(document.activeElement).toBe(frame());
  expect(onHover).toHaveBeenLastCalledWith(keyed(8, 8));
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('Tile 9, 9');
});

test('draws the map again on a new canvas after the drawing context is lost, with focus on the map', async () => {
  await render();
  jest.useFakeTimers();
  await act(async () => {
    container.querySelector('canvas')!.dispatchEvent(new Event('webglcontextlost'));
    jest.advanceTimersByTime(2500);
  });
  jest.useRealTimers();
  expect(container).toHaveTextContent('The map stopped drawing.');
  // A mouse click, which hands focus to the map without the keyboard cursor
  const redraw = button('Draw again');
  await act(async () => {
    redraw.dispatchEvent(new MouseEvent('mousedown', {bubbles: true, cancelable: true}));
    redraw.focus();
    redraw.click();
  });
  expect(container).not.toHaveTextContent('The map stopped drawing');
  expect(mockRuntime.engines).toBe(2);
  expect(document.activeElement).toBe(frame());
  expect(onHover).not.toHaveBeenCalled();
  expect(tooltip()).toBeUndefined();
});

test('opens another plot in the same renderer, fitted afresh with nothing hovered', async () => {
  await render();
  await act(async () => frame().focus());
  await keys([{key: ']'}, {key: 'ArrowRight'}]);
  expect(onHover).toHaveBeenLastCalledWith(expect.objectContaining({source: 'keyboard'}));
  const next = plot(2);
  await render({data: next, viewKey: 'plot:2'});
  // The renderer stays and draws the new plot, fitted again but still turned the way the player turned it
  expect(mockRuntime.engines).toBe(1);
  expect(mockRuntime.data[mockRuntime.data.length - 1]).toBe(next);
  expect(lastView()).toEqual(fitBounds(SIZE, BOUNDS, 28, 1));
  // Nothing is hovered or read out, and the keyboard cursor waits for a key
  expect(onHover).toHaveBeenLastCalledWith(null);
  expect(tooltip()).toBeUndefined();
  expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('');
  await keys([{key: 'Enter'}]);
  expect(onPick).not.toHaveBeenCalled();
  expect(onHover).toHaveBeenLastCalledWith(keyed(8, 8));
});

test('passes Shift along with a click and with Enter', async () => {
  await render();
  await send(pointer('pointerdown', 300, 225), pointer('pointerup', 300, 225, 'mouse', 1, {shiftKey: true}));
  expect(onPick).toHaveBeenLastCalledWith({...pointed(300, 225), shift: true});
  const {cell} = pointed(300, 225);
  // Enter first brings out the keyboard cursor, on the tile that was clicked
  await keys([{key: 'Enter'}, {key: 'Enter', shiftKey: true}]);
  expect(onPick).toHaveBeenLastCalledWith(keyed(cell.x, cell.y, true));
  await keys([{key: 'Enter'}]);
  expect(onPick).toHaveBeenLastCalledWith(keyed(cell.x, cell.y));
});

test('draws over the plot with a drag while asked to or with Shift held, and pans otherwise', async () => {
  const onDraw = jest.fn();
  const drag = (shiftKey = false) => [
    pointer('pointerdown', 300, 225, 'mouse', 1, {shiftKey}),
    pointer('pointermove', 340, 225, 'mouse', 1, {shiftKey}),
    pointer('pointerup', 360, 225, 'mouse', 1, {shiftKey}),
  ];
  await render({onDraw});
  await send(...drag());
  expect(onDraw).not.toHaveBeenCalled();
  await render({onDraw, viewKey: 'plot:2'});
  await send(...drag(true));
  expect(onDraw).toHaveBeenCalledTimes(2);
  const [[moving, early], [ended, done]] = onDraw.mock.calls;
  expect([early, done]).toEqual([false, true]);
  expect(ended.from).toEqual(moving.from);
  expect(ended.to).not.toEqual(moving.to);
  // A drag that draws chooses nothing where it began or ended
  expect(onPick).not.toHaveBeenCalled();
  await render({drawing: true, onDraw, viewKey: 'plot:2'});
  await send(...drag());
  expect(onDraw).toHaveBeenCalledTimes(4);
});

test('gives up a drawing once a second finger joins, so a pinch adds nothing', async () => {
  const onDraw = jest.fn();
  await render({drawing: true, onDraw});
  await send(
    pointer('pointerdown', 300, 225, 'touch', 1),
    pointer('pointermove', 340, 225, 'touch', 1),
    pointer('pointerdown', 200, 200, 'touch', 2),
    pointer('pointerup', 340, 225, 'touch', 1),
    pointer('pointerup', 200, 200, 'touch', 2),
  );
  expect(onDraw).toHaveBeenLastCalledWith(null, false);
  expect(onDraw.mock.calls.every(([, done]) => !done)).toBe(true);
});

test('reads out what is under the keyboard cursor again once something is being placed there', async () => {
  await render();
  await act(async () => frame().focus());
  const live = () => container.querySelector('[aria-live="polite"]');
  expect(live()).toHaveTextContent('Tile 9, 9');
  await render({describe: (cell) => `Tile ${cell.x + 1}, ${cell.y + 1}. House fits here`});
  expect(live()).toHaveTextContent('Tile 9, 9. House fits here');
});

test('puts down what is being placed on a right click, and leaves a long press and an idle map alone', async () => {
  const onCancel = jest.fn();
  const menu = () => new MouseEvent('contextmenu', {bubbles: true, button: 2, cancelable: true});
  await render({marks: {...MARKS, mode: 'place'}, onCancel});
  const clicked = menu();
  await send(pointer('pointerdown', 300, 225, 'mouse', 1, {button: 2}), clicked);
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(clicked.defaultPrevented).toBe(true);
  // A long press by a finger asks for the same menu, and puts nothing down
  const held = menu();
  await send(pointer('pointerdown', 300, 225, 'touch'), held, pointer('pointerup', 300, 225, 'touch'));
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(held.defaultPrevented).toBe(false);
  // With nothing being placed, the right button keeps the browser's menu
  await render({onCancel});
  const idle = menu();
  await send(pointer('pointerdown', 300, 225, 'mouse', 1, {button: 2}), idle);
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(idle.defaultPrevented).toBe(false);
});

test('shows a pin’s buttons beside what is pinned, and lets a finger carry it by a handle large enough to hold', async () => {
  jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(120);
  jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40);
  const onCarry = jest.fn();
  const pin = {
    content: <button type="button">Build</button>,
    height: 1.1,
    label: 'Place the house',
    rect: {d: 2, w: 2, x: 7, y: 7},
  };
  await render({onCarry, pin});
  const bubble = container.querySelector<HTMLElement>('[role="group"][aria-label="Place the house"]')!;
  const handle = container.querySelector<HTMLElement>('[data-map-handle]')!;
  const box = screenBox(lastView(), SIZE, {maxH: 1.1, maxX: 9, maxY: 9, minH: 0, minX: 7, minY: 7});
  // Pointers report whole pixels
  const middle = {x: Math.round((box.left + box.right) / 2), y: Math.round((box.top + box.bottom) / 2)};
  // The buttons sit above the footprint, centred over it
  const [left, top] = bubble.style.transform.match(/-?[\d.]+(?=px)/g)!.map(Number);
  expect(Math.abs(left + 60 - middle.x)).toBeLessThanOrEqual(1);
  expect(top + 40).toBeLessThanOrEqual(box.top);
  expect(top).toBeGreaterThanOrEqual(8);
  // The handle covers the footprint and is never smaller than a fingertip
  const held = {
    height: parseFloat(handle.style.height),
    left: parseFloat(handle.style.left),
    top: parseFloat(handle.style.top),
    width: parseFloat(handle.style.width),
  };
  expect(held.width).toBeGreaterThanOrEqual(64);
  expect(held.height).toBeGreaterThanOrEqual(64);
  expect(held.left).toBeLessThanOrEqual(Math.ceil(box.left));
  expect(held.left + held.width).toBeGreaterThanOrEqual(Math.floor(box.right));
  // A finger on the handle carries the pin over the ground, and the map stays where it is
  const fitted = lastView();
  await sendTo(
    handle,
    pointer('pointerdown', middle.x, middle.y, 'touch'),
    pointer('pointermove', middle.x + 60, middle.y, 'touch'),
  );
  const under = unproject(lastView(), SIZE, middle.x + 60, middle.y);
  expect(onCarry).toHaveBeenLastCalledWith({
    cell: {x: Math.floor(under.x), y: Math.floor(under.y)},
    input: 'touch',
    objectId: null,
    point: {h: 0, x: under.x, y: under.y},
    shift: false,
    source: 'pointer',
  });
  expect(lastView()).toEqual(fitted);
  // Lifting the finger lets go, and chooses nothing
  await sendTo(handle, pointer('pointerup', middle.x + 60, middle.y, 'touch'));
  expect(onCarry).toHaveBeenLastCalledWith(null);
  expect(onPick).not.toHaveBeenCalled();
  // A press on the pin's own buttons is theirs alone
  await sendTo(
    button('Build'),
    pointer('pointerdown', middle.x, top + 20, 'touch'),
    pointer('pointerup', middle.x, top + 20, 'touch'),
  );
  expect(onPick).not.toHaveBeenCalled();
  // A mouse already moves what is being placed by hovering, so its drag from the same place moves the map
  onCarry.mockClear();
  await sendTo(
    handle,
    pointer('pointerdown', middle.x, middle.y),
    pointer('pointermove', middle.x + 60, middle.y),
    pointer('pointerup', middle.x + 60, middle.y),
  );
  expect(onCarry).not.toHaveBeenCalled();
  expect(lastView()).not.toEqual(fitted);
});

test('puts a pin’s buttons under what is pinned where the bar over the map leaves no room above it', async () => {
  jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(120);
  jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(40);
  const pin = {
    content: <button type="button">Build</button>,
    height: 1.1,
    label: 'Place the house',
    rect: {d: 2, w: 2, x: 0, y: 0},
  };
  // The plot's back corner is drawn at the top of the frame, under a bar that covers the frame's top left
  await render({avoid: {height: 200, width: SIZE.width}, pin});
  const bubble = container.querySelector<HTMLElement>('[role="group"][aria-label="Place the house"]')!;
  const box = screenBox(lastView(), SIZE, {maxH: 1.1, maxX: 2, maxY: 2, minH: 0, minX: 0, minY: 0});
  const top = Number(bubble.style.transform.match(/-?[\d.]+(?=px\))/)![0]);
  expect(box.top - 40 - 10).toBeLessThan(208);
  expect(top).toBeGreaterThanOrEqual(208);
  expect(top).toBeGreaterThanOrEqual(Math.floor(box.bottom));
});

test('shows a compass and marks the map’s four sides with its letters, for the eye only, and turns both with the view', async () => {
  layOutButtons(COLUMN);
  await render({compass: true});
  // The letters keep to the part of the frame the column of buttons leaves open
  const open = openPart(SIZE, {bottom: 0, right: 48});
  SIDES.forEach((side) => {
    const letter = sideLetter(side)!;
    expect(letter.style.transform).toBe(placedAt(sidePlace(side, open)));
    expect(letter.getAttribute('aria-hidden')).toBe('true');
  });
  // The compass lies flat on the ground: its N stands up and to the right, as the plot's north side does, with S
  // across from it, and the needle's gold half points at the N
  expect(compassPlate()!.getAttribute('aria-hidden')).toBe('true');
  expect(compassLetter('north').x).toBeGreaterThan(0);
  expect(compassLetter('north').y).toBeLessThan(0);
  expect(compassLetter('south')).toEqual({x: -compassLetter('north').x, y: -compassLetter('north').y});
  expect(compassLetter('east').x).toBeGreaterThan(0);
  expect(compassLetter('east').y).toBeGreaterThan(0);
  expect(needlePoint().x / needlePoint().y).toBeCloseTo(compassLetter('north').x / compassLetter('north').y);
  expect(needlePoint().x).toBeGreaterThan(0);
  // A quarter turn carries north from the right of the plot to its left, on the plot and on the compass
  const before = sidePlace('north', open);
  await keys([{key: ']'}]);
  const after = sidePlace('north', open);
  expect(after.x).toBeLessThan(before.x - 100);
  expect(sideLetter('north')!.style.transform).toBe(placedAt(after));
  expect(compassLetter('north').x).toBeLessThan(0);
  expect(compassLetter('north').y).toBeLessThan(0);
  expect(needlePoint().x).toBeLessThan(0);
  // Far in on the middle of the plot no side is in the frame, so none is marked, and the compass still shows north
  await keys(Array.from({length: 8}, () => ({key: '+'})));
  expect(sidesMarked()).toEqual([]);
  expect(compassLetter('north').x).toBeLessThan(0);
  await keys([{key: 'Home'}]);
  expect(sidesMarked()).toEqual(SIDES);
});

test('shows no compass and marks no side on a map that was not asked for them, or that could not be drawn', async () => {
  await render();
  expect(sidesMarked()).toEqual([]);
  expect(compassPlate()).toBeNull();
  await render({compass: true});
  expect(sidesMarked()).toEqual(SIDES);
  expect(compassPlate()).not.toBeNull();
  // The drawing stops, and the compass and the letters go with it
  jest.useFakeTimers();
  await act(async () => {
    container.querySelector('canvas')!.dispatchEvent(new Event('webglcontextlost'));
    jest.advanceTimersByTime(2500);
  });
  jest.useRealTimers();
  expect(container).toHaveTextContent('The map stopped drawing.');
  expect(sidesMarked()).toEqual([]);
  expect(compassPlate()).toBeNull();
});
