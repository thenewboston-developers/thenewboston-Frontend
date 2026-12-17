import {act, ComponentProps} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesFlight, TribesPlot, TribesState} from 'types/tribes';

import {testState} from '../testState';
import {palette} from '../theme';

import {INK} from './Board';
import WorldMap from './index';
import {cellAt, fitView, FlatView, toScreen, toWorld} from './view';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const COLUMNS = 72;
const ROWS = 36;

let container: HTMLDivElement;
let root: Root;
// The size the map's frame measures, as jsdom lays nothing out
let size = {height: 400, width: 800};

// A world of sea with a block of land in the middle. The viewer's country holds three by three plots of it, around
// its capital at column 31, row 13, unless `east` moves it ten columns east.
const world = (east = false): TribesState => {
  const plots: TribesPlot[] = [];
  const left = east ? 40 : 30;
  for (let y = 0; y < ROWS; y += 1) {
    for (let x = 0; x < COLUMNS; x += 1) {
      const land = x >= 20 && x < 50 && y >= 8 && y < 28;
      const own = x >= left && x < left + 3 && y >= 12 && y < 15;
      plots.push({
        buildings: [],
        id: y * COLUMNS + x + 1,
        price: 0,
        terrain: land ? 'land' : 'sea',
        tribe_id: own ? 1 : null,
        x,
        y,
      });
    }
  }
  return {...testState(), plots};
};

const idAt = (x: number, y: number) => y * COLUMNS + x + 1;
// The same world with the given plots handed to India, the second country
const withIndia = (cells: [number, number][], state = world()) => {
  const ids = cells.map(([x, y]) => idAt(x, y));
  return {...state, plots: state.plots.map((plot) => (ids.includes(plot.id) ? {...plot, tribe_id: 2} : plot))};
};
const button = (name: string) => container.querySelector(`button[aria-label="${name}"]`) as HTMLButtonElement;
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
const frame = () => container.querySelector('[aria-label="World map"]') as HTMLElement;
// The houses drawn on built plots, as one path
const houses = () => frame().querySelector('path[fill="#fbf6e8"]:not([data-capital])')!.getAttribute('d')!;
// A country's name over the map: the middle of the edge it is held by, in pixels, whether that is its upper edge, as
// for a name below its capital, and whether it is faded
const nameOf = (country: string) => {
  const element = Array.from(frame().querySelectorAll<HTMLElement>('div')).find(
    (entry) => entry.style.transform && entry.textContent === country,
  );
  if (!element) return undefined;
  const [x, y] = element.style.transform.match(/-?[\d.]+(?=px)/g)!.map(Number);
  return {below: !element.style.transform.includes('-100%'), faded: element.style.opacity === '0.25', x, y};
};
// The stars drawn on capitals, as one path: the viewer's own country's, or every other country's
const stars = (kind: 'other' | 'own') => frame().querySelector(`path[data-capital="${kind}"]`)!.getAttribute('d')!;
// The sample drawn beside an entry of the map's key
const swatch = (entry: string) =>
  Array.from(container.querySelectorAll('[aria-label="Map key"] > span')).find((key) => key.textContent === entry)
    ?.firstElementChild;
// What the screen reader hears from the keyboard cursor
const live = () => container.querySelector('[aria-live="polite"]') as HTMLElement;
// The outline drawn under the mouse
const outline = () => {
  const rect = frame().querySelector('rect[fill-opacity="0.16"]');
  return rect && {x: Number(rect.getAttribute('x')), y: Number(rect.getAttribute('y'))};
};
const tooltip = () => frame().querySelector('strong')?.parentElement as HTMLElement | undefined;
// The view the map draws, read back from the transform on the world
const view = (): FlatView => {
  const [tx, ty, zoom] = frame()
    .querySelector('svg > g')!
    .getAttribute('transform')!
    .match(/-?[\d.]+(e-?\d+)?/g)!
    .map(Number);
  return {x: (size.width / 2 - tx) / zoom, y: (size.height / 2 - ty) / zoom, zoom};
};
const touchAction = () => cssOf(frame(), 'touch-action');

const press = async (key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key, ...init});
  await act(async () => {
    frame().dispatchEvent(event);
  });
  return event;
};
// Presses a key again and again, each time after the map has redrawn from the last press
const pressTimes = (key: string, times: number) =>
  Array.from({length: times}).reduce<Promise<unknown>>((pressed) => pressed.then(() => press(key)), Promise.resolve());
// jsdom has no pointer events of its own. React needs only the event's name, its position and these two fields. Each
// finger of a touch has an id of its own. The event goes to the world unless `target` is another part of the map, such
// as one of its buttons.
const pointer = async (
  type: string,
  x: number,
  y: number,
  pointerType = 'mouse',
  pointerId = 1,
  target: Element = frame().querySelector('svg')!,
) => {
  const event = new MouseEvent(type, {bubbles: true, button: 0, cancelable: true, clientX: x, clientY: y});
  Object.defineProperties(event, {pointerId: {value: pointerId}, pointerType: {value: pointerType}});
  await act(async () => {
    target.dispatchEvent(event);
  });
};
// Safari reports a pinch on a trackpad as gesture events of its own, with the spread since the pinch began as `scale`.
// jsdom has none, so a mouse event at the pointer carries the spread.
const gesture = (type: string, x: number, y: number, scale: number) => {
  const event = new MouseEvent(type, {bubbles: true, cancelable: true, clientX: x, clientY: y});
  Object.defineProperty(event, 'scale', {value: scale});
  return event;
};
const render = async (props: Partial<ComponentProps<typeof WorldMap>> = {}, state = world()) =>
  act(async () => root.render(<WorldMap state={state} tribe={state.tribes[0]} {...props} />));
const resize = async (height: number, width: number) => {
  size = {height, width};
  await act(async () => {
    window.dispatchEvent(new Event('resize'));
  });
};
// A trackpad pinch everywhere but in Safari: wheel steps with Ctrl set though no key is down, which add up to 100 each
// time the fingers spread by a factor of e
const trackpadPinch = (x: number, y: number, deltaY: number) =>
  new WheelEvent('wheel', {bubbles: true, cancelable: true, clientX: x, clientY: y, ctrlKey: true, deltaY});
