import {Tribe, TribesApplication, TribesState} from 'types/tribes';

import {count, duration, memberName, plural} from '../common';

export type Payer = TribesApplication['payer'];
// An invited player never pays the fee: the country's treasury does, or the leader who invites them
export type InvitePayer = Exclude<Payer, 'personal'>;

export interface RequestNote {
  text: string;
  tone: 'plain' | 'warn';
}

// What one pending invitation or application means to the player looking at it
export interface RequestView {
  // The receiving country, pictured on a request that is about the viewer themselves
  country?: Tribe;
  // The viewer completes it: an invited player accepts, a leader approves an application. `data` travels with the
  // answer when it changes who pays.
  answer: null | {action: 'accept_invite' | 'approve_join'; blocked: boolean; data?: {payer: 'tribe'}; text: string};
  // The viewer pays, the fee rose above what they agreed to, and somebody else is waiting on them
  confirm: boolean;
  detail: string;
  // What would be charged now: the country's fee, or the lower one an invitation was sent at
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

// One house holds one citizen
export const freeHouses = (country: Tribe) => Math.max(0, country.shelter - country.members.length);

// The viewer's own open request: an application they sent, or an invitation they have not answered. A player has one
// at a time.
export const openRequest = (state: TribesState) =>
  (state.applications ?? []).find((entry) => entry.status === 'pending' && entry.user_id === state.viewer?.id);

// Whether the viewer may apply to a country at all. A leader, or a player with an open request, cannot apply
// anywhere, and nobody applies once the tournament is over.
export const mayApply = (state: TribesState, tribe?: Tribe) =>
  !!state.viewer &&
  state.tournament.status !== 'finished' &&
  tribe?.leader_id !== state.viewer.id &&
  !openRequest(state);

// Why the viewer cannot apply anywhere right now, said once instead of on every country
export const applyNotice = (state: TribesState) => {
  const request = openRequest(state);
  if (!request || state.tournament.status === 'finished') return '';
  const receiving = state.tribes.find((country) => country.id === request.tribe_id)?.name ?? 'another country';
  return request.kind === 'invitation'
    ? `${receiving} has invited you. Accept or decline the invitation before applying somewhere else.`
    : `You have an open application to ${receiving}. Cancel it to apply somewhere else.`;
};

// The player who answers for the account that pays the fee. Only they can agree to a price.
export const feePayerId = (application: TribesApplication, country?: Tribe) => {
  if (application.payer === 'inviter') return application.inviter_id ?? null;
  if (application.payer === 'tribe') return country?.leader_id ?? null;
  return application.user_id;
};

// A newcomer takes one of the tournament's places. Someone already in it does not.
export const tournamentFull = (state: TribesState) => state.tournament.player_count >= state.tournament.max_players;

// Whether the account the leader chose for an invitation can cover the fee now
export const payerNote = (payer: InvitePayer, fee: number, state: TribesState, country: Tribe): RequestNote => {
  const balance = payer === 'tribe' ? (country.treasury ?? 0) : (state.viewer?.wallet_balance ?? 0);
  const place = payer === 'tribe' ? 'The treasury' : 'Your wallet';
  return balance < fee
    ? {text: `${place} holds ${count(balance)} TNB, less than the fee. Top it up before they accept.`, tone: 'warn'}
    : {text: `${place} holds ${count(balance)} TNB.`, tone: 'plain'};
};

// "Canada’s treasury", but "United States’ treasury"
export const owner = (name: string) => (name.endsWith('s') ? `${name}’` : `${name}’s`);

// What a player is shown before they ask to join a country: what it costs, who can pay, and what happens next
export interface ApplyPlan {
  fee: number;
  // TNB in the player's own wallet
  held: number;
  note: string;
  payer: 'personal' | 'tribe';
  // Their wallet does not cover the fee, so only the country can be asked to pay
  short: boolean;
}

export const applyPlan = (state: TribesState, country: Tribe, choice: ApplyPlan['payer']): ApplyPlan => {
  const fee = joinFee(state, country);
  const held = state.viewer?.wallet_balance ?? 0;
  const short = held < fee;
  const payer = short ? 'tribe' : choice;
  let note = `Charged only if the leader approves. If the fee rises above ${count(fee)} TNB first, you are asked to agree again.`;
  if (short)
    note = `Joining costs ${count(fee)} TNB and you have ${count(held)}. You can ask ${country.name} to pay: its leader decides.`;
  else if (payer === 'tribe')
    note = `You are not charged. The leader decides whether ${owner(country.name)} treasury pays your fee.`;
  return {fee, held, note, payer, short};
};

// What a move does to what the player has, said where they decide to move
export const movingNote = (from: Tribe) =>
  `If the move fails, nothing changes. If it succeeds, your unfinished work in ${from.name} stops and you keep your wallet, pack and listings. Goods from your pack already set aside for that work are lost.`;

// "2h 5m ago", read against the server's clock. Requests sent before the time was kept say nothing.
const sentAgo = (state: TribesState, application: TribesApplication) => {
  if (!application.created_at) return '';
  const seconds = (Date.parse(state.server_time) - Date.parse(application.created_at)) / 1000;
  return seconds < 60 ? 'just now' : `${duration(seconds)} ago`;
};

export const requestView = (state: TribesState, application: TribesApplication): RequestView => {
  const {viewer} = state;
  const country = state.tribes.find((entry) => entry.id === application.tribe_id);
  const place = country?.name ?? 'this country';
  const invitation = application.kind === 'invitation';
  const current = country ? joinFee(state, country) : 0;
  const agreed = application.max_fee ?? null;
  // An invitation keeps the fee it was sent at, so a country that grew since never holds the invited player up
  const kept = invitation && agreed !== null && agreed < current;
  const fee = kept ? agreed : current;
  // Only an application waits for whoever pays to agree to a fee that rose
  const risen = !invitation && agreed !== null && current > agreed;
  const mine = application.user_id === viewer?.id;
  const leading = !!country && country.leader_id === viewer?.id;
  const inviting = application.inviter_id === viewer?.id;
  // An applicant who chose their own wallet and can no longer cover the fee. The leader hears it here, not from an
  // approval that fails, and can have the treasury pay instead.
  const unpaid = leading && !invitation && application.payer === 'personal' && application.can_pay === false;
  const payer = unpaid ? 'tribe' : application.payer;
  const payerId = feePayerId({...application, payer}, country);
  const paying = payerId !== null && payerId === viewer?.id;
  const answering = invitation ? mine : leading;
  const inviter = application.inviter_id ? memberName(state, application.inviter_id) : 'the leader';
  // Someone already in another country is moving, which stops their work there
  const leaving = state.tribes.find(
    (entry) => entry.id !== application.tribe_id && entry.members.some((member) => member.id === application.user_id),
  );

  let payerName = `${owner(application.username)} wallet`;
  if (application.payer === 'tribe') payerName = `${owner(place)} treasury`;
  else if (paying && !unpaid) payerName = 'your wallet';
  else if (application.payer === 'inviter') payerName = `${owner(inviter)} wallet`;

  let title = `${application.username} wants to join ${place}`;
  if (invitation) title = mine ? `${place} invited you` : `${application.username} is invited to ${place}`;
  else if (mine) title = `You applied to ${place}`;

  const notes: RequestNote[] = [];
  let blocked = false;
  if (unpaid)
    notes.push({
      text: `${owner(application.username)} wallet no longer covers the fee. The treasury can pay it instead.`,
      tone: 'warn',
    });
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
      const who = payer === 'personal' ? application.username : payerPlayer;
      notes.push({
        text: `The fee rose to ${count(fee)} TNB. ${who} agreed to ${count(agreed)} TNB and has to agree to the new fee first.`,
        tone: 'warn',
      });
    }
  }
  if (answering && country) {
    if (!freeHouses(country)) {
      blocked = true;
      notes.push({
        text: leading
          ? 'Every house is taken. Build another before welcoming a new citizen.'
          : `Every house in ${place} is taken. You can accept once another is built.`,
        tone: 'warn',
      });
    }
    if (mine && !viewer?.is_participant && tournamentFull(state)) {
      blocked = true;
      notes.push({text: 'This tournament has reached its player limit.', tone: 'warn'});
    }
    const balance = payer === 'tribe' ? country.treasury : viewer?.wallet_balance;
    if (paying && balance != null && balance < fee) {
      blocked = true;
      notes.push({
        text: `${payer === 'tribe' ? 'The treasury' : 'Your wallet'} holds ${count(balance)} TNB, less than the fee.`,
        tone: 'warn',
      });
    }
  }

  let answer: RequestView['answer'] = null;
  if (answering) {
    const pays = paying && payer !== 'tribe' ? ` and pay ${count(fee)} TNB` : '';
    if (invitation) answer = {action: 'accept_invite', blocked, text: `Accept${pays}`};
    else if (unpaid)
      answer = {
        action: 'approve_join',
        blocked,
        data: {payer: 'tribe'},
        text: `Pay ${count(fee)} TNB from the treasury`,
      };
    else answer = {action: 'approve_join', blocked, text: 'Approve'};
  }

  let refuse: RequestView['refuse'] = null;
  if (invitation && mine) refuse = {action: 'decline_invite', text: 'Decline'};
  else if (invitation && (inviting || leading)) refuse = {action: 'withdraw_invite', text: 'Withdraw'};
  else if (!invitation && mine) refuse = {action: 'cancel_application', text: 'Cancel application'};
  else if (!invitation && leading) refuse = {action: 'reject_join', text: 'Decline'};

  // An invited player is never charged, so their own invitation says so before it says who pays
  let cost = `Fee now ${count(fee)} TNB, paid from ${payerName}`;
  if (kept) cost = `Fee ${count(fee)} TNB, kept from when it was sent, paid from ${payerName}`;
  if (invitation && mine) cost = `Free for you: the ${count(fee)} TNB fee is paid from ${payerName}`;

  const ago = sentAgo(state, application);
  let sender = ago && `${invitation ? 'Sent' : 'Applied'} ${ago} · `;
  if (invitation && !inviting) sender = `Invited by ${inviter}${ago && ` ${ago}`} · `;
  if (!invitation && !mine && leaving) sender += `Moving from ${leaving.name} · `;
  return {
    answer,
    confirm: risen && paying && !answering,
    country: mine ? country : undefined,
    detail: `${sender}${cost}`,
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
