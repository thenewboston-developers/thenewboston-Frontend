import {PATH_MESSAGES} from 'constants/paths';
import {Room} from 'types/rooms';

export const ROOM_PATH = `${PATH_MESSAGES}/rooms/:roomId`;
export const getRoomPath = (id: number): string => `${PATH_MESSAGES}/rooms/${id}`;

// Room changes share the authenticated socket. Only change types and ids travel over the socket.
// The server rechecks membership on every read, including for tabs left open after removal.
const ROOM_CHANGED = 'tnb:room-changed';
// A moderation change is one to who moderates a channel, who is muted or banned in it, or what was reported.
type Change = {
  change: 'membership' | 'message' | 'moderation' | 'read';
  changed_message_id?: number;
  kind: Room['kind'];
  room_id: number;
};

export const announceRoomChange = (detail: Change) => window.dispatchEvent(new CustomEvent(ROOM_CHANGED, {detail}));

export const listenForRoomChanges = (onChange: (change: Change) => void) => {
  const listener = (event: Event) => onChange((event as CustomEvent<Change>).detail);
  window.addEventListener(ROOM_CHANGED, listener);
  return () => window.removeEventListener(ROOM_CHANGED, listener);
};
