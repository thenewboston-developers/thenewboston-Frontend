import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesAccount, TribesJob, TribesPanelProps, TribesSite, TribesState} from 'types/tribes';
import {captureGameplayEvent} from 'utils/gameplayAnalytics';

import ItemIcon from '../art/ItemIcon';
import {testState} from '../testState';

import Craft from './Craft';
import Workers, {WorkerQueue} from './index';
import {clock} from './model';
import {supplyColors} from './Styles';

jest.mock('utils/gameplayAnalytics', () => ({captureGameplayEvent: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

// The test tournament's server time
const NOW = Date.parse('2026-12-10T12:00:00Z');
const NO_SITES = {
  food_store: null,
  furnace: null,
  shipping_depot: null,
  treasury: null,
  warehouse: null,
  workshop: null,
};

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
// A pointer pressed, moved or let go over an element. The test DOM has no PointerEvent, so a mouse event carries what
// a pointer event would.
const pointer = async (element: Element, kind: 'pointerdown' | 'pointermove' | 'pointerup', clientY: number) =>
  act(async () => {
    const event = new MouseEvent(kind, {bubbles: true, button: 0, cancelable: true, clientY});
    Object.defineProperties(event, {isPrimary: {value: true}, pointerId: {value: 1}});
    element.dispatchEvent(event);
  });
// Gives each waiting job a height of 60 and stacks them from the top of their list, as a browser would lay them out
const stack = (list: Element) =>
  Array.from(list.children).forEach((row, index) =>
    jest.spyOn(row, 'getBoundingClientRect').mockReturnValue({
      bottom: index * 60 + 60,
      height: 60,
      left: 0,
      right: 300,
      toJSON: () => ({}),
      top: index * 60,
      width: 300,
      x: 0,
      y: index * 60,
    }),
  );
// A color as the page's styles report it back
const painted = (color: string) => {
  const swatch = document.createElement('i');
  swatch.style.background = color;
  return swatch.style.background;
};
// The tip that floats over the page while the mouse is on the timeline
const tip = () => document.body.querySelector(':scope > [aria-hidden]');
// A plot drawn on the gathering form's map of the country, found by its id
const mapPlot = (id: number) => container.querySelector<SVGRectElement>(`rect[data-part="${id}"]`)!;
// The plot a gather is queued on, which is chosen on the map
const chosenPlot = (scope: Element) => field<HTMLInputElement>(scope, 'input[name="plot_id"]').value;
// What the map offers to a keyboard or a screen reader, in the order the plots are drawn
const mapChoices = (scope: Element) =>
  Array.from(scope.querySelectorAll('[role="radio"]')).map((entry) => entry.getAttribute('aria-label'));
const press = async (element: Element, key: string) =>
  act(async () => {
    element.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key}));
  });
const option = (scope: Element, value: string) => field(scope, `input[name="item"][value="${value}"]`);
// What a form offers to gather or to craft, in the order it lists them
const offered = (scope: Element) =>
  Array.from(scope.querySelectorAll<HTMLInputElement>('input[name="item"]')).map((entry) => entry.value);
// The choice of where a craft's materials come from
const source = (scope: Element, account: TribesAccount) => field(scope, `input[name="source"][value="${account}"]`);
const submit = async (scope: Element) =>
  act(async () => {
    scope.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true}));
  });
const type = async (input: HTMLInputElement, value: string) =>
  act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', {bubbles: true}));
  });

// Four loaves of bread being made by hand from the country's wheat, half done
const job = (values: Partial<TribesJob> = {}): TribesJob => ({
  completed: 0,
  destination: 'tribe',
  end_at: '2026-12-10T13:00:00Z',
  id: 1,
  item: 'bread',
  kind: 'craft',
  plot_id: null,
  quantity: 4,
  source: 'tribe',
  start_at: '2026-12-10T11:00:00Z',
  status: 'working',
  tribe_id: 1,
  user_id: 1,
  ...values,
});

// A farm being built on the capital, which the server prices for finishing early
const farm = (values: Partial<TribesJob> = {}) =>
  job({
    destination: null,
    end_at: '2026-12-10T13:30:00Z',
    item: 'farm',
    kind: 'build',
    plot_id: 1,
    speed_up_price: 90,
    ...values,
  });

// Two hours of timber gathered on the capital for the viewer's own pack, half done
const gathering = (values: Partial<TribesJob> = {}) =>
  job({
    destination: 'personal',
    expected_amount: 20,
    item: 'timber',
    kind: 'gather',
    plot_id: 1,
    quantity: 20,
    source: 'personal',
    ...values,
  });

// Work that waits behind the job under way
const waiting = {start_at: '2026-12-10T13:00:00Z', status: 'queued' as const};

const site = (status = 'ready'): TribesSite => ({id: 7, level: 1, plot_id: 1, status, x: 0, y: 0});

// A country with three plots, and the server's word on what each of them holds
const settled = () => {
  const state = testState();
  state.catalog.land = {
    forest: {price: 30, resource: 'timber'},
    plains: {price: 30, resource: 'wheat'},
    quarry: {price: 30, resource: 'stone'},
    sea: {price: 30, resource: 'fish'},
  };
  state.catalog.recipes.smoked_fish = {facility: null, inputs: {fish: 4}, seconds: 180};
  state.plots = [
    {...state.plots[0], resources: {timber: 40, wheat: 216}},
    {...state.plots[0], id: 3, resources: {timber: 256}, x: 1, y: 1},
    {...state.plots[1], resources: {fish: 256}, tribe_id: 1},
  ];
  return state;
};

const surveyed = () => {
  const state = settled();
  state.plots[0].gathering = {
    timber: {buildings: 1, estimated_hour_yield: 8, remaining: 500, renewable: true, workers: 2},
  };
  state.plots[1].gathering = {
    timber: {buildings: 0, estimated_hour_yield: 10, remaining: 1200, renewable: true, workers: 0},
  };
  return state;
};

