import {useEffect, useState} from 'react';

import {getUserGaming} from 'api/gaming';
import {UserGaming} from 'types';

// How long a record that was just read is shown again without asking for it
const FRESH_TIME = 30000;

interface Entry {
  gaming: UserGaming;
  readAt: number;
}

// The profile shows a member's games twice, in the line under their name and in the Games tab. Both read the record
// here, so one request serves them, and a profile that is opened again shows what it last showed at once.
const cache = new Map<number, Entry>();
const requests = new Map<number, Promise<UserGaming>>();

export const clearGamingCache = () => {
  cache.clear();
  requests.clear();
};

const readGaming = (userId: number): Promise<UserGaming> => {
  const entry = cache.get(userId);
  if (entry && Date.now() - entry.readAt < FRESH_TIME) return Promise.resolve(entry.gaming);

  const pending = requests.get(userId);
  if (pending) return pending;

  const request = getUserGaming(userId)
    .then((gaming) => {
      cache.set(userId, {gaming, readAt: Date.now()});
      return gaming;
    })
    .finally(() => requests.delete(userId));
  requests.set(userId, request);
  return request;
};

export interface Gaming {
  // The record could not be read, and there is none from before to show
  failed: boolean;
  // Null until the record arrives
  gaming: UserGaming | null;
  onRetry: () => void;
}

const useGaming = (userId: number | null): Gaming => {
  const [attempt, setAttempt] = useState(0);
  const [failedId, setFailedId] = useState<number | null>(null);
  const [, setReadCount] = useState(0);
  const gaming = userId ? (cache.get(userId)?.gaming ?? null) : null;

  useEffect(() => {
    if (!userId) return;

    let isCurrent = true;

    (async () => {
      try {
        await readGaming(userId);
        if (!isCurrent) return;

        setFailedId(null);
        // The record lives in the cache, so the page is drawn again to pick it up
        setReadCount((count) => count + 1);
      } catch (error) {
        if (isCurrent) setFailedId(userId);
      }
    })();

    return () => {
      isCurrent = false;
    };
  }, [attempt, userId]);

  const handleRetry = () => {
    setFailedId(null);
    setAttempt((count) => count + 1);
  };

  return {failed: failedId === userId && !gaming, gaming, onRetry: handleRetry};
};

export default useGaming;
