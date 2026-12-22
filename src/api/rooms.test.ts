import axios from 'axios';

import {
  createRoom,
  createRoomComment,
  deleteRoomComment,
  getRoomMessage,
  getRoomMessageLikes,
  setRoomMessageLike,
  setRoomMessageReaction,
  updateChannel,
  updateRoomComment,
} from './rooms';

jest.mock('axios', () => ({delete: jest.fn(), get: jest.fn(), patch: jest.fn(), post: jest.fn(), put: jest.fn()}));
jest.mock('utils/authentication', () => ({
  authorizationFormHeaders: () => ({headers: {Authorization: 'Bearer token', 'Content-Type': 'multipart/form-data'}}),
  authorizationHeaders: () => ({headers: {Authorization: 'Bearer token'}}),
}));

const avatar = new File(['photo'], 'avatar.png', {type: 'image/png'});
const channel = {avatar: '/channels/avatar.jpg', description: 'Talk about trees', id: 7};

beforeEach(() => {
  jest.resetAllMocks();
  jest.mocked(axios.patch).mockResolvedValue({data: channel});
  jest.mocked(axios.post).mockResolvedValue({data: channel});
});

it('uploads the image with the other fields in one authenticated create', async () => {
  const data = {avatar, description: channel.description, kind: 'channel' as const, name: 'bonsai'};
  await expect(createRoom(data)).resolves.toBe(channel);
  const [url, body, config] = jest.mocked(axios.post).mock.calls[0];
  expect(url).toMatch(/\/api\/rooms$/);
  expect(config?.headers).toMatchObject({Authorization: 'Bearer token', 'Content-Type': 'multipart/form-data'});
  expect(Object.fromEntries(body as FormData)).toEqual(data);
});

it('replaces an avatar without changing the description and can clear both fields using JSON', async () => {
  await expect(updateChannel(7, {avatar})).resolves.toBe(channel);
  const [url, body] = jest.mocked(axios.patch).mock.calls[0];
  expect(url).toMatch(/\/api\/rooms\/7$/);
  expect(Object.fromEntries(body as FormData)).toEqual({avatar});
  await updateChannel(7, {avatar: null, description: ''});
  expect(axios.patch).toHaveBeenLastCalledWith(
    url,
    {avatar: null, description: ''},
    expect.objectContaining({headers: {Authorization: 'Bearer token'}}),
  );
});

it('keeps group membership and text-only updates in JSON', async () => {
  const group = {kind: 'group' as const, member_ids: [2], name: 'Weekend'};
  await createRoom(group);
  expect(axios.post).toHaveBeenCalledWith(expect.any(String), group, expect.any(Object));
  await updateChannel(7, {description: 'New topic'});
  expect(axios.patch).toHaveBeenCalledWith(expect.any(String), {description: 'New topic'}, expect.any(Object));
});

it('scopes comment creation, mentions, tip idempotency, editing and deletion to the channel post', async () => {
  const data = {
    client_id: '28f33685-5566-4820-b888-89dd44199841',
    content: 'Thanks @Maya',
    mentioned_user_ids: [8],
    price_amount: 5,
    price_currency: 2,
  };
  await createRoomComment(7, 12, data);
  expect(axios.post).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/api\/rooms\/7\/messages\/12\/comments$/),
    data,
    expect.objectContaining({headers: {Authorization: 'Bearer token'}}),
  );
  await updateRoomComment(7, 12, 42, {content: 'Updated', mentioned_user_ids: []});
  expect(axios.patch).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/api\/rooms\/7\/messages\/12\/comments\/42$/),
    {content: 'Updated', mentioned_user_ids: []},
    expect.any(Object),
  );
  await deleteRoomComment(7, 12, 42);
  expect(axios.delete).toHaveBeenCalledWith(
    expect.stringMatching(/\/api\/rooms\/7\/messages\/12\/comments\/42$/),
    expect.any(Object),
  );
});

it('sends an emoji in both reaction writes and returns the authoritative reaction list', async () => {
  const reactions = [{count: 1, emoji: '👍', user_ids: [1], usernames: ['Bucky']}];
  jest.mocked(axios.post).mockResolvedValueOnce({data: {reactions}});
  jest.mocked(axios.delete).mockResolvedValueOnce({data: {reactions: []}});
  await expect(setRoomMessageReaction(7, 12, '👍', true)).resolves.toBe(reactions);
  expect(axios.post).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/rooms\/7\/messages\/12\/reactions$/),
    {emoji: '👍'},
    expect.any(Object),
  );
  await expect(setRoomMessageReaction(7, 12, '👍', false)).resolves.toEqual([]);
  expect(axios.delete).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/rooms\/7\/messages\/12\/reactions$/),
    expect.objectContaining({data: {emoji: '👍'}, headers: {Authorization: 'Bearer token'}}),
  );
});

it('uses idempotent like writes and scoped detail and paginated likes reads', async () => {
  jest.mocked(axios.put).mockResolvedValueOnce({data: {is_liked: true, like_count: 1}});
  jest.mocked(axios.delete).mockResolvedValueOnce({data: {is_liked: false, like_count: 0}});
  jest.mocked(axios.get).mockResolvedValue({data: {id: 12}});
  await expect(setRoomMessageLike(7, 12, true)).resolves.toEqual({is_liked: true, like_count: 1});
  expect(axios.put).toHaveBeenCalledWith(
    expect.stringMatching(/\/rooms\/7\/messages\/12\/like$/),
    {},
    expect.any(Object),
  );
  await expect(setRoomMessageLike(7, 12, false)).resolves.toEqual({is_liked: false, like_count: 0});
  await getRoomMessage(7, 12);
  expect(axios.get).toHaveBeenLastCalledWith(expect.stringMatching(/\/rooms\/7\/messages\/12$/), expect.any(Object));
  await getRoomMessageLikes(7, 12, 2);
  expect(axios.get).toHaveBeenLastCalledWith(
    expect.stringMatching(/\/rooms\/7\/messages\/12\/likes$/),
    expect.objectContaining({params: {page: 2}}),
  );
});
