import axios from 'axios';

import {CreateCommentRequest, PaginatedResponse, PopularPost, PostImage, PostLike, PostReaction} from 'types';
import {Room, RoomComment, RoomMessage, RoomModeration, RoomReportReason, RoomRestriction} from 'types/rooms';
import {authorizationFormHeaders, authorizationHeaders} from 'utils/authentication';

const options = () => ({...authorizationHeaders(), timeout: 20000});
const BASE_URL = `${process.env.REACT_APP_API_URL}/api/rooms`;

export interface ChannelChanges {
  avatar?: File | null;
  description?: string;
}

type NewRoom = ChannelChanges & {kind: Room['kind']; member_ids?: number[]; name: string};

// Keep ordinary creates and edits (including an explicit null to remove the avatar) as JSON.
const roomRequest = (data: ChannelChanges | NewRoom) => {
  if (!data.avatar) return {body: data, config: options()};
  const body = new FormData();
  if ('kind' in data) {
    body.append('kind', data.kind);
    body.append('name', data.name);
  }
  if (data.description !== undefined) body.append('description', data.description);
  body.append('avatar', data.avatar);
  return {body, config: {...authorizationFormHeaders(), timeout: 60000}};
};

export const addRoomMembers = async (id: number, memberIds: number[]): Promise<void> => {
  await axios.post(`${BASE_URL}/${id}/members`, {member_ids: memberIds}, options());
};

export const createRoom = async (data: NewRoom): Promise<Room> => {
  const {body, config} = roomRequest(data);
  return (await axios.post<Room>(BASE_URL, body, config)).data;
};

// An image of a message that is about to be sent. Its id is then listed in the message.
export const createRoomImage = async (id: number, file: File, signal?: AbortSignal): Promise<PostImage> => {
  const data = new FormData();
  data.append('image', file);
  return (await axios.post<PostImage>(`${BASE_URL}/${id}/images`, data, {...authorizationFormHeaders(), signal})).data;
};

export const deleteRoom = async (id: number): Promise<void> => {
  await axios.delete(`${BASE_URL}/${id}`, options());
};

export const deleteRoomMessage = async (id: number, messageId: number): Promise<void> => {
  await axios.delete(`${BASE_URL}/${id}/messages/${messageId}`, options());
};

// Leaves a reported message where it is and takes it off the list of the moderators
export const dismissRoomReports = async (id: number, messageId: number): Promise<void> => {
  await axios.delete(`${BASE_URL}/${id}/messages/${messageId}/reports`, options());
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

export const getRoomModeration = async (id: number, signal?: AbortSignal): Promise<RoomModeration> =>
  (await axios.get<RoomModeration>(`${BASE_URL}/${id}/moderation`, {...options(), signal})).data;

export const getRoomPopularPosts = async (id: number, signal: AbortSignal): Promise<PopularPost[]> =>
  (await axios.get<PopularPost[]>(`${BASE_URL}/${id}/popular`, {...options(), signal})).data;

export const getRooms = async (signal?: AbortSignal): Promise<Room[]> =>
  (await axios.get<{results: Room[]}>(BASE_URL, {...options(), signal})).data.results;

export const joinRoom = async (id: number): Promise<Room> =>
  (await axios.post<Room>(`${BASE_URL}/${id}/join`, {}, options())).data;

export const leaveRoom = async (id: number): Promise<void> => {
  await axios.post(`${BASE_URL}/${id}/leave`, {}, options());
};

export const liftRoomRestriction = async (id: number, userId: number): Promise<void> => {
  await axios.delete(`${BASE_URL}/${id}/restrictions/${userId}`, options());
};

export const markRoomRead = async (id: number, messageId: number): Promise<void> => {
  await axios.post(`${BASE_URL}/${id}/read`, {message_id: messageId}, options());
};

export const removeRoomMember = async (id: number, userId: number): Promise<void> => {
  await axios.delete(`${BASE_URL}/${id}/members/${userId}`, options());
};

export const reportRoomMessage = async (
  id: number,
  messageId: number,
  data: {details: string; reason: RoomReportReason},
): Promise<void> => {
  await axios.post(`${BASE_URL}/${id}/messages/${messageId}/report`, data, options());
};

// A mute needs a duration, in seconds. A ban without one lasts until a moderator lifts it.
export const restrictRoomMember = async (
  id: number,
  data: {duration: number | null; kind: RoomRestriction['kind']; reason: string; user_id: number},
): Promise<void> => {
  await axios.post(`${BASE_URL}/${id}/restrictions`, data, options());
};

export const sendRoomMessage = async (
  id: number,
  data: {client_id: string; content: string; image_ids?: number[]},
): Promise<RoomMessage> => (await axios.post<RoomMessage>(`${BASE_URL}/${id}/messages`, data, options())).data;

export const setRoomModerator = async (id: number, userId: number, isModerator: boolean): Promise<void> => {
  const url = `${BASE_URL}/${id}/moderators/${userId}`;
  if (isModerator) await axios.put(url, {}, options());
  else await axios.delete(url, options());
};

export const updateChannel = async (id: number, changes: ChannelChanges): Promise<Room> => {
  const {body, config} = roomRequest(changes);
  return (await axios.patch<Room>(`${BASE_URL}/${id}`, body, config)).data;
};

export const updateRoomMessage = async (id: number, messageId: number, content: string): Promise<RoomMessage> =>
  (await axios.patch<RoomMessage>(`${BASE_URL}/${id}/messages/${messageId}`, {content}, options())).data;

export const createRoomComment = async (
  id: number,
  messageId: number,
  data: Omit<CreateCommentRequest, 'post'> & {client_id: string},
): Promise<RoomComment> =>
  (await axios.post<RoomComment>(`${BASE_URL}/${id}/messages/${messageId}/comments`, data, options())).data;

export const deleteRoomComment = async (id: number, messageId: number, commentId: number): Promise<void> => {
  await axios.delete(`${BASE_URL}/${id}/messages/${messageId}/comments/${commentId}`, options());
};

export const getRoomMessage = async (id: number, messageId: number): Promise<RoomMessage> =>
  (await axios.get<RoomMessage>(`${BASE_URL}/${id}/messages/${messageId}`, options())).data;

export const getRoomMessageLikes = async (
  id: number,
  messageId: number,
  page: number,
): Promise<PaginatedResponse<PostLike>> =>
  (
    await axios.get<PaginatedResponse<PostLike>>(`${BASE_URL}/${id}/messages/${messageId}/likes`, {
      ...options(),
      params: {page},
    })
  ).data;

export const setRoomMessageLike = async (
  id: number,
  messageId: number,
  added: boolean,
): Promise<{is_liked: boolean; like_count: number}> => {
  const url = `${BASE_URL}/${id}/messages/${messageId}/like`;
  return (added ? await axios.put(url, {}, options()) : await axios.delete(url, options())).data;
};

export const setRoomMessageReaction = async (
  id: number,
  messageId: number,
  emoji: string,
  added: boolean,
): Promise<PostReaction[]> => {
  const url = `${BASE_URL}/${id}/messages/${messageId}/reactions`;
  const response = added
    ? await axios.post(url, {emoji}, options())
    : await axios.delete(url, {...options(), data: {emoji}});
  return response.data.reactions;
};

export const updateRoomComment = async (
  id: number,
  messageId: number,
  commentId: number,
  data: Partial<Omit<CreateCommentRequest, 'post'>>,
): Promise<RoomComment> =>
  (await axios.patch<RoomComment>(`${BASE_URL}/${id}/messages/${messageId}/comments/${commentId}`, data, options()))
    .data;
