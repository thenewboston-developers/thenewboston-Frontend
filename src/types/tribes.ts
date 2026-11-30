export type TribesAccount = 'personal' | 'tribe';
export type TribesInventory = Record<string, number>;
// One line of a market order: how many to take from a listing, and where a batch of soldiers or defenses will stand
export interface TribesOrderLine {
  listing_id: number;
  plot_id?: number;
  quantity: number;
}
export type TribesActionData = Record<string, string | number | null | TribesOrderLine[]>;
export interface TribesTournament {
  cover_image?: string | null;
  id: number;
  title: string;
  max_players: number;
  player_count: number;
  is_participant: boolean;
  status: 'upcoming' | 'active' | 'finished';
  starts_at: string;
  ends_at: string;
}
export interface TribesMember {
  id: number;
  username: string;
  avatar?: string | null;
}
export interface Tribe {
  id: number;
  name: string;
  emblem: string;
  emblem_image?: string | null;
  color: string;
  description: string;
  motto: string;
  founder_id: number;
  members: TribesMember[];
  treasury: number | null;
  inventory: TribesInventory | null;
}
export interface TribesPlot {
  id: number;
  x: number;
  y: number;
  terrain: string;
  tribe_id: number | null;
  price: number;
  buildings: string[];
  claim_costs?: TribesInventory;
  settlement_seconds?: number;
  claim?: null | {tribe_id: number; user_id: number; job_id: number; start_at: string; end_at: string};
}
export interface TribesJob {
  id: number;
  user_id: number;
  tribe_id: number;
  kind: 'gather' | 'craft' | 'build' | 'settle';
  item: string;
  quantity: number;
  completed: number;
  plot_id: number;
  start_at: string;
  end_at: string;
  status: 'queued' | 'working' | 'completed' | 'cancelled';
  source: TribesAccount;
  // Null for buildings, soldiers and defenses: they stand on the job's plot and never enter a pack or warehouse
  destination: TribesAccount | null;
}
export interface TribesUnit {
  id: number;
  tribe_id: number;
  controller_id: number;
  item: string;
  quantity: number;
  plot_id: number;
  target_id?: number | null;
  valid_target_ids: number[];
}
export interface TribesListing {
  id: number;
  kind: 'sell' | 'buy';
  item: string;
  quantity: number;
  price: number;
  user_id: number | null;
  tribe_id: number | null;
  account: TribesAccount;
  // Soldiers and defenses put up for sale keep their place on the plot they were standing on
  escrow_unit?: {controller_id: number; plot_id: number};
}
export interface TribesReaction {
  emoji: string;
  user_ids: number[];
}
export interface TribesMessage {
  id: number;
  // Matches the durable send receipt, including after a lost response and a retry.
  request_id?: string | null;
  // Only local messages awaiting their receipt have a delivery status.
  delivery_status?: 'sending' | 'unconfirmed';
  from_tribe_id: number;
  to_tribe_id: number;
  user_id: number;
  username: string;
  avatar?: string | null;
  text: string;
  created_at: string;
  // When the author last changed the words
  edited_at?: string | null;
  // When the author took the message back. The entry stays in the conversation, but its text is empty.
  deleted_at?: string | null;
  // Each emoji in the order it was first used, with the players who chose it
  reactions?: TribesReaction[];
  // The players tagged in the text with an @ and their name, in the order they are first tagged
  mentions?: {id: number; username: string}[];
}
export interface TribesAttack {
  unit_id: number;
  tribe_id: number;
  target_id: number;
  controller_id: number;
  raw_damage: number;
  effective_damage: number;
}
export interface TribesStanding {
  tribe_id: number;
  name: string;
  outgoing: number;
  incoming: number;
  raw_incoming: number;
  blocked: number;
  defense: number;
  score: number;
  rank: number;
  attacks: TribesAttack[];
}
export interface TribesDiplomacyUnread {
  tribe_id: number;
  unread_count: number;
  latest_message_id: number;
}
export interface TribesState {
  diplomacy_unread?: TribesDiplomacyUnread[];
  tournament: TribesTournament;
  server_time: string;
  catalog: {
    balance?: {
      land_costs: {tnb: number; lumber: number; stone: number; bread: number};
      settlement_seconds: number;
      starting_territory: string[];
      market_allowances: Record<string, {capacity: number; refill_per_hour: number}>;
    };
    land: Record<string, {resource: string; price: number}>;
    recipes: Record<string, {inputs: TribesInventory; seconds: number; facility: string | null}>;
    units: Record<string, {damage: number; range: number}>;
    defenses: Record<string, number>;
    buildings: Record<string, {land: string[]; resource: string | null}>;
    items: string[];
    trade_items: string[];
    market_items?: string[];
    max_members: number;
    queue_seconds: number;
    gather_capacity: number;
    unit_capacity: number;
    building_capacity: number;
    currency: string;
    gather_rate: number;
    // The emoji a player can put on a chat message
    reactions?: string[];
  };
  market_allowances?: null | Record<
    string,
    {available: number; capacity: number; refill_per_hour: number; full_at: string}
  >;
  viewer: null | {
    id: number;
    username: string;
    avatar?: string | null;
    tribe_id: number | null;
    is_participant: boolean;
    wallet_balance: number;
    inventory: TribesInventory;
    production: TribesInventory;
    experience: TribesInventory;
  };
  tribes: Tribe[];
  plots: TribesPlot[];
  jobs: TribesJob[];
  units: TribesUnit[];
  listings: TribesListing[];
  messages: TribesMessage[];
  activity_start_id?: number | null;
  activity: {
    id: number;
    tribe_id: number;
    user_id: number | null;
    username: string;
    avatar?: string | null;
    text: string;
    created_at: string;
  }[];
  battle: null | {standings: TribesStanding[]; attacks: TribesAttack[]};
}
export type TribesAction = (action: string, data?: TribesActionData) => Promise<boolean>;
export type TribesEmblemUpload = (image: File) => Promise<boolean>;
export interface TribesPanelProps {
  act: TribesAction;
  busy: boolean;
  canPlay: boolean;
  go?: (section: string) => void;
  markMessagesRead?: (tribeId: number, messageId: number) => Promise<void>;
  now: number;
  state: TribesState;
  tribe?: Tribe;
  uploadEmblem?: TribesEmblemUpload;
}
