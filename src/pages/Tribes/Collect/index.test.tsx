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
  expect(panel).toHaveTextContent('keep them until a citizen collects them');
  expect(Array.from(panel.querySelectorAll('li')).map((row) => row.textContent)).toEqual([
    '120 timberin 2 lumber campsinto thewarehouse1 stopped',
    '30 wheatin one farminto thefood store',
  ]);
  // The warehouse cannot take everything, and says so
  expect(panel).toHaveTextContent('The warehouse has room for 50 of the 120 waiting for it.');
  await act(async () => button('Collect everything').click());
  expect(collect).toHaveBeenCalledWith('collect_all');
  expect(container.querySelector('[role="dialog"]')).toBeNull();
  await act(async () => trigger.click());
  await act(async () => button('Warehouse and food store').click());
  expect(go).toHaveBeenCalledWith('inventory');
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
