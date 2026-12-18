import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {
  getTribesState,
  markTribesMessagesRead,
  performTribesAction,
  uploadTribeEmblem,
  uploadTribesMessageImage,
} from 'api/tribes';
import {TribesState} from 'types/tribes';
import {captureAnalyticsEvent} from 'utils/analytics';

import {useTribes} from './useTribes';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));
jest.mock('api/tribes', () => ({
  getTribesState: jest.fn(),
  markTribesMessagesRead: jest.fn(),
  performTribesAction: jest.fn(),
  uploadTribeEmblem: jest.fn(),
  uploadTribesMessageImage: jest.fn(),
}));
jest.mock('axios', () => ({isAxiosError: (error: {isAxiosError?: boolean}) => !!error?.isAxiosError}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

const getState = getTribesState as jest.MockedFunction<typeof getTribesState>;
const markRead = markTribesMessagesRead as jest.MockedFunction<typeof markTribesMessagesRead>;
const postAction = performTribesAction as jest.MockedFunction<typeof performTribesAction>;
const postEmblem = uploadTribeEmblem as jest.MockedFunction<typeof uploadTribeEmblem>;
const postPicture = uploadTribesMessageImage as jest.MockedFunction<typeof uploadTribesMessageImage>;
const requestId = '9f5a7200-4297-4f6e-98c6-714bc3e36c29';
const snapshot = (balance: number, userId = 1, tournamentId = 1) =>
  ({
    tournament: {
      id: tournamentId,
      status: 'active',
      starts_at: '2026-11-26T12:00:00Z',
      ends_at: '2026-12-03T12:00:00Z',
    },
    server_time: '2026-11-26T13:00:00Z',
    viewer: {id: userId, wallet_balance: balance},
  }) as TribesState;
const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return {promise, resolve};
};
let api: ReturnType<typeof useTribes>;
let container: HTMLDivElement;
let root: Root;
let observedTournaments: (number | undefined)[] = [];
const Probe = ({userId = 1, tournamentId = 1}: {userId?: number; tournamentId?: number}) => {
  api = useTribes(userId, tournamentId);
  observedTournaments.push(api.state?.tournament.id);
  return null;
};
const render = async (userId = 1, tournamentId = 1) => {
  await act(async () => root.render(<Probe tournamentId={tournamentId} userId={userId} />));
};

beforeEach(() => {
  jest.useFakeTimers();
  jest.clearAllMocks();
  localStorage.clear();
  Object.defineProperty(window, 'crypto', {configurable: true, value: {randomUUID: () => requestId}});
  getState.mockResolvedValue(snapshot(1000));
  postAction.mockResolvedValue(snapshot(900));
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
});
afterEach(async () => {
  await act(async () => root.unmount());
  container.remove();
  jest.restoreAllMocks();
  jest.useRealTimers();
});

test('the clock pauses in the background and catches up as soon as the tab is visible', async () => {
  const hidden = jest.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  await render();
  const initial = api.now;
  await act(async () => {
    jest.advanceTimersByTime(5200);
  });
  expect(api.now).toBe(initial);
  hidden.mockReturnValue(false);
  await act(async () => {
    document.dispatchEvent(new Event('visibilitychange'));
  });
  expect(api.now).toBe(initial + 5200);
});

test('a rapid double click sends one payment request', async () => {
  await render();
  const response = deferred<TribesState>();
  postAction.mockReturnValue(response.promise);
  let first!: Promise<boolean>;
  await act(async () => {
    first = api.act('treasury_deposit', {amount: 100});
    expect(await api.act('treasury_deposit', {amount: 100})).toBe(false);
  });
  expect(postAction).toHaveBeenCalledTimes(1);
  expect(JSON.parse(localStorage.getItem('tribes:tournaments:pending:1:1')!)).toMatchObject({
    request_id: requestId,
    amount: 100,
  });
  // An action that is still on its way is pending, but there is nothing to warn the player about yet
  expect(api.pending?.request_id).toBe(requestId);
  expect(api.busy).toBe(true);
  expect(api.unconfirmed).toBe(false);
  await act(async () => {
    response.resolve(snapshot(900));
    await first;
  });
  expect(localStorage.getItem('tribes:tournaments:pending:1:1')).toBeNull();
  expect(api.unconfirmed).toBe(false);
});

test('successful actions and an emblem upload supply the full state until the next poll', async () => {
  await render();
  const deposit = async (balance: number) => {
    postAction.mockResolvedValueOnce(snapshot(balance));
    await act(async () => {
      expect(await api.act('treasury_deposit', {amount: 100})).toBe(true);
    });
  };
  await deposit(900);
  await deposit(800);
  await deposit(700);
  postEmblem.mockResolvedValueOnce({...snapshot(700), server_time: '2026-11-26T13:00:04Z'});
  await act(async () => {
    expect(await api.uploadEmblem(new File(['picture'], 'emblem.png'))).toBe(true);
  });
  expect(getState).toHaveBeenCalledTimes(1);
  expect(api.state?.viewer?.wallet_balance).toBe(700);
  expect(api.now).toBe(Date.parse('2026-11-26T13:00:04Z'));
  getState.mockResolvedValueOnce(snapshot(750));
  await act(async () => {
    jest.advanceTimersByTime(15000);
  });
  expect(getState).toHaveBeenCalledTimes(2);
  expect(api.state?.viewer?.wallet_balance).toBe(750);
});

test('refreshes requested during an action still read once after it completes', async () => {
  await render();
  const response = deferred<TribesState>();
  postAction.mockReturnValueOnce(response.promise);
  getState.mockResolvedValueOnce(snapshot(850));
  await act(async () => {
    const payment = api.act('treasury_deposit', {amount: 100});
    await api.refresh();
    await api.refresh();
    expect(getState).toHaveBeenCalledTimes(1);
    response.resolve(snapshot(900));
    await payment;
  });
  expect(getState).toHaveBeenCalledTimes(2);
  expect(api.state?.viewer?.wallet_balance).toBe(850);
});

test('an interrupted action still reads state immediately to reconcile its receipt', async () => {
  await render();
  postAction.mockRejectedValueOnce({isAxiosError: true});
  getState.mockResolvedValueOnce(snapshot(900));
  await act(async () => {
    await api.act('treasury_deposit', {amount: 100});
  });
  expect(getState).toHaveBeenCalledTimes(2);
  expect(api.state?.viewer?.wallet_balance).toBe(900);
  expect(api.unconfirmed).toBe(true);
});

test('a poll does not discard a slow first read or keep retrying while it loads', async () => {
  const response = deferred<TribesState>();
  getState.mockReturnValueOnce(response.promise);
  await render();
  await act(async () => {
    jest.advanceTimersByTime(16000);
    response.resolve(snapshot(900));
  });
  expect(getState).toHaveBeenCalledTimes(1);
  expect(api.state?.viewer?.wallet_balance).toBe(900);
  expect(api.loading).toBe(false);
  await act(async () => {
    jest.advanceTimersByTime(14000);
  });
  expect(getState).toHaveBeenCalledTimes(2);
});

test('an unanswered read cannot block polling indefinitely', async () => {
  const stalled = deferred<TribesState>();
  getState.mockReturnValueOnce(stalled.promise);
  await render();
  await act(async () => {
    jest.advanceTimersByTime(30000);
  });
  expect(getState).toHaveBeenCalledTimes(2);
  expect(api.state?.viewer?.wallet_balance).toBe(1000);
  await act(async () => {
    stalled.resolve(snapshot(500));
  });
  expect(api.state?.viewer?.wallet_balance).toBe(1000);
});

test('a read begun before a payment cannot overwrite its completed result', async () => {
  await render();
  const oldRead = deferred<TribesState>();
  getState.mockReturnValueOnce(oldRead.promise);
  let refresh!: Promise<void>;
  await act(async () => {
    refresh = api.refresh();
  });
  await act(async () => {
    await api.act('treasury_deposit', {amount: 100});
  });
  expect(api.state?.viewer?.wallet_balance).toBe(900);
  await act(async () => {
    oldRead.resolve(snapshot(1000));
    await refresh;
  });
  expect(api.state?.viewer?.wallet_balance).toBe(900);
  expect(getState).toHaveBeenCalledTimes(2);
});

test('out-of-order polls keep the newer response', async () => {
  await render();
  const older = deferred<TribesState>();
  const newer = deferred<TribesState>();
  getState.mockReturnValueOnce(older.promise).mockReturnValueOnce(newer.promise);
  let first!: Promise<void>;
  let second!: Promise<void>;
  await act(async () => {
    first = api.refresh();
    second = api.refresh();
  });
  await act(async () => {
    newer.resolve(snapshot(600));
    await second;
  });
  await act(async () => {
    older.resolve(snapshot(800));
    await first;
  });
  expect(api.state?.viewer?.wallet_balance).toBe(600);
});

test('reads again a second after an election closes instead of waiting for the next poll', async () => {
  const world = (closed: boolean, serverTime: string) =>
    ({
      ...snapshot(1000),
      server_time: serverTime,
      tribes: [
        {
          elections: [
            {closed, closes_at: '2026-11-26T13:00:05Z', id: 1, opens_at: '2026-11-26T12:00:00Z'},
            {closed: false, closes_at: '2026-11-27T13:00:00Z', id: 2, opens_at: '2026-11-27T12:00:00Z'},
          ],
        },
      ],
    }) as unknown as TribesState;
  getState
    .mockResolvedValueOnce(world(false, '2026-11-26T13:00:00Z'))
    .mockResolvedValue(world(true, '2026-11-26T13:00:06Z'));
  await render();
  await act(async () => {
    jest.advanceTimersByTime(5000);
  });
  expect(getState).toHaveBeenCalledTimes(1);
  await act(async () => {
    jest.advanceTimersByTime(1500);
  });
  expect(getState).toHaveBeenCalledTimes(2);
  expect(api.state?.tribes[0].elections?.[0].closed).toBe(true);
  await act(async () => {
    jest.advanceTimersByTime(7000);
  });
  expect(getState).toHaveBeenCalledTimes(2);
});

test('an interrupted payment survives remount and retries its exact receipt', async () => {
  await render();
  postAction.mockRejectedValueOnce({isAxiosError: true});
  await act(async () => {
    await api.act('treasury_deposit', {amount: 100});
  });
  const payload = postAction.mock.calls[0][0];
  expect(api.pending).toEqual(payload);
  expect(api.unconfirmed).toBe(true);
  await act(async () => root.unmount());
  root = createRoot(container);
  await render();
  expect(api.busy).toBe(true);
  expect(api.unconfirmed).toBe(true);
  // The warning stays up while the retry is on its way, and goes once the receipt is confirmed
  const retried = deferred<TribesState>();
  postAction.mockReturnValueOnce(retried.promise);
  let retry!: Promise<boolean>;
  await act(async () => {
    retry = api.retry();
  });
  expect(api.retrying).toBe(true);
  expect(api.unconfirmed).toBe(true);
  await act(async () => {
    retried.resolve(snapshot(900));
    await retry;
  });
  expect(postAction.mock.calls[1][0]).toEqual(payload);
  expect(api.pending).toBeNull();
  expect(api.unconfirmed).toBe(false);
});

test('an authentication failure preserves an uncertain receipt for authenticated replay', async () => {
  await render();
  postAction.mockRejectedValueOnce({isAxiosError: true, response: {status: 401, data: {}}});
  await act(async () => {
    await api.act('treasury_deposit', {amount: 100});
  });
  expect(api.pending?.request_id).toBe(requestId);
  expect(localStorage.getItem('tribes:tournaments:pending:1:1')).not.toBeNull();
});

test('a definitive action rejection releases its receipt', async () => {
  await render();
  postAction.mockRejectedValueOnce({isAxiosError: true, response: {status: 400, data: {detail: 'Insufficient TNB.'}}});
  await act(async () => {
    await api.act('treasury_deposit', {amount: 100});
  });
  expect(api.pending).toBeNull();
  expect(api.unconfirmed).toBe(false);
  expect(api.error).toBe('Insufficient TNB.');
  // Reading the game again would not change the answer
  expect(api.readFailed).toBe(false);
  expect(localStorage.getItem('tribes:tournaments:pending:1:1')).toBeNull();
});

test('a failed read is told apart from a refused action, and clears once the game is read again', async () => {
  await render();
  expect(api.readFailed).toBe(false);
  getState.mockRejectedValueOnce({isAxiosError: true});
  await act(async () => {
    await api.refresh();
  });
  expect(api.error).toBe('The connection was interrupted. Check your connection and try again.');
  expect(api.readFailed).toBe(true);
  await act(async () => {
    await api.refresh();
  });
  expect(api.error).toBe('');
  expect(api.readFailed).toBe(false);
});

test('account switching drops old responses and leaves no private state behind', async () => {
  await render();
  const oldPayment = deferred<TribesState>();
  postAction.mockReturnValueOnce(oldPayment.promise);
  let payment!: Promise<boolean>;
  await act(async () => {
    payment = api.act('treasury_deposit', {amount: 100});
  });
  getState.mockResolvedValue(snapshot(2000, 2));
  await render(2);
  expect(api.state?.viewer?.id).toBe(2);
  await act(async () => {
    oldPayment.resolve(snapshot(900));
    expect(await payment).toBe(false);
  });
  expect(api.state?.viewer?.id).toBe(2);
  expect(api.state?.viewer?.wallet_balance).toBe(2000);
  expect(api.pending).toBeNull();
});

test('a payment is not sent when the browser cannot persist a receipt', async () => {
  await render();
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
    throw new Error('storage unavailable');
  });
  await act(async () => {
    await api.act('treasury_deposit', {amount: 100});
  });
  expect(postAction).not.toHaveBeenCalled();
  expect(api.error).toContain('cannot save a transaction receipt');
});

