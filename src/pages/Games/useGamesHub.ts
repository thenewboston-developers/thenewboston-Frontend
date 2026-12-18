import {useEffect, useState} from 'react';

import {getGamesHub} from 'api/gamesHub';
import {useIsAuthenticated} from 'hooks';
import {GamesHub} from 'types/gamesHub';

// A visitor who comes back to the tab after this long sees their matches as they stand now
const STALE_AFTER = 60000;

const useGamesHub = () => {
  const [failed, setFailed] = useState(false);
  const [hub, setHub] = useState<GamesHub | null>(null);
  const isAuthenticated = useIsAuthenticated();

  useEffect(() => {
    const controller = new AbortController();
    let lastRead = 0;

    const load = async () => {
      lastRead = Date.now();
      try {
        const data = await getGamesHub(controller.signal);
        if (controller.signal.aborted) return;
        setHub(data);
        setFailed(false);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastRead > STALE_AFTER) load();
    };

    load();
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      controller.abort();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isAuthenticated]);

  return {failed, hub};
};

export default useGamesHub;
