import {TribesApplication, TribesState} from 'types/tribes';

import {duration, memberName} from '../common';

// A tournament can still report active while it settles after the deadline.
export const membershipOpen = (state: TribesState, now: number) =>
  state.tournament.status !== 'finished' && now < Date.parse(state.tournament.ends_at);

export const pendingInvitations = (state: TribesState) =>
  (state.applications ?? []).filter((entry) => entry.kind === 'invitation' && entry.status === 'pending');

export const invitationView = (state: TribesState, invitation: TribesApplication) => {
  const country = state.tribes.find((entry) => entry.id === invitation.tribe_id);
  const place = country?.name ?? 'this country';
  const mine = invitation.user_id === state.viewer?.id;
  const inviter = invitation.inviter_id ? memberName(state, invitation.inviter_id) : 'the leader';
  let detail = `Invited by ${inviter}`;
  if (invitation.created_at) {
    const seconds = (Date.parse(state.server_time) - Date.parse(invitation.created_at)) / 1000;
    detail += seconds < 60 ? ' just now' : ` ${duration(seconds)} ago`;
  }
  return {
    canWithdraw: !!state.viewer && !mine && [country?.leader_id, invitation.inviter_id].includes(state.viewer.id),
    country: mine ? country : undefined,
    detail,
    mine,
    title: mine ? `${place} invited you` : `${invitation.username} is invited to ${place}`,
  };
};
