import {useCallback, useEffect, useRef, useState} from 'react';
import {useSelector} from 'react-redux';

import {getRoom, getRooms, joinRoom} from 'api/rooms';
import {getDirectMessageSyncCount} from 'selectors/state';
import {Room} from 'types/rooms';
import {getDirectMessageError} from 'utils/directMessages';
import {listenForRoomChanges} from 'utils/rooms';
import {displayErrorToast} from 'utils/toasts';

const REFRESH_INTERVAL = 60000;

// The personal room list belongs to members. Guests browse the separate public directory.
const useRooms = (activeId: number | null, isGuest: boolean) => {
  const [detail, setDetail] = useState<Room | null>(null);
  const [failed, setFailed] = useState(false);
  const [joining, setJoining] = useState<number[]>([]);
  const [listFailed, setListFailed] = useState(false);
  const [revision, setRevision] = useState(0);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [unavailable, setUnavailable] = useState(false);
  const detailRequest = useRef<{controller: AbortController; id: number} | undefined>(undefined);
  const joined = useRef(new Set<number>());
  const listRequest = useRef<AbortController | undefined>(undefined);
  const reloadList = useRef(false);
  const syncCount = useSelector(getDirectMessageSyncCount);
  const previousSync = useRef(syncCount);

  const loadList = useCallback(async () => {
    if (isGuest) return;
    // Let a slow response finish even if the socket keeps reporting changes.
    if (listRequest.current && !listRequest.current.signal.aborted) {
      reloadList.current = true;
      return;
    }
    reloadList.current = false;
    const controller = new AbortController();
    listRequest.current = controller;
    try {
      const result = await getRooms(controller.signal);
      if (controller.signal.aborted) return;
      joined.current = new Set(result.map(({id}) => id));
      setRooms(result);
      setListFailed(false);
    } catch {
      if (!controller.signal.aborted) setListFailed(true);
    } finally {
      if (controller === listRequest.current) {
        listRequest.current = undefined;
        if (!controller.signal.aborted && reloadList.current) loadList();
      }
    }
  }, [isGuest]);

  const handleUnavailable = useCallback(() => {
    detailRequest.current?.controller.abort();
    setDetail(null);
    setUnavailable(true);
    loadList();
  }, [loadList]);

  const loadDetail = useCallback(async () => {
    if (!activeId) return;
    detailRequest.current?.controller.abort();
    const controller = new AbortController();
    detailRequest.current = {controller, id: activeId};
    try {
      const result = await getRoom(activeId, controller.signal);
      if (controller.signal.aborted) return;
      if (isGuest && result.kind !== 'channel') {
        handleUnavailable();
        return;
      }
      setDetail(result);
      setFailed(false);
      setUnavailable(false);
    } catch (error: any) {
      if (controller.signal.aborted) return;
      if ([403, 404].includes(error?.response?.status)) handleUnavailable();
      else setFailed(true);
    }
  }, [activeId, handleUnavailable, isGuest]);

  const refresh = useCallback(() => {
    loadDetail();
    loadList();
  }, [loadDetail, loadList]);

  useEffect(() => {
    if (isGuest) return undefined;
    loadList();
    let pending: number | undefined;
    const unsubscribe = listenForRoomChanges(({change, kind, room_id}) => {
      if (kind === 'channel' && !joined.current.has(room_id)) return;
      // Nothing the list shows. Whoever is taken out of a channel is told of a membership change.
      if (change === 'moderation' || pending !== undefined) return;
      pending = window.setTimeout(() => {
        pending = undefined;
        loadList();
      }, 300);
    });
    return () => {
      unsubscribe();
      window.clearTimeout(pending);
      listRequest.current?.abort();
    };
  }, [isGuest, loadList]);

  useEffect(() => {
    setDetail(null);
    setFailed(false);
    setUnavailable(false);
    loadDetail();
    return () => detailRequest.current?.controller.abort();
  }, [loadDetail]);

  useEffect(() => {
    if (isGuest && !activeId) return undefined;
    const catchUp = () => {
      if (document.hidden) return;
      refresh();
      setRevision((count) => count + 1);
    };
    if (syncCount !== previousSync.current) catchUp();
    previousSync.current = syncCount;

    // Coalesce bursts. A busy channel the member has neither joined nor opened needs no API calls.
    let pending: number | undefined;
    let detailChanged = false;
    let messagesChanged = false;
    const unsubscribe = listenForRoomChanges(({change, room_id}) => {
      if (room_id !== activeId || change === 'read') return;
      detailChanged ||= change === 'membership' || change === 'moderation';
      messagesChanged ||= change === 'message';
      if (pending !== undefined) return;
      pending = window.setTimeout(() => {
        pending = undefined;
        if (detailChanged) loadDetail();
        if (messagesChanged) setRevision((count) => count + 1);
        detailChanged = false;
        messagesChanged = false;
      }, 200);
    });
    const timer = window.setInterval(catchUp, REFRESH_INTERVAL);
    document.addEventListener('visibilitychange', catchUp);
    return () => {
      unsubscribe();
      window.clearTimeout(pending);
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', catchUp);
    };
  }, [activeId, isGuest, loadDetail, refresh, syncCount]);

  const handleChanged = (updated?: Room) => {
    if (!updated) {
      refresh();
      return;
    }
    // The edit response is already a full detail. Keep the current thread and its read cursor in place.
    if (detailRequest.current?.id === updated.id) detailRequest.current.controller.abort();
    setDetail((current) => (current?.id === updated.id ? updated : current));
    setRooms((current) =>
      current.map((item) =>
        item.id === updated.id ? {...item, avatar: updated.avatar, description: updated.description} : item,
      ),
    );
    if (listRequest.current) {
      listRequest.current.abort();
      loadList();
    }
  };

  const handleJoin = async () => {
    if (!activeId || joining.includes(activeId)) return;
    setJoining((pending) => [...pending, activeId]);
    const request = detailRequest.current;
    try {
      const result = await joinRoom(activeId);
      if (detailRequest.current?.id === activeId && !detailRequest.current.controller.signal.aborted) {
        if (request === detailRequest.current) setDetail(result);
        // A refresh or a trip to another channel may have loaded the old membership while joining.
        else loadDetail();
      }
      loadList();
    } catch (error) {
      displayErrorToast(getDirectMessageError(error, 'Couldn’t join this channel. Please try again.'));
    } finally {
      setJoining((pending) => pending.filter((id) => id !== activeId));
    }
  };

  const summary = rooms.find(({id}) => id === activeId);
  const room =
    detail && detail.id === activeId ? {...detail, has_unread: summary?.has_unread ?? detail.has_unread} : null;
  return {
    failed,
    handleChanged,
    handleJoin,
    handleUnavailable,
    isJoining: activeId !== null && joining.includes(activeId),
    listFailed,
    loadList,
    refresh,
    revision,
    room,
    rooms,
    unavailable,
  };
};

export default useRooms;
