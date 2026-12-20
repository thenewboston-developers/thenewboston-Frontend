import {getGameSlug} from 'constants/gameRoutes';
import {GamesHub, GamesHubMatch} from 'types/gamesHub';
import {getTimeAgo} from 'utils/dates';
import {RecentGame} from 'utils/recentGames';

import {BOARD_GAMES, CatalogGame, findGame} from '../catalog';

export interface JumpRow {
  action: string;
  badge?: {label: string; tone: 'calm' | 'go'};
  game: CatalogGame;
  key: string;
  note: string;
  path: string;
  // Why the row is here: a game waiting for the visitor, one they opened lately, or a suggestion
  source: 'pick' | 'recent' | 'resume';
}

// Quick to learn and quick to finish, so a first visit starts well
const FIRST_PICKS = ['dots_and_boxes', 'checkers', 'reversi', 'battleship'];

const matchRow = (match: GamesHubMatch, game: CatalogGame): JumpRow => {
  const opponent = match.opponent?.username;
  const slug = getGameSlug(match.game);
  const row = {
    game,
    key: `${match.game}:${match.status}:${match.id}`,
    path: match.game === 'texas_holdem' ? `/${slug}/table/${match.id}` : `/${slug}/matches/${match.id}`,
    source: 'resume' as const,
  };
  if (match.status === 'pending') {
    // Connect Five keeps an invitation on a page of its own until it is accepted
    const path = match.game === 'connect_five' ? `/${slug}/challenges/${match.id}` : row.path;
    if (!match.needs_response) {
      if (match.game === 'texas_holdem') return {...row, action: 'Open', note: 'Waiting for the first hand'};
      return {...row, action: 'View', note: `Waiting for ${opponent ?? 'your opponent'} to answer`, path};
    }
    return {
      ...row,
      action: 'Answer',
      badge: {label: 'Invitation', tone: 'go'},
      note: `${opponent ?? 'A member'} invited you to play`,
      path,
    };
  }
  if (match.game === 'texas_holdem') {
    return {
      ...row,
      action: 'Resume',
      badge: match.your_turn ? {label: 'Your move', tone: 'go'} : {label: 'In progress', tone: 'calm'},
      note: match.mode === 'computer' ? 'Against the computer' : 'Multiplayer table',
    };
  }
  if (match.your_turn) {
    const rival = match.mode === 'computer' ? 'the computer' : (opponent ?? 'a member');
    return {...row, action: 'Resume', badge: {label: 'Your move', tone: 'go'}, note: `Against ${rival}`};
  }
  return {
    ...row,
    action: 'Open',
    badge: {label: 'Their move', tone: 'calm'},
    note: `Against ${opponent ?? 'a member'}`,
  };
};

/** The games the visitor has open, the ones that wait for them first: their matches, then an unfinished casino game. */
export const getOpenGames = (hub: GamesHub | null): JumpRow[] => {
  const rows: JumpRow[] = [];
  for (const match of hub?.your_matches ?? []) {
    const game = findGame(match.game);
    if (game) rows.push(matchRow(match, game));
  }
  const casino = hub?.open_casino_game ? findGame(hub.open_casino_game) : undefined;
  if (casino) {
    rows.push({
      action: 'Resume',
      badge: {label: 'In progress', tone: 'calm'},
      game: casino,
      key: `casino:${casino.id}`,
      note: 'You left a game open',
      path: casino.path,
      source: 'resume',
    });
  }
  return rows;
};

/**
 * What the panel beside the billboard lists, most pressing first: the games the visitor has open, the games they
 * opened lately, and then suggestions. It always fills every row, so the panel has the same height before and after
 * the visitor's matches arrive.
 */
export const buildRows = (hub: GamesHub | null, recent: RecentGame[], limit: number): JumpRow[] => {
  const rows = getOpenGames(hub);
  const listed = new Set(rows.map(({game}) => game.id));

  const add = (row: JumpRow) => {
    listed.add(row.game.id);
    rows.push(row);
  };

  for (const entry of recent) {
    const game = findGame(entry.game);
    if (game && !listed.has(game.id)) {
      const played = getTimeAgo(entry.at);
      add({
        action: 'Play',
        game,
        key: `recent:${game.id}`,
        note: `Played ${played[0].toLowerCase()}${played.slice(1)}`,
        path: game.path,
        source: 'recent',
      });
    }
  }

  for (const game of [...FIRST_PICKS.map(findGame), ...BOARD_GAMES]) {
    if (game && !listed.has(game.id)) {
      add({action: 'Play', game, key: `pick:${game.id}`, note: game.category, path: game.path, source: 'pick'});
    }
  }

  return rows.slice(0, limit);
};
