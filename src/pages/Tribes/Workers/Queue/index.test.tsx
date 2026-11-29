import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {TribesJob, TribesState} from 'types/tribes';

import {time} from '../../common';

import {WorkerQueue} from './index';

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const at = (minutes: number) => new Date(Date.UTC(2026, 10, 26, 12, minutes)).toISOString();
const now = new Date(at(10)).getTime();
const job = (id: number, fields: Partial<TribesJob>): TribesJob => ({
  completed: 0,
  destination: 'tribe',
  end_at: at(60),
  id,
  item: 'timber',
  kind: 'gather',
  plot_id: 1,
  quantity: 40,
  source: 'tribe',
  start_at: at(0),
  status: 'queued',
  tribe_id: 1,
  user_id: 7,
  ...fields,
});
const makeState = (jobs: TribesJob[]) =>
  ({
    catalog: {
      buildings: {workshop: {land: ['forest'], resource: null}},
      defenses: {barricade: 30},
      queue_seconds: 86400,
      recipes: {
        barricade: {facility: null, inputs: {lumber: 5}, seconds: 900},
        lumber: {facility: null, inputs: {timber: 2}, seconds: 120},
        workshop: {facility: null, inputs: {timber: 30}, seconds: 3600},
      },
      units: {},
    },
    jobs,
    plots: [{buildings: [], id: 1, price: 40, terrain: 'forest', tribe_id: 1, x: 0, y: 0}],
    viewer: {id: 7},
  }) as unknown as TribesState;

// A worker building a workshop until 13:00, then: timber (1h), lumber (20m), a barricade (15m)
const queue = () => [
  job(1, {destination: null, end_at: at(60), item: 'workshop', kind: 'build', quantity: 1, status: 'working'}),
  job(2, {end_at: at(120), start_at: at(60)}),
  job(3, {destination: 'personal', end_at: at(140), item: 'lumber', kind: 'craft', quantity: 10, start_at: at(120)}),
  job(4, {destination: null, end_at: at(155), item: 'barricade', kind: 'craft', quantity: 1, start_at: at(140)}),
];

let action: jest.Mock;
// The real hook swaps in the server's answer before a move settles. These tests keep one state, so a move that
// should stay on screen is left waiting for its answer.
const unanswered = () => {
  action.mockReturnValue(
    new Promise<boolean>(() => {
      // Never settles
    }),
  );
};
let container: HTMLDivElement;
let root: Root;

const control = (label: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) =>
    entry.getAttribute('aria-label')?.startsWith(label),
  )!;
const render = async (state: TribesState, props: {busy?: boolean; canPlay?: boolean} = {}) =>
  act(async () => root.render(<WorkerQueue act={action} busy={false} canPlay now={now} state={state} {...props} />));
const titles = () => Array.from(container.querySelectorAll('li strong')).map((entry) => entry.textContent);
const starts = () =>
  Array.from(container.querySelectorAll('li small:first-of-type')).map((entry) => entry.textContent!.split(' · ')[0]);

