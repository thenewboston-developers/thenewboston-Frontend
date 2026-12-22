import {useCallback, useEffect, useRef, useState} from 'react';
import {useSelector} from 'react-redux';

import {getWhatsNew} from 'api/notifications';
import {getTotalUnreadNotificationCount} from 'selectors/state';
import {FeedUpdate, FeedUpdates} from 'types/whatsNew';

export const PREVIEW_LENGTH = 3;
const REFRESH_INTERVAL = 60000;

export const updateKey = (row: FeedUpdate) =>
  row.kind === 'reply' ? `reply:${row.comment_id}` : `${row.game}:${row.kind}:${row.id}`;

const useWhatsNew = (readingAll: boolean) => {
  const [failed, setFailed] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [page, setPage] = useState<FeedUpdates | null>(null);
  const controller = useRef<AbortController | null>(null);
  const paused = readingAll && (page?.count ?? 0) > PREVIEW_LENGTH;
  const unread = useSelector(getTotalUnreadNotificationCount);

  const load = useCallback(async (offset = 0) => {
    controller.current?.abort();
    const request = new AbortController();
    controller.current = request;
    setFailed(false);
    setLoadingMore(offset > 0);
    try {
      const data = await getWhatsNew(offset, request.signal);
      if (request.signal.aborted) return;
      setPage((previous) => {
        if (!offset || !previous) return data;
        // A new turn can push the last item on a page onto the next one.
        const combined = [...previous.results, ...data.results];
        const distinct = new Map(combined.map((row) => [updateKey(row), row]));
        return {count: data.count, results: Array.from(distinct.values())};
      });
    } catch {
      // A missed refresh should not interrupt chat. Keep the existing links and let a failed page retry.
      if (!request.signal.aborted) setFailed(true);
    } finally {
      if (!request.signal.aborted) setLoadingMore(false);
    }
  }, []);

  const refresh = useCallback(() => {
    if (!document.hidden) load();
  }, [load]);

  useEffect(() => {
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.current?.abort();
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [refresh]);

  useEffect(() => {
    // Don't reset the reader to page one halfway through a longer list.
    if (paused) return;
    refresh();
    const timer = window.setInterval(refresh, REFRESH_INTERVAL);
    return () => window.clearInterval(timer);
  }, [paused, refresh, unread]);

  return {failed, load, loadingMore, page};
};

export default useWhatsNew;
