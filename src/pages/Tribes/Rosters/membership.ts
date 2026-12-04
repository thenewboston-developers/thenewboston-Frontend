import {Tribe, TribesApplication, TribesState} from 'types/tribes';

import {count, memberName, plural} from '../common';

export type Payer = TribesApplication['payer'];

export interface RequestNote {
  text: string;
  tone: 'plain' | 'warn';
}

// What one pending invitation or application means to the player looking at it
export interface RequestView {
  // The receiving country, pictured on a request that is about the viewer themselves
  country?: Tribe;
  // The viewer completes it: an invited player accepts, a leader approves an application
  answer: null | {action: 'accept_invite' | 'approve_join'; blocked: boolean; text: string};
  // The viewer pays, the fee rose above what they agreed to, and somebody else is waiting on them
  confirm: boolean;
  detail: string;
  fee: number;
  kind: string;
  notes: RequestNote[];
  refuse: null | {action: string; text: string};
  title: string;
}

// What joining a country costs now: a set amount for each citizen it already has
export const joinFee = (state: TribesState, country: Tribe) =>
  country.members.length * state.catalog.immigration_per_member;

export const feeSum = (state: TribesState, country: Tribe) =>
  `${count(state.catalog.immigration_per_member)} TNB × ${plural(country.members.length, 'citizen')}`;

export const freeBeds = (country: Tribe) => Math.max(0, country.shelter - country.members.length);

// The player who answers for the account that pays the fee. Only they can agree to a price.
export const feePayerId = (application: TribesApplication, country?: Tribe) => {
  if (application.payer === 'inviter') return application.inviter_id ?? null;
  if (application.payer === 'tribe') return country?.leader_id ?? null;
  return application.user_id;
};

// A newcomer takes one of the tournament's places. Someone already in it does not.
export const tournamentFull = (state: TribesState) => state.tournament.player_count >= state.tournament.max_players;

// Whether the account the leader chose can cover the fee now. The joining player's wallet is private, so it is
// checked only when they accept.
export const payerNote = (
  payer: Payer,
  fee: number,
  state: TribesState,
  country: Tribe,
  username?: string,
): RequestNote => {
  if (payer === 'personal')
    return {text: `${username ?? 'The invited player'} pays from their own wallet when they accept.`, tone: 'plain'};
  const balance = payer === 'tribe' ? (country.treasury ?? 0) : (state.viewer?.wallet_balance ?? 0);
  const place = payer === 'tribe' ? 'The treasury' : 'Your wallet';
  return balance < fee
    ? {text: `${place} holds ${count(balance)} TNB, less than the fee. Top it up before they accept.`, tone: 'warn'}
    : {text: `${place} holds ${count(balance)} TNB.`, tone: 'plain'};
};

// "Canada’s treasury", but "United States’ treasury"
const owner = (name: string) => (name.endsWith('s') ? `${name}’` : `${name}’s`);

export const requestView = (state: TribesState, application: TribesApplication): RequestView => {
  const {viewer} = state;
  const country = state.tribes.find((entry) => entry.id === application.tribe_id);
  const place = country?.name ?? 'this country';
  const fee = country ? joinFee(state, country) : 0;
  const agreed = application.max_fee ?? null;
  const risen = agreed !== null && fee > agreed;
  const invitation = application.kind === 'invitation';
  const mine = application.user_id === viewer?.id;
  const leading = !!country && country.leader_id === viewer?.id;
  const inviting = application.inviter_id === viewer?.id;
  const payerId = feePayerId(application, country);
  const paying = payerId !== null && payerId === viewer?.id;
  const answering = invitation ? mine : leading;
  const inviter = application.inviter_id ? memberName(state, application.inviter_id) : 'the leader';

  let payerName = `${owner(application.username)} wallet`;
  if (application.payer === 'tribe') payerName = `${owner(place)} treasury`;
  else if (paying) payerName = 'your wallet';
  else if (application.payer === 'inviter') payerName = `${owner(inviter)} wallet`;

  let title = `${application.username} wants to join ${place}`;
  if (invitation) title = mine ? `${place} invited you` : `${application.username} is invited to ${place}`;
  else if (mine) title = `You applied to ${place}`;

  const notes: RequestNote[] = [];
  let blocked = false;
  if (risen && (answering || paying)) {
    if (answering && paying)
      notes.push({
        text: `The fee was ${count(agreed)} TNB when this was sent. It is ${count(fee)} TNB now.`,
        tone: 'warn',
      });
    else if (paying)
      notes.push({
        text: `The fee rose to ${count(fee)} TNB. You agreed to ${count(agreed)} TNB, so nothing is charged until you agree to the new fee.`,
        tone: 'warn',
      });
    else {
      blocked = true;
      const payerPlayer = payerId === null ? 'Whoever pays' : memberName(state, payerId);
      const who = application.payer === 'personal' ? application.username : payerPlayer;
      notes.push({
        text: `The fee rose to ${count(fee)} TNB. ${who} agreed to ${count(agreed)} TNB and has to agree to the new fee first.`,
        tone: 'warn',
      });
    }
  }
  if (answering && country) {
    if (!freeBeds(country)) {
      blocked = true;
      notes.push({
        text: leading
          ? 'Every bed is taken. Build a house before welcoming another citizen.'
          : `Every bed in ${place} is taken. You can accept once a house is built.`,
        tone: 'warn',
      });
    }
    if (mine && !viewer?.is_participant && tournamentFull(state)) {
      blocked = true;
      notes.push({text: 'This tournament has reached its player limit.', tone: 'warn'});
    }
    const balance = application.payer === 'tribe' ? country.treasury : viewer?.wallet_balance;
    if (paying && balance != null && balance < fee) {
      blocked = true;
      notes.push({
        text: `${application.payer === 'tribe' ? 'The treasury' : 'Your wallet'} holds ${count(balance)} TNB, less than the fee.`,
        tone: 'warn',
      });
    }
  }

  let answer: RequestView['answer'] = null;
  if (answering) {
    const pays = paying && application.payer !== 'tribe' ? ` and pay ${count(fee)} TNB` : '';
    answer = invitation
      ? {action: 'accept_invite', blocked, text: `Accept${pays}`}
      : {action: 'approve_join', blocked, text: 'Approve'};
  }

  let refuse: RequestView['refuse'] = null;
  if (invitation && mine) refuse = {action: 'decline_invite', text: 'Decline'};
  else if (invitation && (inviting || leading)) refuse = {action: 'withdraw_invite', text: 'Withdraw'};
  else if (!invitation && mine) refuse = {action: 'cancel_application', text: 'Cancel application'};
  else if (!invitation && leading) refuse = {action: 'reject_join', text: 'Reject'};

  const sender = invitation && !inviting ? `Invited by ${inviter} · ` : '';
  return {
    answer,
    confirm: risen && paying && !answering,
    country: mine ? country : undefined,
    detail: `${sender}Fee now ${count(fee)} TNB, paid from ${payerName}`,
    fee,
    kind: invitation ? 'Invitation' : 'Application',
    notes,
    refuse,
    title,
  };
};

// What the viewer has to act on comes first; the rest keep the order they were sent in
export const sortRequests = (state: TribesState, applications: TribesApplication[]) => {
  const weight = (application: TribesApplication) => {
    const view = requestView(state, application);
    return view.answer || view.confirm ? 0 : 1;
  };
  return [...applications].sort((a, b) => weight(a) - weight(b) || a.id - b.id);
};
