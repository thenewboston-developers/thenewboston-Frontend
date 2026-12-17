import {
  mdiAccountCheck,
  mdiAccountQuestion,
  mdiCashCheck,
  mdiCashRefund,
  mdiClose,
  mdiFileDocumentEdit,
  mdiPackageVariantClosedCheck,
  mdiScaleBalance,
  mdiTimerSand,
} from '@mdi/js';

import {NotificationType} from 'enums';
import {MarketplaceNotificationPayload} from 'types/notifications';

import {NotificationView} from './types';

const formatTnb = (amount: number) => `${amount.toLocaleString()} TNB`;

// Every marketplace card names the marketplace and the reward, so it reads apart from games and posts
const getDetails = (payload: MarketplaceNotificationPayload, facts: string[] = []) => [
  'Marketplace',
  `Reward ${formatTnb(payload.bounty.reward)}`,
  ...facts,
];

const renderTitle = (payload: MarketplaceNotificationPayload) => <strong>{payload.bounty.title}</strong>;

/**
 * How a marketplace notification reads: what happened to which bounty, and what the member can do about it.
 */
export const getMarketplaceView = (payload: MarketplaceNotificationPayload): NotificationView => {
  const title = renderTitle(payload);

  switch (payload.notification_type) {
    case NotificationType.MARKETPLACE_APPLICATION_ACCEPTED:
      return {
        action: {isPrimary: true, text: 'Start work'},
        actor: payload.actor ?? undefined,
        badge: {icon: mdiAccountCheck, kind: 'money'},
        details: getDetails(payload, [`Due ${new Date(payload.work_deadline).toLocaleDateString()}`]),
        summary: <>selected you to work on {title}</>,
      };
    case NotificationType.MARKETPLACE_APPLICATION_RECEIVED:
      return {
        action: {isPrimary: true, text: 'Review'},
        actor: payload.actor ?? undefined,
        badge: {icon: mdiAccountQuestion, kind: 'neutral'},
        details: getDetails(payload, [`Estimates ${payload.estimated_days.toLocaleString()} days`]),
        summary: <>applied to {title}</>,
      };
    case NotificationType.MARKETPLACE_APPLICATION_REJECTED:
      return {
        actor: payload.actor ?? undefined,
        badge: {icon: mdiClose, kind: 'neutral'},
        details: getDetails(payload),
        outcome: {isGood: false, text: 'Declined'},
        summary: <>chose another applicant for {title}</>,
      };
    case NotificationType.MARKETPLACE_ASSIGNMENT_ABANDONED:
      return {
        actor: payload.actor ?? undefined,
        badge: {icon: mdiCashRefund, kind: 'warning'},
        details: getDetails(payload),
        outcome: {isGood: true, text: `${formatTnb(payload.refunded_amount)} refunded`},
        summary: <>gave up the work on {title}</>,
      };
    case NotificationType.MARKETPLACE_BOUNTY_CLOSED:
      return {
        actor: payload.actor ?? undefined,
        badge: {icon: mdiClose, kind: 'neutral'},
        details: getDetails(payload),
        outcome: {isGood: false, text: 'Closed'},
        summary:
          payload.status === 'expired' ? <>{title} expired before anyone was selected</> : <>cancelled {title}</>,
      };
    case NotificationType.MARKETPLACE_BOUNTY_COMPLETED:
      return {
        actor: payload.actor ?? undefined,
        badge: {icon: mdiCashCheck, kind: 'money'},
        details: getDetails(payload),
        outcome: {isGood: true, text: `${formatTnb(payload.amount)} paid`},
        summary: payload.actor ? <>approved your work on {title}</> : <>The reward for {title} was released to you</>,
      };
    case NotificationType.MARKETPLACE_BOUNTY_EXPIRED:
      return {
        badge: {icon: mdiTimerSand, kind: 'warning'},
        details: getDetails(payload),
        outcome: {isGood: true, text: `${formatTnb(payload.refunded_amount)} refunded`},
        summary: <>Nobody was selected for {title}, so it expired</>,
      };
    case NotificationType.MARKETPLACE_DISPUTE_OPENED:
      return {
        action: {text: 'See the dispute'},
        actor: payload.actor ?? undefined,
        badge: {icon: mdiScaleBalance, kind: 'alert'},
        details: getDetails(payload, ['Reward held until staff decide']),
        summary: payload.actor ? <>opened a dispute on {title}</> : <>{title} was sent to staff for review</>,
      };
    case NotificationType.MARKETPLACE_DISPUTE_RESOLVED:
      return {
        badge: {icon: mdiScaleBalance, kind: 'neutral'},
        details: getDetails(payload),
        outcome: {
          isGood: true,
          text:
            payload.resolution === 'release'
              ? `${formatTnb(payload.amount)} released to the developer`
              : `${formatTnb(payload.amount)} refunded to the creator`,
        },
        summary: <>Staff resolved the dispute on {title}</>,
      };
    case NotificationType.MARKETPLACE_REVISION_REQUESTED:
      return {
        action: {isPrimary: true, text: 'Revise'},
        actor: payload.actor ?? undefined,
        badge: {icon: mdiFileDocumentEdit, kind: 'warning'},
        details: getDetails(payload),
        summary: <>asked for changes to your work on {title}</>,
      };
    case NotificationType.MARKETPLACE_WORK_SUBMITTED:
      return {
        action: {isPrimary: true, text: 'Review'},
        actor: payload.actor ?? undefined,
        badge: {icon: mdiPackageVariantClosedCheck, kind: 'money'},
        details: getDetails(payload, [`Submission #${payload.number}`]),
        summary: <>submitted work for {title}</>,
      };
    default:
      return {badge: {icon: mdiClose, kind: 'neutral'}, summary: 'Marketplace update'};
  }
};
