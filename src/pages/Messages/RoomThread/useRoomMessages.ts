import {useCallback, useEffect, useRef, useState} from 'react';

import {deleteRoomMessage, getRoomMessage, getRoomMessages, sendRoomMessage, updateRoomMessage} from 'api/rooms';
import {store} from 'store';
import {PostImage} from 'types';
import {OutgoingDirectMessage} from 'types/directMessages';
import {RoomMessage} from 'types/rooms';
import {createClientId, getDirectMessageError} from 'utils/directMessages';
import {listenForRoomChanges} from 'utils/rooms';

type Page = Awaited<ReturnType<typeof getRoomMessages>>;

// Catch up across page boundaries after a disconnect. For a longer absence, start at the latest messages and
// let the reader page back from there instead of silently joining two unrelated stretches of history.
const MAX_CATCH_UP_PAGES = 5;

// A deletion leaves the next older message (or nothing) at this cursor. The normal refresh already
// covers every id in or after its first page, so only fetch changes to older, loaded history.
const getOlderChanges = async (roomId: number, page: Page, changes: Map<number, number>) => {
  const updates = new Map<number, RoomMessage | null>();
  if (page.has_more) {
    await Promise.all(
      Array.from(changes.keys(), async (id) => {
        if (id >= page.results[0].id) return;
        const {results} = await getRoomMessages(roomId, id + 1, 1);
        updates.set(id, results[0]?.id === id ? results[0] : null);
      }),
    );
  }
  return updates;
};

const replaceLatest = (previous: Page | null, page: Page, updates: Map<number, RoomMessage | null>): Page => {
  const firstId = page.results[0]?.id;
  if (!previous || !page.has_more || !firstId) return page;
  const knownLatestId = previous.results[previous.results.length - 1]?.id ?? 0;
  if (knownLatestId < firstId) return page;
  const older = previous.results
    .filter(({id}) => id < firstId && updates.get(id) !== null)
    .map((message) => updates.get(message.id) ?? message);
  return older.length ? {has_more: previous.has_more, results: [...older, ...page.results]} : page;
};

