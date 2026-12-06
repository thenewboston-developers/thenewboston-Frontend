import {TribesApplication, TribesState} from 'types/tribes';

import {testState} from '../testState';

import {
  applyPlan,
  feePayerId,
  feeSum,
  freeHouses,
  joinFee,
  movingNote,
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

test('counts free houses and never goes below none', () => {
  expect(freeHouses(state.tribes[0])).toBe(2);
  state.tribes[0].shelter = 1;
  expect(freeHouses(state.tribes[0])).toBe(0);
});

test('names the player who answers for the account that pays', () => {
  expect(feePayerId(request({inviter_id: null, kind: 'application', payer: 'personal'}), state.tribes[0])).toBe(99);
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

test('an invitation keeps the fee it was sent at, so nobody has to agree again when the country grows', () => {
  // Sent at 20 TNB, before the country had its second citizen
  const kept = requestView(state, request({max_fee: 20}));
  expect(kept.detail).toBe('Fee 20 TNB, kept from when it was sent, paid from United States’ treasury');
  expect(kept.fee).toBe(20);
  expect(kept.confirm).toBe(false);
  expect(kept.notes).toEqual([]);
  // A fee that fell is the one that is charged
  expect(requestView(state, request({max_fee: 60})).fee).toBe(40);
  // An invitation sent before fees were kept costs what joining costs now
  expect(requestView(state, request({max_fee: undefined})).fee).toBe(40);
});

test('an applicant who pays is asked to agree again when the fee rose above what they agreed to', () => {
  asNewcomer();
  const application = (values: Partial<TribesApplication>) =>
    request({inviter_id: null, kind: 'application', payer: 'personal', ...values});
  const view = requestView(state, application({max_fee: 20}));
  expect(view.confirm).toBe(true);
  expect(view.fee).toBe(40);
  expect(view.notes).toEqual([
    {
      text: 'The fee rose to 40 TNB. You agreed to 20 TNB, so nothing is charged until you agree to the new fee.',
      tone: 'warn',
    },
  ]);
  // A request sent before fees were capped has no agreed amount, so nothing is asked
  expect(requestView(state, application({max_fee: undefined})).confirm).toBe(false);
  // A fee that fell needs no new agreement
  expect(requestView(state, application({max_fee: 60})).confirm).toBe(false);
});

test('an invited player sees who invited them and who pays, and a fee that rose does not hold them up', () => {
  asNewcomer();
  const view = requestView(state, request());
  expect(view.title).toBe('United States invited you');
  expect(view.detail).toBe('Invited by maya · Free for you: the 40 TNB fee is paid from United States’ treasury');
  expect(view.country).toBe(state.tribes[0]);
  expect(view.answer).toEqual({action: 'accept_invite', blocked: false, text: 'Accept'});
  expect(view.refuse).toEqual({action: 'decline_invite', text: 'Decline'});
  const kept = requestView(state, request({max_fee: 20}));
  expect(kept.detail).toBe('Invited by maya · Free for you: the 20 TNB fee is paid from United States’ treasury');
  expect(kept.answer).toEqual({action: 'accept_invite', blocked: false, text: 'Accept'});
  expect(kept.notes).toEqual([]);
});

test('an invited player is never asked to pay, whatever their own wallet holds', () => {
  asNewcomer();
  state.viewer!.wallet_balance = 0;
  const view = requestView(state, request({payer: 'inviter'}));
  expect(view.detail).toBe('Invited by maya · Free for you: the 40 TNB fee is paid from maya’s wallet');
  expect(view.answer).toEqual({action: 'accept_invite', blocked: false, text: 'Accept'});
  expect(view.notes).toEqual([]);
});

test('an invitation cannot be accepted without a free house or a place in the tournament', () => {
  asNewcomer();
  state.tribes[0].shelter = 2;
  state.tournament.player_count = 100;
  const view = requestView(state, request());
  expect(view.answer!.blocked).toBe(true);
  expect(view.notes.map((note) => note.text)).toEqual([
    'Every house in United States is taken. You can accept once another is built.',
    'This tournament has reached its player limit.',
  ]);
});

test('a leader approves or declines an application and is told when the country is full or short', () => {
  const application = request({inviter_id: null, kind: 'application', payer: 'personal'});
  expect(requestView(state, application)).toEqual({
    answer: {action: 'approve_join', blocked: false, text: 'Approve'},
    confirm: false,
    country: undefined,
    detail: 'Fee now 40 TNB, paid from kai’s wallet',
    fee: 40,
    kind: 'Application',
    notes: [],
    refuse: {action: 'reject_join', text: 'Decline'},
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
    'Every house is taken. Build another before welcoming a new citizen.',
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
  // An invitation whose country grew keeps its fee, so it waits for nothing from the leader
  const kept = request({id: 9, max_fee: 20, username: 'broke'});
  expect(sortRequests(state, [sent, kept, application]).map((entry) => entry.id)).toEqual([7, 3, 9]);
});

test('an applicant is told what joining costs, and that a wallet too small leaves only the country to ask', () => {
  expect(applyPlan(state, state.tribes[1], 'personal')).toEqual({
    fee: 20,
    held: 1000,
    note: 'Charged only if the leader approves. If the fee rises above 20 TNB first, you are asked to agree again.',
    payer: 'personal',
    short: false,
  });
  expect(applyPlan(state, state.tribes[1], 'tribe')).toMatchObject({
    note: 'You are not charged. The leader decides whether India’s treasury pays your fee.',
    payer: 'tribe',
  });
  state.viewer!.wallet_balance = 0;
  // The choice of their own wallet is not open, whatever was picked before the balance fell
  expect(applyPlan(state, state.tribes[0], 'personal')).toEqual({
    fee: 40,
    held: 0,
    note: 'Joining costs 40 TNB and you have 0. You can ask United States to pay: its leader decides.',
    payer: 'tribe',
    short: true,
  });
  state.viewer = null;
  expect(applyPlan(state, state.tribes[1], 'personal').short).toBe(true);
});

test('says in plain words what a move does to what the player has', () => {
  expect(movingNote(state.tribes[0])).toBe(
    'If the move fails, nothing changes. If it succeeds, your unfinished work in United States stops and you keep your wallet, pack and listings. Goods from your pack already set aside for that work are lost.',
  );
});

test('a leader is told when an applicant can no longer pay, and can pay from the treasury instead', () => {
  const application = request({can_pay: false, inviter_id: null, kind: 'application', payer: 'personal'});
  const view = requestView(state, application);
  expect(view.answer).toEqual({
    action: 'approve_join',
    blocked: false,
    data: {payer: 'tribe'},
    text: 'Pay 40 TNB from the treasury',
  });
  expect(view.detail).toBe('Fee now 40 TNB, paid from kai’s wallet');
  expect(view.notes).toEqual([
    {text: 'kai’s wallet no longer covers the fee. The treasury can pay it instead.', tone: 'warn'},
  ]);
  expect(view.refuse).toEqual({action: 'reject_join', text: 'Decline'});
  // The leader now answers for the account that pays, so a fee that rose is theirs to agree to and does not wait
  const risen = requestView(state, {...application, max_fee: 20});
  expect(risen.answer!.blocked).toBe(false);
  expect(risen.notes[1].text).toBe('The fee was 20 TNB when this was sent. It is 40 TNB now.');
  state.tribes[0].treasury = 10;
  const poor = requestView(state, application);
  expect(poor.answer!.blocked).toBe(true);
  expect(poor.notes[1].text).toBe('The treasury holds 10 TNB, less than the fee.');
  // An applicant who can pay, or one seen by anyone but the leader, is answered as before
  expect(requestView(state, {...application, can_pay: true}).answer!.text).toBe('Approve');
  state.viewer = {...state.viewer!, id: 99, tribe_id: null, username: 'kai'};
  expect(requestView(state, application).answer).toBeNull();
});

test('a request says when it was sent and where a mover comes from', () => {
  const sent = {created_at: '2026-12-10T09:55:00Z'};
  const application = request({...sent, inviter_id: null, kind: 'application', payer: 'personal'});
  expect(requestView(state, application).detail).toBe('Applied 2h 5m ago · Fee now 40 TNB, paid from kai’s wallet');
  expect(requestView(state, {...application, user_id: 3, username: 'sam'}).detail).toBe(
    'Applied 2h 5m ago · Moving from India · Fee now 40 TNB, paid from sam’s wallet',
  );
  expect(requestView(state, request(sent)).detail).toBe(
    'Sent 2h 5m ago · Fee now 40 TNB, paid from United States’ treasury',
  );
  expect(requestView(state, request({created_at: '2026-12-10T11:59:30Z'})).detail).toContain('Sent just now · ');
  asNewcomer();
  expect(requestView(state, request(sent)).detail).toBe(
    'Invited by maya 2h 5m ago · Free for you: the 40 TNB fee is paid from United States’ treasury',
  );
});