// Ctrl and the wheel. The key goes down first, which is what tells the wheel from a trackpad pinch.
const wheel = (x: number, y: number, deltaY = -40) => {
  document.dispatchEvent(new KeyboardEvent('keydown', {ctrlKey: true, key: 'Control'}));
  return trackpadPinch(x, y, deltaY);
};
// jsdom lays nothing out. This lays the map's buttons out as the page does, in a column of three 36 pixel buttons 12
// pixels in from the top right corner of the frame, and leaves every other element without a place or a size. A row
// lays the same buttons out side by side 12 pixels in from the bottom right corner instead, as phones do with the
// plot map's buttons.
const layOutButtons = (layout: 'column' | 'row' = 'column') => {
  const buttons = (element: HTMLElement) => element.firstElementChild?.getAttribute('aria-label') === 'Zoom in';
  const measure = (property: 'offsetHeight' | 'offsetLeft' | 'offsetTop' | 'offsetWidth', value: () => number) =>
    jest.spyOn(HTMLElement.prototype, property, 'get').mockImplementation(function measured(this: HTMLElement) {
      return buttons(this) ? value() : 0;
    });
  jest.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockImplementation(function placed(this: HTMLElement) {
    return buttons(this) ? this.parentElement : null;
  });
  const long = 3 * 36 + 2 * 6;
  const width = layout === 'row' ? long : 36;
  const height = layout === 'row' ? 36 : long;
  measure('offsetHeight', () => height);
  measure('offsetLeft', () => size.width - 12 - width);
  measure('offsetTop', () => (layout === 'row' ? size.height - 12 - height : 12));
  measure('offsetWidth', () => width);
};

beforeEach(() => {
  size = {height: 400, width: 800};
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(
    () =>
      ({
        bottom: size.height,
        height: size.height,
        left: 0,
        right: size.width,
        toJSON: () => ({}),
        top: 0,
        width: size.width,
        x: 0,
        y: 0,
      }) as DOMRect,
  );
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
});

test('the countdown updates without looking up plots again when only time changes', async () => {
  const state = world();
  const now = Date.parse(state.server_time);
  state.attacks = [
    {
      id: 42,
      attacker_id: 2,
      lands_at: new Date(now + 120000).toISOString(),
      status: 'in_flight',
      target_item: 'farm',
      target_plot_id: idAt(31, 13),
      target_tribe_id: 1,
    } as TribesFlight,
  ];
  await render({now}, state);
  expect(container).toHaveTextContent('2m until landing');
  const lookup = jest.spyOn(state.plots, 'find');
  await render({now: now + 60000}, state);
  expect(container).toHaveTextContent('1m until landing');
  expect(lookup).not.toHaveBeenCalled();
  await render({now: now + 60000, selectedId: idAt(31, 13)}, state);
  expect(lookup).toHaveBeenCalled();
});

test('leaves vertical swipes to the page while every row of the world is in view', async () => {
  await render();
  expect(touchAction()).toBe('pan-y');
  await act(async () => button('Zoom in').click());
  expect(touchAction()).toBe('none');
  await act(async () => button('Show the whole world').click());
  expect(touchAction()).toBe('pan-y');
});

test('on a phone, the map takes vertical swipes back once a pinch leaves rows cut off', async () => {
  size = {height: 300, width: 343};
  await render();
  expect(touchAction()).toBe('pan-y');
  // Two fingers spread an eighth further apart and drift 40 pixels down together
  await pointer('pointerdown', 150, 120, 'touch', 1);
  await pointer('pointerdown', 190, 160, 'touch', 2);
  await pointer('pointermove', 147.5, 157.5, 'touch', 1);
  await pointer('pointermove', 192.5, 202.5, 'touch', 2);
  await pointer('pointerup', 147.5, 157.5, 'touch', 1);
  await pointer('pointerup', 192.5, 202.5, 'touch', 2);
  // The world is now an eighth taller than the frame and rests against its top, where the drift left it, so about four
  // rows at the bottom are cut off
  expect(ROWS * view().zoom).toBeCloseTo(300 * 1.125);
  expect(toScreen(view(), size, 0, 0).y).toBeCloseTo(0);
  expect(toScreen(view(), size, 0, ROWS).y).toBeGreaterThan(300 + 20);
  expect(touchAction()).toBe('none');
});

test('with its buttons in a row along the bottom, the map takes vertical swipes once rows lie under them', async () => {
  // The world map keeps its buttons in a column at the right, which hides no rows. A row of them along the bottom
  // covers the last 48 pixels of the frame.
  layOutButtons('row');
  await render();
  // The whole world fits above the buttons
  expect(toScreen(view(), size, 0, ROWS).y).toBeLessThanOrEqual(400 - 48);
  expect(touchAction()).toBe('pan-y');
  // Ctrl and the wheel at the top of the frame zoom in a little. The top row stays in view and the last rows slide
  // under the buttons, though not past the bottom of the frame.
  await act(async () => {
    frame().dispatchEvent(wheel(400, 0));
  });
  expect(toScreen(view(), size, 0, 0).y).toBeGreaterThanOrEqual(0);
  expect(toScreen(view(), size, 0, ROWS).y).toBeGreaterThan(400 - 48 + 4);
  expect(toScreen(view(), size, 0, ROWS).y).toBeLessThan(400);
  expect(touchAction()).toBe('none');
});

test('a preview map leaves every touch to the page', async () => {
  await render({compact: true});
  expect(touchAction()).toBe('auto');
});

