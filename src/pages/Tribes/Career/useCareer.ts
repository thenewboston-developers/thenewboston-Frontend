import {useCallback, useEffect, useState} from 'react';

import {getTribesCareer, getTribesLeaderboard} from 'api/tribes';
import {TribesCareer, TribesLeaderboard, TribesLeaderboardPeriod, TribesLeaderboardSort} from 'types/tribes';

export interface Loaded<T> {
  data: T | null;
  // What went wrong, in words a player can act on
  error: string | null;
  loading: boolean;
  // Whether the player asked for does not exist
  missing: boolean;
  retry: () => void;
}

const useLoaded = <T>(load: ((signal: AbortSignal) => Promise<T>) | null, failure: string): Loaded<T> => {
  const [attempt, setAttempt] = useState(0);
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!load);
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    if (!load) {
      setData(null);
      setError(null);
      setLoading(false);
      setMissing(false);
      return undefined;
    }
    const controller = new AbortController();
    setError(null);
    setLoading(true);
    setMissing(false);
    load(controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((reason) => {
        if (controller.signal.aborted) return;
        // Read from the answer itself, so the lobby needs no HTTP library to tell a missing player from a failure
        if ((reason as {response?: {status?: number}} | null)?.response?.status === 404) setMissing(true);
        else setError(failure);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [attempt, failure, load]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);
  return {data, error, loading, missing, retry};
};

// A player's career. `userId` undefined reads the signed-in player's own; `enabled` false reads nothing.
export const useCareer = (userId: number | undefined, enabled = true): Loaded<TribesCareer> => {
  const load = useCallback((signal: AbortSignal) => getTribesCareer(userId, signal), [userId]);
  return useLoaded(enabled ? load : null, 'The career could not be loaded. Check your connection and try again.');
};

// The ranking of all players. `viewerId` is only here so the ranking is read again when the reader signs in or out.
export const useLeaderboard = (
  period: TribesLeaderboardPeriod,
  sort: TribesLeaderboardSort,
  limit: number,
  viewerId?: number | null,
): Loaded<TribesLeaderboard> => {
  const load = useCallback(
    (signal: AbortSignal) => getTribesLeaderboard({limit, period, sort}, signal),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [limit, period, sort, viewerId],
  );
  return useLoaded(load, 'The leaderboard could not be loaded. Check your connection and try again.');
};