test('an interrupted attack survives remount and retries the original weapons with the same receipt', async () => {
  await render();
  postAction.mockRejectedValueOnce({isAxiosError: true});
  await act(async () => {
    await api.act('launch_attack', {target_id: 30, unit_ids: [10, 11]});
  });
  const payload = postAction.mock.calls[0][0];
  expect(payload).toMatchObject({action: 'launch_attack', target_id: 30, unit_ids: [10, 11], request_id: requestId});
  await act(async () => root.unmount());
  root = createRoot(container);
  await render();
  expect(api.pending).toEqual(payload);
  expect(api.unconfirmed).toBe(true);
  await act(async () => {
    await api.retry();
  });
  expect(postAction).toHaveBeenLastCalledWith(payload);
  expect(api.pending).toBeNull();
  expect(localStorage.getItem('tribes:tournaments:pending:1:1')).toBeNull();
});

test.each([[], [0], [1.5], ['1'], [1, 1], [{}]])(
  'does not retry malformed attack weapon IDs: %j',
  async (...unitIds) => {
    localStorage.setItem(
      'tribes:tournaments:pending:1:1',
      JSON.stringify({
        action: 'launch_attack',
        target_id: 30,
        unit_ids: unitIds,
        request_id: requestId,
        tournament_id: 1,
      }),
    );
    await render();
    expect(api.pending).toBeNull();
    await act(async () => {
      await api.retry();
    });
    expect(postAction).not.toHaveBeenCalled();
  },
);

