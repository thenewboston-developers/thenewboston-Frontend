import axios from 'axios';

import {createRoom, updateChannel} from './rooms';

jest.mock('axios', () => ({patch: jest.fn(), post: jest.fn()}));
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
