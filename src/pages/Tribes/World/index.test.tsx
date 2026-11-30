import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {TribesPanelProps, TribesState} from 'types/tribes';
import {captureAnalyticsEvent} from 'utils/analytics';

import {clearRequestedPlot, requestedPlot, requestPlot} from '../plotRequest';

import World from './index';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
// The viewer's tribe owns its home plot, an upgraded forest with the furnace, and a wilderness nothing can be built on
const makeState = (): TribesState => ({
  activity: [],
  battle: null,
  catalog: {
    building_capacity: 3,
    buildings: {
      farm: {land: ['plains'], resource: 'wheat'},
      furnace: {land: ['forest', 'plains', 'wilderness'], resource: null},
      lumber_camp: {land: ['forest'], resource: 'timber'},
      quarry_building: {land: ['quarry'], resource: 'stone'},
    },
    currency: 'TNB',
    defenses: {},
    gather_capacity: 5,
    gather_rate: 10,
    items: ['timber', 'wheat', 'animal_hide'],
    land: {
      forest: {price: 40, resource: 'timber'},
      plains: {price: 30, resource: 'wheat'},
      quarry: {price: 40, resource: 'stone'},
      wilderness: {price: 40, resource: 'animal_hide'},
    },
    max_members: 8,
    queue_seconds: 86400,
    recipes: {
      farm: {inputs: {timber: 15}, seconds: 3600, facility: null},
      furnace: {inputs: {timber: 15}, seconds: 3600, facility: null},
      lumber_camp: {inputs: {timber: 20}, seconds: 3600, facility: null},
      quarry_building: {inputs: {timber: 20, stone: 10}, seconds: 3600, facility: null},
    },
    trade_items: ['timber', 'wheat', 'animal_hide'],
    unit_capacity: 100,
    units: {},
  },
  jobs: [],
  listings: [],
  messages: [],
  plots: [
    {id: 1, x: 0, y: 0, terrain: 'plains', tribe_id: 1, price: 0, buildings: []},
    {id: 2, x: 1, y: 0, terrain: 'forest', tribe_id: 1, price: 40, buildings: ['lumber_camp', 'furnace']},
    {id: 3, x: 0, y: 1, terrain: 'wilderness', tribe_id: 1, price: 40, buildings: []},
    {id: 4, x: 1, y: 1, terrain: 'forest', tribe_id: null, price: 40, buildings: []},
    {id: 6, x: 2, y: 1, terrain: 'quarry', tribe_id: 1, price: 40, buildings: []},
  ],
  server_time: '2026-11-26T12:00:00Z',
  tournament: {
    ends_at: '2026-12-02T12:00:00Z',
    id: 1,
    is_participant: true,
    max_players: 16,
    player_count: 1,
    starts_at: '2026-11-25T12:00:00Z',
    status: 'active',
    title: 'Autumn Cup',
  },
  tribes: [
    {
      color: '#43654b',
      description: '',
      emblem: '🐺',
      founder_id: 7,
      id: 1,
      inventory: {timber: 100, stone: 40},
      members: [{id: 7, username: 'maya'}],
      motto: '',
      name: 'Iron Wolves',
      treasury: 200,
    },
  ],
  units: [],
  viewer: {
    experience: {},
    id: 7,
    inventory: {timber: 50, stone: 20},
    is_participant: true,
    production: {},
    tribe_id: 1,
    username: 'maya',
    wallet_balance: 500,
  },
});

let container: HTMLDivElement;
let root: Root;
let state: TribesState;
const go = jest.fn();
const action = jest.fn();
const now = new Date('2026-11-26T12:00:00Z').getTime();
const render = async (props: Partial<TribesPanelProps> = {}) =>
  act(async () =>
    root.render(
      <MemoryRouter>
        <World act={action} busy={false} canPlay go={go} now={now} state={state} tribe={state.tribes[0]} {...props} />
      </MemoryRouter>,
    ),
  );