beforeEach(() => {
  action = jest.fn().mockResolvedValue(true);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('says where each job ends up, and never sends a building to a pack or the warehouse', async () => {
  await render(makeState(queue()));
  expect(container).toHaveTextContent('NowBuild · Workshop');
  expect(container).toHaveTextContent('Being built on Forest (1, 1)');
  expect(titles()).toEqual(['Gather · Timber', 'Craft · Lumber', 'Craft · Barricade']);
  const rows = Array.from(container.querySelectorAll('li')).map((entry) => entry.textContent);
  expect(rows[0]).toContain(`Starts ${time(at(60))} · 1h 0m40 for the warehouse`);
  expect(rows[1]).toContain(`Starts ${time(at(120))} · 20m10 for your pack`);
  expect(rows[2]).toContain(`Starts ${time(at(140))} · 15m1 to station at Forest (1, 1)`);
  expect(container).not.toHaveTextContent('goes to');
});

it('lists unstarted work in the order it runs, whatever order it was queued in', async () => {
  const [working, timber, lumber, barricade] = queue();
  await render(
    makeState([
      {...barricade, end_at: at(75), start_at: at(60)},
      working,
      {...lumber, end_at: at(95), start_at: at(75)},
      {...timber, end_at: at(155), start_at: at(95)},
    ]),
  );
  expect(titles()).toEqual(['Craft · Barricade', 'Craft · Lumber', 'Gather · Timber']);
});

it('moves a job with the arrows, showing the new order and start times at once', async () => {
  let settle: (value: boolean) => void = () => undefined;
  action.mockReturnValue(
    new Promise<boolean>((resolve) => {
      settle = resolve;
    }),
  );
  await render(makeState(queue()));
  expect(control('Move up: Gather · Timber')).toBeDisabled();
  expect(control('Move down: Craft · Barricade')).toBeDisabled();
  await act(async () => control('Move down: Gather · Timber').click());
  expect(action).toHaveBeenCalledWith('move_job', {before_job_id: 4, job_id: 2});
  expect(titles()).toEqual(['Craft · Lumber', 'Gather · Timber', 'Craft · Barricade']);
  expect(starts()).toEqual([`Starts ${time(at(60))}`, `Starts ${time(at(80))}`, `Starts ${time(at(140))}`]);
  expect(document.activeElement).toBe(control('Move down: Gather · Timber'));
  expect(container).toHaveTextContent('Gather · Timber moved to position 2 of 3.');
  // The answer never arrived with a new order, so the rows go back to the order the server still has
  await act(async () => settle(false));
  expect(titles()).toEqual(['Gather · Timber', 'Craft · Lumber', 'Craft · Barricade']);
});

it('moves a job last without naming a job to go in front of, and keeps the keyboard on the row', async () => {
  unanswered();
  await render(makeState(queue()));
  await act(async () => control('Move down: Craft · Lumber').click());
  expect(action).toHaveBeenCalledWith('move_job', {before_job_id: null, job_id: 3});
  expect(titles()).toEqual(['Gather · Timber', 'Craft · Barricade', 'Craft · Lumber']);
  // The arrow that was used is switched off at the end of the list, so the handle takes the keyboard
  expect(control('Move down: Craft · Lumber')).toBeDisabled();
  expect(document.activeElement).toBe(control('Reorder Craft · Lumber'));
  const press = (label: string, key: string) =>
    act(async () => {
      control(label).dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key}));
    });
  await press('Reorder Craft · Barricade', 'ArrowUp');
  expect(action).toHaveBeenLastCalledWith('move_job', {before_job_id: 2, job_id: 4});
  expect(titles()).toEqual(['Craft · Barricade', 'Gather · Timber', 'Craft · Lumber']);
  expect(document.activeElement).toBe(control('Reorder Craft · Barricade'));
  // Already first, and already last: neither key has anywhere to go
  await press('Reorder Craft · Barricade', 'ArrowUp');
  await press('Reorder Craft · Lumber', 'ArrowDown');
  expect(action).toHaveBeenCalledTimes(2);
});

it('drags a job by its handle past its neighbours', async () => {
  unanswered();
  await render(makeState(queue()));
  const list = container.querySelector('ol')!;
  const rect = (top: number, height: number) => ({bottom: top + height, height, top}) as DOMRect;
  list.getBoundingClientRect = () => rect(100, 180);
  Array.from(list.children).forEach((row, index) => {
    row.getBoundingClientRect = () => rect(100 + index * 60, 60);
  });
  const grip = control('Reorder Gather · Timber');
  const pointer = (type: string, clientY: number) =>
    act(async () => {
      const event = new MouseEvent(type, {bubbles: true, button: 0, clientY});
      Object.assign(event, {isPrimary: true, pointerId: 1});
      grip.dispatchEvent(event);
    });
  await pointer('pointerdown', 130);
  // Not yet half way across the next row: nothing gives way
  await pointer('pointermove', 155);
  expect(starts()[1]).toBe(`Starts ${time(at(120))}`);
  // Past the middle of the second row and short of the middle of the third
  await pointer('pointermove', 165);
  expect((list.children[0] as HTMLElement).style.transform).toBe('translateY(35px)');
  expect((list.children[1] as HTMLElement).style.transform).toBe('translateY(-60px)');
  expect((list.children[2] as HTMLElement).style.transform).toBe('translateY(0px)');
  // The times already show what letting go would do: lumber first, then the timber
  expect(starts()).toEqual([`Starts ${time(at(80))}`, `Starts ${time(at(60))}`, `Starts ${time(at(140))}`]);
  expect(action).not.toHaveBeenCalled();
  await pointer('pointermove', 400);
  expect((list.children[0] as HTMLElement).style.transform).toBe('translateY(120px)');
  await pointer('pointerup', 400);
  expect(action).toHaveBeenCalledWith('move_job', {before_job_id: null, job_id: 2});
  expect(titles()).toEqual(['Craft · Lumber', 'Craft · Barricade', 'Gather · Timber']);
  expect((list.children[0] as HTMLElement).style.transform).toBe('');
});

