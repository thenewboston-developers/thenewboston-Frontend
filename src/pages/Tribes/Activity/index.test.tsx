import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTribesActivity} from 'api/tribes';
import {TribesState} from 'types/tribes';

import Activity, {reword} from './index';

jest.mock('api/tribes', () => ({getTribesActivity: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
const now = new Date('2026-11-27T15:00:00Z').getTime();
const stateFor = (userId = 7, tournamentId = 1, tribeId = 1) =>
  ({
    tournament: {id: tournamentId},
    viewer: {id: userId, tribe_id: tribeId},
    activity: Array.from({length: 200}, (_, index) => ({
      id: 400 - index,
      tribe_id: tribeId,
      user_id: userId,
      username: 'maya',
      text: `Action ${400 - index}`,
      created_at: '2026-11-26T12:00:00Z',
    })),
  }) as TribesState;
const render = async (state: TribesState) =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Activity now={now} state={state} />
      </MemoryRouter>,
    ),
  );
const loader = () =>
  Array.from(container.querySelectorAll('button')).find((entry) => entry.textContent === 'Load earlier activity');
const load = async () => act(async () => loader()!.click());

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('rewords records that still carry internal account codes and leaves every other record alone', () => {
  const state = {
    ...stateFor(),
    tribes: [
      {
        id: 1,
        members: [
          {id: 7, username: 'maya'},
          {id: 8, username: 'alex'},
        ],
        name: 'Iron Wolves',
      },
      {id: 2, members: [], name: 'Golden Owls'},
    ],
  } as unknown as TribesState;
  const shown = (text: string) => reword({...state.activity[0], text}, state);
  expect(shown('Transferred 30 iron_ore to Iron Wolves (tribe, player 7).')).toBe(
    'Stored 30 iron ore in the warehouse.',
  );
  expect(shown('Transferred 12 timber to Iron Wolves (personal, player 7).')).toBe('Took 12 timber into their pack.');
  expect(shown('Transferred 5 timber to Iron Wolves (personal, player 8).')).toBe('Gave 5 timber to alex.');
  expect(shown('Transferred 9 timber to Golden Owls (tribe, player 7).')).toBe('Sent 9 timber to Golden Owls.');
  expect(shown('treasury deposit: 600 TNB.')).toBe('Deposited 600 TNB from their wallet into the treasury.');
  expect(shown('treasury withdraw: 40 TNB.')).toBe('Withdrew 40 TNB from the treasury into their wallet.');
  expect(shown('Listed sell order #5: 10 timber at 3 TNB each from personal.')).toBe(
    'Listed sell order #5: 10 timber at 3 TNB each, using their pack and wallet.',
  );
  expect(shown('Cancelled order #5: 3 timber at 3 TNB each; escrow returned to tribe.')).toBe(
    'Cancelled order #5: 3 timber at 3 TNB each; escrow returned.',
  );
  expect(shown('Filled order #5 with Golden Owls: 4 timber at 3 TNB each (12 TNB, tribe).')).toBe(
    'Filled order #5 with Golden Owls: 4 timber at 3 TNB each (12 TNB, using the warehouse and treasury).',
  );
  expect(shown('Order #5 filled by Golden Owls: 4 timber for 12 TNB (personal).')).toBe(
    'Order #5 filled by Golden Owls: 4 timber for 12 TNB (using the owner’s pack and wallet).',
  );
  expect(shown('Created a tribal work order.')).toBe('Started a project.');
  expect(shown('Completed production work order: Prepare catapults.')).toBe('Completed a project: Prepare catapults.');
  const current = 'Stored 12 iron ore from their pack in the warehouse.';
  expect(shown(current)).toBe(current);
  expect(shown('Purchased land (3, 4) for 40 TNB.')).toBe('Purchased land (3, 4) for 40 TNB.');
});

it('loads older permanent records with the oldest cursor and avoids duplicating overlapping events', async () => {
  const state = stateFor();
  state.activity[1] = {...state.activity[1], user_id: null, username: ''};
  jest.mocked(getTribesActivity).mockResolvedValue({
    results: [state.activity[199], {...state.activity[199], id: 199, text: 'Earlier treasury transfer'}],
    next_before: null,
  });
  await render(state);
  const firstEntry = container.querySelector('article')!;
  expect(firstEntry.querySelector('a[aria-hidden="true"]')).toHaveAttribute('href', '/profile/7');
  expect(firstEntry.querySelector('a[aria-hidden="true"]')).toHaveAttribute('tabindex', '-1');
  expect(firstEntry.querySelector('a:not([aria-hidden])')).toHaveAttribute('href', '/profile/7');
  expect(firstEntry.querySelector('a:not([aria-hidden])')).toHaveTextContent('maya');
  const systemEntry = container.querySelectorAll('article')[1];
  expect(systemEntry.querySelector('a')).toBeNull();
  expect(systemEntry).toHaveTextContent('Tournament');
  await load();
  expect(getTribesActivity).toHaveBeenCalledWith(1, 201, expect.any(AbortSignal));
  expect(container).toHaveTextContent('earlier treasury transfer');
  expect(container.querySelectorAll('article')).toHaveLength(201);
  expect(loader()).toBeUndefined();
  const updated = {
    ...state,
    activity: state.activity.map((entry) => ({...entry, id: entry.id + 200, text: `Action ${entry.id + 200}`})),
  };
  await render(updated);
  expect(container).toHaveTextContent('action 201');
  expect(container).toHaveTextContent('earlier treasury transfer');
  expect(container.querySelectorAll('article')).toHaveLength(401);
});

it.each(['restart boundary', 'start time'])('clears loaded history after the %s changes', async (change) => {
  const state = stateFor();
  jest.mocked(getTribesActivity).mockResolvedValue({
    results: [{...state.activity[199], id: 199, text: 'Earlier treasury transfer'}],
    next_before: null,
  });
  await render(state);
  await load();
  expect(container).toHaveTextContent(/earlier treasury transfer/i);
  await render({
    ...state,
    activity_start_id: change === 'restart boundary' ? 401 : undefined,
    activity: [{...state.activity[0], id: 401, text: 'Tournament restarted'}],
    tournament: {
      ...state.tournament,
      starts_at: change === 'start time' ? '2026-11-30T23:00:00Z' : state.tournament.starts_at,
    },
  });
  expect(container).not.toHaveTextContent(/earlier treasury transfer/i);
  expect(container).not.toHaveTextContent(/action 400/i);
  expect(container).toHaveTextContent(/tournament restarted/i);
  expect(container.querySelectorAll('article')).toHaveLength(1);
  expect(loader()).toBeUndefined();
});

it('filters the initial activity at the restart boundary', async () => {
  const state = {...stateFor(), activity_start_id: 350};
  await render(state);
  expect(container).toHaveTextContent(/action 350/i);
  expect(container).not.toHaveTextContent(/action 349/i);
  expect(container.querySelectorAll('article')).toHaveLength(51);
  expect(loader()).toBeUndefined();
});

it('keeps the restart boundary entry and rejects older page records and cursors', async () => {
  const state = {...stateFor(), activity_start_id: 200};
  jest.mocked(getTribesActivity).mockResolvedValue({
    results: [
      {...state.activity[199], id: 200, text: 'Tournament restarted'},
      {...state.activity[199], id: 199, text: 'Before restart'},
    ],
    next_before: 199,
  });
  await render(state);
  await load();
  expect(container).toHaveTextContent(/tournament restarted/i);
  expect(container).not.toHaveTextContent(/before restart/i);
  expect(container.querySelectorAll('article')).toHaveLength(201);
  expect(loader()).toBeUndefined();
});

it.each(['account', 'tournament', 'tribe', 'restart boundary', 'start time'])(
  'discards a private history response after the %s changes',
  async (change) => {
    let resolve!: (value: Awaited<ReturnType<typeof getTribesActivity>>) => void;
    jest.mocked(getTribesActivity).mockImplementation(
      () =>
        new Promise((done) => {
          resolve = done;
        }),
    );
    const old = stateFor();
    await render(old);
    await load();
    const fresh = stateFor(change === 'account' ? 8 : 7, change === 'tournament' ? 2 : 1, change === 'tribe' ? 2 : 1);
    fresh.activity = [];
    if (change === 'restart boundary') fresh.activity_start_id = 401;
    if (change === 'start time') fresh.tournament.starts_at = '2026-11-30T23:00:00Z';
    await render(fresh);
    expect(jest.mocked(getTribesActivity).mock.calls[0][2]?.aborted).toBe(true);
    await act(async () =>
      resolve({results: [{...old.activity[0], id: 199, text: 'Private old treasury transfer'}], next_before: null}),
    );
    expect(container).not.toHaveTextContent(/private old treasury transfer/i);
    expect(container).not.toHaveTextContent(/action 400/i);
  },
);

it('shows what each teammate is doing now and narrows the record to a teammate or a sort of entry', async () => {
  const row = (id: number, userId: number, username: string, text: string, createdAt: string) => ({
    created_at: createdAt,
    id,
    text,
    tribe_id: 1,
    user_id: userId,
    username,
  });
  const job = {completed: 0, destination: 'tribe', plot_id: 1, quantity: 80, source: 'tribe', tribe_id: 1} as const;
  const state = {
    activity: [
      row(5, 8, 'alex', 'Completed 2 bread.', '2026-11-27T14:00:00Z'),
      row(4, 7, 'maya', 'Stored 12 timber from their pack in the warehouse.', '2026-11-27T13:00:00Z'),
      row(3, 7, 'maya', 'Queued 80 timber (gather) for the warehouse.', '2026-11-27T12:30:00Z'),
      row(2, 8, 'alex', 'Purchased land (5, 1) for 60 TNB.', '2026-11-26T14:00:00Z'),
    ],
    jobs: [
      {...job, end_at: '2026-11-27T16:30:00Z', id: 1, item: 'timber', kind: 'gather', start_at: '2026-11-27T12:30:00Z'},
      {...job, end_at: '2026-11-27T17:00:00Z', id: 2, item: 'lumber', kind: 'craft', start_at: '2026-11-27T16:30:00Z'},
    ].map((work) => ({...work, status: 'working', user_id: 7})),
    tournament: {id: 1, status: 'active'},
    tribes: [
      {
        id: 1,
        members: [
          {id: 7, username: 'maya'},
          {id: 8, username: 'alex'},
        ],
        name: 'Iron Wolves',
      },
    ],
    viewer: {id: 7, tribe_id: 1},
  } as unknown as TribesState;
  const shown = () => Array.from(container.querySelectorAll('article p')).map((line) => line.textContent);
  const press = async (text: string) =>
    act(async () =>
      Array.from(container.querySelectorAll('button'))
        .find((button) => button.textContent === text)!
        .click(),
    );
  const pick = async (mate: Element) => act(async () => (mate as HTMLButtonElement).click());
  await render(state);
  const [maya, alex] = Array.from(container.querySelectorAll('[role="group"] button'));
  expect(maya).toHaveTextContent('maya (you)Gathering timber · 1h 30m left · 1 queued');
  expect(alex).toHaveTextContent('alexNothing queued');
  expect(Array.from(container.querySelectorAll('h3')).map((heading) => heading.textContent)).toEqual([
    'Today',
    'Yesterday',
  ]);
  expect(shown()).toEqual([
    'alex completed 2 bread.',
    'maya stored 12 timber from their pack in the warehouse.',
    'maya queued gathering 80 timber for the warehouse.',
    'alex bought plot 6, 2 for 60 TNB from the treasury.',
  ]);
  // Only the sorts of entry that are in the record are offered
  expect(
    Array.from(container.querySelectorAll('[aria-label="Show one sort of activity"] button')).map(
      (button) => button.textContent,
    ),
  ).toEqual(['All', 'Work', 'Goods & TNB', 'Land & army']);
  await press('Work');
  expect(shown()).toEqual(['alex completed 2 bread.', 'maya queued gathering 80 timber for the warehouse.']);
  await pick(alex);
  expect(alex).toHaveAttribute('aria-pressed', 'true');
  expect(shown()).toEqual(['alex completed 2 bread.']);
  await press('Goods & TNB');
  expect(shown()).toEqual([]);
  expect(container).toHaveTextContent('Nothing like that in the entries loaded so far.');
  // Pressing the teammate again shows everyone
  await pick(alex);
  expect(shown()).toEqual(['maya stored 12 timber from their pack in the warehouse.']);
  await press('All');
  expect(shown()).toHaveLength(4);
});