const select = async (plotId: number) =>
  act(async () => (container.querySelector(`button[data-plot="${plotId}"]`) as HTMLButtonElement).click());
const buttonWith = (text: string) =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent!.trim() === text);
const click = async (text: string) => act(async () => buttonWith(text)!.click());
const submit = async () =>
  act(async () =>
    container.querySelector('form')!.dispatchEvent(new Event('submit', {bubbles: true, cancelable: true})),
  );

beforeEach(() => {
  jest.clearAllMocks();
  clearRequestedPlot();
  action.mockReset();
  action.mockResolvedValue(true);
  go.mockReset();
  state = makeState();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});

it('reserves material and TNB costs through a timed settlement instead of immediate ownership', async () => {
  state.plots[3].claim_costs = {lumber: 20, stone: 20, bread: 10};
  state.plots[3].settlement_seconds = 7200;
  await render();
  await select(4);
  expect(buttonWith('Queue settlement')).toBeDisabled();
  expect(container).toHaveTextContent('The warehouse needs more settlement materials');
  state.tribes[0].inventory = {lumber: 20, stone: 20, bread: 10};
  await render();
  expect(buttonWith('Queue settlement')).toBeEnabled();
  expect(container).toHaveTextContent('Settlement takes 2h 0m in your worker queue');
  await click('Queue settlement');
  expect(action).toHaveBeenCalledWith('purchase_land', {plot_id: 4});
  state.plots[3].claim = {
    tribe_id: 1,
    user_id: 7,
    job_id: 50,
    start_at: state.server_time,
    end_at: '2026-11-26T14:00:00Z',
  };
  await render();
  expect(buttonWith('Queue settlement')).toBeUndefined();
  expect(container).toHaveTextContent('This land cannot be used or extend territory until then');
  expect(buttonWith('Gather timber here')).toBeUndefined();
  await click('Cancel settlement');
  expect(action).toHaveBeenLastCalledWith('cancel_job', {job_id: 50});
});

it('blocks another tribe claim until its first settlement is finished or cancelled', async () => {
  state.plots.push({
    id: 8,
    x: 0,
    y: 2,
    terrain: 'forest',
    tribe_id: null,
    price: 40,
    buildings: [],
    claim: {tribe_id: 1, user_id: 7, job_id: 50, start_at: state.server_time, end_at: '2026-11-26T14:00:00Z'},
  });
  await render();
  await select(4);
  expect(buttonWith('Queue settlement')).toBeDisabled();
  expect(container).toHaveTextContent('Your tribe already has a settlement underway');
});

