import {TribesApplication, TribesState} from 'types/tribes';

import {testState} from '../testState';

import {
  feePayerId,
  feeSum,
  freeBeds,
  joinFee,
  payerNote,
  requestView,
  sortRequests,
  tournamentFull,
} from './membership';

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

test('the fee is a set amount for each citizen the country already has', () => {
  expect(joinFee(state, state.tribes[0])).toBe(40);
  expect(joinFee(state, state.tribes[1])).toBe(20);
  expect(feeSum(state, state.tribes[0])).toBe('20 TNB × 2 citizens');
  expect(feeSum(state, state.tribes[1])).toBe('20 TNB × 1 citizen');
});

test('counts free beds and never goes below none', () => {
  expect(freeBeds(state.tribes[0])).toBe(2);
  state.tribes[0].shelter = 1;
  expect(freeBeds(state.tribes[0])).toBe(0);
});

test('names the player who answers for the account that pays', () => {
  expect(feePayerId(request({payer: 'personal'}), state.tribes[0])).toBe(99);
  expect(feePayerId(request({payer: 'inviter'}), state.tribes[0])).toBe(1);
  expect(feePayerId(request({payer: 'tribe'}), state.tribes[0])).toBe(1);
  expect(feePayerId(request({payer: 'tribe'}))).toBeNull();
});

test('a tournament is full once every place is taken', () => {
  expect(tournamentFull(state)).toBe(false);
  state.tournament.player_count = 100;
  expect(tournamentFull(state)).toBe(true);
});

test('says whether the chosen account can cover the fee', () => {
  const country = state.tribes[0];
  expect(payerNote('personal', 40, state, country)).toEqual({
    text: 'The invited player pays from their own wallet when they accept.',
    tone: 'plain',
  });
  expect(payerNote('personal', 40, state, country, 'kai').text).toBe(
    'kai pays from their own wallet when they accept.',
  );
  expect(payerNote('tribe', 40, state, country)).toEqual({text: 'The treasury holds 200 TNB.', tone: 'plain'});
  expect(payerNote('inviter', 40, state, country)).toEqual({text: 'Your wallet holds 1,000 TNB.', tone: 'plain'});
  country.treasury = 10;
  expect(payerNote('tribe', 40, state, country)).toEqual({
    text: 'The treasury holds 10 TNB, less than the fee. Top it up before they accept.',
    tone: 'warn',
  });
});

test('a leader sees the invitation they sent and can withdraw it', () => {
  expect(requestView(state, request())).toEqual({
    answer: null,
    confirm: false,
    country: undefined,
    detail: 'Fee now 40 TNB, paid from United States’ treasury',
    fee: 40,
    kind: 'Invitation',
    notes: [],
    refuse: {action: 'withdraw_invite', text: 'Withdraw'},
    title: 'kai is invited to United States',
  });
});

test('the payer is asked to agree again when the fee rose above what they agreed to', () => {
  const view = requestView(state, request({max_fee: 20}));
  expect(view.confirm).toBe(true);
  expect(view.notes).toEqual([
    {
      text: 'The fee rose to 40 TNB. You agreed to 20 TNB, so nothing is charged until you agree to the new fee.',
      tone: 'warn',
    },
  ]);
  // A request sent before fees were capped has no agreed amount, so nothing is asked
  expect(requestView(state, request({max_fee: undefined})).confirm).toBe(false);
  // A fee that fell needs no new agreement
  expect(requestView(state, request({max_fee: 60})).confirm).toBe(false);
});

test('an invited player sees who invited them, who pays and what holds the invitation up', () => {
  asNewcomer();
  const view = requestView(state, request());
  expect(view.title).toBe('United States invited you');
  expect(view.detail).toBe('Invited by maya · Fee now 40 TNB, paid from United States’ treasury');
  expect(view.country).toBe(state.tribes[0]);
  expect(view.answer).toEqual({action: 'accept_invite', blocked: false, text: 'Accept'});
  expect(view.refuse).toEqual({action: 'decline_invite', text: 'Decline'});
  const risen = requestView(state, request({max_fee: 20}));
  expect(risen.answer!.blocked).toBe(true);
  expect(risen.confirm).toBe(false);
  expect(risen.notes[0].text).toBe(
    'The fee rose to 40 TNB. maya agreed to 20 TNB and has to agree to the new fee first.',
  );
});

