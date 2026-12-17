import {useEffect, useMemo, useRef, useState} from 'react';
import {useDispatch, useSelector} from 'react-redux';

import {getPosts, resetPosts} from 'dispatchers/posts';
import {getPosts as selectPosts, hasMorePosts, isLoadingPosts} from 'selectors/state';
import {AppDispatch} from 'types';

const REFRESH_INTERVAL = 15000;

const useFeed = () => {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const controller = useRef<AbortController | null>(null);
  const dispatch = useDispatch<AppDispatch>();
  const hasMore = useSelector(hasMorePosts);
  const isLoading = useSelector(isLoadingPosts);
  const posts = useSelector(selectPosts);
  const messages = useMemo(
    () =>
      posts
        .filter((post) => !post.recipient)
        .sort((a, b) => +new Date(a.created_date) - +new Date(b.created_date) || a.id - b.id),
    [posts],
  );

  useEffect(() => {
    const request = new AbortController();
    const {signal} = request;
    controller.current = request;
    let refreshing = false;
    // Advance only on server pages. Sending a post locally must not skip someone else's intervening post.
    let newest: number | undefined;

    const refresh = async () => {
      if (document.hidden || refreshing || newest === undefined) return;
      refreshing = true;
      try {
        const page = await dispatch(getPosts({after_id: newest, is_transfer: false}, signal));
        if (page?.results.length) newest = Math.max(newest, ...page.results.map(({id}) => id));
      } catch {
        // Keep reading the loaded conversation and retry on the next tick.
      } finally {
        refreshing = false;
      }
    };

    setFailed(false);
    dispatch(resetPosts());
    dispatch(getPosts({is_transfer: false}, signal))
      .then((page) => {
        if (signal.aborted) return;
        newest = Math.max(0, ...(page?.results ?? []).map(({id}) => id));
        setReady(true);
      })
      .catch(() => {
        if (!signal.aborted) setFailed(true);
      });

    const timer = window.setInterval(refresh, REFRESH_INTERVAL);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      request.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [attempt, dispatch]);

  const loadOlder = async () => {
    const signal = controller.current?.signal;
    if (!signal || signal.aborted || isLoading || !hasMore || !messages.length) return;
    setFailed(false);
    try {
      await dispatch(getPosts({before_id: messages[0].id, is_transfer: false}, signal));
    } catch {
      if (!signal.aborted) setFailed(true);
    }
  };

  const retry = () => {
    if (ready) loadOlder();
    else setAttempt((previous) => previous + 1);
  };

  return {failed, hasMore, isLoading, loadOlder, messages, ready, retry};
};

export default useFeed;
