import {ReactNode} from 'react';

import {UserReadSerializer} from 'types';

import {BadgeKind} from './Styles';

// The step a notification leads to, named on the card like a button. The whole card opens it.
export interface NotificationAction {
  // Something that waits for this player, as opposed to something to look at
  isPrimary?: boolean;
  text: string;
}

// How something that was asked of the player ended, shown where the action was
export interface NotificationOutcome {
  isGood: boolean;
  text: string;
}

export interface NotificationView {
  action?: NotificationAction;
  actor?: Pick<UserReadSerializer, 'avatar' | 'id' | 'username'>;
  badge: {icon: string; kind: BadgeKind};
  body?: ReactNode;
  // Short facts under the body, each on a chip
  details?: string[];
  // Shown instead of the avatar of the actor
  leading?: ReactNode;
  outcome?: NotificationOutcome;
  summary: ReactNode;
}