test('reads the result a second after an attack lands', async () => {
  const world = (status: string, serverTime: string) =>
    ({
      ...snapshot(1000),
      server_time: serverTime,
      attacks: [{id: 1, status, lands_at: '2026-11-26T13:00:05Z'}],
    }) as unknown as TribesState;
  getState
    .mockResolvedValueOnce(world('in_flight', '2026-11-26T13:00:00Z'))
    .mockResolvedValue(world('landed', '2026-11-26T13:00:06Z'));
  await render();
  await act(async () => {
    jest.advanceTimersByTime(5000);
  });
  expect(getState).toHaveBeenCalledTimes(1);
  await act(async () => {
    jest.advanceTimersByTime(1500);
  });
  expect(getState).toHaveBeenCalledTimes(2);
  expect(api.state?.attacks?.[0].status).toBe('landed');
});

test('an interrupted market order survives remount with every line of its receipt', async () => {
  await render();
  postAction.mockRejectedValueOnce({isAxiosError: true});
  const orders = [
    {listing_id: 40, quantity: 20},
    {listing_id: 41, plot_id: 3, quantity: 2},
  ];
  await act(async () => {
    await api.act('fill_listings', {account: 'personal', orders});
  });
  const payload = postAction.mock.calls[0][0];
  expect(payload).toMatchObject({account: 'personal', action: 'fill_listings', orders});
  await act(async () => root.unmount());
  root = createRoot(container);
  await render();
  expect(api.pending).toEqual(payload);
  expect(api.unconfirmed).toBe(true);
  await act(async () => {
    await api.retry();
  });
  expect(postAction).toHaveBeenLastCalledWith(payload);
  expect(api.pending).toBeNull();
});

