export type TribesWeaponCategory = 'ground' | 'artillery' | 'sea' | 'air' | 'missile';
export type TribesAccount = 'personal' | 'tribe';
export type TribesInventory = Record<string, number>;
// One line of a market order: how many to take from a listing, and where a bought weapon will stand
export interface TribesOrderLine {
  listing_id: number;
  plot_id?: number;
  tile_x?: number;
  tile_y?: number;
  quantity: number;
}
// One tile to build on, among several in one order
export interface TribesTileOrder {
  tile_x: number;
  tile_y: number;
}
// One weapon and the tile it moves to, among several in one order
export interface TribesMoveOrder extends TribesTileOrder {
  unit_id: number;
}
// One kind of goods a new job on the job board asks for, with the TNB it pays for all of them
export interface TribesContractOrder {
  item: string;
  quantity: number;
  reward: number;
}
export type TribesActionData = Record<
  string,
  string | number | null | number[] | TribesContractOrder[] | TribesMoveOrder[] | TribesOrderLine[] | TribesTileOrder[]
>;
export interface TribesTournament {
  cover_image?: string | null;
  id: number;
  title: string;
  max_players: number | null;
  player_count: number;
  is_participant: boolean;
  status: 'upcoming' | 'active' | 'finished';
  starts_at: string;
  ends_at: string;
}
export interface TribesMember {
  has_asset_access?: boolean;
  id: number;
  username: string;
  avatar?: string | null;
  // The TNB they hold now, as their profile shows it
  wallet_balance?: number;
  // The level their career has reached over all their tournaments. Left out by a server that keeps no careers.
  level?: number;
}
// Where a career stands: its level and title, and what the next level and the next title take
export interface TribesCareerLevel {
  // The XP at which the next level begins
  ceiling: number;
  // The XP at which this level began
  floor: number;
  level: number;
  // Null for a player who holds the last title
  next_title: {level: number; title: string; xp: number} | null;
  title: string;
  xp: number;
}
export type TribesCareerFigure = 'built' | 'crafted' | 'defense' | 'firepower' | 'gathered' | 'settled' | 'traded';
export type TribesCareerWork = 'building' | 'crafting' | 'gathering' | 'military' | 'settling';
export type TribesCareerSource = TribesCareerWork | 'awards' | 'finished' | 'placement';
// The sums of a career, or of the tournaments one ranking counts
export interface TribesCareerTotals extends Record<TribesCareerFigure, number> {
  awards: number;
  tournaments: number;
  wins: number;
  xp: number;
}
// What one finished tournament added to a career
export interface TribesCareerEntry {
  // The awards won or shared there, by key
  awards: string[];
  country: {country_code: string; id: number; is_leader: boolean; name: string};
  figures: Record<TribesCareerFigure, number>;
  // The level the tournament led to, and the one held before it
  level: number;
  level_before: number;
  // Whether the tournament brought a new title
  new_title: boolean;
  // Null for a country the final standings do not list
  standing: {countries: number; rank: number; score: number; tied: boolean} | null;
  title: string;
  tournament: {cover_image: string | null; ends_at: string; id: number; starts_at: string; title: string};
  // The country took first place ahead of at least one other
  won: boolean;
  // What the XP was earned for, and all of it
  xp: Record<TribesCareerSource | 'total', number>;
}
export interface TribesCareerRules {
  // What each award adds, as a percentage of the XP the player's own work earned in that tournament
  award_percent: number;
  finished: number;
  gather_minutes: number;
  // What a final place adds, as a percentage of the XP the player's own work earned in that tournament
  places: {percent: number; rank: number}[];
  settle_minutes: number;
  // The title held from each level on, and the XP at which that level begins
  titles: {level: number; title: string; xp: number}[];
  work_minutes_per_xp: number;
}
export interface TribesCareerPlayer {
  avatar: string | null;
  id: number;
  username: string;
}
// A player's whole career. It is public, as the results of a finished tournament are.
export interface TribesCareer {
  countries: {available: number; played: {country_code: string; name: string; tournaments: number}[]};
  // Newest first
  entries: TribesCareerEntry[];
  level: TribesCareerLevel;
  // Where the player stands among all players by XP. Null before their first finished tournament.
  place: {players: number; rank: number} | null;
  // The tournaments the player is in that have not ended: their XP is added when they do
  playing: {ends_at: string; id: number; starts_at: string; status: 'active' | 'upcoming'; title: string}[];
  rules: TribesCareerRules;
  totals: TribesCareerTotals;
  user: TribesCareerPlayer | null;
}
export type TribesLeaderboardPeriod = 'all' | 'recent';
export type TribesLeaderboardSort = TribesCareerFigure | 'awards' | 'tournaments' | 'wins' | 'xp';
export interface TribesLeaderboardRow extends TribesCareerTotals {
  // The level the player holds, whatever stretch of time the ranking counts
  level: {level: number; title: string};
  // Equal figures share a rank
  rank: number;
  user: TribesCareerPlayer | null;
}
export interface TribesLeaderboard {
  period: TribesLeaderboardPeriod;
  // How many players the ranking counts
  players: number;
  results: TribesLeaderboardRow[];
  sort: TribesLeaderboardSort;
  // The reader's own row, wherever they stand. Null for a guest and for a player with nothing to show.
  you: TribesLeaderboardRow | null;
}
// What a signed-in reader of a tournament is told about their career there
export interface TribesStateCareer {
  // What a citizen's work in a running tournament is worth so far. The bonuses are only known at the end.
  earned: Record<TribesCareerWork | 'total', number> | null;
  // What the tournament added, once it is over. Null for a reader who was no citizen there.
  entry: TribesCareerEntry | null;
  level: TribesCareerLevel;
}
export interface TribesResearch {
  school: {id: number; plot_id: number; level: number; status: string} | null;
  job: TribesJob | null;
  available: string[];
  requirements: Record<string, {level: number; ingredients_known: boolean; missing_prerequisites: string[]}>;
  next_upgrade: {level: number; inputs: TribesInventory; seconds: number} | null;
}
export interface Tribe {
  uranium_finds?: number;
  known_recipes?: string[];
  research?: TribesResearch;
  id: number;
  name: string;
  emblem: string;
  emblem_image?: string | null;
  color: string;
  description: string;
  motto: string;
  leader_id: number | null;
  country_code: string;
  // The number of physical houses. Membership is unlimited.
  shelter: number;
  hungry: boolean;
  food: number | null;
  storage: {materials: TribesCapacity; food: TribesCapacity} | null;
  elections: TribesElection[];
  // The country's votes to replace its leader between elections: the open one and the latest that ended, oldest
  // first. Sent only to the country's own citizens, and left out by a server that holds no such votes.
  overthrows?: TribesOverthrow[] | null;
  members: TribesMember[];
  treasury: number | null;
  inventory: TribesInventory | null;
  // Goods set aside for the country's queued or running work, by item. Null for other countries.
  reserved?: TribesInventory | null;
  // The plot the country's town stands on: its warehouse, food store, treasury, shipping depot, marketplace and town
  // hall. Chosen at kickoff, and it never changes.
  capital_id?: number | null;
  // The country's capital as a target: its town hall, where it stands and the health it has left. Every country's is
  // public. Null before kickoff, and left out by a server whose capitals cannot be attacked.
  capital?: TribesCapital | null;
  // Plots of land and sea the country holds, and units of goods it has produced since kickoff. They place countries
  // that are level on score. Left out by a server that does not count them, and `produced` by a tournament that
  // ended before goods were counted.
  territory?: number;
  produced?: number;
  // Where the country's one warehouse, food store, treasury, shipping depot, marketplace, town hall, furnace and
  // workshop stand. A furnace or workshop it has not built is null. A town building the game's server does not know
  // is null or left out. Sent only for the viewer's own country.
  sites?: Partial<Record<TribesSiteName, TribesSite | null>> | null;
  // What waits inside the country's production buildings to be collected. Sent only for the viewer's own country.
  output?: TribesOutput[] | null;
  // What the country's furnace, workshop and plants keep making by themselves. Sent only for the viewer's own
  // country, and left out by a server that has no standing work.
  orders?: TribesStandingOrder[] | null;
}
// A capital stands or falls with its town hall. Its health never comes back, and at zero it has fallen.
export interface TribesCapital {
  building_id: number;
  health: number;
  max_health: number;
  plot_id: number;
  // An attack is on its way to it
  targeted: boolean;
}
export type TribesSiteName =
  | 'food_store'
  | 'furnace'
  | 'marketplace'
  | 'shipping_depot'
  | 'town_hall'
  | 'treasury'
  | 'warehouse'
  | 'workshop'
  | 'school'
  | 'factory'
  | 'powder_mill'
  | 'shipyard'
  | 'smelter'
  | 'refinery'
  | 'chemical_plant'
  | 'airfield'
  | 'electronics_plant'
  | 'missile_works'
  | 'uranium_mill'
  | 'enrichment_plant';
