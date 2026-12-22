import {createSlice, PayloadAction} from '@reduxjs/toolkit';

import {ROOM_LISTS} from 'constants/store';
import {LOGOUT_USER} from 'store/actions';
import {setAuthentication} from 'store/authentication';
import {setSelf} from 'store/self';
import {Room, RoomShortcut} from 'types/rooms';

export interface ChannelList {
  channels: Room[];
  hasMore: boolean;
  page: number;
}

interface RoomLists {
  ownerId: number | null;
  publicChannels: ChannelList | null;
  rooms: RoomShortcut[];
}

const initialState: RoomLists = {ownerId: null, publicChannels: null, rooms: []};

// Only the shortcuts survive navigation. Group rosters and moderation details stay in the open thread.
const shortcut = ({avatar, has_unread, id, kind, name}: RoomShortcut): RoomShortcut => ({
  avatar,
  has_unread,
  id,
  kind,
  name,
});

const roomLists = createSlice({
  extraReducers: (builder) => {
    builder
      .addCase(LOGOUT_USER, () => initialState)
      .addCase(setAuthentication, () => initialState)
      .addCase(setSelf, (state, {payload}) => {
        if (payload.id !== state.ownerId) return initialState;
        return state;
      });
  },
  initialState,
  name: ROOM_LISTS,
  reducers: {
    setMemberRooms: (state, {payload}: PayloadAction<{rooms: RoomShortcut[]; userId: number}>) => {
      state.ownerId = payload.userId;
      state.rooms = payload.rooms.map(shortcut);
    },
    setPublicChannels: (state, {payload}: PayloadAction<ChannelList>) => {
      state.publicChannels = payload;
    },
    updateRoomAvatar: (state, {payload}: PayloadAction<Pick<Room, 'avatar' | 'id'>>) => {
      const room = state.rooms.find(({id}) => id === payload.id);
      if (room) room.avatar = payload.avatar;
    },
  },
});

export const {setMemberRooms, setPublicChannels, updateRoomAvatar} = roomLists.actions;
export default roomLists.reducer;
