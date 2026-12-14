import axios from 'axios';

import {
  acceptBountyApplication,
  applyToBounty,
  getBounties,
  getContributorRecord,
  performBountyTransition,
  rejectBountyApplication,
} from 'api/marketplace';

jest.mock('axios', () => ({get: jest.fn(), patch: jest.fn(), post: jest.fn()}));
jest.mock('utils/authentication', () => ({authorizationHeaders: () => ({headers: {Authorization: 'Bearer token'}})}));

const BASE_URL = `${process.env.REACT_APP_API_URL}/api/marketplace`;
const AUTHORIZATION = {headers: {Authorization: 'Bearer token'}};

beforeEach(() => {
  (axios.get as jest.Mock).mockResolvedValue({data: {count: 0, next: null, previous: null, results: []}});
  (axios.post as jest.Mock).mockResolvedValue({data: {id: 4}});
});

it('lists bounties with the filters, the session and a way to cancel', async () => {
  const controller = new AbortController();

  await getBounties({category: 'frontend', ordering: '-reward', page: 2, skill: 'react,css'}, controller.signal);

  expect(axios.get).toHaveBeenCalledWith(`${BASE_URL}/bounties`, {
    ...AUTHORIZATION,
    params: {category: 'frontend', ordering: '-reward', page: 2, skill: 'react,css'},
    signal: controller.signal,
  });
});

it('sends each transition to its own endpoint with the request ID and the version that was seen', async () => {
  const body = {expected_version: 3, reason: 'Out of scope', request_id: 'request-1'};

  await performBountyTransition(4, 'dispute', body);

  expect(axios.post).toHaveBeenCalledWith(`${BASE_URL}/bounties/4/dispute`, body, AUTHORIZATION);
});

it('applies, accepts and declines through the application endpoints', async () => {
  const application = {estimated_days: 5, experience: '', links: [], proposal: 'Plan', request_id: 'request-2'};

  await applyToBounty(4, application);
  await acceptBountyApplication(4, 9, {expected_version: 2, request_id: 'request-3'});
  await rejectBountyApplication(4, 10);

  expect((axios.post as jest.Mock).mock.calls).toEqual([
    [`${BASE_URL}/bounties/4/apply`, application, AUTHORIZATION],
    [`${BASE_URL}/bounties/4/applications/9/accept`, {expected_version: 2, request_id: 'request-3'}, AUTHORIZATION],
    [`${BASE_URL}/bounties/4/applications/10/reject`, {}, AUTHORIZATION],
  ]);
});

it('reads a public contributor record without the session', async () => {
  await getContributorRecord(7);

  expect(axios.get).toHaveBeenCalledWith(`${BASE_URL}/contributors/7`, {signal: undefined});
});
