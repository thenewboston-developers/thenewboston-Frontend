import {TribesApplication} from 'types/tribes';

import {requestsWaiting} from './requests';
import {testState} from './testState';

const request = (details: Partial<TribesApplication>): TribesApplication => ({
  id: 1,
  kind: 'application',
  payer: 'personal',
  status: 'pending',
  tribe_id: 1,
  user_id: 9,
  username: 'newcomer',
  ...details,
});

describe('requestsWaiting', () => {
  it('counts the applications to the country the player leads', () => {
    const state = testState();
    state.applications = [request({id: 1}), request({id: 2, user_id: 8}), request({id: 3, status: 'accepted'})];

    expect(requestsWaiting(state)).toBe(2);
  });

  it('leaves the applications to a country to its leader', () => {
    const state = testState();
    state.tribes[0].leader_id = 2;
    state.applications = [request({id: 1})];

    expect(requestsWaiting(state)).toBe(0);
  });

  it('counts the invitations sent to the player, not the ones they sent', () => {
    const state = testState();
    state.applications = [
      request({id: 1, inviter_id: 5, kind: 'invitation', tribe_id: 2, user_id: 1}),
      request({id: 2, inviter_id: 1, kind: 'invitation', tribe_id: 1, user_id: 9}),
    ];

    expect(requestsWaiting(state)).toBe(1);
  });

  it('does not count the application the player sent themselves', () => {
    const state = testState();
    state.applications = [request({id: 1, tribe_id: 2, user_id: 1})];

    expect(requestsWaiting(state)).toBe(0);
  });

  it('is nothing for a visitor', () => {
    const state = {...testState(), applications: [request({id: 1})], viewer: null};

    expect(requestsWaiting(state)).toBe(0);
  });
});
