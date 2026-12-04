export type TribesAccount = 'personal' | 'tribe';
export type TribesInventory = Record<string, number>;
// One line of a market order: how many to take from a listing, and where a weapon or defense will stand
export interface TribesOrderLine {
  listing_id: number;
  plot_id?: number;
  tile_x?: number;
  tile_y?: number;
  quantity: number;
}
export type TribesActionData = Record<string, string | number | null | number[] | TribesOrderLine[]>;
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
  // Free spaces left in this member's pack. Sent only to members of the same country.
  pack_room?: number;
}
export interface Tribe {
  id: number;
  name: string;
  emblem: string;
  emblem_image?: string | null;
  color: string;
  description: string;
  motto: string;
  leader_id: number | null;
  country_code: string;
  // The number of houses the country has. One house holds one citizen.
  shelter: number;
  hungry: boolean;
  food: number | null;
  storage: {materials: TribesCapacity; food: TribesCapacity} | null;
  elections: TribesElection[];
  members: TribesMember[];
  treasury: number | null;
  inventory: TribesInventory | null;
  // Goods set aside for the country's queued or running work, by item. Null for other countries.
  reserved?: TribesInventory | null;
}
export interface TribesPlot {
  id: number;
  x: number;
  y: number;
  terrain: string;
  tribe_id: number | null;
  price: number;
  country_code?: string | null;
  buildings: string[];
  // How many of the plot's tiles hold each resource. Sent only for the viewer's own country's plots.
  resources?: TribesInventory;
  claim_costs?: TribesInventory;
  settlement_seconds?: number;
  claim?: null | {id: number; tribe_id: number; user_id: number; start_at: string; end_at: string};
}
export interface TribesJob {
  id: number;
  user_id: number;
  tribe_id: number;
  kind: 'gather' | 'craft' | 'build' | 'settle' | 'upgrade';
  item: string;
  // The building a construction or upgrade works on
  building_id?: number;
  quantity: number;
  completed: number;
  expected_amount?: number;
  // The store this job delivers to is likely to be full for some of its output
  storage_warning?: boolean;
  // Some of that output is likely to be lost: for goods sent to the country, the worker's pack is likely to be full
  // as well. Left out by jobs queued before the server said.
  storage_loss?: boolean;
  // What a full warehouse or silo has passed on to the worker's own pack so far, and what fitted in neither
  output_to_pack?: number;
  output_lost?: number;
  speed_up_price?: number;
  plot_id: number | null;
  start_at: string;
  end_at: string;
  status: 'queued' | 'working' | 'completed' | 'cancelled';
  source: TribesAccount;
  // Null for buildings, weapons and defenses: they never enter a pack or warehouse.
  destination: TribesAccount | null;
}
export interface TribesUnit {
  id: number;
  tribe_id: number;
  controller_id: number | null;
  item: string;
  quantity: number;
  plot_id: number | null;
  target_id?: number | null;
  valid_target_ids: number[];
  x: number | null;
  y: number | null;
  size: number;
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
  unit_id?: number;
}
export interface TribesReaction {
  emoji: string;
  user_ids: number[];
}
// A picture of a chat message. Its size is known before it loads, so the page keeps room for it.
export interface TribesMessageImage {
  id: number;
  // Empty while the picture belongs to a message whose sending began on an earlier visit
  image: string;
  width: number;
  height: number;
}
// Who pinned a message to the top of its conversation, and when
export interface TribesPin {
  at: string;
  user_id: number;
  username: string;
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
  // The pictures sent with the message, in the order they are shown
  images?: TribesMessageImage[];
  // Set while the message is pinned. Everyone in the conversation sees the same pins.
  pinned?: TribesPin | null;
}
export interface TribesAttack {
  unit_id: number;
  tribe_id: number;
  target_id: number;
  controller_id: number | null;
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
    land: Record<string, {resource: string; price: number}>;
    recipes: Record<string, {inputs: TribesInventory; seconds: number; facility: string | null}>;
    units: Record<string, {damage: number; range: number; size: number; sea: boolean}>;
    defenses: Record<string, number>;
    // Tiles along each side of a defense's footprint. A defense missing from it covers 2 × 2.
    defense_sizes?: Record<string, number>;
    buildings: Record<string, {resource: string | null; size: number}>;
    items: string[];
    trade_items: string[];
    market_items?: string[];
    queue_seconds: number;
    tile_size: number;
    max_building_level: number;
    food_items: string[];
    immigration_per_member: number;
    food_per_member_day: number;
    currency: string;
    gather_rate: number;
    // The emoji a player can put on a chat message
    reactions?: string[];
    // The most pictures one chat message can show. A server that leaves it out takes no pictures.
    message_images?: number;
    // The most messages one conversation can keep pinned. A server that leaves it out has no pins.
    pinned_messages?: number;
  };
  viewer: null | {
    id: number;
    username: string;
    avatar?: string | null;
    tribe_id: number | null;
    is_participant: boolean;
    wallet_balance: number;
    inventory: TribesInventory;
    production: TribesInventory;
    // Goods set aside for the viewer's own queued or running work, by item
    reserved?: TribesInventory;
    storage: TribesCapacity;
  };
  applications: TribesApplication[];
  tribes: Tribe[];
  plots: TribesPlot[];
  jobs: TribesJob[];
  units: TribesUnit[];
  listings: TribesListing[];
  messages: TribesMessage[];
  // Every pinned message of the viewer's conversations. `messages` holds the latest ones only.
  pinned_messages?: TribesMessage[];
  activity_start_id?: number | null;
  activity: {
    id: number;
    tribe_id: number;
    user_id: number | null;
    username: string;
    avatar?: string | null;
    // What a player did, to be shown after their name, or a whole sentence when user_id is null
    text: string;
    // What the entry is about; 'tribe' is the country itself
    topic?: 'land' | 'market' | 'stores' | 'tribe' | 'work';
    created_at: string;
  }[];
  battle: null | {standings: TribesStanding[]; attacks: TribesAttack[]};
}
export type TribesAction = (action: string, data?: TribesActionData) => Promise<boolean>;
export type TribesEmblemUpload = (image: File) => Promise<boolean>;
// Stores one picture for a message that is about to be sent. When the picture is refused it throws an error whose
// message says why.
export type TribesMessageImageUpload = (image: File, signal?: AbortSignal) => Promise<TribesMessageImage>;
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
  uploadMessageImage?: TribesMessageImageUpload;
}

