import {GAMEPLAY_GAMES, GameplayGame} from 'utils/gameplayAnalytics';

const STORAGE_KEY = 'tnb-recent-games';
const LIMIT = 6;

export interface RecentGame {
  at: number;
  game: GameplayGame;
}

const isRecentGame = (entry: unknown): entry is RecentGame => {
  const {at, game} = (entry || {}) as Partial<RecentGame>;
  return typeof at === 'number' && Number.isFinite(at) && GAMEPLAY_GAMES.includes(game as GameplayGame);
};

/** The games this browser opened last, newest first. Nothing is kept anywhere but on the device. */
export const getRecentGames = (): RecentGame[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter(isRecentGame).slice(0, LIMIT) : [];
  } catch {
    // Without storage the Games page simply has nothing to resume
    return [];
  }
};

export const recordRecentGame = (game: GameplayGame, now = Date.now()): void => {
  try {
    const others = getRecentGames().filter((entry) => entry.game !== game);
    localStorage.setItem(STORAGE_KEY, JSON.stringify([{at: now, game}, ...others].slice(0, LIMIT)));
  } catch {
    // Storage is full or blocked: the visit still counts everywhere else
  }
};