test.each([[[{listing_id: 40, quantity: '20'}]], [[[40, 20]]], [[null]], [[{listing_id: 40, quantity: 1.5}]]])(
  'a saved order with anything but whole numbers in its lines is never submitted: %j',
  async (orders) => {
    localStorage.setItem(
      'tribes:tournaments:pending:1:1',
      JSON.stringify({account: 'personal', action: 'fill_listings', orders, request_id: requestId, tournament_id: 1}),
    );
    await render();
    expect(api.pending).toBeNull();
    await act(async () => {
      await api.retry();
    });
    expect(postAction).not.toHaveBeenCalled();
  },
);

test('only the list of an order may be more than plain text or a number in a saved action', async () => {
  localStorage.setItem(
    'tribes:tournaments:pending:1:1',
    JSON.stringify({
      action: 'fill_listings',
      extra: [{listing_id: 40, quantity: 20}],
      request_id: requestId,
      tournament_id: 1,
    }),
  );
  await render();
  expect(api.pending).toBeNull();
});

test.each([
  ['queue_builds', {item: 'barricade', plot_id: 4, source: 'tribe', tiles: [{tile_x: 1, tile_y: 2}]}],
  ['move_units', {moves: [{tile_x: 1, tile_y: 2, unit_id: 9}], plot_id: 4}],
  ['cancel_builds', {job_ids: [7, 8]}],
  ['demolish_buildings', {building_ids: [7, 8], plot_id: 4}],
])('an interrupted %s survives remount and names the same things again', async (name, data) => {
  const saved = {action: name, ...data, request_id: requestId, tournament_id: 1};
  localStorage.setItem('tribes:tournaments:pending:1:1', JSON.stringify(saved));
  await render();
  expect(api.pending).toEqual(saved);
});

test.each([
  ['queue_builds', {tiles: []}],
  ['queue_builds', {tiles: [{tile_x: 'a'}]}],
  ['queue_builds', {moves: [{tile_x: 1, tile_y: 2, unit_id: 9}]}],
  ['cancel_builds', {job_ids: [7, 7]}],
  ['demolish_buildings', {job_ids: [7]}],
])('does not retry a malformed %s: %j', async (name, data) => {
  localStorage.setItem(
    'tribes:tournaments:pending:1:1',
    JSON.stringify({action: name, ...data, request_id: requestId, tournament_id: 1}),
  );
  await render();
  expect(api.pending).toBeNull();
});

test('malformed saved data is never submitted as a payment', async () => {
  localStorage.setItem('tribes:tournaments:pending:1:1', '{"request_id":"invalid","amount":100}');
  await render();
  expect(api.pending).toBeNull();
  await act(async () => {
    await api.retry();
  });
  expect(postAction).not.toHaveBeenCalled();
});

test('an emblem upload shows the state it returns and never leaves a receipt behind', async () => {
  await render();
  const image = new File(['picture'], 'emblem.png', {type: 'image/png'});
  const response = deferred<TribesState>();
  postEmblem.mockReturnValue(response.promise);
  let upload!: Promise<boolean>;
  await act(async () => {
    upload = api.uploadEmblem(image);
  });
  expect(api.busy).toBe(true);
  expect(postEmblem).toHaveBeenCalledWith(1, image);
  // A second upload and a payment both wait for the first request
  await act(async () => {
    expect(await api.uploadEmblem(image)).toBe(false);
    expect(await api.act('treasury_deposit', {amount: 100})).toBe(false);
  });
  expect(postEmblem).toHaveBeenCalledTimes(1);
  expect(postAction).not.toHaveBeenCalled();
  await act(async () => {
    response.resolve(snapshot(750));
    expect(await upload).toBe(true);
  });
  expect(api.state?.viewer?.wallet_balance).toBe(750);
  expect(api.busy).toBe(false);
  expect(localStorage.getItem('tribes:tournaments:pending:1:1')).toBeNull();
});