export interface TribesCapacity {
  used: number;
  capacity: number;
}
// Whether a transfer_items action would go through now. It never says how much room is left.
export interface TribesTransferCheck {
  ok: boolean;
  // Only the receiving pack, warehouse or silo lacks room
  full: boolean;
  detail: string | null;
}
// One piece of a member's unfinished work, with what stopping it gives back and what is lost with it
export interface TribesRemovalWork extends TribesJob {
  // The level a building stays at when its upgrade stops
  level?: number;
  // Materials from the member's own pack. Nobody gets them back.
  lost: TribesInventory;
  // What becomes of the thing being worked on: a site under construction is cleared, an upgraded building stays as it
  // is, a claimed plot stays unclaimed, and gathering or crafting simply stops
  outcome: 'claim_dropped' | 'site_cleared' | 'stopped' | 'upgrade_stopped';
  // Materials that go back to country storage
  returned: TribesInventory;
  // Claim TNB that goes back to the treasury
  returned_tnb: number;
}
// What removing a member would change now: the work that stops and the totals of what returns and what is lost
export interface TribesRemoval {
  detail: null;
  lost: TribesInventory;
  member: {id: number; username: string};
  ok: true;
  returned: TribesInventory;
  returned_tnb: number;
  // In the order it runs
  work: TribesRemovalWork[];
}
// Only the leader who can remove the member gets the answer. Anyone else gets the reason the removal is refused.
export type TribesRemovalCheck = TribesRemoval | {detail: string; ok: false};
interface TribesElectionTimes {
  id: number;
  opens_at: string;
  closes_at: string;
  // The viewer's own ballot. It is the only ballot anyone sees before voting closes.
  my_vote?: number | null;
}
export interface TribesOpenElection extends TribesElectionTimes {
  closed: false;
  winner_id?: null;
}
// Once voting closes, the server publishes every counted ballot and records how the leader was chosen
export interface TribesClosedElection extends TribesElectionTimes {
  closed: true;
  outcome: 'most_votes' | 'no_votes' | 'tie' | 'vacant';
  // The citizens who shared the most votes. When there are several, a random draw picked the winner.
  tied: number[];
  // Citizens' names when voting closed, by ID, so the result still reads after people move away
  usernames: Record<string, string>;
  votes: Record<string, number>;
  winner_id: number | null;
}
export type TribesElection = TribesClosedElection | TribesOpenElection;
export interface TribesApplication {
  id: number;
  user_id: number;
  username: string;
  // Sent while the request is pending, because the player may not be a citizen anywhere yet
  avatar?: string | null;
  tribe_id: number;
  inviter_id?: number | null;
  payer: 'personal' | 'tribe' | 'inviter';
  status: string;
  kind: 'application' | 'invitation';
  // The most that is charged until whoever pays agrees to more. Requests sent before fees were capped lack it.
  max_fee?: number;
  // When it was sent. Older requests lack it.
  created_at?: string;
  // Sent only to the leader answering an application the applicant pays: whether their wallet covers the fee now.
  // The balance itself stays private.
  can_pay?: boolean;
}
// A player found by username for an invitation. `reason` says why they cannot be invited now.
export interface TribesInviteCandidate {
  id: number;
  username: string;
  avatar: string | null;
  eligible: boolean;
  reason: string | null;
}
export interface TribesBuilding {
  id: number;
  item: string;
  x: number;
  y: number;
  size: number;
  level: number;
  stored?: number;
  capacity: number;
  rate: number;
  remaining_seconds?: number | null;
  status: string;
  job_id?: number | null;
}
export interface TribesPlotDetail {
  plot: Omit<TribesPlot, 'buildings' | 'price'>;
  tile_size: number;
  tiles: {x: number; y: number; terrain: string}[];
  buildings: TribesBuilding[];
}
