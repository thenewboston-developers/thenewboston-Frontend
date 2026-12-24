import axios from 'axios';

import {store} from 'store';
import {getAnalyticsHeaders} from 'utils/analytics';
import {authorizationHeaders} from 'utils/authentication';

import {liveDataStore} from './liveDataStore';
import {trackProductEvent} from './productAnalytics';
import {reportApiFailure} from './telemetry';

function productAction(path: string, method: string): string | undefined {
  if (method === 'PUT' && path === 'deck') return 'save_deck';
  if (method !== 'POST') return undefined;
  const actions: Record<string, string> = {
    matches: 'start_battle',
    packs: 'open_pack',
    listings: 'create_listing',
    'wallet/transfer': 'transfer',
  };
  if (actions[path]) return actions[path];
  if (/^campaign\/[^/]+\/stages\/\d+\/start$/.test(path)) return 'start_battle';
  if (/^matches\/[^/]+\/plan$/.test(path)) return 'submit_plan';
  if (/^matches\/[^/]+\/concede$/.test(path)) return 'concede';
  if (/^listings\/[^/]+\/buy$/.test(path)) return 'buy_listing';
  if (/^listings\/[^/]+\/cancel$/.test(path)) return 'cancel_listing';
  return undefined;
}

/** Requests use the same JWT identity and API origin as the rest of thenewboston. */
export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const identity = store.getState().authentication.accessToken;
  const action = productAction(path, method);
  if (action) trackProductEvent('product_action_attempted', {action});
  try {
    const response = await axios.request<T>({
      url: `${process.env.REACT_APP_API_URL || ''}/api/hearthfront/${path}`,
      method,
      data: body,
      headers: {...authorizationHeaders().headers, ...getAnalyticsHeaders()},
    });
    if (identity !== store.getState().authentication.accessToken) {
      const changed = new Error('Your account changed. Open Hearthfront again to continue.') as Error & {
        status: number;
      };
      changed.status = 409;
      throw changed;
    }
    if (method !== 'GET') liveDataStore.invalidate();
    return response.data;
  } catch (cause) {
    if (identity !== store.getState().authentication.accessToken) {
      const changed = new Error('Your account changed. Open Hearthfront again to continue.') as Error & {
        status: number;
      };
      changed.status = 409;
      throw changed;
    }
    if (!axios.isAxiosError(cause)) throw cause;
    const status = cause.response?.status || 0;
    const data = cause.response?.data as {error?: string; message?: string; detail?: string} | undefined;
    reportApiFailure(path, status);
    if (action) trackProductEvent('product_action_failed', {action, status_code: status});
    const error = new Error(
      data?.error ||
        data?.message ||
        data?.detail ||
        (status ? `Request failed (${status}). Please try again.` : 'Could not connect. Please try again.'),
    ) as Error & {status: number};
    error.status = status;
    throw error;
  }
}
export interface CardData {
  id: string;
  definition_id: string;
  edition_id?: string;
  edition_name?: string;
  name: string;
  type: 'character' | 'item';
  element?: string;
  play_cost: number;
  attack_cost: number;
  attack: number;
  base_attack?: number;
  base_health?: number;
  health: number;
  max_health: number;
  level: number;
  xp: number;
  starter: boolean;
  rarity: string;
  item_type?: string;
  amount?: number;
  effect?: number;
  description?: string;
  ability?: string;
  order?: string;
  last_order?: Order;
  round_boost?: number;
  round_shield?: number;
  match_attack_bonus?: number;
  effective_attack?: number;
  battles?: number;
  wins?: number;
  matches?: number;
  listed?: boolean;
}
export type Order = 'attack' | 'guard' | 'rest' | 'retreat';
export interface Plan {
  placements: {card_id: string; lane: number}[];
  items: {card_id: string; target_id: string}[];
  orders: Record<string, Order>;
}
export interface Side {
  fort: number;
  hand: CardData[];
  hand_count?: number;
  lanes: (CardData | null)[];
  bench: CardData[];
  fallen?: CardData[];
  spent: CardData[];
  deck_count: number;
  /** Own active-match draw pile, sorted for browsing; never the draw order. */
  remaining_deck?: CardData[];
}
export type BossAbilityId = 'grand_finale' | 'orbital_barrier' | 'neural_surge';
/** A chapter boss's public rule state, with its player-facing rules text. */
export interface BossState {
  ability: BossAbilityId;
  side: 'player' | 'opponent';
  name: string;
  amount: number;
  id?: BossAbilityId;
  summary?: string;
  description?: string;
  /** Grand Finale: fort health that starts the finale, and whether it has. */
  threshold?: number;
  active?: boolean;
  /** Orbital Barrier: the shielded enemy lane (0-3) this round. */
  lane?: number;
  /** Neural Surge: whether the fort strikes this round. */
  surging?: boolean;
  every?: number;
}
export interface XpAward {
  card_id: string;
  definition_id: string;
  name: string;
  element?: string;
  fallen: boolean;
  xp_before: number;
  xp_after: number;
  xp_gained: number;
  level_before: number;
  level_after: number;
}
export interface NextStage {
  edition_id: string;
  chapter_name: string;
  stage_number: number;
  stage_name: string;
  opponent_name: string;
  is_boss: boolean;
  new_chapter: boolean;
}
export interface Match {
  id: string;
  mode?: 'war';
  war_id?: string;
  submitted?: boolean;
  /** Returned only when creating a match; true for the account's first battle. */
  show_start_notice?: boolean;
  edition_id?: string | null;
  chapter_id?: string | null;
  chapter_name?: string;
  stage_number?: number;
  stage_name?: string;
  opponent_name?: string;
  crest_earned?: {edition_id: string; name: string} | null;
  campaign_progress?: {
    completed_stages: number;
    next_stage: number | null;
    completed: boolean;
  } | null;
  boss?: BossState | null;
  xp_awards?: {player?: XpAward[]; opponent?: XpAward[]};
  coin_reward?: {amount: number} | null;
  supply_rewards?: {material_id: string; name: string; amount: number}[];
  stage_cleared?: {
    edition_id: string;
    stage_number: number;
    first_clear: boolean;
    boss: boolean;
  } | null;
  next_stage?: NextStage | null;
  chapter_path?: {
    number: number;
    name: string;
    is_boss: boolean;
    completed: boolean;
  }[];
  fort_name?: string;
  fort_image_url?: string | null;
  round: number;
  energy?: number;
  status: string;
  winner?: string;
  finish_reason?: string;
  deadline?: string;
  plan_seconds?: number;
  siege_start_round?: number;
  planning_starts_at?: string;
  replay?: {
    round: number;
    before: Match;
    cards: Record<string, CardData>;
    events: CombatEvent[];
    duration_ms: number;
  };
  draft_plan?: Partial<Plan>;
  notice?: string;
  sides: {player: Side; opponent: Side};
  log: CombatEvent[];
  destroyed_ids?: string[];
  consumed_ids?: string[];
}
export interface CombatEvent {
  round: number;
  type: string;
  message: string;
  side?: 'player' | 'opponent';
  target_side?: 'player' | 'opponent';
  card_id?: string;
  target_id?: string | null;
  card_name?: string;
  target_name?: string;
  target_type?: 'character' | 'fort';
  lane?: number;
  amount?: number;
  health_before?: number;
  health_after?: number;
  health_lost?: number;
  health_lost_by_side?: {player: number; opponent: number};
  raw_damage?: number;
  element_bonus?: number;
  card_element?: string;
  target_element?: string | null;
  guard_prevented?: number;
  shield_absorbed?: number;
  /** Damage removed by a boss Orbital Barrier before Guard and Ward. */
  barrier_prevented?: number;
  /** "fort" marks a boss fort strike, which has no attacking card. */
  source_type?: 'fort';
  /** Boss events: the ability and the characters it affected. */
  ability?: string;
  card_ids?: string[];
  match_attack_bonus?: number;
  guarded?: boolean;
  item_type?: string;
  starter?: boolean;
  plans?: {player: Plan; opponent: Plan};
  targets?: {
    target_side: 'player' | 'opponent';
    health_before: number;
    health_after: number;
  }[];
}
export interface DeckRefillNotice {
  id: string;
  added_cards: {id: string; name: string}[];
  removed_cards?: {id: string; name: string}[];
  removed_count: number;
  message: string;
  created_at: string;
}
export interface Me {
  deck_refill?: DeckRefillNotice | null;
  user: {username: string; is_staff: boolean; analytics_id?: string};
  fort_name: string;
  avatar_url: string | null;
  fort_image_url: string | null;
  account: {account_number: string; balance: number};
  active_match_id?: string;
  crests?: import('./campaign').Crest[];
  unlocked_edition_ids?: string[];
  settings: {
    pack_cost: number;
    pack_size: number;
    marketplace_fee_percent: number;
    plan_seconds?: number;
    win_reward?: number;
    max_level?: number;
  };
}
export interface Listing {
  id: string;
  card: CardData;
  seller: string;
  price: number;
  mine: boolean;
  can_buy?: boolean;
  required_crest_id?: string;
  required_crest_name?: string;
  lock_reason?: string | null;
}
