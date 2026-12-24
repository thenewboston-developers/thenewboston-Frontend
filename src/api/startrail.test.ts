import axios from 'axios';

import {DAILY_BOARD, FULL_ROUTE} from 'pages/Startrail/testFixtures';

import {claimStartrailReward, getStartrailBoard, getStartrailLeaderboard, submitStartrailResult} from './startrail';

jest.mock('axios', () => ({get: jest.fn(), post: jest.fn()}));
jest.mock('utils/authentication', () => ({authorizationHeaders: () => ({headers: {Authorization: 'Bearer member'}})}));

afterEach(() => jest.clearAllMocks());

test('loads the exact daily challenge and passes cancellation through to axios', async () => {
  const {signal} = new AbortController();
  (axios.get as jest.Mock).mockResolvedValue({data: DAILY_BOARD});
  await expect(getStartrailBoard({date: '2026-12-24'}, signal)).resolves.toBe(DAILY_BOARD);
  expect(axios.get).toHaveBeenCalledWith(expect.stringMatching(/\/api\/startrail\/board$/), {
    headers: {Authorization: 'Bearer member'},
    params: {date: '2026-12-24'},
    signal,
  });
});

test('submits the route and board identity, never a client score', async () => {
  const response = {improved: true, personal_best: {moves: 18, stars: 8}, result: {moves: 18, stars: 8}};
  const {signal} = new AbortController();
  (axios.post as jest.Mock).mockResolvedValue({data: response});
  await expect(submitStartrailResult(DAILY_BOARD, FULL_ROUTE, signal)).resolves.toBe(response);
  expect(axios.post).toHaveBeenCalledWith(
    expect.stringMatching(/\/api\/startrail\/results$/),
    {date: '2026-12-24', path: FULL_ROUTE, rules_version: 1},
    {headers: {Authorization: 'Bearer member'}, signal},
  );
});

test('retrieves leaderboard entries for the date being played, not the current browser date', async () => {
  const leaderboard = {date: '2026-12-24', entries: [], personal_best: null, rules_version: 1};
  (axios.get as jest.Mock).mockResolvedValue({data: leaderboard});
  await expect(getStartrailLeaderboard('2026-12-24')).resolves.toBe(leaderboard);
  expect(axios.get).toHaveBeenCalledWith(expect.stringMatching(/\/api\/startrail\/leaderboard$/), {
    headers: {Authorization: 'Bearer member'},
    params: {date: '2026-12-24'},
    signal: undefined,
  });
});

test.each([{entries: null}, {entries: [{rank: 1, user: null, stars: 8, moves: 18}]}, {date: '2026-12-25'}])(
  'rejects a malformed leaderboard %j without exposing it to the UI',
  async (change) => {
    (axios.get as jest.Mock).mockResolvedValue({
      data: {date: '2026-12-24', entries: [], personal_best: null, rules_version: 1, ...change},
    });
    await expect(getStartrailLeaderboard('2026-12-24')).rejects.toThrow('Invalid Startrail leaderboard');
  },
);

test.each([
  null,
  {improved: true, result: null, personal_best: {moves: 18, stars: 8}},
  {improved: true, result: {moves: 18, stars: 8}, personal_best: {moves: 10, stars: 1}},
])('rejects a malformed save response %j before reporting success', async (response) => {
  (axios.post as jest.Mock).mockResolvedValue({data: response});
  await expect(submitStartrailResult(DAILY_BOARD, FULL_ROUTE)).rejects.toThrow('Invalid Startrail result');
});

test('claims only a server-saved daily result, sending no amount or client score', async () => {
  const response = {
    personal_best: {moves: 18, stars: 8},
    reward: {already_claimed: false, amount: 37, currency: 'TNB', status: 'paid'},
  };
  const {signal} = new AbortController();
  (axios.post as jest.Mock).mockResolvedValue({data: response});
  await expect(claimStartrailReward('2026-12-24', signal)).resolves.toBe(response);
  expect(axios.post).toHaveBeenCalledWith(
    expect.stringMatching(/\/api\/startrail\/reward$/),
    {date: '2026-12-24'},
    {headers: {Authorization: 'Bearer member'}, signal},
  );
});

test.each([
  {already_claimed: false, amount: 0, currency: 'TNB', status: 'paid'},
  {already_claimed: true, amount: 37, currency: 'TNB', status: 'fund_empty'},
  {already_claimed: false, amount: 37, currency: 'USD', status: 'paid'},
  {already_claimed: false, amount: 37, currency: 'TNB', status: 'unknown'},
])('rejects an invalid coin receipt %j before displaying payment confirmation', async (reward) => {
  (axios.post as jest.Mock).mockResolvedValue({data: {personal_best: {moves: 18, stars: 8}, reward}});
  await expect(claimStartrailReward('2026-12-24')).rejects.toThrow('Invalid Startrail reward receipt');
});
