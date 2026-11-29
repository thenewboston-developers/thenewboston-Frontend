import {act} from 'react';
import {createRoot, Root} from 'react-dom/client';

import {captureAnalyticsEvent} from 'utils/analytics';

import useCasinoTelemetry from './useCasinoTelemetry';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));
(globalThis as {IS_REACT_ACT_ENVIRONMENT?: boolean}).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let api: ReturnType<typeof useCasinoTelemetry>;
let state: Parameters<typeof useCasinoTelemetry>[0];
const Probe = () => {
  api = useCasinoTelemetry(state);
  return null;
};
const render = () => act(() => root.render(<Probe />));

beforeEach(() => {
  jest.clearAllMocks();
  container = document.createElement('div');
  root = createRoot(container);
  state = {
    game: 'blackjack',
    available: true,
    hasWallet: true,
    insufficientBalance: false,
    isAuthenticated: true,
    isBusy: false,
    loaded: true,
    pending: false,
    storageError: false,
  };
});
afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

it('does not count identical polls as returns or repeated blockers', () => {
  state.insufficientBalance = true;
  render();
  render();
  render();
  expect(
    (captureAnalyticsEvent as jest.Mock).mock.calls.filter(([name]) => name === 'game_blocker_presented'),
  ).toHaveLength(1);
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_blocker_presented', {
    game: 'blackjack',
    activity_type: 'observation',
    reason: 'insufficient_balance',
  });
  expect(captureAnalyticsEvent).not.toHaveBeenCalledWith('game_resumed', expect.anything());
});

it('keeps retry attempts separate and records recovery without new outcomes', () => {
  state.pending = true;
  render();
  act(() => api.requested('deal', true));
  state = {...state, pending: false};
  render();
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_action_retried', {
    game: 'blackjack',
    activity_type: 'player',
    action: 'deal',
  });
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_recovery_state_changed', {
    game: 'blackjack',
    activity_type: 'observation',
    recovery_state: 'recovered',
  });
  expect(
    (captureAnalyticsEvent as jest.Mock).mock.calls.some(
      ([name]) => name === 'game_action_requested' || name === 'game_completed',
    ),
  ).toBe(false);
});

it('reports storage and authentication blockers without any wallet or receipt data', () => {
  state.storageError = true;
  render();
  act(() => api.blocked('deal'));
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_action_blocked', {
    game: 'blackjack',
    activity_type: 'player',
    action: 'deal',
    reason: 'storage_unavailable',
  });
  state = {...state, isAuthenticated: false};
  render();
  act(() => api.blocked('deal'));
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_action_blocked', {
    game: 'blackjack',
    activity_type: 'player',
    action: 'deal',
    reason: 'authentication_required',
  });
});

it('does not report recovery success when a retry receives a definitive rejection', () => {
  state.pending = true;
  render();
  act(() => api.requested('deal', true));
  act(() => api.failed('deal', {response: {status: 409, data: {private: 'must not capture'}}}));
  act(() => api.rejected());
  state = {...state, pending: false};
  render();
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_recovery_state_changed', {
    game: 'blackjack',
    activity_type: 'observation',
    recovery_state: 'rejected',
  });
  expect(captureAnalyticsEvent).not.toHaveBeenCalledWith(
    'game_recovery_state_changed',
    expect.objectContaining({recovery_state: 'recovered'}),
  );
});

it('records loaded data once per authentication context, not on repeated polls', () => {
  state.loaded = false;
  render();
  expect(captureAnalyticsEvent).not.toHaveBeenCalledWith('game_context_loaded', expect.anything());
  state = {...state, loaded: true};
  render();
  render();
  expect((captureAnalyticsEvent as jest.Mock).mock.calls.filter(([name]) => name === 'game_context_loaded')).toEqual([
    ['game_context_loaded', {game: 'blackjack', activity_type: 'observation', auth_state: 'authenticated'}],
  ]);
});