/** Local to the open room. Socket events carry no private content. Each refresh checks membership on the server. */
const useRoomMessages = (
  roomId: number,
  selfId: number | null,
  revision: number,
  onUnavailable: () => void,
  focusedId: number | null = null,
) => {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const [focused, setFocused] = useState<{
    id: number;
    message: RoomMessage | null;
    status: 'failed' | 'loaded' | 'notFound';
  } | null>(null);
  const [history, setHistory] = useState<Page | null>(null);
  const [olderStatus, setOlderStatus] = useState<'error' | 'idle' | 'loading'>('idle');
  const [outgoing, setOutgoing] = useState<OutgoingDirectMessage[]>([]);
  const [requestedRevision, setRequestedRevision] = useState(revision);
  const [settledRevision, setSettledRevision] = useState<number | null>(null);
  const [unavailable, setUnavailable] = useState(false);
  const changes = useRef(new Map<number, number>());
  const deferredRefresh = useRef(false);
  const firstId = history?.results[0]?.id;
  const lastLoaded = useRef<number | undefined>(undefined);
  const mutation = useRef(0);
  const olderPending = useRef(false);
  const pendingInteractions = useRef(0);
  const queue = useRef(Promise.resolve());

  const handleFailure = useCallback((error: any) => {
    if (error?.response?.status === 404) setUnavailable(true);
  }, []);

  const loadOlder = useCallback(async () => {
    if (!firstId || !history?.has_more || olderPending.current) return;
    olderPending.current = true;
    setOlderStatus('loading');
    try {
      const page = await getRoomMessages(roomId, firstId);
      setHistory((current) =>
        current?.results[0]?.id === firstId
          ? {has_more: page.has_more, results: [...page.results, ...current.results]}
          : current,
      );
      setOlderStatus('idle');
    } catch (error) {
      handleFailure(error);
      setOlderStatus('error');
    } finally {
      olderPending.current = false;
    }
  }, [firstId, handleFailure, history?.has_more, roomId]);

  const retry = useCallback(() => setAttempt((value) => value + 1), []);

  const beginInteraction = useCallback(() => {
    pendingInteractions.current += 1;
    mutation.current += 1;
    let finished = false;
    return () => {
      if (finished) return;
      finished = true;
      pendingInteractions.current -= 1;
      mutation.current += 1;
      if (!pendingInteractions.current && deferredRefresh.current) {
        deferredRefresh.current = false;
        retry();
      }
    };
  }, [retry]);

  // Scoped changes never enter the global #general feed. Older in-flight history cannot overwrite them.
  const update = useCallback((messageId: number, change: (message: RoomMessage) => RoomMessage) => {
    mutation.current += 1;
    setHistory(
      (current) =>
        current && {
          ...current,
          results: current.results.map((message) => (message.id === messageId ? change(message) : message)),
        },
    );
    setFocused((current) =>
      current?.id === messageId && current.message ? {...current, message: change(current.message)} : current,
    );
  }, []);

  const refreshMessage = useCallback(
    async (messageId: number) => {
      const version = mutation.current;
      const message = await getRoomMessage(roomId, messageId);
      if (pendingInteractions.current) {
        deferredRefresh.current = true;
        return;
      }
      if (version === mutation.current) update(messageId, () => message);
    },
    [roomId, update],
  );

  useEffect(() => {
    if (unavailable) onUnavailable();
  }, [onUnavailable, unavailable]);

  useEffect(() => {
    if (!focusedId) return undefined;
    let cancelled = false;
    const version = mutation.current;
    getRoomMessage(roomId, focusedId)
      .then((message) => {
        if (cancelled) return;
        if (pendingInteractions.current) {
          deferredRefresh.current = true;
          return;
        }
        if (version !== mutation.current) {
          retry();
          return;
        }
        setFocused({id: focusedId, message, status: 'loaded'});
      })
      .catch((error) => {
        if (!cancelled)
          setFocused({id: focusedId, message: null, status: error?.response?.status === 404 ? 'notFound' : 'failed'});
      });
    return () => {
      cancelled = true;
    };
  }, [attempt, focusedId, requestedRevision, retry, roomId, selfId]);

  useEffect(
    () =>
      listenForRoomChanges(({changed_message_id: id, room_id}) => {
        if (!id || room_id !== roomId || !history?.results.some((message) => message.id === id)) return;
        changes.current.set(id, (changes.current.get(id) ?? 0) + 1);
      }),
    [history, roomId],
  );

  // If updates arrive faster than a page can load, finish the current request and then read once for the
  // latest revision. Cancelling on every update can leave a busy channel stuck on its loading state.
  useEffect(() => {
    if (settledRevision === requestedRevision) setRequestedRevision(revision);
  }, [requestedRevision, revision, settledRevision]);

  useEffect(() => {
    let cancelled = false;
    const pendingChanges = new Map(changes.current);
    const version = mutation.current;
    const previous = lastLoaded.current;
    const refresh = async () => {
      try {
        let page = await getRoomMessages(roomId);
        let pageCount = 1;
        while (
          !cancelled &&
          previous &&
          page.has_more &&
          page.results[0]?.id > previous &&
          pageCount < MAX_CATCH_UP_PAGES
        ) {
          // Each cursor depends on the previous response.
          // eslint-disable-next-line no-await-in-loop
          const older = await getRoomMessages(roomId, page.results[0].id);
          page = {has_more: older.has_more, results: [...older.results, ...page.results]};
          pageCount += 1;
        }
        if (cancelled) return;
        const updates = await getOlderChanges(roomId, page, pendingChanges);
        if (cancelled) return;
        // A GET begun during an optimistic write can still contain the server's old value.
        // Keep what the user just did, then reconcile once every pending write has settled.
        if (pendingInteractions.current) {
          deferredRefresh.current = true;
          setSettledRevision(requestedRevision);
          return;
        }
        // The request may predate the response to an edit, deletion or send on this page.
        if (version !== mutation.current) {
          retry();
          return;
        }
        // Keep an invalidation if another edit arrived while we were reading the first.
        pendingChanges.forEach((count, id) => {
          if (changes.current.get(id) === count) changes.current.delete(id);
        });
        lastLoaded.current = page.results[page.results.length - 1]?.id;
        setHistory((current) => replaceLatest(current, page, updates));
        const received = new Set(
          page.results.filter(({sender}) => sender.id === selfId).map(({client_id}) => client_id),
        );
        setOutgoing((pending) => pending.filter(({clientId}) => !received.has(clientId)));
        setFailed(false);
      } catch (error) {
        if (cancelled) return;
        handleFailure(error);
        setFailed(true);
      }
      setSettledRevision(requestedRevision);
    };
    refresh();
    return () => {
      cancelled = true;
    };
  }, [attempt, handleFailure, requestedRevision, retry, roomId, selfId]);

  const discard = (clientId: string) => setOutgoing((pending) => pending.filter((item) => item.clientId !== clientId));

  const edit = async (messageId: number, content: string) => {
    const message = await updateRoomMessage(roomId, messageId, content);
    update(messageId, () => message);
  };

  const remove = async (messageId: number) => {
    await deleteRoomMessage(roomId, messageId);
    mutation.current += 1;
    setHistory((current) => current && {...current, results: current.results.filter((item) => item.id !== messageId)});
    setFocused((current) => (current?.id === messageId ? {id: messageId, message: null, status: 'notFound'} : current));
  };

  // One send at a time preserves order. A retry reuses its original id even if the first response was lost.
  // The images were uploaded before, so a retry sends the same ones again.
  const send = (content: string, clientId = createClientId(), images?: PostImage[]) => {
    const draft = {clientId, content, createdDate: new Date().toISOString(), error: null, images};
    setOutgoing((pending) => [...pending.filter((item) => item.clientId !== clientId), draft]);
    queue.current = queue.current.then(async () => {
      // The member may have signed out while an earlier send was pending.
      if (store.getState().self.id !== selfId) return;
      try {
        const message = await sendRoomMessage(roomId, {
          client_id: clientId,
          content,
          ...(images?.length ? {image_ids: images.map(({id}) => id)} : {}),
        });
        mutation.current += 1;
        setHistory((current) => {
          if (!current || current.results.some(({id}) => id === message.id)) return current;
          return {...current, results: [...current.results, message].sort((a, b) => a.id - b.id)};
        });
        discard(clientId);
      } catch (error) {
        handleFailure(error);
        const reason = getDirectMessageError(error, 'This message could not be sent.');
        setOutgoing((pending) => pending.map((item) => (item.clientId === clientId ? {...item, error: reason} : item)));
      }
    });
  };

  return {
    beginInteraction,
    discard,
    edit,
    failed,
    focusedMessage: focused?.id === focusedId ? focused.message : null,
    focusedStatus: focused?.id === focusedId ? focused.status : 'loading',
    history,
    isCurrent: !failed && settledRevision === revision,
    loadOlder,
    olderStatus,
    outgoing,
    refreshMessage,
    remove,
    retry,
    send,
    unavailable,
    update,
  };
};

export default useRoomMessages;
