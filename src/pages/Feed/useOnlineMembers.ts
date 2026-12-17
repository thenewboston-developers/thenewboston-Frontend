import {useCallback, useEffect, useRef, useState} from 'react';

import {getOnlineMembers, OnlineMembers} from 'api/userSearch';

// The most the API returns at once
const PAGE_SIZE = 100;
const REFRESH_INTERVAL = 45000;

const useOnlineMembers = (enabled: boolean) => {
  const [failed, setFailed] = useState(false);
  const [online, setOnline] = useState<OnlineMembers | null>(null);
  const controller = useRef<AbortController | null>(null);

  const load = useCallback(async () => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setFailed(false);

    try {
      const page = await getOnlineMembers(PAGE_SIZE, request.signal);
      if (!request.signal.aborted) setOnline(page);
    } catch {
      // The last list is still a good guess, so a failure only matters without one
      if (!request.signal.aborted) setFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const refresh = () => {
      if (!document.hidden) load();
    };
    const timer = window.setInterval(refresh, REFRESH_INTERVAL);

    load();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.current?.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [enabled, load]);

  return {count: online?.count ?? null, failed: failed && !online, members: online?.results ?? [], retry: load};
};

export default useOnlineMembers;
