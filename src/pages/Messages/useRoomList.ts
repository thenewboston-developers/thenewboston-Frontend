import {useCallback, useEffect, useRef, useState} from 'react';
import {useSelector, useStore} from 'react-redux';
import {createSelector} from '@reduxjs/toolkit';

import {getRooms} from 'api/rooms';
import {getAuthentication, getMemberRooms, getSelf} from 'selectors/state';
import {setMemberRooms, updateRoomAvatar} from 'store/roomLists';
import {RootState} from 'types';
import {Room} from 'types/rooms';
import {listenForRoomChanges} from 'utils/rooms';

// The socket also reports activity in channels the viewer has never joined.
const getJoinedIds = createSelector([getMemberRooms], (rooms) => new Set(rooms.map(({id}) => id)));

// Keep the last successful list visible across routes, including while a refresh is pending or has failed.
const useRoomList = (isGuest: boolean) => {
  const [listFailed, setListFailed] = useState(false);
  const authentication = useSelector(getAuthentication);
  const mounted = useRef(false);
  const reload = useRef(false);
  const request = useRef<AbortController | undefined>(undefined);
  const rooms = useSelector(getMemberRooms);
  const store = useStore<RootState>();
  const userId = useSelector(getSelf).id;

  // A mutation may finish after leaving Chats or even after signing into another account.
  const isCurrent = useCallback(() => {
    const state = store.getState();
    return !isGuest && state.self.id === userId && state.authentication === authentication;
  }, [authentication, isGuest, store, userId]);

  const loadList = useCallback(async () => {
    if (!mounted.current || !userId || !isCurrent()) return;
    // Let a slow response finish even if the socket keeps reporting changes.
    if (request.current && !request.current.signal.aborted) {
      reload.current = true;
      return;
    }
    reload.current = false;
    const controller = new AbortController();
    request.current = controller;
    const previous = getMemberRooms(store.getState());
    try {
      const result = await getRooms(controller.signal);
      if (controller.signal.aborted || !isCurrent()) return;
      // A mutation from a previous visit may have completed during this request.
      if (previous !== getMemberRooms(store.getState())) {
        reload.current = true;
        return;
      }
      store.dispatch(setMemberRooms({rooms: result, userId}));
      setListFailed(false);
    } catch {
      if (!controller.signal.aborted) setListFailed(true);
    } finally {
      if (controller === request.current) {
        request.current = undefined;
        if (!controller.signal.aborted && reload.current) loadList();
      }
    }
  }, [isCurrent, store, userId]);

  // Apply confirmed changes before refreshing. Read the latest list in case other joins finished meanwhile.
  const updateMembership = useCallback(
    (id: number, memberRoom?: Room) => {
      if (!userId || !isCurrent()) return false;
      const current = getMemberRooms(store.getState());
      const next = current.filter((item) => item.id !== id);
      if (memberRoom?.is_member) {
        const existing = current.find((item) => item.id === id);
        next.push({...memberRoom, has_unread: existing?.has_unread ?? memberRoom.has_unread});
        next.sort((a, b) => a.name.localeCompare(b.name) || a.id - b.id);
      }
      request.current?.abort();
      store.dispatch(setMemberRooms({rooms: next, userId}));
      loadList();
      return mounted.current;
    },
    [isCurrent, loadList, store, userId],
  );

  useEffect(() => {
    if (isGuest) return undefined;
    mounted.current = true;
    loadList();
    let pending: number | undefined;
    const unsubscribe = listenForRoomChanges(({change, kind, room_id}) => {
      if (change === 'moderation' || pending !== undefined) return;
      if (kind === 'channel' && !getJoinedIds(store.getState()).has(room_id)) return;
      pending = window.setTimeout(() => {
        pending = undefined;
        loadList();
      }, 300);
    });
    return () => {
      mounted.current = false;
      unsubscribe();
      window.clearTimeout(pending);
      request.current?.abort();
    };
  }, [isGuest, loadList, store]);

  const updateAvatar = ({avatar, id}: Room) => {
    if (isCurrent()) store.dispatch(updateRoomAvatar({avatar, id}));
  };

  return {listFailed, loadList, rooms, updateAvatar, updateMembership};
};

export default useRoomList;
