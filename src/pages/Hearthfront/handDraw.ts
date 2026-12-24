import type {CardData, Match} from './api';

/** The server appends draws; show the newest card first without changing state. */
export function newestHandFirst(hand: CardData[]): CardData[] {
  return [...hand].reverse();
}

export function roundDrawIds(previous: Match, next: Match): string[] {
  if (
    previous.id !== next.id ||
    previous.status !== 'active' ||
    next.status !== 'active' ||
    next.round !== previous.round + 1
  )
    return [];
  const before = previous.sides.player;
  const after = next.sides.player;
  const drawn = before.deck_count - after.deck_count;
  if (drawn <= 0) return [];
  const known = new Set(
    [...(before.hand || []), ...before.lanes, ...before.bench, ...(before.fallen || []), ...before.spent].flatMap(
      (card) => (card ? [card.id] : []),
    ),
  );
  const added = (after.hand || []).filter((card) => !known.has(card.id));
  // Only an actual deck draw qualifies, never a card returning from another zone.
  return added.length === drawn ? added.map((card) => card.id) : [];
}

/** A fresh mount has no queued arrival, even if it loads a recent round replay. */
export function createHandDrawTracker() {
  let latest: {matchId: string; round: number} | undefined;
  let pending: {matchId: string; round: number; ids: string[]} | undefined;
  return {
    receive(previous: Match, next: Match) {
      if (latest?.matchId === next.id && next.round <= latest.round) return;
      const ids = roundDrawIds(previous, next);
      if (!ids.length) return;
      latest = {matchId: next.id, round: next.round};
      pending = {...latest, ids};
    },
    reveal(match: Pick<Match, 'id' | 'round' | 'status'>, hand: CardData[]) {
      if (!pending || pending.matchId !== match.id || pending.round !== match.round || match.status !== 'active')
        return [];
      const visible = new Set(hand.map((card) => card.id));
      const ids = pending.ids.filter((id) => visible.has(id));
      pending.ids = pending.ids.filter((id) => !visible.has(id));
      return ids;
    },
  };
}
