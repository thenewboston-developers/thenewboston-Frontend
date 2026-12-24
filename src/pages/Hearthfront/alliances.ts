import type {CardData, DeckRefillNotice, Match} from './api';

export function battleEndpoint(match: Pick<Match, 'id' | 'mode'>): string {
  return `${match.mode === 'war' ? 'war-battles' : 'matches'}/${encodeURIComponent(match.id)}`;
}

/** Countdown is presentation only; the server decides readiness and completion. */
export function timeRemaining(until: string | null | undefined, now = Date.now()): string {
  if (!until) return '—';
  const deadline = Date.parse(until);
  if (!Number.isFinite(deadline)) return '—';
  const seconds = Math.max(0, Math.ceil((deadline - now) / 1000));
  if (!seconds) return 'Updating…';
  if (seconds >= 3600) return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
  if (seconds >= 60) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${seconds}s`;
}

export function quantity(value: string): number | null {
  if (!/^\d+$/.test(value.trim())) return null;
  const amount = Number(value);
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null;
}

export interface WarMember {
  player_id: number;
  username: string;
  avatar_url?: string | null;
  eliminated: boolean;
  eliminated_at?: string | null;
  battle_id?: string | null;
  can_attack?: boolean;
}
export interface AllianceWar {
  id: string;
  status: 'active' | 'finished';
  attacker: {id: string; name: string};
  defender: {id: string; name: string};
  winner_alliance_id: string | null;
  finish_reason?: string;
  created_at: string;
  deadline: string;
  hard_deadline: string;
  finished_at?: string;
  teams: {alliance_id: string; name: string; members: WarMember[]}[];
  battles: {
    id: string;
    attacker_player_id: number;
    defender_player_id: number;
    status: string;
    winner_player_id: number | null;
    round: number;
  }[];
  current_battle_id?: string | null;
  can_attack: boolean;
  loot?: {
    coins?: number;
    materials?: Record<string, number>;
    items?: Record<string, number>;
    projects?: string[];
  } | null;
}

export interface Assets {
  coins: number;
  materials: Record<string, number>;
  items: Record<string, number>;
}
export interface Recipe {
  id: string;
  name: string;
  scope: 'personal' | 'alliance';
  output_definition_id: string;
  ingredients: Record<string, number>;
  required_balance: number;
  duration_seconds: number;
  unlock_description?: string;
  output?: Pick<CardData, 'name' | 'type' | 'description' | 'item_type' | 'amount' | 'play_cost'>;
}
export interface CraftProject {
  id: string;
  recipe_id: string;
  output_definition_id: string;
  progress_seconds: number;
  duration_seconds: number;
  remaining_seconds: number;
  status: string;
  paused_reason?: string | null;
  required_balance: number;
  created_at: string;
}
export interface MembershipRequest {
  can_rejoin: boolean;
  alliance_empty: boolean;
  id: string;
  alliance_id: string;
  alliance_name: string;
  username: string;
  kind: string;
  status: string;
  created_at: string;
}
export interface AllianceSummary {
  can_rejoin: boolean;
  id: string;
  name: string;
  description: string;
  emblem_url?: string | null;
  member_preview?: {
    player_id: number;
    username: string;
    avatar_url: string | null;
  }[];
  state: 'peaceful' | 'ready' | 'war';
  bank_coins: number;
  materials: Record<string, number>;
  items: Record<string, number>;
  member_count: number;
  peace_at: string | null;
  cooldown_until: string | null;
  active_war_id: string | null;
  forge_slots: number;
  minimum_bank: number;
  mine: boolean;
}
export interface AllianceDetail extends AllianceSummary {
  members: {
    player_id: number;
    username: string;
    joined_at: string;
    deck_size?: number;
    avatar_url?: string | null;
  }[];
  projects: CraftProject[];
  recipes: Recipe[];
  deck_refill?: DeckRefillNotice | null;
  current_deck_size?: number;
  events: {
    id: number;
    kind: string;
    message: string;
    data: unknown;
    actor: string | null;
    actor_id?: number | null;
    actor_avatar_url?: string | null;
    created_at: string;
  }[];
  requests?: MembershipRequest[];
  recent_wars?: {
    id: string;
    status: string;
    winner_alliance_id: string | null;
    finished_at: string | null;
  }[];
}
export interface AllianceOverview {
  player_id: number;
  alliances: AllianceSummary[];
  mine: AllianceDetail | null;
  invitations: MembershipRequest[];
  settings: {
    minimum_bank: number;
    forge_tiers: number[];
    ready_exit_seconds: number;
  };
}
export interface CraftingOverview {
  alliance_recipes?: Recipe[];
  alliance?: {
    id: string;
    name: string;
    state: string;
    bank_coins: number;
    materials: Record<string, number>;
    projects: CraftProject[];
    forge_slots: number;
  } | null;
  drop_rules?: {
    chance: number;
    quantity: number;
    weights: Record<string, number>;
  };
  readiness_guide?: string;
  materials: Record<string, number>;
  supplies: {id: string; name: string; price: number}[];
  recipes: Recipe[];
  projects: CraftProject[];
  account: {balance: number};
}

export function recipeBookPages(data: Pick<CraftingOverview, 'recipes' | 'alliance_recipes'>) {
  const shared = data.alliance_recipes ?? [];
  const thresholds = [...new Set(shared.map((recipe) => recipe.required_balance))].sort((a, b) => a - b);
  return [
    {
      title: 'Starter recipes',
      subtitle: 'Yours from the start',
      requiredBalance: 0,
      recipes: data.recipes,
    },
    ...thresholds.map((balance) => ({
      title: balance >= 3000 ? 'Grandmaster recipes' : balance >= 1000 ? 'Masterwork recipes' : 'The shared forge',
      subtitle: `Ready for war · ${balance.toLocaleString()} bank coins`,
      requiredBalance: balance,
      recipes: shared.filter((recipe) => recipe.required_balance === balance),
    })),
  ];
}

/** Bank balance funds recipe access; alliance stance still controls crafting. */
export function forgeTierProgress(balance: number, slotThresholds: number[], recipes: Recipe[]) {
  const thresholds = [...new Set([...slotThresholds, ...recipes.map((recipe) => recipe.required_balance)])]
    .filter((threshold) => threshold > 0)
    .sort((a, b) => a - b);
  const tiers = thresholds.map((threshold) => ({
    balance: threshold,
    slots: slotThresholds.filter((value) => value <= threshold).length,
    recipes: recipes.filter((recipe) => recipe.required_balance === threshold),
  }));
  const next = tiers.find((tier) => tier.balance > balance) ?? null;
  const target = next?.balance ?? tiers.at(-1)?.balance ?? 1;
  return {
    tiers,
    next,
    remaining: next ? Math.max(0, next.balance - balance) : 0,
    percent: Math.min(100, Math.max(0, (balance / target) * 100)),
  };
}

/** Shared recipes must never fall back to the personal crafting endpoint. */
export function recipeCraftTarget(recipe: Recipe, allianceId?: string) {
  if (recipe.scope === 'alliance') return allianceId ? `alliances/${encodeURIComponent(allianceId)}/craft` : null;
  return 'crafting/projects';
}

export function projectProgress(project: CraftProject, loadedAt: number, now: number) {
  const elapsed = project.status === 'active' && !project.paused_reason ? Math.max(0, (now - loadedAt) / 1000) : 0;
  const progress = Math.min(project.duration_seconds, Math.max(0, project.progress_seconds + elapsed));
  return {
    percent: project.duration_seconds > 0 ? (progress / project.duration_seconds) * 100 : 0,
    remaining: Math.max(0, Math.ceil(project.duration_seconds - progress)),
  };
}

/** A confirmed mutation stays successful even if the follow-up reads fail. */
export async function settleAllianceMutation<T>(
  mutate: () => Promise<T>,
  refresh: () => Promise<unknown>,
  onRefreshError: () => void,
): Promise<T> {
  const result = await mutate();
  try {
    await refresh();
  } catch {
    onRefreshError();
  }
  return result;
}
export function craftingBlock(
  recipe: Recipe,
  projects: CraftProject[],
  materials: Record<string, number>,
  balance: number,
  state?: string,
  slots = 1,
): string | null {
  if (recipe.scope === 'alliance' && state !== 'ready')
    return state === 'war' ? 'Forge paused during war' : 'Become Ready for war';
  if (balance < recipe.required_balance) return `Requires ${recipe.required_balance.toLocaleString()} bank coins`;
  if (projects.filter((p) => p.status === 'active').length >= slots)
    return recipe.scope === 'alliance' ? 'All forge slots are busy' : 'Finish your current project';
  if (Object.entries(recipe.ingredients).some(([id, amount]) => (materials[id] ?? 0) < amount))
    return 'More supplies needed';
  return null;
}

export function craftingDuration(seconds: number): string {
  const value = seconds >= 3600 ? seconds / 3600 : seconds >= 60 ? seconds / 60 : seconds;
  const unit = seconds >= 3600 ? 'hour' : seconds >= 60 ? 'minute' : 'second';
  return `${value} ${unit}${value === 1 ? '' : 's'}`;
}