test('an invited player who pays is shown the new fee on the button they press', () => {
  asNewcomer();
  const view = requestView(state, request({max_fee: 20, payer: 'personal'}));
  expect(view.detail).toBe('Invited by maya · Fee now 40 TNB, paid from your wallet');
  expect(view.answer).toEqual({action: 'accept_invite', blocked: false, text: 'Accept and pay 40 TNB'});
  expect(view.notes).toEqual([{text: 'The fee was 20 TNB when this was sent. It is 40 TNB now.', tone: 'warn'}]);
  state.viewer!.wallet_balance = 10;
  const short = requestView(state, request({payer: 'personal'}));
  expect(short.answer!.blocked).toBe(true);
  expect(short.notes).toEqual([{text: 'Your wallet holds 10 TNB, less than the fee.', tone: 'warn'}]);
});

test('an invitation cannot be accepted without a bed or a place in the tournament', () => {
  asNewcomer();
  state.tribes[0].shelter = 2;
  state.tournament.player_count = 100;
  const view = requestView(state, request());
  expect(view.answer!.blocked).toBe(true);
  expect(view.notes.map((note) => note.text)).toEqual([
    'Every bed in United States is taken. You can accept once a house is built.',
    'This tournament has reached its player limit.',
  ]);
});

test('a leader approves or rejects an application and is told when the country is full or short', () => {
  const application = request({inviter_id: null, kind: 'application', payer: 'personal'});
  expect(requestView(state, application)).toEqual({
    answer: {action: 'approve_join', blocked: false, text: 'Approve'},
    confirm: false,
    country: undefined,
    detail: 'Fee now 40 TNB, paid from kai’s wallet',
    fee: 40,
    kind: 'Application',
    notes: [],
    refuse: {action: 'reject_join', text: 'Reject'},
    title: 'kai wants to join United States',
  });
  // The applicant agreed to less than the fee is now, so approving waits for them
  const risen = requestView(state, {...application, max_fee: 20});
  expect(risen.answer!.blocked).toBe(true);
  expect(risen.notes[0].text).toBe(
    'The fee rose to 40 TNB. kai agreed to 20 TNB and has to agree to the new fee first.',
  );
  state.tribes[0].shelter = 2;
  state.tribes[0].treasury = 10;
  const full = requestView(state, {...application, payer: 'tribe'});
  expect(full.answer!.blocked).toBe(true);
  expect(full.notes.map((note) => note.text)).toEqual([
    'Every bed is taken. Build a house before welcoming another citizen.',
    'The treasury holds 10 TNB, less than the fee.',
  ]);
});

test('an applicant follows their own application and can cancel it', () => {
  state.viewer = {...state.viewer!, id: 2, username: 'alex'};
  const own = request({
    inviter_id: null,
    kind: 'application',
    max_fee: 20,
    payer: 'personal',
    tribe_id: 2,
    user_id: 2,
    username: 'alex',
  });
  const view = requestView(state, own);
  expect(view.title).toBe('You applied to India');
  expect(view.detail).toBe('Fee now 20 TNB, paid from your wallet');
  expect(view.answer).toBeNull();
  expect(view.confirm).toBe(false);
  expect(view.refuse).toEqual({action: 'cancel_application', text: 'Cancel application'});
  expect(view.country).toBe(state.tribes[1]);
  // The applicant pays and the leader answers, so a higher fee comes back to the applicant to agree to
  expect(requestView(state, {...own, max_fee: 10}).confirm).toBe(true);
});

test('what the viewer has to act on comes first', () => {
  const sent = request({id: 3});
  const application = request({id: 7, inviter_id: null, kind: 'application', payer: 'personal', username: 'nova'});
  const risen = request({id: 9, max_fee: 20, username: 'broke'});
  expect(sortRequests(state, [sent, application, risen]).map((entry) => entry.id)).toEqual([7, 9, 3]);
});