test('a preview map keeps its fitted view under the keyboard, so a resize fits it again', async () => {
  // The cursor starts on the selected plot in the top row, which a map that can move would pull 18 pixels down
  await render({compact: true, selectedId: idAt(31, 0)});
  const fitted = view();
  await act(async () => frame().focus());
  await press('ArrowRight');
  expect(live()).toHaveTextContent('Sea (33, 1): Unclaimed');
  expect(view()).toEqual(fitted);
  await resize(400, 700);
  expect(view().zoom).toBeCloseTo(700 / 72);
});

test('leaves browser shortcuts with ⌘, Ctrl or Alt to the browser', async () => {
  const handleSelect = jest.fn();
  await render({onSelect: handleSelect});
  await act(async () => frame().focus());
  expect(live()).toHaveTextContent('Capital (32, 14): United States, your country');
  const before = view();
  // Page zoom, Back and Forward, and Ctrl with a key the map would otherwise act on
  const shortcuts = [
    new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ctrlKey: true, key: '='}),
    new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key: '-', metaKey: true}),
    new KeyboardEvent('keydown', {bubbles: true, cancelable: true, key: 'ArrowLeft', metaKey: true}),
    new KeyboardEvent('keydown', {altKey: true, bubbles: true, cancelable: true, key: 'ArrowLeft'}),
    new KeyboardEvent('keydown', {altKey: true, bubbles: true, cancelable: true, key: 'ArrowRight'}),
    new KeyboardEvent('keydown', {altKey: true, bubbles: true, cancelable: true, key: 'Home'}),
    new KeyboardEvent('keydown', {bubbles: true, cancelable: true, ctrlKey: true, key: 'Enter'}),
  ];
  await act(async () => {
    shortcuts.forEach((event) => frame().dispatchEvent(event));
  });
  expect(shortcuts.filter((event) => event.defaultPrevented)).toEqual([]);
  expect(view()).toEqual(before);
  expect(live()).toHaveTextContent('Capital (32, 14): United States, your country');
  expect(handleSelect).not.toHaveBeenCalled();
  // '+' needs Shift, and some layouts type '-' with Option and '+' with AltGr, which also reports Ctrl
  expect((await press('+', {shiftKey: true})).defaultPrevented).toBe(true);
  expect(view().zoom).toBeCloseTo(before.zoom * 1.4);
  expect((await press('-', {altKey: true})).defaultPrevented).toBe(true);
  expect(view().zoom).toBeCloseTo(before.zoom);
  expect((await press('+', {altKey: true, ctrlKey: true, modifierAltGraph: true})).defaultPrevented).toBe(true);
  expect(view().zoom).toBeCloseTo(before.zoom * 1.4);
  expect((await press('ArrowRight', {shiftKey: true})).defaultPrevented).toBe(true);
  expect(live()).toHaveTextContent('East land (33, 14): United States, your country');
});

test('keeps the whole world in view through new snapshots once the player asks for it', async () => {
  const state = world();
  await render({focusId: idAt(45, 20)}, state);
  // A linked plot opens close up
  expect(view()).toEqual({x: 45.5, y: 20.5, zoom: 26});
  await act(async () => button('Show the whole world').click());
  const whole = view();
  expect(whole.zoom).toBeCloseTo(Math.min(800 / 72, 400 / 36));
  // Every poll brings a new snapshot equal to the last
  await render({focusId: idAt(45, 20)}, JSON.parse(JSON.stringify(state)));
  expect(view()).toEqual(whole);
  // A resize shows the whole world again
  await resize(400, 700);
  expect(view().zoom).toBeCloseTo(700 / 72);
});

test('on a phone, the whole world stays in view after a poll, and the map follows the country only until moved', async () => {
  size = {height: 300, width: 343};
  const state = world();
  await render({}, state);
  // Phones open at the world's full height, centred on the viewer's country
  expect(view().zoom).toBeCloseTo(300 / 36);
  expect(view().x).toBeCloseTo(31.5);
  // A poll that moves nothing leaves the view, and one that moves the country follows it
  await render({}, JSON.parse(JSON.stringify(state)));
  expect(view().x).toBeCloseTo(31.5);
  await render({}, world(true));
  expect(view().x).toBeCloseTo(41.5);
  await act(async () => button('Show the whole world').click());
  expect(view().zoom).toBeCloseTo(343 / 72);
  await render({}, world(true));
  await render({}, world());
  expect(view().zoom).toBeCloseTo(343 / 72);
});

test('wheel steps that arrive before the map redraws add up', async () => {
  await render();
  const before = view().zoom;
  await act(async () => {
    frame().dispatchEvent(wheel(400, 200));
    frame().dispatchEvent(wheel(400, 200));
  });
  expect(view().zoom).toBeCloseTo(before * Math.exp(2 * 40 * 0.0022));
});

test('a trackpad pinch zooms further than the fingers spread, around the pointer', async () => {
  await render();
  const before = view();
  const under = toWorld(before, size, 400, 200);
  // The fingers spread by a fifth: e to the power of 0.2
  await act(async () => {
    frame().dispatchEvent(trackpadPinch(400, 200, -12));
    frame().dispatchEvent(trackpadPinch(400, 200, -8));
  });
  expect(view().zoom).toBeCloseTo(before.zoom * Math.exp(0.2 * 1.5));
  expect(toWorld(view(), size, 400, 200).x).toBeCloseTo(under.x, 6);
  expect(toWorld(view(), size, 400, 200).y).toBeCloseTo(under.y, 6);
  // Closing them again by as much brings the map back
  await act(async () => {
    frame().dispatchEvent(trackpadPinch(400, 200, 20));
  });
  expect(view().zoom).toBeCloseTo(before.zoom);
});

test('a notch of a wheel taken for a pinch zooms no further than the largest step of a pinch', async () => {
  await render();
  const before = view().zoom;
  await act(async () => {
    frame().dispatchEvent(trackpadPinch(400, 200, -100));
  });
  expect(view().zoom).toBeCloseTo(before * Math.exp(40 * 0.015));
});

