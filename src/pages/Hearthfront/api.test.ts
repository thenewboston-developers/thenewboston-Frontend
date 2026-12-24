import axios from 'axios';

import {api} from './api';
import {liveDataStore} from './liveDataStore';
import {trackProductEvent} from './productAnalytics';
import {reportApiFailure} from './telemetry';

let mockAccessToken: string | null = 'member-one';
jest.mock('axios', () => ({request: jest.fn(), isAxiosError: (error: any) => error?.isAxiosError === true}));
jest.mock('store', () => ({store: {getState: () => ({authentication: {accessToken: mockAccessToken}})}}));
jest.mock('utils/authentication', () => ({
  authorizationHeaders: () => ({headers: mockAccessToken ? {Authorization: `Bearer ${mockAccessToken}`} : {}}),
}));
jest.mock('utils/analytics', () => ({getAnalyticsHeaders: () => ({'X-POSTHOG-OPT-OUT': '1'})}));
jest.mock('./liveDataStore', () => ({liveDataStore: {invalidate: jest.fn()}}));
jest.mock('./productAnalytics', () => ({trackProductEvent: jest.fn()}));
jest.mock('./telemetry', () => ({reportApiFailure: jest.fn()}));

beforeEach(() => {
  jest.clearAllMocks();
  mockAccessToken = 'member-one';
});

it('uses the host API origin and Bearer token without a second session', async () => {
  (axios.request as jest.Mock).mockResolvedValue({data: {user: {username: 'one'}}});
  await expect(api('me')).resolves.toEqual({user: {username: 'one'}});
  expect(axios.request).toHaveBeenCalledWith(
    expect.objectContaining({
      url: expect.stringContaining('/api/hearthfront/me'),
      method: 'GET',
      headers: {Authorization: 'Bearer member-one', 'X-POSTHOG-OPT-OUT': '1'},
    }),
  );
  expect(liveDataStore.invalidate).not.toHaveBeenCalled();
});

it('keeps multipart uploads intact and invalidates data only after success', async () => {
  const form = new FormData();
  form.append('file', new Blob(['image']), 'fort.png');
  (axios.request as jest.Mock).mockResolvedValue({data: {fort_image_url: '/media/fort'}});
  await api('me/fort-image', 'POST', form);
  expect((axios.request as jest.Mock).mock.calls[0][0].data).toBe(form);
  expect((axios.request as jest.Mock).mock.calls[0][0].headers['Content-Type']).toBeUndefined();
  expect(liveDataStore.invalidate).toHaveBeenCalledTimes(1);
});

it.each([
  {error: 'Not enough coins.'},
  {message: 'Token expired.', code: 'token_not_valid'},
  {detail: 'Unsupported content type.'},
])('reads domain and DRF error responses', async (data) => {
  (axios.request as jest.Mock).mockRejectedValue({isAxiosError: true, response: {status: 400, data}});
  await expect(api('packs', 'POST', {})).rejects.toMatchObject({
    message: data.error ?? data.message ?? data.detail,
    status: 400,
  });
  expect(liveDataStore.invalidate).not.toHaveBeenCalled();
});

it.each(['success', 'failure'])('rejects an old account %s before cache or telemetry side effects', async (outcome) => {
  let finish!: (value: unknown) => void;
  (axios.request as jest.Mock).mockImplementation(
    () =>
      new Promise((resolve, reject) => {
        finish = outcome === 'success' ? resolve : reject;
      }),
  );
  const request = api('packs', 'POST', {});
  mockAccessToken = 'member-two';
  finish(outcome === 'success' ? {data: {cards: []}} : {isAxiosError: true, response: {status: 500, data: {}}});
  await expect(request).rejects.toMatchObject({status: 409});
  expect(liveDataStore.invalidate).not.toHaveBeenCalled();
  expect(reportApiFailure).not.toHaveBeenCalled();
  expect(trackProductEvent).not.toHaveBeenCalledWith('product_action_failed', expect.anything());
});

it('leaves public requests anonymous for signed-out visitors', async () => {
  mockAccessToken = null;
  (axios.request as jest.Mock).mockResolvedValue({data: {results: []}});
  await api('leaderboard');
  expect((axios.request as jest.Mock).mock.calls[0][0].headers.Authorization).toBeUndefined();
});