test('a refused emblem reports the reason and leaves the game usable', async () => {
  await render();
  postEmblem.mockRejectedValue({
    isAxiosError: true,
    response: {
      data: {image: [{code: 'invalid', message: 'Image must be exactly 512x512 pixels. Got 64x64.'}]},
      status: 400,
    },
  });
  await act(async () => {
    expect(await api.uploadEmblem(new File(['picture'], 'emblem.png'))).toBe(false);
  });
  expect(api.error).toBe('Image must be exactly 512x512 pixels. Got 64x64.');
  expect(api.busy).toBe(false);
  expect(api.pending).toBeNull();
  await act(async () => {
    expect(await api.act('treasury_deposit', {amount: 100})).toBe(true);
  });
});

test('tournament switches hide the previous world before effects run and reject late polls', async () => {
  await render();
  const oldRead = deferred<TribesState>();
  getState.mockReturnValueOnce(oldRead.promise);
  let refresh!: Promise<void>;
  await act(async () => {
    refresh = api.refresh();
  });
  getState.mockResolvedValue(snapshot(2000, 1, 2));
  observedTournaments = [];
  await render(1, 2);
  expect(getState).toHaveBeenLastCalledWith(2, expect.any(AbortSignal));
  expect(observedTournaments.every((id) => id === undefined || id === 2)).toBe(true);
  await act(async () => {
    oldRead.resolve(snapshot(100));
    await refresh;
  });
  expect(api.state?.tournament.id).toBe(2);
  expect(api.state?.viewer?.wallet_balance).toBe(2000);
});

test('each tournament retains its own interrupted action and retries only the selected receipt', async () => {
  await render();
  postAction.mockRejectedValueOnce({isAxiosError: true});
  await act(async () => {
    await api.act('treasury_deposit', {amount: 100});
  });
  const first = postAction.mock.calls[0][0];
  getState.mockResolvedValue(snapshot(1000, 1, 2));
  await render(1, 2);
  expect(api.pending).toBeNull();
  postAction.mockRejectedValueOnce({isAxiosError: true});
  await act(async () => {
    await api.act('treasury_deposit', {amount: 20});
  });
  const second = postAction.mock.calls[1][0];
  expect(first.tournament_id).toBe(1);
  expect(second.tournament_id).toBe(2);
  expect(JSON.parse(localStorage.getItem('tribes:tournaments:pending:1:1')!)).toEqual(first);
  expect(JSON.parse(localStorage.getItem('tribes:tournaments:pending:1:2')!)).toEqual(second);
  getState.mockResolvedValue(snapshot(1000));
  await render();
  expect(api.pending).toEqual(first);
  await act(async () => {
    await api.retry();
  });
  expect(postAction).toHaveBeenLastCalledWith(first);
  expect(localStorage.getItem('tribes:tournaments:pending:1:1')).toBeNull();
  expect(JSON.parse(localStorage.getItem('tribes:tournaments:pending:1:2')!)).toEqual(second);
});

test('a completed action from a previous tournament cannot replace the selected world', async () => {
  await render();
  const response = deferred<TribesState>();
  postAction.mockReturnValueOnce(response.promise);
  let payment!: Promise<boolean>;
  await act(async () => {
    payment = api.act('treasury_deposit', {amount: 100});
  });
  getState.mockResolvedValue(snapshot(2000, 1, 2));
  await render(1, 2);
  await act(async () => {
    response.resolve(snapshot(900));
    expect(await payment).toBe(false);
  });
  expect(api.state?.tournament.id).toBe(2);
  expect(api.state?.viewer?.wallet_balance).toBe(2000);
  expect(api.pending).toBeNull();
});

test('retired receipts and receipts filed under the wrong tournament are never replayed', async () => {
  const legacy = {action: 'treasury_deposit', amount: 100, season_id: 1, request_id: requestId};
  localStorage.setItem('tribes:pending:1', JSON.stringify(legacy));
  localStorage.setItem('tribes:tournaments:pending:1:1', JSON.stringify(legacy));
  await render();
  expect(api.pending).toBeNull();
  await act(async () => {
    await api.retry();
  });
  expect(postAction).not.toHaveBeenCalled();
  localStorage.setItem(
    'tribes:tournaments:pending:1:2',
    JSON.stringify({action: 'queue_job', tournament_id: 1, request_id: requestId}),
  );
  getState.mockResolvedValue(snapshot(1000, 1, 2));
  await render(1, 2);
  expect(api.pending).toBeNull();
  await act(async () => {
    await api.retry();
  });
  expect(postAction).not.toHaveBeenCalled();
});

