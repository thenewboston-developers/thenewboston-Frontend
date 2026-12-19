import {ReactNode, useCallback, useEffect, useMemo, useRef, useState} from 'react';

import {getSavedTargets, setSaved} from 'api/savedItems';
import {SavedKind} from 'types/savedItems';
import {displayErrorToast} from 'utils/toasts';

import {SavedItemsContext, savedKey} from './context';

// One key index for the entire signed-in session, read only when a save control first appears.
// Remounting on account change drops the index and confines late responses to the old account.
const SavedItemsProvider = ({children}: {children: ReactNode}) => {
  const [failed, setFailed] = useState(false);
  const [keys, setKeys] = useState<Set<string> | null>(null);
  const [pending, setPending] = useState(new Set<string>());
  const [revision, setRevision] = useState(0);
  const active = useRef(true);
  const request = useRef<AbortController | null>(null);
  const writes = useRef(new Set<string>());

  const refresh = useCallback(async () => {
    request.current?.abort();
    const controller = new AbortController();
    request.current = controller;
    setFailed(false);
    try {
      const targets = await getSavedTargets(controller.signal);
      if (!controller.signal.aborted) setKeys(new Set(targets.map(({kind, target_id}) => savedKey(kind, target_id))));
    } catch {
      if (!controller.signal.aborted) setFailed(true);
    }
  }, []);

  const ensureLoaded = useCallback(() => {
    if (!request.current) refresh();
  }, [refresh]);

  const update = useCallback(async (kind: SavedKind, id: number, saved: boolean) => {
    const key = savedKey(kind, id);
    if (writes.current.has(key)) return;
    writes.current.add(key);
    setPending(new Set(writes.current));
    try {
      await setSaved(kind, id, saved);
      if (!active.current) return;
      // A refresh that began before the write must not undo it.
      request.current?.abort();
      setKeys((previous) => {
        const next = new Set(previous);
        if (saved) next.add(key);
        else next.delete(key);
        return next;
      });
      setRevision((current) => current + 1);
    } catch {
      if (active.current)
        displayErrorToast(
          saved ? 'Couldn’t save this item. Try again.' : 'Couldn’t remove this item from Saved. Try again.',
        );
    } finally {
      writes.current.delete(key);
      if (active.current) setPending(new Set(writes.current));
    }
  }, []);

  const value = useMemo(
    () => ({ensureLoaded, failed, keys, pending, refresh, revision, update}),
    [ensureLoaded, failed, keys, pending, refresh, revision, update],
  );

  useEffect(() => {
    active.current = true;
    const catchUp = () => {
      if (!document.hidden && request.current) refresh();
    };
    document.addEventListener('visibilitychange', catchUp);
    return () => {
      active.current = false;
      document.removeEventListener('visibilitychange', catchUp);
      request.current?.abort();
      request.current = null;
    };
  }, [refresh]);

  return <SavedItemsContext.Provider value={value}>{children}</SavedItemsContext.Provider>;
};

export default SavedItemsProvider;
