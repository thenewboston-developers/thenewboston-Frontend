import {getGameSlug} from 'constants/gameRoutes';
import {captureAnalyticsEvent} from 'utils/analytics';

import {
  captureGameplayEvent,
  createGameplayStateTracker,
  GAMEPLAY_GAMES,
  getGameplayContext,
  getGameplayFailureReason,
} from './gameplayAnalytics';

jest.mock('utils/analytics', () => ({captureAnalyticsEvent: jest.fn()}));

it.each(GAMEPLAY_GAMES)('recognizes the canonical %s game route', (game) => {
  expect(getGameplayContext(`/${getGameSlug(game)}/home`)?.game).toBe(game);
});

it('recognizes a poker table without recording the private table ID', () => {
  expect(getGameplayContext('/texas-holdem/home')).toEqual({game: 'texas_holdem', section: 'lobby'});
  expect(getGameplayContext('/texas-holdem/table/95f00f61-f4da-4477-a52e-51d2ce793716')).toEqual({
    game: 'texas_holdem',
    section: 'match',
  });
  expect(getGameplayContext('/texas-holdem/table/other')).toBeNull();
  expect(getGameplayContext('/texas-holdem/matches/9')).toBeNull();
});

it('recognizes Cometline as a game without a lobby', () => {
  expect(getGameplayContext('/cometline/home')).toEqual({game: 'cometline', section: 'game'});
  expect(getGameplayContext('/cometline/matches/1')).toBeNull();
});

it('recognizes Startrail as a playable puzzle rather than a match lobby', () => {
  expect(getGameplayContext('/startrail/home')).toEqual({game: 'startrail', section: 'game'});
  expect(getGameplayContext('/startrail/matches/1')).toBeNull();
});

it('recognizes real Tribes sections without treating arbitrary URLs as games', () => {
  expect(getGameplayContext('/tribes/tournaments/12/work')).toEqual({game: 'tribes', section: 'game'});
  expect(getGameplayContext('/tribes/tournaments/12/inventory')).toEqual({game: 'tribes', section: 'game'});
  expect(getGameplayContext('/tribes/tournaments/12/pack')).toEqual({game: 'tribes', section: 'game'});
  // A legacy section address still opens the game
  expect(getGameplayContext('/tribes/tournaments/12/production')).toEqual({game: 'tribes', section: 'game'});
  expect(getGameplayContext('/checkers/matches/9')).toEqual({game: 'checkers', section: 'match'});
  expect(getGameplayContext('/tribes/tournaments/12/private-text')).toBeNull();
  expect(getGameplayContext('/casino/private-value')).toBeNull();
  expect(getGameplayContext('/private-value/home')).toBeNull();
});

it('allows only fixed properties and values, discarding financial and user-controlled data', () => {
  captureGameplayEvent('game_action_requested', 'tribes', {
    action: 'queue_job',
    amount: 200,
    message: 'private message',
    request_id: 'secret receipt',
    client_seed: 'private seed',
    section: 'private section',
    reason: 'private error',
    elapsed_ms: 12.7,
  } as any);
  expect(captureAnalyticsEvent).toHaveBeenCalledWith('game_action_requested', {
    game: 'tribes',
    activity_type: 'player',
    action: 'queue_job',
    elapsed_ms: 13,
  });
});

it('classifies only status, never server details or messages', () => {
  expect(getGameplayFailureReason({response: {status: 403, data: {detail: 'private message'}}})).toBe(
    'permission_denied',
  );
  expect(getGameplayFailureReason({response: {status: 429}})).toBe('rate_limited');
  expect(getGameplayFailureReason(new Error('private network address'))).toBe('network_error');
});

it('deduplicates unchanged polling state and distinguishes observations from player activity', () => {
  const record = createGameplayStateTracker('tribes');
  record('game_context_loaded', {phase: 'active', viewer_role: 'member'});
  record('game_context_loaded', {phase: 'active', viewer_role: 'member'});
  record('game_context_loaded', {phase: 'finished', viewer_role: 'member'});
  const events = (captureAnalyticsEvent as jest.Mock).mock.calls.filter(([name]) => name === 'game_context_loaded');
  expect(events).toHaveLength(2);
  expect(events[0][1]).toEqual({game: 'tribes', activity_type: 'observation', phase: 'active', viewer_role: 'member'});
});

it('does not let malformed metadata or capture failures break gameplay', () => {
  expect(() => captureGameplayEvent('game_ready', 'tribes', null as any)).not.toThrow();
  (captureAnalyticsEvent as jest.Mock).mockImplementationOnce(() => {
    throw new Error('blocked');
  });
  expect(() => captureGameplayEvent('game_ready', 'tribes')).not.toThrow();
});

it('allows bounded blocker context and remedy identifiers but rejects arbitrary messages and payloads', () => {
  captureGameplayEvent('game_blocker_remedy_clicked', 'tribes', {
    action: 'queue_job',
    screen: 'world',
    tournament_id: 12,
    reason: 'insufficient_materials',
    remedy: 'gather_materials',
    message: 'private failure',
    payload: {item: 'private value'},
  } as any);
  expect(captureAnalyticsEvent).toHaveBeenLastCalledWith('game_blocker_remedy_clicked', {
    activity_type: 'player',
    game: 'tribes',
    action: 'queue_job',
    screen: 'world',
    tournament_id: 12,
    reason: 'insufficient_materials',
    remedy: 'gather_materials',
  });
  captureGameplayEvent('game_blocker_resolved', 'tribes', {
    action: 'private action',
    screen: 'private screen',
    tournament_id: Infinity,
    reason: 'private reason',
    remedy: 'private remedy',
  });
  expect(captureAnalyticsEvent).toHaveBeenLastCalledWith('game_blocker_resolved', {
    activity_type: 'observation',
    game: 'tribes',
  });
});