test('a pinch is told from Ctrl and the wheel by the Ctrl key, until it is let go or the window loses the keyboard', async () => {
  await render();
  const step = async (event: WheelEvent) => {
    const before = view().zoom;
    await act(async () => {
      frame().dispatchEvent(event);
    });
    return view().zoom / before;
  };
  // With Ctrl held the wheel zooms at its own, slower rate
  expect(await step(wheel(400, 200, -20))).toBeCloseTo(Math.exp(20 * 0.0022));
  expect(await step(trackpadPinch(400, 200, -20))).toBeCloseTo(Math.exp(20 * 0.0022));
  // Let go, the same steps are a pinch
  document.dispatchEvent(new KeyboardEvent('keyup', {key: 'Control'}));
  expect(await step(trackpadPinch(400, 200, -20))).toBeCloseTo(Math.exp(20 * 0.015));
  // Ctrl goes down and is let go in another window, which this one never hears
  document.dispatchEvent(new KeyboardEvent('keydown', {ctrlKey: true, key: 'Control'}));
  window.dispatchEvent(new Event('blur'));
  expect(await step(trackpadPinch(400, 200, -20))).toBeCloseTo(Math.exp(20 * 0.015));
  // ⌘ and the wheel never come from a pinch
  const command = new WheelEvent('wheel', {bubbles: true, cancelable: true, clientX: 400, clientY: 200, deltaY: -20});
  Object.defineProperty(command, 'metaKey', {value: true});
  expect(await step(command)).toBeCloseTo(Math.exp(20 * 0.0022));
  // A wheel that counts in lines is a real wheel, whatever the keys say
  const lines = new WheelEvent('wheel', {
    bubbles: true,
    cancelable: true,
    clientX: 400,
    clientY: 200,
    ctrlKey: true,
    deltaMode: 1,
    deltaY: -3,
  });
  expect(await step(lines)).toBeCloseTo(Math.exp(3 * 0.05));
});

test('the keyboard tooltip stays inside the frame at the edge of the world', async () => {
  // jsdom lays nothing out, so every element measures 200 × 60
  jest.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200);
  jest.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(60);
  await render({selectedId: idAt(71, 35)});
  await act(async () => frame().focus());
  expect(tooltip()).toHaveTextContent('Open seaSea (72, 36)');
  const [left, top] = tooltip()!
    .style.transform.match(/-?[\d.]+/g)!
    .map(Number);
  expect(left).toBe(800 - 200 - 8);
  // Above the plot, which is too close to the bottom for the tooltip to fit below it
  const plot = toScreen(view(), size, 71.5, 35);
  expect(top).toBeCloseTo(plot.y - 60 - 14);
  expect(top).toBeLessThanOrEqual(400 - 60 - 8);
});

test('focus leaves a view that shows the whole world as it was fitted, so a resize fits it again', async () => {
  // The cursor starts on the selected plot in the third row, close to the top, but every row is already in view
  await render({selectedId: idAt(31, 2)});
  const fitted = view();
  await act(async () => frame().focus());
  expect(live()).toHaveTextContent('Sea (32, 3): Unclaimed');
  expect(view()).toEqual(fitted);
  await resize(300, 600);
  expect(view().zoom).toBeCloseTo(300 / 36);
});

test('a zoom or a drag that goes nowhere leaves the whole world fitting itself to the frame', async () => {
  await render();
  await press('Home');
  const whole = view();
  // The whole world is as far out as the map zooms, so zooming out by key, by wheel or by pinch changes nothing.
  // Zooming around this spot on the wheel leaves the view a rounding error away from where it was.
  await press('-');
  await act(async () => {
    frame().dispatchEvent(wheel(200, 350, 100));
  });
  await pointer('pointerdown', 350, 200, 'touch', 1);
  await pointer('pointerdown', 450, 200, 'touch', 2);
  await pointer('pointermove', 370, 200, 'touch', 1);
  await pointer('pointermove', 430, 200, 'touch', 2);
  await pointer('pointerup', 370, 200, 'touch', 1);
  await pointer('pointerup', 430, 200, 'touch', 2);
  expect(view()).toEqual(whole);
  await resize(350, 700);
  expect(view().zoom).toBeCloseTo(fitView(size, COLUMNS, ROWS, 0).zoom);
  // The whole world fits across the frame, so a drag sideways cannot move it
  const fitted = view();
  await pointer('pointerdown', 250, 175);
  await pointer('pointermove', 450, 175);
  await pointer('pointerup', 450, 175);
  expect(view()).toEqual(fitted);
  await resize(300, 600);
  expect(view().zoom).toBeCloseTo(fitView(size, COLUMNS, ROWS, 0).zoom);
});

test('the whole world and the keyboard cursor stay clear of the map’s buttons', async () => {
  layOutButtons();
  const handleSelect = jest.fn();
  await render({onSelect: handleSelect, selectedId: idAt(COLUMNS - 1, 0)});
  // The whole world sits in the middle of the part of the frame the buttons leave open, and reaches its edges
  const fitted = fitView(size, COLUMNS, ROWS, 0, {bottom: 0, right: 48});
  expect(view().zoom).toBeCloseTo(fitted.zoom);
  expect(view().x).toBeCloseTo(fitted.x);
  expect(view().y).toBeCloseTo(fitted.y);
  expect(toScreen(view(), size, COLUMNS, 0).x).toBeLessThanOrEqual(800 - 48 + 1e-6);
  // The buttons zoom around the middle of the open part, which keeps the world's middle there
  await act(async () => button('Zoom in').click());
  expect(toScreen(view(), size, COLUMNS / 2, ROWS / 2).x).toBeCloseTo((800 - 48) / 2);
  await act(async () => button('Show the whole world').click());
  // The cursor starts on the selected plot in the world's top right corner, which shows beside the buttons, so the
  // first Enter opens it
  await act(async () => frame().focus());
  expect(live()).toHaveTextContent('Sea (72, 1): Unclaimed');
  await press('Enter');
  expect(handleSelect).toHaveBeenCalledWith(idAt(COLUMNS - 1, 0));
  // Close up, the view follows the cursor back to the last column, and that column's plots come out from under the
  // buttons
  await pressTimes('ArrowLeft', 10);
  await pressTimes('+', 4);
  await pressTimes('ArrowRight', 10);
  expect(live()).toHaveTextContent('Sea (72, 1): Unclaimed');
  expect(toScreen(view(), size, COLUMNS, 0).x).toBeLessThanOrEqual(800 - 48 + 1e-6);
  // A narrower frame keeps the middle of the view, which slides the cursor under the buttons, so the first Enter only
  // brings it back out
  await resize(320, 640);
  expect(toScreen(view(), size, COLUMNS - 0.5, 0.5).x).toBeGreaterThan(640 - 48);
  await press('Enter');
  expect(handleSelect).toHaveBeenCalledTimes(1);
  expect(toScreen(view(), size, COLUMNS, 0).x).toBeLessThanOrEqual(640 - 48 + 1e-6);
  await press('Enter');
  expect(handleSelect).toHaveBeenCalledTimes(2);
  expect(handleSelect).toHaveBeenLastCalledWith(idAt(COLUMNS - 1, 0));
});