it('puts a dragged job back when it is let go where it started', async () => {
  await render(makeState(queue()));
  const list = container.querySelector('ol')!;
  const rect = (top: number, height: number) => ({bottom: top + height, height, top}) as DOMRect;
  list.getBoundingClientRect = () => rect(100, 180);
  Array.from(list.children).forEach((row, index) => {
    row.getBoundingClientRect = () => rect(100 + index * 60, 60);
  });
  const grip = control('Reorder Craft · Lumber');
  const pointer = (type: string, clientY: number) =>
    act(async () => {
      const event = new MouseEvent(type, {bubbles: true, button: 0, clientY});
      Object.assign(event, {isPrimary: true, pointerId: 1});
      grip.dispatchEvent(event);
    });
  await pointer('pointerdown', 190);
  await pointer('pointermove', 120);
  expect(starts()[1]).toBe(`Starts ${time(at(60))}`);
  await pointer('pointermove', 195);
  await pointer('pointerup', 195);
  expect(action).not.toHaveBeenCalled();
  expect(titles()).toEqual(['Gather · Timber', 'Craft · Lumber', 'Craft · Barricade']);
});

it('offers nothing to reorder with a single unstarted job, and locks moves when play is closed', async () => {
  const [working, timber] = queue();
  await render(makeState([working, timber]));
  expect(control('Reorder')).toBeUndefined();
  expect(control('Move up')).toBeUndefined();
  expect(container).not.toHaveTextContent('Drag a handle');
  await render(makeState(queue()), {canPlay: false});
  expect(control('Reorder Gather · Timber')).toBeDisabled();
  expect(control('Move down: Gather · Timber')).toBeDisabled();
  expect(control('Cancel Gather · Timber')).toBeDisabled();
});

it('ignores a move while another action is on its way', async () => {
  await render(makeState(queue()), {busy: true});
  await act(async () => control('Move down: Gather · Timber').click());
  expect(action).not.toHaveBeenCalled();
  expect(titles()).toEqual(['Gather · Timber', 'Craft · Lumber', 'Craft · Barricade']);
});

it('points out idle time left by an earlier cancellation and closes it on request', async () => {
  const [, timber, lumber] = queue();
  await render(makeState([timber, lumber]));
  // Nothing is under way and the first job is not due for another 50 minutes
  expect(container).toHaveTextContent('Your worker stands idle for 50m before the queued work is done.');
  await act(async () =>
    Array.from(container.querySelectorAll('button'))
      .find((entry) => entry.textContent === 'Close the gap')!
      .click(),
  );
  expect(action).toHaveBeenCalledWith('move_job', {before_job_id: 3, job_id: 2});
});

it('cancels work under way and unstarted work by job', async () => {
  await render(makeState(queue()));
  await act(async () =>
    Array.from(container.querySelectorAll('button'))
      .find((entry) => entry.textContent === 'Cancel remaining')!
      .click(),
  );
  expect(action).toHaveBeenLastCalledWith('cancel_job', {job_id: 1});
  await act(async () => control('Cancel Craft · Lumber').click());
  expect(action).toHaveBeenLastCalledWith('cancel_job', {job_id: 3});
});
