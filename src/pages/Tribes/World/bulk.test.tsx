import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTribesPlot} from 'api/tribes';
import {TribesBuilding, TribesJob, TribesPlotDetail, TribesState, TribesUnit} from 'types/tribes';

import {testState} from '../testState';

import {planRoom} from './Build';
import World from './index';
import {forgetWorld} from './memory';

jest.mock('api/tribes', () => ({getTribesPlot: jest.fn()}));
jest.mock('../useTribes', () => ({errorMessage: () => 'Could not load plot.'}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let standing: TribesBuilding[];
let state: TribesState;
const action = jest.fn();
const go = jest.fn();

const building = (id: number, item: string, x: number, y: number, values: Partial<TribesBuilding> = {}) => ({
  capacity: 0,
  id,
  item,
  level: 1,
  rate: 0,
  size: item === 'catapult' ? 3 : 1,
  status: 'ready',
  x,
  y,
  ...values,
});
const bar = () => container.querySelector<HTMLElement>('[data-tribes-bar]');
const button = (text: string, within: ParentNode = container) =>
  Array.from(within.querySelectorAll('button')).find((entry) => entry.textContent?.trim() === text)!;
const click = async (element: Element | null | undefined, init: MouseEventInit = {}) =>
  act(async () => {
    element!.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, ...init}));
  });
const entry = (id: number) => container.querySelector<HTMLElement>(`button[data-building-id="${id}"]`);
const map = () => container.querySelector<HTMLElement>('[role="application"][aria-label^="Plot map"]')!;
const press = async (...keys: KeyboardEventInit[]) =>
  keys.reduce(
    (previous, init) =>
      previous.then(() =>
        act(async () => {
          map().dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, ...init}));
        }),
      ),
    Promise.resolve(),
  );
const render = async (now = Date.parse(state.server_time)) =>
  act(async () => {
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <World
          act={action}
          busy={false}
          canPlay
          go={go}
          now={now}
          state={state}
          tribe={state.tribes[0]}
          uploadEmblem={jest.fn()}
        />
      </MemoryRouter>,
    );
  });
const several = () => container.querySelector<HTMLElement>('button[aria-label="Select several"]');
const startPlan = async () => {
  await click(container.querySelector('button[aria-label^="Stone wall: "]'));
  await click(button('Several'));
  await act(async () => map().focus());
};

beforeEach(() => {
  forgetWorld();
  action.mockReset().mockResolvedValue(true);
  go.mockReset();
  state = testState();
  state.catalog.bulk_limit = 100;
  state.catalog.defense_sizes = {stone_wall: 1};
  state.catalog.recipes.stone_wall = {facility: null, inputs: {stone: 10}, seconds: 7200};
  state.tribes[0].capital_id = 1;
  state.tribes[0].inventory = {stone: 35};
  standing = [];
  jest.mocked(getTribesPlot).mockReset();
  jest.mocked(getTribesPlot).mockImplementation(
    async (_tournament, plotId): Promise<TribesPlotDetail> => ({
      buildings: standing,
      plot: state.plots.find((plot) => plot.id === plotId)!,
      tile_size: 16,
      tiles: Array.from({length: 256}, (_, index) => ({terrain: 'grass', x: index % 16, y: Math.floor(index / 16)})),
    }),
  );
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
});

describe('world map filters and the build menu', () => {
  it('updates the map without rescanning the queue or losing the selected card', async () => {
    state.plots[0].resources = {wheat: 6};
    state.plots[1].resources = {};
    await render();
    const wall = container.querySelector('button[aria-label^="Stone wall: "]');
    await click(wall);
    const scan = jest.spyOn(state.jobs, 'filter');
    const filter = button('Wheat', container.querySelector('[aria-label="Light up the map"]')!);
    await click(filter);
    expect(filter).toHaveAttribute('aria-pressed', 'true');
    expect(wall).toHaveAttribute('aria-pressed', 'true');
    expect(scan).not.toHaveBeenCalled();
    scan.mockRestore();
  });

  it('updates the cost and accessible blocker when switching material sources', async () => {
    state.viewer!.inventory = {stone: 1};
    await render();
    const wall = container.querySelector('button[aria-label^="Stone wall: "]')!;
    const otherStore = () => container.querySelector('input[name="source"]:not(:checked)');
    expect(wall).toHaveAttribute('aria-disabled', 'false');
    await click(otherStore());
    expect(wall).toHaveAttribute('aria-disabled', 'true');
    expect(wall.getAttribute('aria-label')).toContain('9 stone');
    await click(otherStore());
    expect(wall).toHaveAttribute('aria-disabled', 'false');
    expect(wall.getAttribute('aria-label')).not.toContain('9 stone');
  });

  it('updates a card as soon as work fits, then blocks it when it would finish too late', async () => {
    const now = Date.parse(state.server_time);
    const duration = state.catalog.recipes.stone_wall.seconds * 1000;
    const end = now + state.catalog.queue_seconds * 1000 - duration + 1000;
    state.jobs = [
      {
        id: 1,
        user_id: 1,
        tribe_id: 1,
        completed: 0,
        destination: 'tribe',
        item: 'bread',
        kind: 'craft',
        plot_id: null,
        quantity: 1,
        source: 'tribe',
        status: 'queued',
        start_at: state.server_time,
        end_at: new Date(end).toISOString(),
      },
    ];
    await render(now);
    const wall = container.querySelector('button[aria-label^="Stone wall: "]');
    expect(wall).toHaveAttribute('aria-disabled', 'true');
    await render(now + 1000);
    expect(wall).toHaveAttribute('aria-disabled', 'false');
    await click(wall);
    expect(wall).toHaveAttribute('aria-pressed', 'true');
    await render(Date.parse(state.tournament.ends_at) - duration + 1);
    expect(wall).toHaveAttribute('aria-disabled', 'true');
    expect(wall).toHaveAttribute('aria-pressed', 'false');
    expect(wall).toHaveAccessibleName(/after the tournament/);
    await click(wall);
    expect(wall).toHaveAttribute('aria-pressed', 'false');
  });
});