it('records the selected land blocker once per state change without capturing the plot or treasury', async () => {
  state.plots.push({id: 5, x: 9, y: 9, terrain: 'forest', tribe_id: null, price: 40, buildings: []});
  await render();
  await select(5);
  await render();
  expect(captureAnalyticsEvent).toHaveBeenCalledTimes(1);
  expect(captureAnalyticsEvent).toHaveBeenLastCalledWith('game_action_blocker_viewed', {
    game: 'tribes',
    activity_type: 'observation',
    action: 'purchase_land',
    phase: 'active',
    reason: 'non_adjacent_land',
    section: 'world',
    viewer_role: 'member',
  });
  state = {...state, tribes: [{...state.tribes[0], treasury: 0}]};
  await select(4);
  await render();
  await render();
  expect(captureAnalyticsEvent).toHaveBeenCalledTimes(2);
  expect(captureAnalyticsEvent).toHaveBeenLastCalledWith('game_action_blocker_viewed', {
    game: 'tribes',
    activity_type: 'observation',
    action: 'purchase_land',
    phase: 'active',
    reason: 'treasury_balance',
    section: 'world',
    viewer_role: 'member',
  });
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('opens the selected plot’s upgrade inline and keeps it separate from the tribe’s facilities', async () => {
  await render();
  // The home plot is selected to begin with: plains, with no farm yet
  expect(container).toHaveTextContent('Land upgradeNone yet');
  expect(container).not.toHaveTextContent('Tribe facilities');
  await act(async () => buttonWith('Add a farm')!.click());
  expect(container.querySelector('#world-upgrade-1 form')).not.toBeNull();
  expect(container).toHaveTextContent('Gather wheat here at 20 an hour instead of 10');
  expect(container).toHaveTextContent('Materials15 Timber');
  expect(container).toHaveTextContent('Takes you 1h 0m. Done around');
  expect(container).not.toHaveTextContent('Put your worker here');
  expect(go).not.toHaveBeenCalled();

  await select(2);
  expect(container).toHaveTextContent('Land upgradeLumber camp · +10 an hour');
  expect(container).toHaveTextContent('Tribe facilitiesFurnace');
  expect(buttonWith('Add a lumber camp')).toBeUndefined();

  await select(3);
  expect(container).toHaveTextContent('Land upgradeNone for this land');

  // Land nobody owns can be upgraded by whoever buys it, and there is nothing to build on it yet
  await select(4);
  expect(container).toHaveTextContent('Land upgradeNone yet');
  expect(buttonWith('Add a lumber camp')).toBeUndefined();
});

it('lists the tribe’s own land under the map and says what each plot yields, has and could take', async () => {
  const land = () => Array.from(container.querySelectorAll<HTMLButtonElement>('[data-land]'));
  state.jobs = [
    {
      completed: 0,
      destination: null,
      end_at: '2026-11-26T14:00:00Z',
      id: 8,
      item: 'quarry_building',
      kind: 'build',
      plot_id: 6,
      quantity: 1,
      source: 'tribe',
      start_at: '2026-11-26T13:00:00Z',
      status: 'queued',
      tribe_id: 1,
      user_id: 7,
    },
  ];
  await render();
  expect(container).toHaveTextContent('Your tribe’s landOutlined in gold on the map · 1 of 3 upgraded');
  expect(land().map((entry) => entry.textContent)).toEqual([
    'Plains (1, 1) Can take a farm',
    'Forest (2, 1) Lumber camp',
    'Wilderness (1, 2)No upgrade for this land',
    'Quarry (3, 2) Quarry on its way',
  ]);
  // The home plot is the one selected to begin with
  expect(land()[0]).toHaveAttribute('aria-pressed', 'true');
  expect(container.querySelector('#plot')).toHaveTextContent('You gather10 wheat an hour20 with a farm');
  // A plot picked from the list is selected on the map and opens in the card beside it
  await act(async () => land()[3].click());
  expect(container.querySelector('button[data-plot="6"]')).toHaveAttribute('aria-pressed', 'true');
  expect(container.querySelector('#plot')).toHaveTextContent('Land upgradeQuarry on its way');
  expect(container.querySelector('#plot')).toHaveTextContent('You have it queued · ready around');
  await act(async () => land()[1].click());
  expect(container.querySelector('#plot')).toHaveTextContent('You gather20 timber an hour');
  expect(container.querySelector('#plot')).not.toHaveTextContent('with a lumber camp');
  // From the plot's card the player goes straight to gathering on it
  await click('Gather timber here');
  expect(requestedPlot('gather')).toBe(2);
  expect(go).toHaveBeenCalledWith('production');
  // Someone else's land, and a viewer who cannot play, get neither the rate nor the shortcut
  await select(4);
  expect(container.querySelector('#plot')).not.toHaveTextContent('You gather');
  await render({canPlay: false});
  await act(async () => land()[1].click());
  expect(buttonWith('Gather timber here')).toBeUndefined();
});

it('opens on the plot another section asked to upgrade, with the order ready', async () => {
  requestPlot(6, 'upgrade');
  await render();
  expect(container.querySelector('button[data-plot="6"]')).toHaveAttribute('aria-pressed', 'true');
  expect(container.querySelector('#world-upgrade-6 form')).not.toBeNull();
  expect(container).toHaveTextContent('Add a quarry');
  // Looking at another plot and coming back starts closed again
  await select(1);
  expect(container.querySelector('form')).toBeNull();
  await select(6);
  expect(container.querySelector('form')).toBeNull();
  expect(buttonWith('Add a quarry')).toBeDefined();
});

it('explains that connecting land must be purchased before a distant plot', async () => {
  state.plots.push({id: 5, x: 9, y: 9, terrain: 'forest', tribe_id: null, price: 40, buildings: []});
  await render();
  await select(5);
  expect(buttonWith('Settle connecting plots first')).toBeDisabled();
  expect(container).toHaveTextContent('Your tribe must own a plot touching this one');
  expect(container).toHaveTextContent('Diagonal neighbors count');
  expect(container).not.toHaveTextContent('Expand from adjacent land');
});

it('queues the quarry on the selected plot using the chosen materials source without navigating', async () => {
  await render();
  await select(6);
  expect(buttonWith('Add a quarry')).toBeDefined();
  expect(container).not.toHaveTextContent('Quarry building');
  await click('Add a quarry');
  await act(async () => container.querySelector<HTMLInputElement>('input[name="source"][value="personal"]')!.click());
  await submit();

  expect(action).toHaveBeenCalledTimes(1);
  expect(action).toHaveBeenCalledWith('queue', {
    item: 'quarry_building',
    kind: 'build',
    plot_id: 6,
    quantity: 1,
    source: 'personal',
  });
  expect(container.querySelector('form')).toBeNull();
  expect(container).toHaveTextContent('Quarry queued');
  expect(container).toHaveTextContent('You will build it on Quarry (3, 2)');
  expect(go).not.toHaveBeenCalled();
  expect(
    (captureAnalyticsEvent as jest.Mock).mock.calls.filter(([event]) => event === 'game_upgrade_cancelled'),
  ).toEqual([]);
});

it('records explicit open and cancel actions, and resets the form on selection changes', async () => {
  await render();
  await click('Add a farm');
  await click('Cancel');
  expect(container.querySelector('form')).toBeNull();
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_upgrade_cancelled', {
    game: 'tribes',
    activity_type: 'player',
    action: 'queue',
    section: 'world',
  });
  await click('Add a farm');
  await act(async () => container.querySelector<HTMLInputElement>('input[name="source"][value="personal"]')!.click());
  await select(6);
  expect(container.querySelector('form')).toBeNull();
  await click('Add a quarry');
  expect(container.querySelector<HTMLInputElement>('input[name="source"]:checked')?.value).toBe('tribe');
  await select(1);
  expect(container.querySelector('form')).toBeNull();
  expect(
    (captureAnalyticsEvent as jest.Mock).mock.calls.filter(([event]) => event === 'game_upgrade_cancelled'),
  ).toHaveLength(1);
  expect(action).not.toHaveBeenCalled();
});

