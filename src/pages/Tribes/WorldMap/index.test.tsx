import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesState} from 'types/tribes';

import WorldMap from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
const tribe = {
  color: '#43654b',
  emblem: '🐺',
  id: 1,
  members: [],
  name: 'Iron Wolves',
} as unknown as TribesState['tribes'][0];
const state = {
  catalog: {
    buildings: {farm: {land: ['plains'], resource: 'wheat'}, workshop: {land: ['plains'], resource: null}},
    defenses: {barricade: 30},
    units: {catapult: {damage: 80, range: 2}},
  },
  jobs: [],
  plots: [
    {buildings: ['workshop', 'farm'], id: 1, price: 0, terrain: 'plains', tribe_id: 1, x: 0, y: 0},
    {buildings: [], id: 2, price: 40, terrain: 'forest', tribe_id: null, x: 1, y: 0},
    {buildings: [], id: 3, price: 60, terrain: 'iron_deposit', tribe_id: null, x: 0, y: 1},
    {buildings: [], id: 4, price: 50, terrain: 'coal_deposit', tribe_id: null, x: 2, y: 0},
  ],
  tournament: {id: 1},
  tribes: [tribe],
  units: [{controller_id: 7, id: 10, item: 'catapult', plot_id: 1, quantity: 2, tribe_id: 1, valid_target_ids: []}],
} as unknown as TribesState;
const button = (name: string) => container.querySelector(`button[aria-label="${name}"]`) as HTMLButtonElement;
const plot = (id: number) => container.querySelector(`[data-plot="${id}"]`) as HTMLButtonElement;
// jsdom has no pointer events of its own; React only needs the event's name and these two fields
const send = (type: string, id: number, x: number, y: number, kind = 'touch') => {
  const event = new MouseEvent(type, {bubbles: true, button: 0, clientX: x, clientY: y});
  Object.defineProperties(event, {pointerId: {value: id}, pointerType: {value: kind}});
  stage().parentElement!.dispatchEvent(event);
};
const pointer = async (type: string, id: number, x: number, y: number, kind = 'touch') =>
  act(async () => send(type, id, x, y, kind));
const stage = () => container.querySelector('[aria-label="World map"]')!.parentElement as HTMLElement;
// How far the land is zoomed in: 1 shows it at its natural size
const zoom = () => Number(/scale\(([\d.]+)\)/.exec(stage().style.transform)![1]);
const press = async (element: HTMLElement, key: string) =>
  act(async () => element.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key})));

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('names every plot for assistive technology and reports the chosen plot', async () => {
  const handleSelect = jest.fn();
  await act(async () => root.render(<WorldMap onSelect={handleSelect} selectedId={1} state={state} tribe={tribe} />));
  expect(plot(1)).toHaveAttribute('aria-label', 'Plains (1, 1) · Iron Wolves · 0 TNB');
  expect(plot(2)).toHaveAttribute('aria-label', 'Forest (2, 1) · Unowned · 40 TNB');
  expect(plot(1)).toHaveAttribute('aria-pressed', 'true');
  await act(async () => plot(2).click());
  expect(handleSelect).toHaveBeenCalledWith(2);
});

it('keeps one plot in the tab order and moves between neighbors with the arrow keys', async () => {
  await act(async () => root.render(<WorldMap selectedId={1} state={state} tribe={tribe} />));
  expect(
    Array.from(container.querySelectorAll('[data-plot]')).filter((entry) => entry.getAttribute('tabindex') === '0'),
  ).toHaveLength(1);
  await act(async () => plot(1).focus());
  await press(plot(1), 'ArrowRight');
  expect(document.activeElement).toBe(plot(2));
  await press(plot(2), 'ArrowRight');
  expect(document.activeElement).toBe(plot(4));
  await press(plot(4), 'ArrowDown');
  expect(document.activeElement).toBe(plot(4));
  await press(plot(4), 'ArrowLeft');
  await press(plot(2), 'ArrowLeft');
  await press(plot(1), 'ArrowDown');
  expect(document.activeElement).toBe(plot(3));
});

