// What a member has played, as their profile shows it

import {TribesCareerLevel, TribesCareerTotals} from 'types/tribes';

export interface GamingCountry {
  citizens: number;
  country_code: string;
  emblem_image: string | null;
  id: number;
  // Whether the member leads the country
  is_leader: boolean;
  name: string;
}

// Where the member's country stands among the countries of a tournament. Countries level on war score share a rank.
export interface GamingStanding {
  countries: number;
  rank: number;
  score: number;
  tied: boolean;
}

export interface GamingTournament {
  // The awards the member won, by key. They are only named once the tournament is over.
  awards: string[];
  // Null while the member has no country in the tournament
  country: GamingCountry | null;
  cover_image: string | null;
  ends_at: string;
  id: number;
  // Null before the tournament starts and for a member without a country
  standing: GamingStanding | null;
  starts_at: string;
  status: 'active' | 'finished' | 'upcoming';
  title: string;
}

export interface GamingTribes {
  // The level the member's career has reached and the totals behind it. Left out by a server that keeps no careers.
  career?: {level: TribesCareerLevel; totals: TribesCareerTotals};
  summary: {
    awards: number;
    // The best place the member's country took in a finished tournament
    best: {rank: number; tied: boolean} | null;
    entered: number;
    finished: number;
  };
  // Newest first
  tournaments: GamingTournament[];
}

// A member's finished matches of one board game
export interface GamingBoardGame {
  drawn: number;
  // TNB the game's rewards paid the member
  earned: number;
  game: string;
  last_played_at: string | null;
  lost: number;
  played: number;
  // Only Connect Five is rated
  rating: number | null;
  rating_rank: number | null;
  won: number;
}

export interface GamingMatch {
  finished_at: string;
  game: string;
  id: number;
  mode: string;
  // Null against the computer
  opponent: {avatar: string | null; id: number; username: string} | null;
  result: 'drawn' | 'lost' | 'won';
}

// The casino is told by rounds alone: what a member staked and won stays with them
export interface GamingCasinoGame {
  game: string;
  last_played_at: string | null;
  rounds: number;
}

export interface GamingPuzzle {
  completed_days: number;
  earned: number;
  game: string;
  last_played_at: string | null;
  perfect_days: number;
}

export interface UserGaming {
  casino: GamingCasinoGame[];
  // The most played first
  games: GamingBoardGame[];
  // Optional while older backend deployments are still serving profile records.
  puzzles?: GamingPuzzle[];
  // The matches finished last, newest first
  recent: GamingMatch[];
  tribes: GamingTribes;
}
