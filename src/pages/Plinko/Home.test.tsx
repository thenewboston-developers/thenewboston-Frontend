import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';
import {MemoryRouter, Route, Routes, useLocation} from 'react-router-dom';

import {
  createCasinoCommitment,
  getActiveCasinoBet,
  getCasino,
  getCasinoBet,
  getCasinoBets,
  placeCasinoBet,
} from 'api/casino';
import Casino from 'pages/Casino';
import {CasinoBet, CasinoSummary} from 'types/casino';
import {readPendingCasinoBet, savePendingCasinoBet} from 'utils/casino';
import {PLINKO_RULES} from 'utils/plinkoRules';

import Plinko from './index';
import {BEAM_DURATION, EXIT_WEIGHTS, MAX_BEAMS, MULTIPLIERS} from './utils';

const mockPlayLaunch = jest.fn();
const mockPlayLanding = jest.fn();
const mockPlayTurn = jest.fn();
const mockUnlockSound = jest.fn();
jest.mock('./usePlinkoSounds', () => {
  const {useState} = jest.requireActual('react');
  return {
    __esModule: true,
    default: function useMockPlinkoSounds() {
      const [soundEnabled, setSoundEnabled] = useState(false);
      return {
        playLaunch: mockPlayLaunch,
        playLanding: mockPlayLanding,
        playTurn: mockPlayTurn,
        soundEnabled,
        toggleSound: () => setSoundEnabled((value: boolean) => !value),
        unlockSound: mockUnlockSound,
      };
    },
  };
});

jest.mock('api/casino', () => ({
  createCasinoCommitment: jest.fn(),
  getActiveCasinoBet: jest.fn(),
  getCasino: jest.fn(),
  getCasinoBet: jest.fn(),
  getCasinoBets: jest.fn(),
  moveCasinoFunds: jest.fn(),
  placeCasinoBet: jest.fn(),
}));
jest.mock('components/AuthButtons', () => () => <div>Sign In / Create Account</div>);
jest.mock('dispatchers/wallets', () => ({getAllUserWallets: () => ({type: 'refresh-wallets'})}));
let mockAuthenticated = true;
let mockUserId = 7;
const mockDispatch = jest.fn(() => Promise.resolve());
jest.mock('hooks', () => ({useIsAuthenticated: () => mockAuthenticated}));
jest.mock('react-redux', () => ({
  useDispatch: () => mockDispatch,
  useSelector: (selector: (state: unknown) => unknown) =>
    selector({
      self: {id: mockUserId},
      wallets: {wallets: {1: {id: 1, balance: 200, currency: {ticker: 'TNB'}, owner: mockUserId}}},
    }),
}));