it.each(['completed', 'cancelled'] as const)(
  'reconciles the queue confirmation when polling reports a %s upgrade',
  async (status) => {
    await render();
    await click('Add a farm');
    await submit();
    await render();
    // A parent that has not received a new snapshot yet still shows the immediate acknowledgement.
    expect(container).toHaveTextContent('Farm queued');

    state = {
      ...state,
      jobs: [
        {
          completed: 0,
          destination: 'tribe',
          end_at: '2026-11-26T13:00:00Z',
          id: 20,
          item: 'farm',
          kind: 'build',
          plot_id: 1,
          quantity: 1,
          source: 'tribe',
          start_at: '2026-11-26T12:00:00Z',
          status: 'working',
          tribe_id: 1,
          user_id: 7,
        },
      ],
    };
    await render();
    expect(container).toHaveTextContent('Farm queued');

    state = {
      ...state,
      jobs: state.jobs.map((job) => ({...job, completed: status === 'completed' ? 1 : 0, status})),
      plots: state.plots.map((plot) =>
        plot.id === 1 && status === 'completed' ? {...plot, buildings: ['farm']} : plot,
      ),
    };
    await render();
    expect(container).not.toHaveTextContent('Farm queued');
    expect(container.textContent?.includes('Farm · +10 an hour')).toBe(status === 'completed');
    expect(buttonWith('Add a farm')?.disabled).toBe(status === 'cancelled' ? false : undefined);
    if (status === 'cancelled') {
      await click('Add a farm');
      await submit();
    }
    expect(action).toHaveBeenCalledTimes(status === 'cancelled' ? 2 : 1);
  },
);