describe('several of the same thing', () => {
  it('are chosen first and then built in one order, in the order they were chosen', async () => {
    await render();
    expect(bar()).toBeNull();
    await startPlan();
    expect(bar()).toHaveTextContent('No spots chosen yet');
    expect(button('Build', bar()!)).toBeDisabled();
    await press({key: 'Enter'}, {key: 'ArrowRight'}, {key: 'Enter'});
    expect(bar()).toHaveTextContent('2 stone walls from the warehouse');
    expect(bar()).toHaveTextContent('20 stone');
    expect(bar()).toHaveTextContent('4h 0m of work');
    expect(action).not.toHaveBeenCalled();
    await click(button('Build 2'));
    expect(action).toHaveBeenCalledTimes(1);
    expect(action).toHaveBeenCalledWith('queue_builds', {
      item: 'stone_wall',
      plot_id: 1,
      source: 'tribe',
      tiles: [
        {tile_x: 8, tile_y: 8},
        {tile_x: 9, tile_y: 8},
      ],
    });
    // Nothing is left in hand
    expect(bar()).toBeNull();
  });

  it('lose a spot that is chosen again, and stop at what the warehouse has materials for', async () => {
    await render();
    await startPlan();
    await press({key: 'Enter'}, {key: 'Enter'});
    expect(bar()).toHaveTextContent('No spots chosen yet');
    await press({key: 'Enter'}, ...Array.from({length: 4}, () => [{key: 'ArrowRight'}, {key: 'Enter'}]).flat());
    expect(bar()).toHaveTextContent('3 stone walls from the warehouse');
    expect(bar()).toHaveTextContent('The warehouse has materials for 3.');
    // Shift and Enter build them without leaving the map
    await press({key: 'Enter', shiftKey: true});
    expect(action.mock.calls[0][1].tiles).toHaveLength(3);
  });

  it('stay chosen when the order is refused, and are put away by Escape', async () => {
    action.mockResolvedValue(false);
    await render();
    await startPlan();
    await press({key: 'Enter'});
    await click(button('Build 1'));
    expect(bar()).toHaveTextContent('1 stone wall from the warehouse');
    await press({key: 'Escape'});
    expect(bar()).toBeNull();
  });

  it('are not offered by a server that builds one at a time', async () => {
    state.catalog.bulk_limit = undefined;
    standing = [building(11, 'stone_wall', 1, 1), building(12, 'stone_wall', 2, 1)];
    await render();
    expect(several()).toBeNull();
    expect(button('Select several')).toBeUndefined();
    await click(container.querySelector('button[aria-label^="Stone wall: "]'));
    expect(button('Several')).toBeUndefined();
  });
});

describe('how many can be built now', () => {
  const room = () => planRoom({item: 'stone_wall', now: Date.parse(state.server_time), source: 'tribe', state});

  it('is as many as the materials, the work queue, the tournament and one order allow', () => {
    state.tournament.ends_at = new Date(Date.parse(state.server_time) + 5 * 86400000).toISOString();
    expect(room()).toEqual({most: 3, text: 'The warehouse has materials for 3.'});
    state.tribes[0].inventory = {stone: 5000};
    expect(room()).toEqual({most: 12, text: 'Your work queue has room for 12.'});
    state.tournament.ends_at = new Date(Date.parse(state.server_time) + 5 * 3600000).toISOString();
    expect(room()).toEqual({most: 2, text: 'Only 2 can be finished before the tournament ends.'});
    state.catalog.bulk_limit = 1;
    expect(room()).toEqual({most: 1, text: '1 is the most at a time.'});
  });
});