test('focus brings the keyboard cursor into view', async () => {
  // A linked plot opens close up, far from the selected plot where the cursor starts
  await render({focusId: idAt(45, 20), selectedId: idAt(22, 9)});
  await act(async () => frame().focus());
  expect(live()).toHaveTextContent('Land (23, 10): Unclaimed');
  const at = toScreen(view(), size, 22.5, 9.5);
  expect(at.x).toBeGreaterThanOrEqual(60 - 1e-6);
  expect(at.y).toBeGreaterThanOrEqual(60 - 1e-6);
});

test('a keyboard zoom keeps the keyboard cursor in the frame, so Enter opens a plot the map shows', async () => {
  const handleSelect = jest.fn();
  // The cursor starts on the selected plot near the bottom left corner of the whole world
  await render({onSelect: handleSelect, selectedId: idAt(5, 30)});
  await act(async () => frame().focus());
  await press('ArrowRight');
  // Zooming in on the middle of the frame would carry that corner out of it
  await press('+');
  const at = toScreen(view(), size, 6.5, 30.5);
  expect(at.x).toBeGreaterThanOrEqual(60 - 1e-6);
  expect(at.y).toBeLessThanOrEqual(size.height - 60 + 1e-6);
  await press('Enter');
  expect(handleSelect).toHaveBeenCalledWith(idAt(6, 30));
});

test('after the mouse, Enter first shows the keyboard cursor and then opens its plot', async () => {
  const handleSelect = jest.fn();
  await render({onSelect: handleSelect});
  await act(async () => frame().focus());
  await press('ArrowRight');
  expect(live()).toHaveTextContent('East land (33, 14): United States, your country');
  // The mouse moves over the map, so the screen shows its outline rather than the cursor
  await pointer('pointermove', 100, 100);
  expect(live().textContent).toBe('');
  await press('Enter');
  expect(handleSelect).not.toHaveBeenCalled();
  expect(live()).toHaveTextContent('East land (33, 14): United States, your country');
  await press('Enter');
  expect(handleSelect).toHaveBeenCalledWith(idAt(32, 13));
});

test('while the keyboard leads, Ctrl and the wheel still zoom around the mouse and hand the map back to it', async () => {
  const handleSelect = jest.fn();
  await render({onSelect: handleSelect});
  // The mouse comes to rest on the east of the map. Then the keyboard takes over, zooms in and walks the cursor west,
  // close to the left edge.
  await pointer('pointermove', 700, 200);
  await act(async () => frame().focus());
  expect(live()).toHaveTextContent('Capital (32, 14): United States, your country');
  await press('+');
  await press('+');
  await pressTimes('ArrowLeft', 12);
  expect(live()).toHaveTextContent('Sea (20, 14): Unclaimed');
  // The wheel turns under the resting mouse, and the spot under it stays still
  const under = toWorld(view(), size, 700, 200);
  await act(async () => {
    frame().dispatchEvent(wheel(700, 200, -100));
  });
  const after = toWorld(view(), size, 700, 200);
  expect(after.x).toBeCloseTo(under.x, 6);
  expect(after.y).toBeCloseTo(under.y, 6);
  // The mouse outlines the plot a click would open, and the screen reader no longer follows the cursor
  expect(outline()).toEqual(cellAt(view(), size, 700, 200, COLUMNS, ROWS));
  expect(live().textContent).toBe('');
  // The zoom carried the cursor out past the left edge, so the first Enter brings it back into view
  expect(toScreen(view(), size, 19.5, 13.5).x).toBeLessThan(0);
  await press('Enter');
  expect(handleSelect).not.toHaveBeenCalled();
  expect(live()).toHaveTextContent('Sea (20, 14): Unclaimed');
  expect(toScreen(view(), size, 19.5, 13.5).x).toBeGreaterThanOrEqual(60 - 1e-6);
  await press('Enter');
  expect(handleSelect).toHaveBeenCalledWith(idAt(19, 13));
});

test('a zoom with Ctrl and the wheel outlines the plot under the mouse, even before the mouse moves over the map', async () => {
  await render();
  await act(async () => {
    frame().dispatchEvent(wheel(600, 100));
  });
  expect(outline()).toEqual(cellAt(view(), size, 600, 100, COLUMNS, ROWS));
});

test('Ctrl and the wheel over the map’s buttons zoom around the mouse but outline no plot under them', async () => {
  layOutButtons();
  await render();
  // Zoomed in, the world runs on under the buttons. The mouse moves onto the middle of the Zoom in button, at the top
  // of their column, which counts as leaving the map.
  await act(async () => button('Zoom in').click());
  expect(cellAt(view(), size, 770, 30, COLUMNS, ROWS)).not.toBeNull();
  await pointer('pointermove', 770, 30, 'mouse', 1, button('Zoom in'));
  expect(outline()).toBeNull();
  // Ctrl and the wheel turn there, over the plus sign drawn on the button, and the spot under the mouse stays still
  const {zoom} = view();
  const under = toWorld(view(), size, 770, 30);
  await act(async () => {
    button('Zoom in').querySelector('svg')!.dispatchEvent(wheel(770, 30));
  });
  expect(view().zoom).toBeCloseTo(zoom * Math.exp(40 * 0.0022));
  const after = toWorld(view(), size, 770, 30);
  expect(after.x).toBeCloseTo(under.x, 6);
  expect(after.y).toBeCloseTo(under.y, 6);
  // The plot under the button is neither outlined nor described, as a click there would press the button
  expect(outline()).toBeNull();
  expect(tooltip()).toBeUndefined();
});