(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;
let container: HTMLDivElement;
let root: Root;
const fund = {
  available: 100000,
  balance: 100000,
  currency: 'TNB' as const,
  enabled: true,
  reserved: 0,
  risk_limit_bps: 100,
};
const summary: CasinoSummary = {
  can_manage: false,
  fund,
  games: [
    {
      available: true,
      enabled: true,
      house_edge: 0.04833984375,
      id: 'plinko',
      max_bet: 20,
      max_multiplier: 50,
      min_bet: 1,
      name: 'Lumen Switchback',
      rows: 12,
      rules_version: 1,
      payout_table: MULTIPLIERS.map((multiplier, slot) => ({
        slot,
        multiplier,
        probability: EXIT_WEIGHTS[slot] / 4096,
      })),
    },
  ],
};
const commitment = {
  algorithm: 'hmac-sha256-v1',
  expires_at: '2026-11-25T12:00:00Z',
  id: 'commitment-id',
  server_seed_hash: 'observed',
};
const settled: CasinoBet = {
  amount: 1,
  created_at: '2026-11-25T12:00:00Z',
  fund,
  game: 'plinko',
  id: 1,
  payout: 3,
  profit: 2,
  request_id: 'request-id',
  result: {draw: 1041, multiplier: 3, path: [0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 0, 1], slot: 3},
  rules_version: 1,
  settled_at: '2026-11-25T12:00:00Z',
  status: 'settled',
  total_stake: 1,
  wallet_balance: 202,
  fairness: {
    algorithm: 'hmac-sha256-v1',
    client_seed: 'client',
    commitment_id: 'commitment-id',
    server_seed: 'seed',
    server_seed_hash: 'observed',
  },
};

const button = (label: string) =>
  Array.from(container.querySelectorAll('button')).find((element) => element.textContent?.includes(label))!;
const Location = () => {
  const {hash, pathname, search} = useLocation();
  return (
    <output>
      {pathname}
      {search}
      {hash}
    </output>
  );
};
const render = async (path = '/lumen-switchback/home') => {
  await act(async () =>
    root.render(
      <MemoryRouter future={{v7_relativeSplatPath: true, v7_startTransition: true}} initialEntries={[path]}>
        <Location />
        <Routes>
          <Route element={<Plinko />} path="/lumen-switchback/*" />
          <Route element={<Casino />} path="/casino/*" />
        </Routes>
      </MemoryRouter>,
    ),
  );
};
const changeAmount = (value: string) => {
  const input = container.querySelector('#lumen-bet-amount')!;
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
  input.dispatchEvent(new Event('input', {bubbles: true}));
};

beforeEach(() => {
  mockAuthenticated = true;
  mockUserId = 7;
  jest.clearAllMocks();
  localStorage.clear();
  mockDispatch.mockResolvedValue(undefined);
  Object.defineProperty(window, 'matchMedia', {configurable: true, value: undefined});
  Object.defineProperty(globalThis, 'crypto', {
    configurable: true,
    value: {randomUUID: jest.fn().mockReturnValue('request-id')},
  });
  container = document.createElement('div');
  document.body.appendChild(container);
  root = createRoot(container);
  (getCasino as jest.Mock).mockResolvedValue(summary);
  (getCasinoBets as jest.Mock).mockResolvedValue([]);
  (createCasinoCommitment as jest.Mock).mockResolvedValue(commitment);
  (placeCasinoBet as jest.Mock).mockResolvedValue(settled);
  (getCasinoBet as jest.Mock).mockRejectedValue({response: {status: 404}});
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.restoreAllMocks();
});

it('shows the board, full rules and funded wager limits', async () => {
  await render();
  expect(container.querySelector('h1')).toHaveTextContent('Lumen Switchback');
  expect(container).toHaveTextContent('Minimum 1 · Maximum 20 TNB');
  expect(container).toHaveTextContent('95.166015625%');
  expect(container.querySelector('[aria-label="Lumen Switchback board"]')).not.toBeNull();
  expect(button('Launch beam')).toBeEnabled();
  act(() => changeAmount('21'));
  expect(button('Launch beam')).toBeDisabled();
  act(() => changeAmount('1.5'));
  expect(button('Launch beam')).toBeDisabled();
  expect(placeCasinoBet).not.toHaveBeenCalled();
});

it('loads the 16-turn board and only permits multiples of five, including quick bets', async () => {
  const rules = PLINKO_RULES[2];
  (getCasino as jest.Mock).mockResolvedValue({
    ...summary,
    games: [
      {
        ...summary.games[0],
        bet_increment: 5,
        min_bet: 5,
        max_bet: 25,
        max_multiplier: 1000,
        rows: 16,
        rules_version: 2,
        payout_table: rules.multipliers.map((multiplier, slot) => ({
          slot,
          multiplier,
          probability: rules.weights[slot] / rules.bound,
        })),
      },
    ],
  });
  await render();
  expect(container).toHaveTextContent('16 turns · 17 exits');
  expect(container).toHaveTextContent('1,000×');
  expect(container.querySelector('#lumen-bet-amount')).toHaveValue(5);
  expect(button('Launch beam')).toBeEnabled();
  act(() => changeAmount('6'));
  expect(button('Launch beam')).toBeDisabled();
  act(() => changeAmount('15'));
  act(() => (container.querySelector('[aria-label="Halve bet"]') as HTMLButtonElement).click());
  expect(container.querySelector('#lumen-bet-amount')).toHaveValue(5);
  act(() => button('Max').click());
  expect(container.querySelector('#lumen-bet-amount')).toHaveValue(25);
  expect(button('Launch beam')).toBeEnabled();
});

it('places one server-authoritative wager and reveals its recorded exit and receipt', async () => {
  await render();
  await act(async () => button('Launch beam').click());
  expect(placeCasinoBet).toHaveBeenCalledTimes(1);
  expect(placeCasinoBet).toHaveBeenCalledWith(expect.objectContaining({amount: 1, game: 'plinko', rules_version: 1}));
  expect((placeCasinoBet as jest.Mock).mock.calls[0][0].selection).toBeUndefined();
  expect(container.querySelector('[aria-label="Lumen Switchback result"]')).toHaveTextContent(
    'Exit 4 · 3× · Net +2 TNB',
  );
  expect(container.querySelector('[aria-label="Lumen Switchback board"] [data-selected="true"]')).toHaveTextContent(
    '3×',
  );
  await act(async () => button('View').click());
  expect(button('Verify receipt')).toBeEnabled();
  expect(readPendingCasinoBet(7)).toBeNull();
});

it('prevents overlapping launches while the first request is unresolved', async () => {
  let resolve!: (value: CasinoBet) => void;
  (placeCasinoBet as jest.Mock).mockReturnValue(
    new Promise<CasinoBet>((done) => {
      resolve = done;
    }),
  );
  await render();
  await act(async () => {
    button('Launch beam').click();
    button('Launch beam')?.click();
  });
  expect(placeCasinoBet).toHaveBeenCalledTimes(1);
  expect(button('Checking your bet')).toBeDisabled();
  expect(button('Free puzzle')).toBeDisabled();
  await act(async () => resolve(settled));
  expect(button('Launch beam')).toBeEnabled();
});

it('retries an uncertain wager with its exact persisted identity after reload', async () => {
  (placeCasinoBet as jest.Mock).mockRejectedValueOnce(new Error('Network interrupted')).mockResolvedValueOnce(settled);
  await render();
  await act(async () => button('Launch beam').click());
  const payload = (placeCasinoBet as jest.Mock).mock.calls[0][0];
  expect(readPendingCasinoBet(7)?.payload).toEqual(payload);
  act(() => root.unmount());
  root = createRoot(container);
  await render();
  await act(async () => button('Retry same bet').click());
  expect(placeCasinoBet).toHaveBeenNthCalledWith(2, payload);
  expect(createCasinoCommitment).toHaveBeenCalledTimes(1);
  expect(readPendingCasinoBet(7)).toBeNull();
});

it('links back to an active Blackjack hand without trapping an unaccepted Lumen Switchback wager', async () => {
  (placeCasinoBet as jest.Mock).mockRejectedValueOnce({
    response: {status: 409, data: {code: 'game_in_progress', detail: 'Finish the existing casino game first.'}},
  });
  (getActiveCasinoBet as jest.Mock).mockResolvedValueOnce({game: 'blackjack', status: 'open'});
  await render();
  await act(async () => button('Launch beam').click());
  expect(readPendingCasinoBet(7)).toBeNull();
  expect(container.querySelector('a[href="/blackjack/home"]')).toHaveTextContent('Resume your Blackjack hand');
  expect(button('Retry same bet')).toBeUndefined();
});

it('links back to an unconfirmed Video Poker deal saved on this device', async () => {
  savePendingCasinoBet(7, {
    payload: {
      amount: 1,
      client_seed: 'client',
      commitment_id: 'commitment-id',
      game: 'video_poker',
      request_id: 'video-poker-request',
      rules_version: 1,
    },
    serverSeedHash: 'observed',
  });
  await render();
  expect(container.querySelector('a[href="/video-poker/home"]')).toHaveTextContent('Resume your Video Poker hand');
  expect(container).toHaveTextContent('1 TNB Video Poker bet is awaiting confirmation');
  expect(button('Free puzzle')).toBeDisabled();
});

it('recovers a pending different-game bet without animating a false Lumen Switchback outcome', async () => {
  const payload = {
    amount: 1,
    client_seed: 'client',
    commitment_id: 'commitment-id',
    game: 'slots' as const,
    request_id: 'request-id',
    rules_version: 2,
  };
  savePendingCasinoBet(7, {payload, serverSeedHash: 'observed'});
  (placeCasinoBet as jest.Mock).mockResolvedValue({
    ...settled,
    game: 'slots',
    result: {draw: 8000, multiplier: 2, symbols: ['lemon', 'lemon', 'lemon']},
    payout: 2,
    profit: 1,
  });
  await render();
  await act(async () => button('Retry same bet').click());
  expect(placeCasinoBet).toHaveBeenCalledWith(payload);
  expect(createCasinoCommitment).not.toHaveBeenCalled();
  expect(container.querySelector('[aria-label="Lumen Switchback result"]')).toHaveTextContent(
    'Your Slots bet was confirmed',
  );
  expect(button('Share result')).toBeUndefined();
  expect(container.querySelector('[aria-label="Lumen Switchback board"] [data-selected="true"]')).toBeNull();
});

it('recovers a settled loss without placing another wager', async () => {
  savePendingCasinoBet(7, {
    payload: {
      amount: 1,
      client_seed: 'client',
      commitment_id: 'commitment-id',
      game: 'plinko',
      request_id: 'request-id',
      rules_version: 1,
    },
    serverSeedHash: 'observed',
  });
  (getCasinoBet as jest.Mock).mockResolvedValue({
    ...settled,
    payout: 0,
    profit: -1,
    result: {draw: 366, path: [0, 0, 0, 1, 0, 1, 1, 0, 1, 1, 1, 0], slot: 6, multiplier: 0},
  });
  await render();
  expect(container.querySelector('[aria-label="Lumen Switchback result"]')).toHaveTextContent('0 TNB returned');
  expect(container.querySelector('[aria-label="Lumen Switchback result"]')).toHaveTextContent(
    'Exit 7 · 0× · Net -1 TNB',
  );
  expect(placeCasinoBet).not.toHaveBeenCalled();
  expect(mockPlayLaunch).not.toHaveBeenCalled();
  expect(mockPlayLanding).not.toHaveBeenCalled();
  expect(mockPlayTurn).not.toHaveBeenCalled();
});

it('requires authentication and keeps admin controls hidden', async () => {
  mockAuthenticated = false;
  await render();
  expect(container).toHaveTextContent('Sign In / Create Account');
  expect(container.querySelector('#lumen-bet-amount')).toBeNull();
  expect(container).not.toHaveTextContent('Manage casino funds');
});

it.each([{enabled: false}, {max_bet: 0}, {rules_version: 2}, {rows: 16}, {payout_table: []}])(
  'disables wagering for closed, unfunded or unsupported rules: %j',
  async (changes) => {
    (getCasino as jest.Mock).mockResolvedValue({...summary, games: [{...summary.games[0], ...changes}]});
    await render();
    expect(button('Launch beam')).toBeDisabled();
  },
);

it.each(['/lumen-switchback?source=bookmark#receipt', '/casino/plinko?source=bookmark#receipt'])(
  'preserves context on the canonical redirect from %s',
  async (path) => {
    await render(path);
    expect(container.querySelector('output')).toHaveTextContent('/lumen-switchback/home?source=bookmark#receipt');
    expect(placeCasinoBet).not.toHaveBeenCalled();
  },
);

it('clears a definite rejection and refreshes the fund limits', async () => {
  (placeCasinoBet as jest.Mock).mockRejectedValueOnce({
    response: {status: 400, data: {code: 'bet_limit', detail: 'The wager exceeds the current limit.'}},
  });
  await render();
  await act(async () => button('Launch beam').click());
  expect(readPendingCasinoBet(7)).toBeNull();
  expect(container).toHaveTextContent('The wager exceeds the current limit.');
  expect(getCasino).toHaveBeenCalledTimes(2);
});

const enableAnimation = () => {
  const frames = new Map<number, FrameRequestCallback>();
  let frameId = 0;
  Object.defineProperty(window, 'matchMedia', {
    configurable: true,
    value: () => ({matches: false, addEventListener: jest.fn(), removeEventListener: jest.fn()}),
  });
  jest.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frameId += 1;
    frames.set(frameId, callback);
    return frameId;
  });
  jest.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
    frames.delete(id);
  });
  return (time: number) => {
    const current = [...frames.values()];
    frames.clear();
    act(() => current.forEach((callback) => callback(time)));
  };
};

