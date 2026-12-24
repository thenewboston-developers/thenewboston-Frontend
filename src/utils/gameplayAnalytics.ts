import {getGameId} from 'constants/gameRoutes';
import {captureAnalyticsEvent} from 'utils/analytics';

export const GAMEPLAY_GAMES = [
  'backgammon',
  'battleship',
  'blackjack',
  'checkers',
  'chess',
  'cometline',
  'connect_five',
  'dots_and_boxes',
  'hearthfront',
  'hex',
  'let_it_ride',
  'mancala',
  'plinko',
  'reversi',
  'roulette',
  'slots',
  'startrail',
  'texas_holdem',
  'tribes',
  'video_poker',
] as const;

export type GameplayGame = (typeof GAMEPLAY_GAMES)[number];
export type GameplaySection = 'lobby' | 'match' | 'game';

const EVENTS = [
  'game_ready',
  'game_resumed',
  'game_exited',
  'game_help_opened',
  'game_help_closed',
  'game_load_failed',
  'game_action_requested',
  'game_action_retried',
  'game_action_blocked',
  'game_action_failed',
  'game_request_failed',
  'game_recovery_state_changed',
  'game_queue_state_changed',
  'game_context_loaded',
  'game_section_viewed',
  'game_help_viewed',
  'game_blocker_presented',
  'game_blocker_resolved',
  'game_blocker_remedy_clicked',
] as const;
export type GameplayEvent = (typeof EVENTS)[number];

// Values, rather than just property names, are bounded. No server text, payload, receipt ID, seed, amount,
// chat message, member name or user-entered action can accidentally enter these events.
const STRINGS = {
  action: [
    'join',
    'leave',
    'revoke',
    'decline',
    'move',
    'wager',
    'deal',
    'hit',
    'stand',
    'double',
    'surrender',
    'insurance',
    'decline_insurance',
    'pull',
    'ride',
    'draw',
    'reconnect',
    'upload_emblem',
    'queue_job',
    'queue_builds',
    'move_job',
    'collect_building',
    'collect_all',
    'collect_resource',
    'upgrade_pack',
    'demolish_building',
    'demolish_buildings',
    'speed_up',
    'vote',
    'grant_asset_access',
    'join_country',
    'invite',
    'accept_invite',
    'withdraw_invite',
    'decline_invite',
    'remove_member',
    'cancel_job',
    'cancel_builds',
    'purchase_land',
    'transfer_items',
    'treasury_deposit',
    'treasury_withdraw',
    'create_listing',
    'cancel_listing',
    'fill_listing',
    'fill_listings',
    'post_contract',
    'deliver_contract',
    'cancel_contract',
    'deploy',
    'move_units',
    'launch_attack',
    'message',
    'edit_message',
    'delete_message',
    'react_message',
    'pin_message',
    'unpin_message',
    'other',
  ],
  reason: [
    'visibility_return',
    'route_exit',
    'render_failure',
    'authentication_required',
    'permission_denied',
    'not_found',
    'conflict',
    'validation',
    'rate_limited',
    'server_error',
    'network_error',
    'request_failed',
    'storage_unavailable',
    'pending_receipt',
    'request_in_flight',
    'state_unavailable',
    'invalid_action',
    'invalid_wager',
    'invalid_selection',
    'insufficient_balance',
    'wallet_missing',
    'game_unavailable',
    'unfinished_hand',
    'unsupported_rules',
    'not_ready',
    'spectator',
    'unassigned',
    'upcoming',
    'finished',
    'cutoff_passed',
    'queue_full',
    'pack_full',
    'insufficient_materials',
    'missing_facility',
    'animation_in_progress',
    'none',
  ],
  auth_state: ['authenticated', 'guest'],
  section: [
    'lobby',
    'match',
    'game',
    'home',
    'guide',
    'rosters',
    'world',
    'work',
    'inventory',
    'pack',
    'market',
    'jobs',
    'military',
    'history',
    'messages',
  ],
  screen: [
    'home',
    'guide',
    'rosters',
    'world',
    'work',
    'inventory',
    'pack',
    'market',
    'jobs',
    'military',
    'history',
    'messages',
  ],
  remedy: [
    'open_storage',
    'open_queue',
    'gather_materials',
    'craft_materials',
    'build_facility',
    'switch_material_source',
    'upgrade_pack',
    'upgrade_storage',
    'open_market',
    'sign_in',
    'join_country',
  ],
  work_kind: ['gather', 'craft', 'build', 'upgrade', 'claim', 'repair', 'rearm'],
  help_topic: ['rules', 'paytable', 'guide'],
  phase: ['upcoming', 'active', 'finished', 'cutoff_passed'],
  viewer_role: ['guest', 'spectator', 'unassigned', 'member'],
  recovery_state: ['pending', 'retrying', 'recovered', 'rejected', 'storage_unavailable', 'open_hand', 'clear'],
  queue_state: ['empty', 'queued', 'working', 'full'],
} as const;
type StringProperty = keyof typeof STRINGS;
type NumberProperty = 'tournament_id' | 'elapsed_ms' | 'status' | 'queued_count' | 'working_count' | 'completed_count';
export type GameplayProperties = Partial<Record<StringProperty, string> & Record<NumberProperty, number>>;
const NUMBER_PROPERTIES: NumberProperty[] = [
  'tournament_id',
  'elapsed_ms',
  'status',
  'queued_count',
  'working_count',
  'completed_count',
];

