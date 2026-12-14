import {BadgeStyle} from 'components/Badge';
import {ApplicationStatus, BountyStatus} from 'types/marketplace';

export const APPLICATION_STATUS_BADGES: Record<ApplicationStatus, BadgeStyle> = {
  accepted: BadgeStyle.success,
  pending: BadgeStyle.info,
  rejected: BadgeStyle.neutral,
  withdrawn: BadgeStyle.neutral,
};

export const BOUNTY_STATUS_BADGES: Record<BountyStatus, BadgeStyle> = {
  cancelled: BadgeStyle.neutral,
  completed: BadgeStyle.success,
  disputed: BadgeStyle.danger,
  draft: BadgeStyle.neutral,
  expired: BadgeStyle.neutral,
  in_progress: BadgeStyle.info,
  open: BadgeStyle.primary,
  revision_requested: BadgeStyle.warning,
  submitted: BadgeStyle.warning,
};
