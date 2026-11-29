import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {Tribe, TribesPanelProps, TribesState, TribesWorkOrder} from 'types/tribes';

import Projects from './Projects';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
const action = jest.fn();
let container: HTMLDivElement;
let props: TribesPanelProps;
let root: Root;
const order = (values: Partial<TribesWorkOrder>): TribesWorkOrder => ({
  contributed: 0,
  description: '',
  id: 1,
  item: 'lumber',
  quantity: 10,
  status: 'open',
  title: 'Project',
  tribe_id: 1,
  ...values,
});
const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text);
const click = async (text: string) => act(async () => button(text)!.click());
const field = (name: string) => container.querySelector(`[name="${name}"]`) as HTMLInputElement;
const render = async () => act(async () => root.render(<Projects {...props} />));
const titles = () => Array.from(container.querySelectorAll('h3')).map((entry) => entry.textContent);
const type = async (name: string, value: string) =>
  act(async () => {
    const element = field(name);
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(element), 'value')!.set!.call(element, value);
    element.dispatchEvent(new Event(element.tagName === 'SELECT' ? 'change' : 'input', {bubbles: true}));
  });
const submit = async () =>
  act(async () => {
    field('title')
      .closest('form')!
      .dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });

beforeEach(() => {
  action.mockReset().mockResolvedValue(true);
  props = {
    act: action,
    busy: false,
    canPlay: true,
    now: 0,
    state: {
      catalog: {trade_items: ['timber', 'lumber'], work_order_items: ['timber', 'lumber', 'catapult']},
      tournament: {status: 'active'},
      work_orders: [],
    } as unknown as TribesState,
    tribe: {id: 1} as Tribe,
  };
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('offers to start the first project right where the empty list is', async () => {
  await render();
  expect(container).toHaveTextContent('No projects yet');
  expect(button('New project')).toBeUndefined();
  await click('Start a project');
  expect(document.activeElement).toBe(field('title'));
  expect(container).not.toHaveTextContent('No projects yet');
  await type('title', 'Stock the workshop');
  await type('item', 'lumber');
  await type('quantity', '40');
  await type('description', 'For the first catapults');
  await submit();
  expect(action).toHaveBeenCalledWith('create_work_order', {
    description: 'For the first catapults',
    item: 'lumber',
    quantity: 40,
    title: 'Stock the workshop',
  });
  // The form closes once the project exists
  expect(field('title')).toBeNull();
});

it('keeps the form open with what was typed when the project could not be started', async () => {
  action.mockResolvedValue(false);
  await render();
  await click('Start a project');
  await type('title', 'Stock the workshop');
  await type('quantity', '40');
  await submit();
  expect(action).toHaveBeenCalledTimes(1);
  expect(field('title').value).toBe('Stock the workshop');
});

it('does not send a project without a name or an amount', async () => {
  await render();
  await click('Start a project');
  await submit();
  expect(action).not.toHaveBeenCalled();
});

it('says how the count goes up for the chosen goal', async () => {
  await render();
  await click('Start a project');
  expect(container).toHaveTextContent('Members hand this in from their pack or the warehouse.');
  await type('item', 'catapult');
  expect(container).toHaveTextContent('Nothing to hand in');
  expect(Array.from(container.querySelectorAll('optgroup')).map((group) => group.children.length)).toEqual([2, 1]);
});

it('opens the form from the heading when projects exist and gives the keyboard back when it is closed', async () => {
  props.state.work_orders = [order({title: 'Walls'})];
  await render();
  expect(container).not.toHaveTextContent('No projects yet');
  await click('New project');
  expect(button('New project')).toBeUndefined();
  await click('Cancel');
  expect(field('title')).toBeNull();
  expect(document.activeElement).toBe(button('New project'));
  await click('New project');
  await act(async () => {
    field('title').dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'Escape'}));
  });
  expect(field('title')).toBeNull();
});

it('lists open projects first, newest on top, and points out one that arrives', async () => {
  props.state.work_orders = [
    order({id: 1, title: 'Old open'}),
    order({id: 2, status: 'cancelled', title: 'Dropped'}),
    order({id: 3, status: 'completed', title: 'Done'}),
    order({id: 4, title: 'New open'}),
  ];
  await render();
  expect(titles()).toEqual(['New open', 'Old open', 'Done', 'Dropped']);
  expect(container).toHaveTextContent('2 open');
  // Each project is a box around its heading row; the styling of a box is in its class
  const box = (heading: Element) => heading.parentElement!.parentElement!.className;
  const before = Array.from(container.querySelectorAll('h3')).map(box);
  props = {
    ...props,
    state: {...props.state, work_orders: [...props.state.work_orders, order({id: 5, title: 'Fresh'})]},
  };
  await render();
  expect(titles()[0]).toBe('Fresh');
  const fresh = box(container.querySelector('h3')!);
  expect(before).not.toContain(fresh);
});

it('explains an empty list instead of offering a button to someone who cannot start a project', async () => {
  props.canPlay = false;
  await render();
  expect(container).toHaveTextContent('No projects were started in this tournament.');
  expect(container.querySelector('button')).toBeNull();
  props = {...props, state: {...props.state, tournament: {status: 'upcoming'}} as unknown as TribesState};
  await render();
  expect(container).toHaveTextContent('Projects can be started once the tournament begins.');
  props = {
    ...props,
    state: {...props.state, tournament: {status: 'active'}} as unknown as TribesState,
    tribe: undefined,
  };
  await render();
  expect(container).toHaveTextContent('A tribe’s projects are shown to its own members only.');
});

it('does not offer a new project to someone who can only look at existing ones', async () => {
  props.canPlay = false;
  props.state.work_orders = [order({title: 'Walls'})];
  await render();
  expect(button('New project')).toBeUndefined();
  expect(button('Cancel project & release supplies')).toBeDisabled();
});