it('offers land next to the tribe for expansion and shows the reach of a weapon', async () => {
  await act(async () =>
    root.render(<WorldMap canExpand ranges={[{plotId: 1, radius: 2}]} selectedId={1} state={state} tribe={tribe} />),
  );
  // Plots 2 and 3 touch the tribe's land; plot 4 is two steps away
  expect(container.querySelectorAll('.hint')).toHaveLength(2);
  expect(container.querySelector('path[stroke-dasharray="9 7"]')).not.toBeNull();
  expect(container.querySelector('svg')).toHaveTextContent('160');
});

it('flies the tribe flag on its home plot and stands each building on a quarter of its own', async () => {
  await act(async () => root.render(<WorldMap state={state} tribe={tribe} />));
  // Only the plot a tribe started on carries its flag; there is no building standing in for it
  expect(container.querySelectorAll('[data-flag]')).toHaveLength(1);
  expect(container.querySelector('[data-flag="1"]')).toHaveTextContent('🐺');
  // The land upgrade stands at the front of the plot and the tribe's facility behind it, on the left
  expect(container.querySelector('[data-building="farm"]')).toHaveAttribute('transform', 'translate(0 14)');
  expect(container.querySelector('[data-building="workshop"]')).toHaveAttribute('transform', 'translate(-32 -1)');
});

it('zooms in and out with its buttons on the small maps as well', async () => {
  await act(async () => root.render(<WorldMap compact state={state} tribe={tribe} />));
  expect(zoom()).toBe(1);
  expect(button('Zoom out')).toBeDisabled();
  await act(async () => button('Zoom in').click());
  expect(zoom()).toBeCloseTo(1.6);
  await act(async () => button('Zoom in').click());
  await act(async () => button('Zoom in').click());
  // A plot is never drawn wider than 400 pixels
  expect(zoom()).toBeCloseTo(3.125);
  expect(button('Zoom in')).toBeDisabled();
  await act(async () => button('Zoom out').click());
  expect(zoom()).toBeCloseTo(3.125 / 1.6);
  await act(async () => button('Show the whole world').click());
  expect(zoom()).toBe(1);
  await act(async () => button('Center on our land').click());
  expect(zoom()).toBeGreaterThan(1);
});

it('zooms with the wheel only while Ctrl or Cmd is held, so the page still scrolls past the map', async () => {
  await act(async () => root.render(<WorldMap state={state} tribe={tribe} />));
  const scroll = new WheelEvent('wheel', {bubbles: true, cancelable: true, deltaY: -40});
  await act(async () => stage().parentElement!.dispatchEvent(scroll));
  expect(scroll.defaultPrevented).toBe(false);
  expect(zoom()).toBe(1);
  const pinch = new WheelEvent('wheel', {bubbles: true, cancelable: true, ctrlKey: true, deltaY: -40});
  await act(async () => stage().parentElement!.dispatchEvent(pinch));
  expect(pinch.defaultPrevented).toBe(true);
  expect(zoom()).toBeCloseTo(Math.exp(0.4));
});

it('zooms by the spread of two fingers and lets the finger that stays down move the map', async () => {
  await act(async () => root.render(<WorldMap state={state} tribe={tribe} />));
  await pointer('pointerdown', 1, 100, 100);
  await pointer('pointerdown', 2, 140, 100);
  await pointer('pointermove', 2, 180, 100);
  expect(zoom()).toBeCloseTo(2);
  const pinched = stage().style.transform;
  await pointer('pointerup', 2, 180, 100);
  await pointer('pointermove', 1, 130, 120);
  expect(zoom()).toBeCloseTo(2);
  expect(stage().style.transform).not.toBe(pinched);
  await pointer('pointerup', 1, 130, 120);
});

