import {CometId, CometlineEntry, CometlineToday} from 'types/cometline';

import {GhostPlan} from './game/Ghost';
import {Flag} from './game/Scene';
import {PendingFlight} from './storage';

const MOST_GHOSTS = 3;

/** The flight to beat next: the one right above the visitor's best, or the last on the board for a newcomer. */
export const getRival = (today: CometlineToday, guest: PendingFlight | null): CometlineEntry | null => {
  if (today.you) return today.rival;
  const ahead = today.board.filter((entry) => entry.score >= (guest?.score ?? 0));
  return ahead[ahead.length - 1] ?? null;
};

/** Who flies along: the visitor's own best, the flight to beat next and the leader. */
export const getGhosts = (today: CometlineToday, guest: PendingFlight | null): GhostPlan[] => {
  const ghosts: GhostPlan[] = [];
  const mine = today.you?.taps ?? guest?.taps;
  if (mine) {
    const comet: CometId = today.you?.comet ?? 'first_light';
    ghosts.push({comet, name: 'Your best', taps: mine});
  }
  const listed = new Set([today.you?.user.id]);
  for (const entry of [getRival(today, guest), today.board[0]]) {
    if (entry && !listed.has(entry.user.id) && ghosts.length < MOST_GHOSTS) {
      listed.add(entry.user.id);
      ghosts.push({comet: entry.comet, name: entry.user.username, taps: entry.taps});
    }
  }
  return ghosts;
};

/** Where the best flights of today ended. */
export const getFlags = (today: CometlineToday): Omit<Flag, 'passed'>[] => {
  const {board, rival, you} = today;
  const entries = [...board, ...[rival, you].filter((entry): entry is CometlineEntry => !!entry)];
  const flags = new Map<number, Omit<Flag, 'passed'>>();
  entries.forEach(({end: [x, y], user}) => {
    const mine = user.id === you?.user.id;
    flags.set(user.id, {mine, name: mine ? 'Your best' : user.username, x, y});
  });
  return Array.from(flags.values());
};
