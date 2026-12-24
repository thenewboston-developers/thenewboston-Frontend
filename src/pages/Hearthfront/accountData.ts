import type {CardData, DeckRefillNotice, Listing, Match, Me} from './api';

type Request = <T = any>(path: string) => Promise<T>;

/** thenewboston authenticates requests with the shared Bearer token. */
export async function loadInitialSession(request: Request): Promise<Me> {
  return request<Me>('me');
}

/** Keep optional screens off the first playable screen's critical path. */
export function loadAccountData(request: Request, session?: Me) {
  return {
    primary: Promise.all([
      session ? Promise.resolve(session) : request<Me>('me'),
      request<{cards: CardData[]; deck_refill?: DeckRefillNotice | null}>('collection'),
      request<{card_ids: string[]; deck_refill?: DeckRefillNotice | null}>('deck'),
      request<Match | null>('matches/current'),
    ]),
    secondary: Promise.all([
      request<{listings: Listing[]}>('listings'),
      request('wallet'),
      request<{matches: any[]}>('matches'),
    ]),
  };
}