it('accepts a second wager while the first beam is moving and reveals each receipt on its own landing', async () => {
  const advance = enableAnimation();
  (crypto.randomUUID as jest.Mock)
    .mockReturnValueOnce('first-client')
    .mockReturnValueOnce('request-id')
    .mockReturnValueOnce('second-client')
    .mockReturnValueOnce('second');
  const second = {
    ...settled,
    request_id: 'second',
    payout: 50,
    profit: 49,
    result: {draw: 4095, multiplier: 50, path: Array(12).fill(1), slot: 12},
  };
  (placeCasinoBet as jest.Mock).mockResolvedValueOnce(settled).mockResolvedValueOnce(second);
  await render();
  await act(async () => button('Launch beam').click());
  advance(0);
  advance(400);
  expect(button('Launch beam')).toBeEnabled();
  const firstBeam = container.querySelector('[data-beam-id="request-id"] circle')!;
  const firstHeight = firstBeam.getAttribute('cy');
  await act(async () => button('Launch beam').click());
  expect(firstBeam).toHaveAttribute('cy', firstHeight);
  expect(container.querySelectorAll('[data-beam-id]')).toHaveLength(2);
  expect(container).toHaveTextContent('2 beams in play');
  expect(button('Free puzzle')).toBeDisabled();
  expect(container.querySelector('[aria-labelledby="lumen-history-heading"] tbody')).toBeNull();
  advance(500);
  advance(BEAM_DURATION);
  expect(container.querySelectorAll('[data-beam-id]')).toHaveLength(1);
  expect(container.querySelector('[aria-label="Lumen Switchback result"]')).toHaveTextContent('3 TNB returned');
  expect(button('Share result')).toBeUndefined();
  expect(container.querySelectorAll('[aria-labelledby="lumen-history-heading"] tbody tr')).toHaveLength(1);
  advance(BEAM_DURATION + 500);
  expect(container.querySelectorAll('[data-beam-id]')).toHaveLength(0);
  expect(container.querySelector('[aria-label="Lumen Switchback result"]')).toHaveTextContent('50 TNB returned');
  expect(button('Share result')).toBeEnabled();
  expect(container.querySelectorAll('[aria-labelledby="lumen-history-heading"] tbody tr')).toHaveLength(2);
  expect(mockPlayLaunch).toHaveBeenCalledTimes(2);
  expect(mockPlayLanding).toHaveBeenNthCalledWith(1, 3);
  expect(mockPlayLanding).toHaveBeenNthCalledWith(2, 50);
});

