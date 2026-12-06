import {TribesState} from 'types/tribes';

// How many requests to join wait for this player's answer: applications to the country they lead, and invitations
// sent to them. They are the requests the Countries page gives this player a button for.
export const requestsWaiting = (state: TribesState) => {
  const viewerId = state.viewer?.id;
  if (!viewerId) return 0;
  const led = new Set(state.tribes.filter((tribe) => tribe.leader_id === viewerId).map((tribe) => tribe.id));
  return (state.applications ?? []).filter(
    (request) =>
      request.status === 'pending' &&
      (request.kind === 'invitation' ? request.user_id === viewerId : led.has(request.tribe_id)),
  ).length;
};
