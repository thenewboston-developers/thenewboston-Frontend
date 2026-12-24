import {pageForHash} from './telemetryPrivacy';

export const productEvents = [
  'signup_started',
  'login_started',
  'signup_completed',
  'login_completed',
  'battle_started',
  'battle_start_requested',
  'battle_resumed',
  'battle_completed',
  'round_plan_submitted',
  'round_plan_expired',
  'pack_viewed',
  'pack_purchase_attempted',
  'pack_purchase_completed',
  'pack_opened',
  'marketplace_purchase_attempted',
  'marketplace_purchase_completed',
  'marketplace_listing_created',
  'marketplace_listing_cancelled',
  'wallet_transfer_completed',
  'product_action_failed',
  'product_action_attempted',
  'guide_opened',
  'deck_saved',
  'crest_earned',
  'stage_continue_selected',
] as const;
export type ProductEvent = (typeof productEvents)[number];
export type ProductProperties = Record<string, unknown>;

const events = new Set<string>(productEvents);
const actions = new Set([
  ...productEvents,
  'signup',
  'login',
  'logout',
  'start_battle',
  'resume_battle',
  'submit_plan',
  'open_pack',
  'buy_listing',
  'transfer',
  'save_deck',
  'guide',
  'concede',
  'create_listing',
  'cancel_listing',
]);
const editions = new Set(['hearthlands', 'oddwick', 'starfall', 'neon-nexus']);
const outcomes = new Set(['victory', 'defeat', 'draw', 'conceded']);
const coarsePage = (page: string) => pageForHash(`#${page}`);

export function isProductEvent(event: string): event is ProductEvent {
  return events.has(event);
}

export function sanitizeProductProperties(input: ProductProperties = {}) {
  const safe: Record<string, string | number | boolean> = {};
  if (input.mode === 'campaign' || input.mode === 'skirmish') safe.mode = input.mode;
  if (typeof input.edition_id === 'string' && editions.has(input.edition_id)) safe.edition_id = input.edition_id;
  if (
    typeof input.stage_number === 'number' &&
    Number.isInteger(input.stage_number) &&
    input.stage_number >= 1 &&
    input.stage_number <= 5
  )
    safe.stage_number = input.stage_number;
  if (
    typeof input.round_count === 'number' &&
    Number.isInteger(input.round_count) &&
    input.round_count >= 0 &&
    input.round_count <= 100_000
  )
    safe.round_count = input.round_count;
  if (typeof input.outcome === 'string' && outcomes.has(input.outcome)) safe.outcome = input.outcome;
  if (typeof input.action === 'string' && actions.has(input.action)) safe.action = input.action;
  if (
    typeof input.status_code === 'number' &&
    Number.isInteger(input.status_code) &&
    (input.status_code === 0 || (input.status_code >= 100 && input.status_code <= 599))
  )
    safe.status_code = input.status_code;
  if (typeof input.page === 'string') safe.page = coarsePage(input.page);
  if (typeof input.is_staff === 'boolean') safe.is_staff = input.is_staff;
  for (const key of ['edition_unlocked', 'affordable']) if (typeof input[key] === 'boolean') safe[key] = input[key];
  if (input.currency === 'HEARTH') safe.currency = 'HEARTH';
  if (input.card_type === 'character' || input.card_type === 'item') safe.card_type = input.card_type;
  if (typeof input.rarity === 'string' && ['common', 'uncommon', 'rare', 'legendary'].includes(input.rarity))
    safe.rarity = input.rarity;
  if (
    typeof input.battle_id === 'string' &&
    /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(input.battle_id)
  )
    safe.battle_id = input.battle_id;
  for (const key of [
    'card_count',
    'defeated_card_count',
    'consumed_card_count',
    'placement_count',
    'item_count',
    'attack_count',
    'guard_count',
    'rest_count',
    'retreat_count',
    'energy_spent',
    'xp_earned',
    'level_up_count',
  ]) {
    const value = input[key];
    if (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 100_000) safe[key] = value;
  }
  for (const key of ['coin_amount', 'planning_seconds', 'page_duration_seconds', 'engaged_seconds']) {
    const value = input[key];
    if (
      typeof value === 'number' &&
      Number.isFinite(value) &&
      value >= 0 &&
      value <= (key === 'coin_amount' ? Number.MAX_SAFE_INTEGER : 604_800)
    )
      safe[key] = Math.round(value * 100) / 100;
  }
  if (typeof input.previous_page === 'string') safe.previous_page = coarsePage(input.previous_page);
  return safe;
}