it('caps simultaneous beams at eight and allows another only after a landing', async () => {
  const advance = enableAnimation();
  let sequence = 0;
  (crypto.randomUUID as jest.Mock).mockImplementation(() => {
    sequence += 1;
    return `beam-${sequence}`;
  });
  (placeCasinoBet as jest.Mock).mockImplementation(async (payload) => ({...settled, request_id: payload.request_id}));
  await render();
  for (let index = 0; index < MAX_BEAMS; index += 1) {
    // Each wager awaits server confirmation before the next manual click.
    // eslint-disable-next-line no-await-in-loop
    await act(async () => button('Launch beam').click());
    advance(index * 100);
  }
  expect(container.querySelectorAll('[data-beam-id]')).toHaveLength(8);
  expect(button('Launch beam')).toBeDisabled();
  await act(async () => button('Launch beam').click());
  expect(placeCasinoBet).toHaveBeenCalledTimes(8);
  advance(BEAM_DURATION);
  expect(container.querySelectorAll('[data-beam-id]')).toHaveLength(7);
  expect(button('Launch beam')).toBeEnabled();
  await act(async () => button('Launch beam').click());
  expect(placeCasinoBet).toHaveBeenCalledTimes(9);
  expect(container.querySelectorAll('[data-beam-id]')).toHaveLength(8);
});

