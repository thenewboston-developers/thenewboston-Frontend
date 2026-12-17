import {useEffect, useMemo, useRef, useState} from 'react';

import {FEED_LAST_READ} from 'constants/localStorage';
import {Post} from 'types';

interface UnreadOptions {
  // The reader is at the end of the conversation
  isFollowing: boolean;
  isRefreshing: boolean;
  messages: Post[];
  ready: boolean;
  userId: number | null;
}

const TITLE_COUNT = /^\(\d+\) /;

/**
 * Keeps track of the last message that was read in this browser. `firstUnreadId` is where the reader has to start
 * after being away, `missedCount` how much was posted in that time and `newCount` what arrived since the reader
 * stopped following the conversation, which the title of the tab shows too while it is in the background.
 */
const useUnread = ({isFollowing, isRefreshing, messages, ready, userId}: UnreadOptions) => {
  const storageKey = `${FEED_LAST_READ}:${userId ?? 'guest'}`;
  const [firstUnreadId, setFirstUnreadId] = useState<number | null>(null);
  const [isVisible, setIsVisible] = useState(!document.hidden);
  const [lastReadId, setLastReadId] = useState(() => Number(localStorage.getItem(storageKey)) || 0);
  const [missedCount, setMissedCount] = useState(0);
  const isReading = isFollowing && isVisible;
  const latestId = messages[messages.length - 1]?.id;
  const wasRefreshing = useRef(false);
  // Someone who was never here before has not missed anything
  const unread = useMemo(
    () => (lastReadId ? messages.filter(({id, owner}) => id > lastReadId && owner.id !== userId) : []),
    [lastReadId, messages, userId],
  );

  useEffect(() => {
    const handleVisibilityChange = () => setIsVisible(!document.hidden);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    // What a refresh brings in was posted while the reader was away, so it is looked at before it counts as read
    if (isRefreshing) {
      wasRefreshing.current = true;
      return;
    }
    if (!ready || latestId === undefined) return;

    const isBack = wasRefreshing.current;
    wasRefreshing.current = false;
    if (unread.length && (isBack || !isReading)) {
      setFirstUnreadId(unread[0].id);
      if (isBack && isReading) setMissedCount(unread.length);
    }
    if (isReading && latestId > lastReadId) {
      try {
        localStorage.setItem(storageKey, String(latestId));
      } catch {
        // Without room to store it, it is remembered until the page is closed
      }
      setLastReadId(latestId);
    }
  }, [isReading, isRefreshing, lastReadId, latestId, ready, storageKey, unread]);

  useEffect(() => {
    if (isVisible || !unread.length) return;
    document.title = `(${unread.length}) ${document.title.replace(TITLE_COUNT, '')}`;
    return () => {
      document.title = document.title.replace(TITLE_COUNT, '');
    };
  }, [isVisible, unread.length]);

  return {clearMissed: () => setMissedCount(0), firstUnreadId, missedCount, newCount: isReading ? 0 : unread.length};
};

export default useUnread;