export const captureGameplayEvent = (event: GameplayEvent, game: GameplayGame, properties: GameplayProperties = {}) => {
  if (!(EVENTS as readonly string[]).includes(event) || !(GAMEPLAY_GAMES as readonly string[]).includes(game)) return;
  try {
    let activityType = 'observation';
    if (['game_ready', 'game_resumed', 'game_exited', 'game_section_viewed'].includes(event))
      activityType = 'navigation';
    else if (
      [
        'game_blocker_remedy_clicked',
        'game_action_requested',
        'game_action_retried',
        'game_action_blocked',
        'game_action_failed',
        'game_help_opened',
        'game_help_closed',
      ].includes(event)
    )
      activityType = 'player';
    const safe: Record<string, string | number> = {game, activity_type: activityType};
    Object.entries(properties || {}).forEach(([key, value]) => {
      if (
        key in STRINGS &&
        typeof value === 'string' &&
        (STRINGS[key as StringProperty] as readonly string[]).includes(value)
      )
        safe[key] = value;
      else if (
        NUMBER_PROPERTIES.includes(key as NumberProperty) &&
        typeof value === 'number' &&
        Number.isFinite(value) &&
        value >= 0 &&
        (key !== 'tournament_id' || (Number.isSafeInteger(value) && value > 0))
      )
        safe[key] = Math.round(value);
    });
    captureAnalyticsEvent(event, safe);
  } catch {
    // Telemetry must never prevent play, navigation, or receipt recovery.
  }
};

export const getGameplayContext = (pathname: string): {game: GameplayGame; section: GameplaySection} | null => {
  const match = /^\/([a-z-]+)(?:\/(.*?))?\/?$/.exec(pathname);
  if (!match) return null;
  const game = getGameId(match[1]) as GameplayGame;
  if (!(GAMEPLAY_GAMES as readonly string[]).includes(game)) return null;
  const suffix = match[2] || '';
  if (game === 'hearthfront' && suffix === '') return {game, section: 'game'};
  if (game === 'tribes') {
    if (['', 'home', 'guide'].includes(suffix)) return {game, section: 'lobby'};
    if (
      /^tournaments\/[1-9]\d*(?:\/(?:home|guide|rosters|world|work|pack|production|inventory|market|military|history|messages|town-hall|tribe))?$/.test(
        suffix,
      )
    )
      return {game, section: 'game'};
    return null;
  }
  if (
    ['blackjack', 'cometline', 'let_it_ride', 'plinko', 'roulette', 'slots', 'startrail', 'video_poker'].includes(game)
  )
    return suffix === 'home' ? {game, section: 'game'} : null;
  if (suffix === 'home') return {game, section: 'lobby'};
  if (game === 'texas_holdem') {
    return /^table\/[a-f\d]{8}(?:-[a-f\d]{4}){3}-[a-f\d]{12}$/i.test(suffix) ? {game, section: 'match'} : null;
  }
  if (/^matches\/[1-9]\d*$/.test(suffix)) return {game, section: 'match'};
  return null;
};

export const getGameplayFailureReason = (failure: unknown): string => {
  const status = (failure as {response?: {status?: number}} | null)?.response?.status;
  if (status === 401) return 'authentication_required';
  if (status === 403) return 'permission_denied';
  if (status === 404) return 'not_found';
  if (status === 409) return 'conflict';
  if (status === 429) return 'rate_limited';
  if (status === 400 || status === 422) return 'validation';
  if (status && status >= 500) return 'server_error';
  return status ? 'request_failed' : 'network_error';
};

/** Transition events are snapshots of loaded state, never a visit/return count or a polling heartbeat. */
export const createGameplayStateTracker = (game: GameplayGame) => {
  const previous = new Map<GameplayEvent, string>();
  return (event: GameplayEvent, properties: GameplayProperties) => {
    const signature = JSON.stringify(properties);
    if (previous.get(event) === signature) return;
    previous.set(event, signature);
    captureGameplayEvent(event, game, properties);
  };
};
