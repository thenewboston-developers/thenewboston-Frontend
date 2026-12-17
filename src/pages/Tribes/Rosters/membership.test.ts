import {TribesApplication, TribesState} from 'types/tribes';

import {testState} from '../testState';

import {invitationView, membershipOpen, pendingInvitations} from './membership';

let state: TribesState;
const request = (values: Partial<TribesApplication> = {}): TribesApplication => ({
  id: 5,
  inviter_id: 1,
  kind: 'invitation',
  max_fee: 40,
  payer: 'tribe',
  status: 'pending',
  tribe_id: 1,
  user_id: 99,
  username: 'kai',
  ...values,
});
// The invited player, who is not in the tournament yet
const asNewcomer = () => {
  state.viewer = {...state.viewer!, id: 99, is_participant: false, tribe_id: null, username: 'kai'};
};

beforeEach(() => {
  state = testState();
});

test.each(['upcoming', 'active'] as const)('enrollment stays open throughout %s regardless of capacity', (status) => {
  state.tournament.status = status;
  state.tournament.max_players = 1;
  state.tournament.player_count = 200;
  const end = Date.parse(state.tournament.ends_at);
  expect(membershipOpen(state, end - 1)).toBe(true);
  expect(membershipOpen(state, end)).toBe(false);
});
test('a finished tournament is closed even if ended early', () => {
  state.tournament.status = 'finished';
  expect(membershipOpen(state, Date.parse(state.server_time))).toBe(false);
});
test('only pending invitations are actionable', () => {
  state.applications = [request(), request({id: 6, kind: 'application'}), request({id: 7, status: 'withdrawn'})];
  expect(pendingInvitations(state)).toEqual([request()]);
});
test('the leader can withdraw and the recipient can answer an invitation', () => {
  expect(invitationView(state, request())).toMatchObject({
    canWithdraw: true,
    mine: false,
    title: 'kai is invited to United States',
  });
  asNewcomer();
  expect(invitationView(state, request())).toMatchObject({
    canWithdraw: false,
    country: state.tribes[0],
    mine: true,
    title: 'United States invited you',
  });
});