test('a late emblem upload cannot update a different tournament', async () => {
  await render();
  const response = deferred<TribesState>();
  postEmblem.mockReturnValueOnce(response.promise);
  let upload!: Promise<boolean>;
  await act(async () => {
    upload = api.uploadEmblem(new File(['picture'], 'emblem.png'));
  });
  getState.mockResolvedValue(snapshot(2000, 1, 2));
  await render(1, 2);
  await act(async () => {
    response.resolve(snapshot(900));
    expect(await upload).toBe(false);
  });
  expect(api.state?.tournament.id).toBe(2);
  expect(api.busy).toBe(false);
});

test('observed state is deduplicated across polling and a failed action retry is not a new attempt', async () => {
  await render();
  await act(async () => {
    await api.refresh();
    await api.refresh();
  });
  expect(
    (captureAnalyticsEvent as jest.Mock).mock.calls.filter(([name]) => name === 'game_context_loaded'),
  ).toHaveLength(1);
  expect(
    (captureAnalyticsEvent as jest.Mock).mock.calls.filter(([name]) => name === 'game_queue_state_changed'),
  ).toHaveLength(1);
  postAction.mockRejectedValueOnce(new Error('private network detail'));
  await act(async () => {
    await api.act('queue_job', {item: 'private-payload', amount: 123});
  });
  postAction.mockRejectedValueOnce({isAxiosError: true, response: {status: 409}});
  await act(async () => {
    await api.retry();
  });
  const {calls} = (captureAnalyticsEvent as jest.Mock).mock;
  expect(calls.filter(([name]) => name === 'game_action_requested')).toHaveLength(1);
  expect(calls.filter(([name]) => name === 'game_action_retried')).toHaveLength(1);
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_recovery_state_changed', {
    game: 'tribes',
    activity_type: 'observation',
    recovery_state: 'rejected',
  });
  expect(captureAnalyticsEvent).not.toHaveBeenCalledWith(
    'game_recovery_state_changed',
    expect.objectContaining({recovery_state: 'recovered'}),
  );
  expect(JSON.stringify(calls)).not.toContain('private');
});

test('a late emblem rejection is not attributed to another account', async () => {
  let rejectUpload!: (error: Error) => void;
  postEmblem.mockReturnValue(
    new Promise((resolve, reject) => {
      rejectUpload = reject;
    }),
  );
  await render();
  let upload!: Promise<boolean>;
  await act(async () => {
    upload = api.uploadEmblem(new File(['picture'], 'emblem.png'));
  });
  getState.mockResolvedValue(snapshot(1000, 2));
  await render(2);
  (captureAnalyticsEvent as jest.Mock).mockClear();
  await act(async () => {
    rejectUpload(new Error('Private upload error'));
    expect(await upload).toBe(false);
  });
  expect(api.error).toBe('');
  expect((captureAnalyticsEvent as jest.Mock).mock.calls.some(([event]) => event === 'game_action_failed')).toBe(false);
});

const chatSnapshot = (userId = 1, tournamentId = 1): TribesState => ({
  ...snapshot(1000, userId, tournamentId),
  viewer: {...snapshot(1000, userId, tournamentId).viewer!, tribe_id: 4, username: 'maya'},
  messages: [],
  diplomacy_unread: [{tribe_id: 5, unread_count: 2, latest_message_id: 20}],
});

const confirmedMessage = (receipt = requestId) => ({
  id: 21,
  request_id: receipt,
  from_tribe_id: 4,
  to_tribe_id: 4,
  user_id: 1,
  username: 'maya',
  text: 'Build together',
  created_at: '2026-11-26T13:00:00Z',
});

test('chat appears immediately while the send waits, then becomes one confirmed message', async () => {
  getState.mockResolvedValue(chatSnapshot());
  await render();
  const response = deferred<TribesState>();
  postAction.mockReturnValueOnce(response.promise);
  let sent!: Promise<boolean>;
  await act(async () => {
    sent = api.act('message', {text: 'Build together', to_tribe_id: 4});
  });
  expect(api.state?.messages).toEqual([
    expect.objectContaining({text: 'Build together', delivery_status: 'sending', user_id: 1, request_id: requestId}),
  ]);
  const delivered = {...chatSnapshot(), messages: [confirmedMessage()]};
  getState.mockResolvedValue(delivered);
  await act(async () => {
    response.resolve(delivered);
    expect(await sent).toBe(true);
  });
  expect(api.state?.messages).toEqual([confirmedMessage()]);
  expect(api.pending).toBeNull();
});

test('definitive chat rejection removes the optimistic bubble and releases the receipt', async () => {
  getState.mockResolvedValue(chatSnapshot());
  await render();
  postAction.mockRejectedValueOnce({isAxiosError: true, response: {status: 400, data: {detail: 'Wait a moment.'}}});
  await act(async () => {
    expect(await api.act('message', {text: 'Build together', to_tribe_id: 4})).toBe(false);
  });
  expect(api.state?.messages).toEqual([]);
  expect(api.error).toBe('Wait a moment.');
  expect(api.pending).toBeNull();
});

