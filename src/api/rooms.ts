import axios from 'axios';

import {Room, RoomMessage} from 'types/rooms';
import {authorizationHeaders} from 'utils/authentication';

const options = () => ({...authorizationHeaders(), timeout: 20000});
const BASE_URL = `${process.env.REACT_APP_API_URL}/api/rooms`;

export const addRoomMembers = async (id: number, memberIds: number[]): Promise<void> => {
  await axios.post(`${BASE_URL}/${id}/members`, {member_ids: memberIds}, options());
};

export const createRoom = async (data: {kind: Room['kind']; member_ids?: number[]; name: string}): Promise<Room> =>
  (await axios.post<Room>(BASE_URL, data, options())).data;

export const deleteRoomMessage = async (id: number, messageId: number): Promise<void> => {
  await axios.delete(`${BASE_URL}/${id}/messages/${messageId}`, options());
};

export const getChannels = async (query: string, page: number, signal?: AbortSignal) =>
  (
    await axios.get<{next: string | null; results: Room[]}>(`${BASE_URL}/channels`, {
      ...options(),
      params: {page, q: query},
      signal,
    })
  ).data;

export interface PostOptions {
  channels: Pick<Room, 'id' | 'name'>[];
  last_channel_id: number | null;
}

export const getPostOptions = async (signal: AbortSignal): Promise<PostOptions> =>
  (await axios.get<PostOptions>(`${BASE_URL}/post-options`, {...options(), signal})).data;

export const getRoom = async (id: number, signal?: AbortSignal): Promise<Room> =>
  (await axios.get<Room>(`${BASE_URL}/${id}`, {...options(), signal})).data;

export const getRoomMessages = async (id: number, before?: number, limit?: number) =>
  (
    await axios.get<{has_more: boolean; results: RoomMessage[]}>(`${BASE_URL}/${id}/messages`, {
      ...options(),
      params: {before, limit},
    })
  ).data;

export const getRooms = async (signal?: AbortSignal): Promise<Room[]> =>
  (await axios.get<{results: Room[]}>(BASE_URL, {...options(), signal})).data.results;

export const joinRoom = async (id: number): Promise<Room> =>
  (await axios.post<Room>(`${BASE_URL}/${id}/join`, {}, options())).data;

export const leaveRoom = async (id: number): Promise<void> => {
  await axios.post(`${BASE_URL}/${id}/leave`, {}, options());
};

export const markRoomRead = async (id: number, messageId: number): Promise<void> => {
  await axios.post(`${BASE_URL}/${id}/read`, {message_id: messageId}, options());
};

export const removeRoomMember = async (id: number, userId: number): Promise<void> => {
  await axios.delete(`${BASE_URL}/${id}/members/${userId}`, options());
};

export const sendRoomMessage = async (id: number, data: {client_id: string; content: string}): Promise<RoomMessage> =>
  (await axios.post<RoomMessage>(`${BASE_URL}/${id}/messages`, data, options())).data;

export const updateRoomMessage = async (id: number, messageId: number, content: string): Promise<RoomMessage> =>
  (await axios.patch<RoomMessage>(`${BASE_URL}/${id}/messages/${messageId}`, {content}, options())).data;