test('a plot outlined under the mouse loses its outline once Ctrl and the wheel turn over one of the map’s buttons', async () => {
  layOutButtons();
  await render();
  await act(async () => button('Zoom in').click());
  await pointer('pointermove', 600, 100);
  expect(outline()).toEqual(cellAt(view(), size, 600, 100, COLUMNS, ROWS));
  // Ctrl and the wheel turn over the Zoom in button before the map hears the mouse move onto it
  await act(async () => {
    button('Zoom in').dispatchEvent(wheel(770, 30));
  });
  expect(outline()).toBeNull();
  expect(tooltip()).toBeUndefined();
});

test('only the map’s buttons take the pointer, so a hover or a click in the gaps between them reaches the map', async () => {
  await render();
  // jsdom does not work out what lies under the pointer, so the rules that decide it are read instead: the buttons'
  // container lets the pointer through to the map, and each button takes it back
  expect(cssOf(button('Zoom in').parentElement!, 'pointer-events')).toBe('none');
  ['Zoom in', 'Zoom out', 'Show the whole world'].forEach((name) =>
    expect(cssOf(button(name), 'pointer-events')).toBe('auto'),
  );
});

test('a trackpad pinch in Safari over the map’s buttons zooms but outlines no plot under them', async () => {
  layOutButtons();
  await render();
  await act(async () => button('Zoom in').click());
  const {zoom} = view();
  const under = toWorld(view(), size, 770, 30);
  // With the pointer on the Zoom in button, two fingers spread a quarter further apart on the trackpad
  const pinch = [gesture('gesturestart', 770, 30, 1), gesture('gesturechange', 770, 30, 1.25)];
  await act(async () => {
    pinch.forEach((event) => button('Zoom in').dispatchEvent(event));
  });
  // The map zooms around the pointer, and Safari does not magnify the page
  expect(pinch.map((event) => event.defaultPrevented)).toEqual([true, true]);
  // The map zooms further than the fingers spread
  expect(view().zoom).toBeCloseTo(zoom * 1.25 ** 1.5);
  const after = toWorld(view(), size, 770, 30);
  expect(after.x).toBeCloseTo(under.x, 6);
  expect(after.y).toBeCloseTo(under.y, 6);
  // A plot lies under the button, but nothing outlines or describes it
  expect(cellAt(view(), size, 770, 30, COLUMNS, ROWS)).not.toBeNull();
  expect(outline()).toBeNull();
  expect(tooltip()).toBeUndefined();
});

test('a resize that leaves the keyboard cursor out of view makes Enter show it before opening its plot', async () => {
  const handleSelect = jest.fn();
  await render({onSelect: handleSelect});
  await act(async () => frame().focus());
  await press('+');
  await press('+');
  // The view follows the cursor east and keeps it 60 pixels inside the frame
  await pressTimes('ArrowRight', 24);
  expect(live()).toHaveTextContent('Sea (56, 14): Unclaimed');
  expect(toScreen(view(), size, 55.5, 13.5).x).toBeCloseTo(800 - 60);
  // A narrower frame keeps the middle of the view, which leaves the cursor past its right edge
  await resize(320, 640);
  expect(toScreen(view(), size, 55.5, 13.5).x).toBeGreaterThan(640);
  await press('Enter');
  expect(handleSelect).not.toHaveBeenCalled();
  expect(live()).toHaveTextContent('Sea (56, 14): Unclaimed');
  expect(toScreen(view(), size, 55.5, 13.5).x).toBeLessThanOrEqual(640 - 60 + 1e-6);
  await press('Enter');
  expect(handleSelect).toHaveBeenCalledWith(idAt(55, 13));
});

test('a resize that fits the map to a phone makes Enter show a keyboard cursor it left out of view', async () => {
  size = {height: 350, width: 700};
  const handleSelect = jest.fn();
  await render({onSelect: handleSelect});
  await act(async () => frame().focus());
  // The whole world is in view, so the cursor moves east without moving it
  const whole = view();
  await pressTimes('ArrowRight', 29);
  expect(live()).toHaveTextContent('Sea (61, 14): Unclaimed');
  expect(view()).toEqual(whole);
  // A phone shows the world's full height, centred on the viewer's country, far west of the cursor
  await resize(300, 343);
  expect(view().zoom).toBeCloseTo(300 / 36);
  expect(toScreen(view(), size, 60.5, 13.5).x).toBeGreaterThan(343);
  await press('Enter');
  expect(handleSelect).not.toHaveBeenCalled();
  expect(toScreen(view(), size, 60.5, 13.5).x).toBeLessThanOrEqual(343 - 60 + 1e-6);
  await press('Enter');
  expect(handleSelect).toHaveBeenCalledWith(idAt(60, 13));
});

test('the selection’s light line still shows under the keyboard cursor and the mouse outline', async () => {
  // The outlines' strokes in the order they are painted
  const strokes = () =>
    Array.from(frame().querySelectorAll('g[pointer-events="none"] > rect'), (rect) => rect.getAttribute('stroke'));
  await render({selectedId: idAt(31, 13)});
  // The keyboard cursor starts on the selected plot, and both dark lines go under both light ones
  await act(async () => frame().focus());
  expect(live()).toHaveTextContent('Capital (32, 14): United States, your country');
  expect(strokes()).toEqual([INK, INK, '#ffffff', palette.goldBright]);
  const over = toScreen(view(), size, 31.5, 13.5);
  await pointer('pointermove', over.x, over.y);
  expect(outline()).toEqual({x: 31, y: 13});
  expect(strokes()).toEqual([INK, INK, '#ffffff', '#ffffff']);
});

