import {TribesState} from 'types/tribes';

import {pendingInvitations} from './Rosters/membership';

export const requestsWaiting = (state: TribesState) =>
  pendingInvitations(state).filter((entry) => entry.user_id === state.viewer?.id).length;
