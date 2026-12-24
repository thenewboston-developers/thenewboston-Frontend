export interface BattleStats {
  wins: number;
  losses: number;
  draws: number;
  battles: number;
  /** Percentage from 0 to 100. */
  win_rate: number;
}

export interface PlayerSummary {
  username: string;
  avatar_url: string | null;
  fort_name: string;
  fort_image_url: string | null;
  account_number: string;
  balance: number;
  joined_at?: string;
  stats?: BattleStats;
  rank?: number;
}

export interface PublicProfile extends PlayerSummary {
  joined_at: string;
  stats: BattleStats;
  rank: number;
  crests?: import('./campaign').Crest[];
}

export interface CommunityPage<T> {
  results: T[];
  count: number;
  page: number;
  pages: number;
}

export interface PublicBattle {
  id: string;
  result: 'win' | 'loss' | 'draw';
  round: number;
  created_at: string;
  finished_at: string | null;
  opponent: string;
}

export interface PublicTransfer {
  id: string;
  direction: 'sent' | 'received';
  amount: number;
  fee: number;
  created_at: string | null;
  counterparty: {
    username: string | null;
    avatar_url: string | null;
    account_number: string;
  };
}

export const communityNumber = (value: number) => new Intl.NumberFormat('en-US').format(value);

export function communityDate(value: string | null, includeTime = false) {
  if (!value) return 'Date unavailable';
  const date = new Date(value);
  if (Number.isNaN(date.valueOf())) return 'Date unavailable';
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    ...(includeTime ? ({hour: 'numeric', minute: '2-digit'} as const) : {}),
  }).format(date);
}

export const communityWinRate = (stats: BattleStats) => (stats.battles ? `${Number(stats.win_rate.toFixed(1))}%` : '—');

export const communityError = (error: unknown) =>
  error instanceof Error ? error.message : 'Something went wrong. Please try again.';
