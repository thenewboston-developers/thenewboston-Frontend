import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter} from 'react-router-dom';

import {getTribesActivity} from 'api/tribes';
import {TribesState} from 'types/tribes';

import Activity from './index';

jest.mock('api/tribes', () => ({getTribesActivity: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
const now = new Date('2026-11-27T15:00:00Z').getTime();
const stateFor = (userId = 7, tournamentId = 1, tribeId = 1) =>
  ({
    catalog: {
      buildings: {quarry: {resource: 'stone', size: 2}},
      defenses: {barricade: 6},
      items: ['iron_ingot', 'timber', 'wheat'],
      units: {catapult: {damage: 10, range: 3, size: 1, sea: false}},
    },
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
  }) as unknown as TribesState;
const render = async (state: TribesState, clock = now) =>
  act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}}>
        <Activity now={clock} state={state} />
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

it('keeps the record still on clock ticks but refreshes its headings at local midnight', async () => {
  const state = stateFor();
  const evening = new Date(2026, 10, 27, 23, 59, 58);
  state.activity = [
    {
      ...state.activity[0],
      get created_at() {
        return evening.toISOString();
      },
    },
  ];
  await render(state, evening.getTime());
  expect(container).toHaveTextContent('Today');
  const read = jest.spyOn(state.activity[0], 'created_at', 'get');
  try {
    await render(state, evening.getTime() + 1000);
    expect(read).not.toHaveBeenCalled();
    await render(state, evening.getTime() + 2000);
    expect(container).toHaveTextContent('Yesterday');
  } finally {
    read.mockRestore();
  }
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
  // News nobody caused stands alone: no name in front of it and no profile to open
  expect(systemEntry.querySelector('a')).toBeNull();
  expect(systemEntry.querySelector('strong')).toBeNull();
  expect(systemEntry.querySelector('p')).toHaveTextContent(/^Action 399$/);
  await load();
  expect(getTribesActivity).toHaveBeenCalledWith(1, 201, expect.any(AbortSignal));
  expect(container).toHaveTextContent('Earlier treasury transfer');
  expect(container.querySelectorAll('article')).toHaveLength(201);
  expect(loader()).toBeUndefined();
  const updated = {
    ...state,
    activity: state.activity.map((entry) => ({...entry, id: entry.id + 200, text: `Action ${entry.id + 200}`})),
  };
  await render(updated);
  expect(container).toHaveTextContent('Action 201');
  expect(container).toHaveTextContent('Earlier treasury transfer');
  expect(container.querySelectorAll('article')).toHaveLength(401);
});

it('shows the newest copy of an entry that counts up, even after earlier activity was loaded', async () => {
  const state = stateFor();
  state.activity[0] = {...state.activity[0], text: 'lost 1 lumber: the warehouse was full.', topic: 'work'};
  jest.mocked(getTribesActivity).mockResolvedValue({results: [], next_before: null});
  await render(state);
  await load();
  const counted = {...state.activity[0], text: 'lost 10 lumber: the warehouse was full.'};
  await render({...state, activity: [counted, ...state.activity.slice(1)]});
  expect(container.querySelector('article p')).toHaveTextContent(/^maya lost 10 lumber: the warehouse was full\.$/);
  expect(container.querySelectorAll('article')).toHaveLength(200);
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

it('shows what each citizen is doing now and narrows the record to a citizen or a sort of entry', async () => {
  type Row = TribesState['activity'][number];
  const row = (
    id: number,
    userId: number | null,
    username: string,
    text: string,
    topic: Row['topic'],
    createdAt: string,
  ): Row => ({created_at: createdAt, id, text, topic, tribe_id: 1, user_id: userId, username});
  const job = {completed: 0, destination: 'tribe', plot_id: 1, quantity: 80, source: 'tribe', tribe_id: 1} as const;
  const state = {
    activity: [
      row(5, 8, 'alex', 'crafted 2 bread.', 'work', '2026-11-27T14:00:00Z'),
      row(4, 7, 'maya', 'moved 12 timber from their pack to the warehouse.', 'stores', '2026-11-27T13:00:00Z'),
      row(3, 7, 'maya', 'queued gathering 80 timber.', 'work', '2026-11-27T12:30:00Z'),
      row(2, 8, 'alex', 'settled Land (5, 1). It now belongs to the country.', 'land', '2026-11-26T14:00:00Z'),
      row(1, null, 'Tribes', 'The organizer placed alex in Iron Wolves.', 'tribe', '2026-11-26T09:00:00Z'),
    ],
    jobs: [
      {...job, end_at: '2026-11-27T16:30:00Z', id: 1, item: 'timber', kind: 'gather', start_at: '2026-11-27T12:30:00Z'},
      {...job, end_at: '2026-11-27T17:00:00Z', id: 2, item: 'lumber', kind: 'craft', start_at: '2026-11-27T16:30:00Z'},
    ].map((work) => ({...work, status: 'working', user_id: 7})),
    catalog: {buildings: {}, defenses: {}, items: ['bread', 'lumber', 'timber'], units: {}},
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
  expect(maya).toHaveTextContent('maya (you)Gather timber · 1h 30m left · 1 queued');
  expect(alex).toHaveTextContent('alexNothing queued');
  expect(Array.from(container.querySelectorAll('h3 > span:first-child')).map((heading) => heading.textContent)).toEqual(
    ['Today', 'Yesterday'],
  );
  // A day's heading adds up what the country brought in that day. Moving goods brings nothing in.
  expect(container.querySelector('[aria-label="Brought in today"]')).toHaveTextContent('Brought in2');
  expect(container.querySelector('[aria-label="Brought in today"] svg')).toHaveAttribute('aria-label', 'Bread');
  expect(container.querySelector('[aria-label="Brought in yesterday"]')).toBeNull();
  // Goods an entry names carry their picture, and every player's entry carries a mark for what it did
  expect(container.querySelectorAll('article p svg')).toHaveLength(3);
  expect(
    Array.from(container.querySelectorAll('article [role="img"]')).map((mark) => mark.getAttribute('aria-label')),
  ).toEqual(['Crafted', 'Moved', 'Queued', 'Land']);
  // A player's name comes once, in front of what they did. News nobody caused has no name at all.
  expect(shown()).toEqual([
    'alex crafted 2 bread.',
    'maya moved 12 timber from their pack to the warehouse.',
    'maya queued gathering 80 timber.',
    'alex settled Land (5, 1). It now belongs to the country.',
    'The organizer placed alex in Iron Wolves.',
  ]);
  // Only the sorts of entry that are in the record are offered
  expect(
    Array.from(container.querySelectorAll('[aria-label="Show one sort of activity"] button')).map(
      (button) => button.textContent,
    ),
  ).toEqual(['All', 'Work', 'Goods & TNB', 'Land & army', 'Country']);
  await press('Work');
  expect(shown()).toEqual(['alex crafted 2 bread.', 'maya queued gathering 80 timber.']);
  await pick(alex);
  expect(alex).toHaveAttribute('aria-pressed', 'true');
  expect(shown()).toEqual(['alex crafted 2 bread.']);
  await press('Goods & TNB');
  expect(shown()).toEqual([]);
  expect(container).toHaveTextContent('Nothing like that in the entries loaded so far.');
  // Pressing the citizen again shows everyone
  await pick(alex);
  expect(shown()).toEqual(['maya moved 12 timber from their pack to the warehouse.']);
  await press('All');
  expect(shown()).toHaveLength(5);
});