test('an uncertain message survives remount and retries its exact receipt without a second bubble', async () => {
  getState.mockResolvedValue(chatSnapshot());
  await render();
  postAction.mockRejectedValueOnce({isAxiosError: true});
  await act(async () => {
    await api.act('message', {text: 'Build together', to_tribe_id: 4});
  });
  const payload = postAction.mock.calls[0][0];
  expect(api.state?.messages).toHaveLength(1);
  expect(api.state?.messages[0].delivery_status).toBe('unconfirmed');
  await act(async () => root.unmount());
  root = createRoot(container);
  await render();
  expect(api.state?.messages).toHaveLength(1);
  expect(api.state?.messages[0].delivery_status).toBe('unconfirmed');
  const response = deferred<TribesState>();
  postAction.mockReturnValueOnce(response.promise);
  let retry!: Promise<boolean>;
  await act(async () => {
    retry = api.retry();
  });
  expect(postAction).toHaveBeenLastCalledWith(payload);
  expect(api.state?.messages).toHaveLength(1);
  expect(api.state?.messages[0].delivery_status).toBe('sending');
  const delivered = {...chatSnapshot(), messages: [confirmedMessage()]};
  getState.mockResolvedValue(delivered);
  await act(async () => {
    response.resolve(delivered);
    await retry;
  });
  expect(api.state?.messages).toEqual([confirmedMessage()]);
});

test('a poll confirms a lost send response by receipt, never by identical message text', async () => {
  getState.mockResolvedValue(chatSnapshot());
  await render();
  postAction.mockRejectedValueOnce({isAxiosError: true});
  getState.mockResolvedValue({...chatSnapshot(), messages: [confirmedMessage('an-earlier-receipt')]});
  await act(async () => {
    await api.act('message', {text: 'Build together', to_tribe_id: 4});
  });
  expect(api.state?.messages).toHaveLength(2);
  expect(api.unconfirmed).toBe(true);
  const delivered = {...chatSnapshot(), messages: [confirmedMessage()]};
  getState.mockResolvedValue(delivered);
  await act(async () => {
    await api.refresh();
  });
  expect(api.state?.messages).toEqual([confirmedMessage()]);
  expect(api.pending).toBeNull();
  expect(api.unconfirmed).toBe(false);
  expect(api.error).toBe('');
  expect(localStorage.getItem('tribes:tournaments:pending:1:1')).toBeNull();
});

test.each([
  [2, 1],
  [1, 2],
])('optimistic chat never appears in account %s tournament %s', async (userId, tournamentId) => {
  getState.mockResolvedValue(chatSnapshot());
  await render();
  const response = deferred<TribesState>();
  postAction.mockReturnValueOnce(response.promise);
  let sent!: Promise<boolean>;
  await act(async () => {
    sent = api.act('message', {text: 'Private message', to_tribe_id: 4});
  });
  getState.mockResolvedValue(chatSnapshot(userId, tournamentId));
  await render(userId, tournamentId);
  expect(api.state?.messages).toEqual([]);
  await act(async () => {
    response.resolve({...chatSnapshot(), messages: [confirmedMessage()]});
    expect(await sent).toBe(false);
  });
  expect(api.state?.messages).toEqual([]);
});

test('read acknowledgments clear the count without locking game actions or resurrecting it on a stale snapshot', async () => {
  getState.mockResolvedValue(chatSnapshot());
  await render();
  const response = deferred<Awaited<ReturnType<typeof markTribesMessagesRead>>>();
  markRead.mockReturnValueOnce(response.promise);
  let read!: Promise<void>;
  await act(async () => {
    read = api.markMessagesRead(5, 20);
  });
  expect(markRead).toHaveBeenCalledWith(1, 5, 20);
  expect(api.busy).toBe(false);
  await act(async () => {
    response.resolve({diplomacy_unread: [{tribe_id: 5, unread_count: 0, latest_message_id: 20}]});
    await read;
  });
  expect(api.state?.diplomacy_unread?.[0].unread_count).toBe(0);
  await act(async () => {
    await api.refresh();
  });
  expect(api.state?.diplomacy_unread?.[0].unread_count).toBe(0);
  getState.mockResolvedValue({
    ...chatSnapshot(),
    diplomacy_unread: [{tribe_id: 5, unread_count: 1, latest_message_id: 22}],
  });
  await act(async () => {
    await api.refresh();
  });
  expect(api.state?.diplomacy_unread?.[0].unread_count).toBe(1);
});

test('reading the country chat clears its count, which a stale snapshot does not bring back', async () => {
  const unread = {first_unread_id: 18, latest_message_id: 20, unread_count: 3};
  getState.mockResolvedValue({...chatSnapshot(), chat_unread: unread});
  await render();
  markRead.mockResolvedValueOnce({
    chat_unread: {first_unread_id: null, latest_message_id: 20, unread_count: 0},
    diplomacy_unread: [{tribe_id: 5, unread_count: 2, latest_message_id: 20}],
  });
  await act(async () => {
    await api.markMessagesRead(4, 20);
  });
  expect(markRead).toHaveBeenCalledWith(1, 4, 20);
  expect(api.state?.chat_unread?.unread_count).toBe(0);
  // The letters were not read
  expect(api.state?.diplomacy_unread?.[0].unread_count).toBe(2);

  await act(async () => {
    await api.refresh();
  });
  expect(api.state?.chat_unread).toEqual({first_unread_id: null, latest_message_id: 20, unread_count: 0});

  getState.mockResolvedValue({
    ...chatSnapshot(),
    chat_unread: {first_unread_id: 21, latest_message_id: 21, unread_count: 1},
  });
  await act(async () => {
    await api.refresh();
  });
  expect(api.state?.chat_unread?.unread_count).toBe(1);
});

