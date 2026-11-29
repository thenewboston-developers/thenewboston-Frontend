import {useEffect, useRef} from 'react';

import {
  captureGameplayEvent,
  createGameplayStateTracker,
  GameplayGame,
  getGameplayFailureReason,
} from 'utils/gameplayAnalytics';

interface CasinoTelemetryState {
  available: boolean;
  game: GameplayGame;
  hasWallet: boolean;
  insufficientBalance: boolean;
  isAuthenticated: boolean;
  isBusy: boolean;
  loaded: boolean;
  openHand?: boolean;
  pending: boolean;
  ready?: boolean;
  storageError: boolean;
  supported?: boolean;
  validSelection?: boolean;
  validWager?: boolean;
}

const getBlocker = (state: CasinoTelemetryState): string => {
  if (!state.isAuthenticated) return 'authentication_required';
  if (state.storageError) return 'storage_unavailable';
  if (state.pending && !state.isBusy) return 'pending_receipt';
  if (!state.loaded) return 'state_unavailable';
  if (state.ready === false) return 'not_ready';
  if (state.supported === false) return 'unsupported_rules';
  if (!state.available) return 'game_unavailable';
  if (state.openHand) return 'unfinished_hand';
  if (!state.hasWallet) return 'wallet_missing';
  if (state.validSelection === false) return 'invalid_selection';
  if (state.validWager === false) return 'invalid_wager';
  if (state.insufficientBalance) return 'insufficient_balance';
  return 'none';
};

/** Local UI availability and recovery transitions. Polling identical state produces no event. */
const useCasinoTelemetry = (state: CasinoTelemetryState) => {
  const recovering = useRef(false);
  const storageFailures = useRef(new WeakSet<object>());
  const tracker = useRef(createGameplayStateTracker(state.game));
  const reason = getBlocker(state);

  useEffect(() => {
    if (state.loaded)
      tracker.current('game_context_loaded', {auth_state: state.isAuthenticated ? 'authenticated' : 'guest'});
  }, [state.isAuthenticated, state.loaded]);

  useEffect(() => {
    if (!state.loaded && !state.storageError && !state.pending) return;
    tracker.current('game_blocker_presented', {reason});
  }, [reason, state.loaded, state.pending, state.storageError]);

  useEffect(() => {
    if (state.storageError) tracker.current('game_recovery_state_changed', {recovery_state: 'storage_unavailable'});
    else if (state.pending && !state.isBusy) {
      recovering.current = true;
      tracker.current('game_recovery_state_changed', {recovery_state: 'pending'});
    } else if (!state.pending && state.loaded) {
      let recoveryState = state.openHand ? 'open_hand' : 'clear';
      if (recovering.current) recoveryState = 'recovered';
      tracker.current('game_recovery_state_changed', {recovery_state: recoveryState});
      recovering.current = false;
    }
  }, [state.isBusy, state.loaded, state.openHand, state.pending, state.storageError]);

  return {
    blocked: (action: string) => {
      let blockedReason = reason === 'none' ? 'invalid_action' : reason;
      if (state.isBusy) blockedReason = 'request_in_flight';
      captureGameplayEvent('game_action_blocked', state.game, {action, reason: blockedReason});
    },
    failed: (action: string, failure: unknown) =>
      captureGameplayEvent('game_action_failed', state.game, {
        action,
        reason:
          failure && typeof failure === 'object' && storageFailures.current.has(failure)
            ? 'storage_unavailable'
            : getGameplayFailureReason(failure),
      }),
    persist: (action: string, save: () => void) => {
      try {
        save();
      } catch (failure) {
        if (failure && typeof failure === 'object') storageFailures.current.add(failure);
        captureGameplayEvent('game_action_blocked', state.game, {action, reason: 'storage_unavailable'});
        throw failure;
      }
    },
    rejected: () => {
      recovering.current = false;
      tracker.current('game_recovery_state_changed', {recovery_state: 'rejected'});
    },
    requested: (action: string, retry: boolean) => {
      if (retry) {
        recovering.current = true;
        tracker.current('game_recovery_state_changed', {recovery_state: 'retrying'});
      }
      captureGameplayEvent(retry ? 'game_action_retried' : 'game_action_requested', state.game, {action});
    },
  };
};

export default useCasinoTelemetry;