describe('several things on a plot', () => {
  const site = (id: number, buildingId: number) =>
    ({
      building_id: buildingId,
      end_at: '2026-12-31T12:00:00Z',
      id,
      item: 'stone_wall',
      kind: 'build',
      plot_id: 1,
      quantity: 1,
      source: 'tribe',
      start_at: state.server_time,
      status: 'queued',
      tribe_id: 1,
      user_id: 1,
    }) as unknown as TribesJob;
  const weapon = (id: number, x: number, y: number) =>
    ({id, item: 'catapult', plot_id: 1, quantity: 1, size: 3, tribe_id: 1, x, y}) as TribesUnit;

  beforeEach(() => {
    standing = [
      building(11, 'stone_wall', 1, 1),
      building(12, 'stone_wall', 2, 1),
      building(13, 'stone_wall', 3, 1, {status: 'constructing'}),
      building(14, 'catapult', 5, 5),
      building(15, 'catapult', 9, 5),
      building(16, 'house', 12, 12, {size: 2}),
    ];
    state.jobs = [site(70, 13)];
    // The server lists defenses with the weapons
    state.units = [weapon(14, 5, 5), weapon(15, 9, 5), {...weapon(11, 1, 1), item: 'stone_wall', size: 1}];
  });

  it('are selected in the list or with Shift, and say what can be done with them', async () => {
    await render();
    await click(button('Select several'));
    expect(bar()).toHaveTextContent('Nothing selected yet');
    await click(entry(11));
    await click(entry(14));
    expect(entry(11)).toHaveAttribute('aria-pressed', 'true');
    expect(bar()).toHaveTextContent('1 stone wall and 1 catapult selected');
    await click(entry(11));
    expect(entry(11)).toHaveAttribute('aria-pressed', 'false');
    await click(button('Done', bar()!));
    expect(bar()).toBeNull();
    // With Shift the first one starts the selection
    await click(entry(16), {shiftKey: true});
    expect(bar()).toHaveTextContent('1 house selected');
    expect(bar()).toHaveTextContent('Nothing here can be moved, cancelled or demolished.');
  });

  it('are demolished together once the leader confirms what goes', async () => {
    await render();
    await click(button('Select several'));
    await click(entry(11));
    await click(entry(12));
    await click(entry(16));
    // A defense never moves
    expect(bar()).not.toHaveTextContent('Move');
    // The house stays, so it is not counted
    await click(button('Demolish 2'));
    expect(bar()).toHaveTextContent('Demolish 2 stone walls?');
    expect(button('Keep them')).toHaveFocus();
    expect(action).not.toHaveBeenCalled();
    await click(button('Keep them'));
    expect(bar()).toHaveTextContent('2 stone walls and 1 house selected');
    await click(button('Demolish 2'));
    standing = standing.filter((item) => item.id > 12);
    await click(button('Demolish 2'));
    expect(action).toHaveBeenCalledTimes(1);
    expect(action).toHaveBeenCalledWith('demolish_buildings', {building_ids: [11, 12], plot_id: 1});
    expect(entry(11)).toBeNull();
    expect(bar()).toHaveTextContent('1 house selected');
  });

  it('are called off together while they are being built', async () => {
    await render();
    await click(button('Select several'));
    await click(entry(12));
    await click(entry(13));
    await click(button('Cancel 1 construction'));
    expect(action).toHaveBeenCalledWith('cancel_builds', {job_ids: [70]});
  });

  it('say what calling them off gives back before it is done', async () => {
    const under = state.jobs.find((job) => job.id === 70)!;
    state.jobs = [{...under, refund: {items: {stone: 10}, tnb: 0}}];
    await render();
    await click(button('Select several'));
    await click(entry(12));
    expect(bar()).not.toHaveTextContent('gives back');
    await click(entry(13));
    expect(bar()).toHaveTextContent('Cancelling gives back 10 stone to the warehouse.');
    expect(action).not.toHaveBeenCalled();
  });

  it('stay selected while Escape puts the work panel over the map away', async () => {
    await render();
    await click(button('Select several'));
    await click(entry(12));
    await click(container.querySelector('[role="group"][aria-label="Work"] button'));
    const panel = document.querySelector('[role="dialog"]')!;
    await act(async () => {
      panel.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'Escape'}));
    });
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(bar()).toHaveTextContent('1 stone wall selected');
    await act(async () => {
      document.body.dispatchEvent(new KeyboardEvent('keydown', {bubbles: true, key: 'Escape'}));
    });
    expect(bar()).toBeNull();
  });

  it('take weapons to the Military page in hand', async () => {
    await render();
    await click(entry(14));
    await click(button('Select all 2 catapults'));
    expect(bar()).toHaveTextContent('2 catapults selected');
    await click(button('Move 2 weapons'));
    expect(go).toHaveBeenCalledWith('military?move=14,15');
  });

  it('leave a citizen only their own constructions', async () => {
    state.tribes[0].leader_id = 2;
    await render();
    await click(button('Select several'));
    await click(entry(11));
    await click(entry(14));
    expect(bar()).toHaveTextContent('Only the leader moves weapons and demolishes.');
    expect(button('Demolish 2')).toBeUndefined();
    await click(entry(13));
    expect(button('Cancel 1 construction')).toBeDefined();
  });
});
