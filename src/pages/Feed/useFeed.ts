import {useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState} from 'react';
import {preload} from 'react-dom';
import {useDispatch, useSelector} from 'react-redux';
import {useNavigationType} from 'react-router-dom';

import {getPosts, refreshFeed, resetPosts} from 'dispatchers/posts';
import {getPosts as selectPosts, getRememberedFeed, hasMorePosts, isLoadingPosts} from 'selectors/state';
import {rememberFeed, restoreFeed} from 'store/posts';
import {AppDispatch, FeedPosition, PostReadSerializer} from 'types';
import {extractYouTubeVideoId, getYouTubeThumbnail} from 'utils/youtube';

import useFeedSocket from './useFeedSocket';

// The socket delivers changes right away. While it is connected, loading the posts again only guards against a lost
// message, while it is not, that is how changes arrive.
const REFRESH_INTERVAL = {connected: 5 * 60 * 1000, disconnected: 30 * 1000};

// Coming back to the tab loads the posts again, unless that happened this recently
const REFRESH_PAUSE = 30 * 1000;

// A feed that was left longer ago than this is loaded again
const MEMORY_DURATION = 10 * 60 * 1000;

// How many of the latest messages are shown right away on a new visit. Returning shows everything that was loaded.
const REMEMBERED_MESSAGES = 40;

// A fresh feed opens at the bottom. Start just one likely visible preview before React lays out the whole thread.
// Keep history, refreshes, the video player and full-size originals with thumbnails out of this path.
const preloadLatestPreview = (posts: PostReadSerializer[]) => {
  for (const post of posts.slice(0, 3).filter(({recipient}) => !recipient)) {
    const image = post.images?.[0];
    const video = extractYouTubeVideoId(post.content);
    const src = image?.thumbnail || image?.image || (video && getYouTubeThumbnail(video));
    if (src) {
      preload(src, {as: 'image', fetchPriority: 'high'});
      return;
    }
  }
};

const useFeed = (userId: number | null) => {
  const [failed, setFailed] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(true);
  // The last attempt to bring the loaded posts up to date failed
  const [isStale, setIsStale] = useState(false);
  const [ready, setReady] = useState(false);
  // The last post up to which none can be missing, or null when the socket has reported every one since
  const completeUntilId = useRef<number | null>(null);
  const controller = useRef<AbortController | null>(null);
  const dispatch = useDispatch<AppDispatch>();
  const hasMore = useSelector(hasMorePosts);
  const isLoading = useSelector(isLoadingPosts);
  const isReturning = useNavigationType() === 'POP';
  const isOnline = useRef(false);
  const isReady = useRef(false);
  const isRefreshWanted = useRef(false);
  const isRequesting = useRef(false);
  const lastRefresh = useRef(0);
  const latestId = useRef(0);
  const posts = useSelector(selectPosts);
  const rememberedFeed = useSelector(getRememberedFeed);
  const [initialFeed] = useState(() => {
    const isCurrent = rememberedFeed?.userId === userId && Date.now() - rememberedFeed.time < MEMORY_DURATION;
    return isCurrent ? rememberedFeed : null;
  });
  const messages = useMemo(
    () =>
      posts
        .filter((post) => !post.recipient)
        .sort((a, b) => +new Date(a.created_date) - +new Date(b.created_date) || a.id - b.id),
    [posts],
  );

  // Loads the first page, and brings it up to date from then on
  const refresh = useCallback(async () => {
    const signal = controller.current?.signal;
    if (!signal || signal.aborted || isRequesting.current) return;
    isRequesting.current = true;
    isRefreshWanted.current = false;
    setFailed(false);
    setIsRefreshing(true);

    try {
      let loadedId: number | undefined;
      if (isReady.current) loadedId = await dispatch(refreshFeed(signal, completeUntilId.current));
      else {
        const page = await dispatch(getPosts({is_transfer: false}, signal));
        if (page && !signal.aborted) preloadLatestPreview(page.results);
        loadedId = page?.results[0]?.id;
      }
      if (signal.aborted) return;

      completeUntilId.current = isOnline.current && !isRefreshWanted.current ? null : (loadedId ?? 0);
      isReady.current = true;
      lastRefresh.current = Date.now();
      setIsStale(false);
      setReady(true);
    } catch {
      if (signal.aborted) return;
      // Without a connection the loaded conversation can still be read
      if (isReady.current) setIsStale(true);
      else setFailed(true);
    } finally {
      if (!signal.aborted) {
        isRequesting.current = false;
        setIsRefreshing(false);
      }
    }

    if (isRefreshWanted.current) await refresh();
  }, [dispatch]);

  const isConnected = useFeedSocket({
    onClose: () => {
      isOnline.current = false;
      completeUntilId.current ??= latestId.current;
    },
    onOpen: (isFirst) => {
      isOnline.current = true;
      // The response to a request that is on its way may be from before the connection. That is taken for granted the
      // first time, when the two start together, to not load everything twice on each visit.
      if (isRequesting.current) isRefreshWanted.current = !isFirst;
      else refresh();
    },
  });

  useLayoutEffect(() => {
    latestId.current = messages[messages.length - 1]?.id ?? 0;
  }, [messages]);

  // Before anything is drawn: the store may still hold the posts of another page
  useLayoutEffect(() => {
    if (!initialFeed) {
      dispatch(resetPosts());
      return;
    }
    dispatch(restoreFeed(isReturning ? Infinity : REMEMBERED_MESSAGES));
    completeUntilId.current = Math.max(0, ...initialFeed.posts.map(({id}) => id));
    isReady.current = true;
    setReady(true);
    // Only the arrival counts
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const request = new AbortController();
    controller.current = request;
    isRequesting.current = false;
    refresh();
    return () => request.abort();
  }, [refresh]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden || (isConnected && Date.now() - lastRefresh.current < REFRESH_PAUSE)) return;
      refresh();
    };
    const timer = window.setInterval(
      () => {
        if (!document.hidden && isReady.current) refresh();
      },
      isConnected && !isStale ? REFRESH_INTERVAL.connected : REFRESH_INTERVAL.disconnected,
    );

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [isConnected, isStale, refresh]);

  const loadOlder = useCallback(async () => {
    const signal = controller.current?.signal;
    if (!signal || signal.aborted || isLoading || !hasMore || !messages.length) return;
    setFailed(false);
    try {
      await dispatch(getPosts({before_id: messages[0].id, is_transfer: false}, signal));
    } catch {
      if (!signal.aborted) setFailed(true);
    }
  }, [dispatch, hasMore, isLoading, messages]);

  const remember = useCallback(
    (position: FeedPosition | null) => {
      if (isReady.current) dispatch(rememberFeed({position, time: Date.now(), userId}));
    },
    [dispatch, userId],
  );

  const retry = () => {
    if (ready) loadOlder();
    else refresh();
  };

  return {
    failed,
    hasMore,
    initialPosition: isReturning && initialFeed ? initialFeed.position : null,
    isRefreshing,
    loadOlder,
    messages,
    ready,
    remember,
    retry,
  };
};

export default useFeed;