it('pauses new wagers after an uncertain response while earlier beams keep moving', async () => {
  const advance = enableAnimation();
  (crypto.randomUUID as jest.Mock)
    .mockReturnValueOnce('first-client')
    .mockReturnValueOnce('request-id')
    .mockReturnValueOnce('second-client')
    .mockReturnValueOnce('second');
  (placeCasinoBet as jest.Mock).mockResolvedValueOnce(settled).mockRejectedValueOnce(new Error('Network'));
  await render();
  await act(async () => button('Launch beam').click());
  advance(0);
  await act(async () => button('Launch beam').click());
  expect(button('Launch beam')).toBeUndefined();
  expect(button('Retry same bet')).toBeEnabled();
  expect(container.querySelectorAll('[data-beam-id]')).toHaveLength(1);
  advance(BEAM_DURATION);
  expect(container.querySelectorAll('[data-beam-id]')).toHaveLength(0);
  expect(button('Retry same bet')).toBeEnabled();
  expect(readPendingCasinoBet(7)).not.toBeNull();
});

it('does not replay a duplicate receipt and keeps mute toggles independent of running beams', async () => {
  const advance = enableAnimation();
  await render();
  expect(button('Sound off')).toHaveAttribute('aria-pressed', 'false');
  await act(async () => button('Sound off').click());
  expect(button('Sound on')).toHaveAttribute('aria-pressed', 'true');
  await act(async () => button('Launch beam').click());
  advance(0);
  advance(400);
  const firstBeam = container.querySelector('[data-beam-id] circle')!;
  const firstHeight = firstBeam.getAttribute('cy');
  await act(async () => button('Sound on').click());
  expect(firstBeam).toHaveAttribute('cy', firstHeight);
  await act(async () => button('Launch beam').click());
  expect(container.querySelectorAll('[data-beam-id]')).toHaveLength(1);
  expect(mockPlayLaunch).toHaveBeenCalledTimes(1);
  advance(BEAM_DURATION);
  expect(mockPlayLanding).toHaveBeenCalledTimes(1);
});

