import axios from 'axios';

import {getUserGaming} from './gaming';

jest.mock('axios', () => ({get: jest.fn()}));
jest.mock('utils/authentication', () => ({authorizationHeaders: () => ({headers: {Authorization: 'Bearer token'}})}));

describe('the gaming record of a member', () => {
  test('it is read from the address of the member', async () => {
    const gaming = {casino: [], games: [], recent: [], tribes: {summary: {}, tournaments: []}};
    (axios.get as jest.Mock).mockResolvedValue({data: gaming});
    const {signal} = new AbortController();

    await expect(getUserGaming(7, signal)).resolves.toBe(gaming);
    expect(axios.get).toHaveBeenCalledWith(expect.stringMatching(/\/api\/user\/7\/games$/), {
      headers: {Authorization: 'Bearer token'},
      signal,
    });
  });
});
