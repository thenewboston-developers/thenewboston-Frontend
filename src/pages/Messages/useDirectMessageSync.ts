import {useEffect} from 'react';
import {useSelector} from 'react-redux';

import {getDirectMessageSyncCount} from 'selectors/state';

// How long a page waits for the live stream before it reads without it
const STREAM_WAIT = 1500;

/**
 * Reads what a page shows when the page appears, and again each time the live stream reconnects, since the stream
 * does not repeat what happened while it was away. `load` must stay the same function between renders.
 */
const useDirectMessageSync = (load: () => void) => {
  const syncCount = useSelector(getDirectMessageSyncCount);

  useEffect(() => {
    if (syncCount) {
      load();
      return undefined;
    }

    // The stream is still connecting. Reading once it is there cannot miss anything in between, so the page waits a
    // moment for it rather than read twice. It does not wait long: the page works without the stream too.
    const timer = window.setTimeout(load, STREAM_WAIT);
    return () => window.clearTimeout(timer);
  }, [load, syncCount]);
};

export default useDirectMessageSync;