it('does not take the end of a drag for a choice of plot', async () => {
  const handleSelect = jest.fn();
  await act(async () => root.render(<WorldMap onSelect={handleSelect} state={state} tribe={tribe} />));
  await act(async () => button('Zoom in').click());
  const before = stage().style.transform;
  await pointer('pointerdown', 1, 100, 100, 'mouse');
  await pointer('pointermove', 1, 160, 130, 'mouse');
  // A browser reports the click straight after the button is let go, wherever the drag ended
  await act(async () => {
    send('pointerup', 1, 160, 130, 'mouse');
    plot(2).click();
  });
  expect(stage().style.transform).not.toBe(before);
  expect(handleSelect).not.toHaveBeenCalled();
  await act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, 0);
    });
  });
  await act(async () => plot(2).click());
  expect(handleSelect).toHaveBeenCalledWith(2);
});

it('gives a plot one label: its armies on one plate and one marker for each sort of work', async () => {
  const job = {kind: 'gather', plot_id: 1, status: 'working', tribe_id: 1};
  const busy = {
    ...state,
    jobs: [
      {...job, id: 1, item: 'timber'},
      {...job, id: 2, item: 'timber'},
      {...job, id: 3, item: 'bread', kind: 'craft'},
      {...job, id: 4, item: 'timber', plot_id: 2, status: 'queued'},
      {...job, id: 5, item: 'timber', plot_id: 3, tribe_id: 2},
    ],
    units: [...state.units, {id: 11, item: 'barricade', plot_id: 1, quantity: 3, tribe_id: 1}],
  } as unknown as TribesState;
  await act(async () => root.render(<WorldMap state={busy} tribe={tribe} />));
  // Work that has not started and work by another tribe are not marked
  expect(container.querySelectorAll('[data-label]')).toHaveLength(1);
  const label = container.querySelector('[data-label="1"]')!;
  expect(label).toHaveTextContent('16090');
  expect(Array.from(label.querySelectorAll('[data-work]')).map((entry) => entry.getAttribute('data-work'))).toEqual([
    'axe',
    'workshop',
  ]);
});

it('lights the viewer’s own land and draws its border apart from every other tribe’s', async () => {
  const rival = {...tribe, color: '#b65b45', id: 2, name: 'Frost Foxes'};
  const world = {
    ...state,
    plots: [
      ...state.plots.slice(0, 2).map((entry) => ({...entry, tribe_id: 1})),
      ...state.plots.slice(2).map((entry) => ({...entry, tribe_id: 2})),
    ],
    tribes: [tribe, rival],
  } as unknown as TribesState;
  await act(async () => root.render(<WorldMap state={world} tribe={tribe} />));
  const lit = () =>
    Array.from(container.querySelectorAll('[data-own-land]')).map((entry) => entry.getAttribute('data-own-land'));
  const border = () => container.querySelectorAll('[data-own-border] .border-own-line');
  // Plots 1 and 2 are side by side: the edge between them is not a border, the six around them are
  expect(lit()).toEqual(['1', '2']);
  expect(border()).toHaveLength(6);
  expect(container.querySelectorAll('[data-own-border] .border-own-edge')).toHaveLength(6);
  // The rival's two plots do not touch each other, so each is outlined whole in the tribe's color
  expect(container.querySelectorAll('.border-line')).toHaveLength(8);
  expect(container.querySelector('.border-line')).toHaveAttribute('stroke', '#b65b45');
  // Hovering says whose land it is
  await act(async () => plot(1).focus());
  expect(container).toHaveTextContent('Your land · 🐺 Iron Wolves');
  await act(async () => plot(4).focus());
  expect(container).toHaveTextContent('🐺 Frost Foxes');
  expect(container).not.toHaveTextContent('Your land');

  // The same world seen by the rival: their land is the one lit, and a spectator has none
  await act(async () => root.render(<WorldMap state={world} tribe={rival} />));
  expect(lit()).toEqual(['3', '4']);
  expect(border()).toHaveLength(8);
  await act(async () => root.render(<WorldMap state={world} />));
  expect(lit()).toEqual([]);
  expect(border()).toHaveLength(0);
  expect(container.querySelectorAll('.border-line')).toHaveLength(14);
});