test('a keyboard zoom under a resting mouse outlines the plot a click would open', async () => {
  const handleSelect = jest.fn();
  await render({onSelect: handleSelect});
  await pointer('pointermove', 600, 100);
  expect(outline()).toEqual(cellAt(view(), size, 600, 100, COLUMNS, ROWS));
  await press('+');
  const under = cellAt(view(), size, 600, 100, COLUMNS, ROWS)!;
  expect(under).toEqual({x: 48, y: 11});
  expect(outline()).toEqual(under);
  expect(tooltip()).toHaveTextContent('(49, 12)');
  await pointer('pointerdown', 600, 100);
  await pointer('pointerup', 600, 100);
  expect(handleSelect).toHaveBeenCalledWith(idAt(under.x, under.y));
});

test('keys the viewer’s own country in its colour, only for a viewer who has one, and marks targets as drawn', async () => {
  await render({tribe: undefined});
  expect(swatch('Your country')).toBeUndefined();
  await render({ranges: [{plotId: idAt(31, 13), radius: 2}], targets: [2]});
  // United States is #285c7b
  expect(cssOf(swatch('Your country')!, 'background')).toBe('rgba(40, 92, 123, 0.6)');
  expect(cssOf(swatch('Target in range')!, 'border-color')).toBe('#e2553f');
});

test('lists every country under the map, unless the map is told to go without the list', async () => {
  await render();
  expect(container).toHaveTextContent('India');
  await render({countries: false});
  expect(container).not.toHaveTextContent('India');
  expect(swatch('Your country')).toBeDefined();
});

test('a star marks each capital in place of its house, in gold on the viewer’s own', async () => {
  const state = world();
  const built = [idAt(31, 13), idAt(30, 12)];
  const plots = state.plots.map((plot) => (built.includes(plot.id) ? {...plot, buildings: ['warehouse']} : plot));
  await render({}, {...state, plots});
  // One star, with its upper point over the middle of the capital
  expect(stars('own')).toMatch(/^M31\.5 [^M]+$/);
  expect(stars('other')).toBe('');
  expect(frame().querySelector('path[data-capital="own"]')).toHaveAttribute('fill', palette.goldBright);
  // The other built plot keeps its house, and the capital has none under its star
  expect(houses()).toContain('M30.3 12.54');
  expect(houses()).not.toContain('M31.3 13.54');
  // A viewer without a country sees the capital as any other
  await render({tribe: undefined}, {...state, plots});
  expect(stars('own')).toBe('');
  expect(stars('other')).toMatch(/^M31\.5 /);
});

test('a capital’s star keeps its size on screen with the whole world in view, and grows with its plot up close', async () => {
  // How far the star reaches from its middle, in pixels: its upper point is 0.91 of that above the plot's middle
  const reach = () => ((13.5 - Number(stars('own').match(/^M31\.5 ([\d.]+)/)![1])) / 0.91) * view().zoom;
  await render();
  expect(view().zoom).toBeCloseTo(800 / 72);
  expect(reach()).toBeCloseTo(7.5, 1);
  await render({focusId: idAt(31, 13)});
  expect(view().zoom).toBe(26);
  expect(reach()).toBeCloseTo(0.32 * 26, 1);
});

test('a capital that holds marked weapons wears its star in the corner of its plot', async () => {
  await render({weapons: [{kind: 'aimed', plotId: idAt(31, 13)}]});
  expect(stars('own')).toMatch(/^M31\.24 /);
  await render({weapons: [{kind: 'aimed', plotId: idAt(30, 12)}]});
  expect(stars('own')).toMatch(/^M31\.5 /);
});

test('a country’s name stands above its capital, clear of the plot and of its star', async () => {
  const check = () => {
    const {zoom} = view();
    const capital = toScreen(view(), size, 31.5, 13.5);
    const name = nameOf('United States')!;
    expect(name.below).toBe(false);
    expect(name.x).toBe(Math.round(capital.x));
    // The name's lower edge is above the plot's upper edge and above the star, which reaches at least 7.5 pixels
    expect(name.y).toBeLessThan(capital.y - zoom / 2);
    expect(name.y).toBeLessThan(capital.y - 7.5);
  };
  // With the whole world in view, and close up
  await render();
  check();
  await render({focusId: idAt(31, 13)});
  check();
});

test('a name the frame’s top edge would cut stands below its capital instead', async () => {
  // A plot seven rows south of the capital opens in the middle of the frame, which leaves the capital near the top
  await render({focusId: idAt(31, 20)});
  const {zoom} = view();
  const capital = toScreen(view(), size, 31.5, 13.5);
  expect(capital.y).toBeCloseTo(18);
  const name = nameOf('United States')!;
  expect(name.below).toBe(true);
  expect(name.y).toBeGreaterThan(capital.y + zoom / 2);
});

test('a name gives way to another capital’s star, and both countries keep their names', async () => {
  // India holds one plot three rows north of the viewer's capital: right where the viewer's name would stand
  await render({}, withIndia([[31, 10]]));
  expect(stars('other')).toMatch(/^M31\.5 /);
  expect(nameOf('United States')!.below).toBe(true);
  expect(nameOf('India')!.below).toBe(false);
});

test('a name fades while the plot under the mouse or the open plot lies under it', async () => {
  await render({focusId: idAt(31, 13)});
  expect(nameOf('United States')!.faded).toBe(false);
  // Close up, the name lies over the plot north of the capital
  const north = toScreen(view(), size, 31.5, 12.5);
  await pointer('pointermove', north.x, north.y);
  expect(outline()).toEqual({x: 31, y: 12});
  expect(nameOf('United States')!.faded).toBe(true);
  const capital = toScreen(view(), size, 31.5, 13.5);
  await pointer('pointermove', capital.x, capital.y);
  expect(nameOf('United States')!.faded).toBe(false);
  // The open plot shows through the name as well, and the capital itself never lies under it
  await render({focusId: idAt(31, 13), selectedId: idAt(31, 12)});
  expect(nameOf('United States')!.faded).toBe(true);
  await render({focusId: idAt(31, 13), selectedId: idAt(31, 13)});
  expect(nameOf('United States')!.faded).toBe(false);
});