it('keeps a rejected order open with its selected source and shows no false success', async () => {
  action.mockResolvedValue(false);
  await render();
  await click('Add a farm');
  await act(async () => container.querySelector<HTMLInputElement>('input[name="source"][value="personal"]')!.click());
  await submit();
  expect(container.querySelector('form')).not.toBeNull();
  expect(container.querySelector<HTMLInputElement>('input[name="source"]:checked')?.value).toBe('personal');
  expect(container).not.toHaveTextContent('Farm queued');
});

it('does not apply a late successful response to a newly selected plot', async () => {
  let resolve!: (result: boolean) => void;
  action.mockImplementation(
    () =>
      new Promise<boolean>((done) => {
        resolve = done;
      }),
  );
  await render();
  await click('Add a farm');
  await submit();
  await select(6);
  await click('Add a quarry');
  await act(async () => resolve(true));
  expect(container.querySelector('#world-upgrade-6 form')).not.toBeNull();
  expect(container).not.toHaveTextContent('Farm queued');
  expect(container).not.toHaveTextContent('Quarry queued');
});

it('blocks insufficient materials while keeping the source controls available to resolve the shortage', async () => {
  await render();
  await click('Add a farm');
  state = {...state, tribes: [{...state.tribes[0], inventory: {}}]};
  await render();
  expect(buttonWith('Build the farm')).toBeDisabled();
  expect(container).toHaveTextContent('The warehouse is short 15 timber');
  await submit();
  expect(action).not.toHaveBeenCalled();
  await act(async () => container.querySelector<HTMLInputElement>('input[name="source"][value="personal"]')!.click());
  expect(buttonWith('Build the farm')).toBeEnabled();
  await submit();
  expect(action).toHaveBeenCalledWith('queue', expect.objectContaining({plot_id: 1, source: 'personal'}));
});

it.each(['queue', 'battle', 'capacity'] as const)(
  'blocks an upgrade when the %s limit would be exceeded',
  async (limit) => {
    if (limit === 'queue')
      state.jobs = [
        {
          completed: 0,
          destination: 'tribe',
          end_at: '2026-11-27T12:00:00Z',
          id: 8,
          item: 'wheat',
          kind: 'gather',
          plot_id: 1,
          quantity: 10,
          source: 'tribe',
          start_at: '2026-11-26T12:00:00Z',
          status: 'working',
          tribe_id: 1,
          user_id: 7,
        },
      ];
    if (limit === 'battle') state.tournament.ends_at = '2026-11-26T12:30:00Z';
    if (limit === 'capacity') {
      state.catalog.building_capacity = 1;
      state.plots[0].buildings = ['furnace'];
    }
    await render();
    await click('Add a farm');
    expect(buttonWith('Build the farm')).toBeDisabled();
    const warning = {
      battle: 'finish after the final battle',
      capacity: 'no building space left',
      queue: 'take your queue past 24 hours of work',
    };
    expect(container).toHaveTextContent(warning[limit]);
    await submit();
    expect(action).not.toHaveBeenCalled();
  },
);

it('prevents confirmation while busy and closes the panel when play is no longer allowed', async () => {
  await render();
  await click('Add a farm');
  await render({busy: true});
  expect(buttonWith('Build the farm')).toBeDisabled();
  expect(buttonWith('Cancel')).toBeDisabled();
  await submit();
  expect(action).not.toHaveBeenCalled();
  await render({canPlay: false});
  expect(container.querySelector('form')).toBeNull();
  expect(buttonWith('Add a farm')).toBeDisabled();
  await render();
  expect(container.querySelector('form')).toBeNull();
});