// A catalog with goods made by hand, at the furnace and at the workshop, next to the building, the weapon and the
// defense it also has recipes for. The country holds wheat for twelve loaves and timber for ten lumber, and the
// player's pack wheat for two loaves.
const stocked = () => {
  const state = testState();
  Object.assign(state.catalog.recipes, {
    axe: {facility: 'workshop', inputs: {iron_ingot: 2, lumber: 2}, seconds: 1800},
    iron_ingot: {facility: 'furnace', inputs: {coal: 1, iron_ore: 2}, seconds: 180},
    lumber: {facility: null, inputs: {timber: 2}, seconds: 120},
    smoked_fish: {facility: null, inputs: {fish: 4}, seconds: 180},
    stone_wall: {facility: null, inputs: {stone_block: 10}, seconds: 1800},
  });
  state.tribes[0].inventory = {timber: 20, wheat: 50};
  state.tribes[0].storage = {food: {capacity: 100, used: 50}, materials: {capacity: 100, used: 20}};
  state.viewer!.inventory = {wheat: 9};
  state.viewer!.storage = {capacity: 100, used: 9};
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

// The crafting form on its own, as the map shows it for the country's furnace or workshop
const renderCraft = async (state: TribesState, facility: string) =>
  act(async () => {
    root.render(
      <MemoryRouter>
        <Craft
          act={action}
          busy={false}
          canPlay
          facility={facility}
          go={go}
          now={Date.parse(state.server_time)}
          state={state}
          tribe={state.tribes[0]}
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
  it('shows the job being done, what waits behind it and where the goods of each go', async () => {
    const state = testState();
    state.jobs = [job({completed: 1}), gathering({...waiting, end_at: '2026-12-10T15:00:00Z', id: 2, item: 'wheat'})];
    await render(state);
    const queue = card('Work queue');
    const timeline = queue.querySelector('[role="img"]')!;
    // The totals are written right above the bar they describe, not beside the card's title
    expect(timeline.firstElementChild).toHaveTextContent('3h queued21h more fits');
    expect(queue.querySelector('h2')!.parentElement!.parentElement).not.toHaveTextContent('queued');
    expect(timeline).toHaveAttribute('aria-label', '3h of work queued. 21h more fits.');
    // Bread made by hand is tied to no plot, and it goes back to where its wheat came from
    expect(queue).toHaveTextContent('Crafting nowBreadGoes back to the food store');
    expect(queue.querySelector('[role="timer"]')).toHaveAttribute('aria-label', '1h 0m 0s left');
    expect(queue).toHaveTextContent('1 of 4 made');
    expect(queue.querySelector('[role="progressbar"]')).toHaveAttribute('aria-valuenow', '50');
    const next = queue.querySelector('[aria-label="Up next"]')!;
    expect(next).toHaveTextContent('WheatGather');
    expect(next).toHaveTextContent('takes 2h · about 20 expected · on Capital · goes to your pack');
    expect(queue).toHaveTextContent('Cancel shows what comes back before anything is cancelled.');
    expect(queue).toHaveTextContent(
      'When a job is cancelled, finished early or stopped by a full pack, the work behind it moves up.',
    );
  });

  it('places work at the furnace by the building, and a craft done by hand nowhere', async () => {
    const state = stocked();
    state.jobs = [
      job({facility_id: 7, item: 'iron_ingot', plot_id: 1}),
      job({
        ...waiting,
        destination: 'personal',
        end_at: '2026-12-10T14:00:00Z',
        id: 2,
        item: 'lumber',
        source: 'personal',
      }),
    ];
    await render(state);
    const queue = card('Work queue');
    expect(queue).toHaveTextContent('Crafting nowIron ingotAt the furnace · Goes back to the warehouse');
    const next = queue.querySelector('[aria-label="Up next"]')!;
    expect(next).toHaveTextContent('LumberCraft');
    expect(next).toHaveTextContent('takes 1h · 4 to make · goes back to your pack');
    expect(queue).not.toHaveTextContent('Capital');
  });

  it('says what is queued at the part of the timeline under the pointer', async () => {
    const state = testState();
    state.jobs = [job({completed: 1}), gathering({...waiting, end_at: '2026-12-10T15:00:00Z', id: 2, item: 'wheat'})];
    await render(state);
    const timeline = card('Work queue').querySelector('[role="img"]')!;
    expect(tip()).toBeNull();

    await point(timeline.querySelector('[data-part="2"]')!);
    expect(tip()).toHaveTextContent('Gather · starts in 1h');
    expect(tip()).toHaveTextContent('Wheat');
    expect(tip()).toHaveTextContent('takes 2h');
    expect(tip()).toHaveTextContent('About 20 expected');
    expect(tip()).toHaveTextContent('On Capital · Goes to your pack');

    await point(timeline.querySelector('[data-part="1"]')!);
    expect(tip()).toHaveTextContent('Crafting now');
    expect(tip()).toHaveTextContent('Bread');
    expect(tip()).toHaveTextContent('1h left');
    expect(tip()).toHaveTextContent('1 of 4 made');
    expect(tip()).toHaveTextContent('Goes back to the food store');

    await point(timeline.querySelector('[data-part="1"]')!, 'mouseout');
    expect(tip()).toBeNull();
  });

  it('says how much more fits where the timeline is empty', async () => {
    await render();
    // The bar itself, under the totals written above it
    const track = card('Work queue').querySelector('[role="img"]')!.children[1];
    await point(track);
    expect(tip()).toHaveTextContent('Nothing queued');
    expect(tip()).toHaveTextContent('Free now · 24h of work fits');
    // The tip is not part of the page's layout, so showing it moves nothing
    expect(tip()!.parentElement).toBe(document.body);
  });

  it('says what became of a gather that a full pack stopped, under the queue it has left', async () => {
    const state = testState();
    const stopped = gathering({
      completed: 10,
      end_at: '2026-12-10T11:30:00Z',
      expected_amount: 40,
      id: 2,
      start_at: '2026-12-10T10:30:00Z',
      status: 'completed',
      stopped: 'pack_full',
    });
    state.jobs = [job(), stopped];
    await render(state);
    const queue = card('Work queue');
    // The note comes last in the card, so nothing above it moves when it appears
    const note = queue.lastElementChild!;
    expect(note).toHaveAttribute('role', 'status');
    expect(note).toHaveTextContent(
      `You gathered 10 of about 40 timber and stopped at ${clock(Date.parse(stopped.end_at), NOW)}: your pack was full.`,
    );
    expect(note).toHaveTextContent(
      'A stopped gather does not start again. Make room in your pack, then queue another.',
    );
    // The gather is over, so it is not listed with the work still to do
    expect(queue).not.toHaveTextContent('Gathering now');
    expect(queue.querySelector('[aria-label="Up next"]')).toBeNull();
    // Before the server says where the country's stores stand, room is made from the Inventory page
    await click(button('Make room in your pack'));
    expect(go).toHaveBeenCalledWith('inventory');

    // It stays in view under an empty queue, and offers nothing to someone who cannot play
    state.jobs = [stopped];
    await render(state, {canPlay: false});
    expect(queue).toHaveTextContent('Nothing in your queue');
    expect(queue.lastElementChild).toHaveTextContent('your pack was full.');
    expect(queue.lastElementChild).not.toHaveTextContent('Make room in your pack');
  });

  it('asks before cancelling work', async () => {
    const state = testState();
    state.jobs = [job()];
    await render(state);
    await click(button('Cancel'));
    expect(action).not.toHaveBeenCalled();
    expect(container).toHaveTextContent('Cancel crafting: Bread?');
    expect(button('Keep it')).toHaveFocus();
    await click(button('Keep it'));
    expect(container).not.toHaveTextContent('Cancel crafting: Bread?');
    expect(button('Cancel')).toHaveFocus();
    await click(button('Cancel'));
    await click(button('Cancel work'));
    expect(action).toHaveBeenCalledWith('cancel_job', {job_id: 1});
    expect(container).not.toHaveTextContent('Cancel crafting: Bread?');
  });

  it('says what cancelling gives back and what it moves up, before anything is cancelled', async () => {
    const state = testState();
    state.jobs = [
      job({completed: 1, refund: {items: {wheat: 12}, tnb: 0}}),
      gathering({...waiting, end_at: '2026-12-10T15:00:00Z', id: 2, refund: {items: {}, tnb: 0}}),
    ];
    await render(state);
    await click(button('Cancel'));
    const queue = card('Work queue');
    expect(queue).toHaveTextContent('Comes back12 wheatto the food store');
    expect(queue).toHaveTextContent('You keepThe 1 bread already made');
    expect(queue).toHaveTextContent(
      `Timber moves up and starts around ${clock(NOW, NOW)} instead of ${clock(Date.parse('2026-12-10T13:00:00Z'), NOW)}.`,
    );
    // Escape keeps the work, as Keep it does
    await press(button('Keep it'), 'Escape');
    expect(queue).not.toHaveTextContent('Comes back');
    expect(action).not.toHaveBeenCalled();
    // Gathering sets nothing aside, so nothing comes back
    await click(queue.querySelector('[data-job="2"] [data-control="cancel"]')!);
    expect(queue).toHaveTextContent('Comes backNothing: this work has no materials set aside.');
  });

  it('brings waiting work to the front with one press', async () => {
    const state = testState();
    state.jobs = [
      gathering(),
      job({...waiting, id: 2}),
      job({...waiting, end_at: '2026-12-10T14:00:00Z', id: 3, item: 'lumber', start_at: '2026-12-10T13:30:00Z'}),
      job({...waiting, end_at: '2026-12-10T14:30:00Z', id: 4, item: 'axe', start_at: '2026-12-10T14:00:00Z'}),
    ];
    await render(state);
    expect(labelled('Do bread next')).toBeDisabled();
    await click(labelled('Do axe next')!);
    expect(action).toHaveBeenCalledWith('move_job', {before_job_id: 2, job_id: 4});
  });

  it('shows what every citizen has under construction, and opens its place on the map', async () => {
    const state = testState();
    state.jobs = [
      job({building_id: 9, destination: null, item: 'farm', kind: 'build', plot_id: 1, user_id: 2}),
      gathering({...waiting, id: 2}),
    ];
    await render(state);
    const sites = card('Under construction');
    expect(sites.querySelectorAll('li')).toHaveLength(1);
    expect(sites).toHaveTextContent('Queued by alex');
    expect(sites).toHaveTextContent(`Done around ${clock(Date.parse('2026-12-10T13:00:00Z'), NOW)} · 1h 0m from now`);
    await click(labelled('Show Farm on the map')!);
    expect(go).toHaveBeenCalledWith('world?plot=1&target=9');
  });

  it('reorders only the work that has not started', async () => {
    const state = testState();
    state.jobs = [
      gathering(),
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

  it('reorders waiting work by dragging it by its handle, and says the new order before letting go', async () => {
    const state = testState();
    state.jobs = [
      gathering(),
      job({...waiting, end_at: '2026-12-10T14:00:00Z', id: 2}),
      job({...waiting, end_at: '2026-12-10T14:30:00Z', id: 3, item: 'lumber', start_at: '2026-12-10T14:00:00Z'}),
      job({...waiting, end_at: '2026-12-10T15:00:00Z', id: 4, item: 'stone_block', start_at: '2026-12-10T14:30:00Z'}),
    ];
    await render(state);
    expect(container).toHaveTextContent('Up next drag a handle or use the arrows to reorder');
    const list = field(container, 'ol[aria-label="Up next"]');
    stack(list);
    const grip = labelled('Reorder Bread, place 1 of 3. Drag, or press the up and down arrow keys.')!;
    await pointer(grip, 'pointerdown', 30);
    // Held past the middles of both jobs below it, the bread goes last, and starts after them
    await pointer(grip, 'pointermove', 160);
    expect(grip).toHaveAttribute(
      'aria-label',
      'Reorder Bread, place 3 of 3. Drag, or press the up and down arrow keys.',
    );
    expect(list.children[0]).toHaveTextContent(`Starts ${clock(Date.parse('2026-12-10T14:00:00Z'), NOW)}`);
    expect(list.children[1]).toHaveTextContent(`Starts ${clock(Date.parse('2026-12-10T13:00:00Z'), NOW)}`);
    expect(action).not.toHaveBeenCalled();
    await pointer(grip, 'pointerup', 160);
    expect(action).toHaveBeenCalledWith('move_job', {before_job_id: null, job_id: 2});
  });

  it('moves waiting work with the arrow keys on its handle, and says where it went', async () => {
    const state = testState();
    state.jobs = [
      gathering(),
      job({...waiting, id: 2}),
      job({...waiting, end_at: '2026-12-10T14:00:00Z', id: 3, item: 'lumber', start_at: '2026-12-10T13:30:00Z'}),
    ];
    await render(state);
    await press(labelled('Reorder Lumber, place 2 of 2. Drag, or press the up and down arrow keys.')!, 'ArrowUp');
    expect(action).toHaveBeenCalledWith('move_job', {before_job_id: 2, job_id: 3});
    expect(field(container, '[aria-live="polite"]')).toHaveTextContent('Lumber moved to place 1 of 2.');
  });

  it('shows a fellow citizen’s queue when their name is chosen, with nothing in it to change', async () => {
    const state = testState();
    state.jobs = [
      job(),
      gathering({id: 5, user_id: 2}),
      job({...waiting, end_at: '2026-12-10T14:00:00Z', id: 6, item: 'lumber', user_id: 2}),
    ];
    await render(state);
    const queue = card('Work queue');
    const whose = field(queue, '[aria-label="Whose queue to show"]');
    // Each name says how long that citizen's work runs
    expect(whose).toHaveTextContent('You1h');
    expect(whose).toHaveTextContent('alex2h');
    expect(labelled('Your queue, 1h of work')).toHaveAttribute('aria-pressed', 'true');
    expect(queue).not.toHaveTextContent('Timber');
    await click(labelled('alex’s queue, 2h of work')!);
    expect(labelled('alex’s queue, 2h of work')).toHaveAttribute('aria-pressed', 'true');
    expect(queue).toHaveTextContent('alex’s workWork queue');
    expect(queue).toHaveTextContent('Gathering nowTimberOn Capital · Goes to their pack');
    expect(queue).toHaveTextContent('Lumber');
    expect(queue).not.toHaveTextContent('Bread');
    expect(queue).not.toHaveTextContent('Cancelling keeps what was already made');
    expect(queue.querySelector('[data-control]')).toBeNull();
    expect(Array.from(queue.querySelectorAll('button')).map((entry) => entry.textContent)).not.toContain('Cancel');
    await click(labelled('Your queue, 1h of work')!);
    expect(queue).toHaveTextContent('Your workWork queue');
    expect(queue).toHaveTextContent('Bread');
  });

  it('shows each citizen’s own picture, the viewer’s included, and their initial only without one', async () => {
    const who = (name: string) => {
      const mark = labelled(name)!.firstElementChild!;
      return {letter: mark.textContent, picture: mark.querySelector('img')?.getAttribute('src') ?? null};
    };
    const state = testState();
    state.viewer!.avatar = 'https://media.example/maya.png';
    state.jobs = [job()];
    await render(state);
    expect(who('Your queue, 1h of work')).toEqual({letter: '', picture: 'https://media.example/maya.png'});
    expect(who('alex’s queue, nothing queued')).toEqual({letter: 'a', picture: null});
    const other = testState();
    other.tribes[0].members[1].avatar = 'https://media.example/alex.png';
    other.jobs = [job()];
    await render(other);
    expect(who('Your queue, 1h of work')).toEqual({letter: 'm', picture: null});
    expect(who('alex’s queue, nothing queued')).toEqual({letter: '', picture: 'https://media.example/alex.png'});
  });

  it('draws a claim on the sea as water and a claim on land as a field', async () => {
    const drawn = async (item: string) => {
      const holder = document.createElement('div');
      const icon = createRoot(holder);
      await act(async () => icon.render(<ItemIcon item={item} />));
      const art = holder.querySelector('svg')!.innerHTML;
      act(() => icon.unmount());
      return art;
    };
    const state = testState();
    state.plots = [...state.plots, {...state.plots[0], id: 3, tribe_id: null, x: 0, y: 1}];
    state.jobs = [
      job({destination: null, item: 'land', kind: 'settle', plot_id: 2}),
      job({...waiting, destination: null, id: 4, item: 'land', kind: 'settle', plot_id: 3}),
    ];
    await render(state);
    const queue = card('Work queue');
    const sea = await drawn('sea');
    const plains = await drawn('plains');
    expect(sea).not.toBe(plains);
    // The claim under way is on the sea, and the one waiting behind it is on land
    const now = Array.from(queue.querySelectorAll('svg[viewBox="0 0 48 48"]')).map((icon) => icon.innerHTML);
    expect(now).toContain(sea);
    const next = Array.from(field(queue, '[aria-label="Up next"]').querySelectorAll('svg[viewBox="0 0 48 48"]'));
    expect(next.map((icon) => icon.innerHTML)).toEqual([plains]);
    expect(queue).toHaveTextContent('Sea (2, 1)');
  });

  it('names nobody else on the overview, where the queue is the player’s own', async () => {
    const state = testState();
    state.jobs = [job(), gathering({id: 5, user_id: 2})];
    await act(async () => {
      root.render(
        <MemoryRouter>
          <WorkerQueue
            act={action}
            busy={false}
            canPlay
            go={go}
            now={NOW}
            overview
            state={state}
            tribe={state.tribes[0]}
          />
        </MemoryRouter>,
      );
    });
    expect(labelled('Whose queue to show')).toBeNull();
  });

  it('shows what finishing a building at once costs before anything is paid, and pays from the chosen place', async () => {
    const state = testState();
    state.jobs = [farm()];
    await render(state);
    expect(container).toHaveTextContent('Building now');
    expect(container).toHaveTextContent(
      'Finish now shows what the price covers, and nothing is paid until you confirm it.',
    );
    expect(finish()).toBeNull();

    await click(button('Finish now · 90 TNB'));
    expect(action).not.toHaveBeenCalled();
    expect(button('Finish now · 90 TNB')).toHaveAttribute('aria-expanded', 'true');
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

    await click(button('Finish now · 90 TNB'));
    await click(field(container, 'input[name="finish-1"][value="tribe"]'));
    expect(finish()).toHaveTextContent('The treasury holds 200 TNB.');
    await click(button('Pay 90 TNB'));
    expect(action).toHaveBeenLastCalledWith('speed_up', {account: 'tribe', job_id: 1, max_price: 90});

    await click(button('Finish now · 90 TNB'));
    await click(button('Not now'));
    expect(finish()).toBeNull();
    expect(action).toHaveBeenCalledTimes(2);
  });

  it('splits the price of a waiting building into its wait and its construction, and offers the cheaper order', async () => {
    const state = testState();
    state.jobs = [
      gathering(),
      job({...waiting, end_at: '2026-12-10T14:00:00Z', id: 2}),
      farm({
        end_at: '2026-12-10T15:00:00Z',
        id: 3,
        item: 'house',
        speed_up_price: 180,
        start_at: '2026-12-10T14:00:00Z',
        status: 'queued',
      }),
    ];
    await render(state);
    await click(button('Finish now · 180 TNB'));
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
    state.jobs = [farm()];
    await render(state);
    await click(button('Finish now · 90 TNB'));
    expect(finish()).toHaveTextContent('Your wallet holds 40 TNB, 50 TNB short of the price.');
    expect(button('Pay 90 TNB')).toBeDisabled();
    await click(field(container, 'input[name="finish-1"][value="tribe"]'));
    expect(finish()).toHaveTextContent('The treasury holds 200 TNB.');
    expect(button('Pay 90 TNB')).toBeEnabled();
  });

  it('asks again when the price has risen above the one that was agreed to', async () => {
    const state = testState();
    const later = farm({end_at: '2026-12-10T14:30:00Z', id: 2, speed_up_price: 150, ...waiting});
    state.jobs = [gathering(), later];
    await render(state);
    await click(button('Finish now · 150 TNB'));
    // The server refuses: on another screen the farm was moved behind the bread after this price was shown
    action.mockResolvedValue(false);
    await click(button('Pay 150 TNB'));
    expect(action).toHaveBeenCalledWith('speed_up', {account: 'personal', job_id: 2, max_price: 150});
    expect(finish()).not.toHaveTextContent('The price rose');

    state.jobs = [
      state.jobs[0],
      job({...waiting, end_at: '2026-12-10T14:00:00Z', id: 3}),
      {...later, end_at: '2026-12-10T15:30:00Z', speed_up_price: 210, start_at: '2026-12-10T14:00:00Z'},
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
    state.jobs = [farm()];
    await render(state);
    await click(button('Finish now · 90 TNB'));
    await click(button('Cancel'));
    expect(finish()).toBeNull();
    expect(container).toHaveTextContent('Cancel construction: Farm?');
  });

  it('offers no paid finish for gathering or crafting', async () => {
    const state = testState();
    state.jobs = [job(), gathering({...waiting, end_at: '2026-12-10T15:00:00Z', id: 2})];
    await render(state);
    expect(card('Work queue')).not.toHaveTextContent('TNB');
    expect(container.querySelector('input[name^="finish-"]')).toBeNull();
  });

  it('finishes a weapon at once like a building, and says nothing where the server set no price', async () => {
    const state = testState();
    const catapult = job({building_id: 9, destination: null, item: 'catapult', kind: 'build', plot_id: 1});
    state.jobs = [{...catapult, speed_up_price: 60}, gathering({...waiting, end_at: '2026-12-10T15:00:00Z', id: 2})];
    await render(state);
    const queue = card('Work queue');
    expect(queue).toHaveTextContent('Building nowCatapultOn Capital');
    expect(queue).not.toHaveTextContent('Cannot be finished early');
    // Only the catapult is built on the map: the gathering behind it runs its time
    expect(
      Array.from(queue.querySelectorAll('button')).filter((entry) => entry.textContent?.includes('Finish now')),
    ).toHaveLength(1);
    await click(button('Finish now · 60 TNB'));
    expect(finish()).toHaveAttribute('aria-label', 'Finish the catapult now');
    await click(button('Pay 60 TNB'));
    expect(action).toHaveBeenCalledWith('speed_up', {account: 'personal', job_id: 1, max_price: 60});

    // A server that has not priced the weapon offers nothing, and the queue does not explain a rule that is gone
    state.jobs = [catapult];
    await render(state);
    expect(card('Work queue')).not.toHaveTextContent('Finish now ·');
    expect(card('Work queue')).not.toHaveTextContent('Cannot be finished early');
  });

  it('links to the Work tab from the overview, where the forms are not beside it', async () => {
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
    expect(container).toHaveTextContent('Gather or craft on the Work tab, or build on the world map.');
    expect(container.querySelector('[role="img"]')!.firstElementChild).toHaveTextContent('24h free in your queue');
    await click(button('Queue work'));
    expect(go).toHaveBeenCalledWith('work');
  });
});

describe('gathering', () => {
  it('shows supply and yield in whole units, although the server keeps them to a fraction', async () => {
    const state = surveyed();
    state.plots[1].gathering = {
      timber: {buildings: 0, estimated_hour_yield: 9.874, remaining: 1702.495, renewable: true, workers: 0},
    };
    await render(state);
    const gather = card('Gather resources');
    expect(mapChoices(gather)).toContain(
      'Southeast forest · Best estimate · 1,702 left · 0 other workers · 0 buildings · ~9 next hour',
    );
    const detail = field(gather, '[aria-label="Supply on the selected plot"]');
    expect(detail).toHaveTextContent('Remaining supply1,702 timberGrows back over time');
    expect(detail).toHaveTextContent('Expected next hour~9 timberIf you started now');
    expect(gather).toHaveTextContent('About 9 timber in the next hour');
    expect(gather).not.toHaveTextContent('.495');
    expect(gather).not.toHaveTextContent('.874');
    await point(mapPlot(3));
    expect(tip()).toHaveTextContent('1,702 timber left');
    expect(tip()).toHaveTextContent('About 9 timber in the next hour');
  });

  it('compares supply, competing workers and buildings, and next-hour yield on the map', async () => {
    await render(surveyed());
    const gather = card('Gather resources');
    // The map is the only place a plot is chosen. Each plot reads out the same comparison its tip shows.
    expect(gather.querySelector('select')).toBeNull();
    expect(chosenPlot(gather)).toBe('3');
    expect(field(gather, 'svg[role="radiogroup"]')).toHaveAttribute('aria-label', 'Plot to gather on');
    expect(mapChoices(gather)).toEqual([
      'Capital · 500 left · 2 other workers · 1 building · ~8 next hour',
      'Southeast forest · Best estimate · 1,200 left · 0 other workers · 0 buildings · ~10 next hour',
    ]);
    expect(mapPlot(3)).toHaveAttribute('aria-checked', 'true');
    expect(mapPlot(1)).toHaveAttribute('aria-checked', 'false');
    expect(mapPlot(2)).toHaveAttribute('aria-hidden', 'true');
    expect(gather).toHaveTextContent('Southeast forest · Best estimate');
    expect(gather).not.toHaveTextContent('Choose best plot');
    const detail = field(gather, '[aria-label="Supply on the selected plot"]');
    expect(detail).toHaveTextContent('Remaining supply1,200 timberGrows back over time');
    expect(detail).toHaveTextContent('Competing workers0 other workers0 buildings drawing here');
    expect(detail).toHaveTextContent('Expected next hour~10 timberIf you started now');
    // The map shades the plots by the timber they hold and says what each holds when pointed at
    expect(gather).toHaveTextContent('LessMore timber');
    expect(gather).not.toHaveTextContent('Has timber');
    await point(mapPlot(3));
    expect(tip()).toHaveTextContent(
      'Southeast forest · Best estimate1,200 timber leftGrows back over time0 other workers · 0 buildingsAbout 10 timber in the next hour',
    );
    await point(mapPlot(2));
    expect(tip()).toHaveTextContent('East watersNo timber');
    await point(mapPlot(2), 'mouseout');
    expect(tip()).toBeNull();
    expect(gather.querySelector('[data-chosen]')).toHaveAttribute('data-chosen', '3');
    await click(mapPlot(1));
    expect(chosenPlot(gather)).toBe('1');
    expect(mapPlot(1)).toHaveAttribute('aria-checked', 'true');
    expect(gather.querySelector('[data-chosen]')).toHaveAttribute('data-chosen', '1');
    expect(gather).toHaveTextContent('CapitalBest estimate: Southeast forest Choose best plot');
    expect(detail).toHaveTextContent('Remaining supply500 timber');
    expect(detail).toHaveTextContent('Competing workers2 other workers1 building drawing here');
    expect(detail).toHaveTextContent('Expected next hour~8 timber');
    await click(button('Choose best plot'));
    expect(chosenPlot(gather)).toBe('3');
  });

  it('moves between the plots that can be picked with the arrow keys', async () => {
    await render(settled());
    const gather = card('Gather resources');
    expect(chosenPlot(gather)).toBe('3');
    // Only the chosen plot takes the focus with Tab
    expect(mapPlot(3)).toHaveAttribute('tabindex', '0');
    expect(mapPlot(1)).toHaveAttribute('tabindex', '-1');
    expect(mapPlot(2)).not.toHaveAttribute('tabindex');
    await press(mapPlot(3), 'ArrowLeft');
    expect(chosenPlot(gather)).toBe('1');
    expect(document.activeElement).toBe(mapPlot(1));
    expect(mapPlot(1)).toHaveAttribute('tabindex', '0');
    // Nothing that can be picked lies above the capital, so the choice stays
    await press(mapPlot(1), 'ArrowUp');
    expect(chosenPlot(gather)).toBe('1');
    // The sea plot beside it has no timber, so the arrow skips to the forest below it
    await press(mapPlot(1), 'ArrowRight');
    expect(chosenPlot(gather)).toBe('3');
  });

  it('preserves an explicit map choice when fresh estimates change the recommendation', async () => {
    const state = surveyed();
    await render(state);
    const gather = card('Gather resources');
    await click(mapPlot(1));
    expect(chosenPlot(gather)).toBe('1');
    state.plots[1].gathering!.timber.estimated_hour_yield = 20;
    await render(state);
    expect(chosenPlot(gather)).toBe('1');
    await click(button('1h'));
    await submit(gather);
    expect(action).toHaveBeenCalledWith('queue_job', {hours: 1, item: 'timber', kind: 'gather', plot_id: 1});
  });

  it('distinguishes exhausted finite supply from missing data and avoids promising normal yields', async () => {
    const state = surveyed();
    state.plots[0].gathering!.timber = {
      buildings: 1,
      estimated_hour_yield: 0,
      remaining: 0,
      renewable: false,
      workers: 2,
    };
    state.plots[1].gathering = undefined;
    await render(state);
    const gather = card('Gather resources');
    expect(chosenPlot(gather)).toBe('1');
    expect(gather).toHaveTextContent('Remaining supply0 timberA fixed amount');
    expect(gather).toHaveTextContent('Expected next hour~0 timber');
    expect(mapPlot(3)).toHaveAttribute('aria-label', 'Southeast forest · Supply and yield unavailable');
    await click(button('4h'));
    expect(gather).toHaveTextContent('Up to 0 timber4 hours of work');
    expect(gather).not.toHaveTextContent('About 40 timber');
    await click(mapPlot(3));
    expect(gather.querySelector('[aria-label="Supply on the selected plot"]')).toBeNull();
    expect(gather).toHaveTextContent('Supply and yield are unavailable for this plot.');
  });

  it('does not extrapolate a next-hour estimate into a longer queued gather or promise a fill time', async () => {
    const state = surveyed();
    state.jobs = [gathering({end_at: '2026-12-10T14:00:00Z', start_at: '2026-12-10T12:00:00Z'})];
    state.viewer!.storage = {capacity: 100, used: 65};
    state.plots[0].gathering!.timber.estimated_hour_yield = 2;
    state.plots[1].gathering!.timber.estimated_hour_yield = 3;
    await render(state);
    const gather = card('Gather resources');
    await click(button('4h'));
    expect(gather).toHaveTextContent('Expected next hour~3 timberIf you started now');
    expect(gather).toHaveTextContent('Queued work, food and other activity can change the result.');
    expect(gather).toHaveTextContent('Up to 40 timber4 hours of work');
    expect(gather).toHaveTextContent('Estimated room after queued work: 15 more timber, at the usual gathering rate.');
    expect(gather).toHaveTextContent('Gathering stops when your pack fills. Limited supply can make it take longer.');
    expect(gather).not.toHaveTextContent('About 12 timber');
    expect(gather).not.toHaveTextContent('Stops after about');
    expect(button('Queue gathering')).toBeEnabled();
  });

  it('offers only what the country’s land holds, and only the plots that hold it', async () => {
    await render(settled());
    const gather = card('Gather resources');
    // Timber is the first resource the country has, so the form opens on it with its richest plot chosen
    expect(option(gather, 'timber')).toBeChecked();
    expect(option(gather, 'stone')).toBeDisabled();
    expect(gather).toHaveTextContent('StoneNot on your land');
    expect(gather).toHaveTextContent('2 of 3 plots have timber');
    expect(mapChoices(gather)).toEqual(['Capital', 'Southeast forest']);
    expect(gather).toHaveTextContent('Southeast forest');
    await click(option(gather, 'fish'));
    expect(gather).toHaveTextContent('1 of 3 plots has fish');
    expect(mapChoices(gather)).toEqual(['East waters']);
  });

  it('opens on the resource a link from the build menu asked for', async () => {
    await render(settled(), {}, '/?gather=wheat');
    expect(option(card('Gather resources'), 'wheat')).toBeChecked();
    // The small map marks the capital, which the other plots are named from
    expect(mapPlot(1).closest('svg')!.querySelectorAll('circle')).toHaveLength(1);
    // A resource the game does not have is not asked for, and the form opens as it always does
    await render(settled(), {}, '/?gather=gold');
    expect(option(card('Gather resources'), 'timber')).toBeChecked();
  });

  it('queues the hours picked on the plot chosen from the map, for the gatherer’s own pack and nowhere else', async () => {
    await render(settled());
    const gather = card('Gather resources');
    expect(gather).toHaveTextContent('What you gather goes into your own pack.');
    // What to gather is the only choice between places or goods: there is no place to deliver to
    expect(gather.querySelector('input[type="radio"]:not([name="item"])')).toBeNull();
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
    await click(mapPlot(1));
    await submit(gather);
    expect(action).toHaveBeenCalledWith('queue_job', {hours: 5, item: 'timber', kind: 'gather', plot_id: 1});
    // The amount is cleared for the next job, and what was chosen stays
    expect(hours.value).toBe('');
    expect(option(gather, 'timber')).toBeChecked();
  });

  it('says how much the pack still takes, and how many hours of gathering that is', async () => {
    const state = settled();
    await render(state);
    const gather = card('Gather resources');
    // The line is there before any hours are chosen, so choosing them moves nothing
    expect(gather).toHaveTextContent('Your pack has room for 95 more timber: about 9 hours.');
    // An axe fills the pack twice as fast, and hunger half as fast again
    state.viewer!.inventory = {axe: 1};
    await render(state);
    expect(gather).toHaveTextContent('Your pack has room for 95 more timber: about 4 hours.');
    state.tribes[0].hungry = true;
    await render(state);
    expect(gather).toHaveTextContent('Your pack has room for 95 more timber: about 9 hours.');
    state.viewer!.storage = {capacity: 100, used: 90};
    await render(state);
    expect(gather).toHaveTextContent('Your pack has room for 10 more timber: about 1 hour.');
    state.viewer!.storage = {capacity: 100, used: 94};
    await render(state);
    expect(gather).toHaveTextContent('Your pack has room for 6 more timber: less than an hour.');
  });

  it('lets a gather the pack will cut short be queued, and says when it stops and what it brings', async () => {
    const state = settled();
    state.viewer!.storage = {capacity: 100, used: 75};
    await render(state);
    const gather = card('Gather resources');
    await click(button('2h'));
    expect(gather).toHaveTextContent('Your pack has room for 25 more timber: about 2 hours.');
    expect(gather).toHaveTextContent('About 20 timber2 hours of work');
    await click(button('4h'));
    expect(gather.querySelector('[role="status"]')).toHaveTextContent(
      'This gather will stop when your pack is full, after about 2h 30m. It will bring about 25 timber, and the rest of your queue then moves up.',
    );
    expect(gather).toHaveTextContent('About 25 timberStops after about 2h 30m');
    // Stopping early is allowed: the hours are sent as they were chosen
    expect(button('Queue gathering')).toBeEnabled();
    await click(button('Queue gathering'));
    expect(action).toHaveBeenCalledWith('queue_job', {hours: 4, item: 'timber', kind: 'gather', plot_id: 3});
  });

  it('does not queue a gather into a full pack, and points to where room is made', async () => {
    const state = settled();
    state.tribes[0].sites = {
      ...NO_SITES,
      warehouse: {id: 11, level: 1, plot_id: 3, status: 'ready', x: 0, y: 0},
    };
    state.viewer!.storage = {capacity: 100, used: 100};
    await render(state);
    const gather = card('Gather resources');
    expect(gather.querySelector('[role="status"]')).toHaveTextContent(
      'Your pack is full, so a gather would end at once. Move goods into the warehouse or the food store to make room.',
    );
    expect(button('Queue gathering')).toBeDisabled();
    await click(button('1h'));
    expect(gather).toHaveTextContent('10 timber an hourEnds at once in a full pack');
    expect(button('Queue gathering')).toBeDisabled();
    await submit(gather);
    expect(action).not.toHaveBeenCalled();
    // The pack holds timber, which the warehouse keeps, so the warehouse opens on the map beside the pack
    await click(button('Move goods into the warehouse or the food store'));
    expect(go).toHaveBeenCalledWith('world?plot=3&place=warehouse');
  });

  it('counts the work already queued, which fills the pack or makes room in it', async () => {
    const state = settled();
    state.viewer!.storage = {capacity: 100, used: 60};
    // Two more hours of timber take 20 of the 40 spaces that are free now
    state.jobs = [gathering({end_at: '2026-12-10T14:00:00Z', start_at: '2026-12-10T12:00:00Z'})];
    await render(state);
    const gather = card('Gather resources');
    expect(gather).toHaveTextContent(
      'After the work already queued, your pack will have room for 20 more timber: about 2 hours.',
    );
    await click(button('4h'));
    expect(gather).toHaveTextContent('This gather will stop when your pack is full, after about 2h.');

    // Four more hours fill the pack. A gather behind them can still be queued, as there is time to make room.
    state.jobs = [gathering({end_at: '2026-12-10T16:00:00Z', start_at: '2026-12-10T12:00:00Z'})];
    await render(state);
    expect(gather.querySelector('[role="status"]')).toHaveTextContent(
      'The work already queued will fill your pack, so this gather would end as it starts. Make room in your pack before then.',
    );
    expect(gather).toHaveTextContent('10 timber an hourEnds at once in a full pack');
    expect(button('Queue gathering')).toBeEnabled();
    await click(button('Make room in your pack'));
    expect(go).toHaveBeenCalledWith('inventory');

    // Bread made from the pack's own wheat opens room in a pack that is full now: each loaf takes the place of four
    state.viewer!.storage = {capacity: 100, used: 100};
    state.jobs = [job({destination: 'personal', quantity: 5, source: 'personal'})];
    await render(state);
    await click(button('1h'));
    expect(gather).toHaveTextContent(
      'After the work already queued, your pack will have room for 15 more timber: about 1 hour.',
    );
    expect(button('Queue gathering')).toBeEnabled();
  });

  it('says what a tool and hunger do to the haul, and that raw food in a pack feeds no one', async () => {
    const state = settled();
    await render(state);
    const gather = card('Gather resources');
    expect(gather).toHaveTextContent('Carry an axe in your pack to gather twice as much.');
    await click(option(gather, 'wheat'));
    expect(gather).toHaveTextContent(
      'Wheat in your pack feeds no one. Citizens eat only bread and smoked fish, and only from the food store.',
    );
    await click(option(gather, 'timber'));
    state.viewer!.inventory = {axe: 1};
    await render(state);
    expect(gather).toHaveTextContent('20 timber an hour');
    expect(gather).toHaveTextContent('The axe in your pack doubles what you gather.');
    state.tribes[0].hungry = true;
    await render(state);
    expect(gather).toHaveTextContent('Your country is hungry, so timber comes in at half speed.');
  });

  it('marks what a tool doubles or hunger halves, says what the marks mean, and explains each when pointed at', async () => {
    const state = settled();
    await render(state);
    const gather = card('Gather resources');
    expect(gather.querySelector('[data-part^="boost"]')).toBeNull();
    expect(gather).not.toHaveTextContent('Doubled by');
    state.viewer!.inventory = {axe: 1};
    await render(state);
    const boost = field(gather, '[data-part="boost timber"]');
    expect(boost).toHaveTextContent('2×, doubled by the axe in your pack');
    expect(gather).toHaveTextContent('2×Doubled by the axe in your pack');
    await point(boost);
    expect(tip()).toHaveTextContent(
      '2× with your axeTimber comes in at 20 an hour instead of 10.It stays doubled while the axe is in your pack. Gathering does not use it up.',
    );
    // The mark sits over the card's radio button, and a click on it still picks the resource
    await click(option(gather, 'wheat'));
    await click(boost);
    expect(option(gather, 'timber')).toBeChecked();
    state.tribes[0].hungry = true;
    await render(state);
    expect(gather).toHaveTextContent('½Half speed while your country is hungry');
    // Wheat and fish are not slowed, so they carry no mark
    expect(gather.querySelector('[data-part="slow wheat"]')).toBeNull();
    await point(field(gather, '[data-part="boost timber"]'));
    expect(tip()).toHaveTextContent('Hunger halves it for now, to 10 an hour.');
    await point(field(gather, '[data-part="slow timber"]'));
    expect(tip()).toHaveTextContent('Half speed while hungryTimber comes in at 10 an hour instead of 20.');
  });

  it('shades the map in the color of the resource chosen', async () => {
    await render(settled());
    const gather = card('Gather resources');
    const scale = () =>
      Array.from(gather.querySelectorAll<HTMLElement>('p[aria-hidden] > span > span > i')).map(
        (swatch) => swatch.style.background,
      );
    expect(scale()).toEqual(supplyColors('timber').map(painted));
    await click(option(gather, 'wheat'));
    expect(scale()).toEqual(supplyColors('wheat').map(painted));
    expect(supplyColors('wheat')).not.toEqual(supplyColors('timber'));
    await click(option(gather, 'fish'));
    expect(scale()).toEqual(supplyColors('fish').map(painted));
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

  it('still offers land and sea when the server does not say what plots hold', async () => {
    const state = settled();
    state.plots = state.plots.map((plot) => ({...plot, resources: undefined}));
    await render(state);
    const gather = card('Gather resources');
    expect(option(gather, 'stone')).not.toBeDisabled();
    expect(gather).toHaveTextContent('2 plots');
    await click(option(gather, 'fish'));
    expect(chosenPlot(gather)).toBe('2');
  });
});

describe('crafting', () => {
  it('lists goods and food by where they are made, and nothing that is built on the map', async () => {
    await render(stocked());
    const craft = card('Craft goods and food');
    // The catalog also has recipes for a house, a catapult and a stone wall
    expect(offered(craft)).toEqual(['bread', 'lumber', 'smoked_fish', 'axe', 'iron_ingot']);
    expect(field(craft, '[aria-label="Recipe to craft"]')).toHaveTextContent(
      'What to craftBy handBread3m eachLumber2m eachSmoked fishNo materialsAt the workshopNot built yetAxeNeeds workshopAt the furnaceNot built yetIron ingotNeeds furnace',
    );
    // Feeding the country comes first
    expect(option(craft, 'bread')).toBeChecked();
  });

  it('says what one of a recipe needs and what each place holds of it, and sends no place for the goods', async () => {
    await render(stocked());
    const craft = card('Craft goods and food');
    const quantity = field(craft, 'input[name="quantity"]');
    // The count comes before the material, and the line is not a choice
    expect(craft).toHaveTextContent('Each bread needs4 wheat3m of workTake materials from');
    expect(craft).toHaveTextContent('My pack9 wheat · enough for 2');
    expect(craft).toHaveTextContent('Food store50 wheat · enough for 12');
    expect(source(craft, 'tribe')).toBeChecked();
    expect(craft).toHaveTextContent('Takes4 wheateach, from the food store');
    expect(craft).toHaveTextContent('up to 12');
    expect(quantity.value).toBe('');
    await click(button('10'));
    // The recipe stays as it is for one, and the summary gives the whole batch
    expect(craft).toHaveTextContent('Each bread needs4 wheat');
    expect(craft).toHaveTextContent('Takes40 wheatfrom the food store');
    expect(craft).toHaveTextContent('10 bread30m of work');
    await click(source(craft, 'personal'));
    expect(craft).toHaveTextContent('Takes40 wheatfrom your pack');
    expect(craft).toHaveTextContent('Not enough wheat in your pack. There is enough for 2.');
    expect(button('Queue crafting')).toBeDisabled();
    await click(button('Max'));
    expect(quantity.value).toBe('2');
    expect(button('Queue crafting')).toBeEnabled();
    // Where the materials come from is the only place to choose: the goods go back there
    expect(craft.querySelector('input[type="radio"]:not([name="item"]):not([name="source"])')).toBeNull();
    await submit(craft);
    expect(action).toHaveBeenCalledWith('queue_job', {item: 'bread', kind: 'craft', quantity: 2, source: 'personal'});
    expect(quantity.value).toBe('');
  });

  it('takes materials from the country’s stores unless only the pack holds enough, until the player chooses', async () => {
    const state = stocked();
    // Wheat for two loaves in the food store and for ten in the pack
    state.tribes[0].inventory = {timber: 20, wheat: 8};
    state.viewer!.inventory = {wheat: 40};
    await render(state);
    const craft = card('Craft goods and food');
    const quantity = field(craft, 'input[name="quantity"]');
    expect(source(craft, 'tribe')).toBeChecked();
    await type(quantity, '2');
    expect(source(craft, 'tribe')).toBeChecked();
    await type(quantity, '3');
    expect(source(craft, 'personal')).toBeChecked();
    expect(craft).toHaveTextContent('My pack40 wheat · enough for 10');
    expect(craft).toHaveTextContent('Food store8 wheat · enough for 2');
    expect(craft).toHaveTextContent('Takes12 wheatfrom your packGoes toyour pack');
    expect(button('Queue crafting')).toBeEnabled();
    // Lumber is made from timber, which only the country has
    await click(option(craft, 'lumber'));
    expect(source(craft, 'tribe')).toBeChecked();
    await click(option(craft, 'bread'));
    expect(source(craft, 'personal')).toBeChecked();
    await type(quantity, '2');
    expect(source(craft, 'tribe')).toBeChecked();

    // Once the player has chosen, the amount no longer moves the choice
    await click(source(craft, 'personal'));
    await type(quantity, '1');
    expect(source(craft, 'personal')).toBeChecked();
    await submit(craft);
    expect(action).toHaveBeenCalledWith('queue_job', {item: 'bread', kind: 'craft', quantity: 1, source: 'personal'});
  });

  it('says where the goods go back to, and the room there now and when the batch is made', async () => {
    const state = stocked();
    await render(state);
    const craft = card('Craft goods and food');
    // Four wheat become one loaf, so each loaf opens three spaces in the food store
    expect(craft).toHaveTextContent('Goes tothe food store50 free now · each one made frees 3 spaces');
    await click(button('1'));
    expect(craft).toHaveTextContent('Goes tothe food store50 free now · 53 free when it is made');
    await click(button('10'));
    expect(craft).toHaveTextContent('Goes tothe food store50 free now · 80 free when all 10 are made');
    expect(craft).toHaveTextContent(
      'Each one arrives as it is finished and takes the place of its materials, so it always fits.',
    );
    // A full store still takes what is made from the goods it holds
    state.tribes[0].storage!.food = {capacity: 50, used: 50};
    await render(state);
    expect(craft).toHaveTextContent('Goes tothe food storeFull now · 30 free when all 10 are made');
    expect(button('Queue crafting')).toBeEnabled();
    // Lumber is kept in the warehouse, where two timber become one
    await click(option(craft, 'lumber'));
    expect(craft).toHaveTextContent('Goes tothe warehouse80 free now · 90 free when all 10 are made');
    // From the pack, the bread comes back to the pack
    await click(option(craft, 'bread'));
    await click(source(craft, 'personal'));
    await click(button('Max'));
    expect(craft).toHaveTextContent('Goes toyour pack91 free now · 97 free when all 2 are made');
  });

  it('says that meals made in a pack do not feed the country until they are in the food store', async () => {
    const state = stocked();
    state.viewer!.inventory = {timber: 4, wheat: 9};
    await render(state);
    const craft = card('Craft goods and food');
    expect(craft).not.toHaveTextContent('These meals');
    await click(source(craft, 'personal'));
    expect(craft).toHaveTextContent(
      'These meals go to your pack. They will not feed the country until you put them in the food store.',
    );
    // It is said, and the bread can still be made
    await click(button('1'));
    expect(button('Queue crafting')).toBeEnabled();
    // Lumber feeds no one wherever it is kept
    await click(option(craft, 'lumber'));
    expect(craft).toHaveTextContent('Goes toyour pack');
    expect(craft).not.toHaveTextContent('These meals');
  });

  it('needs the country’s furnace finished, and points to the build menu when there is none', async () => {
    const state = stocked();
    state.tribes[0].inventory = {coal: 5, iron_ore: 10};
    state.tribes[0].sites = NO_SITES;
    await render(state);
    const craft = card('Craft goods and food');
    await click(option(craft, 'iron_ingot'));
    expect(craft).toHaveTextContent('At the furnaceNot built yetIron ingotNeeds furnace');
    expect(craft).toHaveTextContent(
      'Needs a finished furnace, and your country has none. Build one from the World tab’s build menu.',
    );
    expect(button('Queue crafting')).toBeDisabled();
    await click(button('Build one from the World tab’s build menu'));
    expect(go).toHaveBeenCalledWith('world');

    state.tribes[0].sites = {...NO_SITES, furnace: site('constructing')};
    await render(state);
    expect(craft).toHaveTextContent('At the furnaceBeing builtIron ingotNeeds furnace');
    expect(craft).toHaveTextContent('Needs a finished furnace. Your country’s furnace is still being built.');
    expect(button('Queue crafting')).toBeDisabled();
    await submit(craft);
    expect(action).not.toHaveBeenCalled();

    // An upgrade does not stop the work there. The job names no plot: the country has one furnace.
    state.tribes[0].sites = {...NO_SITES, furnace: site('upgrading')};
    await render(state);
    expect(craft).toHaveTextContent('At the furnaceIron ingot3m each');
    expect(craft).toHaveTextContent('Worked at your country’s furnace. Each one arrives as it is finished');
    await click(button('5'));
    await submit(craft);
    expect(action).toHaveBeenCalledWith('queue_job', {item: 'iron_ingot', kind: 'craft', quantity: 5, source: 'tribe'});
  });

  it('smelts faster at a furnace of a higher level, and says how much faster', async () => {
    const state = stocked();
    state.catalog.faster_by_level = ['furnace'];
    state.tribes[0].inventory = {coal: 5, iron_ore: 10};
    state.tribes[0].sites = {...NO_SITES, furnace: site()};
    await render(state);
    const craft = card('Craft goods and food');
    await click(option(craft, 'iron_ingot'));
    expect(craft).toHaveTextContent('Iron ingot3m each');
    expect(craft).toHaveTextContent('Worked at your country’s furnace. Upgrading it makes this faster.');

    state.tribes[0].sites = {...NO_SITES, furnace: {...site(), level: 2}};
    await render(state);
    expect(craft).toHaveTextContent('Iron ingot1m 30s each');
    expect(craft).toHaveTextContent('Worked at your country’s level 2 furnace, twice as fast as at level 1.');
    await click(button('5'));
    // Five ingots of a minute and a half each
    expect(craft).toHaveTextContent('8m of work');
  });

  it('opens on the good a link from the build menu asked for', async () => {
    await render(stocked(), {}, '/?craft=lumber');
    expect(option(card('Craft goods and food'), 'lumber')).toBeChecked();
    // A weapon is built on the map, so asking for one here opens the form as it always does
    await render(stocked(), {}, '/?craft=catapult');
    expect(option(card('Craft goods and food'), 'bread')).toBeChecked();
  });

  it('lists only one building’s goods when the map opens the form from the workshop', async () => {
    const state = stocked();
    state.tribes[0].inventory = {iron_ingot: 4, lumber: 6};
    state.tribes[0].sites = {...NO_SITES, workshop: site()};
    await renderCraft(state, 'workshop');
    const craft = card('Made at the workshop');
    expect(craft).toHaveTextContent(
      'Goods worked at your country’s workshop. Any number of citizens can work there at once.',
    );
    expect(offered(craft)).toEqual(['axe']);
    // One place needs no heading over its goods
    expect(field(craft, '[aria-label="Recipe to craft"]')).toHaveTextContent('What to craftAxe30m each');
    // A recipe of two materials joins them, each count before its material
    expect(craft).toHaveTextContent('Each axe needs2 iron ingot+2 lumber30m of work');
    expect(craft).toHaveTextContent('Warehouse4 iron ingot, 6 lumber · enough for 2');
    expect(craft).toHaveTextContent('Takes2 iron ingot+2 lumbereach, from the warehouse');
    expect(craft).toHaveTextContent('Goes tothe warehouse80 free now · each one made frees 3 spaces');
    await click(button('Max'));
    await submit(craft);
    expect(action).toHaveBeenCalledWith('queue_job', {item: 'axe', kind: 'craft', quantity: 2, source: 'tribe'});

    // A building that makes no goods has no form to show
    await renderCraft(testState(), 'workshop');
    expect(container).toBeEmptyDOMElement();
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
    expect(card('Work that runs on its own')).toHaveTextContent(
      'Each works the ground around it, holds what it makes and stops when it is full, until someone collects it into the warehouse or the food store. A wagon yard collects for you, and a furnace or workshop can keep making goods by itself.',
    );
    expect(card('Work that runs on its own')).not.toHaveTextContent('House');
    await click(button('Open world map'));
    expect(go).toHaveBeenCalledWith('world');
  });

  it('shows what the country makes by itself, a building to a row, once it has some', async () => {
    const state = testState();
    state.catalog.items = ['timber', 'iron_ore', 'coal', 'iron_ingot'];
    state.catalog.recipes.iron_ingot = {facility: 'furnace', inputs: {coal: 1, iron_ore: 2}, seconds: 600};
    state.tribes[0].output = [
      {
        capacity: 100,
        hauled: true,
        id: 5,
        item: 'lumber_camp',
        level: 2,
        plot_id: 1,
        rate: 40,
        resource: 'timber',
        store: 'warehouse',
        stored: 3,
        work_area: 16,
        worked: 16,
      },
      {
        capacity: 100,
        id: 6,
        item: 'iron_mine',
        level: 1,
        plot_id: 1,
        rate: 0,
        resource: 'iron_ore',
        store: 'warehouse',
        stored: 100,
        work_area: 16,
        worked: 9,
      },
    ];
    state.tribes[0].orders = [
      {
        building: 'furnace',
        building_id: 9,
        held: 4,
        item: 'iron_ingot',
        keep: 20,
        level: 1,
        made: 3,
        missing: {},
        plot_id: 1,
        progress: 150,
        seconds_each: 600,
        state: 'working',
        user_id: 1,
      },
    ];
    await render(state);
    const production = card('What your country makes by itself');
    expect(container).not.toHaveTextContent('Work that runs on its own');
    const cells = Array.from(production.querySelectorAll('tbody tr')).map((row) =>
      Array.from(row.children)
        .map((cell) => cell.textContent?.trim())
        .join('|'),
    );
    expect(cells).toEqual([
      'Timber|40|–|40|',
      'Iron ore|–|12|12 short|1 building is full',
      'Coal|–|6|6 short|',
      'Iron ingot|6|–|6|',
    ]);
    const sites = Array.from(production.querySelectorAll('button')).map((entry) => entry.textContent);
    // The full mine comes first: it has stopped until someone collects from it
    expect(sites[0]).toContain('Iron mine');
    expect(sites[0]).toContain('works 9 of 16 tiles');
    expect(sites[0]).toContain('Full · stopped');
    expect(sites[1]).toContain('Lumber camp · level 2');
    expect(sites[1]).toContain('40 an hour · works 16 of 16 tiles');
    expect(sites[1]).toContain('Wagons collect');
    expect(sites[2]).toContain('Furnace · keeps 20 iron ingots');
    expect(sites[2]).toContain('Making one now · 25% · 10m each');
    await click(Array.from(production.querySelectorAll('button'))[0]);
    expect(go).toHaveBeenCalledWith('world?plot=1&target=6');
  });
});

it('tracks disabled gathering before submit, once per episode, and resolves only when pack space returns', async () => {
  const state = testState();
  state.viewer!.storage = {capacity: 5, used: 5};
  await render(state);
  const blockers = (event: string) =>
    (captureGameplayEvent as jest.Mock).mock.calls.filter(
      ([name, , properties]) => name === event && properties.reason === 'pack_full',
    );
  expect(button('Queue gathering')).toBeDisabled();
  expect(blockers('game_blocker_presented')).toHaveLength(1);
  expect(blockers('game_blocker_presented')[0][2]).toMatchObject({
    action: 'queue_job',
    screen: 'work',
    tournament_id: 1,
    work_kind: 'gather',
  });
  await render({...state, jobs: [...state.jobs]});
  expect(blockers('game_blocker_presented')).toHaveLength(1);
  await click(button('Move goods into the warehouse or the food store'));
  expect(blockers('game_blocker_remedy_clicked')[0][2]).toMatchObject({remedy: 'open_storage'});
  expect(blockers('game_blocker_resolved')).toHaveLength(0);
  state.viewer!.storage = {capacity: 100, used: 5};
  await render(state);
  expect(blockers('game_blocker_resolved')).toHaveLength(1);
});

it('tracks the visible join-country gate and remedy, resolves on joining, and never resolves on closing play', async () => {
  const state = testState();
  const events = () =>
    (captureGameplayEvent as jest.Mock).mock.calls.filter(
      ([name, , properties]) => name.startsWith('game_blocker_') && properties.reason === 'permission_denied',
    );
  await render(state, {canPlay: false, tribe: undefined});
  await render({...state}, {busy: true, canPlay: false, tribe: undefined});
  expect(events()).toHaveLength(1);
  expect(events()[0]).toEqual([
    'game_blocker_presented',
    'tribes',
    {
      action: 'queue_job',
      reason: 'permission_denied',
      screen: 'work',
      tournament_id: state.tournament.id,
    },
  ]);
  await click(button('View countries'));
  await click(button('View countries'));
  expect(events().map(([name]) => name)).toEqual(['game_blocker_presented', 'game_blocker_remedy_clicked']);
  expect(events()[1][2]).toMatchObject({remedy: 'join_country'});
  await render(state);
  expect(events().map(([name]) => name)).toEqual([
    'game_blocker_presented',
    'game_blocker_remedy_clicked',
    'game_blocker_resolved',
  ]);
  await render(state, {canPlay: false, tribe: undefined});
  await render({...state, tournament: {...state.tournament, status: 'finished'}}, {canPlay: false, tribe: undefined});
  expect(events().filter(([name]) => name === 'game_blocker_resolved')).toHaveLength(1);
});
