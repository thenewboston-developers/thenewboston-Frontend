import axios from 'axios';

import {getCasino} from './casino';
import {getMancalaMatches} from './mancala';
import {getTribesCatalog} from './tribes';

jest.mock('axios', () => ({get: jest.fn()}));
jest.mock('utils/authentication', () => ({authorizationHeaders: () => ({})}));

test.each([null, '<html>Unavailable</html>', {detail: 'Unavailable'}])(
  'a 200 response without game data follows the normal load failure path (%p)',
  async (data) => {
    jest.mocked(axios.get).mockResolvedValue({data, status: 200});
    await expect(getCasino()).rejects.toThrow('Invalid casino summary');
    await expect(getMancalaMatches({})).rejects.toThrow('Invalid Mancala match list');
    await expect(getTribesCatalog()).rejects.toThrow('Invalid Tribes catalog');
  },
);

const fund = {available: 0, balance: 0, currency: 'TNB', enabled: false, reserved: 0, risk_limit_bps: 100};

test.each([{fund}, {games: []}, {fund, games: [null]}, {fund: {enabled: true}, games: []}])(
  'casino polling rejects incomplete summaries (%p)',
  async (data) => {
    jest.mocked(axios.get).mockResolvedValueOnce({data});
    await expect(getCasino()).rejects.toThrow('Invalid casino summary');
  },
);

test('a closed fund with no games is still a valid summary', async () => {
  const summary = {can_manage: false, fund, games: []};
  jest.mocked(axios.get).mockResolvedValueOnce({data: summary});
  await expect(getCasino()).resolves.toBe(summary);
});

test('Mancala polling distinguishes a malformed result from an empty page', async () => {
  const page = {count: 0, next: null, previous: null, results: []};
  jest
    .mocked(axios.get)
    .mockResolvedValueOnce({data: {results: {}}})
    .mockResolvedValueOnce({data: page});
  await expect(getMancalaMatches({})).rejects.toThrow('Invalid Mancala match list');
  await expect(getMancalaMatches({})).resolves.toBe(page);
});
