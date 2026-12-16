import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {Tribe, TribesState} from 'types/tribes';

import Collect from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;

const output = (id: number, item: string, resource: string, store: string, stored: number) => ({
  capacity: 100,
  id,
  item,
  plot_id: 1,
  resource,
  store,
  stored,
});
const country = (stored: number) =>
  ({
    inventory: {},
    output: [
      output(1, 'lumber_camp', 'timber', 'warehouse', stored),
      output(2, 'lumber_camp', 'timber', 'warehouse', 20),
      output(3, 'farm', 'wheat', 'food_store', 30),
    ],
    reserved: {},
    storage: {food: {capacity: 500, used: 0}, materials: {capacity: 1000, used: 950}},
  }) as unknown as Tribe;
const state = {
  catalog: {items: ['timber', 'wheat'], recipes: {}, trade_items: []},
  listings: [],
  viewer: null,
} as unknown as TribesState;
const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.includes(text))!;
const quantity = (name: string) => container.querySelector<HTMLInputElement>(`[aria-label="Quantity of ${name}"]`)!;
const collectButton = (name: string) =>
  container.querySelector<HTMLButtonElement>(`button[aria-label="Collect ${name}"]`)!;
const typeQuantity = (input: HTMLInputElement, value: string) =>
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });

beforeEach(() => {
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('shows what waits in the buildings, where it goes, and collects it all in one go', async () => {
  const collect = jest.fn().mockResolvedValue(true);
  const go = jest.fn();
  await act(async () => root.render(<Collect act={collect} busy={false} go={go} state={state} tribe={country(100)} />));
  const trigger = button('Collect');
  expect(trigger).toHaveTextContent('Collect150');
  expect(trigger).toHaveAccessibleName('Collect: 150 goods waiting in your buildings');
  expect(trigger).toHaveAttribute('aria-expanded', 'false');
  await act(async () => trigger.click());
  const panel = container.querySelector('[role="dialog"]')!;
  expect(panel).toHaveTextContent('Ready to collect');
  expect(panel).toHaveTextContent('one resource to collect across all buildings');
  const rows = panel.querySelectorAll('li');
  expect(rows).toHaveLength(2);
  expect(rows[0]).toHaveTextContent('120 timberin 2 lumber campsinto thewarehouse1 stopped');
  expect(rows[1]).toHaveTextContent('30 wheatin one farminto thefood store');
  // The warehouse cannot take everything, and says so
  expect(panel).toHaveTextContent('The warehouse has room for 50 of the 120 waiting for it.');
  await act(async () => button('Collect everything').click());
  expect(collect).toHaveBeenCalledWith('collect_all');
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  await act(async () => trigger.click());
  await act(async () => button('Warehouse and food store').click());
  expect(go).toHaveBeenCalledWith('inventory');
});

it('requests a single total across both camps and keeps the typed amount if the action fails', async () => {
  const collect = jest.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);
  const tribe = country(100);
  const render = (busy = false) => root.render(<Collect act={collect} busy={busy} state={state} tribe={tribe} />);
  await act(async () => render());
  await act(async () => button('Collect').click());
  expect(quantity('timber')).toHaveValue(50);
  expect(quantity('wheat')).toHaveValue(30);
  await typeQuantity(quantity('timber'), '32');
  await act(async () => render(true));
  expect(collectButton('timber')).toBeDisabled();
  expect(collectButton('wheat')).toBeDisabled();
  await act(async () => render());
  await act(async () => collectButton('timber').click());
  expect(collect).toHaveBeenCalledTimes(1);
  expect(collect).toHaveBeenCalledWith('collect_resource', {item: 'timber', quantity: 32});
  expect(quantity('timber')).toHaveValue(32);
  await act(async () => collectButton('timber').click());
  expect(container.querySelector('[role="dialog"]')).toBeNull();
});

it.each(['', '0', '-1', '2.5', '51'])('blocks invalid amounts or quantities exceeding room (%j)', async (value) => {
  await act(async () => root.render(<Collect act={jest.fn()} busy={false} state={state} tribe={country(100)} />));
  await act(async () => button('Collect').click());
  await typeQuantity(quantity('timber'), value);
  expect(collectButton('timber')).toBeDisabled();
});

it('checks live stock and lets Max restore the current limit', async () => {
  const collect = jest.fn().mockResolvedValue(true);
  const render = (stored: number) =>
    root.render(<Collect act={collect} busy={false} state={state} tribe={country(stored)} />);
  await act(async () => render(100));
  await act(async () => button('Collect').click());
  await typeQuantity(quantity('timber'), '40');
  // A teammate collected from the first camp. Wheat now sorts ahead of timber.
  await act(async () => render(5));
  expect(quantity('timber')).toHaveValue(40);
  expect(collectButton('timber')).toBeDisabled();
  expect(quantity('wheat')).toHaveValue(30);
  await act(async () => button('Max 25').click());
  expect(quantity('timber')).toHaveValue(25);
  await act(async () => collectButton('timber').click());
  expect(collect).toHaveBeenCalledTimes(1);
  expect(collect).toHaveBeenCalledWith('collect_resource', {item: 'timber', quantity: 25});
});

it('still collects food when there is no room for materials', async () => {
  const collect = jest.fn().mockResolvedValue(true);
  const tribe = country(100);
  tribe.storage!.materials.used = 1000;
  await act(async () => root.render(<Collect act={collect} busy={false} state={state} tribe={tribe} />));
  await act(async () => button('Collect').click());
  expect(container).toHaveTextContent('The warehouse is full');
  expect(collectButton('timber')).toBeNull();
  await act(async () => collectButton('wheat').click());
  expect(collect).toHaveBeenCalledWith('collect_resource', {item: 'wheat', quantity: 30});
});

it('closes on Escape and is gone when nothing waits', async () => {
  await act(async () => root.render(<Collect act={jest.fn()} busy={false} state={state} tribe={country(100)} />));
  await act(async () => button('Collect').click());
  await act(async () => document.dispatchEvent(new KeyboardEvent('keydown', {key: 'Escape'})));
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  expect(document.activeElement).toBe(button('Collect'));
  const empty = {...country(0), output: []} as unknown as Tribe;
  await act(async () => root.render(<Collect act={jest.fn()} busy={false} state={state} tribe={empty} />));
  expect(container).toBeEmptyDOMElement();
});
