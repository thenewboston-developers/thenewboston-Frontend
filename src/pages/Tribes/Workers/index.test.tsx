import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesJob, TribesPanelProps, TribesState} from 'types/tribes';

import {testState} from '../testState';

import Workers, {WorkerQueue} from './index';

jest.mock('utils/gameplayAnalytics', () => ({captureGameplayEvent: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
const action = jest.fn();
const go = jest.fn();

const button = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text)!;
const card = (title: string) =>
  Array.from(container.querySelectorAll('h2'))
    .find((heading) => heading.textContent === title)!
    .closest('section')!;
// Dispatched, as the plots drawn on the map are not HTML elements and have no click() of their own
const click = async (element: Element) =>
  act(async () => {
    element.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  });
const field = <T extends Element = HTMLInputElement>(scope: Element, selector: string) =>
  scope.querySelector<T>(selector)!;
// The price of finishing a building at once, open under its job
const finish = () => container.querySelector<HTMLElement>('[role="group"][aria-label^="Finish the"]');
const labelled = (name: string) => container.querySelector<HTMLButtonElement>(`[aria-label="${name}"]`);
// The lines of the open price: what is paid for, its minutes and its TNB
const lines = () =>
  Array.from(finish()!.querySelectorAll('dl > div')).map((line) =>
    Array.from(line.children)
      .map((cell) => cell.textContent)
      .join('|'),
  );
// Moves the mouse onto an element, or off it. React tells a leave from the mouse going out to somewhere else.
const point = async (element: Element, kind: 'mousemove' | 'mouseout' = 'mousemove') =>
  act(async () => {
    element.dispatchEvent(new MouseEvent(kind, {bubbles: true, relatedTarget: document.body}));
  });
// The tip that floats over the page while the mouse is on the timeline
const tip = () => document.body.querySelector(':scope > [aria-hidden]');
// A plot drawn on the gathering form's map of the country, found by its name
const mapPlot = (name: string) =>
  Array.from(container.querySelectorAll('rect')).find((entry) => entry.querySelector('title')?.textContent === name)!;
const option = (scope: Element, value: string) => field(scope, `input[name="item"][value="${value}"]`);
const submit = async (scope: Element) =>
  act(async () => {
    scope.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
const type = async (input: HTMLInputElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });

const job = (values: Partial<TribesJob> = {}): TribesJob => ({
  completed: 0,
  destination: 'tribe',
  end_at: '2026-12-10T13:00:00Z',
  id: 1,
  item: 'bread',
  kind: 'craft',
  plot_id: 1,
  quantity: 4,
  source: 'tribe',
  start_at: '2026-12-10T11:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
  ...values,
});

// A country with three plots, and the server's word on what each of them holds
const settled = () => {
  const state = testState();
  state.catalog.land = {
    forest: {price: 30, resource: 'timber'},
    plains: {price: 30, resource: 'wheat'},
    quarry: {price: 30, resource: 'stone'},
    sea: {price: 30, resource: 'fish'},
  };
  state.plots = [
    {...state.plots[0], resources: {timber: 40, wheat: 216}},
    {...state.plots[0], id: 3, resources: {timber: 256}, x: 1, y: 1},
    {...state.plots[1], resources: {fish: 256}, tribe_id: 1},
  ];
  return state;
};

// The forms read the address, where a link from the build menu names the material it is short of
const render = async (state: TribesState = testState(), props: Partial<TribesPanelProps> = {}, address = '/') =>
  act(async () => {
    root.render(
      <MemoryRouter initialEntries={[address]} key={address}>
        <Workers
          act={action}
          busy={false}
          canPlay
          go={go}
          now={Date.parse(state.server_time)}
          state={state}
          tribe={state.tribes[0]}
          {...props}
        />
      </MemoryRouter>,
    );
  });

beforeEach(() => {
  jest.clearAllMocks();
  action.mockResolvedValue(true);
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe('the work queue', () => {
  it('shows the job being done, what waits behind it and how much more fits', async () => {
    const state = testState();
    state.jobs = [
      job({completed: 1}),
      job({
        end_at: '2026-12-10T15:00:00Z',
        expected_amount: 20,
        id: 2,
        item: 'wheat',
        kind: 'gather',
        start_at: '2026-12-10T13:00:00Z',
        status: 'queued',
        storage_loss: false,
        storage_warning: true,
      }),
    ];
    await render(state);
    const queue = card('Work queue');
    expect(queue).toHaveTextContent('3hqueued · 21h more fits');
    expect(queue.querySelector('[role="img"]')).toHaveAttribute('aria-label', '3h of work queued. 21h more fits.');
    expect(queue).toHaveTextContent('Crafting now');
    expect(queue).toHaveTextContent('Delivers to country storage');
    expect(queue.querySelector('[role="timer"]')).toHaveAttribute('aria-label', '1h 0m 0s left');
    expect(queue).toHaveTextContent('1 of 4 made');
    expect(queue.querySelector('[role="progressbar"]')).toHaveAttribute('aria-valuenow', '50');
    const next = queue.querySelector('[aria-label="Up next"]')!;
    expect(next).toHaveTextContent('WheatGather');
    expect(next).toHaveTextContent('takes 2h · about 20 expected · on Capital · delivers to country storage');
    expect(next).toHaveTextContent('The silo may be full when this arrives. What does not fit goes to your pack.');
    expect(queue).toHaveTextContent('When a job is cancelled or finished early, the work behind it moves up.');
  });

  it('says what is queued at the part of the timeline under the pointer', async () => {
    const state = testState();
    state.jobs = [
      job({completed: 1}),
      job({
        end_at: '2026-12-10T15:00:00Z',
        expected_amount: 20,
        id: 2,
        item: 'wheat',
        kind: 'gather',
        start_at: '2026-12-10T13:00:00Z',
        status: 'queued',
      }),
    ];
    await render(state);
    const timeline = card('Work queue').querySelector('[role="img"]')!;
    expect(tip()).toBeNull();

    await point(timeline.querySelector('[data-part="2"]')!);
    expect(tip()).toHaveTextContent('Gather · starts in 1h');
    expect(tip()).toHaveTextContent('Wheat');
    expect(tip()).toHaveTextContent('takes 2h');
    expect(tip()).toHaveTextContent('About 20 expected');
    expect(tip()).toHaveTextContent('On Capital · Delivers to country storage');

    await point(timeline.querySelector('[data-part="1"]')!);
    expect(tip()).toHaveTextContent('Crafting now');
    expect(tip()).toHaveTextContent('Bread');
    expect(tip()).toHaveTextContent('1h left');
    expect(tip()).toHaveTextContent('1 of 4 made');

    await point(timeline.querySelector('[data-part="1"]')!, 'mouseout');
    expect(tip()).toBeNull();
  });

  it('says how much more fits where the timeline is empty', async () => {
    await render();
    const track = card('Work queue').querySelector('[role="img"]')!.firstElementChild!;
    await point(track);
    expect(tip()).toHaveTextContent('Nothing queued');
    expect(tip()).toHaveTextContent('Free now · 24h of work fits');
    // The tip is not part of the page's layout, so showing it moves nothing
    expect(tip()!.parentElement).toBe(document.body);
  });

  it('asks before cancelling work', async () => {
    const state = testState();
    state.jobs = [job()];
    await render(state);
    await click(button('Cancel'));
    expect(action).not.toHaveBeenCalled();
    expect(container).toHaveTextContent('Cancel this work?');
    await click(button('Keep'));
    expect(container).not.toHaveTextContent('Cancel this work?');
    await click(button('Cancel'));
    await click(button('Cancel work'));
    expect(action).toHaveBeenCalledWith('cancel_job', {job_id: 1});
    expect(container).not.toHaveTextContent('Cancel this work?');
  });

  it('reorders only the work that has not started', async () => {
    const state = testState();
    const waiting = {start_at: '2026-12-10T13:00:00Z', status: 'queued' as const};
    state.jobs = [
      job({item: 'timber'}),
      job({...waiting, id: 2}),
      job({...waiting, end_at: '2026-12-10T14:00:00Z', id: 3, item: 'lumber', start_at: '2026-12-10T13:30:00Z'}),
    ];
    await render(state);
    expect(labelled('Move timber later')).toBeNull();
    expect(labelled('Move bread earlier')).toBeDisabled();
    expect(labelled('Move lumber later')).toBeDisabled();
    await click(labelled('Move lumber earlier')!);
    expect(action).toHaveBeenCalledWith('move_job', {before_job_id: 2, job_id: 3});
    await click(labelled('Move bread later')!);
    expect(action).toHaveBeenCalledWith('move_job', {before_job_id: null, job_id: 2});
  });

  it('shows what finishing a building at once costs before anything is paid, and pays from the chosen place', async () => {
    const state = testState();
    state.jobs = [
      job({destination: null, end_at: '2026-12-10T13:30:00Z', item: 'farm', kind: 'build', speed_up_price: 90}),
    ];
    await render(state);
    expect(container).toHaveTextContent('Building now');
    expect(container).toHaveTextContent(
      'Finish shows what the price covers, and nothing is paid until you confirm it.',
    );
    expect(finish()).toBeNull();

    await click(button('Finish · 90 TNB'));
    expect(action).not.toHaveBeenCalled();
    expect(button('Finish · 90 TNB')).toHaveAttribute('aria-expanded', 'true');
    expect(finish()).toHaveAttribute('aria-label', 'Finish the farm now');
    expect(document.activeElement).toBe(finish());
    expect(finish()).toHaveTextContent('You pay 1 TNB for each minute until it would be done on its own, at');
    expect(lines()).toEqual(['Construction left|1h 30m|90 TNB']);
    expect(finish()).toHaveTextContent('A started minute counts as a whole one.');
    expect(finish()).not.toHaveTextContent('at the front of your queue');
    expect(finish()).toHaveTextContent('Your wallet holds 1,000 TNB.');

    await click(button('Pay 90 TNB'));
    expect(action).toHaveBeenCalledWith('speed_up', {account: 'personal', job_id: 1, max_price: 90});
    expect(finish()).toBeNull();

    await click(button('Finish · 90 TNB'));
    await click(field(container, 'input[name="finish-1"][value="tribe"]'));
    expect(finish()).toHaveTextContent('The treasury holds 200 TNB.');
    await click(button('Pay 90 TNB'));
    expect(action).toHaveBeenLastCalledWith('speed_up', {account: 'tribe', job_id: 1, max_price: 90});

    await click(button('Finish · 90 TNB'));
    await click(button('Not now'));
    expect(finish()).toBeNull();
    expect(action).toHaveBeenCalledTimes(2);
  });

  it('splits the price of a waiting building into its wait and its construction, and offers the cheaper order', async () => {
    const state = testState();
    const waiting = {start_at: '2026-12-10T13:00:00Z', status: 'queued' as const};
    state.jobs = [
      job({item: 'timber', kind: 'gather'}),
      job({...waiting, end_at: '2026-12-10T14:00:00Z', id: 2}),
      job({
        destination: null,
        end_at: '2026-12-10T15:00:00Z',
        id: 3,
        item: 'house',
        kind: 'build',
        speed_up_price: 180,
        start_at: '2026-12-10T14:00:00Z',
        status: 'queued',
      }),
    ];
    await render(state);
    await click(button('Finish · 180 TNB'));
    expect(finish()).toHaveTextContent('It has not started yet, so that includes its wait in your queue.');
    expect(lines()).toEqual([
      'Waiting in your queue behind timber and bread|2h|120 TNB',
      'Construction|1h|60 TNB',
      'To finish it now|3h|180 TNB',
    ]);
    expect(finish()).toHaveTextContent('It costs 120 TNB at the front of your queue');
    expect(finish()).toHaveTextContent('That is 60 TNB less.');
    expect(finish()).toHaveTextContent('it waits only for the job you are doing now');

    await click(button('Move it first'));
    expect(action).toHaveBeenCalledWith('move_job', {before_job_id: 2, job_id: 3});
    expect(action).toHaveBeenCalledTimes(1);

    // The server's answer puts the house in front of the bread: the wait shrinks and there is nothing left to offer
    state.jobs = [
      state.jobs[0],
      {...state.jobs[2], end_at: '2026-12-10T14:00:00Z', speed_up_price: 120, start_at: '2026-12-10T13:00:00Z'},
      {...state.jobs[1], end_at: '2026-12-10T15:00:00Z', start_at: '2026-12-10T14:00:00Z'},
    ];
    await render({...state});
    expect(lines()).toEqual([
      'Waiting in your queue behind timber|1h|60 TNB',
      'Construction|1h|60 TNB',
      'To finish it now|2h|120 TNB',
    ]);
    expect(finish()).not.toHaveTextContent('at the front of your queue');
    await click(button('Pay 120 TNB'));
    expect(action).toHaveBeenLastCalledWith('speed_up', {account: 'personal', job_id: 3, max_price: 120});
  });

  it('does not let an account pay a price it cannot cover', async () => {
    const state = testState();
    state.viewer!.wallet_balance = 40;
    state.jobs = [
      job({destination: null, end_at: '2026-12-10T13:30:00Z', item: 'farm', kind: 'build', speed_up_price: 90}),
    ];
    await render(state);
    await click(button('Finish · 90 TNB'));
    expect(finish()).toHaveTextContent('Your wallet holds 40 TNB, 50 TNB short of the price.');
    expect(button('Pay 90 TNB')).toBeDisabled();
    await click(field(container, 'input[name="finish-1"][value="tribe"]'));
    expect(finish()).toHaveTextContent('The treasury holds 200 TNB.');
    expect(button('Pay 90 TNB')).toBeEnabled();
  });

  it('asks again when the price has risen above the one that was agreed to', async () => {
    const state = testState();
    const farm = job({
      destination: null,
      end_at: '2026-12-10T14:30:00Z',
      id: 2,
      item: 'farm',
      kind: 'build',
      speed_up_price: 150,
      start_at: '2026-12-10T13:00:00Z',
      status: 'queued',
    });
    state.jobs = [job({item: 'timber', kind: 'gather'}), farm];
    await render(state);
    await click(button('Finish · 150 TNB'));
    // The server refuses: on another screen the farm was moved behind the bread after this price was shown
    action.mockResolvedValue(false);
    await click(button('Pay 150 TNB'));
    expect(action).toHaveBeenCalledWith('speed_up', {account: 'personal', job_id: 2, max_price: 150});
    expect(finish()).not.toHaveTextContent('The price rose');

    state.jobs = [
      state.jobs[0],
      job({end_at: '2026-12-10T14:00:00Z', id: 3, start_at: '2026-12-10T13:00:00Z', status: 'queued'}),
      {...farm, end_at: '2026-12-10T15:30:00Z', speed_up_price: 210, start_at: '2026-12-10T14:00:00Z'},
    ];
    await render({...state});
    expect(finish()).toHaveTextContent(
      'The price rose from the 150 TNB you agreed to, because your queue changed. Nothing was paid.',
    );
    expect(finish()!.querySelector('s')).toHaveAttribute('aria-label', 'was 150 TNB');
    expect(lines()).toEqual([
      'Waiting in your queue behind timber and bread|2h|120 TNB',
      'Construction|1h 30m|90 TNB',
      'To finish it now|3h 30m|150210 TNB',
    ]);
    action.mockResolvedValue(true);
    await click(button('Pay 210 TNB'));
    expect(action).toHaveBeenLastCalledWith('speed_up', {account: 'personal', job_id: 2, max_price: 210});
    expect(finish()).toBeNull();
  });

  it('closes the price when the work is to be cancelled instead', async () => {
    const state = testState();
    state.jobs = [
      job({destination: null, end_at: '2026-12-10T13:30:00Z', item: 'farm', kind: 'build', speed_up_price: 90}),
    ];
    await render(state);
    await click(button('Finish · 90 TNB'));
    await click(button('Cancel'));
    expect(finish()).toBeNull();
    expect(container).toHaveTextContent('Cancel this work?');
  });

  it('offers no paid finish for gathering or crafting', async () => {
    const state = testState();
    state.jobs = [job()];
    await render(state);
    expect(card('Work queue')).not.toHaveTextContent('TNB');
    expect(container.querySelector('input[name^="finish-"]')).toBeNull();
  });

  it('links to Production from the overview, where the forms are not beside it', async () => {
    const state = testState();
    await act(async () => {
      root.render(
        <WorkerQueue
          act={action}
          busy={false}
          canPlay
          go={go}
          now={Date.parse(state.server_time)}
          overview
          state={state}
          tribe={state.tribes[0]}
        />,
      );
    });
    expect(container).toHaveTextContent('Nothing in your queue');
    expect(container).toHaveTextContent('Gather or craft in Production, or place a building on the world map.');
    expect(container).toHaveTextContent('24hfree in your queue');
    await click(button('Queue work'));
    expect(go).toHaveBeenCalledWith('production');
  });
});

describe('gathering', () => {
  it('offers only what the country’s land holds, and only the plots that hold it', async () => {
    await render(settled());
    const gather = card('Gather resources');
    // Timber is the first resource the country has, so the form opens on it with its richest plot chosen
    expect(option(gather, 'timber')).toBeChecked();
    expect(option(gather, 'stone')).toBeDisabled();
    expect(gather).toHaveTextContent('StoneNot on your land');
    expect(gather).toHaveTextContent('2 of 3 plots have timber');
    const where = field<HTMLSelectElement>(gather, 'select[name="plot_id"]');
    expect(Array.from(where.options).map((entry) => entry.textContent)).toEqual(['Southeast forest', 'Capital']);
    await click(option(gather, 'fish'));
    expect(gather).toHaveTextContent('1 of 3 plots has fish');
    expect(Array.from(where.options).map((entry) => entry.textContent)).toEqual(['East waters']);
  });

  it('opens on the resource and the store a link from the build menu asked for', async () => {
    await render(settled(), {}, '/?gather=wheat&to=personal');
    const gather = card('Gather resources');
    expect(option(gather, 'wheat')).toBeChecked();
    expect(field(gather, 'input[name="destination"][value="personal"]')).toBeChecked();
    // The small map marks the capital, which the other plots are named from
    expect(mapPlot('Capital').closest('svg')!.querySelectorAll('circle')).toHaveLength(1);
    // A resource the game does not have is not asked for, and the form opens as it always does
    await render(settled(), {}, '/?gather=gold');
    expect(option(card('Gather resources'), 'timber')).toBeChecked();
    expect(field(card('Gather resources'), 'input[name="destination"][value="tribe"]')).toBeChecked();
  });

  it('queues the hours picked on the plot chosen from the map', async () => {
    await render(settled());
    const gather = card('Gather resources');
    const hours = field(gather, 'input[name="hours"]');
    // The amount is the player's to choose: nothing is filled in ahead of them
    expect(hours.value).toBe('');
    expect(gather).toHaveTextContent('10 timber an hourChoose how long to gather');
    await click(button('4h'));
    expect(hours.value).toBe('4');
    expect(gather).toHaveTextContent('About 40 timber4 hours of work');
    await click(labelled('Hours to gather: one more')!);
    expect(hours.value).toBe('5');
    // The second plot that holds timber, picked on the map
    await click(mapPlot('Capital'));
    await click(field(gather, 'input[name="destination"][value="personal"]'));
    await submit(gather);
    expect(action).toHaveBeenCalledWith('queue_job', {
      destination: 'personal',
      hours: 5,
      item: 'timber',
      kind: 'gather',
      plot_id: 1,
    });
    // The amount is cleared for the next job, and what was chosen stays
    expect(hours.value).toBe('');
    expect(option(gather, 'timber')).toBeChecked();
  });

  it('says what a tool, hunger and a full store do to the haul', async () => {
    const state = settled();
    await render(state);
    const gather = card('Gather resources');
    expect(gather).toHaveTextContent('Carry an axe in your pack to gather twice as much.');
    state.viewer!.inventory = {axe: 1};
    await render(state);
    expect(gather).toHaveTextContent('20 timber an hour');
    expect(gather).toHaveTextContent('The axe in your pack doubles what you gather.');
    state.tribes[0].hungry = true;
    await render(state);
    expect(gather).toHaveTextContent('Your country is hungry, so timber comes in at half speed.');
  });

  it('sends what the warehouse cannot take to the player’s pack, and says so', async () => {
    const state = settled();
    state.tribes[0].storage!.materials = {capacity: 100, used: 75};
    await render(state);
    const gather = card('Gather resources');
    await click(button('2h'));
    expect(gather).not.toHaveTextContent('goes to your pack');
    await click(button('4h'));
    expect(gather).toHaveTextContent(
      'Only 25 spaces are free in the warehouse. About 15 of it goes to your pack instead.',
    );
    // Nothing is lost, so there is nothing to confirm
    expect(gather).not.toHaveTextContent('would be lost');
    await click(button('Queue gathering'));
    expect(action).toHaveBeenCalledWith('queue_job', {
      destination: 'tribe',
      hours: 4,
      item: 'timber',
      kind: 'gather',
      plot_id: 3,
    });
  });

  it('says what a haul that fits in neither would lose, and still lets it be queued', async () => {
    const state = settled();
    state.tribes[0].storage!.materials = {capacity: 100, used: 75};
    state.viewer!.storage = {capacity: 100, used: 90};
    await render(state);
    const gather = card('Gather resources');
    await click(button('2h'));
    expect(gather).not.toHaveTextContent('would be lost');
    expect(button('Queue gathering')).toBeDefined();
    await click(button('4h'));
    expect(gather.querySelector('[role="status"]')).toHaveTextContent(
      'About 5 timber would be lostOnly 25 spaces are free in the warehouse. What the warehouse cannot take goes to your pack, which has room for only 10. Whatever fits in neither is lost.',
    );
    expect(gather.querySelector('dl')).toHaveTextContent('Expected40Warehouse25 freeYour pack10 freeLikely lost5');
    // The pack alone would take less, so it is not offered
    expect(gather.textContent).not.toContain('Deliver to my pack');
    expect(button('Gather 3 hoursAbout 30 timber, all of it fits')).toBeDefined();
    expect(gather).toHaveTextContent('Or queue it anyway, if you expect space to open up before it arrives.');
    // Queueing it stays possible: space can open up before the goods arrive
    expect(button('Queue gathering')).toBeUndefined();
    await click(button('Queue anyway'));
    expect(action).toHaveBeenCalledWith('queue_job', {
      destination: 'tribe',
      hours: 4,
      item: 'timber',
      kind: 'gather',
      plot_id: 3,
    });
  });

  it('offers the place with room and the hours that fit', async () => {
    const state = settled();
    state.tribes[0].storage!.materials = {capacity: 100, used: 75};
    state.viewer!.storage = {capacity: 100, used: 70};
    await render(state);
    const gather = card('Gather resources');
    await click(button('4h'));
    // A pack has no store behind it: it has room for 30 of the 40 and the rest would be lost
    await click(field(gather, 'input[name="destination"][value="personal"]'));
    expect(gather.querySelector('[role="status"]')).toHaveTextContent(
      'About 10 timber would be lostOnly 30 spaces are free in your pack. Whatever does not fit when it arrives is lost.',
    );
    expect(gather.querySelector('dl')).toHaveTextContent('Expected40Free space30 of 100Likely lost10');
    await click(button('Gather 3 hoursAbout 30 timber, all of it fits'));
    expect(field(gather, 'input[name="hours"]').value).toBe('3');
    expect(gather).not.toHaveTextContent('would be lost');
    expect(button('Queue gathering')).toBeDefined();
    // Sent to the country, the warehouse takes 25 and the pack the other 15
    await click(button('4h'));
    await click(button('Deliver to country storageAll of it fits'));
    expect(field(gather, 'input[name="destination"][value="tribe"]')).toBeChecked();
    expect(gather).not.toHaveTextContent('would be lost');
    expect(action).not.toHaveBeenCalled();
  });

  it('delivers to the player’s pack by default when the warehouse is full and the pack is not', async () => {
    const state = settled();
    state.tribes[0].storage!.materials = {capacity: 100, used: 100};
    await render(state);
    const gather = card('Gather resources');
    expect(gather).toHaveTextContent('My pack95 free');
    expect(gather).toHaveTextContent('Country storageWarehouse · full');
    expect(field(gather, 'input[name="destination"][value="personal"]')).toBeChecked();
    expect(gather).not.toHaveTextContent('is full.');
    // Wheat goes to the silo, which has room
    await click(option(gather, 'wheat'));
    expect(field(gather, 'input[name="destination"][value="tribe"]')).toBeChecked();
    await click(option(gather, 'timber'));
    await click(button('2h'));
    await click(button('Queue gathering'));
    expect(action).toHaveBeenCalledWith('queue_job', {
      destination: 'personal',
      hours: 2,
      item: 'timber',
      kind: 'gather',
      plot_id: 3,
    });
  });

  it('keeps the place the player has chosen, and says where a full warehouse sends the haul', async () => {
    const state = settled();
    state.tribes[0].storage!.materials = {capacity: 100, used: 100};
    await render(state);
    const gather = card('Gather resources');
    await click(field(gather, 'input[name="destination"][value="tribe"]'));
    expect(gather).toHaveTextContent('The warehouse is full. What you gather goes to your pack instead.');
    await click(button('2h'));
    expect(gather).toHaveTextContent('The warehouse is full. All of it goes to your pack instead.');
    expect(gather).not.toHaveTextContent('would be lost');
    // Room opening or closing elsewhere does not undo the choice
    state.viewer!.storage = {capacity: 100, used: 0};
    await render(state);
    await click(option(gather, 'wheat'));
    await click(option(gather, 'timber'));
    expect(field(gather, 'input[name="destination"][value="tribe"]')).toBeChecked();
    await click(button('Queue gathering'));
    expect(action).toHaveBeenCalledWith('queue_job', expect.objectContaining({destination: 'tribe'}));
  });

  it('warns about a full store before any hours are chosen, and points to Inventory when nowhere has room', async () => {
    const state = settled();
    state.tribes[0].storage!.materials = {capacity: 100, used: 120};
    state.viewer!.storage = {capacity: 100, used: 100};
    await render(state);
    const gather = card('Gather resources');
    // With no room anywhere the country stays the choice
    expect(field(gather, 'input[name="destination"][value="tribe"]')).toBeChecked();
    expect(gather).toHaveTextContent(
      'The warehouse is full. So is your pack. What you gather is lost unless space opens up before it arrives.',
    );
    expect(button('Queue gathering')).toBeDefined();
    await click(button('1h'));
    expect(gather.querySelector('[role="status"]')).toHaveTextContent(
      'About 10 timber would be lostThe warehouse is full. What the warehouse cannot take goes to your pack, which is full too. Whatever fits in neither is lost.',
    );
    expect(gather.querySelector('dl')).toHaveTextContent('Expected10Warehouse0 freeYour pack0 freeLikely lost10');
    expect(gather).toHaveTextContent('Nowhere else has more room.');
    expect(gather.textContent).not.toContain('Deliver to my pack');
    await click(button('make room in Inventory'));
    expect(go).toHaveBeenCalledWith('inventory');
    // A full pack on its own has nothing behind it
    await click(field(gather, 'input[name="destination"][value="personal"]'));
    await click(button('Max · 24h'));
    await type(field(gather, 'input[name="hours"]'), '');
    expect(gather).toHaveTextContent(
      'Your pack is full. What you gather is lost unless space opens up before it arrives.',
    );
  });

  it('counts the work already queued for the same store', async () => {
    const state = settled();
    state.tribes[0].storage!.materials = {capacity: 100, used: 60};
    // Four hours of timber already on their way to the warehouse take the 40 spaces that are free now
    state.jobs = [
      job({
        end_at: '2026-12-10T16:00:00Z',
        expected_amount: 40,
        item: 'timber',
        kind: 'gather',
        quantity: 40,
        start_at: '2026-12-10T12:00:00Z',
      }),
    ];
    await render(state);
    const gather = card('Gather resources');
    // The country stays the choice while its warehouse shows room
    expect(gather).toHaveTextContent('Country storageWarehouse · 40 free');
    expect(field(gather, 'input[name="destination"][value="tribe"]')).toBeChecked();
    await click(button('1h'));
    expect(gather).toHaveTextContent(
      'The warehouse will be full by then, counting the work already queued. All of it goes to your pack instead.',
    );
    state.viewer!.storage = {capacity: 100, used: 100};
    await render(state);
    expect(gather).toHaveTextContent(
      'About 10 timber would be lostThe warehouse will be full by then, counting the work already queued. What the warehouse cannot take goes to your pack, which is full too.',
    );
  });

  it('cannot queue more hours than the queue has room for', async () => {
    const state = settled();
    state.jobs = [job({end_at: '2026-12-11T09:30:00Z'})];
    await render(state);
    const gather = card('Gather resources');
    expect(gather).toHaveTextContent('up to 2 hours');
    expect(button('4h')).toBeDisabled();
    await type(field(gather, 'input[name="hours"]'), '3');
    expect(gather).toHaveTextContent('Only 2 hours still fit in your queue.');
    expect(button('Queue gathering')).toBeDisabled();
    await submit(gather);
    expect(action).not.toHaveBeenCalled();
    state.jobs = [job({end_at: '2026-12-11T11:30:00Z'})];
    await render(state);
    expect(gather).toHaveTextContent('Your queue has no room for another hour of work.');
    expect(button('Queue gathering')).toBeDisabled();
  });

  it('still offers land and sea when an older server does not say what plots hold', async () => {
    const state = settled();
    state.plots = state.plots.map((plot) => ({...plot, resources: undefined}));
    await render(state);
    const gather = card('Gather resources');
    expect(option(gather, 'stone')).not.toBeDisabled();
    expect(gather).toHaveTextContent('2 plots');
    await click(option(gather, 'fish'));
    expect(field<HTMLSelectElement>(gather, 'select[name="plot_id"]').value).toBe('2');
  });
});

describe('crafting', () => {
  // Wheat for twelve loaves in country storage and for two in the player's own pack
  const stocked = () => {
    const state = testState();
    state.tribes[0].inventory = {wheat: 50};
    state.viewer!.inventory = {wheat: 9};
    return state;
  };

  it('shows what a recipe uses against what the chosen store holds', async () => {
    await render(stocked());
    const craft = card('Craft goods and food');
    expect(option(craft, 'bread')).toBeChecked();
    expect(craft).toHaveTextContent('Bread3m each');
    expect(craft).toHaveTextContent('Country storageEnough for 12');
    expect(craft).toHaveTextContent('My packEnough for 2');
    expect(craft).toHaveTextContent('Wheat50 in country storage4');
    expect(craft).toHaveTextContent('up to 12');
    await click(button('10'));
    expect(craft).toHaveTextContent('Uses for 10');
    expect(craft).toHaveTextContent('Wheat50 in country storage40');
    expect(craft).toHaveTextContent('10 bread30m of work');
    await click(field(craft, 'input[name="source"][value="personal"]'));
    expect(craft).toHaveTextContent('Not enough wheat in your pack. There is enough for 2.');
    expect(button('Queue crafting')).toBeDisabled();
    await click(button('Max'));
    expect(field(craft, 'input[name="quantity"]').value).toBe('2');
    expect(button('Queue crafting')).not.toBeDisabled();
    await submit(craft);
    expect(action).toHaveBeenCalledWith('queue_job', {
      destination: 'tribe',
      item: 'bread',
      kind: 'craft',
      plot_id: 1,
      quantity: 2,
      source: 'personal',
    });
    expect(field(craft, 'input[name="quantity"]').value).toBe('');
  });

  it('locks a recipe until its facility is finished', async () => {
    const state = stocked();
    state.catalog.recipes.iron_ingot = {facility: 'furnace', inputs: {wheat: 1}, seconds: 600};
    await render(state);
    const craft = card('Craft goods and food');
    expect(craft).toHaveTextContent('Iron ingotNeeds furnace');
    await click(option(craft, 'iron_ingot'));
    expect(craft).toHaveTextContent('Needs a finished furnace. Build one on the world map.');
    expect(button('Queue crafting')).toBeDisabled();
    state.plots[0].buildings = ['furnace'];
    await render(state);
    expect(craft).toHaveTextContent('Iron ingot10m each');
    expect(craft).toHaveTextContent('Made in your country’s furnace.');
    expect(button('Queue crafting')).not.toBeDisabled();
  });

  it('does not warn about a full silo when the bread takes the place of its own wheat', async () => {
    const state = stocked();
    state.tribes[0].storage!.food = {capacity: 100, used: 100};
    await render(state);
    const craft = card('Craft goods and food');
    // Made from the silo's wheat, the bread still goes to the silo
    expect(field(craft, 'input[name="destination"][value="tribe"]')).toBeChecked();
    await click(button('5'));
    expect(craft).not.toHaveTextContent('goes to your pack');
    expect(craft).not.toHaveTextContent('would be lost');
    expect(button('Queue crafting')).toBeDefined();
  });

  it('delivers bread made from the pack’s wheat to the pack by default when the silo is full', async () => {
    const state = stocked();
    state.tribes[0].storage!.food = {capacity: 100, used: 100};
    await render(state);
    const craft = card('Craft goods and food');
    await click(field(craft, 'input[name="source"][value="personal"]'));
    expect(field(craft, 'input[name="destination"][value="personal"]')).toBeChecked();
    // Sent to the full silo all the same, each loaf goes to the pack, where it takes the place of its wheat
    await click(field(craft, 'input[name="destination"][value="tribe"]'));
    expect(craft).toHaveTextContent('The silo is full. What you craft goes to your pack instead.');
    await click(button('1'));
    expect(craft).toHaveTextContent('The silo is full. All of it goes to your pack instead.');
    expect(craft).not.toHaveTextContent('would be lost');
    await click(button('Queue crafting'));
    expect(action).toHaveBeenCalledWith('queue_job', {
      destination: 'tribe',
      item: 'bread',
      kind: 'craft',
      plot_id: 1,
      quantity: 1,
      source: 'personal',
    });
  });

  it('says how many go to the pack when the silo has room for some', async () => {
    const state = stocked();
    state.tribes[0].storage!.food = {capacity: 100, used: 97};
    state.viewer!.inventory = {wheat: 40};
    state.viewer!.storage = {capacity: 100, used: 100};
    await render(state);
    const craft = card('Craft goods and food');
    await click(field(craft, 'input[name="source"][value="personal"]'));
    await click(button('5'));
    // A full pack still takes bread made from the wheat it holds
    expect(craft).toHaveTextContent('Only 3 spaces are free in the silo. 2 of them go to your pack instead.');
    expect(craft).not.toHaveTextContent('would be lost');
    expect(button('Queue crafting')).toBeDefined();
  });

  it('offers to make only as many as fit when the pack behind the silo is full as well', async () => {
    const state = stocked();
    // Bread made from the warehouse's goods frees no room in the silo or in the pack
    state.catalog.recipes.bread = {facility: null, inputs: {timber: 1}, seconds: 180};
    state.tribes[0].inventory = {timber: 50};
    state.tribes[0].storage!.food = {capacity: 100, used: 97};
    state.viewer!.storage = {capacity: 100, used: 100};
    await render(state);
    const craft = card('Craft goods and food');
    await click(button('5'));
    expect(craft.querySelector('[role="status"]')).toHaveTextContent(
      '2 bread would be lostOnly 3 spaces are free in the silo. What the silo cannot take goes to your pack, which is full too. Whatever fits in neither is lost.',
    );
    expect(craft.querySelector('dl')).toHaveTextContent('Expected5Silo3 freeYour pack0 freeLikely lost2');
    expect(craft.textContent).not.toContain('Deliver to my pack');
    await click(button('Craft 3All of them fit'));
    expect(field(craft, 'input[name="quantity"]').value).toBe('3');
    expect(craft).not.toHaveTextContent('would be lost');
  });

  it('offers the store the materials came from when a full pack would lose the goods', async () => {
    const state = stocked();
    state.tribes[0].storage!.food = {capacity: 100, used: 100};
    state.viewer!.storage = {capacity: 100, used: 100};
    await render(state);
    const craft = card('Craft goods and food');
    await click(field(craft, 'input[name="destination"][value="personal"]'));
    await click(button('5'));
    expect(craft.querySelector('dl')).toHaveTextContent('Expected5Free space0 of 100Likely lost5');
    // A silo shown as full still takes bread made from the wheat it holds
    await click(button('Deliver to country storageFits where its materials were'));
    expect(field(craft, 'input[name="destination"][value="tribe"]')).toBeChecked();
    expect(craft).not.toHaveTextContent('would be lost');
  });
});

describe('who can queue work', () => {
  it('says why the forms are closed and keeps the queue in view', async () => {
    const state = testState();
    state.tournament.status = 'finished';
    state.jobs = [job()];
    await render(state, {canPlay: false});
    expect(container).toHaveTextContent('This tournament is over. Work can no longer be queued.');
    expect(container).toHaveTextContent('Crafting now');
    expect(button('Cancel')).toBeUndefined();
    expect(container.querySelector('form')).toBeNull();
  });

  it('sends a player without a country to the countries', async () => {
    await render(testState(), {canPlay: false, tribe: undefined});
    expect(container).toHaveTextContent('Join a country to gather, craft and build.');
    expect(container).not.toHaveTextContent('Work queue');
    await click(button('View countries'));
    expect(go).toHaveBeenCalledWith('rosters');
  });

  it('points to the world map for the buildings that produce on their own', async () => {
    const state = testState();
    state.plots[0].buildings = ['farm', 'house', 'house'];
    await render(state);
    const buildings = container.querySelector('[aria-label="Buildings your country has"]')!;
    expect(buildings).toHaveTextContent('House×2');
    expect(buildings).toHaveTextContent('Farm×1');
    await click(button('Open world map'));
    expect(go).toHaveBeenCalledWith('world');
  });
});