// The country stores goods are collected into: food goes to the food store and everything else to the warehouse
export type TribesStore = 'food_store' | 'warehouse';
export interface TribesSite {
  id: number;
  plot_id: number;
  x: number;
  y: number;
  level: number;
  status: string;
}
// One production building and what it holds. A building that holds its capacity has stopped.
export interface TribesOutput {
  id: number;
  plot_id: number;
  // The building, such as a lumber camp, and the resource it makes
  item: string;
  resource: string;
  store: TribesStore;
  stored: number;
  capacity: number;
  level?: number;
  // What it makes an hour right now: nothing while it is full, wrecked or out of ground
  rate?: number;
  // How many tiles of its ground it works, of the tiles within its reach. Null where buildings do not work tiles.
  worked?: number | null;
  work_area?: number | null;
  // A wagon yard's wagons bring what it makes to the warehouse or the food store, so nobody has to collect it
  hauled?: boolean;
}
// What a furnace, workshop or plant keeps making by itself, one at a time, out of the warehouse. It rests once the
// warehouse holds `keep` of it, and waits while a material is missing.
export interface TribesStandingWork {
  item: string;
  keep: number;
  // How many of the item the warehouse holds now
  held: number;
  state: 'kept' | 'waiting' | 'working';
  // What the warehouse is short of for the next one, while it waits
  missing: TribesInventory;
  seconds_each: number;
  // Seconds of work done on the one under way
  progress: number;
  // How many it has made since it was told to
  made: number;
  user_id: number;
}
export interface TribesStandingOrder extends TribesStandingWork {
  building_id: number;
  plot_id: number;
  // The building doing the work, such as a furnace
  building: string;
  level: number;
}
// What a plot holds of this resource, for a citizen deciding where to gather. Private to citizens of its country.
export interface TribesChance {
  chance_based?: boolean;
  chance_per_hour?: number;
  base_chance_per_hour?: number;
  empty_hours?: number;
  expected_hours?: number;
}
export interface TribesGathering extends TribesChance {
  remaining: number;
  renewable: boolean;
  // Other citizens and production buildings currently drawing on the plot's same supply.
  workers: number;
  buildings: number;
  // A one-hour gather starting now, using the viewer's current tools and pack space. Not a forecast for queued work.
  estimated_hour_yield: number;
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
  // How many of the plot's tiles hold each resource. Public for every plot; an older server sends it only for the
  // viewer's own country's plots.
  resources?: TribesInventory;
  gathering?: Record<string, TribesGathering>;
  claim_costs?: TribesInventory;
  settlement_seconds?: number;
  claim?: null | {id: number; tribe_id: number; user_id: number; start_at: string; end_at: string};
}
export interface TribesJob extends TribesChance {
  planned_duration_seconds?: number;
  id: number;
  user_id: number;
  tribe_id: number;
  kind: 'gather' | 'craft' | 'build' | 'settle' | 'upgrade' | 'repair' | 'rearm' | 'research';
  item: string;
  // The building, defense or weapon a construction or upgrade works on
  building_id?: number;
  // The furnace or workshop a craft is worked at. Crafts done by hand have none.
  facility_id?: number;
  quantity: number;
  completed: number;
  expected_amount?: number;
  // How long each item of a craft takes: the pace of the furnace when the work was queued, or the recipe's time
  seconds_each?: number;
  // Set on a gather that ended early because the gatherer's pack had no room. It keeps what it gathered, counts as
  // completed and does not resume.
  stopped?: 'pack_full';
  // What cancelling the work now gives back: the unused materials, to its `source`, and a land claim's TNB, to the
  // treasury. Sent only for the viewer's own unfinished work, as nobody else can cancel it.
  refund?: {items: TribesInventory; tnb: number};
  speed_up_price?: number;
  // Where the work happens: the plot gathered from or built on, or the plot of the furnace or workshop. Null for
  // crafts done by hand.
  plot_id: number | null;
  start_at: string;
  end_at: string;
  status: 'queued' | 'working' | 'completed' | 'cancelled';
  source: TribesAccount;
  // Gathered goods go to the gatherer's pack, and crafted goods go back to where their materials came from. Null
  // for buildings, weapons and defenses, which never enter a pack or store.
  destination: TribesAccount | null;
}
// A finished weapon or defense. It stands on the tile it was built on and belongs to its country.
export interface TribesUnit extends TribesHealth {
  id: number;
  tribe_id: number;
  controller_id: number | null;
  item: string;
  quantity: number;
  plot_id: number;
  x: number;
  y: number;
  size: number;
  // The sell listing of a weapon on the market. It stays where it stands until it is bought or the listing is
  // cancelled.
  listing_id?: number;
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
// One kind of goods a job on the job board asks for. `reward` is the TNB it pays for all of them, `delivered` how
// many have arrived and `paid` what those earned.
export interface TribesContractLine {
  delivered: number;
  item: string;
  paid: number;
  quantity: number;
  reward: number;
}
// Everything one player delivered of one kind of goods for a job, from their own pack (`personal`) or their country's
// stores (`tribe`), and the TNB it earned
export interface TribesContractSupplier {
  account: TribesAccount;
  avatar: string | null;
  item: string;
  paid: number;
  quantity: number;
  tribe_id: number;
  user_id: number;
  username: string;
}
// A job on the job board: goods a player (`personal`) or a country (`tribe`) asks for, and the TNB set aside to pay for
// them. `reward` and `paid` are the totals of its lines. A job that closed before everything arrived gave back
// `refunded` TNB.
export interface TribesContract {
  account: TribesAccount;
  avatar: string | null;
  closed_at: string | null;
  created_at: string;
  id: number;
  lines: TribesContractLine[];
  paid: number;
  refunded: number;
  reward: number;
  status: 'cancelled' | 'completed' | 'ended' | 'open';
  suppliers: TribesContractSupplier[];
  title: string;
  tribe_id: number;
  user_id: number;
  username: string;
}
// One side of a filled listing in the public trade log. `account` says whose goods and TNB moved: the player's own
// (`personal`) or their country's (`tribe`). A country's side names the citizen who filled or listed it when that is
// known; trades made before the log existed do not name the citizen behind a country's own listing.
export interface TribesTradeSide {
  account: TribesAccount;
  avatar: string | null;
  tribe_id: number | null;
  user_id: number | null;
  username: string | null;
}
export interface TribesTrade {
  buyer: TribesTradeSide | null;
  created_at: string;
  id: number;
  item: string;
  // TNB for each one, and for all of them
  price: number;
  quantity: number;
  // Null when the goods came from the opening market
  seller: TribesTradeSide | null;
  total: number;
}
export interface TribesTradesPage {
  // Trades in the whole tournament and the TNB they moved
  count: number;
  next_before: number | null;
  results: TribesTrade[];
  volume: number;
}
// One span of a good's price history: when it began in seconds since 1970, the price of its first trade, its highest
// and lowest, the price of its last trade, the units traded and the TNB they moved
export type TribesPriceCandle = [number, number, number, number, number, number, number];
export interface TribesPriceTotals {
  // Null when nothing was traded
  high: number | null;
  low: number | null;
  quantity: number;
  trades: number;
  volume: number;
}
export interface TribesPriceItem {
  // What the reference price is: the last trade a day before, or the good's first trade when it is newer than that
  basis: 'day' | 'first';
  // Only the spans in which the good was traded, oldest first
  candles: TribesPriceCandle[];
  // The last price less the reference price
  change: number;
  // The last 24 hours
  day: TribesPriceTotals;
  high: number;
  item: string;
  last: number;
  last_at: string;
  low: number;
  quantity: number;
  reference: number;
  trades: number;
  volume: number;
}
// What every good on a tournament's market last sold for and how its price has moved
export interface TribesPriceBoard {
  // The moment the prices are told for: now, or the end of a tournament that is over
  as_of: string;
  // How long one span of the history is, in seconds
  interval: number;
  // Every good that has been traded, by name
  items: TribesPriceItem[];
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
// Health and recovery are priced by the server. Construction and protected buildings have no health.
export interface TribesHealth {
  health?: number | null;
  max_health?: number | null;
  armed?: boolean | null;
  targetable?: boolean;
  targeted?: boolean;
  recovery_job_id?: number | null;
  repair?: {inputs: TribesInventory; seconds: number} | null;
  rearm?: {inputs: TribesInventory; seconds: number} | null;
}
export interface TribesAttackForecast {
  nuclear?: boolean;
  targets?: {id: number; item: string; health: number; damage: number; remaining: number}[];
  target_id: number;
  target_plot_id: number;
  target_tribe_id: number;
  target_item: string;
  distance: number;
  lands_at: string;
  sent: number;
  stopped: number;
  landed: number;
  wasted: number;
  score: number;
  defenses: {id: number; item: string; health: number; damage: number; remaining: number}[];
  target_health: number;
  target_remaining: number;
  ammunition: TribesInventory;
}
export interface TribesFlight {
  id: number;
  attacker_id: number;
  target_tribe_id: number;
  target_id: number;
  target_plot_id: number;
  target_item: string;
  launched_at: string;
  lands_at: string;
  status: 'in_flight' | 'landed';
  weapons: {id: number; item: string; plot_id: number; damage: number}[];
  sent: number;
  forecast: TribesAttackForecast;
  result: TribesAttackForecast | null;
}
// Only archived battle reports contain these entries. Live attacks are TribesFlight records.
interface TribesAttack {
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
  // What places countries that are level on score: plots the country holds, then units of goods produced. Left out
  // of results that were settled before these placed anyone.
  territory?: number;
  production?: number;
  // What placed this country among those with its score: the first figure that told it apart from all of them, or
  // `tied` when it shares its place. Null when no other country has its score.
  decided_by?: 'production' | 'territory' | 'tied' | null;
}
// One citizen's place in an award
export interface TribesAwardRow {
  rank: number;
  tribe_id: number;
  user_id: number;
  value: number;
}
// One of a finished tournament's awards for its citizens, as the reader sees it
export interface TribesAward {
  key: string;
  // The first three places, ten citizens at most. Equal figures share a place.
  leaders: TribesAwardRow[];
  // How many citizens share first place
  winners: number;
  // How many citizens have a figure above zero
  contenders: number;
  // The reader's own figure and place. Null for a reader who is a citizen of no country.
  you: {rank: number | null; value: number} | null;
}
// What the player has not read in their country's chat. `latest_message_id` is the newest message somebody else
// wrote in it, and `first_unread_id` the first one the player has not read, null with nothing unread.
export interface TribesChatUnread {
  first_unread_id?: number | null;
  latest_message_id: number;
  unread_count: number;
}
// The same for the letters one other country sent the player's country
export interface TribesDiplomacyUnread extends TribesChatUnread {
  tribe_id: number;
}
export interface TribesState {
  // Left out by a server that does not count the country chat, null for a player without a country
  chat_unread?: TribesChatUnread | null;
  diplomacy_unread?: TribesDiplomacyUnread[];
  tournament: TribesTournament;
  server_time: string;
  catalog: {
    land: Record<string, {resource: string; price: number}>;
    recipes: Record<
      string,
      {inputs: TribesInventory; seconds: number; facility: string | null; research_level?: number}
    >;
    units: Record<
      string,
      {
        damage: number;
        range: number;
        size: number;
        sea: boolean;
        category?: TribesWeaponCategory;
        fire?: boolean;
        nuclear?: boolean;
        unlimited_range?: boolean;
      }
    >;
    defense_categories?: Record<string, TribesWeaponCategory[]>;
    burns?: string[];
    fallout_shelters?: string[];
    resource_research_levels?: Record<string, number>;
    research_levels?: string[];
    research_seconds?: number[];
    defenses: Record<string, number>;
    // Tiles along each side of a defense's footprint. A defense missing from it covers 2 × 2.
    defense_sizes?: Record<string, number>;
    buildings: Record<
      string,
      {resource: string | null; size: number; max_level?: number; upgrades_from?: string; coast_only?: boolean}
    >;
    // The buildings iron ingots and tools are made at. A country has at most one of each.
    facilities?: string[];
    // The buildings whose level sets how fast the work there goes: one of level 2 takes half the recipe's time
    faster_by_level?: string[];
    // What each furnace, workshop or plant can be told to keep making by itself
    standing_orders?: Record<string, string[]>;
    // How many tiles past its walls a production building works, and what one worked tile gives an hour at average
    // richness and level one. Null in a tournament where a building makes the same wherever on its ground it stands.
    work_reach?: number | null;
    tile_yield?: number | null;
    // How many tiles past its walls a level-one wagon yard reaches. Each level after the first reaches one further.
    haul_reach?: number;
    // The buildings every country has one of on its capital from kickoff. They cannot be built or demolished.
    town?: string[];
    // The town buildings that have a single level, so they are never upgraded
    unlevelled?: string[];
    // The building every country's capital stands or falls with, and the health it has from kickoff. Left out by a
    // server whose capitals cannot be attacked.
    capital?: {health: number; item: string};
    // What each level of a warehouse or food store holds
    store_room?: Record<TribesStore, number>;
    // A food store's first level holds this much for each citizen the country began with, when that is more
    food_room_per_founder?: number;
    items: string[];
    trade_items: string[];
    // What can be listed for sale: goods and weapons. A defense never leaves its tile, so it is not sold.
    market_items?: string[];
    // The limits of the job board: kinds of goods in one job, open jobs per player, and the length of a job's name
    contracts?: {max_lines: number; max_open: number; title_length: number};
    // The most things one order can build, cancel, move or demolish together. A server that leaves it out takes them
    // one at a time.
    bulk_limit?: number;
    queue_seconds: number;
    tile_size: number;
    max_building_level: number;
    // What a pack holds at level one and what each further level adds, the highest level a pack reaches, and what an
    // upgrade costs for each level the pack already has. A server that leaves these out has packs that do not grow.
    pack_capacity?: number;
    pack_level_room?: number;
    max_pack_level?: number;
    pack_upgrade?: TribesInventory;
    food_items: string[];
    immigration_per_member?: number;
    food_per_member_day: number;
    currency: string;
    gather_rate: number;
    // The tournament's own settings. `overthrow_seconds` is how long a vote to replace a leader stays open.
    balance?: {overthrow_seconds?: number; research_seconds?: number[]; school_costs?: Record<string, TribesInventory>};
    // The emoji a player can put on a chat message
    reactions?: string[];
    // The most pictures one chat message can show. A server that leaves it out takes no pictures.
    message_images?: number;
    // The most messages one conversation can keep pinned. A server that leaves it out has no pins.
    pinned_messages?: number;
  };
  viewer: null | {
    has_asset_access?: boolean;
    id: number;
    username: string;
    avatar?: string | null;
    tribe_id: number | null;
    is_participant: boolean;
    wallet_balance: number;
    inventory: TribesInventory;
    production: TribesInventory;
    // The level of the viewer's own pack. It goes with them from country to country.
    pack_level?: number;
    // Goods set aside for the viewer's own queued or running work, by item
    reserved?: TribesInventory;
    storage: TribesCapacity;
    // Until when the viewer cannot call a vote to replace the leader, after one of theirs was turned down
    overthrow_wait_until?: string | null;
  };
  applications: TribesApplication[];
  tribes: Tribe[];
  plots: TribesPlot[];
  jobs: TribesJob[];
  units: TribesUnit[];
  listings: TribesListing[];
  // The job board: every open job and the latest that closed. Left out by a server without one.
  contracts?: TribesContract[];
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
  nuclear_projects?: {
    id: number;
    tribe_id: number;
    item: string;
    plot_id: number | null;
    start_at: string;
    end_at: string;
    status: string;
  }[];
  attacks?: TribesFlight[];
  standings?: TribesStanding[];
  battle: null | {standings: TribesStanding[]; attacks: TribesAttack[]};
  // The awards for citizens. Empty until the tournament is finished, and a server that leaves them out gives none.
  awards?: TribesAward[];
  // The reader's career. Null for a guest, and left out by a server that keeps no careers.
  career?: TribesStateCareer | null;
  // Sent only in the answer to an action, where the snapshot alone would not say what it did: after a collection, what
  // moved into the store, what stayed in the buildings and why
  notice?: string;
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
  // Only the receiving pack, warehouse or food store lacks room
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
  open_citizenship?: boolean;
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
  outcome: 'incumbent' | 'most_votes' | 'no_votes' | 'tie' | 'vacant';
  // The citizens who shared the most votes. When there are several, a random draw picked the winner.
  tied: number[];
  // Citizens' names when voting closed, by ID, so the result still reads after people move away
  usernames: Record<string, string>;
  votes: Record<string, number>;
  winner_id: number | null;
}
export type TribesElection = TribesClosedElection | TribesOpenElection;
export type TribesOverthrowChoice = 'against' | 'for';
// A vote to put another citizen in the leader's place between elections. It ends the moment it is decided: more than
// half of the citizens for it replaces the leader, and half or more against it keeps them.
interface TribesOverthrowCount {
  id: number;
  // The citizen who called the vote, the leader it would replace and the citizen it would make leader
  proposer_id: number;
  leader_id: number;
  candidate_id: number;
  opened_at: string;
  closes_at: string;
  // Their names, and once the vote has ended every citizen's name as it was then
  usernames: Record<string, string>;
  // Citizens for it and against it, and how many citizens there are. Kept as they stood when the vote ended.
  in_favor: number;
  against: number;
  members: number;
  // How many citizens in favor replace the leader: more than half of them
  needed: number;
  // The viewer's own vote. While the vote is open nobody is sent anyone else's.
  my_vote?: TribesOverthrowChoice | null;
}
export interface TribesOpenOverthrow extends TribesOverthrowCount {
  closed_at: null;
  status: 'open';
}
// `rejected`: half or more voted against it. `superseded`: a scheduled election closed first. `candidate_left`: the
// proposed leader left the country.
export interface TribesClosedOverthrow extends TribesOverthrowCount {
  closed_at: string;
  status: 'candidate_left' | 'expired' | 'passed' | 'rejected' | 'superseded';
  // Every vote, public to the country's citizens once it has ended
  votes: Record<string, TribesOverthrowChoice>;
}
export type TribesOverthrow = TribesClosedOverthrow | TribesOpenOverthrow;
export interface TribesApplication {
  id: number;
  user_id: number;
  username: string;
  // Sent while the request is pending, because the player may not be a citizen anywhere yet
  avatar?: string | null;
  tribe_id: number;
  inviter_id?: number | null;
  payer?: 'personal' | 'tribe' | 'inviter';
  status: string;
  kind: 'application' | 'invitation';
  // Legacy invitations may still report the old fee. Joining is always free.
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
export interface TribesBuilding extends TribesHealth, TribesChance {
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
  // A production building works the tiles of its own ground within a tile of its walls: how many it works, how many
  // lie within its reach, and which they are, as [x, y] pairs. Left out where buildings do not work tiles.
  worked?: number;
  work_area?: number;
  tiles?: [number, number][];
  // A wagon yard's wagons bring in what this production building makes. Told to its own country only.
  hauled?: boolean;
  // What a furnace, workshop or plant keeps making by itself. Told to its own country only.
  order?: TribesStandingWork | null;
}
// What a plot's ground holds of one resource. A plot holds one amount of each resource found on it, which every
// gatherer on the plot and every production building on that resource's ground draws on.
export interface TribesSupply extends TribesChance {
  resource: string;
  remaining: number;
  // What the ground began with, which is also the most it can hold
  capacity: number;
  // Timber, wheat, hides and fish grow back. Stone, iron ore, coal and oil are a fixed amount.
  renewable: boolean;
  // How much it gains an hour while it is below its capacity. 0 for a fixed amount.
  regrowth: number;
  // How much is taken out of it an hour right now, by gatherers and buildings together
  draw: number;
  // The citizens gathering it now
  gatherers: number[];
  // The buildings producing from it now. One that is full has stopped and is not counted.
  buildings: number;
  // What one tile of this ground gives a level-one building an hour. Null where buildings do not work tiles.
  tile_yield?: number | null;
}
export interface TribesPlotDetail {
  plot: Omit<TribesPlot, 'buildings' | 'price'>;
  tile_size: number;
  tiles: {x: number; y: number; terrain: string}[];
  buildings: TribesBuilding[];
  // What lies in the ground, one entry for each resource. Sent only to citizens of the country that holds the plot;
  // null for everyone else, and left out by a server that does not tell it yet.
  supplies?: TribesSupply[] | null;
  // The parts of the plot the country's wagons reach, as rectangles of tiles. Sent only to citizens of the country
  // that holds the plot.
  hauling?: {x: number; y: number; width: number; height: number}[] | null;
  // How many tiles past its walls a production building works. Null where a building makes the same wherever on its
  // ground it stands, as in tournaments that began before buildings worked tiles.
  work_reach?: number | null;
}
