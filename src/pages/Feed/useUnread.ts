import {useCallback, useEffect, useMemo, useRef, useState} from 'react';

import {FEED_LAST_READ} from 'constants/localStorage';
import {Post} from 'types';

interface UnreadOptions {
  // There are older posts than the loaded ones
  hasMore: boolean;
  // The reader is at the end of the conversation
  isFollowing: boolean;
  isRefreshing: boolean;
  messages: Post[];
  ready: boolean;
  userId: number | null;
}

const TITLE_COUNT = /^\(\d+\) /;

const loadLastReadId = (storageKey: string): number => {
  try {
    return Number(localStorage.getItem(storageKey)) || 0;
  } catch {
    // The browser keeps this site from storing anything
    return 0;
  }
};

/**
 * Keeps track of the last message that was read in this browser. `firstUnreadId` is where the reader has to start
 * after being away, `missed` how much was posted in that time and `newCount` what arrived since the reader stopped
 * following the conversation, which the title of the tab shows too while it is in the background.
 */
const useUnread = ({hasMore, isFollowing, isRefreshing, messages, ready, userId}: UnreadOptions) => {
  const storageKey = `${FEED_LAST_READ}:${userId ?? 'guest'}`;
  const [isVisible, setIsVisible] = useState(!document.hidden);
  const [lastReadId, setLastReadId] = useState(() => loadLastReadId(storageKey));
  // The latest of the messages that were posted in the reader's absence, until they have seen where those start
  const [missedUntilId, setMissedUntilId] = useState<number | null>(null);
  // Where the reader had left off. The first unread message follows from it, also while older ones are still loading.
  const [unreadSinceId, setUnreadSinceId] = useState<number | null>(null);
  const isReading = isFollowing && isVisible;
  const latestId = messages[messages.length - 1]?.id;
  const wasRefreshing = useRef(false);
  // Someone who was never here before has not missed anything
  const unread = useMemo(
    () => (lastReadId ? messages.filter(({id, owner}) => id > lastReadId && owner.id !== userId) : []),
    [lastReadId, messages, userId],
  );
  const unreadSince = useMemo(
    () => (unreadSinceId ? messages.filter(({id, owner}) => id > unreadSinceId && owner.id !== userId) : []),
    [messages, unreadSinceId, userId],
  );
  const missed = {
    count: missedUntilId ? unreadSince.filter(({id}) => id <= missedUntilId).length : 0,
    // The reader left off before the oldest message that is loaded, so there are more than that
    isPartial: hasMore && !!unreadSinceId && messages[0]?.id > unreadSinceId,
  };

  const clearMissed = useCallback(() => setMissedUntilId(null), []);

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
      // Stays where it is as long as the reader still has to see it
      if (!missedUntilId) setUnreadSinceId(lastReadId);
      if (isBack && isReading) setMissedUntilId(latestId);
    }
    if (isReading && latestId > lastReadId) {
      try {
        localStorage.setItem(storageKey, String(latestId));
      } catch {
        // Without a place to store it, it is remembered until the page is closed
      }
      setLastReadId(latestId);
    }
  }, [isReading, isRefreshing, lastReadId, latestId, missedUntilId, ready, storageKey, unread]);

  useEffect(() => {
    if (isVisible || !unread.length) return;
    document.title = `(${unread.length}) ${document.title.replace(TITLE_COUNT, '')}`;
    return () => {
      document.title = document.title.replace(TITLE_COUNT, '');
    };
  }, [isVisible, unread.length]);

  return {
    clearMissed,
    firstUnreadId: unreadSince[0]?.id ?? null,
    missed,
    newCount: isReading ? 0 : unread.length,
  };
};

export default useUnread;