test('a late read acknowledgment keeps newer incoming messages and ignores a different tournament', async () => {
  getState.mockResolvedValue(chatSnapshot());
  await render();
  const response = deferred<Awaited<ReturnType<typeof markTribesMessagesRead>>>();
  markRead.mockReturnValueOnce(response.promise);
  let read!: Promise<void>;
  await act(async () => {
    read = api.markMessagesRead(5, 20);
  });
  getState.mockResolvedValue({
    ...chatSnapshot(),
    diplomacy_unread: [{tribe_id: 5, unread_count: 1, latest_message_id: 22}],
  });
  await act(async () => {
    await api.refresh();
    response.resolve({diplomacy_unread: [{tribe_id: 5, unread_count: 0, latest_message_id: 20}]});
    await read;
  });
  expect(api.state?.diplomacy_unread?.[0]).toEqual({tribe_id: 5, unread_count: 1, latest_message_id: 22});
  const oldRead = deferred<Awaited<ReturnType<typeof markTribesMessagesRead>>>();
  markRead.mockReturnValueOnce(oldRead.promise);
  await act(async () => {
    read = api.markMessagesRead(5, 22);
  });
  getState.mockResolvedValue(chatSnapshot(1, 2));
  await render(1, 2);
  await act(async () => {
    oldRead.resolve({diplomacy_unread: [{tribe_id: 5, unread_count: 0, latest_message_id: 22}]});
    await read;
  });
  expect(api.state?.diplomacy_unread?.[0].unread_count).toBe(2);
});

test('a picture travels on its own request, and the message on its way is drawn with it', async () => {
  getState.mockResolvedValue(chatSnapshot());
  await render();
  const stored = {height: 600, id: 31, image: '/media/31.jpg', width: 800};
  const upload = deferred<typeof stored>();
  postPicture.mockReturnValueOnce(upload.promise);
  const picture = new File(['x'], 'camp.jpg', {type: 'image/jpeg'});
  const {signal} = new AbortController();
  let uploading!: Promise<typeof stored>;
  await act(async () => {
    uploading = api.uploadMessageImage(picture, signal);
  });
  expect(postPicture).toHaveBeenCalledWith(1, picture, signal);
  // An upload changes nothing in the game, so it does not hold up an action
  expect(api.busy).toBe(false);
  await act(async () => {
    upload.resolve(stored);
    expect(await uploading).toEqual(stored);
  });
  postAction.mockReturnValueOnce(deferred<TribesState>().promise);
  await act(async () => {
    api.act('message', {image_ids: [31, 32], text: '', to_tribe_id: 4});
  });
  expect(postAction.mock.calls[0][0]).toMatchObject({action: 'message', image_ids: [31, 32], text: ''});
  // The second picture was uploaded on an earlier visit: its place is kept until the message arrives
  expect(api.state?.messages).toEqual([
    expect.objectContaining({
      delivery_status: 'sending',
      images: [stored, {height: 0, id: 32, image: '', width: 0}],
      text: '',
    }),
  ]);
});

test('a refused picture says why, and a cancelled upload stays a cancellation', async () => {
  getState.mockResolvedValue(chatSnapshot());
  await render();
  const picture = new File(['x'], 'camp.gif', {type: 'image/gif'});
  postPicture.mockRejectedValueOnce({
    isAxiosError: true,
    response: {data: {image: [{code: 'invalid', message: 'Choose a JPEG, PNG, or WebP image.'}]}, status: 400},
  });
  await expect(api.uploadMessageImage(picture)).rejects.toThrow('Choose a JPEG, PNG, or WebP image.');
  const cancellation = {code: 'ERR_CANCELED'};
  postPicture.mockRejectedValueOnce(cancellation);
  await expect(api.uploadMessageImage(picture)).rejects.toBe(cancellation);
  expect(api.error).toBe('');
});

test('an interrupted message keeps the list of its pictures for the retry', async () => {
  const saved = {
    action: 'message',
    image_ids: [31, 32],
    request_id: requestId,
    text: '',
    to_tribe_id: 4,
    tournament_id: 1,
  };
  localStorage.setItem('tribes:tournaments:pending:1:1', JSON.stringify(saved));
  getState.mockResolvedValue(chatSnapshot());
  await render();
  expect(api.pending).toEqual(saved);
  await act(async () => {
    await api.retry();
  });
  expect(postAction).toHaveBeenLastCalledWith(saved);
});

test.each([[['31']], [[]], [[0]], [[1.5]], [[[31]]]])(
  'a saved list of pictures with anything but their ids is never submitted: %j',
  async (imageIds) => {
    localStorage.setItem(
      'tribes:tournaments:pending:1:1',
      JSON.stringify({action: 'message', image_ids: imageIds, request_id: requestId, text: '', tournament_id: 1}),
    );
    await render();
    expect(api.pending).toBeNull();
    await act(async () => {
      await api.retry();
    });
    expect(postAction).not.toHaveBeenCalled();
  },
);