test('another country’s capital is named as one when pointed at or read out', async () => {
  const cells: [number, number][] = [40, 41, 42].flatMap((x) => [12, 13, 14].map((y): [number, number] => [x, y]));
  await render({selectedId: idAt(41, 13)}, withIndia(cells));
  const capital = toScreen(view(), size, 41.5, 13.5);
  await pointer('pointermove', capital.x, capital.y);
  expect(tooltip()).toHaveTextContent('IndiaLand (42, 14)Capital');
  const beside = toScreen(view(), size, 40.5, 13.5);
  await pointer('pointermove', beside.x, beside.y);
  expect(tooltip()).toHaveTextContent('IndiaLand (41, 14)');
  expect(tooltip()).not.toHaveTextContent('Capital');
  // The keyboard cursor starts on the open plot
  await act(async () => frame().focus());
  expect(live()).toHaveTextContent('Land (42, 14): India, its capital');
});

test('the map’s key shows the star of a capital, in gold for a viewer with a country', async () => {
  await render();
  expect(swatch('Capital')!.querySelector('path')).toHaveAttribute('fill', palette.goldBright);
  await render({tribe: undefined});
  expect(swatch('Capital')!.querySelector('path')).toHaveAttribute('fill', '#fbf6e8');
  // No country holds land yet, so there is no capital to mark
  const empty = world();
  await render({}, {...empty, plots: empty.plots.map((plot) => ({...plot, tribe_id: null}))});
  expect(swatch('Capital')).toBeUndefined();
});

describe('a page that shows the map again', () => {
  const reopen = async () => {
    await act(async () => root.unmount());
    root = createRoot(container);
  };

  it('gets it back the way the player left it, unless a link leads somewhere else', async () => {
    const memory = {current: null};
    await render({memory});
    const fitted = view();
    await pressTimes('+', 4);
    const left = view();
    expect(left.zoom).toBeGreaterThan(fitted.zoom);
    await reopen();
    await render({memory});
    expect(view()).toEqual(left);
    // A linked plot that view shows already leaves it alone, and one it does not show is fitted
    await reopen();
    await render({focusId: idAt(Math.floor(left.x), Math.floor(left.y)), memory});
    expect(view()).toEqual(left);
    await reopen();
    await render({focusId: idAt(1, 1), memory});
    expect(view()).not.toEqual(left);
  });

  it('moves just far enough to show a plot that was opened from elsewhere', async () => {
    const state = world();
    await render({onSelect: jest.fn(), selectedId: idAt(31, 13)}, state);
    await pressTimes('+', 5);
    const before = view();
    await render({onSelect: jest.fn(), selectedId: idAt(31, 13)}, state);
    expect(view()).toEqual(before);
    await render({onSelect: jest.fn(), selectedId: idAt(70, 34)}, state);
    expect(view().zoom).toBe(before.zoom);
    const at = toScreen(view(), size, 70.5, 34.5);
    expect(at.x).toBeGreaterThan(0);
    expect(at.x).toBeLessThan(size.width);
    expect(at.y).toBeGreaterThan(0);
    expect(at.y).toBeLessThan(size.height);
  });
});

it('marks what stands on each plot by kind, and where the country has work under way', async () => {
  const state = world();
  state.plots[idAt(32, 13) - 1].buildings = ['farm', 'stone_wall'];
  state.jobs = [
    {
      building_id: 5,
      completed: 0,
      destination: null,
      end_at: '2026-12-10T13:00:00Z',
      id: 1,
      item: 'farm',
      kind: 'build',
      plot_id: idAt(32, 13),
      quantity: 1,
      source: 'tribe',
      start_at: '2026-12-10T11:00:00Z',
      status: 'working',
      tribe_id: 1,
      user_id: 2,
    },
  ];
  await render({focusId: idAt(32, 13), sites: true}, state);
  expect(frame().querySelector('[data-sites="production"]')).not.toBeNull();
  expect(frame().querySelector('[data-sites="defense"]')).not.toBeNull();
  expect(frame().querySelector('[data-sites="weapons"]')).toBeNull();
  expect(frame().querySelectorAll('[data-work]')).toHaveLength(1);
  // Other pages keep the plain map
  await render({focusId: idAt(32, 13)}, state);
  expect(frame().querySelector('[data-sites]')).toBeNull();
  expect(frame().querySelector('[data-work]')).toBeNull();
});

it('lights up the plots a filter finds, shaded by how much they hold, and says so for the plot under the cursor', async () => {
  const state = world();
  state.plots[idAt(31, 13) - 1].resources = {wheat: 50};
  state.plots[idAt(33, 13) - 1].resources = {wheat: 5};
  state.plots[idAt(33, 13) - 1].buildings = ['farm'];
  await render({sites: true}, state);
  expect(frame().querySelector('[data-spotlight]')).toBeNull();
  await render({filter: {item: 'wheat', kind: 'resource'}, sites: true}, state);
  expect(frame().querySelector('[data-spotlight="2"]')).not.toBeNull();
  expect(Array.from(frame().querySelectorAll('[data-shade]')).map((path) => path.getAttribute('data-shade'))).toEqual(
    expect.arrayContaining(['1', '5']),
  );
  await render({filter: {group: 'production', kind: 'buildings'}, sites: true}, state);
  expect(frame().querySelector('[data-spotlight="1"]')).not.toBeNull();
  // A kind of building is marked at every zoom while it is being looked for
  expect(frame().querySelector('[data-sites="production"]')).not.toBeNull();
  expect(frame().querySelector('[data-shade]')).toBeNull();
});
