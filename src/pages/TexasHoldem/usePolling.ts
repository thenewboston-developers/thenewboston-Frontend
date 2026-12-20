import {useEffect, useRef, useState} from 'react';

import {isCancellationError, isNotFoundError, isUnauthorizedError} from 'utils/errors';

import {errorMessage} from './api';

// Keep one read in flight and cancel it on navigation, an account switch, or a new action.
const usePolling = <T>(
  read: (signal: AbortSignal) => Promise<T>,
  interval: number | ((data: T) => number),
  paused = false,
) => {
  const [data, setSnapshot] = useState<T | null>(null);
  const [failure, setFailure] = useState('');
  const [revision, setRevision] = useState(0);
  const submitted = useRef<T | null>(null);

  useEffect(() => {
    if (paused) return;
    const controller = new AbortController();
    const {signal} = controller;
    let reading = false;
    let timer: ReturnType<typeof setTimeout>;

    const schedule = (next: T) => {
      const delay = typeof interval === 'number' ? interval : interval(next);
      if (delay && !signal.aborted) timer = setTimeout(refresh, delay);
    };

    const refresh = async () => {
      if (reading || signal.aborted || document.hidden) return;
      clearTimeout(timer);
      reading = true;
      try {
        const next = await read(signal);
        if (signal.aborted) return;
        setSnapshot(next);
        setFailure('');
        schedule(next);
      } catch (error) {
        if (signal.aborted || isCancellationError(error)) return;
        setFailure(errorMessage(error));
        if (isNotFoundError(error) || isUnauthorizedError(error)) setSnapshot(null);
        else timer = setTimeout(refresh, 10000);
      } finally {
        reading = false;
      }
    };

    // A successful POST already returned the latest snapshot. A conflict needs a fresh read.
    if (submitted.current) schedule(submitted.current);
    else refresh();
    submitted.current = null;
    document.addEventListener('visibilitychange', refresh);
    return () => {
      controller.abort();
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [interval, paused, read, revision]);

  const setData = (next: T) => {
    submitted.current = next;
    setFailure('');
    setSnapshot(next);
  };

  return {data, failure, retry: () => setRevision((old) => old + 1), setData};
};

export default usePolling;
