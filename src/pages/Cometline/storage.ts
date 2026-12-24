import {CometlineFlight} from 'types/cometline';

/** A finished flight the server does not have yet: a guest's best, or one that was lost on the way. */
export interface PendingFlight extends CometlineFlight {
  coins: number;
  score: number;
  stars: number;
  // The member who flew it. Nobody else on this computer may send it. A guest's flight goes to whoever signs in.
  user: number | null;
}

const STORAGE_KEY = 'thenewboston.cometline.pending';
const LIMIT = 10;

const isFlight = (entry: unknown): entry is PendingFlight => {
  const {request_id: id, sky, taps, user} = (entry || {}) as Partial<PendingFlight>;
  return (
    typeof id === 'string' &&
    typeof sky === 'string' &&
    Array.isArray(taps) &&
    (user === null || typeof user === 'number')
  );
};

export const getPendingFlights = (): PendingFlight[] => {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
    return Array.isArray(saved) ? saved.filter(isFlight) : [];
  } catch {
    return [];
  }
};

const save = (flights: PendingFlight[]) => {
  try {
    if (flights.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(flights.slice(-LIMIT)));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Without storage a flight lasts as long as its page
  }
};

/** A guest keeps only the best flight of the day, because that is the one worth signing in for. */
export const keepFlight = (flight: PendingFlight) => {
  const others = getPendingFlights().filter((entry) => entry.request_id !== flight.request_id);
  if (flight.user !== null) {
    save([...others, flight]);
    return;
  }
  const best = others.find((entry) => entry.user === null && entry.sky === flight.sky);
  if (best && best.score >= flight.score) return;
  save([...others.filter((entry) => entry.user !== null), flight]);
};

export const dropFlight = (requestId: string) => {
  save(getPendingFlights().filter((entry) => entry.request_id !== requestId));
};

export const getGuestBest = (sky: string): PendingFlight | null =>
  getPendingFlights().find((entry) => entry.user === null && entry.sky === sky) ?? null;
