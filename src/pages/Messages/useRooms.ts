import {useCallback, useEffect, useRef, useState} from 'react';
import {useSelector} from 'react-redux';

import {getRoom, joinRoom} from 'api/rooms';
import {getDirectMessageSyncCount} from 'selectors/state';
import {Room} from 'types/rooms';
import {getDirectMessageError} from 'utils/directMessages';
import {listenForRoomChanges} from 'utils/rooms';
import {displayErrorToast} from 'utils/toasts';

import useRoomList from './useRoomList';

const REFRESH_INTERVAL = 60000;

// The personal room list belongs to members. Guests browse the separate public directory.
const useRooms = (activeId: number | null, isGuest: boolean) => {
  const [detail, setDetail] = useState<Room | null>(null);
  const [failed, setFailed] = useState(false);
  const [joining, setJoining] = useState<number[]>([]);
  const [revision, setRevision] = useState(0);
  const [unavailable, setUnavailable] = useState(false);
  const detailRequest = useRef<{controller: AbortController; id: number} | undefined>(undefined);
  const {listFailed, loadList, rooms, updateAvatar, updateMembership} = useRoomList(isGuest);
  const syncCount = useSelector(getDirectMessageSyncCount);
  const previousSync = useRef(syncCount);

  const handleUnavailable = useCallback(() => {
    detailRequest.current?.controller.abort();
    setDetail(null);
    setUnavailable(true);
    if (activeId) updateMembership(activeId);
  }, [activeId, updateMembership]);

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
    updateAvatar(updated);
  };

  const handleJoin = async () => {
    if (!activeId || joining.includes(activeId)) return;
    setJoining((pending) => [...pending, activeId]);
    const request = detailRequest.current;
    try {
      const result = await joinRoom(activeId);
      if (!updateMembership(activeId, result)) return;
      if (detailRequest.current?.id === activeId && !detailRequest.current.controller.signal.aborted) {
        if (request === detailRequest.current) setDetail(result);
        // A refresh or a trip to another channel may have loaded the old membership while joining.
        else loadDetail();
      }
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
    updateMembership,
  };
};

export default useRooms;