it('lets guests trace a puzzle and reveal the correct exit without wagering', async () => {
  mockAuthenticated = false;
  await render();
  act(() => button('Free puzzle').click());
  expect(container.querySelector('form')).toBeNull();
  expect(container.querySelectorAll('[aria-label="Beam turns"] li')).toHaveLength(8);
  expect(container.querySelectorAll('[aria-label^="Choose exit"]')).toHaveLength(9);
  const correct = container.querySelectorAll('[aria-label="Clockwise"]').length + 1;
  const choice = (exit: number) => container.querySelector<HTMLButtonElement>(`[aria-label="Choose exit ${exit}"]`)!;
  act(() => choice(correct).click());
  expect(container).toHaveTextContent(`Correct! The beam reaches exit ${correct}.`);
  expect(container.querySelector('[data-selected="true"] title')).toHaveTextContent(`Exit ${correct}`);
  expect(choice(correct)).toBeDisabled();
  expect(button('Share result')).toBeEnabled();
  act(() => button('Next puzzle').click());
  expect(button('Share result')).toBeUndefined();
  expect(container.querySelector('[data-selected="true"]')).toBeNull();
  expect(choice(correct)).toBeEnabled();
  const next = container.querySelectorAll('[aria-label="Clockwise"]').length + 1;
  const miss = (next % 9) + 1;
  act(() => choice(miss).click());
  expect(container).toHaveTextContent(`You chose exit ${miss}. The beam reaches exit ${next}.`);
  expect(createCasinoCommitment).not.toHaveBeenCalled();
  expect(placeCasinoBet).not.toHaveBeenCalled();
});

it('keeps paid controls and stake separate from a free puzzle', async () => {
  await render();
  act(() => changeAmount('12'));
  act(() => button('Free puzzle').click());
  expect(button('Launch beam')).toBeUndefined();
  act(() => container.querySelector<HTMLButtonElement>('[aria-label="Choose exit 1"]')!.click());
  act(() => button('TNB wagers').click());
  expect(container.querySelector('#lumen-bet-amount')).toHaveValue(12);
  expect(container.querySelector('[data-selected="true"]')).toBeNull();
  expect(createCasinoCommitment).not.toHaveBeenCalled();
  expect(placeCasinoBet).not.toHaveBeenCalled();
});
